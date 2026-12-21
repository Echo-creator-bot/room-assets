import Fastify, { type FastifyInstance } from 'fastify'
import helmet from '@fastify/helmet'
import cors from '@fastify/cors'
import rateLimit from '@fastify/rate-limit'
import swagger from '@fastify/swagger'
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox'
import bcrypt from 'bcryptjs'
import crypto from 'node:crypto'
import {
  Health,
  User,
  ProblemDetails,
  ValidationProblem,
  AuthUser,
  RegisterBody,
  LoginBody,
} from './types.js'
import prismaPlugin from './plugins/prisma.js'
import { sendVerificationEmail } from './email.js'

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: { level: process.env.LOG_LEVEL ?? 'info' },
  }).withTypeProvider<TypeBoxTypeProvider>()

  await app.register(helmet)
  await app.register(cors, {
    origin: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  })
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

  const adminLogin = process.env.ADMIN_LOGIN
  const adminPassword = process.env.ADMIN_PASSWORD
  if (adminLogin && adminPassword) {
    const existing = await app.prisma.user.findUnique({ where: { login: adminLogin } })
    if (!existing) {
      const hash = await bcrypt.hash(adminPassword, 10)
      await app.prisma.user.create({
        data: {
          login: adminLogin,
          email: `${adminLogin}@roombooking.local`,
          password: hash,
          firstName: 'Администратор',
          lastName: 'Системы',
          role: 'admin',
          occupation: 'администратор',
          emailVerified: true,
        },
      })
      app.log.info(`Admin user "${adminLogin}" created from env`)
    }
  }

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
    const status =
      (isErr && 'statusCode' in err ? (err as { statusCode?: number }).statusCode : undefined) ?? 500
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
    async () =>
      app.prisma.user.findMany({
        select: { id: true, login: true, firstName: true, lastName: true, role: true },
      })
  )

  app.patch(
    '/api/users/:id',
    {
      schema: {
        operationId: 'updateUser',
        tags: ['Users'],
        summary: 'Обновить профиль пользователя',
        params: {
          type: 'object',
          properties: { id: { type: 'string' } },
          required: ['id'],
        },
        body: {
          type: 'object',
          properties: {
            firstName: { type: 'string' },
            lastName: { type: 'string' },
            occupation: { type: 'string' },
            locale: { type: 'string' },
            theme: { type: 'string' },
          },
        },
        response: {
          200: {
            description: 'Updated',
            content: { 'application/json': { schema: AuthUser } },
          },
          404: {
            description: 'Not Found',
            content: { 'application/problem+json': { schema: ProblemDetails } },
          },
        },
      },
    },
    async (req, reply) => {
      const { id } = req.params as { id: string }
      const body = req.body as {
        firstName?: string
        lastName?: string
        occupation?: string
        locale?: string
        theme?: string
      }
      const existing = await app.prisma.user.findUnique({ where: { id } })
      if (!existing) {
        return reply.code(404).type('application/problem+json').send({
          type: 'about:blank',
          title: 'Not Found',
          status: 404,
          detail: 'User not found',
          instance: req.url,
        } satisfies ProblemDetails)
      }
      const updated = await app.prisma.user.update({
        where: { id },
        data: {
          firstName: body.firstName ?? existing.firstName,
          lastName: body.lastName ?? existing.lastName,
          occupation: body.occupation ?? existing.occupation,
          locale: body.locale ?? existing.locale,
          theme: body.theme ?? existing.theme,
        },
      })
      return reply.send({
        id: updated.id,
        login: updated.login,
        email: updated.email,
        firstName: updated.firstName,
        lastName: updated.lastName,
        role: updated.role,
        occupation: updated.occupation,
        locale: updated.locale,
        theme: updated.theme,
        emailVerified: updated.emailVerified,
      })
    }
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
                          nameEn: { type: ['string', 'null'] },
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
            nameEn: { type: 'string' },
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
                    nameEn: { type: ['string', 'null'] },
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
        nameEn?: string
        capacity: number
        equipment?: string[]
        status?: string
      }
      const room = await app.prisma.room.create({
        data: {
          code: body.code,
          name: body.name,
          nameEn: body.nameEn ?? null,
          capacity: body.capacity,
          equipment: body.equipment ?? [],
          status: body.status ?? 'available',
        },
      })
      return reply.code(201).send(room)
    }
  )

  app.patch(
    '/api/rooms/:id',
    {
      schema: {
        operationId: 'updateRoom',
        tags: ['Rooms'],
        summary: 'Обновить аудиторию',
        params: {
          type: 'object',
          properties: { id: { type: 'string' } },
          required: ['id'],
        },
        body: {
          type: 'object',
          properties: {
            code: { type: 'string' },
            name: { type: 'string' },
            nameEn: { type: 'string' },
            capacity: { type: 'number' },
            equipment: { type: 'array', items: { type: 'string' } },
            status: { type: 'string' },
          },
        },
        response: {
          200: {
            description: 'Updated',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    code: { type: 'string' },
                    name: { type: 'string' },
                    nameEn: { type: ['string', 'null'] },
                    capacity: { type: 'number' },
                    equipment: { type: 'array', items: { type: 'string' } },
                    status: { type: 'string' },
                  },
                },
              },
            },
          },
          404: {
            description: 'Not Found',
            content: { 'application/problem+json': { schema: ProblemDetails } },
          },
        },
      },
    },
    async (req, reply) => {
      const { id } = req.params as { id: string }
      const body = req.body as {
        code?: string
        name?: string
        nameEn?: string
        capacity?: number
        equipment?: string[]
        status?: string
      }
      const existing = await app.prisma.room.findUnique({ where: { id } })
      if (!existing) {
        return reply.code(404).type('application/problem+json').send({
          type: 'about:blank',
          title: 'Not Found',
          status: 404,
          detail: 'Room not found',
          instance: req.url,
        } satisfies ProblemDetails)
      }
      const updated = await app.prisma.room.update({
        where: { id },
        data: {
          code: body.code ?? existing.code,
          name: body.name ?? existing.name,
          nameEn: body.nameEn ?? existing.nameEn,
          capacity: body.capacity ?? existing.capacity,
          equipment: body.equipment ?? existing.equipment,
          status: body.status ?? existing.status,
        },
      })
      return reply.send(updated)
    }
  )

  app.delete(
    '/api/rooms/:id',
    {
      schema: {
        operationId: 'deleteRoom',
        tags: ['Rooms'],
        summary: 'Удалить аудиторию',
        params: {
          type: 'object',
          properties: { id: { type: 'string' } },
          required: ['id'],
        },
        response: {
          204: { description: 'Deleted' },
          404: {
            description: 'Not Found',
            content: { 'application/problem+json': { schema: ProblemDetails } },
          },
        },
      },
    },
    async (req, reply) => {
      const { id } = req.params as { id: string }
      const existing = await app.prisma.room.findUnique({ where: { id } })
      if (!existing) {
        return reply.code(404).type('application/problem+json').send({
          type: 'about:blank',
          title: 'Not Found',
          status: 404,
          detail: 'Room not found',
          instance: req.url,
        } satisfies ProblemDetails)
      }
      await app.prisma.room.delete({ where: { id } })
      return reply.code(204).send()
    }
  )

  app.get(
    '/api/bookings',
    {
      schema: {
        operationId: 'listBookings',
        tags: ['Bookings'],
        summary: 'Список бронирований',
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
                          roomId: { type: 'string' },
                          userId: { type: 'string' },
                          startTime: { type: 'string' },
                          endTime: { type: 'string' },
                          room: {
                            type: 'object',
                            properties: {
                              id: { type: 'string' },
                              code: { type: 'string' },
                              name: { type: 'string' },
                              nameEn: { type: ['string', 'null'] },
                            },
                          },
                          user: {
                            type: 'object',
                            properties: {
                              id: { type: 'string' },
                              firstName: { type: 'string' },
                              lastName: { type: 'string' },
                              login: { type: 'string' },
                            },
                          },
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
      const items = await app.prisma.booking.findMany({
        include: {
          room: { select: { id: true, code: true, name: true, nameEn: true } },
          user: { select: { id: true, firstName: true, lastName: true, login: true } },
        },
        orderBy: { startTime: 'asc' },
      })
      return {
        items: items.map((b) => ({
          id: b.id,
          roomId: b.roomId,
          userId: b.userId,
          startTime: b.startTime.toISOString(),
          endTime: b.endTime.toISOString(),
          room: b.room,
          user: b.user,
        })),
        page: 1,
        total: items.length,
      }
    }
  )

  app.post(
    '/api/bookings',
    {
      schema: {
        operationId: 'createBooking',
        tags: ['Bookings'],
        summary: 'Создать бронирование',
        body: {
          type: 'object',
          required: ['roomId', 'userId', 'startTime', 'endTime'],
          properties: {
            roomId: { type: 'string' },
            userId: { type: 'string' },
            startTime: { type: 'string' },
            endTime: { type: 'string' },
          },
        },
        response: {
          400: {
            description: 'Validation Error',
            content: { 'application/problem+json': { schema: ProblemDetails } },
          },
          201: {
            description: 'Created',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    roomId: { type: 'string' },
                    userId: { type: 'string' },
                    startTime: { type: 'string' },
                    endTime: { type: 'string' },
                  },
                },
              },
            },
          },
          409: {
            description: 'Conflict (пересечение по времени)',
            content: { 'application/problem+json': { schema: ProblemDetails } },
          },
        },
      },
    },
    async (req, reply) => {
      const body = req.body as {
        roomId: string
        userId: string
        startTime: string
        endTime: string
      }

      const start = new Date(body.startTime)
      const end = new Date(body.endTime)

      if (isNaN(start.getTime()) || isNaN(end.getTime()) || start >= end) {
        return reply.code(400).type('application/problem+json').send({
          type: 'about:blank',
          title: 'Validation Error',
          status: 400,
          detail: 'Invalid time range',
          instance: req.url,
        } satisfies ProblemDetails)
      }

      const conflict = await app.prisma.booking.findFirst({
        where: {
          roomId: body.roomId,
          AND: [{ startTime: { lt: end } }, { endTime: { gt: start } }],
        },
      })

      if (conflict) {
        return reply.code(409).type('application/problem+json').send({
          type: 'about:blank',
          title: 'Conflict',
          status: 409,
          detail: 'Room is already booked for this time interval',
          instance: req.url,
        } satisfies ProblemDetails)
      }

      const booking = await app.prisma.booking.create({
        data: {
          roomId: body.roomId,
          userId: body.userId,
          startTime: start,
          endTime: end,
        },
      })

      return reply.code(201).send({
        id: booking.id,
        roomId: booking.roomId,
        userId: booking.userId,
        startTime: booking.startTime.toISOString(),
        endTime: booking.endTime.toISOString(),
      })
    }
  )

  app.delete(
    '/api/bookings/:id',
    {
      schema: {
        operationId: 'deleteBooking',
        tags: ['Bookings'],
        summary: 'Удалить бронирование',
        params: {
          type: 'object',
          properties: { id: { type: 'string' } },
          required: ['id'],
        },
        response: {
          204: { description: 'Deleted' },
          404: {
            description: 'Not Found',
            content: { 'application/problem+json': { schema: ProblemDetails } },
          },
        },
      },
    },
    async (req, reply) => {
      const { id } = req.params as { id: string }
      const existing = await app.prisma.booking.findUnique({ where: { id } })
      if (!existing) {
        return reply.code(404).type('application/problem+json').send({
          type: 'about:blank',
          title: 'Not Found',
          status: 404,
          detail: 'Booking not found',
          instance: req.url,
        } satisfies ProblemDetails)
      }
      await app.prisma.booking.delete({ where: { id } })
      return reply.code(204).send()
    }
  )

  app.patch(
    '/api/bookings/:id',
    {
      schema: {
        operationId: 'updateBooking',
        tags: ['Bookings'],
        summary: 'Обновить бронирование',
        params: {
          type: 'object',
          properties: { id: { type: 'string' } },
          required: ['id'],
        },
        body: {
          type: 'object',
          properties: {
            startTime: { type: 'string' },
            endTime: { type: 'string' },
          },
        },
        response: {
          400: {
            description: 'Validation Error',
            content: { 'application/problem+json': { schema: ProblemDetails } },
          },
          200: {
            description: 'Updated',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    roomId: { type: 'string' },
                    userId: { type: 'string' },
                    startTime: { type: 'string' },
                    endTime: { type: 'string' },
                  },
                },
              },
            },
          },
          404: {
            description: 'Not Found',
            content: { 'application/problem+json': { schema: ProblemDetails } },
          },
          409: {
            description: 'Conflict',
            content: { 'application/problem+json': { schema: ProblemDetails } },
          },
        },
      },
    },
    async (req, reply) => {
      const { id } = req.params as { id: string }
      const body = req.body as { startTime?: string; endTime?: string }

      const existing = await app.prisma.booking.findUnique({ where: { id } })
      if (!existing) {
        return reply.code(404).type('application/problem+json').send({
          type: 'about:blank',
          title: 'Not Found',
          status: 404,
          detail: 'Booking not found',
          instance: req.url,
        } satisfies ProblemDetails)
      }

      const start = body.startTime ? new Date(body.startTime) : existing.startTime
      const end = body.endTime ? new Date(body.endTime) : existing.endTime

      if (isNaN(start.getTime()) || isNaN(end.getTime()) || start >= end) {
        return reply.code(400).type('application/problem+json').send({
          type: 'about:blank',
          title: 'Validation Error',
          status: 400,
          detail: 'Invalid time range',
          instance: req.url,
        } satisfies ProblemDetails)
      }

      const conflict = await app.prisma.booking.findFirst({
        where: {
          roomId: existing.roomId,
          id: { not: id },
          AND: [{ startTime: { lt: end } }, { endTime: { gt: start } }],
        },
      })

      if (conflict) {
        return reply.code(409).type('application/problem+json').send({
          type: 'about:blank',
          title: 'Conflict',
          status: 409,
          detail: 'Room is already booked for this time interval',
          instance: req.url,
        } satisfies ProblemDetails)
      }

      const updated = await app.prisma.booking.update({
        where: { id },
        data: { startTime: start, endTime: end },
      })

      return reply.send({
        id: updated.id,
        roomId: updated.roomId,
        userId: updated.userId,
        startTime: updated.startTime.toISOString(),
        endTime: updated.endTime.toISOString(),
      })
    }
  )

  app.post(
    '/api/auth/register',
    {
      schema: {
        operationId: 'register',
        tags: ['Auth'],
        summary: 'Регистрация пользователя',
        body: RegisterBody,
        response: {
          201: {
            description: 'Created',
            content: { 'application/json': { schema: AuthUser } },
          },
          409: {
            description: 'Login already exists',
            content: { 'application/problem+json': { schema: ProblemDetails } },
          },
        },
      },
    },
    async (req, reply) => {
      const body = req.body as RegisterBody
      const existing = await app.prisma.user.findUnique({ where: { login: body.login } })
      if (existing) {
        return reply.code(409).type('application/problem+json').send({
          type: 'about:blank',
          title: 'Conflict',
          status: 409,
          detail: 'Login already exists',
          instance: req.url,
        } satisfies ProblemDetails)
      }
      const hash = await bcrypt.hash(body.password, 10)
      const user = await app.prisma.user.create({
        data: {
          login: body.login,
          email: body.email,
          password: hash,
          firstName: body.firstName,
          lastName: body.lastName,
          role: 'user',
          occupation: body.occupation ?? null,
          emailVerified: false,
          verificationToken: crypto.randomUUID(),
        },
      })
      if (user.verificationToken) {
        await sendVerificationEmail(user.email, user.verificationToken)
      }
      return reply.code(201).send({
        id: user.id,
        login: user.login,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        occupation: user.occupation ?? null,
        locale: user.locale,
        theme: user.theme,
        emailVerified: user.emailVerified,
      })
    }
  )

  app.get(
    '/api/auth/verify-email',
    {
      schema: {
        operationId: 'verifyEmail',
        tags: ['Auth'],
        summary: 'Подтвердить email',
        querystring: {
          type: 'object',
          properties: { token: { type: 'string' } },
          required: ['token'],
        },
        response: {
          200: {
            description: 'OK',
            content: {
              'application/json': {
                schema: { type: 'object', properties: { ok: { type: 'boolean' } } },
              },
            },
          },
          400: {
            description: 'Invalid token',
            content: { 'application/problem+json': { schema: ProblemDetails } },
          },
        },
      },
    },
    async (req, reply) => {
      const { token } = req.query as { token: string }
      const user = await app.prisma.user.findFirst({ where: { verificationToken: token } })
      if (!user) {
        return reply.code(400).type('application/problem+json').send({
          type: 'about:blank',
          title: 'Invalid token',
          status: 400,
          detail: 'Verification token is invalid or expired',
          instance: req.url,
        } satisfies ProblemDetails)
      }
      await app.prisma.user.update({
        where: { id: user.id },
        data: { emailVerified: true, verificationToken: null },
      })
      return reply.send({ ok: true })
    }
  )

  app.post(
    '/api/auth/login',
    {
      schema: {
        operationId: 'login',
        tags: ['Auth'],
        summary: 'Вход в систему',
        body: LoginBody,
        response: {
          200: {
            description: 'OK',
            content: { 'application/json': { schema: AuthUser } },
          },
          401: {
            description: 'Invalid credentials',
            content: { 'application/problem+json': { schema: ProblemDetails } },
          },
          403: {
            description: 'Email not verified',
            content: { 'application/problem+json': { schema: ProblemDetails } },
          },
        },
      },
    },
    async (req, reply) => {
      const body = req.body as LoginBody
      const user = await app.prisma.user.findUnique({ where: { login: body.login } })
      if (!user) {
        return reply.code(401).type('application/problem+json').send({
          type: 'about:blank',
          title: 'Unauthorized',
          status: 401,
          detail: 'Invalid login or password',
          instance: req.url,
        } satisfies ProblemDetails)
      }
      const ok = await bcrypt.compare(body.password, user.password)
      if (!ok) {
        return reply.code(401).type('application/problem+json').send({
          type: 'about:blank',
          title: 'Unauthorized',
          status: 401,
          detail: 'Invalid login or password',
          instance: req.url,
        } satisfies ProblemDetails)
      }
      if (!user.emailVerified) {
        return reply.code(403).type('application/problem+json').send({
          type: 'about:blank',
          title: 'Email not verified',
          status: 403,
          detail: 'Please verify your email before signing in',
          instance: req.url,
        } satisfies ProblemDetails)
      }
      return reply.send({
        id: user.id,
        login: user.login,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        occupation: user.occupation ?? null,
        locale: user.locale,
        theme: user.theme,
        emailVerified: user.emailVerified,
      })
    }
  )

  app.get(
    '/api/auth/me/:id',
    {
      schema: {
        operationId: 'me',
        tags: ['Auth'],
        summary: 'Получить пользователя по id',
        params: {
          type: 'object',
          properties: { id: { type: 'string' } },
          required: ['id'],
        },
        response: {
          200: {
            description: 'OK',
            content: { 'application/json': { schema: AuthUser } },
          },
          404: {
            description: 'Not Found',
            content: { 'application/problem+json': { schema: ProblemDetails } },
          },
        },
      },
    },
    async (req, reply) => {
      const { id } = req.params as { id: string }
      const user = await app.prisma.user.findUnique({ where: { id } })
      if (!user) {
        return reply.code(404).type('application/problem+json').send({
          type: 'about:blank',
          title: 'Not Found',
          status: 404,
          detail: 'User not found',
          instance: req.url,
        } satisfies ProblemDetails)
      }
      return reply.send({
        id: user.id,
        login: user.login,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        occupation: user.occupation ?? null,
        locale: user.locale,
        theme: user.theme,
        emailVerified: user.emailVerified,
      })
    }
  )

  app.get(
    '/api/users/:id/favorites',
    {
      schema: {
        operationId: 'listFavorites',
        tags: ['Users'],
        summary: 'Список любимых аудиторий',
        params: {
          type: 'object',
          properties: { id: { type: 'string' } },
          required: ['id'],
        },
        response: {
          200: {
            description: 'OK',
            content: {
              'application/json': {
                schema: { type: 'array', items: { type: 'string' } },
              },
            },
          },
        },
      },
    },
    async (req) => {
      const { id } = req.params as { id: string }
      const favs = await app.prisma.userFavoriteRoom.findMany({ where: { userId: id } })
      return favs.map((f) => f.roomId)
    }
  )

  app.post(
    '/api/users/:id/favorites/:roomId',
    {
      schema: {
        operationId: 'addFavorite',
        tags: ['Users'],
        summary: 'Добавить аудиторию в любимые',
        params: {
          type: 'object',
          properties: { id: { type: 'string' }, roomId: { type: 'string' } },
          required: ['id', 'roomId'],
        },
        response: {
          201: { description: 'Created' },
        },
      },
    },
    async (req, reply) => {
      const { id, roomId } = req.params as { id: string; roomId: string }
      await app.prisma.userFavoriteRoom.upsert({
        where: { userId_roomId: { userId: id, roomId } },
        update: {},
        create: { userId: id, roomId },
      })
      return reply.code(201).send()
    }
  )

  app.delete(
    '/api/users/:id/favorites/:roomId',
    {
      schema: {
        operationId: 'removeFavorite',
        tags: ['Users'],
        summary: 'Удалить аудиторию из любимых',
        params: {
          type: 'object',
          properties: { id: { type: 'string' }, roomId: { type: 'string' } },
          required: ['id', 'roomId'],
        },
        response: {
          204: { description: 'Deleted' },
        },
      },
    },
    async (req, reply) => {
      const { id, roomId } = req.params as { id: string; roomId: string }
      await app.prisma.userFavoriteRoom.deleteMany({ where: { userId: id, roomId } })
      return reply.code(204).send()
    }
  )

  return app
}