'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  Mic, LayoutDashboard, FileText, Users, BarChart3,
  LogOut, Clock, CheckCircle2, Menu, X, PlusCircle, Trophy,
  Megaphone, ClipboardCheck, ShieldCheck, KeyRound,
  MessageCircleQuestion, Dumbbell, BookMarked, ImagePlus, MessagesSquare,
  NotebookPen, Timer, Award, Layers, CalendarCheck2, GitBranch, Swords, PenTool,
  BookOpen
} from 'lucide-react'
import toast from 'react-hot-toast'
import { cn } from '@/lib/utils'
import type { UserRole } from '@/lib/auth'

interface SidebarProps {
  role: UserRole
  name: string
  email: string
}

const navItems: Record<UserRole, { href: string; label: string; icon: typeof Users }[]> = {
  head_admin: [
    { href: '/head-admin', label: 'Team & Access', icon: ShieldCheck },
    { href: '/head-admin/account', label: 'My Login', icon: KeyRound },
  ],
  super_admin: [
    { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/admin/users', label: 'Users', icon: Users },
    { href: '/admin/worksheets', label: 'All Worksheets', icon: FileText },
    { href: '/admin/pyq', label: 'PYQ Bank', icon: BookMarked },
    { href: '/admin/speech', label: 'Speech Topics', icon: Megaphone },
    { href: '/admin/speech-submissions', label: 'Speech Reports', icon: ClipboardCheck },
    { href: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  ],
  creator: [
    { href: '/creator', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/creator/worksheets', label: 'My Worksheets', icon: FileText },
    { href: '/creator/worksheets/new', label: 'Create New', icon: PlusCircle },
    { href: '/creator/speech', label: 'Speech Practice', icon: Megaphone },
  ],
  teacher: [
    { href: '/teacher', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/teacher/review', label: 'Review Queue', icon: Clock },
    { href: '/teacher/published', label: 'Published', icon: CheckCircle2 },
    { href: '/teacher/worksheets', label: 'All Worksheets', icon: FileText },
    { href: '/teacher/submissions', label: 'Submissions', icon: Trophy },
    { href: '/teacher/speech-review', label: 'Speech Review', icon: Megaphone },
    { href: '/teacher/speech-submissions', label: 'Speech Reports', icon: ClipboardCheck },
  ],
  student: [
    { href: '/student/math-arena', label: 'Math Arena', icon: LayoutDashboard },
    { href: '/student/math-arena/worksheets', label: 'Worksheets', icon: BookOpen },
    { href: '/student/math-arena/progress', label: 'My Progress', icon: Award },
    { href: '/student/math-arena/doubt-solver', label: 'Doubt Solver', icon: MessageCircleQuestion },
    { href: '/student/math-arena/practice', label: 'Practice', icon: Dumbbell },
    { href: '/student/math-arena/question-bank', label: 'Question Bank', icon: BookMarked },
    { href: '/student/math-arena/upload-solve', label: 'Upload & Solve', icon: ImagePlus },
    { href: '/student/math-arena/mistake-notebook', label: 'Mistake Notebook', icon: NotebookPen },
    { href: '/student/math-arena/flashcards', label: 'Flashcards', icon: Layers },
    { href: '/student/math-arena/daily-challenge', label: 'Daily Challenge', icon: CalendarCheck2 },
    { href: '/student/math-arena/mock-test', label: 'Mock Test', icon: Timer },
    { href: '/student/math-arena/goals', label: 'Goals & Skill Tree', icon: GitBranch },
    { href: '/student/math-arena/duel', label: 'AI Duel', icon: Swords },
    { href: '/student/math-arena/notebook', label: 'Notebook', icon: PenTool },
    // { href: '/student/math-arena/community', label: 'Community', icon: MessagesSquare },
  ],
}

const roleLabel: Record<UserRole, string> = {
  head_admin: 'Head Admin',
  super_admin: 'Super Admin',
  creator: 'Creator',
  teacher: 'Teacher',
  student: 'Student',
}

/** Har role ka "ghar" — logo par click karne aur redirect dono ke liye. */
const homeFor: Record<UserRole, string> = {
  head_admin: '/head-admin',
  super_admin: '/admin',
  creator: '/creator',
  teacher: '/teacher',
  student: '/student/math-arena',
}

export default function Sidebar({ role, name }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    toast.success('Logged out')
    router.push('/login')
  }

  const items = navItems[role] || []

  // Auto-collapse on editor pages — give the canvas all the room
  const isEditorPage = /^\/creator\/worksheets\/(new|[^/]+\/edit)$/.test(pathname)

  const SidebarContent = ({ compact = false }: { compact?: boolean }) => (
    <div className="flex flex-col h-full">
      <div className={cn('border-b border-gray-100', compact ? 'p-3 flex justify-center' : 'p-5')}>
        <div className="flex items-center gap-2">
          <Link href={homeFor[role] || '/dashboard'} className="w-9 h-9 rounded-xl gradient-primary flex items-center justify-center flex-shrink-0" title="Home">
            <Mic className="w-4 h-4 text-white" />
          </Link>
          {!compact && (
            <div>
              <div className="font-bold text-gray-900 text-sm leading-tight">Oratrics</div>
              <div className="text-[10px] text-gray-400 font-semibold tracking-wider uppercase">Work Sheet</div>
            </div>
          )}
        </div>
      </div>

      {!compact && (
        <div className="p-4 border-b border-gray-100">
          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
            <div className="w-9 h-9 rounded-full gradient-primary flex items-center justify-center text-white text-sm font-bold">
              {name.charAt(0).toUpperCase()}
            </div>
            <div className="overflow-hidden">
              <div className="text-sm font-semibold text-gray-900 truncate">{name}</div>
              <div className="text-xs text-gray-400 truncate">{roleLabel[role]}</div>
            </div>
          </div>
        </div>
      )}

      <nav className={cn('flex-1 space-y-1 overflow-y-auto', compact ? 'p-2' : 'p-4')}>
        {items.map((item) => {
          const Icon = item.icon
          const isRoot = Object.values(homeFor).includes(item.href)
          const active = pathname === item.href || (!isRoot && pathname.startsWith(item.href))
          if (compact) {
            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                scroll={false}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  'flex items-center justify-center w-10 h-10 rounded-xl transition-colors mx-auto',
                  active ? 'bg-indigo-600 text-white shadow' : 'text-gray-500 hover:bg-gray-100'
                )}
              >
                <Icon className="w-4 h-4" />
              </Link>
            )
          }
          return (
            <Link
              key={item.href}
              href={item.href}
              scroll={false}
              onClick={() => setMobileOpen(false)}
              className={cn('sidebar-item', active && 'active')}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              <span>{item.label}</span>
            </Link>
          )
        })}
      </nav>

      <div className={cn('border-t border-gray-100 space-y-1', compact ? 'p-2' : 'p-4')}>
        {compact ? (
          <button
            onClick={handleLogout}
            title="Logout"
            className="w-10 h-10 mx-auto flex items-center justify-center rounded-xl text-red-500 hover:bg-red-50"
          >
            <LogOut className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={handleLogout}
            className="sidebar-item w-full text-red-500 hover:bg-red-50 hover:text-red-600"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        )}
      </div>
    </div>
  )

  return (
    <>
      <button
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-white rounded-xl shadow-md border border-gray-200"
        onClick={() => setMobileOpen(!mobileOpen)}
      >
        {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/30 z-40"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <div className={cn(
        'lg:hidden fixed left-0 top-0 h-full w-64 bg-white z-50 shadow-xl transition-transform duration-300',
        mobileOpen ? 'translate-x-0' : '-translate-x-full'
      )}>
        <SidebarContent />
      </div>

      <div className={cn(
        'hidden lg:flex flex-shrink-0 flex-col bg-white border-r border-gray-100 h-screen sticky top-0 transition-[width] duration-200',
        isEditorPage ? 'w-16' : 'w-60'
      )}>
        <SidebarContent compact={isEditorPage} />
      </div>
    </>
  )
}
