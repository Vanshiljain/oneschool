import { createHash, createHmac, randomBytes } from 'node:crypto'
import { ApiError } from '../http/api-response'
import type { Prisma } from '@generated/client'

export const SESSION_COOKIE_NAME = 'schoolos_session'
export const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7

export function createOpaqueSessionToken() {
  return randomBytes(32).toString('base64url')
}

export function hashSessionToken(token: string) {
  const secret = process.env.AUTH_SECRET
  if (!secret || secret.length < 32) {
    throw new ApiError('SERVER_CONFIGURATION_ERROR', 'Authentication is not configured', 500)
  }
  return createHmac('sha256', secret).update(token).digest('hex')
}

export function readSessionToken(request: Request) {
  const cookieHeader = request.headers.get('cookie') ?? ''
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE_NAME}=([^;]+)`))
  if (!match) return undefined

  try {
    return decodeURIComponent(match[1])
  } catch {
    return undefined
  }
}

export function setSessionCookie(response: Response, token: string) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  response.headers.append(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DURATION_SECONDS}${secure}`,
  )
}

export function clearSessionCookie(response: Response) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  response.headers.append(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`,
  )
}

export async function insertSession(
  transaction: Prisma.TransactionClient,
  userId: string,
  tenantId: string,
  membershipId: string,
) {
  const token = createOpaqueSessionToken()
  const expiresAt = new Date(Date.now() + SESSION_DURATION_SECONDS * 1000)

  await transaction.session.create({
    data: {
      userId,
      tenantId,
      membershipId,
      tokenHash: hashSessionToken(token),
      expiresAt,
    },
  })

  return { token, expiresAt }
}

export function hashResetToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}
