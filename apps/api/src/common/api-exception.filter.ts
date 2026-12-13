import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
} from '@nestjs/common'
import type { Request, Response } from 'express'
import { ZodError } from 'zod'
import { logger } from '../lib/logger'
import { ApiError } from '../lib/http/api-response'
import { getRequestId } from './express-request.adapter'

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const context = host.switchToHttp()
    const request = context.getRequest<Request>()
    const response = context.getResponse<Response>()
    const requestId = getRequestId(request)

    response.setHeader('X-Request-Id', requestId)

    if (exception instanceof ApiError) {
      return response.status(exception.status).json({
        success: false,
        error: {
          code: exception.code,
          message: exception.message,
          ...(exception.details ? { details: exception.details } : {}),
        },
      })
    }

    if (exception instanceof ZodError) {
      return response.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid request',
          details: exception.issues.map((issue) => ({
            path: issue.path.join('.'),
            message: issue.message,
          })),
        },
      })
    }

    if (isMalformedJson(exception)) {
      return response.status(400).json({
        success: false,
        error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON' },
      })
    }

    if (getPrismaErrorCode(exception) === 'P2002') {
      return response.status(409).json({
        success: false,
        error: {
          code: 'RESOURCE_CONFLICT',
          message: 'A record with the provided unique value already exists',
        },
      })
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus()
      return response.status(status).json({
        success: false,
        error: {
          code: status === 404 ? 'NOT_FOUND' : 'HTTP_ERROR',
          message: status === 404 ? 'Not found' : exception.message,
        },
      })
    }

    logger.error({ err: exception, requestId }, 'Unhandled API error')
    return response.status(500).json({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' },
    })
  }
}

function isMalformedJson(error: unknown): error is SyntaxError & { status: number } {
  return error instanceof SyntaxError
    && typeof error === 'object'
    && error !== null
    && 'status' in error
    && error.status === 400
}

function getPrismaErrorCode(error: unknown) {
  if (typeof error !== 'object' || error === null || !('code' in error)) return undefined
  return typeof error.code === 'string' ? error.code : undefined
}
