import { getCurrentUser } from '@/lib/auth'
import { getStudentByUserId } from '@/lib/data/student'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { format } from 'date-fns'

async function getStudentProgress(studentId: string) {
  const [notes, enrollments] = await Promise.all([
    prisma.progressNote.findMany({
      where: { studentId },
      include: { instructor: true },
      orderBy: { createdAt: 'desc' }
    }),
    prisma.enrollment.findMany({
      where: { studentId, status: 'ACTIVE' },
      include: { instrument: true }
    })
  ])
  return { notes, enrollments }
}

export default async function ProgressPage() {
  const user = await getCurrentUser()
  const student = await getStudentByUserId(user.id)
  if (!student) redirect('/login')

  const { notes, enrollments } = await getStudentProgress(student.id)

  // Group notes by term
  const notesByTerm = notes.reduce((acc, note) => {
    const key = note.term || 'General'
    if (!acc[key]) acc[key] = []
    acc[key].push(note)
    return acc
  }, {} as Record<string, typeof notes>)

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Progress</h1>
        <p className="text-gray-500 text-sm mt-1">
          Notes and feedback from your instructors
        </p>
      </div>

      {/* Active enrollments */}
      {enrollments.length > 0 && (
        <div className="flex gap-3">
          {enrollments.map(enrollment => (
            <div key={enrollment.id} className="bg-white border rounded-xl px-4 py-3">
              <p className="text-sm font-medium">{enrollment.instrument.name}</p>
              <p className="text-xs text-gray-500 mt-0.5">
                {enrollment.plan}x per week · {enrollment.mode}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Notes grouped by term */}
      {Object.keys(notesByTerm).length === 0 ? (
        <div className="bg-white rounded-xl border p-6 text-sm text-gray-400">
          No progress notes yet. Notes from your instructor will appear here.
        </div>
      ) : (
        <div className="space-y-8">
          {Object.entries(notesByTerm).map(([term, termNotes]) => (
            <section key={term}>
              <h2 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-3">
                {term}
              </h2>
              <div className="space-y-3">
                {termNotes.map(note => (
                  <div key={note.id} className="bg-white rounded-xl border p-5">
                    <p className="text-sm leading-relaxed">{note.content}</p>
                    <div className="flex items-center justify-between mt-3 pt-3 border-t">
                      <p className="text-xs text-gray-500">
                        {note.instructor.firstName} {note.instructor.lastName}
                      </p>
                      <p className="text-xs text-gray-400">
                        {format(new Date(note.createdAt), 'MMM d, yyyy')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}