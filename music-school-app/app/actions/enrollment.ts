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
    return { error: 'Please check your form — some fields are missing or invalid.', fields: parsed.error.flatten().fieldErrors }
  }

  const data = parsed.data
  const dob = new Date(data.dateOfBirth)
  const isMinor = calcAge(dob) < 18

  if (isMinor && (!data.guardianFirstName || !data.guardianPhone)) {
    return { error: 'Guardian details are required for students under 18.' }
  }

  const supabase = await createClient()
  const { data: { user: authUser } } = await supabase.auth.getUser()

  if (!authUser) {
    return { error: 'You must be logged in to complete enrollment. Please log in first.' }
  }

  const emailToUse = authUser.email!.toLowerCase().trim()
  if (data.email && data.email.toLowerCase().trim() !== emailToUse) {
    return { error: 'You are logged in with a different email. Please use your logged-in email or log out.' }
  }

  const instrument = await prisma.instrument.findUnique({ where: { id: data.instrumentId } })
  if (!instrument) return { error: 'Selected instrument not found.' }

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

  redirect('/portal')
}

// ── Phase 1: create Supabase account ──────────────────
export async function initiateEnrollment(formData: FormData) {
  const raw = Object.fromEntries(formData.entries())
  const parsed = enrollmentSchema.safeParse(raw)
  if (!parsed.success) {
    return { error: 'Please check your form.', fields: parsed.error.flatten().fieldErrors }
  }

  const data = parsed.data
  const emailToUse = data.email.toLowerCase().trim()

  const existingUser = await prisma.user.findUnique({ where: { email: emailToUse } })
  if (existingUser) return { error: 'This email is already registered. Please log in.' }

  // Cleanup stale unconfirmed
  try {
    const authRows = await prisma.$queryRaw<Array<{ id: string; email_confirmed_at: Date | null }>>`
      SELECT id, email_confirmed_at FROM auth.users WHERE email = ${emailToUse} LIMIT 1
    `
    if (authRows.length > 0) {
      if (authRows[0].email_confirmed_at !== null) return { error: 'This email is already registered.' }
      await prisma.$executeRaw`DELETE FROM auth.users WHERE email = ${emailToUse} AND email_confirmed_at IS NULL`
    }
  } catch {}

  const supabase = await createClient()
  const { data: authData, error: signUpError } = await supabase.auth.signUp({
    email: emailToUse,
    password: data.password!,
    options: {
      emailRedirectTo: process.env.NEXT_PUBLIC_SITE_URL ? `${process.env.NEXT_PUBLIC_SITE_URL}/portal` : undefined,
    },
  })

  if (signUpError) return { error: signUpError.message }

  const signUpUser = authData.user ?? authData.session?.user
  if (!signUpUser) return { error: 'Unable to create account.' }

  return { pendingConfirmation: true, supabaseUid: signUpUser.id }
}

// ── Phase 2: poll ─────────────────────────
export async function checkEmailConfirmed(supabaseUid: string) {
  try {
    const rows = await prisma.$queryRaw<Array<{ email_confirmed_at: Date | null }>>`
      SELECT email_confirmed_at FROM auth.users WHERE id = ${supabaseUid}::uuid LIMIT 1
    `
    return { confirmed: rows.length > 0 && rows[0].email_confirmed_at !== null }
  } catch {
    return { confirmed: false }
  }
}

// ── Phase 3: create DB records after confirmation ──────────────────────────────
export async function completeEnrollment(formData: FormData, supabaseUid: string) {
  const raw = Object.fromEntries(formData.entries())
  const parsed = enrollmentSchema.safeParse(raw)
  if (!parsed.success) return { error: 'Invalid form.' }
  const data = parsed.data

  const check = await checkEmailConfirmed(supabaseUid)
  if (!check.confirmed) return { error: 'Email not yet confirmed.' }

  try {
    await prisma.$transaction(async (tx) => {
      let guardianId: string | undefined
      if (calcAge(new Date(data.dateOfBirth)) < 18 && data.guardianFirstName) {
        const guardian = await ensureGuardian(tx, data)
        guardianId = guardian.id
      }

      const user = await ensureUserProfile(tx, {
        supabaseUid,
        email:       data.email,
        phone:       data.phone,
        role:        'STUDENT',
        firstName:   data.firstName,
        lastName:    data.lastName,
        dateOfBirth: new Date(data.dateOfBirth),
        guardianId,
      })

      await createEnrollmentRecords(tx, data, user.student!.id)
    })
  } catch (err) {
    console.error(err)
    return { error: 'Failed to complete enrollment.' }
  }

  return { success: true }
}

export async function cancelUnconfirmedSignup(supabaseUid: string) {
  try {
    await prisma.$executeRaw`DELETE FROM auth.users WHERE id = ${supabaseUid}::uuid AND email_confirmed_at IS NULL`
  } catch {}
  return { success: true }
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
