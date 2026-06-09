import { createClient } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import type { Prisma } from './generated/prisma'

type Database = typeof prisma | Prisma.TransactionClient

type RedirectError = Error & { digest?: string }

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

  try {
    const dbUser = await prisma.user.findUnique({
      where: { supabaseUid: user.id },
      include: {
        student: true,
        instructor: true,
      }
    })

    if (!dbUser) redirect('/registration')

    return dbUser
  } catch (dbErr) {
    const redirectError = dbErr as RedirectError

    if (redirectError.digest?.includes('NEXT_REDIRECT')) {
      throw dbErr
    }
    console.error('getCurrentUser database error:', dbErr)
    // For server components, throwing an error will trigger the nearest error boundary
    throw new Error('Database connection failed. Please check your internet connection or database status.')
  }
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

  // Find the user by Supabase UID or Email. We only need the ID and student info.
  let user = await db.user.findFirst({
    where: {
      OR: [
        ...(supabaseUid ? [{ supabaseUid }] : []),
        { email }
      ]
    },
    include: { student: true }
  })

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

    if (firstName && lastName) {
      if (!user.student) {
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
      } else {
        // Update existing student record if new info provided
        const studentUpdate: Prisma.StudentUpdateInput = {}
        if (firstName) studentUpdate.firstName = firstName
        if (lastName) studentUpdate.lastName = lastName
        if (dateOfBirth) studentUpdate.dateOfBirth = dateOfBirth
        if (guardianId) {
          studentUpdate.guardian = { connect: { id: guardianId } }
        }

        if (Object.keys(studentUpdate).length > 0) {
          user = await db.user.update({
            where: { id: user.id },
            data: {
              student: {
                update: studentUpdate
              }
            },
            include: { student: true }
          })
        }
      }
    }

    return user
  }

  // Create new user if not found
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
  let result;
  
  try {
    result = await supabase.auth.signUp({ email, password })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    if (message.includes('getaddrinfo') || message.includes('fetch failed')) {
      return { error: new Error('Network error: Unable to reach authentication server. Please check your internet connection.') }
    }
    return { error: err }
  }

  const { data, error } = result

  if (error) return { error }

  const authUser = data.user ?? data.session?.user
  
  if (!authUser) {
    // This happens if email confirmation is enabled and the user might already exist.
    // We check our DB to see if we have a record.
    try {
      const existing = await prisma.user.findUnique({ where: { email } })
      if (existing) {
        return { error: new Error('An account with this email already exists. Please sign in.') }
      }
    } catch (dbErr) {
      console.error('Database connection error during signup check:', dbErr)
      return { error: new Error('Database connection error. Please ensure your internet is stable and your database credentials are correct.') }
    }
    
    return { error: new Error('Signup successful! Please check your email to confirm your account before signing in.') }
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
