// Misc security helpers.

import { NextRequest, NextResponse } from 'next/server'
import mongoose from 'mongoose'

const HEX24 = /^[a-f0-9]{24}$/i

/** Quick validation that a string is a Mongo ObjectId-shaped 24-hex.
 *  Returns null if invalid so the caller can return 400 cleanly instead of
 *  letting Mongoose throw a 500 CastError. */
export function isValidObjectId(id: unknown): id is string {
  return typeof id === 'string' && HEX24.test(id) && mongoose.isValidObjectId(id)
}

export function badRequest(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status })
}

/** Compare request Origin to the deployment's own origin. Returns false for a
 *  missing or mismatching origin. CORS-style soft check — we still let
 *  matching-host requests through. */
export function isSameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get('origin')
  if (!origin) return false
  try {
    const reqUrl = new URL(req.url)
    const originUrl = new URL(origin)
    return reqUrl.host === originUrl.host
  } catch { return false }
}

/** Server-side bot heuristics:
 *  - Honeypot field must be empty
 *  - Worksheet must have been on screen for at least minSeconds before submit
 *  - Time-taken must be present and look real */
export function detectBot(body: { _hp?: string; timeTaken?: number }, minSeconds = 3): string | null {
  if (typeof body._hp === 'string' && body._hp.trim().length > 0) return 'bot-honeypot'
  if (typeof body.timeTaken !== 'number' || !Number.isFinite(body.timeTaken)) return 'no-time'
  if (body.timeTaken < minSeconds) return 'too-fast'
  if (body.timeTaken > 60 * 60 * 24) return 'too-slow'
  return null
}

/** Trim and cap a free-text input. Returns '' for non-strings. */
export function safeStr(v: unknown, maxLen = 200): string {
  if (typeof v !== 'string') return ''
  const t = v.trim()
  return t.length > maxLen ? t.slice(0, maxLen) : t
}
