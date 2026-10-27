import { NextRequest } from 'next/server'
import { proxyAuth } from '@/lib/authProxy'

export async function POST(req: NextRequest) {
  return proxyAuth(req, '/api/auth/admin/login')
}
