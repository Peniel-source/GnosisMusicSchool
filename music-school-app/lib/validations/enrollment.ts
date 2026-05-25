import { z } from 'zod'

export const enrollmentSchema = z.object({
  // Personal info
  firstName:   z.string().min(1, 'First name is required'),
  lastName:    z.string().min(1, 'Last name is required'),
  email:       z.string().email('Valid email required'),
  phone:       z.string().min(10, 'Valid phone number required'),
  dateOfBirth: z.string().min(1, 'Date of birth is required'),

  // Guardian info (required if under 18)
  guardianFirstName: z.string().optional(),
  guardianLastName:  z.string().optional(),
  guardianEmail:     z.union([z.string().email(), z.literal('')]).optional(),
  guardianPhone:     z.string().optional(),

  // Lesson preferences
  instrumentId: z.string().min(1, 'Please select an instrument'),
  plan:         z.enum(['1', '2'], { message: 'Please select a lesson plan' }),
  mode:         z.enum(['STUDIO', 'HOME_TUITION', 'ONLINE'], { message: 'Please select a lesson mode' }),

  // How they found us
  referral: z.string().optional(),
})

export type EnrollmentFormData = z.infer<typeof enrollmentSchema>