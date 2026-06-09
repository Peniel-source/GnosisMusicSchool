'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'
import { signUpWithSupabaseAndProfile } from '@/lib/auth'

export async function signUp(formData: FormData) {
  const email     = formData.get('email') as string
  const password  = formData.get('password') as string
  const firstName = formData.get('firstName') as string
  const lastName  = formData.get('lastName') as string
  const roleValue = (formData.get('role') as string) || 'STUDENT'
  const role = ['STUDENT', 'INSTRUCTOR', 'ADMIN'].includes(roleValue)
    ? (roleValue as 'STUDENT' | 'INSTRUCTOR' | 'ADMIN')
    : 'STUDENT'

  const result = await signUpWithSupabaseAndProfile({
    email,
    password,
    firstName,
    lastName,
    phone: undefined,
    role,
  })

  if (result.error) {
    const message = result.error instanceof Error ? result.error.message.toLowerCase() : String(result.error)

    if (message.includes('already registered')) {
      return { error: 'An account with this email already exists. Please sign in instead.' }
    }
    if (message.includes('password')) {
      return { error: 'Password must be at least 6 characters.' }
    }
    if (message.includes('email')) {
      return { error: 'Please enter a valid email address.' }
    }

    console.error('Supabase signup error:', result.error)
    return { error: 'Unable to create account. Please try again.' }
  }

  revalidatePath('/', 'layout')
  
  // New users should go to registration to complete their profile/enrollment
  redirect('/registration')
}

export async function signIn(formData: FormData) {
  const supabase = await createClient()

  const email = formData.get('email') as string
  const password = formData.get('password') as string

  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) {
    if (error.message.toLowerCase().includes('invalid login credentials') || 
        error.message.toLowerCase().includes('email not confirmed')) {
      return { error: 'Invalid email or password. Please try again.' }
    }
    return { error: 'Unable to sign in. Please try again.' }
  }

  // Fetch user role and profile status
  const user = await prisma.user.findUnique({
    where: { email },
    include: { student: true, instructor: true }
  })

  if (!user) {
    // User exists in Supabase but not in Prisma (should not happen with refactor, but for safety)
    redirect('/registration')
  }

  revalidatePath('/')

  if (user.role === 'ADMIN') redirect('/admin')
  else if (user.role === 'INSTRUCTOR') redirect('/instructor')
  else if (user.role === 'STUDENT') {
    // If student has no profile or enrollment, they might need registration
    // For now, portal handles "no enrollment" state
    redirect('/portal')
  }
  else redirect('/portal')
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  revalidatePath('/', 'layout')
  redirect('/login')
}

export async function requestPasswordReset(formData: FormData) {
  const email = (formData.get('email') as string)?.toLowerCase().trim()
  if (!email) return { error: 'Please enter your email address.' }

  const supabase = await createClient()
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: process.env.NEXT_PUBLIC_SITE_URL
      ? `${process.env.NEXT_PUBLIC_SITE_URL}/reset-password`
      : undefined,
  })

  if (error) {
    console.error('Password reset error:', error)
    return { error: 'Unable to send reset email. Please try again.' }
  }

  // Always return success — don't reveal whether the email exists
  return { success: true }
}

export async function updatePassword(formData: FormData) {
  const password = formData.get('password') as string
  const confirm  = formData.get('confirm') as string

  if (!password || password.length < 6) return { error: 'Password must be at least 6 characters.' }
  if (password !== confirm)             return { error: "Passwords don't match." }

  const supabase = await createClient()
  const { error } = await supabase.auth.updateUser({ password })

  if (error) {
    console.error('updatePassword error:', error)
    return { error: 'Unable to update your password. The reset link may have expired.' }
  }

  return { success: true }
}