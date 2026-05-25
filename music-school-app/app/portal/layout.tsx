import { getCurrentUser } from '@/lib/auth'
import { redirect } from 'next/navigation'
import PortalNav from '@/components/portal/PortalNav'

export default async function PortalLayout({
  children
}: {
  children: React.ReactNode
}) {
  const user = await getCurrentUser()

  if (user.role !== 'STUDENT') redirect('/')

  return (
    <div className="min-h-screen bg-gray-50">
      <PortalNav user={user} />
      <main className="max-w-5xl mx-auto px-4 py-8">
        {children}
      </main>
    </div>
  )
}