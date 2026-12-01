import { randomUUID } from 'node:crypto'
import { ZodError } from 'zod'
import { logger } from '../logger'

export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
    readonly details?: Array<{ path: string; message: string }>,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

type ApiHandler = (request: Request, requestId: string) => Promise<Response>

export function successResponse<T>(data: T, status = 200, meta?: Record<string, unknown>) {
  return Response.json({ success: true, data, ...(meta ? { meta } : {}) }, { status })
}

export function errorResponse(
  code: string,
  message: string,
  status: number,
  details?: Array<{ path: string; message: string }>,
) {
  return Response.json(
    { success: false, error: { code, message, ...(details ? { details } : {}) } },
    { status },
  )
}

export function withApiErrors(handler: ApiHandler): ApiHandler {
  return async (request, requestId) => {
    const id = isRequestId(requestId) ? requestId : randomUUID()

    try {
      const response = await handler(request, id)
      response.headers.set('X-Request-Id', id)
      return response
    } catch (error) {
      if (error instanceof ApiError) {
        return withRequestId(errorResponse(error.code, error.message, error.status, error.details), id)
      }

      if (error instanceof ZodError) {
        const details = error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        }))
        return withRequestId(errorResponse('VALIDATION_ERROR', 'Invalid request', 400, details), id)
      }

      const errorCode = getPrismaErrorCode(error)
      if (errorCode === 'P2002') {
        return withRequestId(
          errorResponse('RESOURCE_CONFLICT', 'A record with the provided unique value already exists', 409),
          id,
        )
      }

      logger.error({ err: error, requestId: id }, 'Unhandled API error')
      return withRequestId(errorResponse('INTERNAL_ERROR', 'An unexpected error occurred', 500), id)
    }
  }
}

function withRequestId(response: Response, requestId: string) {
  response.headers.set('X-Request-Id', requestId)
  return response
}

function isRequestId(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
}

function getPrismaErrorCode(error: unknown) {
  if (typeof error !== 'object' || error === null || !('code' in error)) return undefined
  return typeof error.code === 'string' ? error.code : undefined
}

export function createRequestHandler(handler: ApiHandler) {
  return (request: Request) => {
    const requestId = request.headers.get('x-request-id') ?? randomUUID()
    return withApiErrors(handler)(request, requestId)
  }
}

export async function readJson(request: Request) {
  try {
    return await request.json()
  } catch {
    throw new ApiError('INVALID_JSON', 'Request body must be valid JSON', 400)
  }
}

export function requireSameOrigin(request: Request) {
  const origin = request.headers.get('origin')
  if (!origin) {
    throw new ApiError('ORIGIN_REQUIRED', 'An Origin header is required for this request', 403)
  }

  let originUrl: URL
  try {
    originUrl = new URL(origin)
    if (originUrl.protocol !== 'https:' && originUrl.protocol !== 'http:') {
      throw new Error('Unsupported origin protocol')
    }
  } catch {
    throw new ApiError('ORIGIN_NOT_ALLOWED', 'Request origin is not allowed', 403)
  }

  let expectedOrigin: URL
  try {
    const configuredOrigin = process.env.APP_ORIGIN
    if (configuredOrigin) {
      expectedOrigin = new URL(configuredOrigin)
    } else {
      const requestUrl = new URL(request.url)
      const protocol = request.headers.get('x-forwarded-proto') ?? requestUrl.protocol.slice(0, -1)
      const host = request.headers.get('host') ?? requestUrl.host
      expectedOrigin = new URL(`${protocol}://${host}`)
    }
  } catch {
    throw new ApiError('SERVER_CONFIGURATION_ERROR', 'Request origin validation is not configured', 500)
  }

  if (originUrl.origin.toLowerCase() !== expectedOrigin.origin.toLowerCase()) {
    throw new ApiError('ORIGIN_NOT_ALLOWED', 'Request origin is not allowed', 403)
  }
}
