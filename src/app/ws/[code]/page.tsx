import { notFound } from 'next/navigation'
import PublicWorksheetSolver from '@/components/solver/PublicWorksheetSolver'
import ImageOverlaySolver from '@/components/solver/ImageOverlaySolver'

import { SERVER_API_BASE as API } from '@/lib/serverApi'

// Grade 1 · Module 1 · Topic 1.1 "Numbers Up to 10" — Easy/Medium/Advanced —
// same submitOnTop trial as WorksheetsClient's SUBMIT_ON_TOP_IDS.
const SUBMIT_ON_TOP_IDS = new Set([
  '6ab20fdcf3ff849c85450beb',
  '6ab20fddf3ff849c85450c0c',
  '6ab20fddf3ff849c85450c2d',
])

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
    return <ImageOverlaySolver worksheet={worksheet} submitOnTop={SUBMIT_ON_TOP_IDS.has(worksheet._id)} />
  }

  return <PublicWorksheetSolver worksheet={worksheet} />
}
