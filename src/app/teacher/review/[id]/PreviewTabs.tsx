'use client'

import { useState } from 'react'
import { Eye, FileText, Play, Info } from 'lucide-react'
import ImageOverlaySolver from '@/components/solver/ImageOverlaySolver'

interface Props {
  worksheet: {
    _id: string
    title: string
    description?: string
    grade: string
    subject: string
    topic?: string
    difficulty: string
    worksheetType: string
    overlayPages?: unknown
    questions?: unknown
    totalPoints: number
    estimatedTime?: number
  }
  details: React.ReactNode
}

export default function PreviewTabs({ worksheet, details }: Props) {
  const [tab, setTab] = useState<'details' | 'preview'>('details')

  return (
    <>
      <div className="card overflow-hidden mb-4">
        <div className="flex border-b border-gray-100 bg-gray-50">
          <button
            onClick={() => setTab('details')}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-colors -mb-px ${
              tab === 'details'
                ? 'border-indigo-600 text-indigo-700 bg-white'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <FileText className="w-4 h-4" /> Review Details
          </button>
          <button
            onClick={() => setTab('preview')}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-colors -mb-px ${
              tab === 'preview'
                ? 'border-indigo-600 text-indigo-700 bg-white'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <Play className="w-4 h-4" /> Try as Student
          </button>
        </div>
        {tab === 'preview' && (
          <div className="px-5 py-2.5 bg-amber-50 border-b border-amber-100 flex items-center gap-2 text-xs text-amber-700">
            <Info className="w-3.5 h-3.5 flex-shrink-0" />
            <span><strong>Preview mode</strong> — fill in answers like a student, submit to see live grading. <strong>Nothing is saved.</strong> Switch back to Review Details to publish.</span>
          </div>
        )}
      </div>

      {tab === 'details' && details}

      {tab === 'preview' && (
        <div className="card overflow-hidden">
          <div className="bg-fuchsia-50 border-b border-fuchsia-100 px-4 py-2 flex items-center gap-2 text-xs text-fuchsia-700">
            <Eye className="w-3.5 h-3.5" />
            <span>You are solving as if you were the student. Submit to see scoring.</span>
          </div>
          {worksheet.worksheetType === 'image_overlay' ? (
            <div className="relative">
              <ImageOverlaySolver
                worksheet={worksheet as unknown as Parameters<typeof ImageOverlaySolver>[0]['worksheet']}
                preview
              />
            </div>
          ) : (
            <div className="p-12 text-center text-gray-400">
              <p className="text-sm">Preview for Visual worksheets is not yet available.</p>
              <p className="text-xs mt-2">Use the Review Details tab to see the questions and answers.</p>
            </div>
          )}
        </div>
      )}
    </>
  )
}
