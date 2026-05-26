import { format } from 'date-fns'
import { CheckCircle2, XCircle, Clock, CalendarDays } from 'lucide-react'

export default function AttendanceSummary({ attendance }: { attendance: any[] }) {
  if (attendance.length === 0) {
    return (
      <div className="text-center py-8 px-4">
        <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center mx-auto mb-3">
          <CalendarDays className="w-6 h-6 text-gray-400" />
        </div>
        <p className="text-gray-500 text-sm font-semibold">No attendance records yet</p>
      </div>
    )
  }

  const attended = attendance.filter(a => a.present).length
  const missed = attendance.filter(a => !a.present).length

  return (
    <div className="space-y-4">
      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-emerald-50 rounded-lg p-3 border border-emerald-200">
          <p className="text-xs text-emerald-700 font-semibold">Attended</p>
          <p className="text-2xl font-bold text-emerald-600">{attended}</p>
        </div>
        <div className="bg-red-50 rounded-lg p-3 border border-red-200">
          <p className="text-xs text-red-700 font-semibold">Missed</p>
          <p className="text-2xl font-bold text-red-600">{missed}</p>
        </div>
      </div>

      {/* Recent Records */}
      <div className="space-y-2 pt-2">
        {attendance.slice(0, 3).map(record => (
          <div key={record.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
            <div className="flex items-center gap-3 flex-1">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                record.present 
                  ? 'bg-emerald-50' 
                  : 'bg-red-50'
              }`}>
                {record.present 
                  ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> 
                  : <XCircle className="w-5 h-5 text-red-600" />
                }
              </div>
              <div>
                <p className="text-xs font-bold text-gray-900">
                  {record.session.enrollment.instrument.name}
                </p>
                <p className="text-xs text-gray-500 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {format(new Date(record.session.scheduledAt), 'MMM d, yyyy')}
                </p>
              </div>
            </div>
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
              record.present
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-red-50 text-red-700'
            }`}>
              {record.present ? 'Attended' : 'Missed'}
            </span>
          </div>
        ))}
        {attendance.length > 3 && (
          <p className="text-center text-xs text-gray-500 pt-2">+{attendance.length - 3} more records</p>
        )}
      </div>
    </div>
  )
}
