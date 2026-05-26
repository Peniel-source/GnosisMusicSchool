import { prisma } from '@/lib/prisma'
import SessionsView from '@/components/admin/SessionsView'

async function getSessions() {
  return prisma.lessonSession.findMany({
    include: {
      instructor: true,
      enrollment: {
        include: {
          student: true,
          instrument: true
        }
      }
    },
    orderBy: { scheduledAt: 'asc' }
  })
}

export default async function AdminSessionsPage() {
  const sessions = await getSessions()
  
  return <SessionsView sessions={sessions} />
}
