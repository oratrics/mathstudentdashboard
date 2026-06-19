import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/mongodb'
import { getAuthUser } from '@/lib/auth'
import Worksheet from '@/models/Worksheet'

// Creator submits a draft for teacher review.
export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authUser = await getAuthUser()
    if (!authUser || !['creator', 'super_admin'].includes(authUser.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    await connectDB()
    const { id } = await params
    const worksheet = await Worksheet.findById(id)
    if (!worksheet) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    if (authUser.role === 'creator' && worksheet.creatorId.toString() !== authUser.userId) {
      return NextResponse.json({ error: 'Only the creator can submit for review' }, { status: 403 })
    }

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
    console.error('submit-for-review error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
