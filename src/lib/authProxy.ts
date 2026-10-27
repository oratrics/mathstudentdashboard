import { NextRequest, NextResponse } from 'next/server'
import { SERVER_API_BASE } from './serverApi'

/**
 * Backend abhi bhi `Domain=.oratrics.in` bhejta hai, jo is frontend ke
 * vercel.app domain se match nahi karta — browser aisi cookie poori tarah
 * gira deta hai (RFC 6265 domain-match), chupchaap, bina kisi error ke.
 *
 * Asli fix backend ke COOKIE_DOMAIN env me hai, lekin uska access nahi hai
 * yahan se. Isliye yahan khud Set-Cookie se Domain attribute nikaal dete
 * hain — cookie host-only ban jaati hai (is domain ke liye bilkul sahi,
 * generic `/api/:path*` rewrite jo sirf is file ke bina chalta hai usi
 * tarah proxy karta hai, sirf Set-Cookie ko chhuta nahi).
 */
function stripCookieDomain(cookie: string): string {
  return cookie.replace(/;\s*Domain=[^;]*/i, '')
}

function getSetCookies(headers: Headers): string[] {
  if (typeof headers.getSetCookie === 'function') return headers.getSetCookie()
  const single = headers.get('set-cookie')
  return single ? [single] : []
}

/** Login/register/admin-login/logout — in sab me cookie set/clear hoti hai, isliye sabko yahi helper chahiye. */
export async function proxyAuth(req: NextRequest, backendPath: string): Promise<NextResponse> {
  const hasBody = req.method !== 'GET' && req.method !== 'HEAD'
  const headers: Record<string, string> = {
    'Content-Type': req.headers.get('content-type') || 'application/json',
  }
  const incomingCookie = req.headers.get('cookie')
  if (incomingCookie) headers['Cookie'] = incomingCookie

  const backendRes = await fetch(`${SERVER_API_BASE}${backendPath}`, {
    method: req.method,
    headers,
    body: hasBody ? await req.text() : undefined,
  })

  const responseBody = await backendRes.text()
  const response = new NextResponse(responseBody, {
    status: backendRes.status,
    headers: { 'Content-Type': backendRes.headers.get('content-type') || 'application/json' },
  })

  for (const cookie of getSetCookies(backendRes.headers)) {
    response.headers.append('Set-Cookie', stripCookieDomain(cookie))
  }

  return response
}
