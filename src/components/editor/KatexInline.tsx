'use client'

import { useEffect, useRef } from 'react'

interface Props {
  tex: string
  displayMode?: boolean
  className?: string
  errorColor?: string
}

// Lightweight KaTeX renderer — dynamically imports KaTeX to keep main bundle small.
export default function KatexInline({ tex, displayMode = false, className, errorColor = '#EF4444' }: Props) {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    let cancelled = false
    const node = ref.current
    if (!node) return
    if (!tex || !tex.trim()) {
      node.innerHTML = ''
      return
    }
    ;(async () => {
      try {
        const katex = (await import('katex')).default
        await import('katex/dist/katex.min.css')
        if (cancelled || !ref.current) return
        ref.current.innerHTML = katex.renderToString(tex, {
          throwOnError: false,
          displayMode,
          errorColor,
          strict: 'ignore',
        })
      } catch {
        if (ref.current) ref.current.textContent = tex
      }
    })()
    return () => { cancelled = true }
  }, [tex, displayMode, errorColor])

  return <span ref={ref} className={className} />
}
