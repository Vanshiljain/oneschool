import type { Request as ExpressRequest } from 'express'

export function toWebRequest(request: ExpressRequest) {
  const headers = new Headers()

  for (const [name, value] of Object.entries(request.headers)) {
    if (typeof value === 'string') headers.set(name, value)
    else if (Array.isArray(value)) headers.set(name, value.join(', '))
  }

  if (!headers.has('x-real-ip') && request.ip) {
    headers.set('x-real-ip', request.ip)
  }

  const host = request.get('host') ?? 'localhost'
  const protocol = request.get('x-forwarded-proto') ?? request.protocol
  const init: RequestInit = {
    method: request.method,
    headers,
  }

  if (request.method !== 'GET' && request.method !== 'HEAD' && request.body !== undefined) {
    init.body = JSON.stringify(request.body)
  }

  return new Request(`${protocol}://${host}${request.originalUrl}`, init)
}

export function getRequestId(request: ExpressRequest) {
  const value = request.header('x-request-id')
  return value && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
    ? value
    : 'unknown'
}
