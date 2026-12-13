import { Controller, Get } from '@nestjs/common'
import { openApiSpecification } from './specification'

@Controller('api/v1')
export class OpenApiController {
  @Get('openapi.json')
  getSpecification() {
    return openApiSpecification
  }
}
