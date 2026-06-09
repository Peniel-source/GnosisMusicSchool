import RegistrationForm from './RegistrationForm'
import { prisma } from '@/lib/prisma'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export default async function RegistrationPage() {
  let instruments = []

  try {
    instruments = await prisma.instrument.findMany({
      orderBy: { name: 'asc' }
    })
  } catch (error) {
    console.error('Registration page DB connection error:', error)
  }

  let isAuthenticated = false
  let currentEmail: string | undefined = undefined
  let hasEnrollment = false

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (user) {
    isAuthenticated = true
    currentEmail = user.email ?? undefined

    try {
      const dbUser = await prisma.user.findUnique({
        where: { supabaseUid: user.id },
        include: { student: true }
      })

      if (dbUser?.student) {
        const enrollment = await prisma.enrollment.findFirst({
          where: { studentId: dbUser.student.id },
          orderBy: { createdAt: 'desc' }
        })
        if (enrollment) {
          hasEnrollment = true
        }
      }
    } catch (dbErr) {
      if (dbErr instanceof Error && (dbErr as any).digest?.includes('NEXT_REDIRECT')) {
        throw dbErr
      }
      console.error('Registration page user check error:', dbErr)
      // We continue as "not having enrollment" so they can at least see the form,
      // though submission might fail later if the DB stays down.
    }
  }

  if (isAuthenticated && hasEnrollment) {
    redirect('/portal')
  }

  return (
    <RegistrationForm
      instruments={instruments}
      isAuthenticated={isAuthenticated}
      currentEmail={currentEmail}
    />
  )
}