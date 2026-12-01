import { ApiError } from './http/api-response'

type WindowEntry = { count: number; resetAt: number }
const windows = new Map<string, WindowEntry>()

export function enforceRateLimit(key: string, limit: number, windowMs: number, now = Date.now()) {
  let entry = windows.get(key)

  if (!entry || entry.resetAt <= now) {
    if (windows.size > 10_000) {
      for (const [entryKey, value] of windows) {
        if (value.resetAt <= now) windows.delete(entryKey)
      }
    }
    if (windows.size > 10_000) {
      throw new ApiError('RATE_LIMITED', 'Too many requests. Please try again later.', 429)
    }
    entry = { count: 0, resetAt: now + windowMs }
    windows.set(key, entry)
  }

  if (entry.count >= limit) {
    throw new ApiError('RATE_LIMITED', 'Too many requests. Please try again later.', 429)
  }

  entry.count += 1
}

export function getClientAddress(request: Request) {
  const forwardedFor = request.headers.get('x-forwarded-for')
  if (forwardedFor) return forwardedFor.split(',')[0].trim().slice(0, 64)
  return request.headers.get('x-real-ip')?.slice(0, 64) ?? 'unknown'
}
