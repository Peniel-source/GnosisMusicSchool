import { createClient } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'

export async function getCurrentUser() {
  const supabase = await createClient()
  const { data: { user }, error } = await supabase.auth.getUser()

  if (error || !user) redirect('/login')

  const dbUser = await prisma.user.findUnique({
    where: { supabaseUid: user.id },
    include: {
      student: true,
      instructor: true,
    }
  })

  // No DB row yet — this happens if signup created Supabase auth
  // but Prisma insert failed. Show a setup page instead of looping.
  if (!dbUser) redirect('/setup')

  return dbUser
}