import { prisma } from '@/lib/prisma'
import EnrollmentsTable from '@/components/admin/EnrollmentsTable'

async function getEnrollments() {
  return prisma.enrollment.findMany({
    include: {
      student: true,
      instrument: true
    },
    orderBy: { createdAt: 'desc' }
  })
}

export default async function AdminEnrollmentsPage() {
  const enrollments = await getEnrollments()

  return <EnrollmentsTable enrollments={enrollments} />
}
