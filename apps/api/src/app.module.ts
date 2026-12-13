import { Module } from '@nestjs/common'
import { AuthModule } from './auth/auth.module'
import { HealthModule } from './health/health.module'
import { OpenApiModule } from './openapi/openapi.module'
import { AppController } from './app.controller'

@Module({
  imports: [AuthModule, HealthModule, OpenApiModule],
  controllers: [AppController],
})
export class AppModule {}
