import { NextRequest, NextResponse } from 'next/server'
import { readToken } from '@/lib/auth'

/**
 * `/head-admin/setup` yahan hona ZAROORI hai.
 *
 * Bina iske wo page hamesha /login par redirect ho jaata — aur pehla head
 * admin banane ka koi rasta hi nahi bachta, kyunki us waqt kisi ke paas
 * login hai hi nahi. Bilkul wahi baat `/setup` (super admin bootstrap) par
 * bhi laagu hoti hai, jo pehle se yahan hai.
 *
 * Ye khula hona surakshit hai: backend ka bootstrap endpoint ek head admin
 * ban jaane ke baad hamesha 409 deta hai, aur `GET /bootstrap` sirf ek
 * boolean lautata hai — kiska account hai ye nahi batata.
 */
const PUBLIC_PATHS = [
  '/',
  '/login',
  '/setup',
  '/head-admin/setup',
  '/api/auth/login',
  '/api/admin/setup',
  '/api/admin/head/bootstrap',
]

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl

  // Public worksheet links, public speech-practice links, public APIs — no login required
  if (pathname.startsWith('/ws/')) return NextResponse.next()
  if (pathname.startsWith('/speak/')) return NextResponse.next()
  if (pathname.startsWith('/api/public/')) return NextResponse.next()

  if (PUBLIC_PATHS.some((p) => pathname === p) || pathname.startsWith('/_next')) {
    return NextResponse.next()
  }

  if (pathname.startsWith('/api/')) {
    return NextResponse.next()
  }

  const result = readToken(req.cookies.get('auth_token')?.value)

  if (!result.ok) {
    /**
     * Misconfigured secret ko alag se, aur ZOR SE log karte hain.
     *
     * Iske bina ye failure bilkul chup hai: login safal hota hai (password
     * to backend check karta hai), "Welcome" toast bhi aata hai, aur phir
     * user chup-chaap /login par wapas — na koi error, na koi ishara. Aisa
     * lagta hai jaise "redirect kaam nahi kar raha", jabki asli baat ye hai
     * ki token verify hi nahi ho paa raha.
     *
     * Cookie iss soorat me DELETE NAHI karte: wo token sahi hai, galti
     * hamari config ki hai. Use mitane se user ka session bewajah mar jaata
     * hai aur secret theek karne ke baad bhi use dobara login karna padta.
     */
    if (result.reason === 'misconfigured' || result.reason === 'bad-signature') {
      console.error(
        result.reason === 'misconfigured'
          ? '[auth] JWT_SECRET iss frontend par set hi nahi hai — har login /login par wapas jayega.'
          : '[auth] Token ka signature match nahi hua. Agar ye abhi-abhi login karne par ho raha ' +
              'hai to token expire nahi hua — iss frontend ka JWT_SECRET backend wale se ALAG hai.',
        'Dono values hu-ba-hu (lambai samet) milni chahiye: Vercel env vs api.oratrics.in ka .env.',
      )
      return NextResponse.redirect(new URL('/login?error=server-config', req.url))
    }

    const response = NextResponse.redirect(new URL('/login', req.url))
    // Sirf sach me expire hue token par cookie hataate hain. Config galat ho
    // to cookie mitana user ka sahi session bewajah maar deta hai.
    if (result.reason === 'expired') response.cookies.delete('auth_token')
    return response
  }

  const user = result.user

  // Role-based route protection
  /* `/head-admin` ka check `/admin` se PEHLE — dono ko alag rakhne ke liye
     `startsWith('/admin')` kaafi hai (wo `/head-admin` se match nahi karta),
     lekin tarteeb saaf rakhna behtar hai. head_admin ko `/admin` me nahi
     bhejte: uska apna panel hai aur wahan ka Sidebar uske role ke liye
     nav items rakhta hi nahi. */
  if (pathname.startsWith('/head-admin') && user.role !== 'head_admin') {
    return NextResponse.redirect(new URL('/login', req.url))
  }
  if (pathname.startsWith('/admin') && user.role !== 'super_admin') {
    return NextResponse.redirect(new URL('/dashboard', req.url))
  }
  if (pathname.startsWith('/teacher') && user.role !== 'teacher' && user.role !== 'super_admin') {
    return NextResponse.redirect(new URL('/dashboard', req.url))
  }
  if (pathname.startsWith('/creator') && user.role !== 'creator' && user.role !== 'super_admin') {
    return NextResponse.redirect(new URL('/dashboard', req.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
