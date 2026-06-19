import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/mongodb'
import SpeechAssignment from '@/models/SpeechAssignment'
import SpeechSubmission from '@/models/SpeechSubmission'
import { hit, clientIp, tooManyResponse } from '@/lib/rateLimit'
import { isValidObjectId, detectBot, safeStr, badRequest } from '@/lib/security'

const NAME_MAX = 80
const EMAIL_MAX = 200
const TRANSCRIPT_MAX = 20_000      // ~3-4k words
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function num(v: unknown, def = 0): number {
  const n = typeof v === 'number' ? v : parseFloat(String(v))
  return Number.isFinite(n) ? n : def
}
function clamp(n: number, lo: number, hi: number) { return Math.max(lo, Math.min(hi, n)) }

export async function POST(req: NextRequest) {
  try {
    const ip = clientIp(req)
    const minute = hit(ip, { store: 'speech-submit:minute', windowMs: 60_000, max: 3 })
    if (!minute.ok) return tooManyResponse(minute.retryAfter, 'Too many submissions — wait a moment.')
    const hour = hit(ip, { store: 'speech-submit:hour', windowMs: 60 * 60_000, max: 15 })
    if (!hour.ok) return tooManyResponse(hour.retryAfter, 'You have submitted a lot today — try again later.')

    await connectDB()
    const body = await req.json()

    if (!isValidObjectId(body.assignmentId)) return badRequest('Invalid assignment id')
    const botReason = detectBot({ _hp: body._hp, timeTaken: body?.metrics?.durationSec }, 5)
    if (botReason) return badRequest('Submission rejected. Please retry from the practice page.')

    const studentName = safeStr(body.studentName, NAME_MAX)
    const studentEmail = safeStr(body.studentEmail, EMAIL_MAX)
    if (!studentName) return badRequest('Name is required')
    if (studentEmail && !EMAIL_RE.test(studentEmail)) return badRequest('Invalid email')

    const dup = hit(`${ip}|${body.assignmentId}`, { store: 'speech-submit:dup', windowMs: 30_000, max: 1 })
    if (!dup.ok) return tooManyResponse(dup.retryAfter, 'You just submitted this practice — wait a few seconds.')

    const assignment = await SpeechAssignment.findOne({
      _id: body.assignmentId,
      shareEnabled: true,
      status: 'published',
    })
    if (!assignment) return NextResponse.json({ error: 'Assignment not available' }, { status: 404 })

    const m = body.metrics || {}
    const transcript = safeStr(body.transcript, TRANSCRIPT_MAX)

    const metrics = {
      durationSec:     clamp(num(m.durationSec), 0, 900),
      volumeAvg:       clamp(num(m.volumeAvg), 0, 1),
      volumePeak:      clamp(num(m.volumePeak), 0, 1),
      volumeMin:       clamp(num(m.volumeMin), 0, 1),
      silencePercent:  clamp(num(m.silencePercent), 0, 100),
      wordCount:       clamp(num(m.wordCount), 0, 5000),
      wordsPerMinute:  clamp(num(m.wordsPerMinute), 0, 500),
      pauseCount:      clamp(num(m.pauseCount), 0, 1000),
      longestPauseSec: clamp(num(m.longestPauseSec), 0, 900),
      pitchAvgHz:      clamp(num(m.pitchAvgHz), 0, 2000),
      pitchMinHz:      clamp(num(m.pitchMinHz), 0, 2000),
      pitchMaxHz:      clamp(num(m.pitchMaxHz), 0, 2000),
      pitchStdDev:     clamp(num(m.pitchStdDev), 0, 1000),
      fillerCount:     clamp(num(m.fillerCount), 0, 500),
      fillerWords:     Array.isArray(m.fillerWords) ? m.fillerWords.slice(0, 100).map((w: unknown) => safeStr(w, 30)) : [],
      facePresencePercent: clamp(num(m.facePresencePercent), 0, 100),
      eyeContactPercent:   clamp(num(m.eyeContactPercent), 0, 100),
      smilePercent:        clamp(num(m.smilePercent), 0, 100),
      headMovementScore:   clamp(num(m.headMovementScore), 0, 100),
      transcriptSource: m.transcriptSource === 'whisper' ? 'whisper' as const : 'webspeech' as const,
      scores: {
        voice:        clamp(num(m?.scores?.voice), 0, 100),
        pacing:       clamp(num(m?.scores?.pacing), 0, 100),
        confidence:   clamp(num(m?.scores?.confidence), 0, 100),
        bodyLanguage: clamp(num(m?.scores?.bodyLanguage), 0, 100),
        overall:      clamp(num(m?.scores?.overall), 0, 100),
      },
    }

    const submission = await SpeechSubmission.create({
      assignmentId: assignment._id,
      studentName,
      studentEmail,
      transcript,
      metrics,
      audioUrl: typeof body.audioUrl === 'string' ? body.audioUrl : undefined,
      thumbnailUrl: typeof body.thumbnailUrl === 'string' ? body.thumbnailUrl : undefined,
      submittedAt: new Date(),
    })

    return NextResponse.json({
      success: true,
      submission: { _id: submission._id, scores: metrics.scores },
    })
  } catch (err) {
    console.error('speech submit error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
