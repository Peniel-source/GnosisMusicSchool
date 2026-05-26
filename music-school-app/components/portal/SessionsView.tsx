"use client";

import { format } from 'date-fns'
import { Calendar, Clock, MapPin, User } from 'lucide-react'

export default function SessionsView({ upcoming, past }: { upcoming: any[], past: any[] }) {
  return (
    <div className="space-y-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-[#063124] tracking-tight uppercase">My Schedule</h1>
          <p className="text-emerald-900/40 text-[13px] font-bold uppercase tracking-widest mt-1">
            Upcoming lessons & attendance history
          </p>
        </div>
        <div className="bg-[#063124] text-white px-6 py-2.5 rounded-2xl text-[11px] font-black uppercase tracking-widest flex items-center gap-2 shadow-lg shadow-emerald-900/10">
          <Calendar className="w-4 h-4 text-emerald-400" />
          {upcoming.length} Upcoming Sessions
        </div>
      </div>

      <section className="space-y-6">
        <h2 className="text-sm font-black text-emerald-900/20 uppercase tracking-[0.2em] px-4">Next Lessons</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {upcoming.length === 0 ? (
            <div className="col-span-full bg-white rounded-[2rem] border border-emerald-900/5 p-12 text-center">
              <p className="text-emerald-900/30 text-xs font-bold uppercase tracking-widest">No upcoming sessions scheduled.</p>
            </div>
          ) : (
            upcoming.map(session => (
              <div key={session.id} className="bg-white p-8 rounded-[2.5rem] border border-emerald-900/5 shadow-sm hover:shadow-xl hover:shadow-emerald-900/5 transition-all group">
                <div className="flex items-start justify-between mb-8">
                  <div className="w-20 h-20 bg-blue-50 rounded-[2rem] flex flex-col items-center justify-center text-blue-700 border border-blue-100 shadow-sm group-hover:scale-105 transition-transform">
                    <span className="text-[10px] uppercase font-black tracking-widest leading-none mb-1">
                      {format(new Date(session.scheduledAt), 'MMM')}
                    </span>
                    <span className="text-3xl font-black leading-none">
                      {format(new Date(session.scheduledAt), 'd')}
                    </span>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-black text-[#063124] tracking-tight leading-none">
                      {format(new Date(session.scheduledAt), 'h:mm')}
                    </p>
                    <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest mt-1">
                      {format(new Date(session.scheduledAt), 'a')} · {session.durationMins}m
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-lg font-black text-[#063124] uppercase tracking-tight mb-4">
                    {session.enrollment.instrument.name} Lesson
                  </p>
                  
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 text-[11px] font-bold text-emerald-900/60 uppercase tracking-widest">
                      <div className="w-8 h-8 rounded-xl bg-emerald-900/5 flex items-center justify-center">
                        <User className="w-4 h-4 text-emerald-900/20" />
                      </div>
                      <span>with {session.instructor.firstName} {session.instructor.lastName}</span>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] font-bold text-emerald-900/60 uppercase tracking-widest">
                      <div className="w-8 h-8 rounded-xl bg-emerald-900/5 flex items-center justify-center">
                        <MapPin className="w-4 h-4 text-emerald-900/20" />
                      </div>
                      <span>{session.location || session.mode}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="space-y-6">
        <h2 className="text-sm font-black text-emerald-900/20 uppercase tracking-[0.2em] px-4">Session Ledger</h2>
        <div className="bg-white rounded-[2.5rem] border border-emerald-900/5 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-emerald-900/[0.02] border-b border-emerald-900/5">
                  <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-900/30">Lesson Date</th>
                  <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-900/30">Instructor</th>
                  <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-900/30">Mode</th>
                  <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-900/30 text-right">Attendance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-900/5">
                {past.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-8 py-20 text-center text-emerald-900/20 text-xs font-bold uppercase tracking-widest italic">
                      No previous sessions recorded
                    </td>
                  </tr>
                ) : (
                  past.map(session => {
                    const attendance = session.attendance[0]
                    return (
                      <tr key={session.id} className="hover:bg-emerald-900/[0.01] transition-colors">
                        <td className="px-8 py-6">
                          <div className="flex items-center gap-4">
                             <div className="w-10 h-10 rounded-xl bg-emerald-900/5 flex items-center justify-center border border-emerald-900/5 text-[#063124] font-black text-[10px]">
                               {format(new Date(session.scheduledAt), 'dd')}
                             </div>
                             <div>
                               <p className="font-black text-[#063124] text-xs uppercase leading-none">
                                 {format(new Date(session.scheduledAt), 'MMM d, yyyy')}
                               </p>
                               <p className="text-[10px] text-emerald-900/30 uppercase font-bold tracking-widest mt-1.5">
                                 {format(new Date(session.scheduledAt), 'h:mm a')}
                               </p>
                             </div>
                          </div>
                        </td>
                        <td className="px-8 py-6">
                          <p className="text-[#063124] font-black text-[11px] uppercase tracking-wider">
                            {session.instructor.firstName} {session.instructor.lastName}
                          </p>
                        </td>
                        <td className="px-8 py-6">
                           <span className="text-[9px] font-black uppercase tracking-widest text-[#063124] bg-emerald-900/5 px-2.5 py-1.5 rounded-lg border border-emerald-900/5">
                            {session.mode}
                          </span>
                        </td>
                        <td className="px-8 py-6 text-right">
                          {attendance ? (
                            <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[9px] uppercase font-black tracking-[0.15em] border ${
                              attendance.present ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-red-50 text-red-700 border-red-200'
                            }`}>
                               <div className={`w-1.5 h-1.5 rounded-full ${attendance.present ? 'bg-emerald-500' : 'bg-red-500'}`} />
                               {attendance.present ? 'Attended' : 'Missed'}
                            </span>
                          ) : (
                            <span className="text-[9px] font-black uppercase tracking-widest text-emerald-900/20 italic">No Record</span>
                          )}
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  )
}
