"use client";

import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { 
  LayoutDashboard, 
  FileText, 
  BookOpen, 
  Users, 
  Calendar, 
  CreditCard, 
  LogOut,
  Home,
  MessageCircle,
  HelpCircle,
  TrendingUp,
  Plus
} from 'lucide-react'
import { signOut } from '@/app/actions/auth'

const navLinks = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/pages', label: 'Pages', icon: FileText },
  { href: '/admin/blog', label: 'Blog', icon: BookOpen },
  { href: '/admin/enrollments', label: 'Enrollments', icon: TrendingUp },
  { href: '/admin/sessions', label: 'Sessions', icon: Calendar },
  { href: '/admin/payments', label: 'Payments', icon: CreditCard },
  { href: '/admin/users', label: 'Users', icon: Users },
]

export default function AdminSidebar() {
  const pathname = usePathname()

  return (
    <aside className="w-72 bg-[#063124] text-white flex flex-col sticky top-0 h-screen overflow-hidden">
      {/* Brand */}
      <div className="p-8">
        <Link href="/admin" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center border border-white/10 shadow-xl overflow-hidden">
            <Image src="/favicon.ico" alt="Gnosis" width={24} height={24} />
          </div>
          <div>
            <p className="font-bold text-lg tracking-tight leading-none uppercase">Gnosis</p>
            <p className="text-[10px] text-emerald-400 font-bold uppercase tracking-widest mt-1">Admin Panel</p>
          </div>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 space-y-1.5 overflow-y-auto">
        <div className="px-4 mb-4">
          <p className="text-[10px] font-black text-emerald-100/30 uppercase tracking-[0.2em]">General</p>
        </div>
        {navLinks.map((link) => {
          const Icon = link.icon
          const isActive = pathname === link.href
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex items-center gap-3.5 px-4 py-3 rounded-2xl transition-all group ${
                isActive 
                  ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' 
                  : 'text-emerald-100/50 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-emerald-100/40 group-hover:text-emerald-400'} transition-colors`} />
              <span className="font-bold text-[13px] tracking-wide">{link.label}</span>
              {isActive && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-white animate-in zoom-in duration-300" />
              )}
            </Link>
          )
        })}
      </nav>

      {/* Footer Support/Action Box */}
      <div className="p-6">
        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-[2rem] p-6 relative overflow-hidden group hover:bg-emerald-500/15 transition-all">
          <div className="absolute -top-4 -right-4 w-16 h-16 bg-emerald-500/20 rounded-full blur-2xl group-hover:bg-emerald-500/30 transition-all" />
          <div className="relative z-10">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500 flex items-center justify-center mb-4 shadow-lg shadow-emerald-500/20">
              <HelpCircle className="w-5 h-5 text-white" />
            </div>
            <p className="text-sm font-bold text-white mb-1 tracking-tight">Need Support?</p>
            <p className="text-[11px] text-emerald-100/40 leading-relaxed font-medium mb-4">
              Get help with system tools or request features.
            </p>
            <Link 
              href="/contact" 
              className="w-full py-2.5 bg-white text-[#063124] text-[11px] font-black uppercase tracking-widest rounded-xl flex items-center justify-center gap-2 hover:bg-emerald-50 transition-colors shadow-sm"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              Get Help
            </Link>
          </div>
        </div>

        <div className="mt-8 flex items-center justify-between px-2">
          <Link href="/" className="text-emerald-100/30 hover:text-white transition-colors">
             <Home className="w-5 h-5" />
          </Link>
          <form action={signOut}>
            <button className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-emerald-100/30 hover:text-red-400 hover:bg-red-500/10 hover:border-red-500/20 transition-all">
              <LogOut className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </aside>
  )
}
