import jwt from 'jsonwebtoken'
import { cookies } from 'next/headers'

/**
 * `head_admin` super_admin ke upar hai — wahi super admin ka email/password
 * badal sakta hai aur teeno neeche wale roles bana sakta hai.
 * Backend ki hierarchy: src/constants/roles.js → WORKSHEET_RANK.
 */
export type UserRole = 'head_admin' | 'super_admin' | 'creator' | 'teacher'

export interface JWTPayload {
  userId: string
  email: string
  role: UserRole
  name: string
}

/**
 * Token kyun reject hua.
 *
 * `invalid` (expired/tampered) aur `misconfigured` (JWT_SECRET galat ya
 * missing) dono ka natija ek hi hai — user /login par wapas — lekin unka
 * ILAAJ bilkul alag hai. Pehle dono `null` lautate the, aur wahi ek asli
 * ghante-kharch karne wali galti bani:
 *
 *   login safal → "Welcome, Admin!" toast → aur phir chup-chaap /login.
 *
 * Kahin koi error nahi, kyunki password to sach me sahi tha — token bas
 * verify nahi ho paa raha tha. Ab wajah alag se milti hai, taaki deploy
 * ke logs me saaf dikhe ki secret mismatch hai, session expiry nahi.
 */
export type TokenFailure = 'no-token' | 'expired' | 'bad-signature' | 'misconfigured'

export type TokenResult =
  | { ok: true; user: JWTPayload }
  | { ok: false; reason: TokenFailure }

/**
 * Ye secret BACKEND ke JWT_SECRET se byte-ba-byte match karna chahiye.
 *
 * Token backend (api.oratrics.in) par sign hota hai aur yahan verify —
 * ek bhi character ka farq har login ko /login par wapas bhej deta hai.
 * Vercel par env var set karte waqt paste kat jaana iska sabse aam kaaran
 * hai; lambai bhi mila kar dekh lena.
 */
function readSecret(): string | null {
  return process.env.JWT_SECRET || null
}

/** Poora nateeja, wajah ke saath. Naye code me yahi use karo. */
export function readToken(token: string | undefined): TokenResult {
  if (!token) return { ok: false, reason: 'no-token' }

  const secret = readSecret()
  if (!secret) {
    /* Pehle ye `getSecret()` ke andar throw karta tha — aur wo throw usi
       try/catch me girta tha jo galat token pakadta hai. Yani ek missing
       env var bilkul "session expire ho gayi" jaisa dikhta tha. */
    return { ok: false, reason: 'misconfigured' }
  }

  try {
    return { ok: true, user: jwt.verify(token, secret) as JWTPayload }
  } catch (err) {
    /**
     * `bad-signature` aur `expired` me farq karna hi iss poore exercise ka
     * matlab hai.
     *
     * Expired token ek normal cheez hai — 7 din baad har kisi ke saath
     * hota hai, aur uska ilaaj "dobara login karo" hai. Lekin ABHI issue
     * kiya hua token bad-signature dena bilkul normal NAHI hai: uska ek hi
     * matlab hai ki yahan ka JWT_SECRET backend wale se alag hai. Pehle
     * dono ek hi `null` bante the, isliye ye farq kahin dikhta hi nahi tha.
     */
    const name = err instanceof Error ? err.name : ''
    if (name === 'TokenExpiredError') return { ok: false, reason: 'expired' }
    return { ok: false, reason: 'bad-signature' }
  }
}

/** Purana shape — jahan sirf "andar aa sakta hai ya nahi" chahiye. */
export function verifyToken(token: string): JWTPayload | null {
  const result = readToken(token)
  return result.ok ? result.user : null
}

export async function getAuthUser(): Promise<JWTPayload | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get('auth_token')?.value
  if (!token) return null
  return verifyToken(token)
}
