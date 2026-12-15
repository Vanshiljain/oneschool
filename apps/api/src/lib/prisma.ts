import { resolve } from 'node:path'
import { PrismaPg } from '@prisma/adapter-pg'
import { config as loadEnv } from 'dotenv'
import { PrismaClient } from '../../generated/prisma/client'

loadEnv({ path: resolve(process.cwd(), '../../.env') })

const globalForPrisma = globalThis as typeof globalThis & { prisma?: PrismaClient }

export function getPrisma() {
  if (globalForPrisma.prisma) return globalForPrisma.prisma

  const connectionString = process.env.DATABASE_URL
  if (!connectionString) {
    throw new Error('DATABASE_URL must be configured before making database requests')
  }

  const adapter = new PrismaPg({
    connectionString,
    max: 10,
    // Neon's free tier suspends idle compute; the first connection can take several seconds to wake it.
    connectionTimeoutMillis: 15_000,
  })
  globalForPrisma.prisma = new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  })

  return globalForPrisma.prisma
}
