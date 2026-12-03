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
  LAST_USER_KEY,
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
  migrateWorkspaceState,
  putMyState,
  putWorkspaceState,
  registerAccount,
  AccountSessionError,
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
  resetToSampleData: () => Promise<void>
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
  const sessionVersion = useRef(0)
  const syncSequence = useRef(0)
  const reloading = useRef(false)

  const reloadForAccountChange = useCallback(() => {
    if (reloading.current) return
    reloading.current = true
    sessionVersion.current += 1
    skipNextSync.current = true
    setHydrated(false)
    window.location.reload()
  }, [])

  useEffect(() => {
    const changedInAnotherTab = (event: StorageEvent) => {
      if (event.key === LAST_USER_KEY && event.newValue !== (userRef.current?.id ?? null)) {
        reloadForAccountChange()
      }
    }
    const verifySession = async () => {
      if (!hydrated || reloading.current) return
      const version = sessionVersion.current
      try {
        const current = await fetchAuthMe()
        if (version === sessionVersion.current && (current.user?.id ?? null) !== (userRef.current?.id ?? null)) {
          reloadForAccountChange()
        }
      } catch {
        // The normal sync flow handles a temporarily unavailable API.
      }
    }
    window.addEventListener('storage', changedInAnotherTab)
    window.addEventListener('focus', verifySession)
    return () => {
      window.removeEventListener('storage', changedInAnotherTab)
      window.removeEventListener('focus', verifySession)
    }
  }, [hydrated, reloadForAccountChange])

  useEffect(() => {
    let cancelled = false
    const version = sessionVersion.current
    const isCurrent = () => !cancelled && version === sessionVersion.current

    async function bootstrap() {
      try {
        setSyncStatus('syncing')
        const { user: sessionUser } = await fetchAuthMe()
        if (!isCurrent()) return
        userRef.current = sessionUser
        setUser(sessionUser)

        if (sessionUser) {
          const local = loadPersisted(sessionUser.id)
          let remote = await fetchMyState(sessionUser.id)
          if (!isCurrent()) return
          const ownedCache = shouldMergeLocalOnAuth(sessionUser.id, local.ownerUserId)
          if (ownedCache && local.fromLocalStorage && (!remote || Date.parse(local.updatedAt) > Date.parse(remote.updatedAt))) {
            remote = await putMyState(local.state, sessionUser.id)
          }
          if (isCurrent() && remote) {
            setState(remote.state)
            saveState(remote.state, remote.updatedAt, sessionUser.id)
            setLastSyncedUserId(sessionUser.id)
          }
        } else {
          const local = loadPersisted(null)
          const remote = await fetchWorkspaceState(clientId)
          if (!isCurrent()) return
          if (local.fromLocalStorage || hasBrowserProgress(local.state) || !remote) {
            const merged = await migrateWorkspaceState(clientId, local.state)
            if (isCurrent()) {
              setState(merged.state)
              saveState(merged.state, merged.updatedAt, null)
            }
          } else if (remote && isCurrent()) {
            setState(remote.state)
            saveState(remote.state, remote.updatedAt, null)
          }
        }

        if (isCurrent()) setSyncStatus('synced')
      } catch (err) {
        if (isCurrent() && err instanceof AccountSessionError) {
          reloadForAccountChange()
        } else if (isCurrent()) {
          const local = loadPersisted(userRef.current?.id ?? null)
          setState(local.state)
          saveState(local.state, undefined, userRef.current?.id ?? null)
          setSyncStatus('offline')
        }
      } finally {
        if (isCurrent()) {
          setHydrated(true)
          skipNextSync.current = true
        }
      }
    }

    bootstrap()
    return () => {
      cancelled = true
    }
  }, [clientId, reloadForAccountChange])

  useEffect(() => {
    if (!hydrated) return
    if (skipNextSync.current) {
      skipNextSync.current = false
      return
    }
    const owner = userRef.current
    const version = sessionVersion.current
    const sequence = ++syncSequence.current
    const isCurrent = () => version === sessionVersion.current && sequence === syncSequence.current
    saveState(state, undefined, owner?.id ?? null)
    const timer = window.setTimeout(async () => {
      if (!isCurrent()) return
      try {
        setSyncStatus('syncing')
        const saved = owner
          ? await putMyState(state, owner.id)
          : await putWorkspaceState(clientId, state)
        if (!isCurrent()) return
        saveState(saved.state, saved.updatedAt, owner?.id ?? null)
        setSyncStatus('synced')
      } catch (err) {
        if (!isCurrent()) return
        if (err instanceof AccountSessionError) reloadForAccountChange()
        else setSyncStatus('offline')
      }
    }, 500)
    return () => window.clearTimeout(timer)
  }, [state, hydrated, clientId, reloadForAccountChange])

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
      sessionVersion.current += 1
      syncSequence.current += 1
      skipNextSync.current = true
      userRef.current = authUser
      setUser(authUser)
      setLastSyncedUserId(authUser.id)
      const next = workspace?.state ?? {
        ...structuredClone(DEFAULT_STATE),
        profile: { ...DEFAULT_STATE.profile, name: authUser.displayName, email: authUser.email },
      }
      setState(next)
      saveState(next, workspace?.updatedAt, authUser.id)
      setHydrated(true)
      setSyncStatus('synced')
    },
    [],
  )

  const login = useCallback(
    async (email: string, password: string) => {
      setAuthError(null)
      const version = ++sessionVersion.current
      skipNextSync.current = true
      try {
        const res = await loginAccount({ email, password })
        if (version !== sessionVersion.current) return
        // Existing accounts always load their saved workspace, never the guest profile.
        applyAuthResponse(res.user, res.state)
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
      const version = ++sessionVersion.current
      skipNextSync.current = true
      try {
        const res = await registerAccount({
          email,
          password,
          displayName,
          anonymousClientId: clientId,
          localState: local.state,
        })
        if (version === sessionVersion.current) applyAuthResponse(res.user, res.state)
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Registration failed'
        setAuthError(message)
        throw err
      }
    },
    [applyAuthResponse, clientId],
  )

  const logout = useCallback(async () => {
    const version = ++sessionVersion.current
    skipNextSync.current = true
    try {
      await logoutAccount()
    } catch {
      setAuthError('Could not sign out. Please try again when the API is available.')
      setSyncStatus('offline')
      return
    }
    if (version !== sessionVersion.current) return
    setHydrated(false)
    userRef.current = null
    setUser(null)
    setLastSyncedUserId(null)
    skipNextSync.current = true
    try {
      const remote = await fetchWorkspaceState(clientId)
      if (version !== sessionVersion.current) return
      if (remote) {
        setState(remote.state)
        saveState(remote.state, remote.updatedAt, null)
      } else {
        const guest = { ...DEFAULT_STATE }
        setState(guest)
        saveState(guest, undefined, null)
      }
    } catch {
      if (version !== sessionVersion.current) return
      const guest = { ...DEFAULT_STATE }
      setState(guest)
      saveState(guest, undefined, null)
    } finally {
      if (version === sessionVersion.current) {
        skipNextSync.current = true
        setHydrated(true)
      }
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
      const owner = userRef.current
      const version = sessionVersion.current
      ++syncSequence.current
      try {
        setSyncStatus('syncing')
        const saved = owner
          ? await putMyState(next, owner.id)
          : await putWorkspaceState(clientId, next)
        if (version !== sessionVersion.current) throw new AccountSessionError('The signed-in account changed.')
        skipNextSync.current = true
        setState(saved.state)
        saveState(saved.state, saved.updatedAt, owner?.id ?? null)
        setSyncStatus('synced')
      } catch (err) {
        if (err instanceof AccountSessionError) {
          reloadForAccountChange()
          throw err
        }
        setSyncStatus('offline')
        const message = err instanceof Error ? err.message : 'Sync failed'
        throw new Error(message)
      }
    },
    [clientId, reloadForAccountChange],
  )

  const resetToSampleData = useCallback(
    () => importBackupState(structuredClone(DEFAULT_STATE)),
    [importBackupState],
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
