import { randomUUID } from 'node:crypto'
import {
  MembershipStatus,
  TenantStatus,
  UserStatus,
  type Prisma,
} from '../../../generated/prisma/client'
import bcrypt from 'bcryptjs'
import { ApiError } from '../http/api-response'
import { getPrisma } from '../prisma'
import { withTenantContext } from '../tenant/context'
import { PERMISSIONS, SCHOOL_ROLE_DEFINITIONS } from './permissions'
import { type LoginInput, type RegisterSchoolInput } from './schemas'
import { hashSessionToken, insertSession, readSessionToken } from './session'

const DUMMY_PASSWORD_HASH = bcrypt.hash(randomUUID(), 12)

const membershipInclude = {
  user: {
    select: { id: true, email: true, fullName: true, phone: true, status: true },
  },
  campusScopes: {
    include: { campus: { select: { id: true, name: true, code: true } } },
  },
  roles: {
    include: {
      role: {
        include: {
          permissions: { include: { permission: { select: { key: true } } } },
        },
      },
    },
  },
  tenant: { select: { id: true, name: true, slug: true } },
} satisfies Prisma.UserMembershipInclude

type MembershipWithAccess = Prisma.UserMembershipGetPayload<{ include: typeof membershipInclude }>

export async function registerSchool(input: RegisterSchoolInput, requestId: string) {
  const passwordHash = await bcrypt.hash(input.password, 12)
  const tenantId = randomUUID()
  const campusId = randomUUID()

  return withTenantContext(tenantId, async (transaction) => {
    await transaction.tenant.create({
      data: { id: tenantId, name: input.schoolName, slug: input.schoolSlug },
    })
    const campus = await transaction.campus.create({
      data: {
        id: campusId,
        tenantId,
        name: input.campusName ?? `${input.schoolName} Campus`,
        code: 'MAIN',
      },
    })
    const user = await transaction.user.create({
      data: { email: input.email, fullName: input.ownerName, passwordHash },
    })
    const membership = await transaction.userMembership.create({
      data: { tenantId, userId: user.id },
    })
    await transaction.membershipCampus.create({
      data: { tenantId, membershipId: membership.id, campusId },
    })

    await transaction.permission.createMany({
      data: PERMISSIONS.map((permission) => ({
        key: permission.key,
        name: permission.name,
        module: permission.module,
      })),
      skipDuplicates: true,
    })

    const permissions = await transaction.permission.findMany({
      where: { key: { in: PERMISSIONS.map(({ key }) => key) } },
      select: { id: true, key: true },
    })
    const permissionIdByKey = new Map(permissions.map(({ key, id }) => [key, id]))
    let ownerRoleId: string | undefined

    for (const definition of SCHOOL_ROLE_DEFINITIONS) {
      const role = await transaction.role.create({
        data: {
          tenantId,
          key: definition.key,
          name: definition.name,
          isSystem: true,
        },
      })

      const rolePermissionRows = definition.permissionKeys.flatMap((key) => {
        const permissionId = permissionIdByKey.get(key)
        return permissionId ? [{ tenantId, roleId: role.id, permissionId }] : []
      })

      if (rolePermissionRows.length > 0) {
        await transaction.rolePermission.createMany({ data: rolePermissionRows })
      }

      if (definition.key === 'SCHOOL_OWNER') ownerRoleId = role.id
    }

    if (!ownerRoleId) {
      throw new ApiError('SERVER_CONFIGURATION_ERROR', 'School owner role could not be initialized', 500)
    }

    await transaction.userRole.create({
      data: { tenantId, membershipId: membership.id, roleId: ownerRoleId },
    })
    await transaction.auditLog.create({
      data: {
        tenantId,
        actorUserId: user.id,
        action: 'SCHOOL_REGISTERED',
        entityType: 'Tenant',
        entityId: tenantId,
        requestId,
        afterData: { tenantName: input.schoolName, campusId },
      },
    })

    const session = await insertSession(transaction, user.id, tenantId, membership.id)
    const access = await transaction.userMembership.findUniqueOrThrow({
      where: { id: membership.id },
      include: membershipInclude,
    })

    return {
      sessionToken: session.token,
      expiresAt: session.expiresAt,
      user: toMembershipView(access),
      tenant: { id: tenantId, name: input.schoolName, slug: input.schoolSlug },
      campus: { id: campus.id, name: campus.name, code: campus.code },
    }
  })
}

export async function login(input: LoginInput, requestId: string) {
  const user = await getPrisma().user.findUnique({
    where: { email: input.email },
    select: { id: true, email: true, fullName: true, passwordHash: true, status: true, deletedAt: true },
  })
  const dummyHash = await DUMMY_PASSWORD_HASH
  const validPassword = await bcrypt.compare(input.password, user?.passwordHash ?? dummyHash)

  if (!user || !validPassword || user.status !== UserStatus.ACTIVE || user.deletedAt) {
    throw invalidCredentials()
  }

  const tenants = await getPrisma().$queryRaw<Array<{ id: string | null }>>`
    SELECT public.resolve_tenant_id_by_slug(${input.tenantSlug}) AS id
  `
  const tenantId = tenants[0]?.id
  if (!tenantId) throw invalidCredentials()

  return withTenantContext(tenantId, async (transaction) => {
    const membership = await transaction.userMembership.findFirst({
      where: {
        tenantId,
        userId: user.id,
        status: MembershipStatus.ACTIVE,
        tenant: { status: TenantStatus.ACTIVE, deletedAt: null },
      },
      include: membershipInclude,
    })

    if (!membership || membership.user.status !== UserStatus.ACTIVE) throw invalidCredentials()

    const session = await insertSession(transaction, user.id, tenantId, membership.id)
    await transaction.auditLog.create({
      data: {
        tenantId,
        actorUserId: user.id,
        action: 'USER_LOGGED_IN',
        entityType: 'Session',
        requestId,
      },
    })

    return {
      sessionToken: session.token,
      expiresAt: session.expiresAt,
      user: toMembershipView(membership),
      tenant: membership.tenant,
    }
  })
}

export async function getCurrentUser(request: Request) {
  const token = readSessionToken(request)
  if (!token) throw new ApiError('UNAUTHENTICATED', 'Authentication is required', 401)

  const session = await getPrisma().session.findUnique({
    where: { tokenHash: hashSessionToken(token) },
    select: {
      id: true,
      tenantId: true,
      membershipId: true,
      userId: true,
      expiresAt: true,
      revokedAt: true,
    },
  })

  if (!session || session.revokedAt || session.expiresAt <= new Date()) {
    throw new ApiError('UNAUTHENTICATED', 'Authentication is required', 401)
  }

  const membership = await withTenantContext(session.tenantId, (transaction) =>
    transaction.userMembership.findFirst({
      where: {
        id: session.membershipId,
        tenantId: session.tenantId,
        userId: session.userId,
        status: MembershipStatus.ACTIVE,
        user: { status: UserStatus.ACTIVE, deletedAt: null },
        tenant: { status: TenantStatus.ACTIVE, deletedAt: null },
      },
      include: membershipInclude,
    }),
  )

  if (!membership) throw new ApiError('UNAUTHENTICATED', 'Authentication is required', 401)
  return toMembershipView(membership)
}

export async function logout(request: Request, requestId: string) {
  const token = readSessionToken(request)
  if (!token) return

  const tokenHash = hashSessionToken(token)
  const session = await getPrisma().session.findUnique({
    where: { tokenHash },
    select: { id: true, tenantId: true, userId: true, revokedAt: true },
  })
  if (!session || session.revokedAt) return

  await withTenantContext(session.tenantId, async (transaction) => {
    await transaction.session.updateMany({
      where: { id: session.id, tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    })
    await transaction.auditLog.create({
      data: {
        tenantId: session.tenantId,
        actorUserId: session.userId,
        action: 'USER_LOGGED_OUT',
        entityType: 'Session',
        entityId: session.id,
        requestId,
      },
    })
  })
}

function toMembershipView(membership: MembershipWithAccess) {
  const permissionKeys = [
    ...new Set(
      membership.roles.flatMap(({ role }) =>
        role.permissions.map(({ permission }) => permission.key),
      ),
    ),
  ].sort()

  return {
    id: membership.user.id,
    email: membership.user.email,
    fullName: membership.user.fullName,
    phone: membership.user.phone,
    roles: membership.roles.map(({ role }) => ({ key: role.key, name: role.name })),
    permissions: permissionKeys,
    campuses: membership.campusScopes.map(({ campus }) => ({
      id: campus.id,
      name: campus.name,
      code: campus.code,
    })),
  }
}

function invalidCredentials() {
  return new ApiError('INVALID_CREDENTIALS', 'Email, password, or school is incorrect', 401)
}
