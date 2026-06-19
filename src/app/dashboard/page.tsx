import { redirect } from 'next/navigation'
import { getAuthUser } from '@/lib/auth'

export default async function DashboardRedirect() {
  const user = await getAuthUser()
  if (!user) redirect('/login')

  if (user.role === 'super_admin') redirect('/admin')
  if (user.role === 'teacher') redirect('/teacher')
  if (user.role === 'creator') redirect('/creator')
  redirect('/login')
}
