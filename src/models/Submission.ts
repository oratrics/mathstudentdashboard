import mongoose, { Schema, Document } from 'mongoose'

export interface IAnswer {
  questionId?: string
  fieldId?: string
  pageId?: string
  answer: string | string[]
  isCorrect?: boolean
  pointsEarned: number
}

export interface ISubmission extends Document {
  worksheetId: mongoose.Types.ObjectId
  studentName: string
  studentEmail?: string
  answers: IAnswer[]
  totalScore: number
  maxScore: number
  percentage: number
  startedAt: Date
  submittedAt: Date
  timeTaken?: number
  createdAt: Date
}

const AnswerSchema = new Schema<IAnswer>({
  questionId: String,
  fieldId: String,
  pageId: String,
  answer: Schema.Types.Mixed,
  isCorrect: Boolean,
  pointsEarned: { type: Number, default: 0 },
})

const SubmissionSchema = new Schema<ISubmission>(
  {
    worksheetId: { type: Schema.Types.ObjectId, ref: 'Worksheet', required: true, index: true },
    studentName: { type: String, required: true, trim: true },
    studentEmail: { type: String, default: '', lowercase: true, trim: true, index: true },
    answers: [AnswerSchema],
    totalScore: { type: Number, default: 0 },
    maxScore: { type: Number, default: 0 },
    percentage: { type: Number, default: 0, index: true },
    startedAt: { type: Date, default: Date.now },
    submittedAt: { type: Date, default: Date.now },
    timeTaken: Number,
  },
  { timestamps: true }
)

SubmissionSchema.index({ worksheetId: 1, submittedAt: -1 })

export default mongoose.models.Submission || mongoose.model<ISubmission>('Submission', SubmissionSchema)
