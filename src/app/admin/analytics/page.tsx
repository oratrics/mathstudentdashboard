import { connectDB } from '@/lib/mongodb'
import User from '@/models/User'
import Worksheet from '@/models/Worksheet'
import Submission from '@/models/Submission'

export default async function AdminAnalyticsPage() {
  await connectDB()

  const [creators, teachers, totalWorksheets, pending, published, submissions] = await Promise.all([
    User.countDocuments({ role: 'creator', isActive: true }),
    User.countDocuments({ role: 'teacher', isActive: true }),
    Worksheet.countDocuments({}),
    Worksheet.countDocuments({ status: 'pending_review' }),
    Worksheet.countDocuments({ status: 'published' }),
    Submission.find().sort({ submittedAt: -1 }).limit(500),
  ])

  const totalSubmissions = submissions.length
  const uniqueStudents = new Set(submissions.map(s => s.studentEmail)).size
  const avgScore = totalSubmissions
    ? Math.round(submissions.reduce((s, x) => s + x.percentage, 0) / totalSubmissions)
    : 0

  return (
    <div className="fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Platform Analytics</h1>
        <p className="text-gray-500 mt-0.5">Overview of all Oratrics Work Sheet activity</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Active Creators', value: creators },
          { label: 'Active Teachers', value: teachers },
          { label: 'Worksheets', value: totalWorksheets },
          { label: 'Pending Review', value: pending },
          { label: 'Published', value: published },
          { label: 'Total Submissions', value: totalSubmissions },
          { label: 'Unique Students', value: uniqueStudents },
          { label: 'Platform Avg Score', value: `${avgScore}%` },
        ].map((s) => (
          <div key={s.label} className="card p-5">
            <div className="text-2xl font-extrabold text-gray-900">{s.value}</div>
            <div className="text-sm text-gray-500 mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="card p-5">
        <h3 className="font-bold text-gray-900 mb-4">Score Distribution (last 500 submissions)</h3>
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { label: 'Excellent (≥90%)', count: submissions.filter(s => s.percentage >= 90).length, color: 'bg-green-100 text-green-700' },
            { label: 'Good (70–89%)', count: submissions.filter(s => s.percentage >= 70 && s.percentage < 90).length, color: 'bg-blue-100 text-blue-700' },
            { label: 'Average (40–69%)', count: submissions.filter(s => s.percentage >= 40 && s.percentage < 70).length, color: 'bg-yellow-100 text-yellow-700' },
            { label: 'Below (20–39%)', count: submissions.filter(s => s.percentage >= 20 && s.percentage < 40).length, color: 'bg-orange-100 text-orange-700' },
            { label: 'Critical (<20%)', count: submissions.filter(s => s.percentage < 20).length, color: 'bg-red-100 text-red-700' },
          ].map((d) => (
            <div key={d.label} className={`${d.color} rounded-xl p-4 text-center`}>
              <div className="text-2xl font-extrabold">{d.count}</div>
              <div className="text-xs font-semibold mt-1">{d.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
