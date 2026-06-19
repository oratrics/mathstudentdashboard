'use client'

import { useState } from 'react'
import KatexInline from '../editor/KatexInline'
import type { IOverlayField } from '@/models/Worksheet'

interface Props {
  field: IOverlayField
  value: string
  onChange: (v: string) => void
  submitted: boolean
  isCorrect?: boolean
}

const SYMBOLS: { label: string; insert: string; cursorOffset?: number }[] = [
  { label: '√', insert: '\\sqrt{}', cursorOffset: -1 },
  { label: 'x²', insert: '^{2}', cursorOffset: 0 },
  { label: 'xⁿ', insert: '^{}', cursorOffset: -1 },
  { label: 'a⁄b', insert: '\\frac{}{}', cursorOffset: -3 },
  { label: '·', insert: ' \\cdot ', cursorOffset: 0 },
  { label: '÷', insert: ' \\div ', cursorOffset: 0 },
  { label: '±', insert: ' \\pm ', cursorOffset: 0 },
  { label: '≤', insert: ' \\le ', cursorOffset: 0 },
  { label: '≥', insert: ' \\ge ', cursorOffset: 0 },
  { label: '≠', insert: ' \\neq ', cursorOffset: 0 },
  { label: 'π', insert: '\\pi', cursorOffset: 0 },
  { label: 'θ', insert: '\\theta', cursorOffset: 0 },
  { label: '∞', insert: '\\infty', cursorOffset: 0 },
  { label: '∫', insert: '\\int_{}^{}', cursorOffset: -4 },
  { label: '∑', insert: '\\sum_{}^{}', cursorOffset: -4 },
  { label: 'sin', insert: '\\sin', cursorOffset: 0 },
  { label: 'cos', insert: '\\cos', cursorOffset: 0 },
  { label: 'log', insert: '\\log', cursorOffset: 0 },
]

export default function FormulaField({ field, value, onChange, submitted, isCorrect }: Props) {
  const [inputEl, setInputEl] = useState<HTMLInputElement | null>(null)

  function insertSymbol(insert: string, cursorOffset = 0) {
    if (!inputEl) { onChange(value + insert); return }
    const start = inputEl.selectionStart ?? value.length
    const end = inputEl.selectionEnd ?? value.length
    const next = value.slice(0, start) + insert + value.slice(end)
    onChange(next)
    requestAnimationFrame(() => {
      const pos = start + insert.length + cursorOffset
      inputEl.focus()
      inputEl.setSelectionRange(pos, pos)
    })
  }

  const borderColor = !submitted ? '#C4B5FD' : isCorrect ? '#10B981' : '#EF4444'
  const bg = !submitted ? 'rgba(255,255,255,0.95)' : isCorrect ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.08)'
  const fontSize = 'clamp(7px, 1.15vw, 13px)'

  return (
    <div className="w-full h-full flex flex-col rounded p-0.5"
      style={{ border: `2px solid ${borderColor}`, background: bg }}>
      {/* Input row */}
      <input
        ref={setInputEl}
        type="text"
        value={value}
        onChange={e => onChange(e.target.value)}
        disabled={submitted}
        placeholder={field.placeholder || 'Type LaTeX e.g. \\frac{1}{2}'}
        className="w-full px-1 py-0.5 outline-none bg-transparent font-mono"
        style={{ fontSize, color: '#5B21B6' }}
      />
      {/* Live preview */}
      <div className="flex-1 min-h-0 flex items-center justify-center overflow-auto px-1">
        {value
          ? <KatexInline tex={value} />
          : <span className="text-violet-300 italic" style={{ fontSize }}>preview…</span>}
      </div>
      {/* Symbol palette — only when actively answering */}
      {!submitted && (
        <div className="flex flex-wrap gap-0.5 mt-0.5 max-h-12 overflow-auto">
          {SYMBOLS.slice(0, 12).map(s => (
            <button
              key={s.label}
              onClick={e => { e.stopPropagation(); insertSymbol(s.insert, s.cursorOffset) }}
              className="px-1 rounded bg-violet-100 hover:bg-violet-200 text-violet-700 font-semibold transition-colors flex-shrink-0"
              style={{ fontSize: 'clamp(6px,0.85vw,10px)', minWidth: 18, lineHeight: '14px' }}
              type="button"
              tabIndex={-1}
            >
              {s.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
