import RegistrationForm from './RegistrationForm'
import { prisma } from '@/lib/prisma'

export default async function RegistrationPage() {
  const instruments = await prisma.instrument.findMany({
    orderBy: { name: 'asc' }
  })

  return <RegistrationForm instruments={instruments} />
}