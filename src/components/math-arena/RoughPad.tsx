'use client'

import { useState, useRef, useEffect } from 'react'
import { PenLine, Eraser, Trash2 } from 'lucide-react'

const ROUGH_COLORS = ['#1f2937', '#dc2626', '#2563eb', '#16a34a', '#d97706']

interface RoughPadProps {
  /** Canvas height in px. Shrink it when the pad shares its column with something else. */
  height?: number
  /** Off when the caller already wraps the pad in its own sticky container. */
  sticky?: boolean
}

/** Scratch space next to a question list — pointer-draw canvas, nothing saved, resets with every fresh mount (caller just needs to unmount/remount it between attempts). */
export default function RoughPad({ height = 640, sticky = true }: RoughPadProps = {}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null)
  const drawingRef = useRef(false)
  const lastPointRef = useRef<{ x: number; y: number } | null>(null)
  const [color, setColor] = useState(ROUGH_COLORS[0])
  const [tool, setTool] = useState<'pen' | 'eraser'>('pen')

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const observer = new ResizeObserver((entries) => {
      const { width: cssWidth, height: cssHeight } = entries[0].contentRect
      if (cssWidth === 0 || cssHeight === 0) return

      const dpr = window.devicePixelRatio || 1
      canvas.width = cssWidth * dpr
      canvas.height = cssHeight * dpr

      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.scale(dpr, dpr)
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, cssWidth, cssHeight)
      ctxRef.current = ctx

      observer.disconnect()
    })
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [])

  function pointFromEvent(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // pointer already inactive — drawing still works via normal bubbling
    }
    drawingRef.current = true
    lastPointRef.current = pointFromEvent(e)
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return
    const ctx = ctxRef.current
    const last = lastPointRef.current
    if (!ctx || !last) return

    const point = pointFromEvent(e)
    const pressure = e.pressure > 0 ? e.pressure : 0.5

    if (tool === 'eraser') {
      ctx.lineWidth = 20
      ctx.strokeStyle = '#ffffff'
    } else {
      ctx.lineWidth = 2 + pressure * 2.5
      ctx.strokeStyle = color
    }

    ctx.beginPath()
    ctx.moveTo(last.x, last.y)
    ctx.lineTo(point.x, point.y)
    ctx.stroke()

    lastPointRef.current = point
  }

  function handlePointerUp() {
    drawingRef.current = false
    lastPointRef.current = null
  }

  function clear() {
    const canvas = canvasRef.current
    const ctx = ctxRef.current
    if (!canvas || !ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.clientWidth, canvas.clientHeight)
  }

  return (
    <div className={`card p-4 ${sticky ? 'lg:sticky lg:top-6' : ''}`}>
      <div className="flex items-center justify-between mb-3">
        <p className="text-base font-bold text-gray-700 flex items-center gap-1.5">
          <PenLine className="w-4 h-4" /> Rough work
        </p>
        <button
          onClick={clear}
          className="inline-flex items-center gap-1 text-sm font-semibold text-gray-500 hover:text-gray-700"
        >
          <Trash2 className="w-3.5 h-3.5" /> Clear
        </button>
      </div>

      <div className="flex items-center gap-2 mb-3">
        <div className="flex items-center gap-1.5">
          {ROUGH_COLORS.map((c) => (
            <button
              key={c}
              onClick={() => { setTool('pen'); setColor(c) }}
              className={`w-7 h-7 rounded-full border-2 ${tool === 'pen' && color === c ? 'border-gray-900' : 'border-transparent'}`}
              style={{ backgroundColor: c }}
              title={c}
            />
          ))}
        </div>
        <button
          onClick={() => setTool((t) => (t === 'eraser' ? 'pen' : 'eraser'))}
          title="Eraser"
          className={`ml-auto p-2 rounded-full border ${
            tool === 'eraser' ? 'bg-indigo-50 border-indigo-200 text-indigo-600' : 'border-gray-200 text-gray-500'
          }`}
        >
          <Eraser className="w-4 h-4" />
        </button>
      </div>

      <canvas
        ref={canvasRef}
        style={{ height }}
        className="w-full rounded-xl border border-gray-200 touch-none bg-white"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      />
      <p className="text-sm text-gray-400 mt-2.5 text-center">Just for working things out — not saved.</p>
    </div>
  )
}
