import { z } from 'zod'

const passwordSchema = z
  .string()
  .min(12, 'Password must be at least 12 characters')
  .refine((value) => new TextEncoder().encode(value).length <= 72, 'Password must not exceed 72 UTF-8 bytes')
const loginPasswordSchema = z
  .string()
  .min(1)
  .refine((value) => new TextEncoder().encode(value).length <= 72, 'Password must not exceed 72 UTF-8 bytes')

export const registerSchoolSchema = z.object({
  schoolName: z.string().trim().min(2).max(160),
  schoolSlug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3)
    .max(48)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers, and single hyphens'),
  campusName: z.string().trim().min(2).max(160).optional(),
  ownerName: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  password: passwordSchema,
})

export const loginSchema = z.object({
  tenantSlug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3)
    .max(48)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  password: loginPasswordSchema,
})

export type RegisterSchoolInput = z.infer<typeof registerSchoolSchema>
export type LoginInput = z.infer<typeof loginSchema>
