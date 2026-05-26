import { getCurrentUser } from '@/lib/auth'
import { getStudentDashboard, getStudentByUserId, getLatestEnrollment } from '@/lib/data/student'
import { redirect } from 'next/navigation'
import PortalDashboardView from '@/components/portal/PortalDashboardView'
import PortalPendingView from '@/components/portal/PortalPendingView'
import { serialize } from '@/lib/utils'

export default async function PortalDashboard() {
  const user = await getCurrentUser()
  const student = await getStudentByUserId(user.id)

  if (!student) redirect('/login')

  // Get the latest enrollment to check status
  const enrollment = await getLatestEnrollment(student.id)

  if (!enrollment) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50/30">
        <PortalPendingView status="NO_ENROLLMENT" student={serialize(student)} />
      </div>
    )
  }

  // Check enrollment status
  const isActive = enrollment.status === 'ACTIVE' || enrollment.status === 'ENROLLED'
  const isSubmitted = enrollment.status === 'SUBMITTED'
  const isIntroBooked = enrollment.status === 'INTRO_BOOKED'
  const isPaused = enrollment.status === 'PAUSED'
  const isCancelled = enrollment.status === 'CANCELLED'

  // If not active/enrolled, show pending status
  if (!isActive) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50/30">
        <PortalPendingView
          status={isSubmitted ? 'SUBMITTED' : isIntroBooked ? 'INTRO_BOOKED' : isPaused ? 'PAUSED' : 'CANCELLED'}
          enrollment={serialize(enrollment)}
          student={serialize(student)}
        />
      </div>
    )
  }

  // If active/enrolled, fetch dashboard data and show full view
  const dashboard = await getStudentDashboard(student.id)

  return <PortalDashboardView student={serialize(student)} enrollment={serialize(enrollment)} dashboard={serialize(dashboard)} />
}