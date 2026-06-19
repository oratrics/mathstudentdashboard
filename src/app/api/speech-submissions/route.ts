import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/mongodb'
import { getAuthUser } from '@/lib/auth'
import SpeechSubmission from '@/models/SpeechSubmission'
import SpeechAssignment from '@/models/SpeechAssignment'

export async function GET(req: NextRequest) {
  try {
    const authUser = await getAuthUser()
    if (!authUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    await connectDB()
    const { searchParams } = new URL(req.url)
    const assignmentId = searchParams.get('assignmentId')
    const limit = Math.min(200, Math.max(1, parseInt(searchParams.get('limit') || '50')))

    const query: Record<string, unknown> = {}
    if (authUser.role === 'creator') {
      const owned = await SpeechAssignment.find({ creatorId: authUser.userId }).distinct('_id')
      query.assignmentId = { $in: owned }
    }
    if (assignmentId) {
      if (query.assignmentId) {
        query.assignmentId = (query.assignmentId as { $in: unknown[] }).$in.includes(assignmentId)
          ? assignmentId : '__none__'
      } else query.assignmentId = assignmentId
    }

    const total = await SpeechSubmission.countDocuments(query)
    const submissions = await SpeechSubmission.find(query)
      .populate('assignmentId', 'title topic grade subject rubric')
      .sort({ submittedAt: -1 })
      .limit(limit)

    return NextResponse.json({ submissions, total })
  } catch (err) {
    console.error('GET /api/speech-submissions error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
