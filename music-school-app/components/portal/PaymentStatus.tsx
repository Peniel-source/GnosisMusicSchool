import { format } from 'date-fns'
import { CreditCard, Calendar, CheckCircle2, Clock, AlertCircle } from 'lucide-react'

const statusStyles: Record<string, { bg: string; text: string; textColor: string; icon: any }> = {
  PAID: { bg: 'bg-emerald-50', text: 'Paid', textColor: 'text-emerald-700', icon: CheckCircle2 },
  PENDING: { bg: 'bg-amber-50', text: 'Pending', textColor: 'text-amber-700', icon: Clock },
  OVERDUE: { bg: 'bg-red-50', text: 'Overdue', textColor: 'text-red-700', icon: AlertCircle },
}

export default function PaymentStatus({ payments }: { payments: any[] }) {
  if (payments.length === 0) {
    return (
      <div className="text-center py-8 px-4">
        <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center mx-auto mb-3">
          <CreditCard className="w-6 h-6 text-gray-400" />
        </div>
        <p className="text-gray-500 text-sm font-semibold">No payment history</p>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {payments.slice(0, 3).map(payment => {
        const style = statusStyles[payment.status] || statusStyles.PENDING
        const StatusIcon = style.icon

        return (
          <div key={payment.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:shadow-sm transition-all">
            <div className="flex items-center gap-3 flex-1">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${style.bg}`}>
                <CreditCard className={`w-5 h-5 ${style.textColor}`} />
              </div>
              <div>
                <p className="text-xs font-bold text-gray-900">
                  {payment.currency || 'GHS'} {Number(payment.amount).toFixed(2)}
                </p>
                <p className="text-xs text-gray-500 flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  Due {format(new Date(payment.dueDate), 'MMM d')}
                </p>
              </div>
            </div>
            <div className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${style.bg} ${style.textColor}`}>
              <StatusIcon className="w-3 h-3" />
              {style.text}
            </div>
          </div>
        )
      })}
      {payments.length > 3 && (
        <p className="text-center text-xs text-gray-500 pt-2">+{payments.length - 3} more payments</p>
      )}
    </div>
  )
}
