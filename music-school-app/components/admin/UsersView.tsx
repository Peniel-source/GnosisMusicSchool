"use client";

import { 
  Search, 
  Mail, 
  Phone, 
  Shield, 
  ChevronRight,
  UserCheck,
  UserPlus,
  MoreHorizontal
} from 'lucide-react'

const roleStyles: Record<string, string> = {
  ADMIN: 'bg-red-50 text-red-700 border-red-100',
  INSTRUCTOR: 'bg-blue-50 text-blue-700 border-blue-100',
  STUDENT: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  PARENT: 'bg-purple-50 text-purple-700 border-purple-100',
}

export default function UsersView({ users }: { users: any[] }) {
  return (
    <div className="space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-[#063124] tracking-tight uppercase">User Directory</h1>
          <p className="text-emerald-900/40 text-[13px] font-bold uppercase tracking-widest mt-1">
            System access management & user profiles
          </p>
        </div>
        <div className="flex gap-3">
          <button className="bg-[#063124] text-white px-6 py-2.5 rounded-2xl text-[11px] font-black uppercase tracking-widest flex items-center gap-2 hover:opacity-90 transition-opacity shadow-lg shadow-emerald-900/10">
            <UserPlus className="w-4 h-4" />
            Provision User
          </button>
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] border border-emerald-900/5 shadow-sm overflow-hidden">
        <div className="px-8 py-6 border-b border-emerald-900/5 flex items-center justify-between bg-emerald-900/[0.02]">
          <div className="flex items-center gap-4">
            <h3 className="font-black text-[#063124] uppercase tracking-tight text-sm text-center">Accounts</h3>
            <span className="text-[9px] font-black uppercase tracking-[0.15em] bg-[#063124] text-white px-2.5 py-1 rounded-full">
              {users.length} Active
            </span>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-900/20" />
            <input 
              type="text" 
              placeholder="Filter by name or UID..." 
              className="pl-10 pr-4 py-2 bg-white border border-emerald-900/5 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500/10 transition-all w-64"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-emerald-900/[0.01] border-b border-emerald-900/5">
                <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-900/30">Identity</th>
                <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-900/30">Privilege</th>
                <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-900/30">Contact details</th>
                <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-900/30">Profile link</th>
                <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-900/30 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-900/5">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-emerald-900/[0.01] transition-colors">
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-[1.25rem] bg-emerald-900/5 border border-emerald-900/10 flex items-center justify-center text-[#063124] font-black text-xs">
                        {user.email.substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-black text-[#063124] text-xs uppercase leading-none">
                          {user.student ? `${user.student.firstName} ${user.student.lastName}` : 
                           user.instructor ? `${user.instructor.firstName} ${user.instructor.lastName}` : 
                           'Profile Incomplete'}
                        </p>
                        <p className="text-[10px] text-emerald-900/30 font-bold uppercase tracking-widest mt-1.5 truncate max-w-[120px]">ID: {user.id.substring(0, 12)}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[9px] uppercase font-black tracking-[0.15em] border ${roleStyles[user.role]}`}>
                      <Shield className="w-3 h-3" />
                      {user.role}
                    </span>
                  </td>
                  <td className="px-8 py-6">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 text-[11px] font-bold text-emerald-900/60 lowercase">
                        <Mail className="w-3 h-3 text-emerald-900/20" />
                        {user.email}
                      </div>
                      {user.phone && (
                        <div className="flex items-center gap-2 text-[11px] font-bold text-emerald-900/60">
                          <Phone className="w-3 h-3 text-emerald-900/20" />
                          {user.phone}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    {user.student ? (
                      <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100 w-fit">
                        <UserCheck className="w-3.5 h-3.5" />
                        Student
                      </div>
                    ) : user.instructor ? (
                      <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-blue-600 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-100 w-fit">
                        <UserCheck className="w-3.5 h-3.5" />
                        Instructor
                      </div>
                    ) : (
                      <span className="text-[10px] text-emerald-900/20 uppercase font-black tracking-widest italic">Unlinked</span>
                    )}
                  </td>
                  <td className="px-8 py-6 text-right">
                     <div className="flex items-center justify-end gap-3">
                        <button className="bg-emerald-900/5 text-[#063124] p-2.5 rounded-xl hover:bg-[#063124] hover:text-white transition-all shadow-sm">
                          <ChevronRight className="w-4 h-4" />
                        </button>
                        <button className="text-emerald-900/20 hover:text-emerald-900 p-1">
                          <MoreHorizontal className="w-5 h-5" />
                        </button>
                      </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
