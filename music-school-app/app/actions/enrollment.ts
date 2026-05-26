'use server'

import { prisma } from '@/lib/prisma'
import { enrollmentSchema } from '@/lib/validations/enrollment'
import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

// Monthly fees per plan
const MONTHLY_FEES: Record<string, number> = {
  '1': 450,  // once a week
  '2': 700,  // twice a week
}

export async function submitEnrollment(formData: FormData) {
  const raw = Object.fromEntries(formData.entries())
  const parsed = enrollmentSchema.safeParse(raw)

  if (!parsed.success) {
    return {
      error: 'Please check your form — some fields are missing or invalid.',
      fields: parsed.error.flatten().fieldErrors
    }
  }

  const data = parsed.data

  // Calculate age to determine if guardian is needed
  const dob = new Date(data.dateOfBirth)
  const age = Math.floor(
    (Date.now() - dob.getTime()) / (1000 * 60 * 60 * 24 * 365.25)
  )
  const isMinor = age < 18

  if (isMinor && (!data.guardianFirstName || !data.guardianPhone)) {
    return {
      error: 'Guardian details are required for students under 18.'
    }
  }

  try {
    const supabase = await createClient()
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser()

    const userEmail = authUser?.email
    if (authUser && data.email && data.email !== userEmail) {
      return {
        error: 'You are already logged in with a different email. Please use your logged in account or log out to enroll with another email.'
      }
    }

    const emailToUse = userEmail || data.email

    // Check if instrument exists
    const instrument = await prisma.instrument.findUnique({
      where: { id: data.instrumentId }
    })
    if (!instrument) return { error: 'Selected instrument not found.' }

    // Check if email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: emailToUse },
      include: { student: true }
    })

    const loggedInStudentUser = authUser
      ? await prisma.user.findUnique({
          where: { supabaseUid: authUser.id },
          include: { student: true }
        })
      : null

    const targetUser = existingUser ?? loggedInStudentUser

    if (authUser && !data.password) {
      await prisma.$transaction(async (tx) => {
        let studentId = targetUser?.student?.id
        let userId = targetUser?.id

        if (!userId) {
          const createdUser = await tx.user.create({
            data: {
              supabaseUid: authUser.id,
              email:       emailToUse,
              phone:       data.phone,
              role:        'STUDENT',
              student: {
                create: {
                  firstName:   data.firstName,
                  lastName:    data.lastName,
                  dateOfBirth: new Date(data.dateOfBirth),
                }
              }
            },
            include: { student: true }
          })
          userId = createdUser.id
          studentId = createdUser.student.id
        }

        if (!studentId) {
          const student = await tx.student.create({
            data: {
              userId:      userId!,
              firstName:   data.firstName,
              lastName:    data.lastName,
              dateOfBirth: new Date(data.dateOfBirth),
            }
          })
          studentId = student.id
        }

        let guardianId: string | undefined
        if (isMinor && data.guardianFirstName) {
          const guardian = await tx.guardian.upsert({
            where: { email: data.guardianEmail || `${data.guardianPhone}@placeholder.com` },
            update: {},
            create: {
              firstName: data.guardianFirstName!,
              lastName:  data.guardianLastName || '',
              email:     data.guardianEmail || `${data.guardianPhone}@placeholder.com`,
              phone:     data.guardianPhone!,
            }
          })
          guardianId = guardian.id
        }

        if (guardianId && isMinor) {
          await tx.student.update({
            where: { id: studentId },
            data: { guardianId }
          })
        }

        await tx.enrollment.create({
          data: {
            studentId,
            instrumentId: data.instrumentId,
            plan:         parseInt(data.plan),
            mode:         data.mode as any,
            status:       'SUBMITTED',
            monthlyFee:   MONTHLY_FEES[data.plan],
          }
        })
      })

      redirect('/registration/success')
    }

    if (!data.password) {
      return { error: 'Password is required for new enrollment.' }
    }

    if (existingUser) {
      return {
        error: 'This email is already registered. Please use a different email or contact the school.'
      }
    }

    const { data: authData, error: signUpError } = await supabase.auth.signUp({
      email: data.email,
      password: data.password
    })

    if (signUpError) {
      if (signUpError.message.toLowerCase().includes('already registered')) {
        return { error: 'An account with this email already exists.' }
      }
      if (signUpError.message.toLowerCase().includes('password')) {
        return { error: 'Password must be at least 6 characters.' }
      }
      return { error: 'Unable to create account. Please try again.' }
    }

    if (!authData.user) {
      return { error: 'Failed to create account. Please try again.' }
    }

    // Create everything in a transaction
    await prisma.$transaction(async (tx) => {
      // 1. Create guardian if minor
      let guardianId: string | undefined

      if (isMinor && data.guardianFirstName) {
        const guardian = await tx.guardian.upsert({
          where: { email: data.guardianEmail || `${data.guardianPhone}@placeholder.com` },
          update: {},
          create: {
            firstName: data.guardianFirstName!,
            lastName:  data.guardianLastName || '',
            email:     data.guardianEmail || `${data.guardianPhone}@placeholder.com`,
            phone:     data.guardianPhone!,
          }
        })
        guardianId = guardian.id
      }

      // 2. Create user + student with Supabase UID
      const user = await tx.user.create({
        data: {
          supabaseUid: authData.user.id,
          email: data.email,
          phone: data.phone,
          role:  'STUDENT',
          student: {
            create: {
              firstName:   data.firstName,
              lastName:    data.lastName,
              dateOfBirth: new Date(data.dateOfBirth),
              guardianId,
            }
          }
        },
        include: { student: true }
      })

      // 3. Create enrollment
      await tx.enrollment.create({
        data: {
          studentId:    user.student!.id,
          instrumentId: data.instrumentId,
          plan:         parseInt(data.plan),
          mode:         data.mode as any,
          status:       'SUBMITTED',
          monthlyFee:   MONTHLY_FEES[data.plan],
        }
      })
    })

    // Notify admin (we'll add this in Phase 7)
    // await notifyAdmin(data)

  } catch (err) {
    console.error('Enrollment error:', err)
    
    // Map technical errors to user-friendly messages
    if (err instanceof Error) {
      const message = err.message.toLowerCase()
      
      if (message.includes('unique constraint') || message.includes('p2002')) {
        return { error: 'This email is already registered. Please use a different email.' }
      }
      if (message.includes('auth') || message.includes('supabase')) {
        return { error: 'There was an issue creating your account. Please try again.' }
      }
      if (message.includes('not found') || message.includes('p2025')) {
        return { error: 'Something is missing in our system. Please try again or contact us.' }
      }
      if (message.includes('timeout') || message.includes('transaction')) {
        return { error: 'The submission took too long. Please try again.' }
      }
      if (message.includes('database') || message.includes('connection')) {
        return { error: "We're having trouble connecting to our system. Please try again in a moment." }
      }
    }
    
    return { error: 'We encountered an issue processing your enrollment. Please try again or contact us for help.' }
  }

  redirect('/registration/success')
}

// Admin action: move enrollment to next status
export async function updateEnrollmentStatus(
  enrollmentId: string,
  status: 'INTRO_BOOKED' | 'ACTIVE' | 'PAUSED' | 'CANCELLED'
) {
  await prisma.enrollment.update({
    where: { id: enrollmentId },
    data: {
      status,
      ...(status === 'ACTIVE' && { startDate: new Date() })
    }
  })

  revalidatePath('/admin/enrollments')
}

// Record intro lesson payment
export async function recordIntroPayment(
  enrollmentId: string,
  method: 'MOBILE_MONEY' | 'CARD' | 'CASH',
  reference?: string
) {
  await prisma.payment.create({
    data: {
      enrollmentId,
      amount:   47,
      currency: 'GHS',
      method,
      status:   'PAID',
      paidAt:   new Date(),
      dueDate:  new Date(),
      reference,
    }
  })

  // Move enrollment to INTRO_BOOKED
  await prisma.enrollment.update({
    where:  { id: enrollmentId },
    data:   { status: 'INTRO_BOOKED' }
  })

  revalidatePath('/admin/enrollments')
}