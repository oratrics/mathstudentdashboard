import { redirect } from 'next/navigation'
import { getAuthUser } from '@/lib/auth'
import MathArenaSidebar from '@/components/dashboard/MathArenaSidebar'

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const user = await getAuthUser()
  if (!user) redirect('/login')
  // Staff roles have their own dashboard — Math Arena is student-only.
  // proxy.ts repeats this same check at the route level.
  if (user.role !== 'student') redirect('/dashboard')

  return (
    <div className="flex min-h-screen bg-gradient-to-b from-[#01196F] to-[#011466]">
      <MathArenaSidebar name={user.name} />
      <main className="flex-1 min-w-0 p-3 lg:p-5">
        <div id="student-content" className="relative min-h-[calc(100vh-1.5rem)] bg-[#FCFCFF] rounded-3xl p-6 lg:p-9">
          {children}
        </div>
      </main>
    </div>
  )
}
