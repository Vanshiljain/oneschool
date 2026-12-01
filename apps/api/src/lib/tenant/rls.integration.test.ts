import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../../../generated/prisma/client'
import { config as loadEnv } from 'dotenv'

loadEnv({ path: resolve(process.cwd(), '../../.env') })

const enabled = process.env.RUN_DB_INTEGRATION_TESTS === '1'
const tenantAId = randomUUID()
const tenantBId = randomUUID()
const campusBId = randomUUID()
let app: PrismaClient | undefined
let admin: PrismaClient | undefined

describe.skipIf(!enabled)('PostgreSQL tenant row-level security', () => {
  beforeAll(async () => {
    const appUrl = process.env.DATABASE_URL
    const adminUrl = process.env.DIRECT_URL
    if (!appUrl || !adminUrl) {
      throw new Error('DATABASE_URL and DIRECT_URL are required for database integration tests')
    }

    app = new PrismaClient({ adapter: new PrismaPg({ connectionString: appUrl }) })
    admin = new PrismaClient({ adapter: new PrismaPg({ connectionString: adminUrl }) })
    await admin.tenant.createMany({
      data: [
        { id: tenantAId, name: 'RLS test school A', slug: `rls-a-${tenantAId.slice(0, 8)}` },
        { id: tenantBId, name: 'RLS test school B', slug: `rls-b-${tenantBId.slice(0, 8)}` },
      ],
    })
    await admin.campus.create({
      data: { id: campusBId, tenantId: tenantBId, name: 'Private campus B', code: 'PRIVATE' },
    })
  })

  afterAll(async () => {
    if (admin) {
      await admin.campus.deleteMany({ where: { tenantId: { in: [tenantAId, tenantBId] } } })
      await admin.tenant.deleteMany({ where: { id: { in: [tenantAId, tenantBId] } } })
      await admin.$disconnect()
    }
    await app?.$disconnect()
  })

  it('prevents one tenant from reading another tenant or campus', async () => {
    const result = await app!.$transaction(async (transaction) => {
      await transaction.$queryRaw`SELECT set_config('app.tenant_id', ${tenantAId}, true)`
      const tenant = await transaction.tenant.findUnique({ where: { id: tenantBId } })
      const campuses = await transaction.campus.findMany({ where: { tenantId: tenantBId } })
      return { tenant, campuses }
    })

    expect(result.tenant).toBeNull()
    expect(result.campuses).toEqual([])
  })

  it('rejects cross-tenant writes and clears tenant context after transactions', async () => {
    await expect(
      app!.$transaction(async (transaction) => {
        await transaction.$queryRaw`SELECT set_config('app.tenant_id', ${tenantAId}, true)`
        return transaction.campus.create({
          data: { tenantId: tenantBId, name: 'Unauthorized campus', code: 'UNAUTHORIZED' },
        })
      }),
    ).rejects.toThrow()

    const rowsWithoutContext = await app!.campus.findMany({ where: { tenantId: tenantBId } })
    expect(rowsWithoutContext).toEqual([])
  })
})
