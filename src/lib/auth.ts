import { cookies } from 'next/headers'

/**
 * `head_admin` super_admin ke upar hai — wahi super admin ka email/password
 * badal sakta hai aur teeno neeche wale roles bana sakta hai.
 * Backend ki hierarchy: src/constants/roles.js → WORKSHEET_RANK.
 */
export type UserRole = 'head_admin' | 'super_admin' | 'creator' | 'teacher' | 'student'

export interface JWTPayload {
  userId: string
  email: string
  role: UserRole
  name: string
  exp?: number
}

/**
 * ─────────────────────────────────────────────────────────────────────────
 * Frontend token ka SIGNATURE VERIFY NAHI KARTA. Ye jaanboojh kar hai.
 * ─────────────────────────────────────────────────────────────────────────
 *
 * Pehle yahan `jwt.verify(token, process.env.JWT_SECRET)` chalta tha. Uska
 * matlab tha ki ek hi secret DO jagah — backend ke .env me aur Vercel ke env
 * me — hu-ba-hu rakhna padta tha. Ek character ka farq, ya paste ka kat
 * jaana, aur har login chup-chaap /login par wapas aa jaata tha: password
 * sahi, toast bhi "Welcome", lekin dashboard kabhi khulta hi nahi. Ye do
 * baar ho chuka hai, aur dono baar ghanton yahi lagta raha ki redirect toota
 * hai.
 *
 * Ab secret sirf backend ke paas hai. Frontend token ko sirf PADHTA hai —
 * kis panel par bhejna hai aur naam kya dikhana hai, bas itne ke liye.
 *
 * ── Ye surakshit kyun hai ────────────────────────────────────────────────
 *
 * Iss app me frontend ke paas apna koi data hai hi nahi. `src/app/api/` hai
 * nahi, aur `lib/mongodb.ts` kahin import nahi hota — har byte backend se
 * aata hai (next.config.ts ka `/api/:path*` rewrite), jo har request par
 * cookie ka signature khud verify karta hai.
 *
 * Isliye nakli cookie banane wale ko milega sirf ek khaali dhaancha: sidebar
 * aur headings dikhengi, aur andar ka har fetch backend se 401 lekar aayega.
 * Koi bhi asli data — users, worksheets, submissions — uske haath nahi
 * lagta. Gate wahi hai jahan hamesha se tha, backend par.
 *
 * Yani yahan ka verify surakhsha de hi nahi raha tha (asli pehra backend ka
 * hai); de raha tha to sirf ek aisi kadi jo toot sakti thi — aur tooti bhi.
 */
export type TokenFailure = 'no-token' | 'malformed' | 'expired'

export type TokenResult =
  | { ok: true; user: JWTPayload }
  | { ok: false; reason: TokenFailure }

/** JWT ka payload hissa — base64url, bina kisi crypto ke. */
function decodePayload(token: string): JWTPayload | null {
  const parts = token.split('.')
  if (parts.length !== 3) return null

  try {
    const json = Buffer.from(parts[1], 'base64url').toString('utf8')
    const payload = JSON.parse(json)
    // Ek object hai aur usme role hai — itna hi chahiye. Iske aage ki
    // sachchai backend tay karta hai.
    if (!payload || typeof payload !== 'object' || !payload.role) return null
    return payload as JWTPayload
  } catch {
    return null
  }
}

/**
 * Token padho — signature check kiye bina.
 *
 * `exp` ab bhi dekhte hain. Wo payload me hi likha hota hai, iske liye koi
 * secret nahi chahiye, aur iske bina 7 din purani cookie wala user ek aise
 * dashboard par phansa reh jaata jiska har call 401 deta — "session expire
 * ho gayi, dobara login karo" usse kahin behtar hai.
 */
export function readToken(token: string | undefined): TokenResult {
  if (!token) return { ok: false, reason: 'no-token' }

  const user = decodePayload(token)
  if (!user) return { ok: false, reason: 'malformed' }

  if (typeof user.exp === 'number' && user.exp * 1000 <= Date.now()) {
    return { ok: false, reason: 'expired' }
  }

  return { ok: true, user }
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
