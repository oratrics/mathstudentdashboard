'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ChevronLeft, Sparkles, FileImage, BookOpen, Wand2 } from 'lucide-react'
import VisualEditor from '@/components/editor/VisualEditor'
import ImageOverlayEditor from '@/components/editor/ImageOverlayEditor'

type Mode = null | 'visual' | 'overlay' | 'scratch'

export default function NewWorksheetPage() {
  const [mode, setMode] = useState<Mode>(null)

  if (mode === 'visual') {
    return (
      <div className="fade-in">
        <div className="px-4 lg:px-6 py-3 border-b border-gray-200 bg-white flex items-center gap-3">
          <button onClick={() => setMode(null)} className="flex items-center gap-1 text-sm text-gray-500 hover:text-indigo-600 font-semibold">
            <ChevronLeft className="w-4 h-4" /> Back
          </button>
          <div className="h-5 w-px bg-gray-200" />
          <h1 className="text-base font-bold text-gray-900">Visual Builder</h1>
        </div>
        <div className="p-6"><VisualEditor /></div>
      </div>
    )
  }

  if (mode === 'overlay') {
    return (
      <div className="fade-in">
        <div className="px-4 lg:px-6 py-3 border-b border-gray-200 bg-white flex items-center gap-3 sticky top-0 z-30">
          <button onClick={() => setMode(null)} className="flex items-center gap-1 text-sm text-gray-500 hover:text-indigo-600 font-semibold">
            <ChevronLeft className="w-4 h-4" /> Back
          </button>
          <div className="h-5 w-px bg-gray-200" />
          <h1 className="text-base font-bold text-gray-900">Upload PDF / Image</h1>
          <span className="text-xs text-gray-400 hidden sm:inline">— place interactive boxes on the worksheet</span>
        </div>
        <ImageOverlayEditor />
      </div>
    )
  }

  if (mode === 'scratch') {
    return (
      <div className="fade-in">
        <div className="px-4 lg:px-6 py-3 border-b border-gray-200 bg-white flex items-center gap-3 sticky top-0 z-30">
          <button onClick={() => setMode(null)} className="flex items-center gap-1 text-sm text-gray-500 hover:text-indigo-600 font-semibold">
            <ChevronLeft className="w-4 h-4" /> Back
          </button>
          <div className="h-5 w-px bg-gray-200" />
          <h1 className="text-base font-bold text-gray-900">Build from Scratch</h1>
          <span className="text-xs text-gray-400 hidden sm:inline">— blank canvas, all tools, design freely</span>
        </div>
        <ImageOverlayEditor startBlank />
      </div>
    )
  }

  return (
    <div className="fade-in p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="mb-8">
        <Link href="/creator/worksheets" className="flex items-center gap-1 text-sm text-gray-500 hover:text-indigo-600 mb-3">
          <ChevronLeft className="w-4 h-4" /> Back to Worksheets
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">Create Worksheet</h1>
        <p className="text-gray-500 mt-1">Choose how you want to create your worksheet</p>
      </div>

      <div className="grid md:grid-cols-3 gap-5 max-w-5xl">
        <button
          onClick={() => setMode('scratch')}
          className="card p-7 text-left hover:shadow-lg hover:border-emerald-200 border-2 border-transparent transition-all group"
        >
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center mb-5 group-hover:scale-105 transition-transform">
            <Wand2 className="w-7 h-7 text-white" />
          </div>
          <div className="flex items-center gap-2 mb-2">
            <h2 className="text-lg font-bold text-gray-900">Start from Scratch</h2>
            <span className="badge badge-green">NEW</span>
          </div>
          <p className="text-gray-500 text-sm mb-4">
            Blank A4 canvas. Design the full worksheet from zero — text, headings, images, decorations, plus all interactive question types.
          </p>
          <div className="flex flex-wrap gap-1.5">
            <span className="badge badge-green">Blank Page</span>
            <span className="badge badge-blue">Image Tool</span>
            <span className="badge badge-purple">All Question Types</span>
            <span className="badge badge-yellow">Print Ready</span>
          </div>
          <div className="mt-4 text-emerald-600 font-semibold text-sm group-hover:text-emerald-800">
            Design from zero →
          </div>
        </button>

        <button
          onClick={() => setMode('overlay')}
          className="card p-7 text-left hover:shadow-lg hover:border-indigo-200 border-2 border-transparent transition-all group"
        >
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center mb-5 group-hover:scale-105 transition-transform">
            <FileImage className="w-7 h-7 text-white" />
          </div>
          <h2 className="text-lg font-bold text-gray-900 mb-2">Upload PDF / Image</h2>
          <p className="text-gray-500 text-sm mb-4">
            Already have a worksheet PDF or image? Upload it and drop interactive boxes exactly where students should write answers.
          </p>
          <div className="flex flex-wrap gap-1.5">
            <span className="badge badge-blue">PDF Upload</span>
            <span className="badge badge-purple">Multi-page</span>
            <span className="badge badge-green">Auto-graded</span>
          </div>
          <div className="mt-4 text-indigo-600 font-semibold text-sm group-hover:text-indigo-800">
            Upload &amp; Overlay →
          </div>
        </button>

        <button
          onClick={() => setMode('visual')}
          className="card p-7 text-left hover:shadow-lg hover:border-purple-200 border-2 border-transparent transition-all group"
        >
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center mb-5 group-hover:scale-105 transition-transform">
            <Sparkles className="w-7 h-7 text-white" />
          </div>
          <h2 className="text-lg font-bold text-gray-900 mb-2">Visual Builder</h2>
          <p className="text-gray-500 text-sm mb-4">
            Emoji-based question types — count objects, match pairs, true/false, MCQ, drag &amp; sort. AI generation included.
          </p>
          <div className="flex flex-wrap gap-1.5">
            <span className="badge badge-purple">11 Question Types</span>
            <span className="badge badge-green">Emoji-based</span>
            <span className="badge badge-blue">AI Generate</span>
          </div>
          <div className="mt-4 text-purple-600 font-semibold text-sm group-hover:text-purple-800">
            Start Building →
          </div>
        </button>
      </div>

      <div className="mt-6 card p-4 max-w-5xl bg-amber-50 border border-amber-100 flex items-start gap-3">
        <BookOpen className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-amber-700">
          <strong>Note:</strong> Once you create a worksheet, click <strong>Submit for Review</strong>. A teacher will review and publish it, then the shareable link will be available.
        </div>
      </div>
    </div>
  )
}
