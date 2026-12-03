import type { AppPersistedState } from './types/state.js'

export const SAMPLE_PROFILE: AppPersistedState['profile'] = {
  name: 'Alex Rivera',
  email: 'alex.rivera@example.com',
  title: 'Aspiring Full-Stack Developer',
  bio: 'Computer science graduate transitioning into software engineering. Focused on React, Node.js, and cloud fundamentals. Building portfolio projects while closing skill gaps.',
  location: 'Austin, TX',
  yearsExperience: 2,
  linkedin: 'https://linkedin.com/in/example',
  github: 'https://github.com/example',
}

export const DEFAULT_STATE: AppPersistedState = {
  profile: { ...SAMPLE_PROFILE },
  userSkills: ['javascript', 'html-css', 'git', 'react'],
  targetCareer: 'full-stack-developer',
  careerChecklistOverrides: {},
  completedTaskIds: [],
  earnedCertificateIds: ['cert-2'],
  theme: 'system',
  sidebarCollapsed: false,
  projectTracking: {},
  personalCertificates: [],
}