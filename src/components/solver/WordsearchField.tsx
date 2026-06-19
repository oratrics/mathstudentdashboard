'use client'

import { useState, useMemo, useRef } from 'react'
import type { IOverlayField } from '@/models/Worksheet'
import { generateGrid, readPath, type Placement } from './wordsearchUtil'

interface Props {
  field: IOverlayField
  value: string
  onChange: (v: string) => void
  submitted: boolean
  isCorrect?: boolean
}

interface FoundEntry {
  word: string
  start: [number, number]
  end: [number, number]
}

const COLORS = [
  'rgba(244, 63, 94, 0.35)',   // rose
  'rgba(59, 130, 246, 0.35)',  // blue
  'rgba(16, 185, 129, 0.35)',  // green
  'rgba(245, 158, 11, 0.35)',  // amber
  'rgba(139, 92, 246, 0.35)',  // violet
  'rgba(236, 72, 153, 0.35)',  // pink
  'rgba(20, 184, 166, 0.35)',  // teal
  'rgba(249, 115, 22, 0.35)',  // orange
]

export default function WordsearchField({ field, value, onChange, submitted }: Props) {
  const words = useMemo(() => (field.options || []).map(w => w.toUpperCase().replace(/[^A-Z]/g, '')).filter(Boolean), [field.options])
  const size = useMemo(() => Math.max(5, Math.min(20, parseInt(field.text || '10') || 10)), [field.text])
  const grid = useMemo(() => generateGrid(words, size, field.id), [words, size, field.id])

  const [found, setFound] = useState<FoundEntry[]>(() => {
    try { return JSON.parse(value || '[]') } catch { return [] }
  })
  const [startCell, setStartCell] = useState<[number, number] | null>(null)
  const [hoverCell, setHoverCell] = useState<[number, number] | null>(null)
  const cellRefs = useRef<Map<string, HTMLDivElement>>(new Map())

  function commit(next: FoundEntry[]) {
    setFound(next)
    onChange(JSON.stringify(next))
  }

  function handleCellClick(r: number, c: number) {
    if (submitted) return
    if (!startCell) {
      setStartCell([r, c])
      return
    }
    // Second click — try to register word
    const start = startCell
    const end: [number, number] = [r, c]
    setStartCell(null)
    const word = readPath(grid.cells, start, end)
    if (!word) return
    // Match against any unfound word (forward or reverse)
    const unfound = words.filter(w => !found.some(f => f.word === w))
    const reversed = word.split('').reverse().join('')
    const hit = unfound.find(w => w === word || w === reversed)
    if (!hit) return
    // Normalise: store [start, end] so the highlighted segment is correct
    const finalStart = word === hit ? start : end
    const finalEnd = word === hit ? end : start
    commit([...found, { word: hit, start: finalStart, end: finalEnd }])
  }

  function unmarkWord(word: string) {
    if (submitted) return
    commit(found.filter(f => f.word !== word))
  }

  // Build a Set of cell coords that are part of any found word (for cell highlighting)
  const cellsInWord = new Map<string, number>()  // key=`${r},${c}` value=foundIdx
  found.forEach((f, idx) => {
    const dr = Math.sign(f.end[0] - f.start[0])
    const dc = Math.sign(f.end[1] - f.start[1])
    const len = Math.max(Math.abs(f.end[0] - f.start[0]), Math.abs(f.end[1] - f.start[1])) + 1
    for (let i = 0; i < len; i++) {
      cellsInWord.set(`${f.start[0] + dr * i},${f.start[1] + dc * i}`, idx)
    }
  })

  // For hover-preview while selecting end
  const previewCells = new Set<string>()
  if (startCell && hoverCell) {
    const dr = hoverCell[0] - startCell[0]
    const dc = hoverCell[1] - startCell[1]
    const len = Math.max(Math.abs(dr), Math.abs(dc))
    if ((dr === 0 || dc === 0 || Math.abs(dr) === Math.abs(dc)) && len > 0) {
      const sr = Math.sign(dr), sc = Math.sign(dc)
      for (let i = 0; i <= len; i++) {
        previewCells.add(`${startCell[0] + sr * i},${startCell[1] + sc * i}`)
      }
    } else {
      previewCells.add(`${startCell[0]},${startCell[1]}`)
    }
  }

  const fs = `clamp(7px, ${Math.max(1, 16 / size)}vw, 18px)`
  const placementMap = new Map<string, Placement>(grid.placements.map(p => [p.word, p]))

  return (
    <div className="w-full h-full p-1 rounded flex gap-1.5 overflow-hidden"
      style={{ background: 'rgba(255,255,255,0.98)', border: '2px solid #F43F5E' }}>

      {/* Grid */}
      <div className="flex-1 min-w-0 grid gap-[1px] aspect-square" style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}>
        {grid.cells.map((row, r) => row.map((ch, c) => {
          const key = `${r},${c}`
          const wordIdx = cellsInWord.get(key)
          const isFound = wordIdx !== undefined
          const isStart = startCell?.[0] === r && startCell?.[1] === c
          const isPreview = !isFound && previewCells.has(key)
          return (
            <div
              key={key}
              ref={el => {
                if (el) cellRefs.current.set(key, el)
                else cellRefs.current.delete(key)
              }}
              onClick={() => handleCellClick(r, c)}
              onMouseEnter={() => setHoverCell([r, c])}
              onMouseLeave={() => setHoverCell(null)}
              className={`flex items-center justify-center font-bold select-none transition-colors rounded ${submitted ? '' : 'cursor-pointer'}`}
              style={{
                fontSize: fs,
                background: isFound
                  ? COLORS[wordIdx % COLORS.length]
                  : isStart
                  ? 'rgba(244,63,94,0.5)'
                  : isPreview
                  ? 'rgba(244,63,94,0.2)'
                  : '#FFF7F7',
                border: '1px solid #FECDD3',
                color: '#1F2937',
              }}
            >
              {ch}
            </div>
          )
        }))}
      </div>

      {/* Word list */}
      <div className="w-24 flex-shrink-0 flex flex-col gap-1 overflow-auto">
        <div className="text-[10px] font-bold text-rose-700 uppercase tracking-wider">Find</div>
        {words.map(w => {
          const isFound = found.some(f => f.word === w)
          const placement = placementMap.get(w)
          const showAnswer = submitted && !isFound && placement
          return (
            <button
              key={w}
              disabled={submitted}
              onClick={() => isFound && unmarkWord(w)}
              className={`text-left px-1.5 py-0.5 rounded font-semibold transition-all truncate ${
                isFound
                  ? submitted ? 'bg-green-100 text-green-700 line-through' : 'bg-rose-100 text-rose-700 line-through hover:bg-rose-200'
                  : submitted ? 'bg-red-50 text-red-600' : 'bg-gray-50 text-gray-600'
              }`}
              style={{ fontSize: 'clamp(8px, 1vw, 11px)' }}
              title={showAnswer ? `Missed — at row ${placement.start[0]+1}, col ${placement.start[1]+1}` : w}
            >
              {showAnswer ? '✗' : isFound ? '✓' : '·'} {w}
            </button>
          )
        })}
        {!submitted && startCell && (
          <div className="text-[9px] text-rose-600 mt-1 italic">
            Start at {startCell[0]+1},{startCell[1]+1} — click end letter
          </div>
        )}
      </div>
    </div>
  )
}
