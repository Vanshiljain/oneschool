import type { Prisma } from '../../../generated/prisma/client'
import { getPrisma } from '../prisma'

export async function withTenantContext<T>(
  tenantId: string,
  operation: (transaction: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  return getPrisma().$transaction(async (transaction) => {
    await transaction.$queryRaw`SELECT set_config('app.tenant_id', ${tenantId}, true)`
    return operation(transaction)
  })
}
