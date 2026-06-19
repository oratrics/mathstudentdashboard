import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/mongodb'
import { getAuthUser } from '@/lib/auth'
import { generateShareCode } from '@/lib/shareCode'
import Worksheet from '@/models/Worksheet'
import '@/models/User'    // register User for populate('creatorId' / 'reviewedById')

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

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

export async function GET(req: NextRequest) {
  try {
    const authUser = await getAuthUser()
    if (!authUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    await connectDB()
    const { searchParams } = new URL(req.url)
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'))
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '12')))
    const grade = searchParams.get('grade')
    const subject = searchParams.get('subject')
    const status = searchParams.get('status')
    const search = searchParams.get('search')

    const query: Record<string, unknown> = {}

    if (authUser.role === 'creator') {
      query.creatorId = authUser.userId
    } else if (authUser.role === 'teacher') {
      query.status = { $in: ['pending_review', 'published'] }
    }
    // super_admin sees all

    if (grade) query.grade = grade
    if (subject) query.subject = subject
    if (status) {
      if (authUser.role === 'teacher' && !['pending_review', 'published'].includes(status)) {
        // teachers can't see drafts/archived
      } else {
        query.status = status
      }
    }
    if (search) query.title = { $regex: escapeRegex(search), $options: 'i' }

    const total = await Worksheet.countDocuments(query)
    const worksheets = await Worksheet.find(query)
      .populate('creatorId', 'name email')
      .populate('reviewedById', 'name')
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)

    return NextResponse.json({ worksheets, total, page, totalPages: Math.ceil(total / limit) })
  } catch (err) {
    console.error('GET /api/worksheets error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

const ALLOWED_DIFFICULTIES = ['easy', 'medium', 'hard']
const ALLOWED_TYPES = ['visual', 'image_overlay']

export async function POST(req: NextRequest) {
  try {
    const authUser = await getAuthUser()
    if (!authUser || !['creator', 'super_admin'].includes(authUser.role)) {
      return NextResponse.json({ error: 'Only creators can create worksheets' }, { status: 403 })
    }

    await connectDB()
    const body = await req.json()

    // ── Validation ──
    const title = typeof body.title === 'string' ? body.title.trim() : ''
    if (!title) return NextResponse.json({ error: 'Title is required' }, { status: 400 })
    if (title.length > 200) return NextResponse.json({ error: 'Title must be 200 characters or fewer' }, { status: 400 })

    const grade = typeof body.grade === 'string' ? body.grade.trim() : ''
    if (!grade) return NextResponse.json({ error: 'Grade is required' }, { status: 400 })

    const subject = typeof body.subject === 'string' ? body.subject.trim() : ''
    if (!subject) return NextResponse.json({ error: 'Subject is required' }, { status: 400 })

    if (body.difficulty && !ALLOWED_DIFFICULTIES.includes(body.difficulty)) {
      return NextResponse.json({ error: 'Invalid difficulty' }, { status: 400 })
    }
    if (body.worksheetType && !ALLOWED_TYPES.includes(body.worksheetType)) {
      return NextResponse.json({ error: 'Invalid worksheet type' }, { status: 400 })
    }

    const totalPoints = computeTotalPoints(body)

    // Creator can only set draft or pending_review on create
    const requestedStatus = body.status
    const status = ['draft', 'pending_review'].includes(requestedStatus) ? requestedStatus : 'draft'

    // Generate unique share code with bounded retries
    let shareCode = generateShareCode()
    for (let i = 0; i < 10; i++) {
      if (!await Worksheet.findOne({ shareCode })) break
      shareCode = generateShareCode()
    }

    const worksheet = await Worksheet.create({
      ...body,
      creatorId: authUser.userId,
      totalPoints,
      shareCode,
      shareEnabled: false,
      status,
      reviewedById: undefined,
      reviewedAt: undefined,
    })

    return NextResponse.json({ success: true, worksheet }, { status: 201 })
  } catch (err) {
    console.error('POST /api/worksheets error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
