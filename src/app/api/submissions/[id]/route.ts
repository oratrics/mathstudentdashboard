import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/mongodb'
import { getAuthUser } from '@/lib/auth'
import Submission from '@/models/Submission'
import Worksheet from '@/models/Worksheet'
import '@/models/User'    // register User in case a future populate needs it

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authUser = await getAuthUser()
    if (!authUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    await connectDB()
    const { id } = await params
    const submission = await Submission.findById(id).populate('worksheetId')
    if (!submission) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    if (authUser.role === 'creator') {
      const worksheet = await Worksheet.findById(submission.worksheetId).select('creatorId')
      if (!worksheet || worksheet.creatorId.toString() !== authUser.userId) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
      }
    }

    return NextResponse.json({ submission })
  } catch (err) {
    console.error('GET /api/submissions/[id] error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authUser = await getAuthUser()
    if (!authUser || !['teacher', 'super_admin'].includes(authUser.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    await connectDB()
    const { id } = await params
    await Submission.findByIdAndDelete(id)
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('DELETE /api/submissions/[id] error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
