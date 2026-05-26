"use client";

import { format } from 'date-fns'
import { 
  Calendar as CalendarIcon, 
  Clock, 
  User, 
  MapPin, 
  Plus
} from 'lucide-react'
import Link from 'next/link'

export default function SessionsView({ sessions }: { sessions: any[] }) {
  const upcomingSessions = sessions.filter(s => new Date(s.scheduledAt) >= new Date())
  const pastSessions = sessions.filter(s => new Date(s.scheduledAt) < new Date()).reverse()

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Lesson Sessions</h1>
          <p className="text-slate-500 mt-1">Schedule and track all music lessons.</p>
        </div>
        <Link 
          href="/admin/sessions/new" 
          className="bg-primary text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:opacity-90 transition-opacity font-medium text-sm"
        >
          <Plus className="w-4 h-4" />
          Schedule Lesson
        </Link>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        <div className="xl:col-span-2 space-y-6">
          <h3 className="font-bold text-lg text-slate-900 flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-blue-600" />
            Upcoming Schedule
          </h3>
          
          {upcomingSessions.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
              <p className="text-slate-400">No upcoming sessions scheduled.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {upcomingSessions.map((session) => (
                <div key={session.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all flex items-center justify-between gap-6">
                  <div className="flex items-center gap-6">
                    <div className="flex-shrink-0 w-16 h-16 bg-blue-50 rounded-2xl flex flex-col items-center justify-center text-blue-700 border border-blue-100">
                      <span className="text-[10px] uppercase font-bold leading-none">
                        {format(new Date(session.scheduledAt), 'MMM')}
                      </span>
                      <span className="text-2xl font-black leading-none mt-1">
                        {format(new Date(session.scheduledAt), 'd')}
                      </span>
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-slate-900">
                          {session.enrollment.student.firstName} {session.enrollment.student.lastName}
                        </p>
                        <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-100 uppercase">
                          {session.enrollment.instrument.name}
                        </span>
                      </div>
                      
                      <div className="mt-2 flex flex-wrap gap-y-1 gap-x-4 text-xs text-slate-500">
                        <span className="flex items-center gap-1.5 font-medium">
                          <User className="w-3.5 h-3.5" />
                          Instr. {session.instructor.firstName}
                        </span>
                        <span className="flex items-center gap-1.5 font-medium">
                          <Clock className="w-3.5 h-3.5" />
                          {format(new Date(session.scheduledAt), 'h:mm a')} ({session.durationMins}m)
                        </span>
                        <span className="flex items-center gap-1.5 font-medium">
                          <MapPin className="w-3.5 h-3.5" />
                          {session.location || session.mode}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-[10px] uppercase font-black px-2.5 py-1 rounded-md tracking-wider bg-blue-100 text-blue-700 border border-blue-200">
                      {session.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <h3 className="font-bold text-lg text-slate-900 flex items-center gap-2">
            <Clock className="w-5 h-5 text-slate-400" />
            Recently Completed
          </h3>
          
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <ul className="divide-y divide-slate-100">
              {pastSessions.slice(0, 8).map((session: any) => (
                <li key={session.id} className="p-4 hover:bg-slate-50 transition-colors">
                  <div className="flex justify-between items-start mb-1">
                    <p className="text-sm font-bold text-slate-900">
                      {session.enrollment.student.firstName} {session.enrollment.student.lastName}
                    </p>
                    <span className="text-[10px] font-bold text-slate-400">
                      {format(new Date(session.scheduledAt), 'MMM d')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {session.enrollment.instrument.name} · {session.instructor.firstName}
                  </p>
                </li>
              ))}
              {pastSessions.length === 0 && (
                <li className="p-8 text-center text-slate-400 text-sm">No past sessions yet.</li>
              )}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
