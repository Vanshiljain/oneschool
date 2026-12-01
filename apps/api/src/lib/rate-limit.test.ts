import { describe, expect, it } from 'vitest'
import { ApiError } from './http/api-response'
import { enforceRateLimit } from './rate-limit'

describe('in-process rate limiter', () => {
  it('limits requests within a window and resets after expiry', () => {
    const key = `rate-limit-test-${crypto.randomUUID()}`
    enforceRateLimit(key, 2, 1_000, 10_000)
    enforceRateLimit(key, 2, 1_000, 10_001)

    expect(() => enforceRateLimit(key, 2, 1_000, 10_002)).toThrow(ApiError)
    expect(() => enforceRateLimit(key, 2, 1_000, 11_000)).not.toThrow()
  })
})
