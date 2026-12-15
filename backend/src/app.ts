import Fastify, { type FastifyInstance } from 'fastify'
import helmet from '@fastify/helmet'
import cors from '@fastify/cors'
import rateLimit from '@fastify/rate-limit'
import swagger from '@fastify/swagger'
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox'
import { Health, User, ProblemDetails, ValidationProblem } from './types.js'
import prismaPlugin from './plugins/prisma.js'

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: { level: process.env.LOG_LEVEL ?? 'info' },
  }).withTypeProvider<TypeBoxTypeProvider>()

  await app.register(helmet)
  await app.register(cors, { origin: true })
  await app.register(rateLimit, { max: 100, timeWindow: '1 minute' })

  await app.register(swagger, {
    openapi: {
      info: {
        title: 'Room & Assets API',
        description: 'API для учёта аудиторий и бронирований',
        version: '1.0.0',
      },
      servers: [{ url: '/' }],
    },
  })

  await app.register(prismaPlugin)
  app.get('/openapi.json', async () => {
  return app.swagger()
})

  app.setErrorHandler((err, req, reply) => {
    if (err instanceof ValidationProblem) {
      return reply
        .code(400)
        .type('application/problem+json')
        .send({
          type: 'about:blank',
          title: 'Validation Error',
          status: 400,
          detail: err.message,
          instance: req.url,
          errorsText: err.validation.map((e) => e.message).join('; '),
        } satisfies ProblemDetails)
    }
        req.log.error({ err }, 'Unhandled error')
    const isErr = err instanceof Error
    const status = (isErr && 'statusCode' in err ? (err as { statusCode?: number }).statusCode : undefined) ?? 500
    return reply
      .code(status)
      .type('application/problem+json')
      .send({
        type: 'about:blank',
        title: status >= 500 ? 'Internal Server Error' : 'Request Error',
        status,
        detail: isErr ? err.message : 'Unknown error',
        instance: req.url,
      } satisfies ProblemDetails)
  })

  app.setNotFoundHandler((req, reply) => {
    reply
      .code(404)
      .type('application/problem+json')
      .send({
        type: 'about:blank',
        title: 'Not Found',
        status: 404,
        detail: `Route ${req.method} ${req.url} not found`,
        instance: req.url,
      } satisfies ProblemDetails)
  })

  app.get(
    '/api/health',
    {
      schema: {
        operationId: 'health',
        tags: ['System'],
        summary: 'Health/Readiness',
        description: 'Проверяет, что процесс жив и база данных отвечает.',
        response: {
          200: {
            description: 'Ready',
            content: { 'application/json': { schema: Health } },
          },
          503: {
            description: 'Temporarily unavailable',
            content: { 'application/problem+json': { schema: ProblemDetails } },
          },
        },
      },
    },
    async (_req, reply) => {
      try {
        await app.prisma.$queryRaw`SELECT 1`
        return { ok: true } as Health
      } catch {
        reply.code(503).type('application/problem+json').send({
          type: 'https://example.com/problems/dependency-unavailable',
          title: 'Service Unavailable',
          status: 503,
          detail: 'Database ping failed',
          instance: '/api/health',
        } satisfies ProblemDetails)
      }
    }
  )

  app.get(
    '/api/users',
    {
      schema: {
        operationId: 'listUsers',
        tags: ['Users'],
        summary: 'Список пользователей',
        response: {
          200: {
            description: 'OK',
            content: {
              'application/json': {
                schema: { type: 'array', items: User },
              },
            },
          },
        },
      },
    },
    async () => app.prisma.user.findMany({ select: { id: true, email: true } })
  )
      app.get(
    '/api/rooms',
    {
      schema: {
        operationId: 'listRooms',
        tags: ['Rooms'],
        summary: 'Список аудиторий',
        response: {
          200: {
            description: 'OK',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    items: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          id: { type: 'string' },
                          code: { type: 'string' },
                          name: { type: 'string' },
                          capacity: { type: 'number' },
                          equipment: { type: 'array', items: { type: 'string' } },
                          status: { type: 'string' },
                        },
                      },
                    },
                    page: { type: 'number' },
                    total: { type: 'number' },
                  },
                },
              },
            },
          },
        },
      },
    },
    async () => {
      const items = await app.prisma.room.findMany()
      return { items, page: 1, total: items.length }
    }
  )

  app.post(
    '/api/rooms',
    {
      schema: {
        operationId: 'createRoom',
        tags: ['Rooms'],
        summary: 'Создать аудиторию',
        body: {
          type: 'object',
          required: ['code', 'name', 'capacity'],
          properties: {
            code: { type: 'string' },
            name: { type: 'string' },
            capacity: { type: 'number' },
            equipment: { type: 'array', items: { type: 'string' } },
            status: { type: 'string' },
          },
        },
        response: {
          201: {
            description: 'Created',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    code: { type: 'string' },
                    name: { type: 'string' },
                    capacity: { type: 'number' },
                    equipment: { type: 'array', items: { type: 'string' } },
                    status: { type: 'string' },
                  },
                },
              },
            },
          },
        },
      },
    },
    async (req, reply) => {
      const body = req.body as {
        code: string
        name: string
        capacity: number
        equipment?: string[]
        status?: string
      }
      const room = await app.prisma.room.create({
        data: {
          code: body.code,
          name: body.name,
          capacity: body.capacity,
          equipment: body.equipment ?? [],
          status: body.status ?? 'available',
        },
      })
      return reply.code(201).send(room)
    }
  )

  return app
}