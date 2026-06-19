'use client'

import { useState, useMemo } from 'react'
import type { IOverlayField } from '@/models/Worksheet'

interface Props {
  field: IOverlayField
  value: string
  onChange: (v: string) => void
  submitted: boolean
  isCorrect?: boolean
}

interface Item { name: string; category: string }

function parseItems(options: string[] = []): Item[] {
  return options
    .map(o => {
      const [name, category] = o.split('|').map(s => s.trim())
      return { name: name || '', category: category || '' }
    })
    .filter(i => i.name && i.category)
}

const BIN_COLORS = [
  { border: '#10B981', bg: '#D1FAE5', text: '#065F46' }, // green
  { border: '#F97316', bg: '#FFEDD5', text: '#9A3412' }, // orange
  { border: '#3B82F6', bg: '#DBEAFE', text: '#1E40AF' }, // blue
  { border: '#A855F7', bg: '#F3E8FF', text: '#6B21A8' }, // purple
  { border: '#EC4899', bg: '#FCE7F3', text: '#9D174D' }, // pink
  { border: '#EAB308', bg: '#FEF3C7', text: '#854D0E' }, // yellow
]

export default function DragDropField({ field, value, onChange, submitted, isCorrect: _isCorrect }: Props) {
  void _isCorrect
  const items = useMemo(() => parseItems(field.options), [field.options])
  const categories = useMemo(() => Array.from(new Set(items.map(i => i.category))), [items])

  // Stable shuffle per render
  const shuffledItems = useMemo(() => {
    const arr = [...items.map(i => i.name)]
    let seed = items.length * 13
    for (let i = arr.length - 1; i > 0; i--) {
      seed = (seed * 9301 + 49297) % 233280
      const j = Math.floor((seed / 233280) * (i + 1))
      ;[arr[i], arr[j]] = [arr[j], arr[i]]
    }
    return arr
  }, [items])

  // assignments: { itemName: categoryName | null }
  const [assignments, setAssignments] = useState<Record<string, string | null>>(() => {
    try {
      const parsed = JSON.parse(value || '{}')
      const out: Record<string, string | null> = {}
      for (const name of shuffledItems) out[name] = parsed[name] || null
      return out
    } catch {
      return Object.fromEntries(shuffledItems.map(n => [n, null]))
    }
  })

  const [draggingItem, setDraggingItem] = useState<string | null>(null)
  const [selectedItem, setSelectedItem] = useState<string | null>(null)
  const [dragOverBin, setDragOverBin] = useState<string | null>(null)

  function commit(next: Record<string, string | null>) {
    setAssignments(next)
    // Only submit non-null assignments
    const cleaned: Record<string, string> = {}
    for (const [k, v] of Object.entries(next)) if (v) cleaned[k] = v
    onChange(JSON.stringify(cleaned))
  }

  function assign(item: string, category: string | null) {
    if (submitted) return
    commit({ ...assignments, [item]: category })
    setSelectedItem(null)
    setDraggingItem(null)
    setDragOverBin(null)
  }

  function correctnessForItem(name: string): 'correct' | 'wrong' | 'empty' {
    if (!submitted) return 'empty'
    const correctCat = items.find(i => i.name === name)?.category
    return assignments[name] === correctCat ? 'correct' : 'wrong'
  }

  const unassigned = shuffledItems.filter(n => !assignments[n])
  const fs = 'clamp(7px, 1.05vw, 12px)'

  return (
    <div className="w-full h-full p-1 rounded flex flex-col gap-1 overflow-auto"
      style={{ background: 'rgba(255,255,255,0.96)', border: '2px solid #06B6D4', fontSize: fs }}>

      {/* Item pool */}
      <div className="flex-shrink-0 p-1 border border-dashed border-cyan-300 rounded bg-cyan-50/40 min-h-[18%]">
        <div className="flex flex-wrap gap-0.5">
          {unassigned.length === 0 ? (
            <span className="text-cyan-400 italic w-full text-center py-0.5" style={{ fontSize: fs }}>
              All items placed ✓
            </span>
          ) : unassigned.map(name => (
            <button
              key={name}
              draggable={!submitted}
              disabled={submitted}
              onDragStart={() => setDraggingItem(name)}
              onDragEnd={() => { setDraggingItem(null); setDragOverBin(null) }}
              onClick={e => { e.stopPropagation(); setSelectedItem(s => s === name ? null : name) }}
              className="px-1.5 py-0.5 rounded shadow-sm font-semibold transition-all"
              style={{
                fontSize: fs,
                background: selectedItem === name ? '#0891B2' : 'white',
                color: selectedItem === name ? 'white' : '#0E7490',
                border: `1.5px solid ${selectedItem === name ? '#0891B2' : '#67E8F9'}`,
                cursor: submitted ? 'default' : 'grab',
                opacity: draggingItem === name ? 0.4 : 1,
              }}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      {/* Bins */}
      <div className="flex-1 grid gap-1 min-h-0 overflow-auto"
        style={{ gridTemplateColumns: `repeat(${Math.min(categories.length, 4)}, minmax(0, 1fr))` }}>
        {categories.map((cat, i) => {
          const color = BIN_COLORS[i % BIN_COLORS.length]
          const inBin = Object.entries(assignments).filter(([, c]) => c === cat).map(([n]) => n)
          const isOver = dragOverBin === cat
          return (
            <div
              key={cat}
              onDragOver={e => { e.preventDefault(); setDragOverBin(cat) }}
              onDragLeave={() => setDragOverBin(o => o === cat ? null : o)}
              onDrop={e => { e.preventDefault(); if (draggingItem) assign(draggingItem, cat) }}
              onClick={e => { e.stopPropagation(); if (selectedItem) assign(selectedItem, cat) }}
              className="rounded p-1 transition-all overflow-auto flex flex-col gap-0.5"
              style={{
                border: `2px dashed ${color.border}`,
                background: isOver ? color.border + '20' : color.bg,
                transform: isOver ? 'scale(1.02)' : 'none',
                cursor: selectedItem ? 'copy' : 'default',
                minHeight: 30,
              }}
            >
              <div className="text-center font-bold truncate" style={{ color: color.text, fontSize: fs }}>
                {cat}
              </div>
              {inBin.length === 0 && !submitted && (
                <div className="text-center italic" style={{ color: color.text + '99', fontSize: fs }}>
                  drop here
                </div>
              )}
              {inBin.map(name => {
                const state = correctnessForItem(name)
                const borderC = state === 'correct' ? '#10B981' : state === 'wrong' ? '#EF4444' : color.border
                return (
                  <button
                    key={name}
                    disabled={submitted}
                    onClick={e => { e.stopPropagation(); assign(name, null) }}
                    className="text-left px-1 rounded font-semibold transition-all truncate"
                    style={{
                      background: 'white',
                      border: `1.5px solid ${borderC}`,
                      color: color.text,
                      fontSize: fs,
                      cursor: submitted ? 'default' : 'pointer',
                    }}
                    title={submitted ? '' : 'Click to remove'}
                  >
                    {state === 'correct' && '✓ '}
                    {state === 'wrong' && '✗ '}
                    {name}
                  </button>
                )
              })}
            </div>
          )
        })}
      </div>

      {!submitted && selectedItem && (
        <div className="text-center font-bold" style={{ color: '#0891B2', fontSize: fs }}>
          ✨ &ldquo;{selectedItem}&rdquo; selected — tap a bin
        </div>
      )}
    </div>
  )
}
