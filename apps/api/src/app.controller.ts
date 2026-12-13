import { Controller, Get, Header } from '@nestjs/common'

@Controller()
export class AppController {
  @Get()
  @Header('Content-Type', 'text/html; charset=utf-8')
  getHome() {
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>SchoolOS API</title></head><body><main><h1>SchoolOS API</h1><p>API version 1 is available under /api/v1.</p><p><a href="/api/v1/health">Health status</a></p><p><a href="/api/v1/openapi.json">OpenAPI specification</a></p></main></body></html>'
  }
}
