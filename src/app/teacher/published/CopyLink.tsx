'use client'

import { useState } from 'react'
import { Share2, Check, Link2 } from 'lucide-react'
import toast from 'react-hot-toast'

export default function CopyLink({ shareCode }: { shareCode: string }) {
  const [copied, setCopied] = useState(false)

  function copy() {
    const url = `${window.location.origin}/ws/${shareCode}`
    navigator.clipboard.writeText(url)
    setCopied(true)
    toast.success('Share link copied!')
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="bg-indigo-50 rounded-xl p-3 flex items-center gap-2">
      <Link2 className="w-3.5 h-3.5 text-indigo-500 flex-shrink-0" />
      <span className="text-xs text-indigo-600 font-mono truncate flex-1">/ws/{shareCode}</span>
      <button onClick={copy} className="flex-shrink-0">
        {copied ? <Check className="w-4 h-4 text-green-600" /> : <Share2 className="w-4 h-4 text-indigo-600" />}
      </button>
    </div>
  )
}
