"use client";

import { 
  Calendar, 
  Clock, 
  CreditCard, 
  Award, 
  ChevronRight, 
  AlertCircle,
  TrendingUp,
  Music,
  Star,
  BookOpen,
  Target,
  Zap
} from "lucide-react";
import Link from "next/link";
import { AreaChart, Area, ResponsiveContainer, XAxis, Tooltip } from 'recharts'
import UpcomingSessions from "./UpcomingSessions";
import AttendanceSummary from "./AttendanceSummary";
import PaymentStatus from "./PaymentStatus";
import ProgressNotes from "./ProgressNotes";

const learningData = [
  { name: 'W1', hours: 4 },
  { name: 'W2', hours: 6 },
  { name: 'W3', hours: 5 },
  { name: 'W4', hours: 8 },
  { name: 'W5', hours: 7 },
  { name: 'W6', hours: 10 },
]

function QuickStatCard({ label, value, icon: Icon, color }: any) {
  const colorMap: any = {
    'blue': { bg: 'bg-blue-50', icon: 'text-blue-600', border: 'border-blue-200/50' },
    'emerald': { bg: 'bg-emerald-50', icon: 'text-emerald-600', border: 'border-emerald-200/50' },
    'amber': { bg: 'bg-amber-50', icon: 'text-amber-600', border: 'border-amber-200/50' },
    'purple': { bg: 'bg-purple-50', icon: 'text-purple-600', border: 'border-purple-200/50' },
  }
  
  const colors = colorMap[color] || colorMap['blue']
  
  return (
    <div className={`${colors.bg} p-4 rounded-2xl border ${colors.border} transition-all hover:shadow-md group`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-[10px] font-bold text-gray-600 uppercase tracking-wider">{label}</span>
        <Icon className={`w-4 h-4 ${colors.icon} opacity-60`} />
      </div>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
    </div>
  )
}

export default function PortalDashboardView({
  student,
  enrollment,
  dashboard,
}: any) {
  const {
    upcomingSessions,
    recentAttendance,
    payments,
    progressNotes,
    eventRegistrations,
  } = dashboard;

  const attended = recentAttendance.filter((a: any) => a.present).length;
  const attendanceRate = recentAttendance.length
    ? Math.round((attended / recentAttendance.length) * 100)
    : 0;

  const overdueCount = payments.filter((p: any) => p.status === "OVERDUE").length;
  const totalBalance = payments.reduce((sum: number, p: any) => sum + (p.amount || 0), 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50/30">
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
        
        {/* Hero Header */}
        <div className="pt-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="space-y-2">
              <h1 className="text-5xl font-bold text-gray-900 tracking-tight">
                Welcome back, <span className="text-emerald-600">{student.firstName}</span>
              </h1>
              <p className="text-gray-600 text-lg">
                Your {enrollment.instrument.name} learning journey
              </p>
            </div>
            <div className="flex gap-3">
              <div className="bg-white border border-gray-200 rounded-xl px-4 py-3 shadow-sm">
                <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide mb-1">Current Plan</p>
                <p className="text-sm font-bold text-gray-900">{enrollment.plan}x Weekly</p>
              </div>
              <div className="bg-white border border-gray-200 rounded-xl px-4 py-3 shadow-sm">
                <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide mb-1">Instrument</p>
                <p className="text-sm font-bold text-gray-900">{enrollment.instrument.name}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Alert Banner */}
        {overdueCount > 0 && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-4 animate-pulse">
            <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <AlertCircle className="w-5 h-5 text-red-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-red-900 text-sm">Payment Attention Needed</p>
              <p className="text-red-700 text-sm">You have {overdueCount} overdue {overdueCount === 1 ? 'payment' : 'payments'}.</p>
            </div>
            <Link 
              href="/portal/payments" 
              className="text-red-600 hover:text-red-700 font-semibold text-sm whitespace-nowrap"
            >
              View →
            </Link>
          </div>
        )}

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <QuickStatCard 
            label="Upcoming Sessions" 
            value={upcomingSessions.length} 
            icon={Calendar} 
            color="blue"
          />
          <QuickStatCard 
            label="Attendance" 
            value={`${attendanceRate}%`} 
            icon={Clock} 
            color="emerald"
          />
          <QuickStatCard 
            label="Progress Notes" 
            value={progressNotes.length} 
            icon={BookOpen} 
            color="purple"
          />
          <QuickStatCard 
            label="Events Registered" 
            value={eventRegistrations.length} 
            icon={Award} 
            color="amber"
          />
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Column - Sessions & Progress */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* Upcoming Sessions Card */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-gray-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                      <Calendar className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <h2 className="font-bold text-gray-900">Upcoming Sessions</h2>
                      <p className="text-sm text-gray-500">{upcomingSessions.length} lessons scheduled</p>
                    </div>
                  </div>
                  <Link href="/portal/sessions" className="text-blue-600 hover:text-blue-700 font-semibold text-sm">
                    View All →
                  </Link>
                </div>
              </div>
              <div className="p-6">
                <UpcomingSessions sessions={upcomingSessions} />
              </div>
            </div>

            {/* Learning Progress Chart */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <div className="mb-6">
                <h2 className="font-bold text-gray-900 text-lg mb-1">Learning Progress</h2>
                <p className="text-sm text-gray-500">Weekly practice hours this month</p>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={learningData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#059669" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#059669" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <XAxis 
                      dataKey="name" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: '#999', fontSize: 12 }} 
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: '#fff', 
                        borderRadius: '12px', 
                        border: '1px solid #e5e7eb',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                      }}
                      formatter={(value) => [`${value}h`, 'Hours']}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="hours" 
                      stroke="#059669" 
                      strokeWidth={2}
                      fillOpacity={1} 
                      fill="url(#colorHours)" 
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Attendance Summary */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="font-bold text-gray-900 text-lg">Attendance Record</h2>
                  <p className="text-sm text-gray-500 mt-1">{recentAttendance.length} recent sessions</p>
                </div>
                <div className="text-right">
                  <p className="text-3xl font-bold text-emerald-600">{attendanceRate}%</p>
                  <p className="text-xs text-gray-500 mt-1">attendance rate</p>
                </div>
              </div>
              <AttendanceSummary attendance={recentAttendance} />
            </div>

          </div>

          {/* Right Column - Payment & Progress Notes */}
          <div className="space-y-8">
            
            {/* Payment Status Card */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-gray-900">Payment Status</h2>
                <CreditCard className="w-5 h-5 text-gray-400" />
              </div>
              <div className="space-y-4 mb-6 pb-6 border-b border-gray-100">
                <div className="bg-gradient-to-br from-emerald-50 to-blue-50 rounded-lg p-4">
                  <p className="text-xs text-gray-600 font-semibold uppercase tracking-wider mb-1">Monthly Fee</p>
                  <p className="text-2xl font-bold text-gray-900">GHS {Number(enrollment.monthlyFee).toFixed(2)}</p>
                </div>
                <PaymentStatus payments={payments} />
              </div>
              <Link 
                href="/portal/payments"
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2 rounded-lg text-center transition-colors text-sm"
              >
                Manage Payments
              </Link>
            </div>

            {/* Progress Notes */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-gray-900">Instructor Notes</h2>
                <BookOpen className="w-5 h-5 text-gray-400" />
              </div>
              <ProgressNotes notes={progressNotes} />
              {progressNotes.length === 0 && (
                <div className="text-center py-8">
                  <BookOpen className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">No notes yet from your instructor</p>
                </div>
              )}
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
