import { notFound } from 'next/navigation'
import { connectDB } from '@/lib/mongodb'
import Worksheet from '@/models/Worksheet'
import PublicWorksheetSolver from '@/components/solver/PublicWorksheetSolver'
import ImageOverlaySolver from '@/components/solver/ImageOverlaySolver'

// Fetch directly from DB — no HTTP call, works on any deployment
async function getWorksheet(code: string) {
  try {
    await connectDB()
    const worksheet = await Worksheet.findOne({
      shareCode: code,
      shareEnabled: true,
      status: 'published',
    }).lean()
    if (!worksheet) return null
    return JSON.parse(JSON.stringify(worksheet))
  } catch {
    return null
  }
}

export default async function PublicWorksheetPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const worksheet = await getWorksheet(code)
  if (!worksheet) notFound()

  if (worksheet.worksheetType === 'image_overlay') {
    return <ImageOverlaySolver worksheet={worksheet} />
  }

  return <PublicWorksheetSolver worksheet={worksheet} />
}
