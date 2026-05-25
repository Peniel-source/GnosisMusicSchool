import * as dotenv from 'dotenv'
dotenv.config()

import { PrismaClient } from '../lib/generated/prisma'

const prisma = new PrismaClient()

async function main() {
  const instruments = ['Piano', 'Guitar', 'Bass Guitar', 'Drums', 'Saxophone', 'Vocals']

  for (const name of instruments) {
    await prisma.instrument.upsert({
      where:  { name },
      update: {},
      create: { name },
    })
  }

  console.log('Seeded instruments ✓')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())