import { notFound } from 'next/navigation'
import { connectDB } from '@/lib/mongodb'
import Worksheet from '@/models/Worksheet'
import '@/models/User'    // register User for populate('creatorId')
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import ReviewActions from './ReviewActions'
import PreviewTabs from './PreviewTabs'

export default async function ReviewWorksheetPage({ params }: { params: Promise<{ id: string }> }) {
  await connectDB()
  const { id } = await params
  const raw = await Worksheet.findById(id)
    .populate('creatorId', 'name email')
    .lean()
  if (!raw) notFound()
  const worksheet = JSON.parse(JSON.stringify(raw)) as {
    _id: string
    title: string
    description?: string
    grade: string
    subject: string
    topic?: string
    difficulty: string
    worksheetType: string
    questions: { id: string; type: string; instruction: string; correctAnswer?: string; points: number; options?: string[]; expression?: string }[]
    overlayPages?: { id: string; imageUrl: string; pageNumber: number; aspectRatio?: number; fields: { id: string; label: string; correctAnswer: string; points: number; fieldType: string; options?: string[] }[] }[]
    totalPoints: number
    status: string
    shareCode: string
    creatorId: { name?: string; email?: string }
  }

  const detailsView = (
    <div className="space-y-4">
      <div className="card p-5">
        <h2 className="font-bold text-gray-900 mb-3">Details</h2>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div><span className="text-gray-400">Grade:</span> <strong>{worksheet.grade}</strong></div>
          <div><span className="text-gray-400">Subject:</span> <strong>{worksheet.subject}</strong></div>
          {worksheet.topic && <div><span className="text-gray-400">Topic:</span> <strong>{worksheet.topic}</strong></div>}
          <div><span className="text-gray-400">Difficulty:</span> <strong className="capitalize">{worksheet.difficulty}</strong></div>
          <div><span className="text-gray-400">Type:</span> <strong>{worksheet.worksheetType === 'image_overlay' ? 'Image Overlay' : 'Visual'}</strong></div>
          <div><span className="text-gray-400">Total Points:</span> <strong>{worksheet.totalPoints}</strong></div>
        </div>
        {worksheet.description && (
          <p className="text-sm text-gray-600 mt-3 pt-3 border-t border-gray-100">{worksheet.description}</p>
        )}
      </div>

      {worksheet.worksheetType === 'image_overlay' ? (
        <div className="card p-5">
          <h2 className="font-bold text-gray-900 mb-3">
            Pages <span className="text-gray-400 text-sm">({worksheet.overlayPages?.length || 0})</span>
          </h2>
          <div className="space-y-4">
            {(worksheet.overlayPages || []).map((pg, i) => (
              <div key={pg.id} className="border border-gray-200 rounded-xl p-3">
                <div className="text-sm font-semibold text-gray-700 mb-2">Page {i + 1} — {pg.fields.length} fields</div>
                {pg.imageUrl
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={pg.imageUrl} alt={`Page ${i + 1}`} className="w-full rounded-lg" />
                  : <div className="w-full aspect-[1/1.414] bg-white border border-dashed border-gray-300 rounded-lg flex items-center justify-center text-gray-400 text-xs">Blank page</div>
                }
                {pg.fields.length > 0 && (
                  <div className="mt-3 text-xs text-gray-500 space-y-1">
                    {pg.fields.map((f, j) => (
                      <div key={f.id} className="flex justify-between gap-2">
                        <span><strong>{j + 1}.</strong> {f.label || `${f.fieldType} field`}</span>
                        <span className="text-green-600">Ans: <code className="bg-green-50 px-1 rounded">{f.correctAnswer || '—'}</code> ({f.points} pt)</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="card p-5">
          <h2 className="font-bold text-gray-900 mb-3">
            Questions <span className="text-gray-400 text-sm">({worksheet.questions.length})</span>
          </h2>
          <div className="space-y-3">
            {worksheet.questions.map((q, i) => (
              <div key={q.id} className="border border-gray-200 rounded-xl p-4">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="font-semibold text-gray-900 text-sm">Q{i + 1}. {q.instruction}</div>
                  <span className="badge badge-blue flex-shrink-0">{q.type}</span>
                </div>
                {q.expression && (
                  <div className="text-sm bg-gray-50 rounded-lg p-2 mb-2 font-mono">{q.expression}</div>
                )}
                {q.options && q.options.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {q.options.map((opt, k) => (
                      <span key={k} className={`text-xs px-2 py-1 rounded ${opt === q.correctAnswer ? 'bg-green-100 text-green-700 font-bold' : 'bg-gray-100 text-gray-600'}`}>
                        {opt}
                      </span>
                    ))}
                  </div>
                )}
                <div className="text-xs text-gray-500 flex justify-between">
                  <span>✅ Answer: <code className="bg-green-50 text-green-700 px-1 rounded">{q.correctAnswer || '—'}</code></span>
                  <span>{q.points} pt</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )

  return (
    <div className="fade-in max-w-5xl">
      <div className="mb-6">
        <Link href="/teacher/review" className="flex items-center gap-1 text-sm text-gray-500 hover:text-indigo-600 mb-3">
          <ChevronLeft className="w-4 h-4" /> Back to Queue
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">{worksheet.title}</h1>
        <p className="text-gray-500 mt-1">
          By <strong>{worksheet.creatorId?.name}</strong> ({worksheet.creatorId?.email})
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <PreviewTabs worksheet={worksheet} details={detailsView} />
        </div>

        <div className="space-y-4">
          <ReviewActions worksheetId={worksheet._id.toString()} status={worksheet.status} shareCode={worksheet.shareCode} />
        </div>
      </div>
    </div>
  )
}
