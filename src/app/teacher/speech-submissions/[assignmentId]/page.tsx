import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft, Mic } from 'lucide-react'
import { connectDB } from '@/lib/mongodb'
import SpeechAssignment from '@/models/SpeechAssignment'
import SpeechSubmission from '@/models/SpeechSubmission'
import { isValidObjectId } from '@/lib/security'
import { formatDate } from '@/lib/utils'
import SubmissionAccordion from './SubmissionAccordion'

export default async function SpeechSubmissionsPerAssignment({ params }: { params: Promise<{ assignmentId: string }> }) {
  const { assignmentId } = await params
  if (!isValidObjectId(assignmentId)) notFound()
  await connectDB()
  const aRaw = await SpeechAssignment.findById(assignmentId).lean()
  if (!aRaw) notFound()
  const assignment = JSON.parse(JSON.stringify(aRaw))

  const subsRaw = await SpeechSubmission.find({ assignmentId }).sort({ submittedAt: -1 }).limit(200).lean()
  const submissions = JSON.parse(JSON.stringify(subsRaw))

  const total = submissions.length
  const avg = total ? Math.round(submissions.reduce((s: number, x: { metrics: { scores: { overall: number } } }) => s + (x.metrics?.scores?.overall || 0), 0) / total) : 0
  const top = total ? Math.max(...submissions.map((s: { metrics: { scores: { overall: number } } }) => s.metrics?.scores?.overall || 0)) : 0

  return (
    <div className="fade-in">
      <div className="mb-6">
        <Link href="/teacher/speech-submissions" className="flex items-center gap-1 text-sm text-gray-500 hover:text-indigo-600 mb-3">
          <ChevronLeft className="w-4 h-4" /> All Speech Submissions
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Mic className="w-6 h-6 text-fuchsia-500" /> {assignment.title}
        </h1>
        <p className="text-gray-500 mt-1">Grade {assignment.grade} • {assignment.subject}</p>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <Stat value={total} label="Total Reports" color="text-fuchsia-600" />
        <Stat value={`${avg}%`} label="Average Score" color="text-blue-600" />
        <Stat value={`${top}%`} label="Top Score" color="text-green-600" />
      </div>

      {total === 0 ? (
        <div className="card p-16 text-center">
          <Mic className="w-16 h-16 text-gray-200 mx-auto mb-4" />
          <h3 className="font-bold text-gray-900 mb-2">No submissions yet</h3>
          <p className="text-gray-400 text-sm">Share the link with students to collect speech reports.</p>
        </div>
      ) : (
        <SubmissionAccordion submissions={submissions} formatDateStr={formatDate as (d: Date | string) => string} topic={assignment.topic} />
      )}
    </div>
  )
}

function Stat({ value, label, color }: { value: number | string; label: string; color: string }) {
  return (
    <div className="card p-5">
      <div className={`text-2xl font-extrabold ${color}`}>{value}</div>
      <div className="text-xs text-gray-500">{label}</div>
    </div>
  )
}
