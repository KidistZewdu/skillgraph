import {
  Award,
  BookOpen,
  ClipboardCheck,
  FileUp,
  FolderKanban,
  LayoutDashboard,
  Route,
  Settings,
  Target,
  UserCircle,
} from 'lucide-react'

export const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/profile', label: 'My Profile', icon: UserCircle },
  { to: '/skills', label: 'Skills Assessment', icon: ClipboardCheck },
  { to: '/resume-import', label: 'Résumé Import', icon: FileUp },
  { to: '/gap-analysis', label: 'Skill Gap Analysis', icon: Target },
  { to: '/roadmap', label: 'Career Roadmap', icon: Route },
  { to: '/projects', label: 'Recommended Projects', icon: FolderKanban },
  { to: '/resources', label: 'Learning Resources', icon: BookOpen },
  { to: '/certificates', label: 'Certificates', icon: Award },
  { to: '/settings', label: 'Settings', icon: Settings },
] as const