import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft, Trophy, TrendingUp, Users } from 'lucide-react'
import { connectDB } from '@/lib/mongodb'
import Worksheet from '@/models/Worksheet'
import Submission from '@/models/Submission'
import { formatDate } from '@/lib/utils'
import SubmissionRows from './SubmissionRows'

interface SubmissionLite {
  _id: string
  studentName: string
  studentEmail?: string
  totalScore: number
  maxScore: number
  percentage: number
  submittedAt: string
  timeTaken?: number
  answers: { fieldId?: string; pageId?: string; answer: unknown; isCorrect?: boolean; pointsEarned?: number }[]
}

interface FieldLite {
  id: string
  fieldType: string
  label?: string
  correctAnswer?: string
  options?: string[]
  text?: string
}

export default async function WorksheetSubmissionsPage({ params }: { params: Promise<{ worksheetId: string }> }) {
  await connectDB()
  const { worksheetId } = await params

  // Defensive load — invalid ObjectId would throw a CastError
  let worksheetDoc
  try {
    worksheetDoc = await Worksheet.findById(worksheetId).lean()
  } catch {
    notFound()
  }
  if (!worksheetDoc) notFound()
  const worksheet = JSON.parse(JSON.stringify(worksheetDoc)) as {
    _id: string
    title: string
    grade: string
    subject: string
    overlayPages?: { id: string; pageNumber: number; fields: FieldLite[] }[]
  }

  // Flatten fields for fast lookup when rendering per-question answer breakdown
  const fieldMap: Record<string, FieldLite & { pageNumber: number; orderOnPage: number }> = {}
  ;(worksheet.overlayPages || []).forEach(pg => {
    let ord = 0
    ;(pg.fields || []).forEach(f => {
      if (['text', 'heading', 'link', 'highlight', 'image', 'emojiGroup'].includes(f.fieldType)) return
      ord += 1
      fieldMap[f.id] = { ...f, pageNumber: pg.pageNumber || 1, orderOnPage: ord }
    })
  })

  const subsRaw = await Submission.find({ worksheetId })
    .sort({ submittedAt: -1 })
    .limit(200)
    .lean()
  const submissions = JSON.parse(JSON.stringify(subsRaw)) as SubmissionLite[]

  const total = submissions.length
  const avg = total ? Math.round(submissions.reduce((s, x) => s + (x.percentage || 0), 0) / total) : 0
  const top = total ? Math.max(...submissions.map(s => s.percentage || 0)) : 0
  // Use name+email as unique identity — name only is too ambiguous, email may be missing now
  const uniqueStudents = new Set(
    submissions.map(s => `${(s.studentName || '').toLowerCase().trim()}|${(s.studentEmail || '').toLowerCase().trim()}`),
  ).size
  const showEmailCol = submissions.some(s => (s.studentEmail || '').trim().length > 0)

  return (
    <div className="fade-in">
      <div className="mb-6">
        <Link href="/teacher/submissions" className="flex items-center gap-1 text-sm text-gray-500 hover:text-indigo-600 mb-3">
          <ChevronLeft className="w-4 h-4" /> All Submissions
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">{worksheet.title}</h1>
        <p className="text-gray-500 mt-1">Grade {worksheet.grade} • {worksheet.subject}</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Stat icon={<Trophy className="w-5 h-5 text-amber-500" />} value={total} label="Total Attempts" />
        <Stat icon={<Users className="w-5 h-5 text-indigo-500" />} value={uniqueStudents} label="Unique Students" />
        <Stat icon={<TrendingUp className="w-5 h-5 text-green-500" />} value={`${avg}%`} label="Average Score" />
        <Stat icon={<Trophy className="w-5 h-5 text-yellow-500" />} value={`${top}%`} label="Top Score" />
      </div>

      {submissions.length === 0 ? (
        <div className="card p-16 text-center">
          <Trophy className="w-16 h-16 text-gray-200 mx-auto mb-4" />
          <h3 className="font-bold text-gray-900 mb-2">No submissions yet</h3>
          <p className="text-gray-400 text-sm">Share the link with students to start collecting submissions.</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="px-5 py-3 bg-gray-50 border-b border-gray-100 text-xs text-gray-500">
            Click any row to expand per-question answers
          </div>
          <SubmissionRows
            submissions={submissions}
            showEmailCol={showEmailCol}
            fieldMap={fieldMap}
            formatDateStr={formatDate as (d: Date | string) => string}
          />
        </div>
      )}
    </div>
  )
}

function Stat({ icon, value, label }: { icon: React.ReactNode; value: number | string; label: string }) {
  return (
    <div className="card p-5">
      <div className="mb-2">{icon}</div>
      <div className="text-2xl font-extrabold">{value}</div>
      <div className="text-xs text-gray-500">{label}</div>
    </div>
  )
}

