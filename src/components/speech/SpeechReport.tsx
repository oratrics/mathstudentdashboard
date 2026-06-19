'use client'

import { Award, Trophy, Mic, Zap, Volume2, Music, Clock, AlertCircle, CheckCircle2, Activity, FileText } from 'lucide-react'
import type { ISpeechMetrics } from '@/models/SpeechSubmission'

// Highlight filler words inside the transcript with a red underline.
const FILLER_HIGHLIGHT = /\b(um+|uh+|hmm+|er+|ah+|like|you know|so basically|i mean|sort of|kind of)\b/gi
function renderTranscript(text: string): React.ReactNode[] {
  if (!text) return []
  const out: React.ReactNode[] = []
  let last = 0
  let idx = 0
  let m: RegExpExecArray | null
  const re = new RegExp(FILLER_HIGHLIGHT.source, 'gi')
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index))
    out.push(
      <mark key={idx++} className="bg-red-100 text-red-700 font-semibold rounded px-0.5 not-italic" title="filler word">
        {m[0]}
      </mark>
    )
    last = m.index + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

interface Props {
  metrics: ISpeechMetrics
  transcript: string
  studentName: string
  topic: string
  date?: Date | string
}

function gradeFromScore(score: number) {
  if (score >= 90) return { label: 'Outstanding! 🏆', grade: 'A+', color: '#F59E0B', emoji: '🏆' }
  if (score >= 80) return { label: 'Excellent! 🌟',  grade: 'A',  color: '#10B981', emoji: '🌟' }
  if (score >= 70) return { label: 'Great Job! 👏', grade: 'B+', color: '#3B82F6', emoji: '👏' }
  if (score >= 60) return { label: 'Good Effort 👍', grade: 'B',  color: '#6366F1', emoji: '👍' }
  if (score >= 45) return { label: 'Keep Practicing 💪', grade: 'C', color: '#8B5CF6', emoji: '💪' }
  return { label: 'Try Again 📚', grade: 'D', color: '#EF4444', emoji: '📚' }
}

export default function SpeechReport({ metrics, transcript, studentName, topic, date }: Props) {
  const overall = metrics.scores.overall
  const info = gradeFromScore(overall)
  const dateStr = date ? new Date(date).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' }) : ''

  return (
    <div className="space-y-4 report-print-area">
      {/* ── Header card with overall grade ── */}
      <div className="card overflow-hidden border-2" style={{ borderColor: info.color }}>
        <div className="p-6 text-center"
          style={{ background: `linear-gradient(135deg, ${info.color}15 0%, ${info.color}05 100%)` }}>
          <div className="flex items-center justify-center gap-2 mb-1">
            <Award className="w-5 h-5" style={{ color: info.color }} />
            <span className="text-xs font-bold uppercase tracking-widest" style={{ color: info.color }}>
              Oratrics — Speech Practice Report
            </span>
          </div>
          <div className="text-5xl mb-2">{info.emoji}</div>
          <h1 className="text-2xl font-extrabold text-gray-900">{info.label}</h1>
          <p className="text-gray-500 text-sm mt-1">{studentName}</p>
          {dateStr && <p className="text-xs text-gray-400">{dateStr}</p>}
        </div>

        {/* Score ring */}
        <div className="p-6 text-center border-t" style={{ borderColor: `${info.color}30` }}>
          <div className="relative inline-flex items-center justify-center">
            <svg className="w-36 h-36 -rotate-90" viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="50" fill="none" stroke="#f3f4f6" strokeWidth="10" />
              <circle cx="60" cy="60" r="50" fill="none" stroke={info.color} strokeWidth="10"
                strokeDasharray={`${2 * Math.PI * 50}`}
                strokeDashoffset={`${2 * Math.PI * 50 * (1 - overall / 100)}`}
                strokeLinecap="round" />
            </svg>
            <div className="absolute text-center">
              <div className="text-3xl font-extrabold text-gray-900">{overall}%</div>
              <div className="text-xs text-gray-500">overall</div>
            </div>
          </div>
          <div className="mt-3 inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-bold text-white"
            style={{ backgroundColor: info.color }}>
            <Trophy className="w-4 h-4" /> Grade {info.grade}
          </div>
          <p className="text-sm text-gray-600 mt-3 max-w-md mx-auto">
            <strong>Topic:</strong> {topic}
          </p>
        </div>
      </div>

      {/* ── Sub-scores ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <ScoreCard
          icon={<Volume2 className="w-5 h-5" />}
          label="Voice" value={metrics.scores.voice}
          hint="Volume & dynamic range" color="text-fuchsia-600 bg-fuchsia-50"
        />
        <ScoreCard
          icon={<Activity className="w-5 h-5" />}
          label="Pacing" value={metrics.scores.pacing}
          hint="Speaking rate & pauses" color="text-blue-600 bg-blue-50"
        />
        <ScoreCard
          icon={<CheckCircle2 className="w-5 h-5" />}
          label="Confidence" value={metrics.scores.confidence}
          hint="Filler-word avoidance" color="text-green-600 bg-green-50"
        />
        <ScoreCard
          icon={<Activity className="w-5 h-5" />}
          label="Body Lang." value={metrics.scores.bodyLanguage ?? 0}
          hint="Eye contact & expression" color="text-rose-600 bg-rose-50"
        />
      </div>

      {/* ── Face metrics (from MediaPipe Face Landmarker) ── */}
      {((metrics.facePresencePercent ?? 0) > 0 || (metrics.eyeContactPercent ?? 0) > 0) && (
        <div className="card p-5">
          <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
            👀 Body Language
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Metric icon={<span>🎥</span>} label="On camera"  value={`${metrics.facePresencePercent ?? 0}%`}
              hint={(metrics.facePresencePercent ?? 0) < 80 ? 'often out of frame' : 'good'} />
            <Metric icon={<span>👁️</span>} label="Eye contact" value={`${metrics.eyeContactPercent ?? 0}%`}
              hint={(metrics.eyeContactPercent ?? 0) < 50 ? 'look at the camera' : 'great focus'} />
            <Metric icon={<span>😊</span>} label="Smiling"     value={`${metrics.smilePercent ?? 0}%`}
              hint={(metrics.smilePercent ?? 0) < 10 ? 'try to smile more' : 'warm'} />
            <Metric icon={<span>↕️</span>} label="Liveliness"  value={metrics.headMovementScore ?? 0}
              hint={(metrics.headMovementScore ?? 0) < 15 ? 'a bit stiff' : (metrics.headMovementScore ?? 0) > 70 ? 'very dynamic' : 'natural'} />
          </div>
        </div>
      )}

      {/* ── Transcript (prominent, before detailed metrics) ── */}
      <TranscriptCard transcript={transcript} metrics={metrics} />

      {/* ── Detailed metrics ── */}
      <div className="card p-5">
        <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
          <Activity className="w-4 h-4 text-indigo-500" /> Detailed Metrics
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <Metric icon={<Clock className="w-4 h-4 text-gray-500" />}
            label="Duration"      value={`${metrics.durationSec.toFixed(1)} s`} />
          <Metric icon={<Mic className="w-4 h-4 text-fuchsia-500" />}
            label="Words spoken"   value={metrics.wordCount} />
          <Metric icon={<Zap className="w-4 h-4 text-amber-500" />}
            label="Words / min"   value={metrics.wordsPerMinute || '—'} />
          <Metric icon={<Music className="w-4 h-4 text-purple-500" />}
            label="Pitch range"   value={metrics.pitchAvgHz ? `${metrics.pitchMinHz}–${metrics.pitchMaxHz} Hz` : '—'} />
          <Metric icon={<Music className="w-4 h-4 text-indigo-500" />}
            label="Pitch variance" value={metrics.pitchStdDev ? `${metrics.pitchStdDev} Hz` : '—'}
            hint={metrics.pitchStdDev < 20 ? 'a bit monotone' : metrics.pitchStdDev > 60 ? 'very dynamic' : 'natural'} />
          <Metric icon={<Volume2 className="w-4 h-4 text-pink-500" />}
            label="Volume (avg)" value={`${Math.round(metrics.volumeAvg * 100)} / 100`} />
          <Metric icon={<Activity className="w-4 h-4 text-blue-500" />}
            label="Silence"       value={`${metrics.silencePercent.toFixed(0)}%`}
            hint={metrics.silencePercent > 30 ? 'too quiet' : 'OK'} />
          <Metric icon={<Clock className="w-4 h-4 text-orange-500" />}
            label="Pauses"        value={metrics.pauseCount} />
          <Metric icon={<AlertCircle className="w-4 h-4 text-red-500" />}
            label="Filler words"  value={metrics.fillerCount}
            hint={metrics.fillerWords.slice(0, 4).join(', ') || ''} />
        </div>
      </div>

      {/* ── Suggestions ── */}
      <div className="card p-5 bg-indigo-50/40 border-indigo-100">
        <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-indigo-500" /> Suggestions for next time
        </h3>
        <ul className="space-y-1.5 text-sm text-gray-700">
          {suggestions(metrics).map((s, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="text-indigo-500 mt-0.5">•</span>
              <span>{s}</span>
            </li>
          ))}
        </ul>
      </div>

    </div>
  )
}

export function TranscriptCard({ transcript, metrics }: { transcript: string; metrics: ISpeechMetrics }) {
  if (!transcript) return null
  return (
    <div className="card p-5 border-2 border-indigo-100">
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <h3 className="font-bold text-gray-900 flex items-center gap-2">
          <FileText className="w-4 h-4 text-indigo-500" /> What you said
        </h3>
        <div className="flex items-center gap-3 text-xs text-gray-500">
          <span>📝 <strong className="text-gray-700">{metrics.wordCount}</strong> words</span>
          <span>⏱️ <strong className="text-gray-700">{metrics.durationSec.toFixed(1)}s</strong></span>
          <span>⚡ <strong className="text-gray-700">{metrics.wordsPerMinute}</strong> wpm</span>
          {metrics.fillerCount > 0 && (
            <span>🤐 <strong className="text-red-600">{metrics.fillerCount}</strong> fillers</span>
          )}
        </div>
      </div>
      <div className="bg-indigo-50/40 rounded-xl p-4 text-sm text-gray-800 leading-relaxed whitespace-pre-wrap font-serif">
        {transcript ? renderTranscript(transcript) : <em className="text-gray-400">No transcript captured.</em>}
      </div>
      {metrics.transcriptSource === 'whisper' && (
        <p className="text-[11px] text-gray-400 mt-2 text-right italic">
          ✨ Transcribed by OpenAI Whisper
        </p>
      )}
    </div>
  )
}

function ScoreCard({ icon, label, value, hint, color }: { icon: React.ReactNode; label: string; value: number; hint: string; color: string }) {
  return (
    <div className="card p-4 text-center">
      <div className={`w-11 h-11 rounded-xl ${color} flex items-center justify-center mx-auto mb-2`}>
        {icon}
      </div>
      <div className="text-2xl font-extrabold text-gray-900">{value}<span className="text-sm font-normal text-gray-400">/100</span></div>
      <div className="text-xs font-bold text-gray-700">{label}</div>
      <div className="text-[10px] text-gray-400 mt-0.5">{hint}</div>
    </div>
  )
}

function Metric({ icon, label, value, hint }: { icon: React.ReactNode; label: string; value: number | string; hint?: string }) {
  return (
    <div className="border border-gray-100 rounded-xl p-3">
      <div className="flex items-center gap-2 mb-1 text-xs text-gray-500">{icon} {label}</div>
      <div className="text-lg font-extrabold text-gray-900">{value}</div>
      {hint && <div className="text-[10px] text-gray-400 mt-0.5 italic">{hint}</div>}
    </div>
  )
}

function suggestions(m: ISpeechMetrics): string[] {
  const out: string[] = []
  if (m.wordsPerMinute && m.wordsPerMinute < 90)        out.push('Try speaking a little faster — aim for ~120 words per minute.')
  if (m.wordsPerMinute && m.wordsPerMinute > 180)      out.push('Slow down slightly so the listener can follow — around 140 WPM feels confident.')
  if (m.pauseCount > 8)                                 out.push('You paused often. Practise the topic outline so the flow stays natural.')
  if (m.fillerCount > 4)                                out.push(`Watch the filler words — you used "${m.fillerWords.slice(0, 3).join('", "')}" repeatedly.`)
  if (m.silencePercent > 30)                            out.push('Your microphone caught a lot of silence. Speak closer to the mic / louder next time.')
  if (m.pitchStdDev > 0 && m.pitchStdDev < 18)         out.push('Try varying your tone — moving up/down in pitch keeps listeners engaged.')
  if (m.volumeAvg < 0.05)                               out.push('Your overall volume was low. Project more — imagine speaking to the back of the room.')
  if (out.length === 0)                                 out.push('Solid delivery — keep practising with longer or trickier topics!')
  return out
}
