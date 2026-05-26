"use client";

import { format } from 'date-fns'
import { Download, CreditCard, TrendingUp, Clock } from 'lucide-react'

const statusStyles: Record<string, string> = {
  PAID: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  OVERDUE: 'bg-red-50 text-red-700 border-red-200',
}

export default function PaymentsPageView({ payments, totalPaid, totalOwed }: any) {
  return (
    <div className="space-y-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-[#063124] tracking-tight uppercase">Billing</h1>
          <p className="text-emerald-900/40 text-[13px] font-bold uppercase tracking-widest mt-1">
            Transaction history & tuition management
          </p>
        </div>
        <button className="bg-white border border-emerald-900/5 text-[#063124] px-6 py-2.5 rounded-2xl text-[11px] font-black uppercase tracking-widest flex items-center gap-2 hover:bg-emerald-50 transition-colors shadow-sm">
          <Download className="w-4 h-4" />
          Statement
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-[2.5rem] border border-emerald-900/5 shadow-sm hover:shadow-xl hover:shadow-emerald-900/5 transition-all group">
          <div className="flex items-center gap-3 text-emerald-900/40 mb-6">
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl group-hover:scale-110 transition-transform">
              <TrendingUp className="w-5 h-5" />
            </div>
            <p className="text-[11px] font-black uppercase tracking-widest">Total Settled</p>
          </div>
          <p className="text-4xl font-black text-[#063124] tracking-tight">GHS {totalPaid.toFixed(2)}</p>
        </div>

        <div className="bg-white p-8 rounded-[2.5rem] border border-emerald-900/5 shadow-sm hover:shadow-xl hover:shadow-emerald-900/5 transition-all group">
          <div className="flex items-center gap-3 text-emerald-900/40 mb-6">
            <div className="p-3 bg-red-50 text-red-600 rounded-2xl group-hover:scale-110 transition-transform">
              <Clock className="w-5 h-5" />
            </div>
            <p className="text-[11px] font-black uppercase tracking-widest">Pending Balance</p>
          </div>
          <p className={`text-4xl font-black tracking-tight ${totalOwed > 0 ? 'text-red-600' : 'text-[#063124]'}`}>
            GHS {totalOwed.toFixed(2)}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] border border-emerald-900/5 shadow-sm overflow-hidden">
        <div className="px-8 py-6 border-b border-emerald-900/5 flex items-center justify-between bg-emerald-900/[0.02]">
          <h3 className="font-black text-[#063124] uppercase tracking-tight text-sm">Transaction Ledger</h3>
          <span className="text-[10px] font-black uppercase tracking-widest bg-[#063124] text-white px-2.5 py-1 rounded-full">
            {payments.length} Records
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-emerald-900/[0.01] border-b border-emerald-900/5">
                <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-900/30">Description</th>
                <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-900/30">Value</th>
                <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-900/30">Due Date</th>
                <th className="px-8 py-6 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-900/30 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-900/5">
              {payments.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-8 py-20 text-center text-emerald-900/20 text-xs font-bold uppercase tracking-widest italic">
                    No transactions found
                  </td>
                </tr>
              ) : (
                payments.map((payment: any) => (
                  <tr key={payment.id} className="hover:bg-emerald-900/[0.01] transition-colors">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-emerald-900/5 flex items-center justify-center border border-emerald-900/5 text-[#063124] font-black text-[10px]">
                          <CreditCard className="w-4 h-4 text-emerald-900/20" />
                        </div>
                        <div>
                          <p className="font-black text-[#063124] text-xs uppercase leading-none">
                            {payment.enrollment.instrument.name} lessons
                          </p>
                          {payment.paidAt && (
                            <p className="text-[9px] text-emerald-500 uppercase font-black tracking-widest mt-1.5 flex items-center gap-1">
                               Settled on {format(new Date(payment.paidAt), 'MMM d, yyyy')}
                            </p>
                          )}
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
                    <td className="px-8 py-6 text-right">
                       <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[9px] uppercase font-black tracking-[0.15em] border ${statusStyles[payment.status]}`}>
                         <div className={`w-1.5 h-1.5 rounded-full ${statusStyles[payment.status].split(' ')[1].replace('text-', 'bg-')}`} />
                        {payment.status}
                      </span>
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
