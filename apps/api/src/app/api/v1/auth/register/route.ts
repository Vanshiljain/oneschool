import { createRequestHandler, readJson, requireSameOrigin, successResponse } from '@/lib/http/api-response'
import { getClientAddress, enforceRateLimit } from '@/lib/rate-limit'
import { registerSchoolSchema } from '@/lib/auth/schemas'
import { registerSchool } from '@/lib/auth/service'
import { setSessionCookie } from '@/lib/auth/session'

export const POST = createRequestHandler(async (request, requestId) => {
  requireSameOrigin(request)
  enforceRateLimit(`register:${getClientAddress(request)}`, 5, 60 * 60 * 1000)

  const input = registerSchoolSchema.parse(await readJson(request))
  const result = await registerSchool(input, requestId)
  const { sessionToken, ...data } = result
  const response = successResponse(data, 201)
  setSessionCookie(response, sessionToken)
  return response
})
