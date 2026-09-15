import { cookies } from 'next/headers'

/**
 * Server-side fetch ka base — BACKEND_URL se, NEXT_PUBLIC_API_URL se nahi.
 *
 * Browser wala rasta proxy se jaata hai: src/lib/api.ts relative `/api/...`
 * maarta hai aur next.config.ts ka rewrite use backend tak le jaata hai.
 * Yahan wo trick kaam nahi karti — server component ke paas koi origin nahi
 * hota, isliye absolute URL hi chahiye.
 *
 * Pehle yahan `NEXT_PUBLIC_API_URL || 'http://localhost:5000'` tha. Proxy par
 * shift karte waqt wo var jaanboojh kar khaali kar diya gaya, isliye ye line
 * chupchaap localhost par fetch karne lagti — local par kaam karta rehta aur
 * Vercel par har server-rendered page (poora /admin, /teacher, /creator)
 * ECONNREFUSED deta.
 *
 * Default next.config.ts wale se hu-ba-hu match karta hai.
 */
const API = (process.env.BACKEND_URL || 'http://localhost:4000/worksheet').replace(/\/$/, '')

/** Public pages (speak/[code], ws/[code]) bhi yahi base use karte hain. */
export const SERVER_API_BASE = API

export async function serverFetch<T = unknown>(path: string): Promise<T> {
  const cookieStore = await cookies()
  const authToken = cookieStore.get('auth_token')?.value

  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (authToken) headers['Cookie'] = `auth_token=${authToken}`

  const res = await fetch(`${API}${path}`, { headers, cache: 'no-store' })

  if (!res.ok) throw new Error(`API ${path} → ${res.status}`)
  return res.json() as Promise<T>
}
