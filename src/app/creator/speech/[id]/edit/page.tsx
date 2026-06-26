import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { getAuthUser } from '@/lib/auth'
import { serverFetch } from '@/lib/serverApi'
import SpeechAssignmentEditor from '@/components/speech/SpeechAssignmentEditor'

export default async function EditSpeechAssignmentPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser()
  if (!user) redirect('/login')
  const { id } = await params
  const result = await serverFetch<{ assignment: Record<string, unknown> | null }>(`/api/speech-assignments/${id}`).catch(() => null)
  if (!result?.assignment) notFound()
  const data = result.assignment
  return (
    <div className="fade-in">
      <div className="mb-6">
        <Link href="/creator/speech" className="flex items-center gap-1 text-sm text-gray-500 hover:text-indigo-600 mb-3">
          <ChevronLeft className="w-4 h-4" /> Back
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">Edit Speech Topic</h1>
        {data.status === 'published' && (
          <p className="text-xs text-amber-600 mt-2">
            ⚠️ Editing a published assignment moves it back to <strong>Pending Review</strong>.
          </p>
        )}
      </div>
      <SpeechAssignmentEditor initialData={data as unknown as Parameters<typeof SpeechAssignmentEditor>[0]['initialData']} />
    </div>
  )
}
