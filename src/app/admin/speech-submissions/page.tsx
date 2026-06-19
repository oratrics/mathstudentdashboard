import Link from 'next/link'
import { connectDB } from '@/lib/mongodb'
import SpeechSubmission from '@/models/SpeechSubmission'
import SpeechAssignment from '@/models/SpeechAssignment'
import '@/models/User'
import { formatDate } from '@/lib/utils'
import { Mic, Trophy } from 'lucide-react'

void SpeechAssignment  

export default async function AdminSpeechSubmissionsPage() {
  await connectDB()
  const subs = await SpeechSubmission.find()
    .populate('assignmentId', 'title topic grade subject')
    .sort({ submittedAt: -1 })
    .limit(200)

  const total = subs.length
  const avg = total ? Math.round(subs.reduce((s, x) => s + (x.metrics?.scores?.overall || 0), 0) / total) : 0
  const top = total ? Math.max(...subs.map(s => s.metrics?.scores?.overall || 0)) : 0

  const scoreColor = (p: number) =>
    p >= 80 ? 'text-green-600' : p >= 60 ? 'text-blue-600' : p >= 40 ? 'text-yellow-600' : 'text-red-500'

  return (
    <div className="fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Mic className="w-6 h-6 text-fuchsia-500" /> All Speech Reports
        </h1>
        <p className="text-gray-500 mt-0.5">{total} student speech submissions on platform</p>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <Stat icon={<Trophy className="w-5 h-5 text-amber-500" />} value={total} label="Reports" />
        <Stat icon={<Trophy className="w-5 h-5 text-green-500" />} value={`${avg}%`} label="Average Score" />
        <Stat icon={<Trophy className="w-5 h-5 text-yellow-500" />} value={`${top}%`} label="Top Score" />
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Student</th>
                <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Topic</th>
                <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Voice / Pace / Conf / Body</th>
                <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Overall</th>
                <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Submitted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {subs.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-12 text-gray-400">No reports yet</td></tr>
              ) : subs.map(s => {
                const sc = s.metrics?.scores || ({} as { voice?: number; pacing?: number; confidence?: number; bodyLanguage?: number; overall?: number })
                return (
                  <tr key={s._id.toString()} className="hover:bg-gray-50">
                    <td className="px-5 py-3.5 font-semibold text-gray-900">{s.studentName || '—'}</td>
                    <td className="px-5 py-3.5">
                      {s.assignmentId ? (
                        <Link href={`/teacher/speech-submissions/${(s.assignmentId as { _id: { toString(): string } })._id}`}
                          className="text-indigo-600 hover:text-indigo-700 font-semibold">
                          {(s.assignmentId as { title?: string }).title || 'Untitled'}
                        </Link>
                      ) : <span className="text-gray-400 italic">deleted</span>}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-gray-600">
                      <span className="text-fuchsia-600 font-semibold">{sc.voice ?? 0}</span> /{' '}
                      <span className="text-blue-600 font-semibold">{sc.pacing ?? 0}</span> /{' '}
                      <span className="text-green-600 font-semibold">{sc.confidence ?? 0}</span> /{' '}
                      <span className="text-rose-600 font-semibold">{sc.bodyLanguage ?? 0}</span>
                    </td>
                    <td className={`px-5 py-3.5 font-bold ${scoreColor(sc.overall ?? 0)}`}>{sc.overall ?? 0}%</td>
                    <td className="px-5 py-3.5 text-gray-400 text-xs">{formatDate(s.submittedAt)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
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
