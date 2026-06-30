'use client'

import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
// comment 
export default function CreatorMain({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isEditor = /^\/creator\/worksheets\/(new|[^/]+\/edit)$/.test(pathname)

  return (
    <main className="flex-1 overflow-y-auto">
      <div className={cn(isEditor ? '' : 'max-w-7xl mx-auto p-6 lg:p-8')}>
        {children}
      </div>
    </main>
  )
}
