import { cookies } from 'next/headers'

const API = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000').replace(/\/$/, '')

export async function serverFetch<T = unknown>(path: string): Promise<T> {
  const cookieStore = await cookies()
  const authToken = cookieStore.get('auth_token')?.value

  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (authToken) headers['Cookie'] = `auth_token=${authToken}`

  const res = await fetch(`${API}${path}`, { headers, cache: 'no-store' })

  if (!res.ok) throw new Error(`API ${path} → ${res.status}`)
  return res.json() as Promise<T>
}
