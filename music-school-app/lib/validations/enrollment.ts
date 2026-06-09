import { z } from 'zod'

export const enrollmentSchema = z.object({
  // Personal info
  firstName:   z.string().min(1, 'First name is required'),
  lastName:    z.string().min(1, 'Last name is required'),
  email:       z.string().email('Valid email required'),
  phone:       z.string().min(10, 'Valid phone number required'),
  dateOfBirth: z.string().min(1, 'Date of birth is required'),

  // Authentication (optional for already-authenticated users)
  password:            z.preprocess((val) => val === '' ? undefined : val, z.string().min(6, 'Password must be at least 6 characters').optional()),
  passwordConfirm:     z.preprocess((val) => val === '' ? undefined : val, z.string().min(6, 'Please confirm your password').optional()),

  // Guardian info (required if under 18)
  guardianFirstName: z.string().optional(),
  guardianLastName:  z.string().optional(),
  guardianEmail:     z.preprocess((val) => val === '' ? undefined : val, z.string().email().optional()),
  guardianPhone:     z.string().optional(),

  // Lesson preferences
  instrumentId: z.string().min(1, 'Please select an instrument'),
  plan:         z.enum(['1', '2'], { message: 'Please select a lesson plan' }),
  mode:         z.enum(['STUDIO', 'HOME_TUITION', 'ONLINE'], { message: 'Please select a lesson mode' }),

  // Additional info
  experience: z.string().optional(),
  goals:      z.string().optional(), // JSON string
  notes:       z.string().optional(),

  // How they found us
  referral: z.string().optional(),
}).refine((data) => {
  // Only validate password match if password is provided
  if (data.password && data.password !== data.passwordConfirm) {
    return false
  }
  return true
}, {
  message: "Passwords don't match",
  path: ["passwordConfirm"],
})

export type EnrollmentFormData = z.infer<typeof enrollmentSchema>