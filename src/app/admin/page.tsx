import { getAuthUser } from '@/lib/auth'
import { connectDB } from '@/lib/mongodb'
import User from '@/models/User'
import Worksheet from '@/models/Worksheet'
import Submission from '@/models/Submission'
import { Users, FileText, TrendingUp, Clock, Trophy, CheckCircle2, Edit3 } from 'lucide-react'
import Link from 'next/link'
import { formatDate } from '@/lib/utils'

async function getStats() {
  await connectDB()
  const [creators, teachers, totalWorksheets, pending, published, drafts, submissions, allSubmissions] = await Promise.all([
    User.countDocuments({ role: 'creator', isActive: true }),
    User.countDocuments({ role: 'teacher', isActive: true }),
    Worksheet.countDocuments({}),
    Worksheet.countDocuments({ status: 'pending_review' }),
    Worksheet.countDocuments({ status: 'published' }),
    Worksheet.countDocuments({ status: 'draft' }),
    Submission.countDocuments({}),
    Submission.find({}, { studentEmail: 1, percentage: 1 }),
  ])
  const uniqueStudents = new Set(allSubmissions.map(s => s.studentEmail)).size
  const avgScore = allSubmissions.length
    ? Math.round(allSubmissions.reduce((sum, s) => sum + s.percentage, 0) / allSubmissions.length)
    : 0
  const recentUsers = await User.find({})
    .select('name email role createdAt')
    .sort({ createdAt: -1 })
    .limit(5)
  const recentSubmissions = await Submission.find({})
    .populate('worksheetId', 'title')
    .sort({ submittedAt: -1 })
    .limit(5)
  return {
    creators, teachers, totalWorksheets,
    pending, published, drafts,
    submissions, uniqueStudents, avgScore,
    recentUsers, recentSubmissions,
  }
}

export default async function AdminDashboard() {
  const user = await getAuthUser()
  const stats = await getStats()

  const cards = [
    { label: 'Creators', value: stats.creators, icon: Users, color: 'text-indigo-600 bg-indigo-50', href: '/admin/users?role=creator' },
    { label: 'Teachers', value: stats.teachers, icon: Users, color: 'text-purple-600 bg-purple-50', href: '/admin/users?role=teacher' },
    { label: 'Worksheets', value: stats.totalWorksheets, icon: FileText, color: 'text-green-600 bg-green-50', href: '/admin/worksheets' },
    { label: 'Pending Review', value: stats.pending, icon: Clock, color: 'text-amber-600 bg-amber-50', href: '/admin/worksheets?status=pending_review' },
    { label: 'Submissions', value: stats.submissions, icon: Trophy, color: 'text-rose-600 bg-rose-50', href: '/admin/analytics' },
    { label: 'Unique Students', value: stats.uniqueStudents, icon: Users, color: 'text-cyan-600 bg-cyan-50', href: '/admin/analytics' },
    { label: 'Avg Score %', value: `${stats.avgScore}%`, icon: TrendingUp, color: 'text-orange-600 bg-orange-50', href: '/admin/analytics' },
    { label: 'Published', value: stats.published, icon: CheckCircle2, color: 'text-green-600 bg-green-50', href: '/admin/worksheets?status=published' },
  ]

  const roleBadge = (r: string) =>
    r === 'super_admin' ? 'badge-purple' :
    r === 'creator' ? 'badge-blue' : 'badge-green'

  return (
    <div className="fade-in">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-500 mt-1">Welcome back, {user?.name}! Here&apos;s an overview.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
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
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-gray-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-indigo-500" /> Worksheet Pipeline
            </h2>
          </div>
          <div className="space-y-3 text-sm">
            <Row label="📄 Drafts" value={stats.drafts} hint="Creator's private working copies" color="text-blue-600" />
            <Row label="⏳ Pending review" value={stats.pending} hint="Waiting for a teacher" color="text-amber-600" />
            <Row label="✅ Published" value={stats.published} hint="Live with share link" color="text-green-600" />
            <Row label="🎯 Submissions" value={stats.submissions} hint={`from ${stats.uniqueStudents} unique student${stats.uniqueStudents === 1 ? '' : 's'}`} color="text-rose-600" />
          </div>
        </div>

        <div className="card">
          <div className="p-5 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-bold text-gray-900 flex items-center gap-2">
              <Trophy className="w-4 h-4 text-rose-500" /> Latest Submissions
            </h2>
            <Link href="/admin/analytics" className="text-sm text-indigo-600 font-semibold">Analytics →</Link>
          </div>
          <div className="divide-y divide-gray-50">
            {stats.recentSubmissions.length === 0 ? (
              <div className="p-8 text-center text-gray-400 text-sm">No submissions yet</div>
            ) : stats.recentSubmissions.map((s: { _id: string; studentName: string; worksheetId: { title?: string }; percentage: number; submittedAt: Date }) => (
              <div key={s._id.toString()} className="p-4 flex items-center justify-between">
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

      <div className="card mt-6">
        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-bold text-gray-900 flex items-center gap-2">
            <Edit3 className="w-4 h-4 text-indigo-500" /> Recent Users
          </h2>
          <Link href="/admin/users" className="text-sm text-indigo-600 font-semibold hover:text-indigo-700">View All →</Link>
        </div>
        <div className="divide-y divide-gray-50">
          {stats.recentUsers.map((u: { _id: string; name: string; email: string; role: string; createdAt: Date }) => (
            <div key={u._id.toString()} className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-full gradient-primary flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                  {u.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-gray-900 truncate">{u.name}</div>
                  <div className="text-xs text-gray-400 truncate">{u.email} • joined {formatDate(u.createdAt)}</div>
                </div>
              </div>
              <span className={`badge ${roleBadge(u.role)} flex-shrink-0 ml-2`}>
                {u.role.replace('_', ' ')}
              </span>
            </div>
          ))}
          {stats.recentUsers.length === 0 && (
            <div className="p-8 text-center text-gray-400">No users yet. Create creators and teachers from the Users page.</div>
          )}
        </div>
      </div>
    </div>
  )
}

function Row({ label, value, hint, color }: { label: string; value: number; hint: string; color: string }) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <div className="text-gray-700 font-semibold">{label}</div>
        <div className="text-xs text-gray-400">{hint}</div>
      </div>
      <strong className={color}>{value}</strong>
    </div>
  )
}
