import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/mongodb'
import { getAuthUser } from '@/lib/auth'
import Submission from '@/models/Submission'
import Worksheet from '@/models/Worksheet'
import '@/models/User'    // register User in case a future populate needs it

export async function GET(req: NextRequest) {
  try {
    const authUser = await getAuthUser()
    if (!authUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    await connectDB()
    const { searchParams } = new URL(req.url)
    const worksheetId = searchParams.get('worksheetId')
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'))
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20')))

    const query: Record<string, unknown> = {}

    if (authUser.role === 'creator') {
      // Creator sees submissions only for their worksheets
      const ownedIds = await Worksheet.find({ creatorId: authUser.userId }).distinct('_id')
      query.worksheetId = { $in: ownedIds }
    }
    // teacher & super_admin see all

    if (worksheetId) {
      // Scope further to that worksheet (still subject to creator's owned set above)
      if (query.worksheetId) {
        query.worksheetId = (query.worksheetId as { $in: unknown[] }).$in.includes(worksheetId)
          ? worksheetId
          : '__none__'
      } else {
        query.worksheetId = worksheetId
      }
    }

    const total = await Submission.countDocuments(query)
    const submissions = await Submission.find(query)
      .populate('worksheetId', 'title grade subject totalPoints')
      .sort({ submittedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)

    return NextResponse.json({ submissions, total, page, totalPages: Math.ceil(total / limit) })
  } catch (err) {
    console.error('GET /api/submissions error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
