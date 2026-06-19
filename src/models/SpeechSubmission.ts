import mongoose, { Schema, Document } from 'mongoose'

export interface ISpeechMetrics {
  durationSec: number
  // Volume (linear 0..1 from analyser)
  volumeAvg: number
  volumePeak: number
  volumeMin: number
  silencePercent: number      // % of frames below silence threshold
  // Pacing
  wordCount: number
  wordsPerMinute: number
  pauseCount: number
  longestPauseSec: number
  // Pitch (Hz)
  pitchAvgHz: number
  pitchMinHz: number
  pitchMaxHz: number
  pitchStdDev: number         // higher = more modulation, lower = monotone
  // Confidence / filler analysis
  fillerCount: number
  fillerWords: string[]       // e.g. ['um', 'um', 'like', 'you know']
  // Face analysis (MediaPipe Face Landmarker)
  facePresencePercent: number    // % of frames where a face was detected
  eyeContactPercent: number      // % of frames where face was centred (looking at camera)
  smilePercent: number           // % of frames with a positive smile blendshape
  headMovementScore: number      // 0..100 (low = steady, high = lively)
  // Aggregate scores (0..100)
  scores: {
    voice: number
    pacing: number
    confidence: number
    bodyLanguage: number       // composite of face metrics
    overall: number            // composite weighted by assignment.rubric
  }
  // Transcript source — 'whisper' if Whisper was used, else 'webspeech'
  transcriptSource?: 'whisper' | 'webspeech'
}

export interface ISpeechSubmission extends Document {
  assignmentId: mongoose.Types.ObjectId
  studentName: string
  studentEmail?: string
  transcript: string
  metrics: ISpeechMetrics
  // Optional uploaded audio (compressed webm/opus). Video stays on student device.
  audioUrl?: string
  // Optional uploaded thumbnail (single video frame)
  thumbnailUrl?: string
  teacherComment?: string
  teacherScore?: number       // teacher's manual override
  submittedAt: Date
  createdAt: Date
}

const MetricsSchema = new Schema<ISpeechMetrics>({
  durationSec: { type: Number, default: 0 },
  volumeAvg: { type: Number, default: 0 },
  volumePeak: { type: Number, default: 0 },
  volumeMin: { type: Number, default: 0 },
  silencePercent: { type: Number, default: 0 },
  wordCount: { type: Number, default: 0 },
  wordsPerMinute: { type: Number, default: 0 },
  pauseCount: { type: Number, default: 0 },
  longestPauseSec: { type: Number, default: 0 },
  pitchAvgHz: { type: Number, default: 0 },
  pitchMinHz: { type: Number, default: 0 },
  pitchMaxHz: { type: Number, default: 0 },
  pitchStdDev: { type: Number, default: 0 },
  fillerCount: { type: Number, default: 0 },
  fillerWords: [String],
  facePresencePercent: { type: Number, default: 0 },
  eyeContactPercent:   { type: Number, default: 0 },
  smilePercent:        { type: Number, default: 0 },
  headMovementScore:   { type: Number, default: 0 },
  scores: {
    voice:        { type: Number, default: 0 },
    pacing:       { type: Number, default: 0 },
    confidence:   { type: Number, default: 0 },
    bodyLanguage: { type: Number, default: 0 },
    overall:      { type: Number, default: 0 },
  },
  transcriptSource: { type: String, enum: ['whisper', 'webspeech'], default: 'webspeech' },
}, { _id: false })

const SpeechSubmissionSchema = new Schema<ISpeechSubmission>(
  {
    assignmentId: { type: Schema.Types.ObjectId, ref: 'SpeechAssignment', required: true, index: true },
    studentName: { type: String, required: true, trim: true },
    studentEmail: { type: String, default: '', lowercase: true, trim: true, index: true },
    transcript: { type: String, default: '' },
    metrics: { type: MetricsSchema, required: true },
    audioUrl: String,
    thumbnailUrl: String,
    teacherComment: String,
    teacherScore: Number,
    submittedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
)

SpeechSubmissionSchema.index({ assignmentId: 1, submittedAt: -1 })

export default mongoose.models.SpeechSubmission ||
  mongoose.model<ISpeechSubmission>('SpeechSubmission', SpeechSubmissionSchema)
