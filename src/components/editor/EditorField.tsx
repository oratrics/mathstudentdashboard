'use client'

import { useRef } from 'react'
import { X, ChevronDown } from 'lucide-react'
import type { IOverlayField } from '@/models/Worksheet'
import { TOOLS_BY_TYPE } from './editorTools'
import KatexInline from './KatexInline'
import { snapMove, snapResize, type Rect } from './snap'

interface Props {
  field: IOverlayField
  index: number
  selected: boolean
  canvasEl: HTMLElement | null
  otherRects: Rect[]
  onSelect: () => void
  onChange: (updates: Partial<IOverlayField>) => void
  onRemove: () => void
  onGuidesChange?: (guides: { x: number[]; y: number[] }) => void
}

type Handle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w'

const HANDLES: { id: Handle; pos: string; cursor: string }[] = [
  { id: 'nw', pos: 'left-0 top-0 -translate-x-1/2 -translate-y-1/2', cursor: 'nwse-resize' },
  { id: 'n',  pos: 'left-1/2 top-0 -translate-x-1/2 -translate-y-1/2', cursor: 'ns-resize' },
  { id: 'ne', pos: 'right-0 top-0 translate-x-1/2 -translate-y-1/2',   cursor: 'nesw-resize' },
  { id: 'e',  pos: 'right-0 top-1/2 translate-x-1/2 -translate-y-1/2', cursor: 'ew-resize' },
  { id: 'se', pos: 'right-0 bottom-0 translate-x-1/2 translate-y-1/2', cursor: 'nwse-resize' },
  { id: 's',  pos: 'left-1/2 bottom-0 -translate-x-1/2 translate-y-1/2', cursor: 'ns-resize' },
  { id: 'sw', pos: 'left-0 bottom-0 -translate-x-1/2 translate-y-1/2', cursor: 'nesw-resize' },
  { id: 'w',  pos: 'left-0 top-1/2 -translate-x-1/2 -translate-y-1/2', cursor: 'ew-resize' },
]

const MIN_W = 3
const MIN_H = 2

export default function EditorField({ field, index, selected, canvasEl, otherRects, onSelect, onChange, onRemove, onGuidesChange }: Props) {
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null)
  const resizeRef = useRef<{ handle: Handle; startX: number; startY: number; x: number; y: number; w: number; h: number } | null>(null)
  const tool = TOOLS_BY_TYPE[field.fieldType] ?? TOOLS_BY_TYPE.input
  const isDisplay = !!tool.isDisplayOnly

  // ── Drag to move ──
  function startDrag(e: React.MouseEvent) {
    if (!canvasEl) return
    e.stopPropagation()
    e.preventDefault()
    dragRef.current = {
      startX: e.clientX, startY: e.clientY,
      origX: field.x, origY: field.y,
    }
    const onMove = (ev: MouseEvent) => {
      if (!dragRef.current || !canvasEl) return
      const rect = canvasEl.getBoundingClientRect()
      const dx = ((ev.clientX - dragRef.current.startX) / rect.width) * 100
      const dy = ((ev.clientY - dragRef.current.startY) / rect.height) * 100
      let x = Math.max(0, Math.min(100 - field.w, dragRef.current.origX + dx))
      let y = Math.max(0, Math.min(100 - field.h, dragRef.current.origY + dy))

      // Hold Alt to skip snapping (matches Figma / Canva behaviour)
      if (!ev.altKey) {
        const snapped = snapMove(x, y, field.w, field.h, otherRects)
        x = Math.max(0, Math.min(100 - field.w, snapped.x))
        y = Math.max(0, Math.min(100 - field.h, snapped.y))
        onGuidesChange?.({ x: snapped.guidesX, y: snapped.guidesY })
      } else {
        onGuidesChange?.({ x: [], y: [] })
      }
      onChange({ x, y })
    }
    const onUp = () => {
      dragRef.current = null
      onGuidesChange?.({ x: [], y: [] })
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  // ── Drag a handle to resize ──
  function startResize(e: React.MouseEvent, handle: Handle) {
    if (!canvasEl) return
    e.stopPropagation()
    e.preventDefault()
    resizeRef.current = {
      handle,
      startX: e.clientX, startY: e.clientY,
      x: field.x, y: field.y, w: field.w, h: field.h,
    }
    const onMove = (ev: MouseEvent) => {
      if (!resizeRef.current || !canvasEl) return
      const rect = canvasEl.getBoundingClientRect()
      const dxPct = ((ev.clientX - resizeRef.current.startX) / rect.width) * 100
      const dyPct = ((ev.clientY - resizeRef.current.startY) / rect.height) * 100
      const { handle: h, x: ox, y: oy, w: ow, h: oh } = resizeRef.current

      let nx = ox, ny = oy, nw = ow, nh = oh
      const right = ox + ow
      const bottom = oy + oh

      // Horizontal
      if (h.includes('e')) {
        nw = Math.max(MIN_W, Math.min(100 - ox, ow + dxPct))
      } else if (h.includes('w')) {
        nx = Math.max(0, Math.min(right - MIN_W, ox + dxPct))
        nw = right - nx
      }
      // Vertical
      if (h.includes('s')) {
        nh = Math.max(MIN_H, Math.min(100 - oy, oh + dyPct))
      } else if (h.includes('n')) {
        ny = Math.max(0, Math.min(bottom - MIN_H, oy + dyPct))
        nh = bottom - ny
      }

      // Snap resize edges to other rects (skip with Alt)
      if (!ev.altKey) {
        const snapped = snapResize(
          { x: nx, y: ny, w: nw, h: nh },
          otherRects,
          {
            left:   h.includes('w'),
            right:  h.includes('e'),
            top:    h.includes('n'),
            bottom: h.includes('s'),
          },
        )
        nx = snapped.rect.x
        ny = snapped.rect.y
        nw = Math.max(MIN_W, snapped.rect.w)
        nh = Math.max(MIN_H, snapped.rect.h)
        onGuidesChange?.({ x: snapped.guidesX, y: snapped.guidesY })
      } else {
        onGuidesChange?.({ x: [], y: [] })
      }

      onChange({ x: nx, y: ny, w: nw, h: nh })
    }
    const onUp = () => {
      resizeRef.current = null
      onGuidesChange?.({ x: [], y: [] })
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  // ── Inner preview per field type ──
  const inner = (() => {
    const txtStyle: React.CSSProperties = {
      fontSize: field.fontSize ? `${field.fontSize}px` : 'clamp(8px, 1.2vw, 14px)',
      fontWeight: field.fontWeight || 'normal',
      fontStyle: field.fontStyle || 'normal',
      color: field.color || '#1F2937',
      textAlign: field.textAlign || 'left',
    }
    switch (field.fieldType) {
      case 'input':
        return (
          <div className="w-full h-full flex items-center px-1">
            <span className="text-blue-600 font-semibold truncate w-full text-center" style={{ fontSize: 'clamp(7px,1.2vw,13px)' }}>
              {field.correctAnswer || '___'}
            </span>
          </div>
        )
      case 'mcq':
        return (
          <div className="w-full h-full p-1 flex flex-col justify-around overflow-hidden">
            {(field.options || []).slice(0, 4).map((opt, i) => (
              <div key={i} className="flex items-center gap-1 px-1" style={{ fontSize: 'clamp(6px,0.9vw,11px)' }}>
                <span className="w-3.5 h-3.5 rounded-full border-2 border-purple-400 flex-shrink-0 bg-white flex items-center justify-center font-bold text-purple-600" style={{ fontSize: 7 }}>
                  {['A','B','C','D'][i]}
                </span>
                <span className="truncate text-purple-700">{opt}</span>
              </div>
            ))}
          </div>
        )
      case 'truefalse':
        return (
          <div className="flex gap-1 w-full px-1 items-center h-full">
            <div className="flex-1 text-center bg-green-100 border border-green-300 rounded text-green-700 font-bold py-0.5" style={{ fontSize: 'clamp(6px,1vw,12px)' }}>✓ True</div>
            <div className="flex-1 text-center bg-red-100 border border-red-300 rounded text-red-700 font-bold py-0.5" style={{ fontSize: 'clamp(6px,1vw,12px)' }}>✗ False</div>
          </div>
        )
      case 'checkbox':
        return (
          <div className="w-full h-full flex items-center justify-center">
            <div className="w-4 h-4 border-2 border-orange-400 rounded bg-white" />
          </div>
        )
      case 'dropdown':
        return (
          <div className="w-full h-full flex items-center px-1.5 gap-1 bg-white/70 rounded">
            <span className="flex-1 truncate text-pink-600" style={{ fontSize: 'clamp(6px,1vw,12px)' }}>
              {field.options?.[0] || 'Select…'}
            </span>
            <ChevronDown className="w-2.5 h-2.5 text-pink-400 flex-shrink-0" />
          </div>
        )
      case 'matchpairs':
        return (
          <div className="grid grid-cols-2 gap-0.5 w-full h-full p-1 text-[7px]">
            <div className="space-y-0.5 overflow-hidden">
              <div className="text-center font-bold bg-indigo-600 text-white rounded">A</div>
              {(field.options || []).slice(0, 3).map((p, i) => (
                <div key={i} className="bg-indigo-50 border border-indigo-200 rounded px-0.5 truncate">{p.split('|')[0] || `A${i+1}`}</div>
              ))}
            </div>
            <div className="space-y-0.5 overflow-hidden">
              <div className="text-center font-bold bg-purple-600 text-white rounded">B</div>
              {(field.options || []).slice(0, 3).map((p, i) => (
                <div key={i} className="bg-purple-50 border border-purple-200 rounded px-0.5 truncate">{p.split('|')[1] || `B${i+1}`}</div>
              ))}
            </div>
          </div>
        )
      case 'speech':
        return (
          <div className="w-full h-full p-1 flex flex-col gap-0.5 bg-white/70 rounded overflow-hidden">
            <div className="flex items-center gap-1">
              <div className="w-5 h-5 rounded-full bg-gradient-to-br from-fuchsia-500 to-purple-600 flex items-center justify-center text-white">
                <span style={{ fontSize: 9 }}>🎤</span>
              </div>
              <span className="text-fuchsia-700 font-semibold truncate" style={{ fontSize: 'clamp(6px,0.95vw,11px)' }}>
                {field.placeholder || 'Tap to speak'}
              </span>
            </div>
            <div className="flex-1 bg-white border border-fuchsia-100 rounded px-1 flex items-center text-gray-500 italic" style={{ fontSize: 'clamp(5px,0.85vw,10px)' }}>
              {field.correctAnswer ? `✓ "${field.correctAnswer}"` : 'transcription…'}
            </div>
          </div>
        )
      case 'wordsearch': {
        const words = (field.options || []).slice(0, 6)
        const size = Math.max(5, Math.min(15, parseInt(field.text || '10') || 10))
        return (
          <div className="w-full h-full p-0.5 flex gap-0.5 bg-white/80 rounded overflow-hidden">
            <div className="flex-1 grid gap-[1px]" style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}>
              {Array.from({ length: size * size }, (_, i) => (
                <div key={i} className="border border-rose-200 bg-rose-50/60" />
              ))}
            </div>
            <div className="w-12 flex-shrink-0 space-y-0.5 overflow-hidden">
              {words.map((w, i) => (
                <div key={i} className="text-[7px] font-bold text-rose-700 truncate">{w}</div>
              ))}
            </div>
          </div>
        )
      }
      case 'dragdrop': {
        const items = field.options || []
        const categories = Array.from(new Set(items.map(o => (o.split('|')[1] || '').trim()).filter(Boolean)))
        return (
          <div className="w-full h-full p-0.5 flex flex-col gap-0.5 bg-white/70 rounded overflow-hidden text-[7px]">
            <div className="flex flex-wrap gap-0.5">
              {items.slice(0, 6).map((o, i) => (
                <span key={i} className="bg-white border border-cyan-300 rounded px-1 truncate font-semibold text-gray-700">
                  {(o.split('|')[0] || '').trim() || `Item ${i+1}`}
                </span>
              ))}
            </div>
            <div className="flex-1 grid gap-0.5 min-h-0" style={{ gridTemplateColumns: `repeat(${Math.min(categories.length || 1, 4)}, 1fr)` }}>
              {(categories.length ? categories : ['Bin']).slice(0, 4).map((c, i) => (
                <div key={i} className="border border-dashed border-cyan-400 bg-cyan-50/60 rounded flex items-center justify-center text-cyan-700 font-bold truncate px-0.5">
                  {c}
                </div>
              ))}
            </div>
          </div>
        )
      }
      case 'formula':
        return (
          <div className="w-full h-full flex items-center justify-center px-1 bg-white/70 rounded overflow-hidden">
            {field.correctAnswer
              ? <KatexInline tex={field.correctAnswer} className="text-violet-700" />
              : <span className="text-violet-400 italic" style={{ fontSize: 'clamp(7px,1.1vw,12px)' }}>f(x) = …</span>}
          </div>
        )
      case 'text':
      case 'heading':
        return (
          <div className="w-full h-full flex items-center px-1.5 overflow-hidden" style={{ justifyContent: field.textAlign === 'center' ? 'center' : field.textAlign === 'right' ? 'flex-end' : 'flex-start' }}>
            <span style={txtStyle} className="truncate">{field.text || (field.fieldType === 'heading' ? 'Section Title' : 'Your text here')}</span>
          </div>
        )
      case 'link':
        return (
          <div className="w-full h-full flex items-center px-1.5 overflow-hidden">
            <span style={{ ...txtStyle, color: field.color || '#4F46E5', textDecoration: 'underline' }} className="truncate">
              🔗 {field.text || 'Click here'}
            </span>
          </div>
        )
      case 'emojiGroup': {
        const items = field.options || []
        const justify = field.textAlign === 'left' ? 'flex-start' : field.textAlign === 'right' ? 'flex-end' : 'center'
        const fs = field.fontSize ? `${field.fontSize}px` : 'clamp(14px, 3vw, 28px)'
        return (
          <div className="w-full h-full flex flex-wrap items-center gap-1 px-1 overflow-hidden rounded"
            style={{ justifyContent: justify, background: field.bgColor || 'transparent' }}>
            {items.length === 0
              ? <span className="text-amber-400 italic" style={{ fontSize: 'clamp(8px,1vw,12px)' }}>add emojis →</span>
              : items.map((e, i) => (
                <span key={i} style={{ fontSize: fs, lineHeight: 1 }}>{e}</span>
              ))}
          </div>
        )
      }
      case 'image':
        return field.imageUrl
          ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={field.imageUrl} alt="" className="w-full h-full object-contain pointer-events-none" draggable={false} />
          )
          : (
            <div className="w-full h-full flex flex-col items-center justify-center text-emerald-500 bg-emerald-50 rounded gap-1">
              <span className="text-2xl">🖼️</span>
              <span className="text-[9px] font-semibold uppercase tracking-wider">Upload →</span>
            </div>
          )
      case 'highlight':
        return null
      default:
        return null
    }
  })()

  const highlightStyle = field.fieldType === 'highlight'
    ? { background: field.bgColor || 'rgba(250, 204, 21, 0.35)' }
    : {}

  return (
    <div
      className={`absolute group rounded-lg transition-[box-shadow,outline] ${
        field.fieldType === 'highlight'
          ? selected ? 'outline-2 outline-yellow-500' : 'outline outline-1 outline-yellow-300/60'
          : `border-2 ${tool.borderColor} ${selected ? 'shadow-xl outline-2 outline outline-indigo-400 outline-offset-1' : 'hover:shadow-lg'}`
      }`}
      style={{
        left: `${field.x}%`, top: `${field.y}%`,
        width: `${field.w}%`, height: `${field.h}%`,
        zIndex: selected ? 40 : 10,
        cursor: selected ? 'grab' : 'pointer',
        ...highlightStyle,
      }}
      onClick={e => { e.stopPropagation(); onSelect() }}
      onMouseDown={selected ? startDrag : undefined}
    >
      {/* Number badge (skip for display-only) */}
      {!isDisplay && (
        <div className="absolute -top-3 -left-1 px-1.5 py-0.5 rounded text-white text-xs font-bold shadow z-30"
          style={{ background: tool.badgeColor }}>
          {index + 1}
        </div>
      )}

      {/* Inner preview */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        {inner}
      </div>

      {/* Resize handles */}
      {selected && HANDLES.map(h => (
        <div
          key={h.id}
          className={`absolute ${h.pos} w-3 h-3 bg-white border-2 border-indigo-500 rounded-sm shadow-md hover:bg-indigo-100 z-40`}
          style={{ cursor: h.cursor }}
          onMouseDown={e => startResize(e, h.id)}
        />
      ))}

      {/* Delete button */}
      <button
        onClick={e => { e.stopPropagation(); onRemove() }}
        className="absolute -top-2.5 -right-2.5 w-5 h-5 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center shadow z-50"
        title="Delete"
      >
        <X className="w-2.5 h-2.5" />
      </button>
    </div>
  )
}
