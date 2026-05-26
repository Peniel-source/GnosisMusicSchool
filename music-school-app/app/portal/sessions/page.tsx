import { getCurrentUser } from '@/lib/auth'
import { getStudentByUserId } from '@/lib/data/student'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import SessionsView from '@/components/portal/SessionsView'

async function getStudentSessions(studentId: string) {
  return prisma.lessonSession.findMany({
    where: { enrollment: { studentId } },
    include: {
      instructor: true,
      enrollment: {
        include: { instrument: true }
      },
      attendance: {
        where: { studentId }
      }
    },
    orderBy: { scheduledAt: 'desc' }
  })
}

export default async function SessionsPage() {
  const user = await getCurrentUser()
  const student = await getStudentByUserId(user.id)
  if (!student) redirect('/login')

  const sessions = await getStudentSessions(student.id)
  const upcoming = sessions.filter(s => new Date(s.scheduledAt) >= new Date()).reverse()
  const past = sessions.filter(s => new Date(s.scheduledAt) < new Date())

  return <SessionsView upcoming={upcoming} past={past} />
}
