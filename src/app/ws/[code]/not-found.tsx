import Link from 'next/link'
import { BookOpen } from 'lucide-react'

export default function WorksheetNotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-gray-50">
      <div className="text-center">
        <div className="text-7xl mb-4">🔍</div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Worksheet Not Found</h1>
        <p className="text-gray-500 mb-6">This worksheet link may be expired or not published yet.</p>
        <Link href="/" className="btn-primary inline-flex items-center gap-2">
          <BookOpen className="w-4 h-4" /> Go Home
        </Link>
      </div>
    </div>
  )
}
