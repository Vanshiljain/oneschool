import { ApiError } from '../http/api-response'

export function assertTenantAccess(sessionTenantId: string, resourceTenantId: string) {
  if (sessionTenantId !== resourceTenantId) {
    throw new ApiError('ACCESS_DENIED', 'You do not have access to this resource', 403)
  }
}

export function assertCampusAccess(authorizedCampusIds: readonly string[], campusId: string) {
  if (!authorizedCampusIds.includes(campusId)) {
    throw new ApiError('ACCESS_DENIED', 'You do not have access to this campus', 403)
  }
}
