import { NextRequest, NextResponse } from 'next/server'
import { hit, clientIp, tooManyResponse } from '@/lib/rateLimit'
import { badRequest } from '@/lib/security'

export const maxDuration = 60

const MAX_AUDIO_BYTES = 25 * 1024 * 1024   // OpenAI limit is 25MB
const ALLOWED_MIME = new Set([
  'audio/webm', 'audio/ogg', 'audio/mp3', 'audio/mpeg', 'audio/wav', 'audio/mp4', 'audio/x-m4a', 'video/webm',
])

/**
 * POST /api/public/transcribe
 *   multipart/form-data with 'audio' file
 *   returns { transcript: string, source: 'whisper' | 'fallback' }
 *
 * Uses OpenAI Whisper API if OPENAI_API_KEY is set. Otherwise returns a 503
 * with an explanatory message so the client can fall back to its Web Speech
 * transcript.
 */
export async function POST(req: NextRequest) {
  try {
    const ip = clientIp(req)
    const minute = hit(ip, { store: 'transcribe:minute', windowMs: 60_000, max: 5 })
    if (!minute.ok) return tooManyResponse(minute.retryAfter, 'Too many transcribe requests — wait a moment.')
    const hour = hit(ip, { store: 'transcribe:hour', windowMs: 60 * 60_000, max: 30 })
    if (!hour.ok) return tooManyResponse(hour.retryAfter, 'Transcribe quota hit for the hour.')

    const apiKey = process.env.OPENAI_API_KEY
    if (!apiKey) {
      return NextResponse.json({
        error: 'Whisper transcription not configured',
        fallback: 'webspeech',
      }, { status: 503 })
    }

    const form = await req.formData()
    const file = form.get('audio') as File | null
    if (!file) return badRequest('No audio uploaded')
    if (!file.size) return badRequest('Empty audio file')
    if (file.size > MAX_AUDIO_BYTES) return badRequest('Audio file is larger than 25MB')
    if (file.type && !ALLOWED_MIME.has(file.type)) {
      return badRequest(`Unsupported audio type: ${file.type}`)
    }

    const language = (form.get('language') as string) || 'en'

    const upstreamForm = new FormData()
    upstreamForm.append('file', file, file.name || 'speech.webm')
    upstreamForm.append('model', 'whisper-1')
    upstreamForm.append('language', language.slice(0, 5))
    upstreamForm.append('response_format', 'json')
    upstreamForm.append('temperature', '0')

    const r = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: upstreamForm,
    })

    if (!r.ok) {
      const text = await r.text()
      console.error('Whisper error', r.status, text)
      return NextResponse.json({
        error: `Whisper transcription failed (${r.status})`,
        fallback: 'webspeech',
      }, { status: 502 })
    }
    const data = await r.json() as { text?: string }
    return NextResponse.json({
      transcript: String(data.text || '').trim(),
      source: 'whisper',
    })
  } catch (err) {
    console.error('transcribe error:', err)
    return NextResponse.json({
      error: 'Transcription error',
      fallback: 'webspeech',
    }, { status: 500 })
  }
}
