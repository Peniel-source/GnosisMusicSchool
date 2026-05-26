"use client";

import { format } from 'date-fns'
import { 
  Search, 
  AlertCircle,
  Clock,
  TrendingUp,
  ArrowUpRight,
  Download,
  CreditCard,
  ChevronRight,
  MoreHorizontal
} from 'lucide-react'

const statusStyles: Record<string, string> = {
  PAID: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  OVERDUE: 'bg-red-50 text-red-700 border-red-200',
}

export default function PaymentsView({ payments }: { payments: any[] }) {
  const totalReceived = payments
    .filter(p => p.status === 'PAID')
    .reduce((sum, p) => sum + Number(p.amount), 0)
    
  const totalPending = payments
    .filter(p => p.status === 'PENDING')
    .reduce((sum, p) => sum + Number(p.amount), 0)
    
  const totalOverdue = payments
    .filter(p => p.status === 'OVERDUE')
    .reduce((sum, p) => sum + Number(p.amount), 0)

  return (
    <div className="space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-[#063124] tracking-tight uppercase">Billing</h1>
          <p className="text-emerald-900/40 text-[13px] font-bold uppercase tracking-widest mt-1">
            Revenue tracking & student payment history
          </p>
        </div>
        <div className="flex gap-3">
          <button className="bg-white border border-emerald-900/5 text-[#063124] px-6 py-2.5 rounded-2xl text-[11px] font-black uppercase tracking-widest flex items-center gap-2 hover:bg-emerald-50 transition-colors shadow-sm">
            <Download className="w-4 h-4" />
            Export Data
          </button>
        </div>
      </div>

      {/* High-end Financial Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
        <div className="bg-white p-8 rounded-[2.5rem] border border-emerald-900/5 shadow-sm hover:shadow-xl hover:shadow-emerald-900/5 transition-all group">
          <div className="flex items-center gap-3 text-emerald-900/40 mb-6">
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl group-hover:scale-110 transition-transform">
              <TrendingUp className="w-5 h-5" />
            </div>
            <p className="text-[11px] font-black uppercase tracking-widest">Total Received</p>
          </div>
          <p className="text-4xl font-black text-[#063124] tracking-tight">GHS {totalReceived.toFixed(2)}</p>
        </div>

        <div className="bg-white p-8 rounded-[2.5rem] border border-emerald-900/5 shadow-sm hover:shadow-xl hover:shadow-emerald-900/5 transition-all group">
          <div className="flex items-center gap-3 text-emerald-900/40 mb-6">
            <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl group-hover:scale-110 transition-transform">
              <Clock className="w-5 h-5" />
            </div>
            <p className="text-[11px] font-black uppercase tracking-widest">Total Pending</p>
          </div>
          <p className="text-4xl font-black text-[#063124] tracking-tight">GHS {totalPending.toFixed(2)}</p>
        </div>

        <div className="bg-white p-8 rounded-[2.5rem] border border-emerald-900/5 shadow-sm hover:shadow-xl hover:shadow-emerald-900/5 transition-all group">
          <div className="flex items-center gap-3 text-emerald-900/40 mb-6">
            <div className="p-3 bg-red-50 text-red-600 rounded-2xl group-hover:scale-110 transition-transform">
              <AlertCircle className="w-5 h-5" />
            </div>
            <p className="text-[11px] font-black uppercase tracking-widest">Total Overdue</p>
          </div>
          <p className="text-4xl font-black text-red-600 tracking-tight">GHS {totalOverdue.toFixed(2)}</p>
        </div>
      </div>

      {/* Transaction Table */}
      <div className="bg-white rounded-[2.5rem] border border-emerald-900/5 shadow-sm overflow-hidden">
        <div className="px-8 py-6 border-b border-emerald-900/5 flex items-center justify-between bg-emerald-900/[0.02]">
          <h3 className="font-black text-[#063124] uppercase tracking-tight text-sm">Ledger</h3>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-900/20" />
            <input 
              type="text" 
              placeholder="Search records..." 
              className="pl-10 pr-4 py-2 bg-white border border-emerald-900/5 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500/10 transition-all"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-emerald-900/[0.01] border-b border-emerald-900/5">
                <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-900/30">Recipient</th>
                <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-900/30">Value</th>
                <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-900/30">Due Date</th>
                <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-900/30">Channel</th>
                <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-900/30">Status</th>
                <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-900/30 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-900/5">
              {payments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-8 py-20 text-center text-emerald-900/20 text-xs font-bold uppercase tracking-widest italic">
                    No transaction history found
                  </td>
                </tr>
              ) : (
                payments.map((payment) => (
                  <tr key={payment.id} className="hover:bg-emerald-900/[0.01] transition-colors">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-emerald-900/5 flex items-center justify-center border border-emerald-900/5 text-[#063124] font-black text-[10px]">
                          {payment.enrollment.student.firstName[0]}{payment.enrollment.student.lastName[0]}
                        </div>
                        <div>
                          <p className="font-black text-[#063124] text-xs uppercase leading-none">
                            {payment.enrollment.student.firstName} {payment.enrollment.student.lastName}
                          </p>
                          <p className="text-[10px] text-emerald-900/30 uppercase font-bold tracking-widest mt-1.5">
                            {payment.enrollment.instrument.name}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <p className="font-black text-[#063124] text-sm tracking-tight">
                        {payment.currency} {Number(payment.amount).toFixed(2)}
                      </p>
                    </td>
                    <td className="px-8 py-6 text-[11px] text-emerald-900/40 font-bold uppercase tracking-widest">
                      {format(new Date(payment.dueDate), 'MMM d, yyyy')}
                    </td>
                    <td className="px-8 py-6">
                      <span className="text-[9px] font-black uppercase tracking-widest text-[#063124] bg-emerald-900/5 px-2.5 py-1.5 rounded-lg border border-emerald-900/5">
                        {payment.method.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-8 py-6">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[9px] uppercase font-black tracking-[0.15em] border ${statusStyles[payment.status]}`}>
                         <div className={`w-1.5 h-1.5 rounded-full ${statusStyles[payment.status].split(' ')[1].replace('text-', 'bg-')}`} />
                        {payment.status}
                      </span>
                    </td>
                    <td className="px-8 py-6 text-right">
                       <div className="flex items-center justify-end gap-3">
                        <button className="bg-emerald-900/5 text-[#063124] p-2.5 rounded-xl hover:bg-[#063124] hover:text-white transition-all shadow-sm">
                          <ArrowUpRight className="w-4 h-4" />
                        </button>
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
