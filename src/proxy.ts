import { NextRequest, NextResponse } from 'next/server'
import { verifyToken } from '@/lib/auth'

const PUBLIC_PATHS = ['/', '/login', '/setup', '/api/auth/login', '/api/admin/setup']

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

  const token = req.cookies.get('auth_token')?.value
  if (!token) {
    return NextResponse.redirect(new URL('/login', req.url))
  }

  const user = verifyToken(token)
  if (!user) {
    const response = NextResponse.redirect(new URL('/login', req.url))
    response.cookies.delete('auth_token')
    return response
  }

  // Role-based route protection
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
