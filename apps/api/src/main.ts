import 'reflect-metadata'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { NestFactory } from '@nestjs/core'
import { config as loadEnv } from 'dotenv'
import type { NextFunction, Request, Response } from 'express'
import { AppModule } from './app.module'
import { ApiExceptionFilter } from './common/api-exception.filter'

loadEnv({ path: resolve(process.cwd(), '../../.env') })

async function bootstrap() {
  const app = await NestFactory.create(AppModule)
  app.getHttpAdapter().getInstance().disable('x-powered-by')
  app.use((_request: Request, response: Response, next: NextFunction) => {
    response.setHeader('X-Content-Type-Options', 'nosniff')
    response.setHeader('X-Frame-Options', 'DENY')
    response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
    response.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')

    const requestId = _request.header('x-request-id')
    const id = isRequestId(requestId) ? requestId : randomUUID()
    response.setHeader('X-Request-Id', id)
    _request.headers['x-request-id'] = id
    next()
  })
  app.useGlobalFilters(new ApiExceptionFilter())
  app.enableShutdownHooks()
  await app.listen(Number(process.env.PORT ?? 4000), '0.0.0.0')
}

function isRequestId(value: string | undefined): value is string {
  return value !== undefined
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
}

void bootstrap()
