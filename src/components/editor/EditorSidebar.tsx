'use client'

import { useState } from 'react'
import { ChevronDown, ChevronRight, MousePointerClick, X, Settings, Plus, FileText } from 'lucide-react'
import { TOOLS, SECTIONS, type ToolDef } from './editorTools'
import type { OverlayFieldType } from '@/models/Worksheet'

interface Props {
  activeTool: OverlayFieldType | null
  onSelectTool: (t: OverlayFieldType | null) => void
  onAddPage: () => void
  onAddBlankPage?: () => void
  uploading?: boolean
}

export default function EditorSidebar({ activeTool, onSelectTool, onAddPage, onAddBlankPage, uploading }: Props) {
  const [open, setOpen] = useState<Record<string, boolean>>({
    questions: true, texts: true, decor: true, media: true, pages: true, settings: false,
  })

  const toggle = (id: string) => setOpen(o => ({ ...o, [id]: !o[id] }))

  const activeToolDef = activeTool ? TOOLS.find(t => t.type === activeTool) ?? null : null

  return (
    <div className="flex flex-shrink-0">
      {/* ── Tool palette ── */}
      <div className="w-[96px] bg-white border-r border-gray-200 text-gray-700 flex-shrink-0 sticky top-0 h-screen overflow-y-auto">
        {SECTIONS.map(sec => {
          const sectionTools = TOOLS.filter(t => t.section === sec.id)
          if (sectionTools.length === 0) return null
          return (
            <div key={sec.id} className="border-b border-gray-100">
              <button
                onClick={() => toggle(sec.id)}
                className="w-full flex items-center justify-between px-3 py-2 text-[11px] font-bold text-gray-500 uppercase tracking-wider hover:text-indigo-600 hover:bg-gray-50 transition-colors"
              >
                {open[sec.id] ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                <span className="flex-1 text-left ml-1.5">{sec.label}</span>
              </button>
              {open[sec.id] && (
                <div className="pb-2 space-y-0.5 px-1">
                  {sectionTools.map(tool => {
                    const active = activeTool === tool.type
                    return (
                      <button
                        key={tool.type}
                        onClick={() => onSelectTool(active ? null : tool.type)}
                        title={tool.label}
                        className={`w-full flex flex-col items-center gap-1 px-1 py-2 rounded-lg transition-all ${
                          active
                            ? `${tool.color} text-white shadow`
                            : 'text-gray-600 hover:bg-indigo-50 hover:text-indigo-700'
                        }`}
                      >
                        <div className="w-7 h-7 flex items-center justify-center">{tool.icon}</div>
                        <span className="text-[10px] leading-tight text-center px-0.5 truncate w-full font-semibold">{tool.shortLabel}</span>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}

        {/* Pages section — add new pages */}
        <div className="border-b border-gray-100">
          <button
            onClick={() => toggle('pages')}
            className="w-full flex items-center justify-between px-3 py-2 text-[11px] font-bold text-gray-500 uppercase tracking-wider hover:text-indigo-600 hover:bg-gray-50 transition-colors"
          >
            {open.pages ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
            <span className="flex-1 text-left ml-1.5">Pages</span>
          </button>
          {open.pages && (
            <div className="pb-2 px-1 space-y-0.5">
              {onAddBlankPage && (
                <button
                  onClick={onAddBlankPage}
                  className="w-full flex flex-col items-center gap-1 px-1 py-2 rounded-lg text-gray-600 hover:bg-indigo-50 hover:text-indigo-700"
                  title="Add a blank white page"
                >
                  <div className="w-7 h-7 flex items-center justify-center"><FileText className="w-4 h-4" /></div>
                  <span className="text-[10px] leading-tight font-semibold">Blank</span>
                </button>
              )}
              <button
                onClick={onAddPage}
                disabled={uploading}
                className="w-full flex flex-col items-center gap-1 px-1 py-2 rounded-lg text-gray-600 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50"
                title="Upload a PDF or image as a new page"
              >
                <div className="w-7 h-7 flex items-center justify-center"><Plus className="w-4 h-4" /></div>
                <span className="text-[10px] leading-tight font-semibold">Upload</span>
              </button>
            </div>
          )}
        </div>

        <div className="border-b border-gray-100">
          <button
            onClick={() => toggle('settings')}
            className="w-full flex items-center justify-between px-3 py-2 text-[11px] font-bold text-gray-500 uppercase tracking-wider hover:text-indigo-600 hover:bg-gray-50 transition-colors"
          >
            {open.settings ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
            <span className="flex-1 text-left ml-1.5">Settings</span>
          </button>
          {open.settings && (
            <div className="pb-2 px-1">
              <div className="w-full flex flex-col items-center gap-1 px-1 py-2 text-gray-400">
                <div className="w-7 h-7 flex items-center justify-center"><Settings className="w-4 h-4" /></div>
                <span className="text-[10px] leading-tight text-center px-0.5 font-semibold">Page menu →</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Guide panel ── */}
      {activeToolDef && <ToolGuide tool={activeToolDef} onClose={() => onSelectTool(null)} />}
    </div>
  )
}

function ToolGuide({ tool, onClose }: { tool: ToolDef; onClose: () => void }) {
  return (
    <div className="w-72 bg-white border-r border-gray-200 flex-shrink-0 sticky top-0 h-screen overflow-y-auto">
      <div className="p-5 border-b border-gray-100 flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className={`w-9 h-9 ${tool.color} text-white rounded-xl flex items-center justify-center flex-shrink-0`}>
            {tool.icon}
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-gray-900 text-base leading-tight">{tool.label}</h3>
            {tool.isDisplayOnly && (
              <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded mt-1 inline-block">
                Display only · not graded
              </span>
            )}
          </div>
        </div>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-700 flex-shrink-0">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-5 space-y-4">
        <p className="text-sm text-gray-600 leading-relaxed">{tool.desc}</p>

        <div>
          <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-2">How it looks</p>
          <div className="border-2 border-dashed border-gray-200 rounded-xl p-4 bg-gray-50/60">
            {tool.example}
          </div>
        </div>

        <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-3 flex items-start gap-2">
          <MousePointerClick className="w-4 h-4 text-indigo-600 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-indigo-700">
            <strong>Now click anywhere on the worksheet</strong> to place this {tool.label.toLowerCase()}. Drag corners to resize. Click the placed element to edit it.
          </p>
        </div>
      </div>
    </div>
  )
}
