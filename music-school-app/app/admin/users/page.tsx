import { prisma } from '@/lib/prisma'
import UsersView from '@/components/admin/UsersView'

async function getUsers() {
  return prisma.user.findMany({
    include: {
      student: true,
      instructor: true
    },
    orderBy: { createdAt: 'desc' }
  })
}

export default async function AdminUsersPage() {
  const users = await getUsers()

  return <UsersView users={users} />
}
