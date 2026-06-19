import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/mongodb'
import { getAuthUser } from '@/lib/auth'
import Worksheet from '@/models/Worksheet'
import '@/models/User'    // register User for populate('creatorId' / 'reviewedById')

function computeTotalPoints(body: Record<string, unknown>): number {
  if (body.worksheetType === 'image_overlay') {
    const pages = body.overlayPages as { fields: { points: number }[] }[] | undefined
    if (pages?.length) {
      return pages.reduce((s, pg) => s + pg.fields.reduce((fs, f) => fs + (f.points || 1), 0), 0)
    }
    const legacy = (body.overlayFields as { points: number }[] | undefined) || []
    return legacy.reduce((sum, f) => sum + (f.points || 1), 0)
  }
  const questions = (body.questions as { points: number }[] | undefined) || []
  return questions.reduce((sum, q) => sum + (q.points || 1), 0)
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authUser = await getAuthUser()
    if (!authUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    await connectDB()
    const { id } = await params
    const worksheet = await Worksheet.findById(id)
      .populate('creatorId', 'name email')
      .populate('reviewedById', 'name email')
    if (!worksheet) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    // Authorization:
    //  - super_admin: full
    //  - creator: only own (any status)
    //  - teacher: only pending_review / published
    const creatorIdStr = worksheet.creatorId?._id?.toString() ?? worksheet.creatorId?.toString()
    if (authUser.role === 'creator' && creatorIdStr !== authUser.userId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    if (authUser.role === 'teacher' && !['pending_review', 'published'].includes(worksheet.status)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    return NextResponse.json({ worksheet })
  } catch (err) {
    console.error('GET /api/worksheets/[id] error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

const ALLOWED_UPDATE_FIELDS = [
  'title', 'description', 'grade', 'subject', 'topic', 'difficulty',
  'worksheetType', 'questions', 'overlayPages', 'overlayFields',
  'backgroundImageUrl', 'backgroundImageAspectRatio',
  'thumbnail', 'isTemplate', 'estimatedTime', 'tags',
]

const ALLOWED_DIFFICULTIES = ['easy', 'medium', 'hard']
const ALLOWED_TYPES = ['visual', 'image_overlay']

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authUser = await getAuthUser()
    if (!authUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    await connectDB()
    const { id } = await params
    const existing = await Worksheet.findById(id)
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const isOwner = existing.creatorId.toString() === authUser.userId
    const canEdit = authUser.role === 'super_admin' || (authUser.role === 'creator' && isOwner)
    if (!canEdit) {
      return NextResponse.json({ error: 'Only the creator can edit this worksheet' }, { status: 403 })
    }

    const body = await req.json()

    // ── Validate any submitted scalar fields ──
    if ('title' in body) {
      const t = typeof body.title === 'string' ? body.title.trim() : ''
      if (!t) return NextResponse.json({ error: 'Title cannot be empty' }, { status: 400 })
      if (t.length > 200) return NextResponse.json({ error: 'Title must be 200 characters or fewer' }, { status: 400 })
    }
    if ('grade' in body && !String(body.grade || '').trim()) {
      return NextResponse.json({ error: 'Grade cannot be empty' }, { status: 400 })
    }
    if ('subject' in body && !String(body.subject || '').trim()) {
      return NextResponse.json({ error: 'Subject cannot be empty' }, { status: 400 })
    }
    if ('difficulty' in body && body.difficulty && !ALLOWED_DIFFICULTIES.includes(body.difficulty)) {
      return NextResponse.json({ error: 'Invalid difficulty' }, { status: 400 })
    }
    if ('worksheetType' in body && body.worksheetType && !ALLOWED_TYPES.includes(body.worksheetType)) {
      return NextResponse.json({ error: 'Invalid worksheet type' }, { status: 400 })
    }

    const update: Record<string, unknown> = {}
    for (const key of ALLOWED_UPDATE_FIELDS) {
      if (key in body) update[key] = body[key]
    }
    update.totalPoints = computeTotalPoints({ ...existing.toObject(), ...update })

    // Status transitions creator can do: draft <-> pending_review
    // If creator edits a published worksheet, revert to pending_review (teacher must re-approve)
    if (authUser.role === 'creator') {
      const reqStatus = body.status
      if (reqStatus === 'draft' || reqStatus === 'pending_review') {
        update.status = reqStatus
      } else if (existing.status === 'published') {
        update.status = 'pending_review'
        update.shareEnabled = false
        update.reviewedById = undefined
        update.reviewedAt = undefined
      }
    } else if (authUser.role === 'super_admin' && body.status) {
      update.status = body.status
    }

    const worksheet = await Worksheet.findByIdAndUpdate(id, update, { new: true })
    return NextResponse.json({ success: true, worksheet })
  } catch (err) {
    console.error('PUT /api/worksheets/[id] error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authUser = await getAuthUser()
    if (!authUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    await connectDB()
    const { id } = await params
    const existing = await Worksheet.findById(id)
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const isOwner = existing.creatorId.toString() === authUser.userId
    if (authUser.role !== 'super_admin' && !(authUser.role === 'creator' && isOwner)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    await Worksheet.findByIdAndUpdate(id, { status: 'archived', shareEnabled: false })
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('DELETE /api/worksheets/[id] error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
