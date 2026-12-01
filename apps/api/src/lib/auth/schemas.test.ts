import { describe, expect, it } from 'vitest'
import { loginSchema, registerSchoolSchema } from './schemas'

describe('authentication input validation', () => {
  it('normalizes tenant slugs and emails during registration', () => {
    const result = registerSchoolSchema.parse({
      schoolName: 'North School',
      schoolSlug: 'North-School',
      ownerName: 'School Owner',
      email: 'OWNER@EXAMPLE.COM',
      password: 'a-long-safe-password',
    })

    expect(result.schoolSlug).toBe('north-school')
    expect(result.email).toBe('owner@example.com')
  })

  it('rejects passwords that bcrypt would truncate by UTF-8 byte length', () => {
    expect(() =>
      registerSchoolSchema.parse({
        schoolName: 'North School',
        schoolSlug: 'north-school',
        ownerName: 'School Owner',
        email: 'owner@example.com',
        password: 'a'.repeat(71) + 'é',
      }),
    ).toThrow()
  })

  it('requires an explicit school slug for login', () => {
    expect(() => loginSchema.parse({ email: 'owner@example.com', password: 'valid-password' })).toThrow()
  })

  it('rejects login passwords that exceed bcrypt UTF-8 byte limit', () => {
    expect(() =>
      loginSchema.parse({
        tenantSlug: 'north-school',
        email: 'owner@example.com',
        password: 'é'.repeat(37),
      }),
    ).toThrow()
  })
})
