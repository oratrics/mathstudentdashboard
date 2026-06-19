import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import SpeechAssignmentEditor from '@/components/speech/SpeechAssignmentEditor'

export default function NewSpeechAssignmentPage() {
  return (
    <div className="fade-in">
      <div className="mb-6">
        <Link href="/creator/speech" className="flex items-center gap-1 text-sm text-gray-500 hover:text-indigo-600 mb-3">
          <ChevronLeft className="w-4 h-4" /> Back to Speech Practice
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">🎤 New Speech Topic</h1>
        <p className="text-gray-500 mt-1">Set a topic, students will record themselves and get an automatic report.</p>
      </div>
      <SpeechAssignmentEditor />
    </div>
  )
}
