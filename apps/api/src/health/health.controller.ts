import { Controller, Get, Req } from '@nestjs/common'
import type { Request } from 'express'
import { ApiError, successBody } from '../lib/http/api-response'
import { logger } from '../lib/logger'
import { getPrisma } from '../lib/prisma'
import { getRequestId } from '../common/express-request.adapter'

@Controller('api/v1')
export class HealthController {
  @Get('health')
  async health(@Req() request: Request) {
    const requestId = getRequestId(request)
    try {
      await getPrisma().$queryRaw`SELECT 1`
    } catch (error) {
      logger.warn({ err: error, requestId }, 'Database health check failed')
      throw new ApiError('DATABASE_UNAVAILABLE', 'Database is unavailable', 503)
    }

    return successBody({ status: 'ok', database: 'ok' })
  }
}
