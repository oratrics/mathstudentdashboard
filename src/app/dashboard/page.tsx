import { redirect } from 'next/navigation'
import { getAuthUser } from '@/lib/auth'

export default async function DashboardRedirect() {
  const user = await getAuthUser()
  if (!user) redirect('/login')

  /* head_admin yahan chhoot gaya tha: uske bina wo neeche `/login` par gir
     jaata — yani ek sahi logged-in head admin ko bhi "dobara login karo"
     dikhta, bina koi wajah bataye. Har naya role yahan bhi jodna zaroori
     hai, sirf login page par nahi. */
  if (user.role === 'head_admin') redirect('/head-admin')
  if (user.role === 'super_admin') redirect('/admin')
  if (user.role === 'teacher') redirect('/teacher')
  if (user.role === 'creator') redirect('/creator')
  if (user.role === 'student') redirect('/student/math-arena')
  redirect('/login')
}
