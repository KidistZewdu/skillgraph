/**
 * Keep in sync with server/src/validation/stateSchema.ts (import / backup validation).
 */
import { z } from 'zod'
import { CAREER_IDS } from '../types/index.ts'

const careerIdSchema = z.enum(CAREER_IDS)

const profileSchema = z.object({
  name: z.string().min(1).max(200),
  email: z.string().email().max(320),
  title: z.string().max(300),
  bio: z.string().max(5000),
  location: z.string().max(200),
  yearsExperience: z.number().int().min(0).max(80),
  linkedin: z.string().max(500),
  github: z.string().max(500),
})

const projectTrackEntrySchema = z.object({
  projectId: z.string().min(1).max(120),
  status: z.enum(['not_started', 'in_progress', 'completed']),
  notes: z.string().max(5000),
  githubUrl: z.string().max(500),
  demoUrl: z.string().max(500),
  updatedAt: z.string().min(1).max(64),
})

const personalCertificateSchema = z.object({
  id: z.string().min(1).max(120),
  name: z.string().min(1).max(300),
  issuer: z.string().min(1).max(300),
  issuedAt: z.string().min(1).max(32),
  credentialUrl: z.string().max(500),
  updatedAt: z.string().min(1).max(64),
})

export const appStateSchema = z.object({
  profile: profileSchema,
  userSkills: z.array(z.string().min(1).max(80)).max(500),
  targetCareer: careerIdSchema.nullable(),
  careerChecklistOverrides: z.record(careerIdSchema, z.array(z.string().min(1).max(80))),
  completedTaskIds: z.array(z.string().min(1).max(120)).max(1000),
  earnedCertificateIds: z.array(z.string().min(1).max(120)).max(500),
  theme: z.enum(['light', 'dark', 'system']),
  sidebarCollapsed: z.boolean(),
  projectTracking: z.record(z.string(), projectTrackEntrySchema).optional().default({}),
  personalCertificates: z
    .array(personalCertificateSchema)
    .max(200)
    .optional()
    .default([]),
})

export type AppStateInput = z.infer<typeof appStateSchema>