'use client'

import { ChevronDown } from 'lucide-react'
import type { IOverlayField, IOverlayPage } from '@/models/Worksheet'
import KatexInline from './KatexInline'

interface Props {
  title?: string
  pages: IOverlayPage[]
  /** If true, interactive answer boxes are rendered blank (for handing out a paper copy). */
  blankAnswers?: boolean
}

// Pure-display rendering of all pages stacked — used only in print mode.
// Hidden by default; .print-only CSS reveals it during window.print().
export default function PrintableWorksheet({ title, pages, blankAnswers = true }: Props) {
  return (
    <div className="print-only">
      {title && (
        <div className="text-center text-xl font-bold text-gray-900 mb-2">{title}</div>
      )}
      {pages.map((pg, i) => (
        <div key={pg.id} className="print-page relative w-full"
          style={{ paddingBottom: `${(1 / (pg.aspectRatio || 1.414)) * 100}%` }}>
          {pg.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={pg.imageUrl} alt="" className="absolute inset-0 w-full h-full object-contain" />
          ) : (
            <div className="absolute inset-0 bg-white" />
          )}
          {pg.fields.map(f => (
            <PrintField key={f.id} field={f} blankAnswers={blankAnswers} />
          ))}
          <div className="absolute bottom-1 right-2 text-[10px] text-gray-400">Page {i + 1}</div>
        </div>
      ))}
    </div>
  )
}

function PrintField({ field, blankAnswers }: { field: IOverlayField; blankAnswers: boolean }) {
  const style: React.CSSProperties = {
    left: `${field.x}%`, top: `${field.y}%`,
    width: `${field.w}%`, height: `${field.h}%`,
    position: 'absolute',
  }

  const fs = 'clamp(8px, 1.2vw, 13px)'

  if (field.fieldType === 'input') {
    return (
      <div style={style} className="flex items-center justify-center border-b border-gray-700 px-1">
        {!blankAnswers && (
          <span style={{ fontSize: fs }} className="font-semibold text-gray-900">{field.correctAnswer}</span>
        )}
      </div>
    )
  }

  if (field.fieldType === 'truefalse') {
    return (
      <div style={style} className="flex gap-1 items-center">
        <div className="flex-1 text-center border border-gray-500 rounded py-0.5" style={{ fontSize: fs }}>True</div>
        <div className="flex-1 text-center border border-gray-500 rounded py-0.5" style={{ fontSize: fs }}>False</div>
      </div>
    )
  }

  if (field.fieldType === 'mcq') {
    return (
      <div style={style} className="border border-gray-400 rounded p-1 flex flex-col justify-around">
        {(field.options || []).slice(0, 4).map((opt, i) => (
          <div key={i} className="flex items-center gap-1.5" style={{ fontSize: fs }}>
            <span className="w-4 h-4 rounded-full border border-gray-500 flex-shrink-0 flex items-center justify-center font-bold" style={{ fontSize: 8 }}>
              {['A','B','C','D'][i]}
            </span>
            <span>{opt}</span>
          </div>
        ))}
      </div>
    )
  }

  if (field.fieldType === 'checkbox') {
    return (
      <div style={style} className="flex items-center justify-center">
        <div className="w-4 h-4 border border-gray-700 rounded" />
      </div>
    )
  }

  if (field.fieldType === 'dropdown') {
    return (
      <div style={style} className="border border-gray-500 rounded flex items-center px-1.5 gap-1">
        <span className="flex-1 truncate text-gray-500" style={{ fontSize: fs }}>
          {blankAnswers ? '___________' : field.correctAnswer || field.options?.[0]}
        </span>
        <ChevronDown className="w-3 h-3 text-gray-400 flex-shrink-0" />
      </div>
    )
  }

  if (field.fieldType === 'matchpairs') {
    const pairs = (field.options || []).map(o => { const [l, r] = o.split('|').map(s => s.trim()); return { left: l, right: r } })
    return (
      <div style={style} className="border border-gray-400 rounded p-1 grid grid-cols-2 gap-0.5">
        <div className="space-y-0.5">
          {pairs.map((p, i) => (
            <div key={i} className="border-b border-gray-300 px-1 truncate" style={{ fontSize: fs }}>{i+1}. {p.left}</div>
          ))}
        </div>
        <div className="space-y-0.5">
          {pairs.map((p, i) => (
            <div key={i} className="border-b border-gray-300 px-1 truncate" style={{ fontSize: fs }}>{String.fromCharCode(97+i)}. {p.right}</div>
          ))}
        </div>
      </div>
    )
  }

  if (field.fieldType === 'dragdrop') {
    const items = (field.options || []).map(o => o.split('|')[0]?.trim()).filter(Boolean)
    const cats = Array.from(new Set((field.options || []).map(o => o.split('|')[1]?.trim()).filter(Boolean)))
    return (
      <div style={style} className="border border-gray-400 rounded p-1 flex flex-col gap-1">
        <div className="border border-dashed border-gray-300 rounded p-1 flex flex-wrap gap-0.5">
          {items.map((it, i) => (
            <span key={i} className="border border-gray-400 rounded px-1" style={{ fontSize: fs }}>{it}</span>
          ))}
        </div>
        <div className="flex-1 grid gap-0.5" style={{ gridTemplateColumns: `repeat(${Math.min(cats.length, 4)}, 1fr)` }}>
          {cats.map(c => (
            <div key={c} className="border border-dashed border-gray-400 rounded p-1 text-center" style={{ fontSize: fs }}>
              <div className="font-bold">{c}</div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (field.fieldType === 'formula') {
    return (
      <div style={style} className="border border-gray-700 rounded flex items-center justify-center px-1">
        {!blankAnswers
          ? <KatexInline tex={field.correctAnswer} />
          : <span className="text-gray-400" style={{ fontSize: fs }}>__________</span>}
      </div>
    )
  }

  if (field.fieldType === 'text' || field.fieldType === 'heading') {
    const justify = field.textAlign === 'center' ? 'center' : field.textAlign === 'right' ? 'flex-end' : 'flex-start'
    return (
      <div style={{ ...style, display: 'flex', alignItems: 'center', justifyContent: justify, padding: '0 4px', overflow: 'hidden' }}>
        <span style={{
          fontSize: field.fontSize ? `${field.fontSize}px` : 'clamp(10px,1.4vw,18px)',
          fontWeight: field.fontWeight || (field.fieldType === 'heading' ? 'bold' : 'normal'),
          fontStyle: field.fontStyle || 'normal',
          color: field.color || '#111827',
          textAlign: field.textAlign || 'left',
          whiteSpace: 'pre-wrap',
          lineHeight: 1.2,
        }}>{field.text || ''}</span>
      </div>
    )
  }

  if (field.fieldType === 'link') {
    return (
      <div style={style} className="flex items-center px-1 overflow-hidden">
        <span style={{
          fontSize: field.fontSize ? `${field.fontSize}px` : 'clamp(10px,1.4vw,16px)',
          color: field.color || '#4F46E5',
          textDecoration: 'underline',
        }}>{field.text || ''}</span>
      </div>
    )
  }

  if (field.fieldType === 'highlight') {
    return <div style={{ ...style, background: field.bgColor || 'rgba(250,204,21,0.35)', borderRadius: 4 }} />
  }

  if (field.fieldType === 'emojiGroup') {
    const items = field.options || []
    const justify = field.textAlign === 'left' ? 'flex-start' : field.textAlign === 'right' ? 'flex-end' : 'center'
    return (
      <div style={{
        ...style,
        display: 'flex', flexWrap: 'wrap', alignItems: 'center',
        justifyContent: justify, gap: 4, overflow: 'hidden',
        background: field.bgColor || 'transparent',
      }}>
        {items.map((e, i) => (
          <span key={i} style={{ fontSize: field.fontSize ? `${field.fontSize}px` : 'clamp(14px, 2vw, 28px)', lineHeight: 1 }}>{e}</span>
        ))}
      </div>
    )
  }

  if (field.fieldType === 'image' && field.imageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={field.imageUrl} alt="" style={{ ...style, objectFit: 'contain' }} />
    )
  }

  return null
}
