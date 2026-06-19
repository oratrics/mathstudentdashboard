'use client'

import { useState } from 'react'
import { Mail, ChevronDown, ChevronUp, CheckCircle2, XCircle, Clock } from 'lucide-react'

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

interface FieldEntry {
  id: string
  fieldType: string
  label?: string
  correctAnswer?: string
  options?: string[]
  text?: string
  pageNumber: number
  orderOnPage: number
}

interface Props {
  submissions: SubmissionLite[]
  showEmailCol: boolean
  fieldMap: Record<string, FieldEntry>
  formatDateStr: (d: Date | string) => string
}

function scoreColor(p: number) {
  return p >= 85 ? 'text-green-600' : p >= 60 ? 'text-blue-600' : p >= 40 ? 'text-yellow-600' : 'text-red-500'
}
function fmtTime(s?: number) {
  if (!s) return '—'
  return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`
}
function shortAnswer(a: unknown): string {
  if (a == null) return '—'
  if (typeof a === 'string') return a.slice(0, 80) || '—'
  try { return JSON.stringify(a).slice(0, 80) } catch { return String(a).slice(0, 80) }
}

export default function SubmissionRows({ submissions, showEmailCol, fieldMap, formatDateStr }: Props) {
  const [expanded, setExpanded] = useState<string | null>(null)

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 border-b border-gray-100">
          <tr>
            <th className="w-8 px-3 py-3.5" />
            <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Student</th>
            {showEmailCol && <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Email</th>}
            <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Score</th>
            <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Time</th>
            <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Submitted</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {submissions.map(s => {
            const isOpen = expanded === s._id
            const ordered = [...(s.answers || [])]
              .filter(a => a.fieldId && fieldMap[a.fieldId])
              .sort((a, b) => {
                const fa = fieldMap[a.fieldId!]
                const fb = fieldMap[b.fieldId!]
                if (fa.pageNumber !== fb.pageNumber) return fa.pageNumber - fb.pageNumber
                return fa.orderOnPage - fb.orderOnPage
              })
            return (
              <>
                <tr key={s._id}
                  onClick={() => setExpanded(p => p === s._id ? null : s._id)}
                  className="hover:bg-indigo-50/30 cursor-pointer transition-colors">
                  <td className="px-3 py-3.5 text-gray-400">
                    {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </td>
                  <td className="px-5 py-3.5 font-semibold text-gray-900">{s.studentName || '—'}</td>
                  {showEmailCol && (
                    <td className="px-5 py-3.5 text-gray-500">
                      {s.studentEmail
                        ? <span className="flex items-center gap-1 truncate"><Mail className="w-3.5 h-3.5" /> {s.studentEmail}</span>
                        : <span className="text-gray-300 italic">—</span>}
                    </td>
                  )}
                  <td className={`px-5 py-3.5 font-bold ${scoreColor(s.percentage)}`}>
                    {s.percentage}% <span className="text-gray-400 font-normal text-xs">({s.totalScore}/{s.maxScore})</span>
                  </td>
                  <td className="px-5 py-3.5 text-gray-500">
                    <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {fmtTime(s.timeTaken)}</span>
                  </td>
                  <td className="px-5 py-3.5 text-gray-400 text-xs">{formatDateStr(s.submittedAt)}</td>
                </tr>
                {isOpen && (
                  <tr>
                    <td colSpan={showEmailCol ? 6 : 5} className="bg-gray-50/60 p-0">
                      <div className="p-5 space-y-2">
                        <div className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                          Answer Breakdown ({ordered.length} {ordered.length === 1 ? 'question' : 'questions'})
                        </div>
                        {ordered.length === 0 ? (
                          <div className="text-xs text-gray-400 italic p-4">No question-level answers recorded.</div>
                        ) : (
                          <div className="grid gap-1.5">
                            {ordered.map((a, i) => {
                              const field = fieldMap[a.fieldId!]
                              return (
                                <div key={i} className={`p-2.5 rounded-lg border ${
                                  a.isCorrect ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'
                                } flex items-start gap-2.5`}>
                                  <div className={`w-6 h-6 rounded flex-shrink-0 flex items-center justify-center text-white font-bold text-xs ${
                                    a.isCorrect ? 'bg-green-500' : 'bg-red-500'
                                  }`}>
                                    {a.isCorrect ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                                  </div>
                                  <div className="flex-1 min-w-0 text-xs">
                                    <div className="flex items-center gap-2 mb-0.5">
                                      <span className="font-bold text-gray-700">
                                        Q{field.orderOnPage}
                                      </span>
                                      <span className="text-[10px] text-gray-400 uppercase tracking-wide bg-white px-1.5 rounded">
                                        {field.fieldType}
                                      </span>
                                      <span className="text-[10px] text-gray-400">Page {field.pageNumber}</span>
                                      <span className="text-[10px] font-bold ml-auto" style={{ color: a.isCorrect ? '#059669' : '#DC2626' }}>
                                        {a.pointsEarned || 0} pt
                                      </span>
                                    </div>
                                    <div className="flex flex-wrap gap-3 text-[11px]">
                                      <span className="text-gray-700">
                                        <strong>Student:</strong> <code className="bg-white px-1 rounded">{shortAnswer(a.answer)}</code>
                                      </span>
                                      {!a.isCorrect && field.correctAnswer && (
                                        <span className="text-green-700">
                                          <strong>Correct:</strong> <code className="bg-white px-1 rounded">{field.correctAnswer}</code>
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                )}
              </>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
