import { format } from 'date-fns'

export default function UpcomingSessions({ sessions }: { sessions: any[] }) {
  return (
    <div className="bg-white rounded-xl border p-5">
      <h2 className="font-medium mb-4">Upcoming sessions</h2>
      {sessions.length === 0 ? (
        <p className="text-sm text-gray-400">No upcoming sessions scheduled.</p>
      ) : (
        <ul className="space-y-3">
          {sessions.map(session => (
            <li key={session.id} className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium">
                  {session.enrollment.instrument.name}
                </p>
                <p className="text-xs text-gray-500">
                  with {session.instructor.firstName} {session.instructor.lastName}
                </p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {session.mode} · {session.location || 'TBC'}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium">
                  {format(new Date(session.scheduledAt), 'MMM d')}
                </p>
                <p className="text-xs text-gray-500">
                  {format(new Date(session.scheduledAt), 'h:mm a')}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}