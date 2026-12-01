import { describe, expect, it } from 'vitest'
import { ApiError, requireSameOrigin } from './api-response'

describe('same-origin mutation guard', () => {
  it('allows requests from the request host', () => {
    const request = new Request('https://schoolos.example/api/v1/auth/logout', {
      headers: { origin: 'https://schoolos.example' },
    })

    expect(() => requireSameOrigin(request)).not.toThrow()
  })

  it('rejects cross-site and origin-less cookie mutations', () => {
    const crossSite = new Request('https://schoolos.example/api/v1/auth/logout', {
      headers: { origin: 'https://attacker.example' },
    })
    const missingOrigin = new Request('https://schoolos.example/api/v1/auth/logout')

    expect(() => requireSameOrigin(crossSite)).toThrow(ApiError)
    expect(() => requireSameOrigin(missingOrigin)).toThrowError(
      expect.objectContaining({ code: 'ORIGIN_REQUIRED' }),
    )
  })
})
