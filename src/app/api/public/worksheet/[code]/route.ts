import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/mongodb'
import Worksheet from '@/models/Worksheet'
import type { IQuestion, IOverlayField, IOverlayPage } from '@/models/Worksheet'

// Strip correctAnswer / compareAnswer so students can't read answers from network tab.
function stripAnswers(doc: Record<string, unknown>): Record<string, unknown> {
  const w = { ...doc }
  if (Array.isArray(w.questions)) {
    w.questions = (w.questions as IQuestion[]).map(q => {
      const { correctAnswer: _ca, compareAnswer: _cmp, ...rest } = q
      void _ca; void _cmp
      return rest as IQuestion
    })
  }
  if (Array.isArray(w.overlayPages)) {
    w.overlayPages = (w.overlayPages as IOverlayPage[]).map(pg => ({
      ...pg,
      fields: pg.fields.map(f => {
        const { correctAnswer: _ca, ...rest } = f
        void _ca
        return rest as IOverlayField
      }),
    }))
  }
  if (Array.isArray(w.overlayFields)) {
    w.overlayFields = (w.overlayFields as IOverlayField[]).map(f => {
      const { correctAnswer: _ca, ...rest } = f
      void _ca
      return rest as IOverlayField
    })
  }
  return w
}

// Public endpoint — no auth required
export async function GET(_req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  try {
    await connectDB()
    const { code } = await params
    const worksheet = await Worksheet.findOne({
      shareCode: code,
      shareEnabled: true,
      status: 'published',
    }).lean()

    if (!worksheet) {
      return NextResponse.json({ error: 'Worksheet not found or not available' }, { status: 404 })
    }

    return NextResponse.json({ worksheet: stripAnswers(worksheet as unknown as Record<string, unknown>) })
  } catch (err) {
    console.error('public worksheet error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
