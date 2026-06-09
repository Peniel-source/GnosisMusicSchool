import { PrismaClient } from './generated/prisma'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
    transactionOptions: {
      timeout: 45000, // 45 seconds for transactions
      maxWait: 45000, 
    },
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma