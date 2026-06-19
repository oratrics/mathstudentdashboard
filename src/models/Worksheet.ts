import mongoose, { Schema, Document } from 'mongoose'

export type VisualQuestionType =
  | 'count_objects'
  | 'click_answer'
  | 'match_pairs'
  | 'drag_sort'
  | 'fill_visual'
  | 'missing_number'
  | 'sequence_order'
  | 'true_false'
  | 'mcq'
  | 'compare_groups'
  | 'short_answer'
  | 'equation'

export type WorksheetStatus = 'draft' | 'pending_review' | 'published' | 'archived'

export interface IQuestion {
  id: string
  type: VisualQuestionType
  instruction: string
  bgColor?: string
  points: number
  explanation?: string
  emoji?: string
  emojiCount?: number
  correctAnswer?: string
  options?: string[]
  optionLabels?: string[]
  pairs?: { left: string; right: string }[]
  categories?: { label: string; emoji: string; items: string[] }[]
  dragItems?: string[]
  expression?: string
  mathEquation?: string
  groupA?: string[]
  groupB?: string[]
  compareAnswer?: 'A' | 'B' | 'equal'
}

export type OverlayFieldType =
  | 'input' | 'mcq' | 'checkbox' | 'dropdown' | 'truefalse' | 'matchpairs'
  | 'text' | 'heading' | 'link' | 'highlight'
  | 'formula' | 'dragdrop' | 'image' | 'wordsearch' | 'speech' | 'emojiGroup'

export interface IOverlayField {
  id: string
  x: number
  y: number
  w: number
  h: number
  label: string
  correctAnswer: string
  points: number
  fieldType: OverlayFieldType
  options?: string[]
  placeholder?: string
  // ── style props for text/heading/link/highlight ──
  text?: string
  url?: string
  fontSize?: number
  fontWeight?: 'normal' | 'bold'
  fontStyle?: 'normal' | 'italic'
  textAlign?: 'left' | 'center' | 'right'
  color?: string
  bgColor?: string
  // ── image field ──
  imageUrl?: string
}

export interface IOverlayPage {
  id: string
  imageUrl: string
  aspectRatio: number
  pageNumber: number
  fields: IOverlayField[]
}

export interface IWorksheet extends Document {
  title: string
  description?: string
  grade: string
  subject: string
  topic?: string
  difficulty: 'easy' | 'medium' | 'hard'
  worksheetType: 'visual' | 'image_overlay'
  questions: IQuestion[]
  overlayPages?: IOverlayPage[]
  // legacy single-page fields (kept for backward compat)
  backgroundImageUrl?: string
  backgroundImageAspectRatio?: number
  overlayFields?: IOverlayField[]
  thumbnail?: string
  creatorId: mongoose.Types.ObjectId
  reviewedById?: mongoose.Types.ObjectId
  reviewedAt?: Date
  status: WorksheetStatus
  isTemplate: boolean
  totalPoints: number
  estimatedTime?: number
  tags?: string[]
  shareCode: string
  shareEnabled: boolean
  reviewNotes?: string
  createdAt: Date
  updatedAt: Date
}

const QuestionSchema = new Schema<IQuestion>({
  id: { type: String, required: true },
  type: { type: String, required: true },
  instruction: { type: String, required: true },
  bgColor: String,
  points: { type: Number, default: 1 },
  explanation: String,
  emoji: String,
  emojiCount: Number,
  correctAnswer: String,
  options: [String],
  optionLabels: [String],
  pairs: [{ left: String, right: String }],
  categories: [{ label: String, emoji: String, items: [String] }],
  dragItems: [String],
  expression: String,
  mathEquation: String,
  groupA: [String],
  groupB: [String],
  compareAnswer: { type: String, enum: ['A', 'B', 'equal'] },
})

const OverlayFieldSchema = new Schema<IOverlayField>({
  id: { type: String, required: true },
  x: { type: Number, required: true },
  y: { type: Number, required: true },
  w: { type: Number, default: 8 },
  h: { type: Number, default: 5 },
  label: { type: String, default: '' },
  correctAnswer: { type: String, default: '' },
  points: { type: Number, default: 1 },
  fieldType: {
    type: String,
    enum: ['input', 'mcq', 'checkbox', 'dropdown', 'truefalse', 'matchpairs', 'text', 'heading', 'link', 'highlight', 'formula', 'dragdrop', 'image', 'wordsearch', 'speech', 'emojiGroup'],
    default: 'input',
  },
  options: [String],
  placeholder: String,
  // style props
  text: String,
  url: String,
  fontSize: Number,
  fontWeight: { type: String, enum: ['normal', 'bold'] },
  fontStyle: { type: String, enum: ['normal', 'italic'] },
  textAlign: { type: String, enum: ['left', 'center', 'right'] },
  color: String,
  bgColor: String,
  imageUrl: String,
})

const OverlayPageSchema = new Schema<IOverlayPage>({
  id: { type: String, required: true },
  imageUrl: { type: String, default: '' },
  aspectRatio: { type: Number, default: 1.414 },
  pageNumber: { type: Number, required: true },
  fields: [OverlayFieldSchema],
})

const WorksheetSchema = new Schema<IWorksheet>(
  {
    title: { type: String, required: true },
    description: String,
    grade: { type: String, required: true, index: true },
    subject: { type: String, required: true, index: true },
    topic: String,
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'easy' },
    worksheetType: { type: String, enum: ['visual', 'image_overlay'], default: 'visual' },
    questions: [QuestionSchema],
    overlayPages: [OverlayPageSchema],
    backgroundImageUrl: String,
    backgroundImageAspectRatio: Number,
    overlayFields: [OverlayFieldSchema],
    thumbnail: String,
    creatorId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    reviewedById: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    reviewedAt: Date,
    status: {
      type: String,
      enum: ['draft', 'pending_review', 'published', 'archived'],
      default: 'draft',
      index: true,
    },
    isTemplate: { type: Boolean, default: false },
    totalPoints: { type: Number, default: 0 },
    estimatedTime: Number,
    tags: [String],
    shareCode: { type: String, unique: true, sparse: true, index: true },
    shareEnabled: { type: Boolean, default: false },
    reviewNotes: String,
  },
  { timestamps: true }
)

export default mongoose.models.Worksheet || mongoose.model<IWorksheet>('Worksheet', WorksheetSchema)
