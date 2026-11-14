'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutGrid, MessageCircleQuestion, Puzzle, BookOpen, ImagePlus, NotebookPen, Timer,
  MessagesSquare, Award, Layers, CalendarCheck2, GitBranch, Swords, PenTool, BookMarked,
  LogOut, Menu, X, Trophy, Globe2,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { cn } from '@/lib/utils'

interface MathArenaSidebarProps {
  name: string
}

const PRIMARY_NAV = [
  { href: '/student/math-arena', label: 'Math Arena', icon: LayoutGrid, exact: true },
  { href: '/student/math-arena/doubt-solver', label: 'Doubt Solver', icon: MessageCircleQuestion },
  { href: '/student/math-arena/practice', label: 'Practice', icon: Puzzle },
  { href: '/student/math-arena/question-bank', label: 'Question Bank', icon: BookOpen },
  { href: '/student/math-arena/upload-solve', label: 'Upload & Solve', icon: ImagePlus },
  { href: '/student/math-arena/mistake-notebook', label: 'Mistake Notebook', icon: NotebookPen },
  { href: '/student/math-arena/mock-test', label: 'Mock Test', icon: Timer },
  { href: '/student/math-arena/amc-olympiad', label: 'AMC & Olympiad', icon: Trophy },
  { href: '/student/math-arena/imo-kangaroo', label: 'IMO & Kangaroo', icon: Globe2 },
  // { href: '/student/math-arena/community', label: 'Community', icon: MessagesSquare },
]

const MORE_NAV = [
  { href: '/student/math-arena/worksheets', label: 'Worksheets', icon: BookMarked },
  { href: '/student/math-arena/progress', label: 'My Progress', icon: Award },
  { href: '/student/math-arena/flashcards', label: 'Flashcards', icon: Layers },
  { href: '/student/math-arena/daily-challenge', label: 'Daily Challenge', icon: CalendarCheck2 },
  { href: '/student/math-arena/goals', label: 'Goals & Skill Tree', icon: GitBranch },
  { href: '/student/math-arena/duel', label: 'AI Duel', icon: Swords },
  { href: '/student/math-arena/notebook', label: 'Notebook', icon: PenTool },
]

export default function MathArenaSidebar({ name }: MathArenaSidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    toast.success('Logged out')
    router.push('/login')
  }

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(href + '/')

  const NavLink = ({ href, label, icon: Icon, exact }: (typeof PRIMARY_NAV)[number]) => {
    const active = isActive(href, exact)
    return (
      <Link
        key={href}
        href={href}
        scroll={false}
        onClick={() => setMobileOpen(false)}
        className={cn(
          'flex items-center gap-3 px-4 py-3 rounded-2xl font-semibold text-[15px] transition-colors',
          active ? 'bg-white text-[#01196F] shadow-sm' : 'text-white/85 hover:bg-white/10 hover:text-white'
        )}
      >
        <Icon className="w-[18px] h-[18px] flex-shrink-0" />
        <span className="truncate">{label}</span>
      </Link>
    )
  }

  const SidebarContent = () => (
    <div className="flex flex-col h-full px-5 py-6">
      <Link href="/student/math-arena" className="flex justify-center mb-6">
        {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
        <img src="/math-arena/oratrics-logo.png" alt="Oratrics" className="w-32 h-auto" />
      </Link>

      <div className="flex items-center gap-3 p-3 mb-5 rounded-2xl bg-white/10">
        <div className="w-10 h-10 rounded-full bg-[#8B5CF6] flex items-center justify-center text-white font-bold flex-shrink-0">
          {name.charAt(0).toUpperCase()}
        </div>
        <div className="overflow-hidden">
          <div className="text-sm font-bold text-white truncate">{name}</div>
          <div className="text-xs text-white/60 truncate">Student</div>
        </div>
      </div>

      <nav className="flex-1 space-y-1.5 overflow-y-auto scrollbar-none">
        {PRIMARY_NAV.map((item) => (
          <NavLink key={item.href} {...item} />
        ))}

        <div className="pt-3 mt-3 border-t border-white/10 space-y-1.5">
          {MORE_NAV.map((item) => (
            <NavLink key={item.href} {...item} />
          ))}
        </div>
      </nav>

      <div className="pt-4 mt-2 border-t border-white/10">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-4 py-3 rounded-2xl font-semibold text-[15px] text-white/85 hover:bg-white/10 hover:text-white transition-colors"
        >
          <div className="w-7 h-7 rounded-full bg-[#312883] flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
            {name.charAt(0).toUpperCase()}
          </div>
          <LogOut className="w-[18px] h-[18px] flex-shrink-0" />
          <span>Logout</span>
        </button>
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
        <div className="lg:hidden fixed inset-0 bg-black/30 z-40" onClick={() => setMobileOpen(false)} />
      )}

      <div
        className={cn(
          'lg:hidden fixed left-0 top-0 h-full w-72 z-50 shadow-xl transition-transform duration-300 bg-gradient-to-b from-[#01196F] to-[#011466]',
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <SidebarContent />
      </div>

      <div className="hidden lg:flex flex-shrink-0 w-72 h-screen sticky top-0 bg-gradient-to-b from-[#01196F] to-[#011466]">
        <SidebarContent />
      </div>
    </>
  )
}
