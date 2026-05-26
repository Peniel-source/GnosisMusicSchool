import { createClient } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import type { Prisma } from './generated/prisma'

type Database = typeof prisma | Prisma.TransactionClient

type EnsureUserProfileOptions = {
  supabaseUid?: string
  email: string
  phone?: string
  role?: 'STUDENT' | 'INSTRUCTOR' | 'ADMIN'
  firstName?: string
  lastName?: string
  dateOfBirth?: Date
  guardianId?: string
}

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

  if (!dbUser) redirect('/registration')

  return dbUser
}

export async function ensureUserProfile(
  db: Database,
  options: EnsureUserProfileOptions
) {
  const {
    supabaseUid,
    email,
    phone,
    role = 'STUDENT',
    firstName,
    lastName,
    dateOfBirth,
    guardianId,
  } = options

  const userByUid = supabaseUid
    ? await db.user.findUnique({
        where: { supabaseUid },
        include: { student: true }
      })
    : null

  const userByEmail = await db.user.findUnique({
    where: { email },
    include: { student: true }
  })

  let user = userByUid ?? userByEmail

  if (userByUid && userByEmail && userByUid.id !== userByEmail.id) {
    if (!userByEmail.supabaseUid && userByUid.supabaseUid) {
      user = await db.user.update({
        where: { id: userByEmail.id },
        data: { supabaseUid: userByUid.supabaseUid },
        include: { student: true }
      })
    }
  }

  if (user) {
    const updateData: Partial<Prisma.UserUpdateInput> = {}

    if (!user.supabaseUid && supabaseUid) updateData.supabaseUid = supabaseUid
    if (!user.phone && phone) updateData.phone = phone
    if (!user.email && email) updateData.email = email

    if (Object.keys(updateData).length > 0) {
      user = await db.user.update({
        where: { id: user.id },
        data: updateData,
        include: { student: true }
      })
    }

    if (!user.student && firstName && lastName) {
      user = await db.user.update({
        where: { id: user.id },
        data: {
          student: {
            create: {
              firstName,
              lastName,
              dateOfBirth,
              guardianId,
            }
          }
        },
        include: { student: true }
      })
    }

    return user
  }

  return await db.user.create({
    data: {
      supabaseUid,
      email,
      phone,
      role,
      student: firstName && lastName
        ? {
            create: {
              firstName,
              lastName,
              dateOfBirth,
              guardianId,
            }
          }
        : undefined,
    },
    include: { student: true }
  })
}

export async function signUpWithSupabaseAndProfile({
  email,
  password,
  firstName,
  lastName,
  phone,
  role = 'STUDENT',
}: {
  email: string
  password: string
  firstName: string
  lastName: string
  phone?: string
  role?: 'STUDENT' | 'INSTRUCTOR' | 'ADMIN'
}) {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.signUp({ email, password })

  if (error) return { error }

  const authUser = data.user ?? data.session?.user
  if (!authUser) {
    return { error: new Error('Signup returned no authenticated user.') }
  }

  const user = await ensureUserProfile(prisma, {
    supabaseUid: authUser.id,
    email,
    phone,
    role,
    firstName,
    lastName,
  })

  return { user, authUser }
}
