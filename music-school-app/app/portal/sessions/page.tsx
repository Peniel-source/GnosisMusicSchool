import { getCurrentUser } from '@/lib/auth'
import { getStudentByUserId } from '@/lib/data/student'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { format } from 'date-fns'

async function getStudentSessions(studentId: string) {
  const [upcoming, past] = await Promise.all([
    prisma.lessonSession.findMany({
      where: {
        enrollment: { studentId },
        scheduledAt: { gte: new Date() },
        status: 'scheduled'
      },
      include: {
        instructor: true,
        enrollment: { include: { instrument: true } },
        attendance: { where: { studentId } }
      },
      orderBy: { scheduledAt: 'asc' }
    }),

    prisma.lessonSession.findMany({
      where: {
        enrollment: { studentId },
        scheduledAt: { lt: new Date() }
      },
      include: {
        instructor: true,
        enrollment: { include: { instrument: true } },
        attendance: { where: { studentId } }
      },
      orderBy: { scheduledAt: 'desc' },
      take: 20
    })
  ])

  return { upcoming, past }
}

const modeLabels: Record<string, string> = {
  STUDIO: 'Studio',
  HOME_TUITION: 'Home tuition',
  ONLINE: 'Online'
}

export default async function SessionsPage() {
  const user = await getCurrentUser()
  const student = await getStudentByUserId(user.id)
  if (!student) redirect('/login')

  const { upcoming, past } = await getStudentSessions(student.id)

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">My sessions</h1>
        <p className="text-gray-500 text-sm mt-1">
          All your scheduled and past lessons
        </p>
      </div>

      {/* Upcoming */}
      <section>
        <h2 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-3">
          Upcoming
        </h2>
        {upcoming.length === 0 ? (
          <div className="bg-white rounded-xl border p-6 text-sm text-gray-400">
            No upcoming sessions scheduled.
          </div>
        ) : (
          <div className="space-y-3">
            {upcoming.map(session => (
              <div key={session.id} className="bg-white rounded-xl border p-5 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 text-center">
                    <p className="text-xs text-gray-400 uppercase">
                      {format(new Date(session.scheduledAt), 'MMM')}
                    </p>
                    <p className="text-2xl font-semibold leading-none">
                      {format(new Date(session.scheduledAt), 'd')}
                    </p>
                  </div>
                  <div className="w-px h-10 bg-gray-100" />
                  <div>
                    <p className="font-medium">
                      {session.enrollment.instrument.name}
                    </p>
                    <p className="text-sm text-gray-500">
                      {session.instructor.firstName} {session.instructor.lastName}
                      {' · '}{format(new Date(session.scheduledAt), 'h:mm a')}
                      {' · '}{session.durationMins} min
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {modeLabels[session.mode]}
                      {session.location && ` · ${session.location}`}
                    </p>
                  </div>
                </div>
                <span className="text-xs bg-blue-50 text-blue-700 px-3 py-1 rounded-full font-medium">
                  Scheduled
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Past */}
      <section>
        <h2 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-3">
          Past sessions
        </h2>
        {past.length === 0 ? (
          <div className="bg-white rounded-xl border p-6 text-sm text-gray-400">
            No past sessions yet.
          </div>
        ) : (
          <div className="space-y-3">
            {past.map(session => {
              const attendanceRecord = session.attendance[0]
              return (
                <div key={session.id} className="bg-white rounded-xl border p-5 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 text-center">
                      <p className="text-xs text-gray-400 uppercase">
                        {format(new Date(session.scheduledAt), 'MMM')}
                      </p>
                      <p className="text-2xl font-semibold leading-none text-gray-400">
                        {format(new Date(session.scheduledAt), 'd')}
                      </p>
                    </div>
                    <div className="w-px h-10 bg-gray-100" />
                    <div>
                      <p className="font-medium text-gray-700">
                        {session.enrollment.instrument.name}
                      </p>
                      <p className="text-sm text-gray-400">
                        {session.instructor.firstName} {session.instructor.lastName}
                        {' · '}{format(new Date(session.scheduledAt), 'h:mm a')}
                      </p>
                      {attendanceRecord?.note && (
                        <p className="text-xs text-gray-400 mt-0.5 italic">
                          "{attendanceRecord.note}"
                        </p>
                      )}
                    </div>
                  </div>
                  {attendanceRecord ? (
                    <span className={`text-xs px-3 py-1 rounded-full font-medium ${
                      attendanceRecord.present
                        ? 'bg-green-50 text-green-700'
                        : 'bg-red-50 text-red-700'
                    }`}>
                      {attendanceRecord.present ? 'Attended' : 'Missed'}
                    </span>
                  ) : (
                    <span className="text-xs bg-gray-50 text-gray-400 px-3 py-1 rounded-full">
                      No record
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}