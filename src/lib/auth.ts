import jwt from 'jsonwebtoken'
import { cookies } from 'next/headers'

export type UserRole = 'super_admin' | 'creator' | 'teacher'

export interface JWTPayload {
  userId: string
  email: string
  role: UserRole
  name: string
}

function getSecret(): string {
  const s = process.env.JWT_SECRET
  if (!s) throw new Error('JWT_SECRET environment variable is required')
  return s
}

export function verifyToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, getSecret()) as JWTPayload
  } catch {
    return null
  }
}

export async function getAuthUser(): Promise<JWTPayload | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get('auth_token')?.value
  if (!token) return null
  return verifyToken(token)
}
