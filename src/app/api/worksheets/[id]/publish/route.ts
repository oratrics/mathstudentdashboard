import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/mongodb'
import { getAuthUser } from '@/lib/auth'
import Worksheet from '@/models/Worksheet'
import '@/models/User'    // register User for populate('creatorId' / 'reviewedById')

// Teacher (or super_admin) publishes a worksheet after review.
// Once published, ALL teachers can see the share link.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authUser = await getAuthUser()
    if (!authUser || !['teacher', 'super_admin'].includes(authUser.role)) {
      return NextResponse.json({ error: 'Only teachers can publish worksheets' }, { status: 403 })
    }

    await connectDB()
    const { id } = await params
    const worksheet = await Worksheet.findById(id)
    if (!worksheet) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    if (worksheet.status !== 'pending_review' && worksheet.status !== 'published') {
      return NextResponse.json(
        { error: 'Worksheet must be submitted for review before publishing' },
        { status: 400 }
      )
    }

    const body = await req.json().catch(() => ({}))
    const updated = await Worksheet.findByIdAndUpdate(
      id,
      {
        status: 'published',
        shareEnabled: true,
        reviewedById: authUser.userId,
        reviewedAt: new Date(),
        reviewNotes: body.reviewNotes,
      },
      { new: true }
    ).populate('creatorId', 'name email').populate('reviewedById', 'name')

    return NextResponse.json({ success: true, worksheet: updated })
  } catch (err) {
    console.error('POST /api/worksheets/[id]/publish error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// Teacher (or super_admin) un-publishes — sends back to pending_review.
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authUser = await getAuthUser()
    if (!authUser || !['teacher', 'super_admin'].includes(authUser.role)) {
      return NextResponse.json({ error: 'Only teachers can unpublish worksheets' }, { status: 403 })
    }

    await connectDB()
    const { id } = await params
    const worksheet = await Worksheet.findById(id)
    if (!worksheet) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const updated = await Worksheet.findByIdAndUpdate(
      id,
      {
        status: 'pending_review',
        shareEnabled: false,
        reviewedById: undefined,
        reviewedAt: undefined,
      },
      { new: true }
    )
    return NextResponse.json({ success: true, worksheet: updated })
  } catch (err) {
    console.error('DELETE /api/worksheets/[id]/publish error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
