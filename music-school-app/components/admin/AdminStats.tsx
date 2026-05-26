"use client";

import { 
  Users, 
  Calendar, 
  Clock, 
  AlertCircle,
  TrendingUp,
  TrendingDown
} from 'lucide-react'
import { AreaChart, Area, ResponsiveContainer } from 'recharts'

// Mock trend data for sparklines
const mockData = [
  { value: 400 }, { value: 300 }, { value: 600 }, { value: 800 }, 
  { value: 500 }, { value: 900 }, { value: 1100 }
]

function StatCard({ label, value, icon: Icon, color, trend }: any) {
  return (
    <div className="bg-white p-6 rounded-[2.5rem] border border-emerald-900/5 shadow-sm hover:shadow-xl hover:shadow-emerald-900/5 transition-all group overflow-hidden relative">
      {/* Decorative gradient */}
      <div className={`absolute -top-10 -right-10 w-24 h-24 rounded-full blur-3xl opacity-0 group-hover:opacity-20 transition-opacity ${color.split(' ')[0]}`} />
      
      <div className="flex justify-between items-start mb-6">
        <div className={`p-4 rounded-2xl ${color} shadow-sm group-hover:scale-110 transition-transform`}>
          <Icon className="w-6 h-6" />
        </div>
        <div className="w-24 h-12">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={mockData}>
              <Area 
                type="monotone" 
                dataKey="value" 
                stroke={color.includes('emerald') ? '#10b981' : color.includes('amber') ? '#f59e0b' : color.includes('blue') ? '#3b82f6' : '#ef4444'} 
                fill={color.includes('emerald') ? '#d1fae5' : color.includes('amber') ? '#fef3c7' : color.includes('blue') ? '#dbeafe' : '#fee2e2'} 
                strokeWidth={2}
                fillOpacity={0.4}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div>
        <p className="text-[11px] font-black text-emerald-900/30 uppercase tracking-[0.15em] mb-1">{label}</p>
        <div className="flex items-end gap-3">
          <p className="text-4xl font-black text-[#063124] tracking-tight">{value}</p>
          <div className={`flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full mb-1.5 ${trend > 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
            {trend > 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            {Math.abs(trend)}%
          </div>
        </div>
      </div>
    </div>
  )
}

export default function AdminStats({ stats }: { stats: any }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
      <StatCard 
        label="Total Students" 
        value={stats.studentCount} 
        icon={Users} 
        color="bg-blue-50 text-blue-600" 
        trend={12}
      />
      <StatCard 
        label="Pending Enrollments" 
        value={stats.pendingEnrollments} 
        icon={Clock} 
        color="bg-amber-50 text-amber-600" 
        trend={-5}
      />
      <StatCard 
        label="Upcoming Sessions" 
        value={stats.upcomingSessions} 
        icon={Calendar} 
        color="bg-emerald-50 text-emerald-600" 
        trend={24}
      />
      <StatCard 
        label="Overdue Payments" 
        value={stats.overduePayments} 
        icon={AlertCircle} 
        color="bg-red-50 text-red-600" 
        trend={-2}
      />
    </div>
  )
}
