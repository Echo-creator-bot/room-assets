import type { FastifyError, FastifySchemaValidationError } from 'fastify'
import type { SchemaErrorDataVar } from 'fastify/types/schema.js'
import { Type as T, type Static } from '@sinclair/typebox'

export class ValidationProblem extends Error implements FastifyError {
  public readonly name = 'ValidationError'
  public readonly code = 'FST_ERR_VALIDATION'
  public readonly statusCode = 400
  public readonly validation: FastifySchemaValidationError[]
  public readonly validationContext: SchemaErrorDataVar

  constructor(
    message: string,
    errs: FastifySchemaValidationError[],
    ctx: SchemaErrorDataVar,
    options?: ErrorOptions
  ) {
    super(message, options)
    this.validation = errs
    this.validationContext = ctx
  }
}

export const ProblemDetails = T.Object(
  {
    type: T.String({ description: 'URI с подробным описанием ошибки (по умолчанию about:blank)' }),
    title: T.String({ description: 'Короткое человекочитаемое резюме проблемы' }),
    status: T.Integer({ minimum: 100, maximum: 599, description: 'HTTP-статус' }),
    detail: T.Optional(T.String()),
    instance: T.Optional(T.String()),
    errorsText: T.Optional(T.String()),
  },
  { additionalProperties: true }
)
export type ProblemDetails = Static<typeof ProblemDetails>

export const User = T.Object({
  id: T.String(),
  login: T.String(),
  firstName: T.String(),
  lastName: T.String(),
  role: T.String(),
})
export type User = Static<typeof User>

export const Health = T.Object({
  ok: T.Boolean({ description: 'Флаг готовности сервиса' }),
})
export type Health = Static<typeof Health>
export const AuthUser = T.Object({
  id: T.String(),
  login: T.String(),
  email: T.String(),
  firstName: T.String(),
  lastName: T.String(),
  role: T.String(),
  occupation: T.Union([T.String(), T.Null()]),
  locale: T.String(),
  theme: T.String(),
  emailVerified: T.Boolean(),
})
export type AuthUser = Static<typeof AuthUser>

export const RegisterBody = T.Object({
  login: T.String({ minLength: 3 }),
  email: T.String({ format: 'email' }),
  password: T.String({ minLength: 4 }),
  firstName: T.String({ minLength: 1 }),
  lastName: T.String({ minLength: 1 }),
  occupation: T.Optional(T.String()),
})
export type RegisterBody = Static<typeof RegisterBody>

export const LoginBody = T.Object({
  login: T.String(),
  password: T.String(),
})
export type LoginBody = Static<typeof LoginBody>