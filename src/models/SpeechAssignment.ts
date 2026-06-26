import mongoose, { Schema, Document } from 'mongoose'

export type SpeechStatus = 'draft' | 'pending_review' | 'published' | 'archived'

export interface ISpeechAssignment extends Document {
  title: string
  description?: string
  topic: string
  instructions?: string
  grade: string
  subject: string
  difficulty: 'easy' | 'medium' | 'hard'
  minDurationSec: number
  maxDurationSec: number
  rubric: {
    voiceWeight: number
    pacingWeight: number
    contentWeight: number
    confidenceWeight: number
  }
  creatorId: mongoose.Types.ObjectId
  reviewedById?: mongoose.Types.ObjectId
  reviewedAt?: Date
  status: SpeechStatus
  shareEnabled: boolean
  shareCode: string
  reviewNotes?: string
  createdAt: Date
  updatedAt: Date
}

const SpeechAssignmentSchema = new Schema<ISpeechAssignment>(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    topic: { type: String, required: true, trim: true },
    instructions: { type: String, trim: true },
    grade: { type: String, required: true, index: true },
    subject: { type: String, required: true, default: 'English', index: true },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'easy' },
    minDurationSec: { type: Number, default: 30, min: 10, max: 600 },
    maxDurationSec: { type: Number, default: 120, min: 20, max: 900 },
    rubric: {
      voiceWeight:      { type: Number, default: 25 },
      pacingWeight:     { type: Number, default: 25 },
      contentWeight:    { type: Number, default: 25 },
      confidenceWeight: { type: Number, default: 25 },
    },
    creatorId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    reviewedById: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    reviewedAt: Date,
    status: {
      type: String,
      enum: ['draft', 'pending_review', 'published', 'archived'],
      default: 'draft',
      index: true,
    },
    shareEnabled: { type: Boolean, default: false },
    shareCode: { type: String, unique: true, sparse: true, index: true },
    reviewNotes: String,
  },
  { timestamps: true }
)

export default mongoose.models.SpeechAssignment ||
  mongoose.model<ISpeechAssignment>('SpeechAssignment', SpeechAssignmentSchema)
