// Thin client for the standalone backend (Express API).
// Configure base URL via NEXT_PUBLIC_API_URL.

const BASE = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '')

if (!BASE && typeof window !== 'undefined') {
  console.warn('[api] NEXT_PUBLIC_API_URL is not set — backend calls will fail.')
}

export type ApiInit = Omit<RequestInit, 'body'> & { body?: unknown }

export async function api<T = unknown>(path: string, init: ApiInit = {}): Promise<T> {
  const url = `${BASE}${path.startsWith('/') ? '' : '/'}${path}`
  const headers = new Headers(init.headers)
  let body: BodyInit | undefined

  if (init.body !== undefined && init.body !== null) {
    if (init.body instanceof FormData || init.body instanceof Blob || typeof init.body === 'string') {
      body = init.body as BodyInit
    } else {
      headers.set('Content-Type', 'application/json')
      body = JSON.stringify(init.body)
    }
  }

  const res = await fetch(url, { ...init, headers, body, credentials: 'include' })
  const isJson = res.headers.get('content-type')?.includes('application/json')
  const data = isJson ? await res.json() : ((await res.text()) as unknown)

  if (!res.ok) {
    const msg =
      (isJson && (data as { error?: string })?.error) ||
      `Request failed: ${res.status} ${res.statusText}`
    throw new Error(msg)
  }
  return data as T
}

export const apiUrl = (path: string) =>
  `${BASE}${path.startsWith('/') ? '' : '/'}${path}`
