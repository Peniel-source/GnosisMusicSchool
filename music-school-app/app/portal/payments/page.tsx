import { getCurrentUser } from '@/lib/auth'
import { getStudentByUserId } from '@/lib/data/student'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import PaymentsPageView from '@/components/portal/PaymentsPageView'
import { serialize } from '@/lib/utils'

async function getStudentPayments(studentId: string) {
  return prisma.payment.findMany({
    where: { enrollment: { studentId } },
    include: {
      enrollment: {
        include: { instrument: true }
      }
    },
    orderBy: { dueDate: 'desc' }
  })
}

export default async function PaymentsPage() {
  const user = await getCurrentUser()
  const student = await getStudentByUserId(user.id)
  if (!student) redirect('/login')

  const payments = serialize(await getStudentPayments(student.id))

  const totalPaid = payments
    .filter(p => p.status === 'PAID')
    .reduce((sum, p) => sum + Number(p.amount), 0)

  const totalOwed = payments
    .filter(p => p.status !== 'PAID')
    .reduce((sum, p) => sum + Number(p.amount), 0)

  return <PaymentsPageView payments={payments} totalPaid={totalPaid} totalOwed={totalOwed} />
}
