"use client";

import { Bell, Search, Calendar, ChevronDown, User } from 'lucide-react'

export default function PortalHeader({ userEmail }: { userEmail: string | null }) {
  const today = new Date()
  const dateStr = today.toLocaleDateString('en-US', { 
    month: 'long', 
    day: 'numeric', 
    year: 'numeric' 
  })

  return (
    <header className="h-24 bg-white/50 backdrop-blur-md border-b border-emerald-900/5 px-10 flex items-center justify-between sticky top-0 z-20">
      <div>
        <h2 className="text-xl font-black text-[#063124] tracking-tight">
          Hello, {userEmail?.split('@')[0]}!
        </h2>
        <p className="text-[11px] font-bold text-emerald-900/40 uppercase tracking-widest mt-1 flex items-center gap-2">
          <Calendar className="w-3 h-3" />
          {dateStr}
        </p>
      </div>

      <div className="flex items-center gap-6">
        <div className="hidden md:flex items-center bg-emerald-900/5 rounded-2xl px-4 py-2 border border-emerald-900/5 focus-within:bg-white focus-within:ring-2 focus-within:ring-emerald-500/20 transition-all">
          <Search className="w-4 h-4 text-emerald-900/30" />
          <input 
            type="text" 
            placeholder="Search lessons..." 
            className="bg-transparent border-none focus:ring-0 text-sm font-medium text-emerald-900 placeholder:text-emerald-900/30 w-48 ml-2"
          />
        </div>

        <div className="flex items-center gap-3 border-l border-emerald-900/10 pl-6">
          <button className="w-10 h-10 rounded-xl hover:bg-emerald-900/5 flex items-center justify-center text-emerald-900/40 hover:text-emerald-900 transition-colors relative">
            <Bell className="w-5 h-5" />
            <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-emerald-500 rounded-full border-2 border-white" />
          </button>
          
          <div className="flex items-center gap-3 group cursor-pointer hover:bg-emerald-900/5 p-1.5 pr-3 rounded-2xl transition-all">
            <div className="w-9 h-9 rounded-xl bg-emerald-900/5 border border-emerald-900/10 flex items-center justify-center overflow-hidden">
              <User className="w-5 h-5 text-emerald-900/20" />
            </div>
            <div className="text-left">
              <p className="text-[11px] font-black text-[#063124] leading-none uppercase tracking-widest">{userEmail?.split('@')[0]}</p>
              <p className="text-[10px] font-bold text-emerald-500 mt-1 uppercase">Student</p>
            </div>
            <ChevronDown className="w-4 h-4 text-emerald-900/20 ml-1 group-hover:text-emerald-900 transition-colors" />
          </div>
        </div>
      </div>
    </header>
  )
}
