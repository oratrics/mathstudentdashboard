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
  '/register',
  '/setup',
  '/head-admin/setup',
  '/api/auth/login',
  '/api/auth/register',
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
    const response = NextResponse.redirect(new URL('/login', req.url))
    /* Expired ya kachra token — dono soorat me cookie ka koi fayda nahi,
       hata dete hain taaki agli request seedhi login par jaye. Signature
       yahan check hota hi nahi (lib/auth.ts ka note dekho), isliye "sahi
       token galti se mita diya" wali haalat ab ban hi nahi sakti. */
    if (result.reason !== 'no-token') response.cookies.delete('auth_token')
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
  /* Math Arena is student-only — staff (teacher/creator/admin) have their
     own `/dashboard`. No new "login" cookie flow here: a student normally
     never comes through `/login` — only through the backend's
     /external/auto-login, which has already set the cookie (see
     worksheet.external.controller.js). Password login (see /login/page.tsx)
     also lands here, for local testing. */
  if (pathname.startsWith('/student') && user.role !== 'student') {
    return NextResponse.redirect(new URL('/login', req.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
