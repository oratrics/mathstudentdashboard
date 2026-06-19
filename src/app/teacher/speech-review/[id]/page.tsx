import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft, Mic } from 'lucide-react'
import { connectDB } from '@/lib/mongodb'
import SpeechAssignment from '@/models/SpeechAssignment'
import '@/models/User'
import { isValidObjectId } from '@/lib/security'
import SpeechPublishActions from './SpeechPublishActions'

export default async function SpeechReviewDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!isValidObjectId(id)) notFound()
  await connectDB()
  const a = await SpeechAssignment.findById(id).populate('creatorId', 'name email') as unknown as {
    _id: { toString(): string }
    title: string; description?: string; topic: string; instructions?: string
    grade: string; subject: string; difficulty: string
    minDurationSec: number; maxDurationSec: number
    status: string; shareCode: string
    creatorId: { name?: string; email?: string }
  } | null
  if (!a) notFound()

  return (
    <div className="fade-in max-w-4xl">
      <div className="mb-6">
        <Link href="/teacher/speech-review" className="flex items-center gap-1 text-sm text-gray-500 hover:text-indigo-600 mb-3">
          <ChevronLeft className="w-4 h-4" /> Back to Queue
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Mic className="w-6 h-6 text-fuchsia-500" /> {a.title}
        </h1>
        <p className="text-gray-500 mt-1">
          By <strong>{a.creatorId?.name}</strong> ({a.creatorId?.email})
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="card p-5">
            <h2 className="font-bold text-gray-900 mb-3">Details</h2>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><span className="text-gray-400">Grade:</span> <strong>{a.grade}</strong></div>
              <div><span className="text-gray-400">Subject:</span> <strong>{a.subject}</strong></div>
              <div><span className="text-gray-400">Difficulty:</span> <strong className="capitalize">{a.difficulty}</strong></div>
              <div><span className="text-gray-400">Duration:</span> <strong>{a.minDurationSec}–{a.maxDurationSec}s</strong></div>
            </div>
            {a.description && <p className="text-sm text-gray-600 mt-3 pt-3 border-t border-gray-100">{a.description}</p>}
          </div>

          <div className="card p-5 bg-fuchsia-50 border-fuchsia-100">
            <h2 className="font-bold text-fuchsia-700 mb-3">🎯 Topic students will see</h2>
            <p className="text-base font-semibold text-gray-900 leading-relaxed">{a.topic}</p>
            {a.instructions && (
              <div className="mt-3 pt-3 border-t border-fuchsia-200">
                <p className="text-xs font-bold text-fuchsia-700 uppercase mb-1">Extra instructions</p>
                <p className="text-sm text-gray-700">{a.instructions}</p>
              </div>
            )}
          </div>
        </div>

        <div>
          <SpeechPublishActions
            assignmentId={a._id.toString()}
            status={a.status}
            shareCode={a.shareCode}
          />
        </div>
      </div>
    </div>
  )
}
