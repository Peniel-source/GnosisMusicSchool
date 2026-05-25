import { getCurrentUser } from '@/lib/auth'
import { getStudentDashboard, getStudentByUserId } from '@/lib/data/student'
import { redirect } from 'next/navigation'
import UpcomingSessions from '@/components/portal/UpcomingSessions'
import AttendanceSummary from '@/components/portal/AttendanceSummary'
import PaymentStatus from '@/components/portal/PaymentStatus'
import ProgressNotes from '@/components/portal/ProgressNotes'

export default async function PortalDashboard() {
  const user = await getCurrentUser()
  const student = await getStudentByUserId(user.id)

  if (!student) redirect('/login')

  const {
    upcomingSessions,
    recentAttendance,
    payments,
    progressNotes,
    eventRegistrations
  } = await getStudentDashboard(student.id)

  // Attendance rate calculation
  const attended = recentAttendance.filter(a => a.present).length
  const attendanceRate = recentAttendance.length
    ? Math.round((attended / recentAttendance.length) * 100)
    : 0

  // Overdue payments
  const overdueCount = payments.filter(p => p.status === 'OVERDUE').length

  return (
    <div className="space-y-8">
      {/* Welcome */}
      <div>
        <h1 className="text-2xl font-semibold">
          Welcome back, {student.firstName}
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          Here's what's happening with your lessons
        </p>
      </div>

      {/* Overdue payment warning */}
      {overdueCount > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700">
          You have {overdueCount} overdue payment{overdueCount > 1 ? 's' : ''}.{' '}
          <a href="/portal/payments" className="underline font-medium">View payments →</a>
        </div>
      )}

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border p-4">
          <p className="text-sm text-gray-500">Upcoming lessons</p>
          <p className="text-3xl font-semibold mt-1">{upcomingSessions.length}</p>
        </div>
        <div className="bg-white rounded-xl border p-4">
          <p className="text-sm text-gray-500">Attendance rate</p>
          <p className="text-3xl font-semibold mt-1">{attendanceRate}%</p>
        </div>
        <div className="bg-white rounded-xl border p-4">
          <p className="text-sm text-gray-500">Events registered</p>
          <p className="text-3xl font-semibold mt-1">{eventRegistrations.length}</p>
        </div>
      </div>

      {/* Main content */}
      <div className="grid grid-cols-2 gap-6">
        <UpcomingSessions sessions={upcomingSessions} />
        <PaymentStatus payments={payments} />
      </div>

      <div className="grid grid-cols-2 gap-6">
        <AttendanceSummary attendance={recentAttendance} />
        <ProgressNotes notes={progressNotes} />
      </div>
    </div>
  )
}