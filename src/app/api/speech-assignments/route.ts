import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/mongodb'
import { getAuthUser } from '@/lib/auth'
import { generateShareCode } from '@/lib/shareCode'
import { safeStr, badRequest } from '@/lib/security'
import SpeechAssignment from '@/models/SpeechAssignment'

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

const ALLOWED_DIFFICULTY = ['easy', 'medium', 'hard']

export async function GET(req: NextRequest) {
  try {
    const authUser = await getAuthUser()
    if (!authUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    await connectDB()
    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status')
    const search = searchParams.get('search')
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '50')))

    const query: Record<string, unknown> = {}
    if (authUser.role === 'creator') query.creatorId = authUser.userId
    else if (authUser.role === 'teacher') query.status = { $in: ['pending_review', 'published'] }
    if (status) query.status = status
    if (search) query.title = { $regex: escapeRegex(search), $options: 'i' }

    const total = await SpeechAssignment.countDocuments(query)
    const assignments = await SpeechAssignment.find(query)
      .populate('creatorId', 'name email')
      .populate('reviewedById', 'name')
      .sort({ updatedAt: -1 })
      .limit(limit)

    return NextResponse.json({ assignments, total })
  } catch (err) {
    console.error('GET /api/speech-assignments error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const authUser = await getAuthUser()
    if (!authUser || !['creator', 'super_admin'].includes(authUser.role)) {
      return badRequest('Only creators can create speech assignments', 403)
    }

    await connectDB()
    const body = await req.json()

    const title = safeStr(body.title, 200)
    const topic = safeStr(body.topic, 500)
    if (!title) return badRequest('Title is required')
    if (!topic) return badRequest('Topic is required')
    const grade = safeStr(body.grade, 20)
    if (!grade) return badRequest('Grade is required')
    if (body.difficulty && !ALLOWED_DIFFICULTY.includes(body.difficulty)) return badRequest('Invalid difficulty')

    let shareCode = generateShareCode()
    for (let i = 0; i < 10; i++) {
      if (!await SpeechAssignment.findOne({ shareCode })) break
      shareCode = generateShareCode()
    }

    const status = ['draft', 'pending_review'].includes(body.status) ? body.status : 'draft'

    const assignment = await SpeechAssignment.create({
      title,
      description: safeStr(body.description, 1000),
      topic,
      instructions: safeStr(body.instructions, 2000),
      grade,
      subject: safeStr(body.subject, 50) || 'English',
      difficulty: body.difficulty || 'easy',
      minDurationSec: Math.max(10, Math.min(600, parseInt(body.minDurationSec) || 30)),
      maxDurationSec: Math.max(20, Math.min(900, parseInt(body.maxDurationSec) || 120)),
      rubric: {
        voiceWeight:      Math.max(0, Math.min(100, parseInt(body?.rubric?.voiceWeight) || 25)),
        pacingWeight:     Math.max(0, Math.min(100, parseInt(body?.rubric?.pacingWeight) || 25)),
        contentWeight:    Math.max(0, Math.min(100, parseInt(body?.rubric?.contentWeight) || 25)),
        confidenceWeight: Math.max(0, Math.min(100, parseInt(body?.rubric?.confidenceWeight) || 25)),
      },
      creatorId: authUser.userId,
      status,
      shareEnabled: false,
      shareCode,
    })

    return NextResponse.json({ success: true, assignment }, { status: 201 })
  } catch (err) {
    console.error('POST /api/speech-assignments error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
