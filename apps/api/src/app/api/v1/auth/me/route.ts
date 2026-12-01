import { getCurrentUser } from '@/lib/auth/service'
import { createRequestHandler, successResponse } from '@/lib/http/api-response'

export const GET = createRequestHandler(async (request) => {
  const user = await getCurrentUser(request)
  return successResponse(user)
})
