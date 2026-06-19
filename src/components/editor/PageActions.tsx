'use client'

import { useState, useEffect, useRef } from 'react'
import { Settings2, Copy, FileUp, Trash2, ArrowLeft, ArrowRight } from 'lucide-react'

interface Props {
  canDeletePage: boolean
  canMoveLeft: boolean
  canMoveRight: boolean
  onDuplicate: () => void
  onReplaceImage: () => void
  onMoveLeft: () => void
  onMoveRight: () => void
  onDelete: () => void
}

export default function PageActions(p: Props) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    window.addEventListener('mousedown', onDoc)
    return () => window.removeEventListener('mousedown', onDoc)
  }, [open])

  function call(fn: () => void) {
    fn()
    setOpen(false)
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        title="Page settings"
        className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${open ? 'bg-indigo-600 text-white' : 'text-gray-500 hover:bg-gray-200'}`}
      >
        <Settings2 className="w-3.5 h-3.5" />
      </button>
      {open && (
        <div className="absolute top-full right-0 mt-1.5 w-56 bg-white rounded-xl shadow-xl border border-gray-100 py-1 z-50">
          <Item icon={<Copy className="w-4 h-4" />} label="Duplicate page" onClick={() => call(p.onDuplicate)} />
          <Item icon={<FileUp className="w-4 h-4" />} label="Replace background image" onClick={() => call(p.onReplaceImage)} />
          <div className="border-t border-gray-100 my-1" />
          <Item icon={<ArrowLeft className="w-4 h-4" />} label="Move page left" onClick={() => call(p.onMoveLeft)} disabled={!p.canMoveLeft} />
          <Item icon={<ArrowRight className="w-4 h-4" />} label="Move page right" onClick={() => call(p.onMoveRight)} disabled={!p.canMoveRight} />
          <div className="border-t border-gray-100 my-1" />
          <Item icon={<Trash2 className="w-4 h-4" />} label="Delete page" onClick={() => call(p.onDelete)} danger disabled={!p.canDeletePage} />
        </div>
      )}
    </div>
  )
}

function Item({ icon, label, onClick, danger, disabled }: { icon: React.ReactNode; label: string; onClick: () => void; danger?: boolean; disabled?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`w-full flex items-center gap-2.5 px-3.5 py-2 text-sm font-semibold transition-colors ${
        disabled ? 'text-gray-300 cursor-not-allowed' :
        danger ? 'text-red-600 hover:bg-red-50' : 'text-gray-700 hover:bg-indigo-50'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  )
}
