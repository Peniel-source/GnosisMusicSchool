import { getCurrentUser } from '@/lib/auth'
import { redirect } from 'next/navigation'
import PortalNav from '@/components/portal/PortalNav'
import PortalHeader from '@/components/portal/PortalHeader'

export default async function PortalLayout({
  children
}: {
  children: React.ReactNode
}) {
  const user = await getCurrentUser()

  if (user.role !== 'STUDENT') redirect('/')

  return (
    <div className="flex min-h-screen bg-[#F4F7F6]">
      <PortalNav user={user} />

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0">
        <PortalHeader userEmail={user.email} />

        <div className="p-10 max-w-[1600px] mx-auto w-full">
          {children}
        </div>
      </main>
    </div>
  )
}
