import { ApiError, createRequestHandler, successResponse } from '@/lib/http/api-response'
import { logger } from '@/lib/logger'
import { getPrisma } from '@/lib/prisma'

export const GET = createRequestHandler(async (_request, requestId) => {
  try {
    await getPrisma().$queryRaw`SELECT 1`
  } catch (error) {
    logger.warn({ err: error, requestId }, 'Database health check failed')
    throw new ApiError('DATABASE_UNAVAILABLE', 'Database is unavailable', 503)
  }

  return successResponse({ status: 'ok', database: 'ok' })
})
