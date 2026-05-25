import { format } from 'date-fns'

const statusStyles: Record<string, string> = {
  PAID: 'bg-green-50 text-green-700',
  PENDING: 'bg-yellow-50 text-yellow-700',
  OVERDUE: 'bg-red-50 text-red-700',
}

export default function PaymentStatus({ payments }: { payments: any[] }) {
  return (
    <div className="bg-white rounded-xl border p-5">
      <h2 className="font-medium mb-4">Payment history</h2>
      {payments.length === 0 ? (
        <p className="text-sm text-gray-400">No payment records yet.</p>
      ) : (
        <ul className="space-y-3">
          {payments.map(payment => (
            <li key={payment.id} className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">
                  {payment.currency} {Number(payment.amount).toFixed(2)}
                </p>
                <p className="text-xs text-gray-500">
                  Due {format(new Date(payment.dueDate), 'MMM d, yyyy')}
                </p>
              </div>
              <span className={`text-xs px-2 py-1 rounded-full font-medium ${statusStyles[payment.status]}`}>
                {payment.status}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}