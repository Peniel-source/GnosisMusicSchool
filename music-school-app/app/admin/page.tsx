import { prisma } from '@/lib/prisma'
import AdminStats from '@/components/admin/AdminStats'
import AdminCharts from '@/components/admin/AdminCharts'

async function getStats() {
  const [
    studentCount,
    pendingEnrollments,
    upcomingSessions,
    overduePayments
  ] = await Promise.all([
    prisma.student.count(),
    prisma.enrollment.count({ where: { status: 'SUBMITTED' } }),
    prisma.lessonSession.count({ 
      where: { 
        scheduledAt: { gte: new Date() },
        status: 'scheduled'
      } 
    }),
    prisma.payment.count({ where: { status: 'OVERDUE' } })
  ])

  return {
    studentCount,
    pendingEnrollments,
    upcomingSessions,
    overduePayments
  }
}

export default async function AdminDashboardPage() {
  const stats = await getStats()

  return (
    <div className="space-y-12">
      <div>
        <h1 className="text-3xl font-black text-[#063124] tracking-tight">Overview</h1>
        <p className="text-emerald-900/40 text-[13px] font-bold uppercase tracking-widest mt-1">Real-time school performance & metrics</p>
      </div>

      {/* Stats row with sparklines */}
      <AdminStats stats={stats} />

      {/* Primary charts row */}
      <AdminCharts />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pb-12">
        <div className="bg-white p-8 rounded-[2.5rem] border border-emerald-900/5 shadow-sm">
          <h3 className="font-black text-lg text-[#063124] tracking-tight mb-6">Recent Activity</h3>
          <div className="text-center py-12">
             <div className="w-16 h-16 bg-emerald-900/5 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <div className="w-8 h-1 bg-emerald-900/10 rounded-full" />
             </div>
             <p className="text-emerald-900/30 text-xs font-bold uppercase tracking-widest leading-relaxed">
               System activity logs <br/> Coming in Phase 6
             </p>
          </div>
        </div>

        <div className="bg-white p-8 rounded-[2.5rem] border border-emerald-900/5 shadow-sm">
          <h3 className="font-black text-lg text-[#063124] tracking-tight mb-6">Quick Tasks</h3>
          <div className="text-center py-12">
             <div className="w-16 h-16 bg-emerald-900/5 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <div className="w-8 h-8 rounded-full border-4 border-dashed border-emerald-900/10" />
             </div>
             <p className="text-emerald-900/30 text-xs font-bold uppercase tracking-widest leading-relaxed">
               Administrative tasks <br/> Coming soon
             </p>
          </div>
        </div>
      </div>
    </div>
  )
}
