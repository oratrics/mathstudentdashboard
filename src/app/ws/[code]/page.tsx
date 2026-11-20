import { notFound } from 'next/navigation'
import PublicWorksheetSolver from '@/components/solver/PublicWorksheetSolver'
import ImageOverlaySolver from '@/components/solver/ImageOverlaySolver'

import { SERVER_API_BASE as API } from '@/lib/serverApi'

async function getWorksheet(code: string) {
  try {
    const res = await fetch(`${API}/api/public/worksheet/${code}`, { cache: 'no-store' })
    if (!res.ok) return null
    const data = await res.json()
    return data.worksheet || null
  } catch {
    return null
  }
}

export default async function PublicWorksheetPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const worksheet = await getWorksheet(code)
  if (!worksheet) notFound()

  if (worksheet.worksheetType === 'image_overlay') {
    return <ImageOverlaySolver worksheet={worksheet} submitOnTop={Boolean(worksheet.submitOnTop)} />
  }

  return <PublicWorksheetSolver worksheet={worksheet} />
}
