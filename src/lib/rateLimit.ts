// Lightweight in-memory rate limiter. On Vercel each lambda has its own memory,
// so this is best-effort — for higher scale wire in Vercel KV / Upstash. Even
// per-lambda buckets catch typical bot bursts because they hit the same warm
// instance back-to-back.

import { NextRequest, NextResponse } from 'next/server'

interface Bucket { times: number[] }
const stores = new Map<string, Map<string, Bucket>>()

function getStore(name: string): Map<string, Bucket> {
  let s = stores.get(name)
  if (!s) { s = new Map(); stores.set(name, s) }
  return s
}

export interface RateRule {
  /** Window size in ms */
  windowMs: number
  /** Max hits allowed inside the window */
  max: number
  /** Unique store name — separates independent limits */
  store: string
}

export interface RateResult { ok: boolean; retryAfter: number }

export function hit(key: string, rule: RateRule): RateResult {
  const store = getStore(rule.store)
  const now = Date.now()
  const cutoff = now - rule.windowMs
  let bucket = store.get(key)
  if (!bucket) { bucket = { times: [] }; store.set(key, bucket) }
  // Drop expired hits
  bucket.times = bucket.times.filter(t => t > cutoff)
  if (bucket.times.length >= rule.max) {
    const oldest = bucket.times[0]
    return { ok: false, retryAfter: Math.max(1, Math.ceil((oldest + rule.windowMs - now) / 1000)) }
  }
  bucket.times.push(now)
  // Periodic cleanup — drop empty + stale buckets
  if (store.size > 5000) {
    for (const [k, b] of store) {
      if (b.times.length === 0 || b.times[b.times.length - 1] < cutoff) store.delete(k)
    }
  }
  return { ok: true, retryAfter: 0 }
}

/** Best-effort client IP. Trusts the first IP in X-Forwarded-For (Vercel-set). */
export function clientIp(req: NextRequest): string {
  const xff = req.headers.get('x-forwarded-for')
  if (xff) return xff.split(',')[0].trim()
  const real = req.headers.get('x-real-ip')
  if (real) return real.trim()
  return 'unknown'
}

export function tooManyResponse(retryAfter: number, message = 'Too many requests — slow down a bit.') {
  return NextResponse.json({ error: message }, {
    status: 429,
    headers: { 'Retry-After': String(retryAfter) },
  })
}
