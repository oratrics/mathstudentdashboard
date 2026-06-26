import { serverFetch } from '@/lib/serverApi'

interface AnalyticsStats {
  creators: number; teachers: number; totalWorksheets: number
  pending: number; published: number; submissions: number
  uniqueStudents: number; avgScore: number
  scoreDistribution: { excellent: number; good: number; average: number; below: number; critical: number }
}

export default async function AdminAnalyticsPage() {
  const { stats } = await serverFetch<{ stats: AnalyticsStats }>('/api/analytics')

  const creators = stats.creators
  const teachers = stats.teachers
  const totalWorksheets = stats.totalWorksheets
  const pending = stats.pending
  const published = stats.published
  const totalSubmissions = stats.submissions
  const uniqueStudents = stats.uniqueStudents
  const avgScore = stats.avgScore
  const dist = stats.scoreDistribution || { excellent: 0, good: 0, average: 0, below: 0, critical: 0 }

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
            { label: 'Excellent (≥90%)', count: dist.excellent, color: 'bg-green-100 text-green-700' },
            { label: 'Good (70–89%)', count: dist.good, color: 'bg-blue-100 text-blue-700' },
            { label: 'Average (40–69%)', count: dist.average, color: 'bg-yellow-100 text-yellow-700' },
            { label: 'Below (20–39%)', count: dist.below, color: 'bg-orange-100 text-orange-700' },
            { label: 'Critical (<20%)', count: dist.critical, color: 'bg-red-100 text-red-700' },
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
