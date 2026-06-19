import { notFound, redirect } from 'next/navigation'
import { connectDB } from '@/lib/mongodb'
import { getAuthUser } from '@/lib/auth'
import Worksheet from '@/models/Worksheet'
import VisualEditor from '@/components/editor/VisualEditor'
import ImageOverlayEditor from '@/components/editor/ImageOverlayEditor'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'

export default async function EditWorksheetPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser()
  if (!user) redirect('/login')

  await connectDB()
  const { id } = await params
  const worksheet = await Worksheet.findById(id).lean() as Record<string, unknown> | null
  if (!worksheet) notFound()

  // Owner check
  if (user.role === 'creator' && String(worksheet.creatorId) !== user.userId) {
    redirect('/creator/worksheets')
  }

  const data = JSON.parse(JSON.stringify(worksheet))

  const isOverlay = data.worksheetType === 'image_overlay'

  return (
    <div className="fade-in">
      <div className="px-4 lg:px-6 py-3 border-b border-gray-200 bg-white flex items-center gap-3 sticky top-0 z-30">
        <Link href="/creator/worksheets" className="flex items-center gap-1 text-sm text-gray-500 hover:text-indigo-600 font-semibold">
          <ChevronLeft className="w-4 h-4" /> Back
        </Link>
        <div className="h-5 w-px bg-gray-200" />
        <h1 className="text-base font-bold text-gray-900 truncate">Edit Worksheet</h1>
        {data.status === 'published' && (
          <span className="hidden md:inline text-xs text-amber-600 ml-2">
            ⚠️ Editing will revert to Pending Review
          </span>
        )}
      </div>
      {isOverlay
        ? <ImageOverlayEditor initialData={data} />
        : <div className="p-6"><VisualEditor initialData={data} /></div>
      }
    </div>
  )
}
