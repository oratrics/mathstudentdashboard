import { notFound } from 'next/navigation'
import { connectDB } from '@/lib/mongodb'
import SpeechAssignment from '@/models/SpeechAssignment'
import SpeechRecorder from '@/components/speech/SpeechRecorder'

async function getAssignment(code: string) {
  try {
    await connectDB()
    const a = await SpeechAssignment.findOne({
      shareCode: code, shareEnabled: true, status: 'published',
    }).lean()
    if (!a) return null
    return JSON.parse(JSON.stringify(a))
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
