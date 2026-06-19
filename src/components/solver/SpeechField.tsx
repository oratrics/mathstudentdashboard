'use client'

import { useState, useEffect, useRef } from 'react'
import { Mic, MicOff, RotateCcw, AlertCircle, Plus, CheckCircle2, Keyboard } from 'lucide-react'
import type { IOverlayField } from '@/models/Worksheet'

interface Props {
  field: IOverlayField
  value: string
  onChange: (v: string) => void
  submitted: boolean
  isCorrect?: boolean
}

// Web Speech API types
interface SRAlternative { transcript: string }
interface SRResult { 0: SRAlternative; isFinal: boolean; length: number }
interface SREvent { resultIndex: number; results: ArrayLike<SRResult> & { length: number; [i: number]: SRResult } }
interface SRErrorEvent { error: string }
interface SR {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((e: SREvent) => void) | null
  onerror: ((e: SRErrorEvent) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}
type SRCtor = new () => SR

function getSpeechRecognition(): SRCtor | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor }
  return w.SpeechRecognition || w.webkitSpeechRecognition || null
}

// Module-level coordinator — only one mic listens at a time across all fields.
let activeRec: SR | null = null
let activeAbortFromSwitch = false

function setActive(rec: SR | null) {
  if (activeRec && activeRec !== rec) {
    activeAbortFromSwitch = true
    try { activeRec.abort() } catch {}
  }
  activeRec = rec
}

export default function SpeechField({ field, value, onChange, submitted, isCorrect }: Props) {
  const lang = field.text || 'en-US'
  const continuous = field.url === 'continuous'

  const [listening, setListening] = useState(false)
  const [interim, setInterim] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [hint, setHint] = useState<string | null>(null)
  // Type-fallback mode — if mic isn't cooperating, student can switch to typing.
  const [typeMode, setTypeMode] = useState(false)

  const recRef = useRef<SR | null>(null)
  const userStopRef = useRef(false)
  // Refs to read the latest value/interim inside async callbacks (avoid stale closure)
  const valueRef = useRef(value); valueRef.current = value
  const interimRef = useRef(''); interimRef.current = interim
  const onChangeRef = useRef(onChange); onChangeRef.current = onChange

  const Recognizer = getSpeechRecognition()
  const supported = !!Recognizer

  useEffect(() => () => {
    userStopRef.current = true
    try { recRef.current?.abort() } catch {}
    if (activeRec === recRef.current) activeRec = null
  }, [])

  // Commit any pending interim text to the answer.
  // Called when the mic stops (auto or manual) so a half-captured "eight" still saves.
  function commitInterim() {
    const pending = interimRef.current.trim()
    if (!pending) return
    const next = (valueRef.current ? valueRef.current + ' ' : '') + pending
    onChangeRef.current(next)
    valueRef.current = next
    interimRef.current = ''
    setInterim('')
  }

  function start() {
    if (!Recognizer || submitted) return
    setError(null); setHint(null); setInterim('')
    userStopRef.current = false
    try {
      const rec = new Recognizer()
      rec.lang = lang
      rec.continuous = continuous
      rec.interimResults = true
      rec.onresult = (e: SREvent) => {
        let finalText = ''
        let interimText = ''
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i]
          const t = r[0]?.transcript || ''
          if (r.isFinal) finalText += t
          else interimText += t
        }
        if (interimText) {
          interimRef.current = interimText
          setInterim(interimText)
        }
        if (finalText) {
          const next = (valueRef.current ? valueRef.current + ' ' : '') + finalText.trim()
          onChangeRef.current(next)
          valueRef.current = next
          interimRef.current = ''
          setInterim('')
          setHint(null)
        }
      }
      rec.onerror = (e: SRErrorEvent) => {
        // Aborted because we (or another mic) cancelled — silently fine.
        if (e.error === 'aborted' || activeAbortFromSwitch || userStopRef.current) {
          activeAbortFromSwitch = false
          return
        }
        // 'no-speech' shouldn't be a scary red error — it's a friendly nudge.
        if (e.error === 'no-speech') {
          setHint('Didn\'t catch that — try again, a bit louder.')
          setListening(false)
          return
        }
        const msg = e.error === 'not-allowed' || e.error === 'service-not-allowed'
          ? 'Microphone permission denied'
          : e.error === 'audio-capture'
          ? 'No microphone found'
          : e.error === 'network'
          ? 'Network error'
          : e.error
        setError(msg)
        setListening(false)
      }
      rec.onend = () => {
        // Always commit anything still pending — covers the case where the
        // browser stops listening before a 'final' result is emitted.
        commitInterim()
        setListening(false)
        if (activeRec === rec) activeRec = null
      }
      recRef.current = rec
      setActive(rec)
      rec.start()
      setListening(true)
      setHint('Speak now…')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start microphone')
      setListening(false)
    }
  }

  function stop() {
    userStopRef.current = true
    // Save the interim before stopping — the browser may swallow it otherwise.
    commitInterim()
    try { recRef.current?.stop() } catch {}
    setListening(false)
  }

  function clear() {
    if (submitted) return
    onChange('')
    valueRef.current = ''
    setInterim('')
    interimRef.current = ''
    setError(null); setHint(null)
  }

  const borderColor = !submitted ? (listening ? '#D946EF' : '#E879F9') : isCorrect ? '#10B981' : '#EF4444'
  const bg = !submitted ? 'rgba(253, 244, 255, 0.95)' : isCorrect ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.08)'
  const fs = 'clamp(8px, 1.15vw, 13px)'

  if (!supported) {
    return (
      <div className="w-full h-full p-1.5 rounded flex flex-col items-center justify-center text-center"
        style={{ border: `2px solid #F59E0B`, background: '#FEF3C7' }}>
        <AlertCircle className="w-4 h-4 text-amber-600 mb-1" />
        <div style={{ fontSize: fs }} className="text-amber-700 font-semibold mb-1">
          Speech not supported. Type below:
        </div>
        <input type="text" value={value} onChange={e => onChange(e.target.value)} disabled={submitted}
          className="w-full px-1.5 py-0.5 rounded border border-amber-300 bg-white"
          style={{ fontSize: fs }} placeholder={field.placeholder || 'Type your answer'} />
      </div>
    )
  }

  const captured = !!value && !listening && !submitted

  // ── Type-instead mode renders a plain text input. Same field, same grading. ──
  if (typeMode && !submitted) {
    return (
      <div className="w-full h-full p-1.5 rounded flex flex-col gap-1 overflow-hidden"
        style={{ border: `2px solid ${borderColor}`, background: bg }}>
        <div className="flex items-center gap-2">
          <button
            onClick={e => { e.stopPropagation(); setTypeMode(false); setError(null); setHint(null) }}
            className="flex-shrink-0 rounded-full flex items-center justify-center transition-all shadow-md hover:scale-105 active:scale-95"
            style={{
              width: 38, height: 38,
              background: 'linear-gradient(135deg, #D946EF, #9333EA)',
              color: 'white',
            }}
            title="Switch back to microphone"
          >
            <Mic className="w-4 h-4" />
          </button>
          <div className="font-semibold flex-1" style={{ fontSize: fs, color: '#9333EA' }}>
            Typing mode — tap mic to switch back
          </div>
          {value && (
            <button onClick={e => { e.stopPropagation(); onChange('') }}
              className="flex-shrink-0 text-gray-400 hover:text-gray-700 p-1 hover:bg-white rounded"
              title="Clear">
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <input
          type="text"
          autoFocus
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={field.placeholder || 'Type your answer'}
          className="flex-1 min-h-0 rounded px-2 py-1.5 bg-white/95 border border-fuchsia-100 outline-none font-semibold text-gray-800"
          style={{ fontSize: fs }}
        />
      </div>
    )
  }

  return (
    <div className="w-full h-full p-1.5 rounded flex flex-col gap-1 overflow-hidden transition-all"
      style={{ border: `2px solid ${borderColor}`, background: bg, boxShadow: listening ? '0 0 0 3px rgba(217,70,239,0.15)' : '' }}>
      {/* ── Top row: mic button + status text + type toggle + retry ── */}
      <div className="flex items-center gap-2">
        <button
          disabled={submitted}
          onClick={e => { e.stopPropagation(); listening ? stop() : start() }}
          className="flex-shrink-0 rounded-full flex items-center justify-center transition-all shadow-md hover:scale-105 active:scale-95"
          style={{
            width: 38, height: 38,
            background: listening
              ? 'linear-gradient(135deg, #EF4444, #DC2626)'
              : captured
              ? 'linear-gradient(135deg, #10B981, #059669)'
              : 'linear-gradient(135deg, #D946EF, #9333EA)',
            color: 'white',
            boxShadow: listening ? '0 0 0 5px rgba(239,68,68,0.20)' : '',
          }}
          title={listening ? 'Stop & save' : captured ? 'Tap to add more' : 'Tap to speak'}
        >
          {listening ? <MicOff className="w-4 h-4" /> : captured ? <CheckCircle2 className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>

        <div className="flex-1 min-w-0">
          {listening ? (
            <div className="flex items-center gap-0.5 h-5">
              {[3, 7, 4, 9, 5, 8, 3, 6, 4].map((h, i) => (
                <div key={i} className="rounded animate-pulse"
                  style={{
                    width: 2, height: h,
                    background: '#D946EF',
                    animationDelay: i * 80 + 'ms',
                    animationDuration: '700ms',
                  }} />
              ))}
              <span className="text-fuchsia-600 font-semibold ml-1.5" style={{ fontSize: fs }}>Listening…</span>
            </div>
          ) : (
            <div className="font-semibold truncate" style={{ fontSize: fs, color: captured ? '#059669' : '#9333EA' }}>
              {value
                ? <><Plus className="w-2.5 h-2.5 inline mr-0.5" /> Tap to add more</>
                : (field.placeholder || 'Tap mic and speak')}
            </div>
          )}
        </div>

        {/* Type-instead toggle */}
        {!submitted && !listening && (
          <button
            onClick={e => { e.stopPropagation(); setTypeMode(true) }}
            className="flex-shrink-0 text-gray-400 hover:text-fuchsia-600 p-1 hover:bg-white rounded"
            title="Mic not working? Type instead">
            <Keyboard className="w-3.5 h-3.5" />
          </button>
        )}

        {value && !submitted && (
          <button onClick={e => { e.stopPropagation(); clear() }}
            className="flex-shrink-0 text-gray-400 hover:text-gray-700 p-1 hover:bg-white rounded"
            title="Clear and try again">
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* ── Captured / live transcript area ── */}
      <div className="flex-1 min-h-0 overflow-auto rounded px-2 py-1.5 bg-white/90 border border-fuchsia-100">
        {value || interim ? (
          <div className="leading-snug" style={{ fontSize: fs }}>
            <span className="text-gray-800">{value}</span>
            {interim && <span className="text-gray-400 italic"> {interim}</span>}
            {captured && (
              <CheckCircle2 className="inline w-3 h-3 text-emerald-500 ml-1 mb-0.5" />
            )}
          </div>
        ) : (
          <div className="text-gray-300 italic" style={{ fontSize: fs }}>
            Your transcription will appear here…
          </div>
        )}
      </div>

      {/* Friendly hint (yellow) vs hard error (red) — with quick "type instead" rescue */}
      {hint && !error && (
        <div style={{ fontSize: 'clamp(7px,0.95vw,11px)' }}
          className="text-amber-700 bg-amber-50 border border-amber-200 rounded px-1.5 py-0.5 flex items-center justify-between gap-2">
          <span className="truncate">🦊 {hint}</span>
          <button onClick={e => { e.stopPropagation(); setTypeMode(true) }}
            className="flex-shrink-0 font-bold text-fuchsia-700 hover:text-fuchsia-900 underline">
            Type instead
          </button>
        </div>
      )}
      {error && (
        <div style={{ fontSize: 'clamp(7px,0.95vw,11px)' }}
          className="text-red-700 bg-red-50 border border-red-200 rounded px-1.5 py-0.5 flex items-center justify-between gap-2">
          <span className="truncate">⚠ {error}</span>
          <button onClick={e => { e.stopPropagation(); setTypeMode(true); setError(null) }}
            className="flex-shrink-0 font-bold text-fuchsia-700 hover:text-fuchsia-900 underline">
            Type instead
          </button>
        </div>
      )}
    </div>
  )
}
