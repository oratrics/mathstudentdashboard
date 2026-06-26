import { notFound } from 'next/navigation'
import SpeechRecorder from '@/components/speech/SpeechRecorder'

const API = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000').replace(/\/$/, '')

async function getAssignment(code: string) {
  try {
    const res = await fetch(`${API}/api/public/speech-assignment/${code}`, { cache: 'no-store' })
    if (!res.ok) return null
    const data = await res.json()
    return data.assignment || null
  } catch {
    return null
  }
}

export default async function PublicSpeechPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const assignment = await getAssignment(code)
  if (!assignment) notFound()
  return <SpeechRecorder assignment={assignment} />
}
