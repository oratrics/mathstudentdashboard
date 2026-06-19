import { getAuthUser } from '@/lib/auth'
import { connectDB } from '@/lib/mongodb'
import Worksheet from '@/models/Worksheet'
import Submission from '@/models/Submission'
import '@/models/User'    // register User in case any populate is added later
import { FileText, Eye, CheckCircle2, TrendingUp, Plus, Edit, Send } from 'lucide-react'
import Link from 'next/link'
import { formatDate } from '@/lib/utils'

async function getCreatorStats(creatorId: string) {
  await connectDB()
  const [total, drafts, pending, published, ownedIds] = await Promise.all([
    Worksheet.countDocuments({ creatorId }),
    Worksheet.countDocuments({ creatorId, status: 'draft' }),
    Worksheet.countDocuments({ creatorId, status: 'pending_review' }),
    Worksheet.countDocuments({ creatorId, status: 'published' }),
    Worksheet.find({ creatorId }).distinct('_id'),
  ])
  const submissions = await Submission.find({ worksheetId: { $in: ownedIds } })
  const totalSubmissions = submissions.length
  const avgScore = submissions.length
    ? Math.round(submissions.reduce((sum, s) => sum + s.percentage, 0) / submissions.length)
    : 0
  const recent = await Worksheet.find({ creatorId }).sort({ updatedAt: -1 }).limit(5)
  return { total, drafts, pending, published, totalSubmissions, avgScore, recent }
}

export default async function CreatorDashboard() {
  const user = await getAuthUser()
  const stats = await getCreatorStats(user!.userId)

  const cards = [
    { label: 'Total Worksheets', value: stats.total, icon: FileText, color: 'text-indigo-600 bg-indigo-50', href: '/creator/worksheets' },
    { label: 'Pending Review', value: stats.pending, icon: Send, color: 'text-amber-600 bg-amber-50', href: '/creator/worksheets?status=pending_review' },
    { label: 'Published', value: stats.published, icon: CheckCircle2, color: 'text-green-600 bg-green-50', href: '/creator/worksheets?status=published' },
    { label: 'Avg Score %', value: `${stats.avgScore}%`, icon: TrendingUp, color: 'text-orange-600 bg-orange-50', href: '/creator/worksheets' },
  ]

  const statusBadge = (s: string) =>
    s === 'published' ? 'badge-green' :
    s === 'pending_review' ? 'badge-yellow' :
    s === 'draft' ? 'badge-blue' : 'badge-red'

  return (
    <div className="fade-in">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Creator Dashboard</h1>
          <p className="text-gray-500 mt-1">Welcome back, {user?.name}! Ready to build?</p>
        </div>
        <Link href="/creator/worksheets/new" className="btn-primary flex items-center gap-2 text-sm">
          <Plus className="w-4 h-4" /> New Worksheet
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {cards.map((c) => {
          const Icon = c.icon
          return (
            <Link key={c.label} href={c.href} className="card p-5 hover:shadow-md transition-shadow">
              <div className={`w-11 h-11 rounded-xl ${c.color} flex items-center justify-center mb-3`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="text-2xl font-extrabold text-gray-900">{c.value}</div>
              <div className="text-sm text-gray-500 mt-0.5">{c.label}</div>
            </Link>
          )
        })}
      </div>

      <div className="card">
        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-bold text-gray-900">Recent Worksheets</h2>
          <Link href="/creator/worksheets" className="text-sm text-indigo-600 font-semibold">View All →</Link>
        </div>
        <div className="divide-y divide-gray-50">
          {stats.recent.length === 0 ? (
            <div className="p-12 text-center">
              <FileText className="w-12 h-12 text-gray-200 mx-auto mb-4" />
              <h3 className="font-bold text-gray-700 mb-1">No worksheets yet</h3>
              <p className="text-gray-400 text-sm mb-5">Build your first interactive worksheet</p>
              <Link href="/creator/worksheets/new" className="btn-primary text-sm inline-flex items-center gap-2">
                <Plus className="w-4 h-4" /> Create Worksheet
              </Link>
            </div>
          ) : stats.recent.map((w: { _id: string; title: string; grade: string; subject: string; status: string; questions: unknown[]; updatedAt: Date }) => (
            <div key={w._id.toString()} className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-gray-900 truncate">{w.title}</div>
                <div className="text-xs text-gray-400 mt-0.5">
                  Grade {w.grade} • {w.subject} • {w.questions?.length || 0} items • {formatDate(w.updatedAt)}
                </div>
              </div>
              <div className="flex items-center gap-3 flex-shrink-0">
                <span className={`badge ${statusBadge(w.status)}`}>{w.status.replace('_', ' ')}</span>
                <Link href={`/creator/worksheets/${w._id}/edit`} className="text-indigo-600 text-xs font-semibold hover:text-indigo-700 flex items-center gap-1">
                  <Edit className="w-3.5 h-3.5" /> Edit
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
