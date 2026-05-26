import { format } from 'date-fns'
import { Calendar, Clock, MapPin, User, ChevronRight } from 'lucide-react'

export default function UpcomingSessions({ sessions }: { sessions: any[] }) {
  if (sessions.length === 0) {
    return (
      <div className="text-center py-12 px-4">
        <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Calendar className="w-6 h-6 text-gray-400" />
        </div>
        <p className="text-gray-500 text-sm font-semibold">No sessions scheduled yet</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {sessions.slice(0, 3).map(session => (
        <div key={session.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-all group">
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 w-14 h-14 bg-blue-100 rounded-lg flex flex-col items-center justify-center text-blue-600 border border-blue-200">
              <span className="text-[10px] font-bold uppercase leading-none">{format(new Date(session.scheduledAt), 'MMM')}</span>
              <span className="text-lg font-bold leading-none">{format(new Date(session.scheduledAt), 'd')}</span>
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-gray-900">{session.enrollment.instrument.name} Lesson</p>
                <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-1 rounded">{format(new Date(session.scheduledAt), 'h:mm a')}</span>
              </div>
              
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600 mt-2">
                <span className="flex items-center gap-1">
                  <User className="w-3 h-3" />
                  {session.instructor.firstName}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {session.durationMins}m
                </span>
                {session.location && (
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {session.location}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      ))}
      {sessions.length > 3 && (
        <p className="text-center text-sm text-gray-500 pt-2">and {sessions.length - 3} more sessions...</p>
      )}
    </div>
  )
}
