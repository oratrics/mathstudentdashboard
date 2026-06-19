import { redirect } from 'next/navigation'
import { getAuthUser } from '@/lib/auth'
import Sidebar from '@/components/dashboard/Sidebar'
import CreatorMain from '@/components/dashboard/CreatorMain'

export default async function CreatorLayout({ children }: { children: React.ReactNode }) {
  const user = await getAuthUser()
  if (!user) redirect('/login')
  if (user.role !== 'creator' && user.role !== 'super_admin') redirect('/dashboard')

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar role={user.role} name={user.name} email={user.email} />
      <CreatorMain>{children}</CreatorMain>
    </div>
  )
}
