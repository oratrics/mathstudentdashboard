// Browser-side speech analysis. Runs on the student's device while they record.
// Computes: volume (RMS), silence %, pitch (autocorrelation), pause count, and
// derives word count / WPM from the live transcript. NO server / model needed.

export interface RawMetrics {
  durationSec: number
  volumeAvg: number
  volumePeak: number
  volumeMin: number
  silencePercent: number
  wordCount: number
  wordsPerMinute: number
  pauseCount: number
  longestPauseSec: number
  pitchAvgHz: number
  pitchMinHz: number
  pitchMaxHz: number
  pitchStdDev: number
  fillerCount: number
  fillerWords: string[]
  scores: { voice: number; pacing: number; confidence: number; overall: number }
}

const FILLER_REGEX = /\b(um+|uh+|hmm+|er+|ah+|like|you know|so basically|i mean|sort of|kind of)\b/gi
const SILENCE_THRESHOLD = 0.04        // below this RMS = silence
const PAUSE_MIN_FRAMES = 5            // ~500ms at 100ms cadence

// ── Pitch detection: simplified autocorrelation ──
// Returns Hz, or 0 if no clear pitch (silence / unvoiced).
function detectPitch(buf: Float32Array, sampleRate: number): number {
  let rms = 0
  for (let i = 0; i < buf.length; i++) rms += buf[i] * buf[i]
  rms = Math.sqrt(rms / buf.length)
  if (rms < 0.015) return 0           // too quiet

  // Find best lag in 80..400 Hz range
  const minLag = Math.floor(sampleRate / 400)
  const maxLag = Math.floor(sampleRate / 80)
  let bestLag = -1
  let bestCorr = 0
  for (let lag = minLag; lag <= maxLag; lag++) {
    let corr = 0
    for (let i = 0; i < buf.length - lag; i++) corr += buf[i] * buf[i + lag]
    corr = corr / (buf.length - lag)
    if (corr > bestCorr) { bestCorr = corr; bestLag = lag }
  }
  if (bestLag < 0 || bestCorr < 0.0015) return 0
  return sampleRate / bestLag
}

export interface AnalyzerCallbacks {
  /** Emitted ~10x per second with live RMS volume (0..1) and pitch Hz. */
  onTick?: (v: { rms: number; pitchHz: number; durationSec: number }) => void
}

export class SpeechAnalyzer {
  private ctx: AudioContext | null = null
  private analyser: AnalyserNode | null = null
  private source: MediaStreamAudioSourceNode | null = null
  private rafId: number | null = null
  private startedAt = 0
  private lastTickAt = 0
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private timeData: any = new Float32Array()
  // Samples
  private rmsHistory: number[] = []
  private pitchHistory: number[] = []
  private silentFramesInARow = 0
  private pauseCount = 0
  private longestPauseFrames = 0
  // Transcript (set externally from Web Speech)
  private transcript = ''
  // private rec?: { abort?: () => void; stop?: () => void }
  private cb: AnalyzerCallbacks = {}

  async start(stream: MediaStream, cb: AnalyzerCallbacks = {}) {
    this.cb = cb
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const AC: typeof AudioContext = (window.AudioContext || (window as any).webkitAudioContext)
    this.ctx = new AC()
    this.analyser = this.ctx.createAnalyser()
    this.analyser.fftSize = 2048
    this.source = this.ctx.createMediaStreamSource(stream)
    this.source.connect(this.analyser)
    this.timeData = new Float32Array(this.analyser.fftSize)
    this.startedAt = performance.now()
    this.lastTickAt = this.startedAt
    this.tick()
  }

  private tick = () => {
    if (!this.analyser || !this.ctx) return
    const now = performance.now()
    const sinceLast = now - this.lastTickAt
    if (sinceLast >= 100) {
      this.lastTickAt = now
      this.analyser.getFloatTimeDomainData(this.timeData)
      // RMS
      let sumSq = 0
      for (let i = 0; i < this.timeData.length; i++) sumSq += this.timeData[i] * this.timeData[i]
      const rms = Math.min(1, Math.sqrt(sumSq / this.timeData.length))
      this.rmsHistory.push(rms)
      // Pitch
      const pitch = detectPitch(this.timeData, this.ctx.sampleRate)
      if (pitch > 0) this.pitchHistory.push(pitch)
      // Silence / pause tracking
      if (rms < SILENCE_THRESHOLD) {
        this.silentFramesInARow += 1
      } else {
        if (this.silentFramesInARow >= PAUSE_MIN_FRAMES) this.pauseCount += 1
        if (this.silentFramesInARow > this.longestPauseFrames) this.longestPauseFrames = this.silentFramesInARow
        this.silentFramesInARow = 0
      }
      this.cb.onTick?.({
        rms, pitchHz: pitch,
        durationSec: (now - this.startedAt) / 1000,
      })
    }
    this.rafId = requestAnimationFrame(this.tick)
  }

  setTranscript(t: string) { this.transcript = t }

  stop(): RawMetrics {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId)
    this.rafId = null
    try { this.source?.disconnect() } catch {}
    try { this.ctx?.close() } catch {}

    const durationSec = Math.max(0.1, (performance.now() - this.startedAt) / 1000)
    const rms = this.rmsHistory
    const avg = rms.length ? rms.reduce((a, b) => a + b, 0) / rms.length : 0
    const peak = rms.length ? Math.max(...rms) : 0
    const min = rms.length ? Math.min(...rms) : 0
    const silentFrames = rms.filter(v => v < SILENCE_THRESHOLD).length
    const silencePercent = rms.length ? (silentFrames / rms.length) * 100 : 0

    const pitches = this.pitchHistory.filter(p => p >= 60 && p <= 800)
    const pitchAvg = pitches.length ? pitches.reduce((a, b) => a + b, 0) / pitches.length : 0
    const pitchMin = pitches.length ? Math.min(...pitches) : 0
    const pitchMax = pitches.length ? Math.max(...pitches) : 0
    const pitchVariance = pitches.length
      ? pitches.reduce((s, p) => s + (p - pitchAvg) ** 2, 0) / pitches.length
      : 0
    const pitchStdDev = Math.sqrt(pitchVariance)

    // Transcript-derived
    const cleanText = this.transcript.trim().replace(/\s+/g, ' ')
    const words = cleanText ? cleanText.split(/\s+/).filter(Boolean) : []
    const wordCount = words.length
    const wordsPerMinute = wordCount > 0 ? Math.round(wordCount / (durationSec / 60)) : 0

    const fillerHits: string[] = []
    let m: RegExpExecArray | null
    const r = new RegExp(FILLER_REGEX.source, 'gi')
    while ((m = r.exec(cleanText)) !== null) fillerHits.push(m[0].toLowerCase())

    const longestPauseSec = this.longestPauseFrames * 0.1

    // ── Sub-scores 0..100 ──
    // Voice: based on average volume and dynamic range
    const voiceLoudness = Math.min(100, Math.round(avg / 0.25 * 100))             // 0..1 → 0..100 (0.25 ≈ confident)
    const voiceRange = Math.min(100, Math.round((peak - min) / 0.4 * 100))
    const voiceScore = Math.max(0, Math.min(100, Math.round(voiceLoudness * 0.6 + voiceRange * 0.4)))

    // Pacing: ideal 110–160 WPM; penalize lots of pauses
    let pacingScore = 0
    if (wordsPerMinute > 0) {
      const wpmIdeal = 1 - Math.min(1, Math.abs(wordsPerMinute - 135) / 80)
      const pausePenalty = Math.min(1, this.pauseCount / 12)
      pacingScore = Math.round(Math.max(0, wpmIdeal * 100 - pausePenalty * 30))
    }

    // Confidence: penalty for filler words and high silence %
    const fillerPenalty = Math.min(60, fillerHits.length * 6)
    const silencePenalty = Math.max(0, silencePercent - 20) * 1.2
    const confidenceScore = Math.max(0, Math.min(100, Math.round(100 - fillerPenalty - silencePenalty)))

    const overall = Math.round((voiceScore + pacingScore + confidenceScore) / 3)

    return {
      durationSec: Math.round(durationSec * 10) / 10,
      volumeAvg: round3(avg),
      volumePeak: round3(peak),
      volumeMin: round3(min),
      silencePercent: Math.round(silencePercent),
      wordCount,
      wordsPerMinute,
      pauseCount: this.pauseCount,
      longestPauseSec: Math.round(longestPauseSec * 10) / 10,
      pitchAvgHz: Math.round(pitchAvg),
      pitchMinHz: Math.round(pitchMin),
      pitchMaxHz: Math.round(pitchMax),
      pitchStdDev: Math.round(pitchStdDev),
      fillerCount: fillerHits.length,
      fillerWords: fillerHits,
      scores: {
        voice: voiceScore,
        pacing: pacingScore,
        confidence: confidenceScore,
        overall,
      },
    }
  }
}

function round3(n: number) { return Math.round(n * 1000) / 1000 }
