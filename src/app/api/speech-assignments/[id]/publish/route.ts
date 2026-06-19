import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/mongodb'
import { getAuthUser } from '@/lib/auth'
import { isValidObjectId, badRequest, safeStr } from '@/lib/security'
import SpeechAssignment from '@/models/SpeechAssignment'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authUser = await getAuthUser()
    if (!authUser || !['teacher', 'super_admin'].includes(authUser.role)) {
      return badRequest('Only teachers can publish', 403)
    }
    await connectDB()
    const { id } = await params
    if (!isValidObjectId(id)) return badRequest('Invalid id')
    const a = await SpeechAssignment.findById(id)
    if (!a) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    if (a.status !== 'pending_review' && a.status !== 'published') {
      return badRequest('Assignment must be submitted for review first')
    }

    const body = await req.json().catch(() => ({}))
    const updated = await SpeechAssignment.findByIdAndUpdate(id, {
      status: 'published',
      shareEnabled: true,
      reviewedById: authUser.userId,
      reviewedAt: new Date(),
      reviewNotes: safeStr(body.reviewNotes, 1000),
    }, { new: true })

    return NextResponse.json({ success: true, assignment: updated })
  } catch (err) {
    console.error('publish error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authUser = await getAuthUser()
    if (!authUser || !['teacher', 'super_admin'].includes(authUser.role)) {
      return badRequest('Only teachers can unpublish', 403)
    }
    await connectDB()
    const { id } = await params
    if (!isValidObjectId(id)) return badRequest('Invalid id')
    const updated = await SpeechAssignment.findByIdAndUpdate(id, {
      status: 'pending_review',
      shareEnabled: false,
      reviewedById: undefined,
      reviewedAt: undefined,
    }, { new: true })
    if (!updated) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ success: true, assignment: updated })
  } catch (err) {
    console.error('unpublish error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
