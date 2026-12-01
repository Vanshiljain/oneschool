import { createRequestHandler, readJson, requireSameOrigin, successResponse } from '@/lib/http/api-response'
import { loginSchema } from '@/lib/auth/schemas'
import { login } from '@/lib/auth/service'
import { getClientAddress, enforceRateLimit } from '@/lib/rate-limit'
import { setSessionCookie } from '@/lib/auth/session'

export const POST = createRequestHandler(async (request, requestId) => {
  requireSameOrigin(request)
  enforceRateLimit(`login:${getClientAddress(request)}`, 10, 15 * 60 * 1000)

  const input = loginSchema.parse(await readJson(request))
  const result = await login(input, requestId)
  const { sessionToken, ...data } = result
  const response = successResponse(data)
  setSessionCookie(response, sessionToken)
  return response
})
