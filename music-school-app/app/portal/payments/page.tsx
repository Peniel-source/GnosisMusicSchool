import { getCurrentUser } from '@/lib/auth'
import { getStudentByUserId } from '@/lib/data/student'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { format } from 'date-fns'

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

const statusStyles: Record<string, string> = {
  PAID: 'bg-green-50 text-green-700',
  PENDING: 'bg-yellow-50 text-yellow-700',
  OVERDUE: 'bg-red-50 text-red-700',
}

const methodLabels: Record<string, string> = {
  MOBILE_MONEY: 'Mobile Money',
  CARD: 'Card',
  CASH: 'Cash',
}

export default async function PaymentsPage() {
  const user = await getCurrentUser()
  const student = await getStudentByUserId(user.id)
  if (!student) redirect('/login')

  const payments = await getStudentPayments(student.id)

  const totalPaid = payments
    .filter(p => p.status === 'PAID')
    .reduce((sum, p) => sum + Number(p.amount), 0)

  const totalOwed = payments
    .filter(p => p.status !== 'PAID')
    .reduce((sum, p) => sum + Number(p.amount), 0)

  const overdue = payments.filter(p => p.status === 'OVERDUE')

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Payments</h1>
        <p className="text-gray-500 text-sm mt-1">
          Your payment history and outstanding balances
        </p>
      </div>

      {/* Overdue alert */}
      {overdue.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <p className="text-sm font-medium text-red-700">
            {overdue.length} overdue payment{overdue.length > 1 ? 's' : ''} — please
            contact the school to settle your balance.
          </p>
          <p className="text-xs text-red-500 mt-1">
            Total overdue: GHS {overdue.reduce((s, p) => s + Number(p.amount), 0).toFixed(2)}
          </p>
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border p-5">
          <p className="text-sm text-gray-500">Total paid</p>
          <p className="text-3xl font-semibold mt-1 text-green-600">
            GHS {totalPaid.toFixed(2)}
          </p>
        </div>
        <div className="bg-white rounded-xl border p-5">
          <p className="text-sm text-gray-500">Outstanding balance</p>
          <p className={`text-3xl font-semibold mt-1 ${totalOwed > 0 ? 'text-red-600' : 'text-gray-400'}`}>
            GHS {totalOwed.toFixed(2)}
          </p>
        </div>
      </div>

      {/* Payment list */}
      <div className="bg-white rounded-xl border overflow-hidden">
        <div className="px-5 py-4 border-b">
          <h2 className="font-medium">All payments</h2>
        </div>
        {payments.length === 0 ? (
          <p className="text-sm text-gray-400 p-5">No payment records yet.</p>
        ) : (
          <ul className="divide-y">
            {payments.map(payment => (
              <li key={payment.id} className="px-5 py-4 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">
                    {payment.enrollment.instrument.name} lessons
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Due {format(new Date(payment.dueDate), 'MMM d, yyyy')}
                    {payment.paidAt && (
                      <> · Paid {format(new Date(payment.paidAt), 'MMM d, yyyy')}</>
                    )}
                  </p>
                  {payment.method && (
                    <p className="text-xs text-gray-400">
                      {methodLabels[payment.method]}
                      {payment.reference && ` · Ref: ${payment.reference}`}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold">
                    {payment.currency} {Number(payment.amount).toFixed(2)}
                  </p>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusStyles[payment.status]}`}>
                    {payment.status}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}