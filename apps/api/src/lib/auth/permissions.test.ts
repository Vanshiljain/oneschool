import { describe, expect, it } from 'vitest'
import { ApiError } from '../http/api-response'
import { assertCampusAccess, assertTenantAccess } from '../tenant/access'
import {
  hasPermission,
  PERMISSIONS,
  PLATFORM_ROLE_DEFINITION,
  requirePermission,
  SCHOOL_ROLE_DEFINITIONS,
} from './permissions'

describe('permission checks', () => {
  it('uses explicit permissions rather than role names', () => {
    expect(hasPermission(['STUDENT_VIEW'], 'STUDENT_VIEW')).toBe(true)
    expect(hasPermission(['STUDENT_VIEW'], 'PAYMENT_RECORD')).toBe(false)
    expect(() => requirePermission(['STUDENT_VIEW'], 'PAYMENT_RECORD')).toThrow(ApiError)
  })

  it('keeps platform-admin grants separate from tenant roles', () => {
    expect(PERMISSIONS.some(({ key }) => key.startsWith('PLATFORM_'))).toBe(false)
    expect(PLATFORM_ROLE_DEFINITION.key).toBe('PLATFORM_SUPER_ADMIN')
    expect(SCHOOL_ROLE_DEFINITIONS.find(({ key }) => key === 'SCHOOL_OWNER')?.permissionKeys).not.toContain(
      'PLATFORM_TENANT_MANAGE',
    )
  })

  it('denies access when a resource belongs to another tenant', () => {
    expect(() => assertTenantAccess('tenant-a', 'tenant-b')).toThrowError(
      expect.objectContaining({ code: 'ACCESS_DENIED', status: 403 }),
    )
    expect(() => assertTenantAccess('tenant-a', 'tenant-a')).not.toThrow()
  })

  it('denies campus access unless the membership has an explicit campus scope', () => {
    expect(() => assertCampusAccess(['campus-a'], 'campus-b')).toThrowError(
      expect.objectContaining({ code: 'ACCESS_DENIED', status: 403 }),
    )
    expect(() => assertCampusAccess(['campus-a'], 'campus-a')).not.toThrow()
  })
})
