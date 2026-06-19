import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/mongodb'
import { getAuthUser } from '@/lib/auth'
import { isValidObjectId, safeStr, badRequest } from '@/lib/security'
import SpeechAssignment from '@/models/SpeechAssignment'
import '@/models/User'

const ALLOWED_FIELDS = [
  'title', 'description', 'topic', 'instructions',
  'grade', 'subject', 'difficulty',
  'minDurationSec', 'maxDurationSec', 'rubric',
] as const

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authUser = await getAuthUser()
    if (!authUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    await connectDB()
    const { id } = await params
    if (!isValidObjectId(id)) return badRequest('Invalid id')
    const assignment = await SpeechAssignment.findById(id)
      .populate('creatorId', 'name email')
      .populate('reviewedById', 'name email')
    if (!assignment) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const creatorIdStr = assignment.creatorId?._id?.toString() ?? assignment.creatorId?.toString()
    if (authUser.role === 'creator' && creatorIdStr !== authUser.userId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    if (authUser.role === 'teacher' && !['pending_review', 'published'].includes(assignment.status)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    return NextResponse.json({ assignment })
  } catch (err) {
    console.error('GET /api/speech-assignments/[id] error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authUser = await getAuthUser()
    if (!authUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    await connectDB()
    const { id } = await params
    if (!isValidObjectId(id)) return badRequest('Invalid id')
    const existing = await SpeechAssignment.findById(id)
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const isOwner = existing.creatorId.toString() === authUser.userId
    const canEdit = authUser.role === 'super_admin' || (authUser.role === 'creator' && isOwner)
    if (!canEdit) return badRequest('Only the creator can edit', 403)

    const body = await req.json()
    const update: Record<string, unknown> = {}
    for (const key of ALLOWED_FIELDS) {
      if (key in body) {
        if (typeof body[key] === 'string') update[key] = safeStr(body[key], 2000)
        else update[key] = body[key]
      }
    }

    if (authUser.role === 'creator') {
      const reqStatus = body.status
      if (reqStatus === 'draft' || reqStatus === 'pending_review') update.status = reqStatus
      else if (existing.status === 'published') {
        update.status = 'pending_review'
        update.shareEnabled = false
      }
    } else if (authUser.role === 'super_admin' && body.status) {
      update.status = body.status
    }

    const assignment = await SpeechAssignment.findByIdAndUpdate(id, update, { new: true })
    return NextResponse.json({ success: true, assignment })
  } catch (err) {
    console.error('PUT /api/speech-assignments/[id] error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authUser = await getAuthUser()
    if (!authUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    await connectDB()
    const { id } = await params
    if (!isValidObjectId(id)) return badRequest('Invalid id')
    const existing = await SpeechAssignment.findById(id)
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const isOwner = existing.creatorId.toString() === authUser.userId
    if (authUser.role !== 'super_admin' && !(authUser.role === 'creator' && isOwner)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    await SpeechAssignment.findByIdAndUpdate(id, { status: 'archived', shareEnabled: false })
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('DELETE /api/speech-assignments/[id] error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
