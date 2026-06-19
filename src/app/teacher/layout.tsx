import { redirect } from 'next/navigation'
import { getAuthUser } from '@/lib/auth'
import Sidebar from '@/components/dashboard/Sidebar'

export default async function TeacherLayout({ children }: { children: React.ReactNode }) {
  const user = await getAuthUser()
  if (!user) redirect('/login')
  if (user.role !== 'teacher' && user.role !== 'super_admin') redirect('/dashboard')

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar role={user.role} name={user.name} email={user.email} />
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-7xl mx-auto p-6 lg:p-8">
          {children}
        </div>
      </main>
    </div>
  )
}
