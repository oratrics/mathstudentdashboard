import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/mongodb'
import { getAuthUser, hashPassword } from '@/lib/auth'
import User from '@/models/User'

const ALLOWED_ROLES = ['creator', 'teacher', 'super_admin'] as const
const ALLOWED_UPDATE_FIELDS = ['name', 'role', 'isActive', 'avatar'] as const

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authUser = await getAuthUser()
    if (!authUser || authUser.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    await connectDB()
    const { id } = await params
    const body = await req.json()

    const update: Record<string, unknown> = {}
    for (const key of ALLOWED_UPDATE_FIELDS) {
      if (key in body) update[key] = body[key]
    }

    if (update.role && !(ALLOWED_ROLES as readonly string[]).includes(update.role as string)) {
      return NextResponse.json({ error: 'Invalid role' }, { status: 400 })
    }

    if (body.password) {
      if (String(body.password).length < 8) {
        return NextResponse.json({ error: 'Password must be at least 8 characters' }, { status: 400 })
      }
      update.password = await hashPassword(body.password)
    }

    // Don't let super_admin demote themselves accidentally
    if (id === authUser.userId && update.role && update.role !== 'super_admin') {
      return NextResponse.json({ error: 'Cannot demote yourself' }, { status: 400 })
    }

    const user = await User.findByIdAndUpdate(id, update, { new: true }).select('-password')
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })

    return NextResponse.json({ success: true, user })
  } catch (err) {
    console.error('PATCH /api/admin/users/[id] error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authUser = await getAuthUser()
    if (!authUser || authUser.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    await connectDB()
    const { id } = await params
    if (id === authUser.userId) {
      return NextResponse.json({ error: 'Cannot deactivate yourself' }, { status: 400 })
    }
    await User.findByIdAndUpdate(id, { isActive: false })
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('DELETE /api/admin/users/[id] error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
