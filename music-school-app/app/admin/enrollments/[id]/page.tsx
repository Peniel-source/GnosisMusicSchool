import { prisma } from '@/lib/prisma'
import { notFound } from 'next/navigation'
import EnrollmentDetailView from '@/components/admin/EnrollmentDetailView'
import { serialize } from '@/lib/utils'

async function getEnrollment(id: string) {
  return prisma.enrollment.findUnique({
    where: { id },
    include: {
      student: {
        include: {
          user: true,
          guardian: true
        }
      },
      instrument: true,
      payments: {
        orderBy: { createdAt: 'desc' }
      }
    }
  })
}

export default async function EnrollmentDetailPage({
  params
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const enrollment = await getEnrollment(id)

  if (!enrollment) notFound()

  return <EnrollmentDetailView enrollment={serialize(enrollment)} />
}
