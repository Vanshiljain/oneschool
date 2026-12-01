import { ApiError } from '../http/api-response'

export const PERMISSIONS = [
  { key: 'TENANT_MANAGE', name: 'Manage school settings', module: 'tenancy' },
  { key: 'CAMPUS_MANAGE', name: 'Manage campuses', module: 'campuses' },
  { key: 'USER_MANAGE', name: 'Manage users', module: 'users' },
  { key: 'ROLE_MANAGE', name: 'Manage roles and permissions', module: 'users' },
  { key: 'AUDIT_READ', name: 'Read audit history', module: 'audit' },
  { key: 'STUDENT_VIEW', name: 'View students', module: 'students' },
  { key: 'STUDENT_CREATE', name: 'Create students', module: 'students' },
  { key: 'STUDENT_UPDATE', name: 'Update students', module: 'students' },
  { key: 'STUDENT_DELETE', name: 'Withdraw students', module: 'students' },
  { key: 'ATTENDANCE_VIEW', name: 'View attendance', module: 'attendance' },
  { key: 'ATTENDANCE_MARK', name: 'Mark attendance', module: 'attendance' },
  { key: 'ATTENDANCE_EDIT', name: 'Correct attendance', module: 'attendance' },
  { key: 'ATTENDANCE_APPROVE', name: 'Approve attendance corrections', module: 'attendance' },
  { key: 'FEE_VIEW', name: 'View fees', module: 'fees' },
  { key: 'FEE_DEMAND_CREATE', name: 'Create fee demands', module: 'fees' },
  { key: 'PAYMENT_RECORD', name: 'Record payments', module: 'payments' },
  { key: 'REFUND_APPROVE', name: 'Approve refunds', module: 'payments' },
  { key: 'TRANSPORT_VIEW', name: 'View transport', module: 'transport' },
  { key: 'TRANSPORT_TRIP_START', name: 'Start assigned trips', module: 'transport' },
  { key: 'TRANSPORT_TRIP_END', name: 'End assigned trips', module: 'transport' },
  { key: 'GPS_LOCATION_SUBMIT', name: 'Submit GPS locations', module: 'transport' },
] as const

export const PLATFORM_PERMISSIONS = [
  { key: 'PLATFORM_TENANT_MANAGE', name: 'Manage platform tenants', module: 'platform' },
] as const

export const PLATFORM_ROLE_DEFINITION = {
  key: 'PLATFORM_SUPER_ADMIN',
  name: 'Platform Super Administrator',
  permissionKeys: ['PLATFORM_TENANT_MANAGE'],
} as const

export type PermissionKey = (typeof PERMISSIONS)[number]['key']

const schoolWidePermissions = PERMISSIONS.map(({ key }) => key)

export const SCHOOL_ROLE_DEFINITIONS = [
  { key: 'SCHOOL_OWNER', name: 'School Owner', permissionKeys: schoolWidePermissions },
  {
    key: 'PRINCIPAL',
    name: 'Principal',
    permissionKeys: schoolWidePermissions.filter((key) => key !== 'TENANT_MANAGE'),
  },
  {
    key: 'ADMIN',
    name: 'Administrator',
    permissionKeys: schoolWidePermissions.filter((key) => key !== 'REFUND_APPROVE'),
  },
  {
    key: 'ACCOUNTANT',
    name: 'Accountant',
    permissionKeys: ['FEE_VIEW', 'FEE_DEMAND_CREATE', 'PAYMENT_RECORD'] as const,
  },
  {
    key: 'HR_MANAGER',
    name: 'HR Manager',
    permissionKeys: ['USER_MANAGE', 'AUDIT_READ'] as const,
  },
  {
    key: 'TEACHER',
    name: 'Teacher',
    permissionKeys: ['STUDENT_VIEW', 'ATTENDANCE_VIEW', 'ATTENDANCE_MARK'] as const,
  },
  {
    key: 'TRANSPORT_MANAGER',
    name: 'Transport Manager',
    permissionKeys: [
      'TRANSPORT_VIEW',
      'TRANSPORT_TRIP_START',
      'TRANSPORT_TRIP_END',
      'GPS_LOCATION_SUBMIT',
    ] as const,
  },
  {
    key: 'DRIVER',
    name: 'Driver',
    permissionKeys: ['TRANSPORT_TRIP_START', 'TRANSPORT_TRIP_END', 'GPS_LOCATION_SUBMIT'] as const,
  },
  { key: 'ATTENDANT', name: 'Attendant', permissionKeys: ['TRANSPORT_VIEW'] as const },
  {
    key: 'PARENT',
    name: 'Parent',
    permissionKeys: ['STUDENT_VIEW', 'TRANSPORT_VIEW'] as const,
  },
  { key: 'STUDENT', name: 'Student', permissionKeys: ['STUDENT_VIEW'] as const },
] as const

export function hasPermission(granted: readonly string[], required: string) {
  return granted.includes(required)
}

export function requirePermission(granted: readonly string[], required: string) {
  if (!hasPermission(granted, required)) {
    throw new ApiError('ACCESS_DENIED', 'You do not have permission to perform this action', 403)
  }
}
