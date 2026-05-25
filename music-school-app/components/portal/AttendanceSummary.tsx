import { format } from 'date-fns'

export default function AttendanceSummary({ attendance }: { attendance: any[] }) {
  return (
    <div className="bg-white rounded-xl border p-5">
      <h2 className="font-medium mb-4">Recent attendance</h2>
      {attendance.length === 0 ? (
        <p className="text-sm text-gray-400">No attendance records yet.</p>
      ) : (
        <ul className="space-y-3">
          {attendance.map(record => (
            <li key={record.id} className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">
                  {record.session.enrollment.instrument.name}
                </p>
                <p className="text-xs text-gray-500">
                  {format(new Date(record.session.scheduledAt), 'MMM d, yyyy')}
                </p>
              </div>
              <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                record.present
                  ? 'bg-green-50 text-green-700'
                  : 'bg-red-50 text-red-700'
              }`}>
                {record.present ? 'Present' : 'Absent'}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}