import { redirect } from 'next/navigation'
import { getAuthUser } from '@/lib/auth'
import Sidebar from '@/components/dashboard/Sidebar'

/**
 * Head Admin panel ka guard.
 *
 * Ye layout `(panel)` route group ke andar hai, `head-admin/` me seedha
 * nahi. Route group URL me nahi aata (`(panel)/page.tsx` → `/head-admin`),
 * lekin uske BAHAR ki routes iss layout se bach jaati hain — aur wahi
 * `/head-admin/setup` ke liye chahiye: setup ke waqt kisi ke paas login
 * hota hi nahi, to yahan redirect karne par pehla head admin kabhi ban hi
 * nahi paata. (Next docs: "Opting specific segments into a layout".)
 *
 * super_admin ko bhi yahan se bahar bhejte hain: is panel ka poora maqsad
 * hi super_admin ke upar ek parat rakhna hai, to use andar aane dena uska
 * matlab hi khatam kar deta.
 */
export default async function HeadAdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getAuthUser()
  if (!user) redirect('/login')
  if (user.role !== 'head_admin') redirect('/login')

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar role={user.role} name={user.name} email={user.email} />
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-7xl mx-auto p-6 lg:p-8">{children}</div>
      </main>
    </div>
  )
}
