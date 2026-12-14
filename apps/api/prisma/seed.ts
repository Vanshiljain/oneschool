import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../generated/prisma/client'
import bcrypt from 'bcryptjs'
import { config as loadEnv } from 'dotenv'
import {
  PERMISSIONS,
  PLATFORM_PERMISSIONS,
  PLATFORM_ROLE_DEFINITION,
  SCHOOL_ROLE_DEFINITIONS,
} from '../src/lib/auth/permissions'
import { logger } from '../src/lib/logger'

loadEnv({ path: resolve(process.cwd(), '../../.env') })

const connectionString = process.env.DATABASE_URL
if (!connectionString) throw new Error('DATABASE_URL must be configured to run the seed script')
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) })
const tenantId = '11111111-1111-4111-8111-111111111111'
const campusId = '22222222-2222-4222-8222-222222222222'
const demoEmail = 'owner@schoolos-demo.test'
const demoPassword = 'SchoolOS-Demo-2026!'

// One development login per school role. Every account shares demoPassword.
const DEMO_USERS = [
  { id: '33333333-3333-4333-8333-333333333333', email: demoEmail, fullName: 'Demo School Owner', roleKey: 'SCHOOL_OWNER' },
  { email: 'principal@schoolos-demo.test', fullName: 'Anita Sharma (Principal)', roleKey: 'PRINCIPAL' },
  { email: 'admin@schoolos-demo.test', fullName: 'Rahul Verma (Administrator)', roleKey: 'ADMIN' },
  { email: 'accountant@schoolos-demo.test', fullName: 'Priya Nair (Accountant)', roleKey: 'ACCOUNTANT' },
  { email: 'hr@schoolos-demo.test', fullName: 'Vikram Singh (HR Manager)', roleKey: 'HR_MANAGER' },
  { email: 'teacher@schoolos-demo.test', fullName: 'Meera Iyer (Teacher)', roleKey: 'TEACHER' },
  { email: 'transport@schoolos-demo.test', fullName: 'Arjun Rao (Transport Manager)', roleKey: 'TRANSPORT_MANAGER' },
  { email: 'driver@schoolos-demo.test', fullName: 'Suresh Kumar (Driver)', roleKey: 'DRIVER' },
  { email: 'attendant@schoolos-demo.test', fullName: 'Kavita Devi (Attendant)', roleKey: 'ATTENDANT' },
  { email: 'parent@schoolos-demo.test', fullName: 'Neha Gupta (Parent)', roleKey: 'PARENT' },
  { email: 'student@schoolos-demo.test', fullName: 'Aarav Gupta (Student)', roleKey: 'STUDENT' },
] as const

async function seed() {
  const passwordHash = await bcrypt.hash(demoPassword, 12)

  await prisma.permission.createMany({
    data: PLATFORM_PERMISSIONS.map((permission) => ({
      key: permission.key,
      name: permission.name,
      module: permission.module,
    })),
    skipDuplicates: true,
  })
  const platformPermission = await prisma.permission.findUniqueOrThrow({
    where: { key: PLATFORM_ROLE_DEFINITION.permissionKeys[0] },
    select: { id: true },
  })
  const platformRole = await prisma.platformRole.upsert({
    where: { key: PLATFORM_ROLE_DEFINITION.key },
    update: { name: PLATFORM_ROLE_DEFINITION.name },
    create: {
      id: '66666666-6666-4666-8666-666666666666',
      key: PLATFORM_ROLE_DEFINITION.key,
      name: PLATFORM_ROLE_DEFINITION.name,
    },
  })
  await prisma.platformRolePermission.upsert({
    where: {
      roleId_permissionId: { roleId: platformRole.id, permissionId: platformPermission.id },
    },
    update: {},
    create: { roleId: platformRole.id, permissionId: platformPermission.id },
  })

  await prisma.$transaction(async (transaction) => {
    await transaction.$queryRaw`SELECT set_config('app.tenant_id', ${tenantId}, true)`
    const tenant = await transaction.tenant.upsert({
      where: { id: tenantId },
      update: { name: 'SchoolOS Demo School', status: 'ACTIVE', deletedAt: null },
      create: {
        id: tenantId,
        name: 'SchoolOS Demo School',
        slug: 'schoolos-demo',
        timezone: 'Asia/Kolkata',
      },
    })
    const campus = await transaction.campus.upsert({
      where: { tenantId_code: { tenantId, code: 'MAIN' } },
      update: { name: 'SchoolOS Demo Campus', status: 'ACTIVE', deletedAt: null },
      create: { id: campusId, tenantId, name: 'SchoolOS Demo Campus', code: 'MAIN' },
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
    const roleIdByKey = new Map<string, string>()

    for (const definition of SCHOOL_ROLE_DEFINITIONS) {
      const role = await transaction.role.upsert({
        where: { tenantId_key: { tenantId, key: definition.key } },
        update: { name: definition.name, isSystem: true },
        create: {
          id: randomUUID(),
          tenantId,
          key: definition.key,
          name: definition.name,
          isSystem: true,
        },
      })
      const rows = definition.permissionKeys.flatMap((key) => {
        const permissionId = permissionIdByKey.get(key)
        return permissionId ? [{ tenantId, roleId: role.id, permissionId }] : []
      })
      if (rows.length > 0) {
        await transaction.rolePermission.createMany({ data: rows, skipDuplicates: true })
      }
      roleIdByKey.set(definition.key, role.id)
    }

    let ownerUserId: string | undefined
    for (const demo of DEMO_USERS) {
      const roleId = roleIdByKey.get(demo.roleKey)
      if (!roleId) throw new Error(`Seed failed to create the ${demo.roleKey} role`)

      const user = await transaction.user.upsert({
        where: { email: demo.email },
        update: { fullName: demo.fullName, passwordHash, status: 'ACTIVE', deletedAt: null },
        create: {
          id: 'id' in demo ? demo.id : randomUUID(),
          email: demo.email,
          fullName: demo.fullName,
          passwordHash,
        },
      })
      if (demo.roleKey === 'SCHOOL_OWNER') ownerUserId = user.id

      const membership = await transaction.userMembership.upsert({
        where: { tenantId_userId: { tenantId, userId: user.id } },
        update: { status: 'ACTIVE' },
        create: { tenantId, userId: user.id },
      })
      await transaction.membershipCampus.upsert({
        where: {
          tenantId_membershipId_campusId: { tenantId, membershipId: membership.id, campusId: campus.id },
        },
        update: {},
        create: { tenantId, membershipId: membership.id, campusId: campus.id },
      })
      await transaction.userRole.upsert({
        where: { tenantId_membershipId_roleId: { tenantId, membershipId: membership.id, roleId } },
        update: {},
        create: { tenantId, membershipId: membership.id, roleId },
      })
    }
    if (!ownerUserId) throw new Error('Seed failed to create the school owner account')

    const plan = await transaction.subscriptionPlan.upsert({
      where: { code: 'development' },
      update: { name: 'Development', pricePaise: 0n },
      create: {
        id: randomUUID(),
        code: 'development',
        name: 'Development',
        pricePaise: 0n,
      },
    })
    await transaction.subscription.upsert({
      where: { id: '44444444-4444-4444-8444-444444444444' },
      update: { status: 'TRIALING' },
      create: {
        id: '44444444-4444-4444-8444-444444444444',
        tenantId,
        planId: plan.id,
        status: 'TRIALING',
        startsAt: new Date('2026-04-01T00:00:00.000Z'),
        endsAt: new Date('2027-04-01T00:00:00.000Z'),
      },
    })

    await transaction.auditLog.createMany({
      skipDuplicates: true,
      data: [{
        id: '55555555-5555-4555-8555-555555555555',
        tenantId,
        actorUserId: ownerUserId,
        action: 'DEVELOPMENT_SEED_APPLIED',
        entityType: 'Tenant',
        entityId: tenant.id,
        afterData: { campusId: campus.id },
      }],
    })
  }, { maxWait: 10_000, timeout: 60_000 })

  logger.info(
    { tenantSlug: 'schoolos-demo', demoAccounts: DEMO_USERS.map(({ email }) => email) },
    'Development seed applied',
  )
}

seed()
  .catch((error: unknown) => {
    logger.error({ err: error }, 'Development seed failed')
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
