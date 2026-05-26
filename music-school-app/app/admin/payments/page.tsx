import { prisma } from '@/lib/prisma'
import PaymentsView from '@/components/admin/PaymentsView'

async function getPayments() {
  return prisma.payment.findMany({
    include: {
      enrollment: {
        include: {
          student: true,
          instrument: true
        }
      }
    },
    orderBy: { createdAt: 'desc' }
  })
}

export default async function AdminPaymentsPage() {
  const payments = await getPayments()
  
  return <PaymentsView payments={payments} />
}
