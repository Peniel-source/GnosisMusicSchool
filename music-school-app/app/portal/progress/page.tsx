import { getCurrentUser } from '@/lib/auth'
import { getStudentByUserId } from '@/lib/data/student'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import ProgressPageView from '@/components/portal/ProgressPageView'

async function getStudentProgress(studentId: string) {
  return prisma.progressNote.findMany({
    where: { studentId },
    include: {
      instructor: true
    },
    orderBy: { createdAt: 'desc' }
  })
}

export default async function ProgressPage() {
  const user = await getCurrentUser()
  const student = await getStudentByUserId(user.id)
  if (!student) redirect('/login')

  const notes = await getStudentProgress(student.id)

  // Group notes by term
  const groupedNotes = notes.reduce((acc, note) => {
    const term = note.term || 'General Progress'
    if (!acc[term]) acc[term] = []
    acc[term].push(note)
    return acc
  }, {} as Record<string, typeof notes>)

  return <ProgressPageView groupedNotes={groupedNotes} notesCount={notes.length} />
}
