"use client";

import Link from 'next/link'
import { format } from 'date-fns'
import { 
  Clock, 
  ChevronRight,
  User,
  Music,
  MoreHorizontal,
  Plus
} from 'lucide-react'

const statusStyles: Record<string, string> = {
  SUBMITTED: 'bg-amber-50 text-amber-700 border-amber-200',
  INTRO_BOOKED: 'bg-purple-50 text-purple-700 border-purple-200',
  ENROLLED: 'bg-blue-50 text-blue-700 border-blue-200',
  ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PAUSED: 'bg-slate-50 text-slate-700 border-slate-200',
  CANCELLED: 'bg-red-50 text-red-700 border-red-200',
}

export default function EnrollmentsTable({ enrollments }: { enrollments: any[] }) {
  const pendingCount = enrollments.filter(e => e.status === 'SUBMITTED').length

  return (
    <div className="space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-[#063124] tracking-tight uppercase">Applications</h1>
          <p className="text-emerald-900/40 text-[13px] font-bold uppercase tracking-widest mt-1">
            Manage new student enrollments & placement
          </p>
        </div>
        <div className="flex items-center gap-4">
          {pendingCount > 0 && (
            <div className="bg-amber-500 text-white px-5 py-2.5 rounded-2xl text-[11px] font-black uppercase tracking-widest flex items-center gap-2 shadow-lg shadow-amber-500/20">
              <Clock className="w-4 h-4" />
              {pendingCount} Pending
            </div>
          )}
          <button className="bg-[#063124] text-white px-6 py-2.5 rounded-2xl text-[11px] font-black uppercase tracking-widest flex items-center gap-2 hover:opacity-90 transition-opacity shadow-lg shadow-emerald-900/10">
            <Plus className="w-4 h-4" />
            Add Record
          </button>
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] border border-emerald-900/5 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-emerald-900/[0.02] border-b border-emerald-900/5">
                <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-900/30">Student details</th>
                <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-900/30">Program info</th>
                <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-900/30">Plan type</th>
                <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-900/30">Status</th>
                <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-900/30 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-900/5">
              {enrollments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-8 py-20 text-center text-emerald-900/20 text-xs font-bold uppercase tracking-widest italic">
                    No active enrollments found
                  </td>
                </tr>
              ) : (
                enrollments.map((enrollment) => (
                  <tr key={enrollment.id} className="hover:bg-emerald-900/[0.01] transition-colors group">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-900/5 flex items-center justify-center border border-emerald-900/5 text-[#063124] font-black text-xs shadow-inner">
                          {enrollment.student.firstName[0]}{enrollment.student.lastName[0]}
                        </div>
                        <div>
                          <p className="font-black text-[#063124] leading-none uppercase tracking-tight text-sm">
                            {enrollment.student.firstName} {enrollment.student.lastName}
                          </p>
                          <p className="text-[10px] font-bold text-emerald-900/30 uppercase tracking-widest mt-1.5">
                            Applied {format(new Date(enrollment.createdAt), 'MMM d, yyyy')}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                           <Music className="w-4 h-4" />
                        </div>
                        <span className="font-black text-[#063124] text-[11px] uppercase tracking-wider">{enrollment.instrument.name}</span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="space-y-1">
                        <p className="text-[#063124] font-black text-[11px] uppercase tracking-wider">
                          {enrollment.plan}x per week
                        </p>
                        <p className="text-[10px] font-bold text-emerald-900/30 uppercase tracking-widest">
                          {enrollment.mode.toLowerCase().replace('_', ' ')}
                        </p>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[9px] uppercase font-black tracking-[0.15em] border ${statusStyles[enrollment.status]}`}>
                        <div className={`w-1.5 h-1.5 rounded-full ${statusStyles[enrollment.status].split(' ')[1].replace('text-', 'bg-')}`} />
                        {enrollment.status}
                      </span>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="flex items-center justify-end gap-3">
                        <Link 
                          href={`/admin/enrollments/${enrollment.id}`}
                          className="bg-emerald-900/5 text-[#063124] p-2.5 rounded-xl hover:bg-[#063124] hover:text-white transition-all shadow-sm"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </Link>
                        <button className="text-emerald-900/20 hover:text-emerald-900 p-1">
                          <MoreHorizontal className="w-5 h-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
