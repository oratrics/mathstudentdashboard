'use client'

import { useState, useEffect, useRef } from 'react'
import { Mic, Video, AlertCircle, Loader2, Play, Square, Download, Share2, Smile, Eye } from 'lucide-react'
import toast from 'react-hot-toast'
import { SpeechAnalyzer, type RawMetrics } from '@/lib/speechAnalyzer'
import { FaceAnalyzer, type FaceMetrics } from '@/lib/faceAnalyzer'
import SpeechReport from './SpeechReport'
import type { ISpeechMetrics } from '@/models/SpeechSubmission'

interface Assignment {
  _id: string
  title: string
  description?: string
  topic: string
  instructions?: string
  grade: string
  subject: string
  minDurationSec: number
  maxDurationSec: number
}

type Phase = 'enter' | 'permission' | 'preview' | 'recording' | 'transcribing' | 'done'

// Web Speech API types (subset)
interface SRAlt { transcript: string }
interface SRResult { 0: SRAlt; isFinal: boolean; length: number }
interface SREvent { resultIndex: number; results: ArrayLike<SRResult> & { length: number; [i: number]: SRResult } }
interface SR { lang: string; continuous: boolean; interimResults: boolean; onresult: ((e: SREvent) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null; start: () => void; stop: () => void; abort: () => void }
type SRCtor = new () => SR
function getSR(): SRCtor | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor }
  return w.SpeechRecognition || w.webkitSpeechRecognition || null
}

// Silence unused type imports for the inferred types
type _Keep = RawMetrics
void {} as unknown as _Keep

// Compose body-language score from face metrics
function bodyLanguageScore(face: FaceMetrics): number {
  const presence = face.facePresencePercent
  const eyeContact = face.eyeContactPercent
  const smile = Math.min(100, face.smilePercent * 3)            // smiling 33% of the time → full marks
  const movement = Math.min(100, face.headMovementScore * 1.2)  // some movement is good
  // Weight: eye contact 50%, presence 25%, smile 15%, movement 10%
  return Math.round(eyeContact * 0.5 + presence * 0.25 + smile * 0.15 + movement * 0.1)
}

export default function SpeechRecorder({ assignment }: { assignment: Assignment }) {
  const [phase, setPhase] = useState<Phase>('enter')
  const [studentName, setStudentName] = useState('')
  const [hp, setHp] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [submittedId, setSubmittedId] = useState<string | null>(null)
  const [faceReady, setFaceReady] = useState<'idle' | 'loading' | 'ready' | 'failed'>('idle')
  const [faceDetected, setFaceDetected] = useState(false)

  // Live state
  const [elapsed, setElapsed] = useState(0)
  const [liveRms, setLiveRms] = useState(0)
  const [livePitch, setLivePitch] = useState(0)
  const [interim, setInterim] = useState('')
  const [finalTranscript, setFinalTranscript] = useState('')
  const [metrics, setMetrics] = useState<ISpeechMetrics | null>(null)
  const [finalTranscriptFinal, setFinalTranscriptFinal] = useState('')

  const videoRef = useRef<HTMLVideoElement>(null)
  const overlayRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const analyzerRef = useRef<SpeechAnalyzer | null>(null)
  const faceRef = useRef<FaceAnalyzer | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<BlobPart[]>([])
  const srRef = useRef<SR | null>(null)
  const tickerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const startedAtRef = useRef(0)
  const transcriptRef = useRef('')

  useEffect(() => () => { cleanup() }, [])

  // ── Draw face landmark dots on the canvas overlay ──
  function drawLandmarks(lm: { x: number; y: number }[] | null) {
    const canvas = overlayRef.current
    const video = videoRef.current
    if (!canvas || !video) return
    const w = video.clientWidth || video.videoWidth
    const h = video.clientHeight || video.videoHeight
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w; canvas.height = h
    }
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, w, h)
    if (!lm || lm.length === 0) return
    ctx.fillStyle = 'rgba(217, 70, 239, 0.85)'      // fuchsia dots
    for (const p of lm) {
      const x = p.x * w
      const y = p.y * h
      ctx.beginPath()
      ctx.arc(x, y, 1.2, 0, Math.PI * 2)
      ctx.fill()
    }
    // Highlight outline: eyes + mouth contours from a few key indices
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)'
    ctx.lineWidth = 1
    const polyline = (idxs: number[]) => {
      if (idxs.some(i => !lm[i])) return
      ctx.beginPath()
      ctx.moveTo(lm[idxs[0]].x * w, lm[idxs[0]].y * h)
      for (let i = 1; i < idxs.length; i++) ctx.lineTo(lm[idxs[i]].x * w, lm[idxs[i]].y * h)
      ctx.stroke()
    }
    // Face outline (subset of FaceMesh oval)
    polyline([10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109, 10])
    // Lips outer
    polyline([61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291])
    polyline([61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291])
    // Left + right eye
    polyline([33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246, 33])
    polyline([362, 382, 381, 380, 374, 373, 390, 249, 263, 466, 388, 387, 386, 385, 384, 398, 362])
  }

  function cleanup() {
    try { srRef.current?.abort() } catch {}
    try { recorderRef.current?.stop() } catch {}
    try { streamRef.current?.getTracks().forEach(t => t.stop()) } catch {}
    try { analyzerRef.current?.stop() } catch {}
    try { faceRef.current?.stop() } catch {}
    if (tickerRef.current) clearInterval(tickerRef.current)
    tickerRef.current = null
    streamRef.current = null
    srRef.current = null
    analyzerRef.current = null
    faceRef.current = null
    recorderRef.current = null
    audioChunksRef.current = []
  }

  async function requestPermission() {
    setError(null)
    setPhase('permission')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 } },
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play().catch(() => {})
      }
      // Kick off face landmarker load in the background while previewing
      setFaceReady('loading')
      faceRef.current = new FaceAnalyzer()
      faceRef.current.init(videoRef.current!).then(() => setFaceReady('ready')).catch(() => setFaceReady('failed'))
      setPhase('preview')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not access camera / microphone')
      setPhase('enter')
    }
  }

  function startRecording() {
    if (!streamRef.current) return
    setError(null)
    setFinalTranscript(''); transcriptRef.current = ''
    setInterim(''); setMetrics(null); setElapsed(0)

    // ── Audio + voice analyzer ──
    analyzerRef.current = new SpeechAnalyzer()
    analyzerRef.current.start(streamRef.current, {
      onTick: t => { setLiveRms(t.rms); setLivePitch(t.pitchHz); setElapsed(t.durationSec) },
    })

    // ── Face analyzer (if model loaded) — draw landmarks on overlay canvas ──
    if (faceReady === 'ready') {
      faceRef.current?.start({
        onLandmarks: (lm, count) => {
          setFaceDetected(count > 0)
          drawLandmarks(lm)
        },
      })
    }

    // ── Audio-only MediaRecorder for Whisper upload ──
    try {
      const audioTracks = streamRef.current.getAudioTracks()
      if (audioTracks.length > 0) {
        const audioStream = new MediaStream(audioTracks)
        const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
          ? 'audio/webm;codecs=opus'
          : MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : ''
        const rec = mime ? new MediaRecorder(audioStream, { mimeType: mime, audioBitsPerSecond: 96_000 })
                         : new MediaRecorder(audioStream)
        audioChunksRef.current = []
        rec.ondataavailable = e => { if (e.data && e.data.size > 0) audioChunksRef.current.push(e.data) }
        rec.start(1000)
        recorderRef.current = rec
      }
    } catch (err) {
      console.warn('MediaRecorder failed — Whisper fallback to Web Speech only', err)
    }

    // ── Web Speech (live transcript ticker + fallback) ──
    const SR = getSR()
    if (SR) {
      const rec = new SR()
      rec.lang = 'en-US'
      rec.continuous = true
      rec.interimResults = true
      rec.onresult = (e: SREvent) => {
        let live = ''
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i]
          const t = r[0]?.transcript || ''
          if (r.isFinal) {
            transcriptRef.current = (transcriptRef.current ? transcriptRef.current + ' ' : '') + t.trim()
            setFinalTranscript(transcriptRef.current)
          } else {
            live += t
          }
        }
        setInterim(live)
        analyzerRef.current?.setTranscript(transcriptRef.current + ' ' + live)
      }
      rec.onerror = () => {}
      rec.onend = () => {}
      try { rec.start() } catch {}
      srRef.current = rec
    }

    startedAtRef.current = Date.now()
    setPhase('recording')

    tickerRef.current = setInterval(() => {
      const sec = (Date.now() - startedAtRef.current) / 1000
      if (sec >= assignment.maxDurationSec) finishRecording()
    }, 500)
  }

  async function finishRecording() {
    if (phase !== 'recording') return
    if (tickerRef.current) clearInterval(tickerRef.current)
    tickerRef.current = null
    try { srRef.current?.stop() } catch {}
    try { recorderRef.current?.stop() } catch {}

    // Stop voice + face analyzers, collect metrics
    const voice = analyzerRef.current?.stop()
    const face = faceRef.current?.stop() ?? { facePresencePercent: 0, eyeContactPercent: 0, smilePercent: 0, headMovementScore: 0 }
    if (!voice) { setError('Analysis failed'); return }

    // Compose body language score
    const body = bodyLanguageScore(face)
    // Try Whisper for a better transcript than Web Speech
    setPhase('transcribing')
    let transcript = transcriptRef.current
    let transcriptSource: 'whisper' | 'webspeech' = 'webspeech'
    try {
      // Wait one more tick for recorder onstop to flush
      await new Promise(res => setTimeout(res, 250))
      if (audioChunksRef.current.length > 0) {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' })
        const fd = new FormData()
        fd.append('audio', audioBlob, 'speech.webm')
        const r = await fetch('/api/public/transcribe', { method: 'POST', body: fd })
        const data = await r.json()
        if (r.ok && data.transcript) {
          transcript = data.transcript
          transcriptSource = 'whisper'
          transcriptRef.current = transcript
        }
      }
    } catch (err) {
      console.warn('Whisper transcription failed — keeping Web Speech transcript', err)
    }
    setFinalTranscriptFinal(transcript)
    // Update derived voice metrics with the better transcript
    analyzerRef.current = null

    const updatedScores = {
      voice: voice.scores.voice,
      pacing: voice.scores.pacing,
      confidence: voice.scores.confidence,
      bodyLanguage: body,
      overall: Math.round((voice.scores.voice + voice.scores.pacing + voice.scores.confidence + body) / 4),
    }
    const merged: ISpeechMetrics = {
      ...voice,
      facePresencePercent: face.facePresencePercent,
      eyeContactPercent: face.eyeContactPercent,
      smilePercent: face.smilePercent,
      headMovementScore: face.headMovementScore,
      scores: updatedScores,
      transcriptSource,
    }
    setMetrics(merged)
    setPhase('done')
    try { streamRef.current?.getTracks().forEach(t => t.stop()) } catch {}
  }

  async function submit() {
    if (!metrics) return
    if (elapsed < assignment.minDurationSec) {
      toast.error(`Speech must be at least ${assignment.minDurationSec}s — yours was ${Math.round(elapsed)}s.`)
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch('/api/public/speech-submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assignmentId: assignment._id,
          studentName,
          transcript: finalTranscriptFinal || transcriptRef.current,
          metrics,
          _hp: hp,
        }),
      })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error || 'Could not submit'); return }
      setSubmittedId(String(data.submission?._id || ''))
      toast.success('✨ Your speech report is saved!')
    } finally { setSubmitting(false) }
  }

  function handleDownloadReport() {
    document.body.classList.add('printing-report')
    setTimeout(() => {
      window.print()
      setTimeout(() => document.body.classList.remove('printing-report'), 200)
    }, 50)
  }

  // ── Phase 1: name + topic ──
  if (phase === 'enter') {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-fuchsia-50 to-indigo-50">
        <div className="w-full max-w-lg">
          <div className="card p-8 text-center mb-5">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-fuchsia-500 to-purple-600 flex items-center justify-center mx-auto mb-4 shadow-lg">
              <Mic className="w-8 h-8 text-white" />
            </div>
            <div className="text-xs font-bold uppercase tracking-widest text-fuchsia-600 mb-1">Oratrics Speech Practice</div>
            <h1 className="text-2xl font-extrabold text-gray-900 mb-1">{assignment.title}</h1>
            <p className="text-gray-500 text-sm mb-4">Grade {assignment.grade} • {assignment.subject}</p>
            <div className="bg-fuchsia-50 border-2 border-fuchsia-200 rounded-xl p-4 text-left">
              <div className="text-xs font-bold text-fuchsia-700 uppercase mb-1">Today&apos;s Topic</div>
              <div className="text-base font-bold text-gray-900">{assignment.topic}</div>
            </div>
            {assignment.instructions && <p className="text-sm text-gray-600 mt-3">{assignment.instructions}</p>}
            <div className="flex justify-center gap-2 mt-4 flex-wrap">
              <span className="badge badge-blue">Min {assignment.minDurationSec}s</span>
              <span className="badge badge-purple">Max {assignment.maxDurationSec}s</span>
              <span className="badge badge-green">🎤 Camera + Mic</span>
            </div>
          </div>
          <div className="card p-6">
            <h2 className="font-bold text-gray-900 mb-4 text-center">Enter your name to begin 🎯</h2>
            <input type="text" autoFocus
              className="input-field text-center text-base font-semibold mb-4"
              placeholder="Your name *"
              value={studentName} onChange={e => setStudentName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && studentName.trim() && requestPermission()} />
            <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true"
              name="company" value={hp} onChange={e => setHp(e.target.value)}
              style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, opacity: 0 }} />
            <button onClick={requestPermission} disabled={!studentName.trim()}
              className="btn-primary w-full py-3.5 text-base flex items-center justify-center gap-2 disabled:opacity-50">
              <Video className="w-4 h-4" /> Allow Camera &amp; Mic
            </button>
            {error && (
              <div className="mt-3 text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2 flex items-start gap-2">
                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />{error}
              </div>
            )}
            <p className="text-[11px] text-gray-400 text-center mt-3">
              Video stays on your device. Only the report is sent to your teacher.
            </p>
          </div>
        </div>
      </div>
    )
  }

  if (phase === 'permission') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-fuchsia-50 to-indigo-50">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-fuchsia-500 animate-spin mx-auto mb-4" />
          <p className="font-bold text-gray-700">Waiting for camera & mic permission…</p>
        </div>
      </div>
    )
  }

  if (phase === 'transcribing') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-fuchsia-50 to-indigo-50">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-fuchsia-500 animate-spin mx-auto mb-4" />
          <p className="font-bold text-gray-700">Transcribing your speech with Whisper…</p>
          <p className="text-xs text-gray-400 mt-1">This usually takes 3–8 seconds.</p>
        </div>
      </div>
    )
  }

  // ── Recording UI ──
  if (phase === 'preview' || phase === 'recording') {
    const recording = phase === 'recording'
    const pctTime = Math.min(100, (elapsed / assignment.maxDurationSec) * 100)
    return (
      <div className="min-h-screen bg-gray-900 text-white">
        <div className="max-w-3xl mx-auto p-4">
          <div className="mb-3 flex items-center gap-3">
            <Mic className="w-5 h-5 text-fuchsia-400" />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-bold truncate">{assignment.title}</div>
              <div className="text-xs text-fuchsia-300 truncate">{assignment.topic}</div>
            </div>
            {recording && (
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                <span className="text-sm font-mono font-bold">{Math.floor(elapsed)}s / {assignment.maxDurationSec}s</span>
              </div>
            )}
          </div>

          {/* Face landmarker status (preview only) */}
          {!recording && (
            <div className="mb-3 flex items-center gap-2 text-xs bg-white/10 backdrop-blur rounded-lg px-3 py-2">
              {faceReady === 'loading' && <><Loader2 className="w-3.5 h-3.5 animate-spin text-fuchsia-300" /> <span>Loading face analysis…</span></>}
              {faceReady === 'ready' && <><Eye className="w-3.5 h-3.5 text-green-400" /> <span className="text-green-300">Face analysis ready — eye contact + smile detection on.</span></>}
              {faceReady === 'failed' && <><AlertCircle className="w-3.5 h-3.5 text-amber-400" /> <span className="text-amber-300">Face analysis unavailable — voice metrics still work.</span></>}
            </div>
          )}

          <div className="relative rounded-2xl overflow-hidden bg-black mb-4 aspect-video shadow-2xl">
            <video ref={videoRef} autoPlay playsInline muted
              className="w-full h-full object-cover" style={{ transform: 'scaleX(-1)' }} />
            {/* Face landmark overlay (mirrored to match the video) */}
            <canvas ref={overlayRef}
              className="absolute inset-0 w-full h-full pointer-events-none"
              style={{ transform: 'scaleX(-1)' }} />
            {/* Face status pill */}
            {recording && faceReady === 'ready' && (
              <div className="absolute top-3 left-1/2 -translate-x-1/2 bg-black/60 backdrop-blur rounded-full px-3 py-1 text-xs font-bold flex items-center gap-1.5">
                <span className={`w-1.5 h-1.5 rounded-full ${faceDetected ? 'bg-green-400 animate-pulse' : 'bg-amber-400'}`} />
                <span className={faceDetected ? 'text-green-300' : 'text-amber-300'}>
                  {faceDetected ? 'FACE TRACKED' : 'NO FACE'}
                </span>
              </div>
            )}
            {recording && (
              <>
                <div className="absolute top-3 left-3 bg-black/60 backdrop-blur rounded-xl px-3 py-2 flex items-center gap-2">
                  <span className="text-xs font-bold text-gray-300">VOL</span>
                  <div className="w-24 h-2 bg-white/20 rounded-full overflow-hidden">
                    <div className="h-full bg-fuchsia-400 transition-all" style={{ width: `${Math.min(100, liveRms * 250)}%` }} />
                  </div>
                </div>
                <div className="absolute top-3 right-3 bg-black/60 backdrop-blur rounded-xl px-3 py-2 text-xs">
                  <span className="text-gray-300">PITCH</span>{' '}
                  <strong className="text-fuchsia-300">{livePitch > 0 ? `${Math.round(livePitch)} Hz` : '—'}</strong>
                </div>
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20">
                  <div className="h-full bg-fuchsia-500 transition-all" style={{ width: `${pctTime}%` }} />
                </div>
                {(finalTranscript || interim) && (
                  <div className="absolute bottom-4 left-3 right-3 bg-black/60 backdrop-blur rounded-xl px-3 py-2 text-xs leading-snug max-h-16 overflow-hidden">
                    <span className="text-gray-300">{finalTranscript}</span>
                    {interim && <span className="text-gray-500 italic"> {interim}</span>}
                  </div>
                )}
              </>
            )}
          </div>

          {phase === 'preview' && (
            <div className="flex gap-3">
              <button onClick={() => { cleanup(); setPhase('enter') }}
                className="flex-1 py-3.5 rounded-xl font-bold border-2 border-white/20 hover:bg-white/10">
                Cancel
              </button>
              <button onClick={startRecording}
                className="flex-1 py-3.5 rounded-xl font-bold bg-gradient-to-r from-fuchsia-500 to-purple-600 flex items-center justify-center gap-2 shadow-lg">
                <Play className="w-4 h-4" /> Start Recording
              </button>
            </div>
          )}
          {phase === 'recording' && (
            <button onClick={finishRecording}
              className="w-full py-3.5 rounded-xl font-bold bg-gradient-to-r from-red-500 to-red-700 flex items-center justify-center gap-2 shadow-lg">
              <Square className="w-4 h-4" /> Stop &amp; See Report
            </button>
          )}
        </div>
      </div>
    )
  }

  // ── Report ──
  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        {metrics && (
          <SpeechReport
            metrics={metrics}
            transcript={finalTranscriptFinal || transcriptRef.current}
            studentName={studentName}
            topic={assignment.topic}
            date={new Date()}
          />
        )}

        <div className="grid grid-cols-3 gap-2 mt-5 no-print">
          {submittedId ? (
            <>
              <button onClick={() => { cleanup(); setPhase('enter'); setMetrics(null); setSubmittedId(null) }}
                className="py-3 border-2 border-gray-200 rounded-xl font-semibold text-gray-700 hover:border-indigo-300 text-sm">
                Try Again
              </button>
              <button onClick={handleDownloadReport}
                className="py-3 border-2 border-indigo-200 bg-indigo-50 rounded-xl font-semibold text-indigo-700 text-sm flex items-center justify-center gap-1">
                <Download className="w-4 h-4" /> PDF
              </button>
              <button onClick={() => navigator.clipboard.writeText(window.location.href)
                  .then(() => toast.success('Link copied!'))}
                className="btn-primary py-3 text-sm flex items-center justify-center gap-1">
                <Share2 className="w-4 h-4" /> Share
              </button>
            </>
          ) : (
            <>
              <button onClick={() => { setMetrics(null); cleanup(); setPhase('enter') }}
                className="py-3 border-2 border-gray-200 rounded-xl font-semibold text-gray-700 text-sm">
                Retry
              </button>
              <button onClick={handleDownloadReport}
                className="py-3 border-2 border-indigo-200 bg-indigo-50 rounded-xl font-semibold text-indigo-700 text-sm flex items-center justify-center gap-1">
                <Download className="w-4 h-4" /> PDF
              </button>
              <button onClick={submit} disabled={submitting}
                className="btn-primary py-3 text-sm flex items-center justify-center gap-1 disabled:opacity-50">
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                Save to Teacher
              </button>
            </>
          )}
        </div>

        {/* Tiny footer about transcript source */}
        {metrics?.transcriptSource && (
          <p className="text-center text-[11px] text-gray-400 mt-3 no-print flex items-center justify-center gap-1.5">
            <Smile className="w-3 h-3" />
            Transcript powered by <strong>{metrics.transcriptSource === 'whisper' ? 'OpenAI Whisper' : 'Browser Speech'}</strong>
          </p>
        )}
      </div>
    </div>
  )
}
