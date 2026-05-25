'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'

export async function signUp(formData: FormData) {
  const supabase = await createClient()

  const email     = formData.get('email') as string
  const password  = formData.get('password') as string
  const firstName = formData.get('firstName') as string
  const lastName  = formData.get('lastName') as string
  const role      = (formData.get('role') as string) || 'STUDENT'

  const { data, error } = await supabase.auth.signUp({ email, password })

  if (error) {
    // Map Supabase errors to user-friendly messages
    if (error.message.toLowerCase().includes('already registered')) {
      return { error: 'An account with this email already exists. Please sign in instead.' }
    }
    if (error.message.toLowerCase().includes('password')) {
      return { error: 'Password must be at least 6 characters.' }
    }
    if (error.message.toLowerCase().includes('email')) {
      return { error: 'Please enter a valid email address.' }
    }
    return { error: 'Unable to create account. Please try again.' }
  }

  if (!data.user) return { error: 'Signup failed. Please try again.' }

  try {
    const existingUser = await prisma.user.findUnique({ where: { email } })

    if (existingUser) {
      // Link supabase auth to existing DB record (enrolled via registration form)
      await prisma.user.update({
        where: { email },
        data:  { supabaseUid: data.user.id }
      })
    } else {
      // Fresh signup
      await prisma.user.create({
        data: {
          supabaseUid: data.user.id,
          email,
          role: role as any,
          student: {
            create: { firstName, lastName }
          }
        }
      })
    }
  } catch (err) {
    console.error('DB error during signup:', err)
    return { error: 'We had trouble setting up your profile. Please try again or contact support.' }
  }

  revalidatePath('/', 'layout')
  redirect('/portal')
}

export async function signIn(formData: FormData) {
  const supabase = await createClient()

  const email = formData.get('email') as string
  const password = formData.get('password') as string

  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) {
    // Map Supabase errors to user-friendly messages
    if (error.message.toLowerCase().includes('invalid login credentials') || 
        error.message.toLowerCase().includes('email not confirmed')) {
      return { error: 'Invalid email or password. Please try again.' }
    }
    if (error.message.toLowerCase().includes('user not found')) {
      return { error: 'No account found with this email. Please sign up.' }
    }
    return { error: 'Unable to sign in. Please try again.' }
  }

  // Fetch user role and redirect accordingly
  const user = await prisma.user.findUnique({
    where: { email },
    select: { role: true }
  })

  revalidatePath('/', 'layout')

  if (user?.role === 'ADMIN') redirect('/admin')
  else if (user?.role === 'INSTRUCTOR') redirect('/instructor')
  else redirect('/portal')
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  revalidatePath('/', 'layout')
  redirect('/login')
}