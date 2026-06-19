import { NextResponse } from 'next/server'
import { connectDB } from '@/lib/mongodb'
import { getAuthUser } from '@/lib/auth'
import Submission from '@/models/Submission'
import Worksheet from '@/models/Worksheet'
import User from '@/models/User'

export async function GET() {
  try {
    const authUser = await getAuthUser()
    if (!authUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    await connectDB()

    if (authUser.role === 'creator') {
      const ownedIds = await Worksheet.find({ creatorId: authUser.userId }).distinct('_id')
      const [totalWorksheets, pending, published, submissions] = await Promise.all([
        Worksheet.countDocuments({ creatorId: authUser.userId }),
        Worksheet.countDocuments({ creatorId: authUser.userId, status: 'pending_review' }),
        Worksheet.countDocuments({ creatorId: authUser.userId, status: 'published' }),
        Submission.find({ worksheetId: { $in: ownedIds } }),
      ])
      const totalSubmissions = submissions.length
      const uniqueStudents = new Set(submissions.map(s => s.studentEmail)).size
      const avgScore = totalSubmissions
        ? Math.round(submissions.reduce((sum, s) => sum + s.percentage, 0) / totalSubmissions)
        : 0
      return NextResponse.json({
        stats: { totalWorksheets, pending, published, totalSubmissions, uniqueStudents, avgScore },
      })
    }

    if (authUser.role === 'teacher') {
      const [pending, published, submissions] = await Promise.all([
        Worksheet.countDocuments({ status: 'pending_review' }),
        Worksheet.countDocuments({ status: 'published' }),
        Submission.find({}),
      ])
      const reviewedByMe = await Worksheet.countDocuments({ reviewedById: authUser.userId })
      const totalSubmissions = submissions.length
      const uniqueStudents = new Set(submissions.map(s => s.studentEmail)).size
      const avgScore = totalSubmissions
        ? Math.round(submissions.reduce((sum, s) => sum + s.percentage, 0) / totalSubmissions)
        : 0
      return NextResponse.json({
        stats: { pending, published, reviewedByMe, totalSubmissions, uniqueStudents, avgScore },
      })
    }

    if (authUser.role === 'super_admin') {
      const [creators, teachers, totalWorksheets, pending, published, totalSubmissions] = await Promise.all([
        User.countDocuments({ role: 'creator', isActive: true }),
        User.countDocuments({ role: 'teacher', isActive: true }),
        Worksheet.countDocuments({}),
        Worksheet.countDocuments({ status: 'pending_review' }),
        Worksheet.countDocuments({ status: 'published' }),
        Submission.countDocuments({}),
      ])
      return NextResponse.json({
        stats: { creators, teachers, totalWorksheets, pending, published, totalSubmissions },
      })
    }

    return NextResponse.json({ stats: {} })
  } catch (err) {
    console.error('analytics error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
