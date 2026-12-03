import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type {
  AppPersistedState,
  CareerId,
  PersonalCertificate,
  ProjectStatus,
  ThemeMode,
  UserProfile,
} from '../types'
import {
  DEFAULT_STATE,
  getCareerChecklist,
  hasBrowserProgress,
  loadPersisted,
  saveState,
} from '../lib/storage'
import {
  isAccountSwitch,
  setLastSyncedUserId,
  shouldMergeLocalOnAuth,
} from '../lib/accountSession'
import { analyzeGaps } from '../lib/gapAnalysis'
import { generateRoadmap, roadmapProgress } from '../lib/roadmap'
import { getOrCreateClientId } from '../lib/clientId'
import {
  fetchAuthMe,
  fetchMyState,
  fetchWorkspaceState,
  loginAccount,
  logoutAccount,
  migrateMyState,
  migrateWorkspaceState,
  putMyState,
  putWorkspaceState,
  registerAccount,
  type AuthUser,
} from '../lib/api'

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'offline'

interface AppContextValue {
  state: AppPersistedState
  user: AuthUser | null
  hydrated: boolean
  syncStatus: SyncStatus
  clientId: string
  authError: string | null
  clearAuthError: () => void
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string, displayName?: string) => Promise<void>
  logout: () => Promise<void>
  setProfile: (profile: UserProfile) => void
  setUserSkills: (ids: string[]) => void
  toggleUserSkill: (id: string) => void
  setTargetCareer: (id: CareerId | null) => void
  setCareerChecklist: (careerId: CareerId, skillIds: string[]) => void
  toggleChecklistSkill: (careerId: CareerId, skillId: string) => void
  toggleTaskComplete: (taskId: string) => void
  toggleCertificateEarned: (certId: string) => void
  setTheme: (theme: ThemeMode) => void
  setSidebarCollapsed: (collapsed: boolean) => void
  resetToSampleData: () => void
  applyResumeSkills: (skillIds: string[]) => void
  updateProjectTrack: (
    projectId: string,
    patch: Partial<{
      status: ProjectStatus
      notes: string
      githubUrl: string
      demoUrl: string
    }>,
  ) => void
  addPersonalCertificate: (
    input: Pick<PersonalCertificate, 'name' | 'issuer' | 'issuedAt' | 'credentialUrl'>,
  ) => void
  updatePersonalCertificate: (
    id: string,
    patch: Partial<Pick<PersonalCertificate, 'name' | 'issuer' | 'issuedAt' | 'credentialUrl'>>,
  ) => void
  deletePersonalCertificate: (id: string) => void
  /** Replaces workspace after API sync succeeds; throws on failure (local state unchanged). */
  importBackupState: (state: AppPersistedState) => Promise<void>
  gap: ReturnType<typeof analyzeGaps> | null
  checklist: string[]
  roadmap: ReturnType<typeof generateRoadmap>
  taskProgress: ReturnType<typeof roadmapProgress>
}

const AppContext = createContext<AppContextValue | null>(null)

function applyThemeClass(theme: ThemeMode) {
  const root = document.documentElement
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
  const isDark = theme === 'dark' || (theme === 'system' && prefersDark)
  root.classList.toggle('dark', isDark)
}

export function AppProvider({ children }: { children: ReactNode }) {
  const clientId = useMemo(() => getOrCreateClientId(), [])
  const [state, setState] = useState<AppPersistedState>(() => loadPersisted().state)
  const [user, setUser] = useState<AuthUser | null>(null)
  const [hydrated, setHydrated] = useState(false)
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle')
  const [authError, setAuthError] = useState<string | null>(null)
  const skipNextSync = useRef(true)
  const userRef = useRef<AuthUser | null>(null)

  useEffect(() => {
    userRef.current = user
  }, [user])

  useEffect(() => {
    let cancelled = false

    async function bootstrap() {
      try {
        setSyncStatus('syncing')
        const { user: sessionUser } = await fetchAuthMe()

        if (sessionUser) {
          if (!cancelled) setUser(sessionUser)

          if (isAccountSwitch(sessionUser.id)) {
            const remote = await fetchMyState()
            if (!cancelled && remote) {
              setState(remote.state)
              saveState(remote.state, remote.updatedAt, sessionUser.id)
              setLastSyncedUserId(sessionUser.id)
            }
          } else {
            const local = loadPersisted(sessionUser.id)
            let remote = await fetchMyState()
            const mergeAllowed = shouldMergeLocalOnAuth(sessionUser.id)
            if (
              mergeAllowed &&
              (local.fromLocalStorage || hasBrowserProgress(local.state) || !remote)
            ) {
              remote = await migrateMyState(local.state)
            }
            if (!cancelled && remote) {
              setState(remote.state)
              saveState(remote.state, remote.updatedAt, sessionUser.id)
              setLastSyncedUserId(sessionUser.id)
            }
          }
        } else {
          const local = loadPersisted(null)
          const remote = await fetchWorkspaceState(clientId)
          if (local.fromLocalStorage || hasBrowserProgress(local.state) || !remote) {
            const merged = await migrateWorkspaceState(clientId, local.state)
            if (!cancelled) {
              setState(merged.state)
              saveState(merged.state, merged.updatedAt, null)
            }
          } else if (remote && !cancelled) {
            setState(remote.state)
            saveState(remote.state, remote.updatedAt, null)
          }
        }

        if (!cancelled) setSyncStatus('synced')
      } catch {
        if (!cancelled) {
          const local = loadPersisted(userRef.current?.id)
          setState(local.state)
          saveState(local.state, undefined, userRef.current?.id ?? null)
          setSyncStatus('offline')
        }
      } finally {
        if (!cancelled) {
          setHydrated(true)
          skipNextSync.current = true
        }
      }
    }

    bootstrap()
    return () => {
      cancelled = true
    }
  }, [clientId])

  useEffect(() => {
    if (!hydrated) return
    saveState(state, undefined, userRef.current?.id ?? null)
    if (skipNextSync.current) {
      skipNextSync.current = false
      return
    }
    const timer = window.setTimeout(async () => {
      try {
        setSyncStatus('syncing')
        const saved = userRef.current
          ? await putMyState(state)
          : await putWorkspaceState(clientId, state)
        saveState(saved.state, saved.updatedAt, userRef.current?.id ?? null)
        setSyncStatus('synced')
      } catch {
        setSyncStatus('offline')
      }
    }, 500)
    return () => window.clearTimeout(timer)
  }, [state, hydrated, clientId])

  useEffect(() => {
    applyThemeClass(state.theme)
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const handler = () => {
      if (state.theme === 'system') applyThemeClass('system')
    }
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [state.theme])

  const clearAuthError = useCallback(() => setAuthError(null), [])

  const applyAuthResponse = useCallback(
    (authUser: AuthUser, workspace: { state: AppPersistedState; updatedAt: string } | null) => {
      setUser(authUser)
      skipNextSync.current = true
      setLastSyncedUserId(authUser.id)
      if (workspace) {
        setState(workspace.state)
        saveState(workspace.state, workspace.updatedAt, authUser.id)
      }
    },
    [],
  )

  const login = useCallback(
    async (email: string, password: string) => {
      setAuthError(null)
      try {
        const res = await loginAccount({ email, password })
        const workspace = res.state

        if (isAccountSwitch(res.user.id)) {
          applyAuthResponse(res.user, workspace)
          return
        }

        if (shouldMergeLocalOnAuth(res.user.id)) {
          const local = loadPersisted(res.user.id)
          if (local.fromLocalStorage || hasBrowserProgress(local.state)) {
            const migrated = await migrateMyState(local.state)
            applyAuthResponse(res.user, migrated)
            return
          }
        }

        applyAuthResponse(res.user, workspace)
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Login failed'
        setAuthError(message)
        throw err
      }
    },
    [applyAuthResponse],
  )

  const register = useCallback(
    async (email: string, password: string, displayName?: string) => {
      setAuthError(null)
      const local = loadPersisted(null)
      try {
        const res = await registerAccount({
          email,
          password,
          displayName,
          anonymousClientId: clientId,
          localState: local.state,
        })
        applyAuthResponse(res.user, res.state)
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Registration failed'
        setAuthError(message)
        throw err
      }
    },
    [applyAuthResponse, clientId],
  )

  const logout = useCallback(async () => {
    try {
      await logoutAccount()
    } catch {
      // continue clearing local session
    }
    setUser(null)
    setLastSyncedUserId(null)
    skipNextSync.current = true
    try {
      const remote = await fetchWorkspaceState(clientId)
      if (remote) {
        setState(remote.state)
        saveState(remote.state, remote.updatedAt, null)
      } else {
        const guest = { ...DEFAULT_STATE }
        setState(guest)
        saveState(guest, undefined, null)
      }
    } catch {
      const guest = { ...DEFAULT_STATE }
      setState(guest)
      saveState(guest, undefined, null)
    }
  }, [clientId])

  const setProfile = useCallback((profile: UserProfile) => {
    setState((s) => ({ ...s, profile }))
  }, [])

  const setUserSkills = useCallback((ids: string[]) => {
    setState((s) => ({ ...s, userSkills: ids }))
  }, [])

  const toggleUserSkill = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      userSkills: s.userSkills.includes(id)
        ? s.userSkills.filter((x) => x !== id)
        : [...s.userSkills, id],
    }))
  }, [])

  const setTargetCareer = useCallback((id: CareerId | null) => {
    setState((s) => ({ ...s, targetCareer: id }))
  }, [])

  const setCareerChecklist = useCallback((careerId: CareerId, skillIds: string[]) => {
    setState((s) => ({
      ...s,
      careerChecklistOverrides: {
        ...s.careerChecklistOverrides,
        [careerId]: skillIds,
      },
    }))
  }, [])

  const toggleChecklistSkill = useCallback((careerId: CareerId, skillId: string) => {
    setState((s) => {
      const current = getCareerChecklist(careerId, s.careerChecklistOverrides)
      const next = current.includes(skillId)
        ? current.filter((x) => x !== skillId)
        : [...current, skillId]
      return {
        ...s,
        careerChecklistOverrides: {
          ...s.careerChecklistOverrides,
          [careerId]: next,
        },
      }
    })
  }, [])

  const toggleTaskComplete = useCallback((taskId: string) => {
    setState((s) => ({
      ...s,
      completedTaskIds: s.completedTaskIds.includes(taskId)
        ? s.completedTaskIds.filter((id) => id !== taskId)
        : [...s.completedTaskIds, taskId],
    }))
  }, [])

  const toggleCertificateEarned = useCallback((certId: string) => {
    setState((s) => ({
      ...s,
      earnedCertificateIds: s.earnedCertificateIds.includes(certId)
        ? s.earnedCertificateIds.filter((id) => id !== certId)
        : [...s.earnedCertificateIds, certId],
    }))
  }, [])

  const setTheme = useCallback((theme: ThemeMode) => {
    setState((s) => ({ ...s, theme }))
  }, [])

  const setSidebarCollapsed = useCallback((collapsed: boolean) => {
    setState((s) => ({ ...s, sidebarCollapsed: collapsed }))
  }, [])

  const resetToSampleData = useCallback(() => {
    setState({ ...DEFAULT_STATE })
    const save = user
      ? putMyState(DEFAULT_STATE)
      : putWorkspaceState(clientId, DEFAULT_STATE)
    void save.catch(() => setSyncStatus('offline'))
  }, [clientId, user])

  const applyResumeSkills = useCallback((skillIds: string[]) => {
    setState((s) => ({
      ...s,
      userSkills: [...new Set([...s.userSkills, ...skillIds])],
    }))
  }, [])

  const addPersonalCertificate = useCallback(
    (input: Pick<PersonalCertificate, 'name' | 'issuer' | 'issuedAt' | 'credentialUrl'>) => {
      const now = new Date().toISOString()
      const cert: PersonalCertificate = {
        id: crypto.randomUUID(),
        name: input.name,
        issuer: input.issuer,
        issuedAt: input.issuedAt,
        credentialUrl: input.credentialUrl ?? '',
        updatedAt: now,
      }
      setState((s) => ({
        ...s,
        personalCertificates: [...(s.personalCertificates ?? []), cert],
      }))
    },
    [],
  )

  const updatePersonalCertificate = useCallback(
    (
      id: string,
      patch: Partial<Pick<PersonalCertificate, 'name' | 'issuer' | 'issuedAt' | 'credentialUrl'>>,
    ) => {
      setState((s) => ({
        ...s,
        personalCertificates: (s.personalCertificates ?? []).map((cert) =>
          cert.id === id
            ? {
                ...cert,
                ...patch,
                updatedAt: new Date().toISOString(),
              }
            : cert,
        ),
      }))
    },
    [],
  )

  const deletePersonalCertificate = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      personalCertificates: (s.personalCertificates ?? []).filter((c) => c.id !== id),
    }))
  }, [])

  const importBackupState = useCallback(
    async (next: AppPersistedState) => {
      try {
        setSyncStatus('syncing')
        const saved = userRef.current
          ? await putMyState(next)
          : await putWorkspaceState(clientId, next)
        skipNextSync.current = true
        setState(saved.state)
        saveState(saved.state, saved.updatedAt, userRef.current?.id ?? null)
        setSyncStatus('synced')
      } catch (err) {
        setSyncStatus('offline')
        const message = err instanceof Error ? err.message : 'Sync failed'
        throw new Error(message)
      }
    },
    [clientId],
  )

  const updateProjectTrack = useCallback(
    (
      projectId: string,
      patch: Partial<{
        status: ProjectStatus
        notes: string
        githubUrl: string
        demoUrl: string
      }>,
    ) => {
      setState((s) => {
        const current = s.projectTracking[projectId]
        const next = {
          projectId,
          status: patch.status ?? current?.status ?? 'not_started',
          notes: patch.notes ?? current?.notes ?? '',
          githubUrl: patch.githubUrl ?? current?.githubUrl ?? '',
          demoUrl: patch.demoUrl ?? current?.demoUrl ?? '',
          updatedAt: new Date().toISOString(),
        }
        return {
          ...s,
          projectTracking: { ...s.projectTracking, [projectId]: next },
        }
      })
    },
    [],
  )

  const checklist = useMemo(() => {
    if (!state.targetCareer) return []
    return getCareerChecklist(state.targetCareer, state.careerChecklistOverrides)
  }, [state.targetCareer, state.careerChecklistOverrides])

  const gap = useMemo(() => {
    if (!state.targetCareer) return null
    return analyzeGaps(checklist, state.userSkills)
  }, [checklist, state.userSkills, state.targetCareer])

  const roadmap = useMemo(() => {
    if (!state.targetCareer) return []
    return generateRoadmap(
      state.targetCareer,
      state.userSkills,
      state.completedTaskIds,
    )
  }, [state.targetCareer, state.userSkills, state.completedTaskIds])

  const taskProgress = useMemo(() => {
    if (!state.targetCareer) return { completed: 0, total: 0, percent: 0 }
    return roadmapProgress(state.targetCareer, state.completedTaskIds)
  }, [state.targetCareer, state.completedTaskIds])

  const value: AppContextValue = {
    state,
    user,
    hydrated,
    syncStatus,
    clientId,
    authError,
    clearAuthError,
    login,
    register,
    logout,
    setProfile,
    setUserSkills,
    toggleUserSkill,
    setTargetCareer,
    setCareerChecklist,
    toggleChecklistSkill,
    toggleTaskComplete,
    toggleCertificateEarned,
    setTheme,
    setSidebarCollapsed,
    resetToSampleData,
    applyResumeSkills,
    updateProjectTrack,
    addPersonalCertificate,
    updatePersonalCertificate,
    deletePersonalCertificate,
    importBackupState,
    gap,
    checklist,
    roadmap,
    taskProgress,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}