'use client'

import { useState } from 'react'
import { ChevronDown, ChevronUp, Download } from 'lucide-react'
import SpeechReport from '@/components/speech/SpeechReport'
import type { ISpeechMetrics } from '@/models/SpeechSubmission'

interface Sub {
  _id: string
  studentName: string
  studentEmail?: string
  transcript: string
  metrics: ISpeechMetrics
  submittedAt: string
}

interface Props {
  submissions: Sub[]
  formatDateStr: (d: Date | string) => string
  topic: string
}

function scoreColor(p: number) {
  return p >= 80 ? 'text-green-600' : p >= 60 ? 'text-blue-600' : p >= 40 ? 'text-yellow-600' : 'text-red-500'
}

export default function SubmissionAccordion({ submissions, formatDateStr, topic }: Props) {
  const [openId, setOpenId] = useState<string | null>(null)

  function downloadReport(s: Sub) {
    // Render the report off-screen then print via the existing report print CSS.
    setOpenId(s._id)
    setTimeout(() => {
      document.body.classList.add('printing-report')
      setTimeout(() => {
        window.print()
        setTimeout(() => document.body.classList.remove('printing-report'), 200)
      }, 100)
    }, 100)
  }

  return (
    <div className="card overflow-hidden">
      <div className="px-5 py-3 bg-gray-50 border-b border-gray-100 text-xs text-gray-500 no-print">
        Click a row to see the full report card
      </div>
      <div className="divide-y divide-gray-100">
        {submissions.map(s => {
          const isOpen = openId === s._id
          const overall = s.metrics?.scores?.overall || 0
          return (
            <div key={s._id}>
              <button onClick={() => setOpenId(p => p === s._id ? null : s._id)}
                className="w-full flex items-center gap-3 px-5 py-4 hover:bg-indigo-50/30 transition-colors no-print">
                <div className="text-gray-400">
                  {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </div>
                <div className="flex-1 min-w-0 text-left">
                  <div className="font-semibold text-gray-900">{s.studentName}</div>
                  <div className="text-xs text-gray-400">{formatDateStr(s.submittedAt)}</div>
                </div>
                <div className="flex items-center gap-4 text-xs">
                  <div>
                    <span className="text-fuchsia-600 font-semibold">{s.metrics?.scores?.voice || 0}</span>
                    <span className="text-gray-300"> · </span>
                    <span className="text-blue-600 font-semibold">{s.metrics?.scores?.pacing || 0}</span>
                    <span className="text-gray-300"> · </span>
                    <span className="text-green-600 font-semibold">{s.metrics?.scores?.confidence || 0}</span>
                  </div>
                  <div className={`text-xl font-extrabold ${scoreColor(overall)}`}>{overall}%</div>
                  <button onClick={e => { e.stopPropagation(); downloadReport(s) }}
                    className="p-1.5 text-indigo-500 hover:bg-indigo-100 rounded-lg"
                    title="Download PDF report">
                    <Download className="w-3.5 h-3.5" />
                  </button>
                </div>
              </button>
              {isOpen && (
                <div className="p-5 bg-gray-50/60">
                  <SpeechReport
                    metrics={s.metrics}
                    transcript={s.transcript}
                    studentName={s.studentName}
                    topic={topic}
                    date={s.submittedAt}
                  />
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
