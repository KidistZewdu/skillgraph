import { z } from 'zod'
import { appStateSchema } from './stateSchema.js'

export const registerSchema = z.object({
  email: z.string().email().max(320),
  password: z.string().min(8).max(128),
  displayName: z.string().min(1).max(120).optional(),
  anonymousClientId: z.string().regex(/^[a-zA-Z0-9_-]{8,64}$/).optional(),
  localState: appStateSchema.optional(),
})

export const loginSchema = z.object({
  email: z.string().email().max(320),
  password: z.string().min(1).max(128),
  anonymousClientId: z.string().regex(/^[a-zA-Z0-9_-]{8,64}$/).optional(),
  localState: appStateSchema.optional(),
})