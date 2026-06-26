import { getAuthUser } from '@/lib/auth'
import { serverFetch } from '@/lib/serverApi'
import { FileText, Clock, CheckCircle2, TrendingUp, Eye, Users, Trophy, Award } from 'lucide-react'
import Link from 'next/link'
import { formatDate } from '@/lib/utils'

interface TeacherStats {
  pending: number
  published: number
  reviewedByMe: number
  totalSubmissions: number
  uniqueStudents: number
  avgScore: number
  recentPending: { _id: string; title: string; grade: string; subject: string; creatorId: { name?: string }; updatedAt: string }[]
  recentSubmissions: { _id: string; studentName: string; worksheetId: { title?: string }; percentage: number; submittedAt: string }[]
}

export default async function TeacherDashboard() {
  const user = await getAuthUser()
  const { stats } = await serverFetch<{ stats: TeacherStats }>('/api/analytics')

  const cards = [
    { label: 'Pending Review', value: stats.pending, icon: Clock, color: 'text-amber-600 bg-amber-50', href: '/teacher/review' },
    { label: 'Published', value: stats.published, icon: CheckCircle2, color: 'text-green-600 bg-green-50', href: '/teacher/published' },
    { label: 'Reviewed by Me', value: stats.reviewedByMe, icon: Award, color: 'text-purple-600 bg-purple-50', href: '/teacher/published' },
    { label: 'Total Submissions', value: stats.totalSubmissions, icon: Trophy, color: 'text-rose-600 bg-rose-50', href: '/teacher/submissions' },
    { label: 'Students Reached', value: stats.uniqueStudents, icon: Users, color: 'text-indigo-600 bg-indigo-50', href: '/teacher/submissions' },
    { label: 'Avg Score %', value: `${stats.avgScore}%`, icon: TrendingUp, color: 'text-orange-600 bg-orange-50', href: '/teacher/submissions' },
  ]

  return (
    <div className="fade-in">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Teacher Dashboard</h1>
        <p className="text-gray-500 mt-1">Welcome, {user?.name}! Review and publish worksheets for students.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
        {cards.map((c) => {
          const Icon = c.icon
          return (
            <Link key={c.label} href={c.href} className="card p-4 hover:shadow-md transition-shadow">
              <div className={`w-10 h-10 rounded-xl ${c.color} flex items-center justify-center mb-2.5`}>
                <Icon className="w-4 h-4" />
              </div>
              <div className="text-xl font-extrabold text-gray-900 leading-tight">{c.value}</div>
              <div className="text-xs text-gray-500 mt-0.5">{c.label}</div>
            </Link>
          )
        })}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card">
          <div className="p-5 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-bold text-gray-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-500" /> Awaiting Review
            </h2>
            <Link href="/teacher/review" className="text-sm text-indigo-600 font-semibold">View All →</Link>
          </div>
          <div className="divide-y divide-gray-50">
            {stats.recentPending.length === 0 ? (
              <div className="p-8 text-center">
                <CheckCircle2 className="w-10 h-10 text-green-200 mx-auto mb-3" />
                <p className="text-gray-400 text-sm">All caught up! No worksheets pending review.</p>
              </div>
            ) : stats.recentPending.map((w) => (
              <Link key={w._id} href={`/teacher/review/${w._id}`} className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-gray-900 truncate">{w.title}</div>
                  <div className="text-xs text-gray-400 mt-0.5">
                    By {w.creatorId?.name || 'Unknown'} • Grade {w.grade} • {w.subject}
                  </div>
                </div>
                <Eye className="w-4 h-4 text-indigo-500 flex-shrink-0" />
              </Link>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="p-5 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-bold text-gray-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-rose-500" /> Recent Submissions
            </h2>
            <Link href="/teacher/submissions" className="text-sm text-indigo-600 font-semibold">View All →</Link>
          </div>
          <div className="divide-y divide-gray-50">
            {stats.recentSubmissions.length === 0 ? (
              <div className="p-8 text-center text-gray-400 text-sm">No submissions yet</div>
            ) : stats.recentSubmissions.map((s) => (
              <div key={s._id} className="p-4 flex items-center justify-between">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-gray-900">{s.studentName}</div>
                  <div className="text-xs text-gray-400 truncate">{s.worksheetId?.title || '—'} • {formatDate(s.submittedAt)}</div>
                </div>
                <div className={`text-sm font-bold flex-shrink-0 ml-2 ${s.percentage >= 70 ? 'text-green-600' : s.percentage >= 40 ? 'text-yellow-600' : 'text-red-500'}`}>
                  {s.percentage}%
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
