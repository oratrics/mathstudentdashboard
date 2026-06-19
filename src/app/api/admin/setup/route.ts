import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/mongodb'
import { hashPassword } from '@/lib/auth'
import User from '@/models/User'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// One-time setup to create the super admin
export async function POST(req: NextRequest) {
  try {
    await connectDB()

    const existing = await User.findOne({ role: 'super_admin' })
    if (existing) {
      return NextResponse.json({ error: 'Super admin already exists' }, { status: 409 })
    }

    const body = await req.json()
    const { name, email, password } = body

    if (!name || !email || !password) {
      return NextResponse.json({ error: 'Name, email and password are required' }, { status: 400 })
    }
    if (!EMAIL_RE.test(String(email))) {
      return NextResponse.json({ error: 'Invalid email address' }, { status: 400 })
    }
    if (String(password).length < 8) {
      return NextResponse.json({ error: 'Password must be at least 8 characters' }, { status: 400 })
    }

    const hashed = await hashPassword(password)
    const admin = await User.create({
      name: String(name).trim(),
      email: String(email).toLowerCase().trim(),
      password: hashed,
      role: 'super_admin',
    })

    return NextResponse.json({
      success: true,
      message: 'Super admin created',
      user: { id: admin._id, email: admin.email },
    })
  } catch (err) {
    console.error('setup error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
