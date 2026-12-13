import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
} from '@nestjs/common'
import type { Request, Response } from 'express'
import { getClientAddress, enforceRateLimit } from '../lib/rate-limit'
import { loginSchema, registerSchoolSchema } from '../lib/auth/schemas'
import {
  createClearedSessionCookie,
  createSessionCookie,
} from '../lib/auth/session'
import { getCurrentUser, login, logout, registerSchool } from '../lib/auth/service'
import {
  readJson,
  requireSameOrigin,
  successBody,
} from '../lib/http/api-response'
import {
  getRequestId,
  toWebRequest,
} from '../common/express-request.adapter'

@Controller('api/v1/auth')
export class AuthController {
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const webRequest = toWebRequest(request)
    requireSameOrigin(webRequest)
    enforceRateLimit(`register:${getClientAddress(webRequest)}`, 5, 60 * 60 * 1000)

    const input = registerSchoolSchema.parse(await readJson(webRequest))
    const result = await registerSchool(input, getRequestId(request))
    const { sessionToken, ...data } = result
    response.setHeader('Set-Cookie', createSessionCookie(sessionToken))
    return successBody(data)
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const webRequest = toWebRequest(request)
    requireSameOrigin(webRequest)
    enforceRateLimit(`login:${getClientAddress(webRequest)}`, 10, 15 * 60 * 1000)

    const input = loginSchema.parse(await readJson(webRequest))
    const result = await login(input, getRequestId(request))
    const { sessionToken, ...data } = result
    response.setHeader('Set-Cookie', createSessionCookie(sessionToken))
    return successBody(data)
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const webRequest = toWebRequest(request)
    requireSameOrigin(webRequest)
    await logout(webRequest, getRequestId(request))

    response.setHeader('Set-Cookie', createClearedSessionCookie())
    return successBody({ loggedOut: true })
  }

  @Get('me')
  async me(@Req() request: Request) {
    const user = await getCurrentUser(toWebRequest(request))
    return successBody(user)
  }
}
