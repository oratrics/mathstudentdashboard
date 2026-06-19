import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/mongodb'
import SpeechAssignment from '@/models/SpeechAssignment'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  try {
    await connectDB()
    const { code } = await params
    const a = await SpeechAssignment.findOne({
      shareCode: code,
      shareEnabled: true,
      status: 'published',
    }).lean()
    if (!a) return NextResponse.json({ error: 'Speech assignment not available' }, { status: 404 })
    return NextResponse.json({ assignment: a })
  } catch (err) {
    console.error('public speech assignment error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
