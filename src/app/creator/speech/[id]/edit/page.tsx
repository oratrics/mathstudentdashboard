import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { connectDB } from '@/lib/mongodb'
import { getAuthUser } from '@/lib/auth'
import SpeechAssignment from '@/models/SpeechAssignment'
import SpeechAssignmentEditor from '@/components/speech/SpeechAssignmentEditor'
import { isValidObjectId } from '@/lib/security'

export default async function EditSpeechAssignmentPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser()
  if (!user) redirect('/login')
  const { id } = await params
  if (!isValidObjectId(id)) notFound()
  await connectDB()
  const a = await SpeechAssignment.findById(id).lean() as Record<string, unknown> | null
  if (!a) notFound()
  if (user.role === 'creator' && String(a.creatorId) !== user.userId) redirect('/creator/speech')
  const data = JSON.parse(JSON.stringify(a))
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
      <SpeechAssignmentEditor initialData={data} />
    </div>
  )
}
