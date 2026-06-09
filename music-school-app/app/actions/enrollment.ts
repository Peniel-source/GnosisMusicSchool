'use server'

import { prisma } from '@/lib/prisma'
import { enrollmentSchema } from '@/lib/validations/enrollment'
import { createClient } from '@/lib/supabase/server'
import { ensureUserProfile } from '@/lib/auth'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

const MONTHLY_FEES: Record<string, number> = {
  '1': 450,
  '2': 700,
}

function calcAge(dob: Date) {
  return Math.floor((Date.now() - dob.getTime()) / (1000 * 60 * 60 * 24 * 365.25))
}

// ── Common Enrollment Logic ───────────────────────────────────────────────────
async function createEnrollmentRecords(tx: any, data: any, studentId: string) {
  return tx.enrollment.create({
    data: {
      studentId,
      instrumentId: data.instrumentId,
      plan:         parseInt(data.plan),
      mode:         data.mode as any,
      status:       'SUBMITTED',
      monthlyFee:   MONTHLY_FEES[data.plan],
    }
  })
}

async function ensureGuardian(tx: any, data: any) {
  return tx.guardian.upsert({
    where: { email: data.guardianEmail?.toLowerCase().trim() || `${data.guardianPhone}@placeholder.com` },
    update: {},
    create: {
      firstName: data.guardianFirstName!,
      lastName:  data.guardianLastName || '',
      email:     data.guardianEmail?.toLowerCase().trim() || `${data.guardianPhone}@placeholder.com`,
      phone:     data.guardianPhone!,
    }
  })
}

// ── Authenticated users ────────────────────────────────────────────────────────
export async function submitEnrollment(formData: FormData) {
  const raw = Object.fromEntries(formData.entries())
  const parsed = enrollmentSchema.safeParse(raw)
  if (!parsed.success) {
    console.error('Enrollment validation failed:', parsed.error.flatten().fieldErrors)
    return { 
      error: 'Please check your form — some fields are missing or invalid.', 
      fields: parsed.error.flatten().fieldErrors 
    }
  }

  const data = parsed.data
  const dob = new Date(data.dateOfBirth)
  const isMinor = calcAge(dob) < 18

  if (isMinor && (!data.guardianFirstName || !data.guardianPhone)) {
    return { error: 'Guardian details are required for students under 18.' }
  }

  const supabase = await createClient()
  let authUser;
  try {
    const { data, error: authError } = await supabase.auth.getUser()
    if (authError) {
      console.error('Supabase auth error:', authError)
      // If it's a network error, tell the user
      if (authError.message.includes('fetch failed') || authError.message.includes('getaddrinfo')) {
        return { error: 'Network error: Unable to verify your session. Please check your internet connection.' }
      }
    }
    authUser = data.user
  } catch (err) {
    console.error('Unexpected auth check error:', err)
    return { error: 'Connection error: Unable to reach the authentication server. Please try again.' }
  }

  if (!authUser) {
    return { error: 'You must be logged in to complete enrollment. Please log in first.' }
  }

  const emailToUse = authUser.email!.toLowerCase().trim()
  
  // Verify that the email matches (or at least belongs to the same user)
  // Actually, we trust the authUser.

  const instrument = await prisma.instrument.findUnique({ where: { id: data.instrumentId } })
  if (!instrument) return { error: 'Selected instrument not found.' }

  // Note: experience, goals, and notes are currently collected but not stored in the DB 
  // as the schema does not have fields for them yet. They could be added to the Enrollment model.
  console.log('Enrollment details:', { experience: data.experience, goals: data.goals, notes: data.notes })

  try {
    await prisma.$transaction(async (tx) => {
      let guardianId: string | undefined
      if (isMinor && data.guardianFirstName) {
        const guardian = await ensureGuardian(tx, data)
        guardianId = guardian.id
      }

      const user = await ensureUserProfile(tx, {
        supabaseUid: authUser.id,
        email:       emailToUse,
        phone:       data.phone,
        role:        'STUDENT',
        firstName:   data.firstName,
        lastName:    data.lastName,
        dateOfBirth: dob,
        guardianId,
      })

      await createEnrollmentRecords(tx, data, user.student!.id)
    })
  } catch (err) {
    if (err instanceof Error && (err as any).digest?.includes('NEXT_REDIRECT')) throw err
    console.error('Enrollment error:', err)
    return { error: 'We encountered an issue processing your enrollment. Please try again or contact us.' }
  }

  revalidatePath('/portal')
  redirect('/portal')
}

// Admin
export async function updateEnrollmentStatus(id: string, status: any) {
  await prisma.enrollment.update({ where: { id }, data: { status, ...(status === 'ACTIVE' && { startDate: new Date() }) } })
  revalidatePath('/admin/enrollments')
}

export async function recordIntroPayment(enrollmentId: string, method: any, reference?: string) {
  await prisma.payment.create({ data: { enrollmentId, amount: 47, currency: 'GHS', method, status: 'PAID', paidAt: new Date(), dueDate: new Date(), reference } })
  await prisma.enrollment.update({ where: { id: enrollmentId }, data: { status: 'INTRO_BOOKED' } })
  revalidatePath('/admin/enrollments')
}
