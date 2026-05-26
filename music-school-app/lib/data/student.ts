import { prisma } from '@/lib/prisma'

export async function getStudentDashboard(studentId: string) {
  const [student, upcomingSessions, recentAttendance, payments, progressNotes, eventRegistrations] =
    await Promise.all([

      // Basic profile
      prisma.student.findUnique({
        where: { id: studentId },
        include: {
          guardian: true,
          enrollments: {
            where: { status: 'ACTIVE' },
            include: { instrument: true }
          }
        }
      }),

      // Upcoming sessions (next 30 days)
      prisma.lessonSession.findMany({
        where: {
          enrollment: { studentId },
          scheduledAt: { gte: new Date() },
          status: 'scheduled'
        },
        include: {
          instructor: true,
          enrollment: { include: { instrument: true } }
        },
        orderBy: { scheduledAt: 'asc' },
        take: 5
      }),

      // Last 10 attendance records
      prisma.attendance.findMany({
        where: { studentId },
        include: {
          session: {
            include: {
              instructor: true,
              enrollment: { include: { instrument: true } }
            }
          }
        },
        orderBy: { session: { scheduledAt: 'desc' } },
        take: 10
      }),

      // All payments for active enrollments
      prisma.payment.findMany({
        where: { enrollment: { studentId } },
        orderBy: { dueDate: 'desc' },
        take: 6
      }),

      // Progress notes, latest first
      prisma.progressNote.findMany({
        where: { studentId },
        include: { instructor: true },
        orderBy: { createdAt: 'desc' },
        take: 5
      }),

      // Upcoming events the student registered for
      prisma.eventRegistration.findMany({
        where: { studentId },
        include: { event: true },
        orderBy: { event: { date: 'asc' } }
      })
    ])

  return {
    student,
    upcomingSessions,
    recentAttendance,
    payments,
    progressNotes,
    eventRegistrations
  }
}

export async function getStudentByUserId(userId: string) {
  return prisma.student.findUnique({
    where: { userId }
  })
}

export async function getLatestEnrollment(studentId: string) {
  return prisma.enrollment.findFirst({
    where: { studentId },
    include: { instrument: true },
    orderBy: { createdAt: 'desc' }
  })
}