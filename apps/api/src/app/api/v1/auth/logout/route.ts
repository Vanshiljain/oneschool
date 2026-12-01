import { createRequestHandler, requireSameOrigin, successResponse } from '@/lib/http/api-response'
import { logout } from '@/lib/auth/service'
import { clearSessionCookie } from '@/lib/auth/session'

export const POST = createRequestHandler(async (request, requestId) => {
  requireSameOrigin(request)
  await logout(request, requestId)

  const response = successResponse({ loggedOut: true })
  clearSessionCookie(response)
  return response
})
