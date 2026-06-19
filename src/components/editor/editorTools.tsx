'use client'

import {
  Type, List, CheckSquare, ChevronDown, ToggleLeft,
  Heading1, Link2, Highlighter,
  PenLine, FunctionSquare, Boxes, Image as ImageIcon, Grid3x3, Mic, Sparkles,
} from 'lucide-react'
import type { OverlayFieldType, IOverlayField } from '@/models/Worksheet'

export type ToolSection = 'questions' | 'texts' | 'decor' | 'media'

export interface ToolDef {
  type: OverlayFieldType
  section: ToolSection
  label: string
  shortLabel: string
  icon: React.ReactNode
  color: string        // tailwind bg-* for selected state
  borderColor: string  // tailwind border-* for placed field
  badgeColor: string   // hex for the number badge
  desc: string
  example: React.ReactNode
  defaultSize: { w: number; h: number }
  defaultProps: Partial<IOverlayField>
  isDisplayOnly?: boolean
}

// ─── Visual examples shown in the guide panel ───
const ExDropdown = () => (
  <div className="space-y-2">
    <div className="text-xs text-gray-500">What is 4 + 3?</div>
    <div className="relative">
      <div className="border-2 border-gray-300 rounded-lg px-3 py-2 bg-white text-sm flex items-center justify-between">
        <span className="text-gray-400">Choose…</span>
        <ChevronDown className="w-4 h-4 text-gray-400" />
      </div>
      <div className="absolute top-full left-0 right-0 mt-1 border border-gray-200 rounded-lg bg-white shadow-lg text-sm">
        <div className="px-3 py-1.5 hover:bg-indigo-50">6</div>
        <div className="px-3 py-1.5 hover:bg-indigo-50 bg-green-50 text-green-700 font-semibold">7 ✓</div>
        <div className="px-3 py-1.5 hover:bg-indigo-50">8</div>
      </div>
    </div>
  </div>
)

const ExMcq = () => (
  <div className="space-y-1.5">
    {[
      { l: 'A', t: '12', c: false },
      { l: 'B', t: '15', c: true },
      { l: 'C', t: '18', c: false },
    ].map(o => (
      <div key={o.l} className={`flex items-center gap-2 px-2 py-1.5 rounded-lg border-2 text-sm ${o.c ? 'border-green-400 bg-green-50' : 'border-gray-200 bg-white'}`}>
        <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold text-white ${o.c ? 'bg-green-500' : 'bg-gray-300'}`}>{o.l}</span>
        <span className="text-gray-700">{o.t}</span>
        {o.c && <span className="ml-auto text-green-600 text-xs font-bold">✓</span>}
      </div>
    ))}
  </div>
)

const ExInput = () => (
  <div className="space-y-2">
    <div className="text-xs text-gray-500">Type your answer:</div>
    <input className="w-full border-2 border-blue-300 rounded-lg px-3 py-2 text-sm font-semibold text-blue-700 bg-blue-50/60" defaultValue="42" />
  </div>
)

const ExTrueFalse = () => (
  <div className="grid grid-cols-2 gap-2">
    <div className="border-2 border-green-400 bg-green-100 rounded-lg py-2 text-center font-bold text-green-700 text-sm">✓ True</div>
    <div className="border-2 border-gray-200 bg-white rounded-lg py-2 text-center font-bold text-gray-400 text-sm">✗ False</div>
  </div>
)

const ExCheckbox = () => (
  <div className="space-y-1.5">
    {[
      { t: 'Apple', c: true },
      { t: 'Carrot', c: false },
      { t: 'Banana', c: true },
    ].map(o => (
      <div key={o.t} className="flex items-center gap-2 text-sm">
        <div className={`w-4 h-4 border-2 rounded flex items-center justify-center ${o.c ? 'border-orange-500 bg-orange-500' : 'border-gray-300 bg-white'}`}>
          {o.c && <span className="text-white text-[10px] font-bold">✓</span>}
        </div>
        <span className="text-gray-700">{o.t}</span>
      </div>
    ))}
  </div>
)

const ExMatchPairs = () => (
  <div className="grid grid-cols-2 gap-2 text-xs">
    <div className="space-y-1.5">
      <div className="text-center font-bold text-indigo-700 mb-1">A</div>
      <div className="bg-indigo-50 border border-indigo-200 rounded px-2 py-1">Dog</div>
      <div className="bg-indigo-50 border border-indigo-200 rounded px-2 py-1">Cat</div>
    </div>
    <div className="space-y-1.5">
      <div className="text-center font-bold text-purple-700 mb-1">B</div>
      <div className="bg-purple-50 border border-purple-200 rounded px-2 py-1">Bark</div>
      <div className="bg-purple-50 border border-purple-200 rounded px-2 py-1">Meow</div>
    </div>
  </div>
)

const ExText = () => (
  <div className="text-sm text-gray-700 leading-relaxed">
    This is a <strong>text label</strong> — useful for instructions, notes or captions placed on the worksheet.
  </div>
)

const ExHeading = () => (
  <div className="text-xl font-extrabold text-gray-900">Section A — Maths</div>
)

const ExLink = () => (
  <a className="text-sm text-indigo-600 underline font-semibold hover:text-indigo-700">
    🔗 Watch the explainer video
  </a>
)

const ExSpeech = () => (
  <div className="space-y-2">
    <div className="text-xs text-gray-500">Say: &ldquo;How are you?&rdquo;</div>
    <div className="border-2 border-fuchsia-300 rounded-xl p-3 bg-fuchsia-50 flex items-center gap-2">
      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-fuchsia-500 to-purple-600 flex items-center justify-center shadow">
        <span className="text-white">🎤</span>
      </div>
      <div className="flex-1">
        <div className="text-xs font-semibold text-fuchsia-700">Tap to speak</div>
        <div className="flex gap-0.5 mt-1">
          {[3, 6, 4, 8, 5, 7, 3].map((h, i) => (
            <div key={i} className="w-1 bg-fuchsia-400 rounded" style={{ height: h + 'px' }} />
          ))}
        </div>
      </div>
    </div>
    <div className="text-[11px] text-emerald-600 italic">✓ &ldquo;how are you&rdquo;</div>
  </div>
)

const ExWordsearch = () => (
  <div className="space-y-2">
    <div className="text-xs text-gray-500">Find: CAT, DOG, BIRD</div>
    <div className="grid grid-cols-5 gap-0.5 text-[10px] font-bold">
      {[
        ['C','A','T','X','B'],
        ['Y','Q','D','O','I'],
        ['W','M','O','P','R'],
        ['F','U','G','L','D'],
        ['S','J','K','N','H'],
      ].map((row, ri) => row.map((ch, ci) => {
        const found = (ri === 0 && ci <= 2) || (ri >= 1 && ri <= 3 && ci === 2) || (ri >= 0 && ri <= 3 && ci === 4)
        return (
          <div key={`${ri}-${ci}`} className={`aspect-square flex items-center justify-center rounded ${found ? 'bg-rose-200 text-rose-800' : 'bg-white border border-gray-200 text-gray-600'}`}>
            {ch}
          </div>
        )
      }))}
    </div>
  </div>
)

const ExDragDrop = () => (
  <div className="space-y-2">
    <div className="text-xs text-gray-500">Drag the items into the right bin:</div>
    <div className="flex gap-1 flex-wrap">
      {['🍎 Apple', '🥕 Carrot', '🍌 Banana'].map(it => (
        <span key={it} className="px-2 py-0.5 bg-white border-2 border-cyan-300 rounded-lg text-xs font-semibold text-gray-700 shadow-sm cursor-move">{it}</span>
      ))}
    </div>
    <div className="grid grid-cols-2 gap-1.5">
      <div className="border-2 border-dashed border-green-300 bg-green-50 rounded-lg p-2 text-xs">
        <div className="font-bold text-green-700 mb-1">Fruits</div>
        <div className="px-1.5 py-0.5 bg-white border border-green-200 rounded text-[10px]">🍎 Apple</div>
      </div>
      <div className="border-2 border-dashed border-orange-300 bg-orange-50 rounded-lg p-2 text-xs">
        <div className="font-bold text-orange-700 mb-1">Vegetables</div>
        <div className="px-1.5 py-0.5 bg-white border border-orange-200 rounded text-[10px]">🥕 Carrot</div>
      </div>
    </div>
  </div>
)

const ExFormula = () => (
  <div className="space-y-2">
    <div className="text-xs text-gray-500">Solve:</div>
    <div className="border-2 border-violet-300 rounded-lg px-3 py-2 bg-white flex items-center gap-2">
      <span className="text-violet-700 font-bold font-mono text-sm">\frac{`{a}`}{`{b}`}</span>
      <span className="text-gray-400 text-xs ml-auto">→ live preview</span>
    </div>
    <div className="border-2 border-violet-200 bg-violet-50 rounded-lg p-2 flex items-center justify-center">
      <span className="text-xl text-violet-700"><sup>a</sup>⁄<sub>b</sub></span>
    </div>
    <div className="flex gap-1 flex-wrap">
      {['√', 'x²', '÷', 'π', '∫', '∑'].map(s => (
        <span key={s} className="px-1.5 py-0.5 bg-violet-100 text-violet-700 text-xs rounded font-mono">{s}</span>
      ))}
    </div>
  </div>
)

const ExEmojiGroup = () => (
  <div className="space-y-2">
    <div className="text-xs text-gray-500">Count the apples:</div>
    <div className="flex flex-wrap gap-2 p-3 bg-amber-50 border-2 border-amber-200 rounded-lg justify-center text-3xl">
      <span>🍎</span><span>🍎</span><span>🍎</span><span>🍎</span><span>🍎</span>
    </div>
    <div className="text-[11px] text-gray-400 text-center">
      Place a row of any emojis — counting, patterns, sets
    </div>
  </div>
)

const ExImage = () => (
  <div className="space-y-2">
    <div className="text-xs text-gray-500">Place a picture or illustration:</div>
    <div className="border-2 border-emerald-300 rounded-lg p-3 bg-emerald-50 flex items-center justify-center">
      <span className="text-4xl">🐸</span>
    </div>
    <div className="text-[11px] text-gray-400 text-center">
      Use for emoji, logos, illustrations, photos
    </div>
  </div>
)

const ExHighlight = () => (
  <div className="relative">
    <div className="text-sm text-gray-700 leading-relaxed">
      Read the passage. <span className="bg-yellow-200/70 px-1 rounded">This part is highlighted</span> to draw the student&apos;s attention.
    </div>
  </div>
)

// ─── Tool catalog ───
export const TOOLS: ToolDef[] = [
  {
    type: 'input', section: 'questions',
    label: 'Text Input', shortLabel: 'Input',
    icon: <Type className="w-4 h-4" />,
    color: 'bg-blue-500', borderColor: 'border-blue-400 bg-blue-50/80', badgeColor: '#3B82F6',
    desc: 'Students type their answer in a text box. Use for short answers, numbers, names, words. Self-graded against your correct answer.',
    example: <ExInput />,
    defaultSize: { w: 14, h: 5.5 },
    defaultProps: { correctAnswer: '' },
  },
  {
    type: 'dropdown', section: 'questions',
    label: 'Dropdown', shortLabel: 'Dropdown',
    icon: <ChevronDown className="w-4 h-4" />,
    color: 'bg-pink-500', borderColor: 'border-pink-400 bg-pink-50/80', badgeColor: '#EC4899',
    desc: 'A dropdown menu where students choose the correct answer from different options. Self-graded — you set the correct one.',
    example: <ExDropdown />,
    defaultSize: { w: 22, h: 6 },
    defaultProps: { options: ['Choice 1', 'Choice 2', 'Choice 3'], correctAnswer: '' },
  },
  {
    type: 'mcq', section: 'questions',
    label: 'Multiple Choice', shortLabel: 'MCQ',
    icon: <List className="w-4 h-4" />,
    color: 'bg-purple-500', borderColor: 'border-purple-400 bg-purple-50/80', badgeColor: '#8B5CF6',
    desc: 'A/B/C/D radio options. The student selects one. Click an option in the side panel to mark it as correct.',
    example: <ExMcq />,
    defaultSize: { w: 32, h: 22 },
    defaultProps: { options: ['Option A', 'Option B', 'Option C', 'Option D'], correctAnswer: '' },
  },
  {
    type: 'truefalse', section: 'questions',
    label: 'True / False', shortLabel: 'T/F',
    icon: <ToggleLeft className="w-4 h-4" />,
    color: 'bg-green-500', borderColor: 'border-green-400 bg-green-50/80', badgeColor: '#10B981',
    desc: 'Two buttons — True / False. Students pick one. Pick the correct answer in the side panel.',
    example: <ExTrueFalse />,
    defaultSize: { w: 24, h: 7 },
    defaultProps: { correctAnswer: 'True' },
  },
  {
    type: 'checkbox', section: 'questions',
    label: 'Checkbox', shortLabel: 'Check',
    icon: <CheckSquare className="w-4 h-4" />,
    color: 'bg-orange-500', borderColor: 'border-orange-400 bg-orange-50/80', badgeColor: '#F97316',
    desc: 'A tick box placed on the image. Useful for "mark if true / mark all that apply" questions.',
    example: <ExCheckbox />,
    defaultSize: { w: 8, h: 5 },
    defaultProps: { correctAnswer: 'unchecked' },
  },
  {
    type: 'matchpairs', section: 'questions',
    label: 'Join (Match Pairs)', shortLabel: 'Join',
    icon: <span className="text-xs font-bold">A↔B</span>,
    color: 'bg-teal-500', borderColor: 'border-teal-400 bg-teal-50/80', badgeColor: '#14B8A6',
    desc: 'Two columns. Students join each item in column A with its match in column B. Column B is shuffled.',
    example: <ExMatchPairs />,
    defaultSize: { w: 48, h: 30 },
    defaultProps: { options: ['Word A|Word B', 'Word C|Word D', 'Word E|Word F'] },
  },

  {
    type: 'speech', section: 'questions',
    label: 'Speech-to-Text', shortLabel: 'Speech',
    icon: <Mic className="w-4 h-4" />,
    color: 'bg-fuchsia-500', borderColor: 'border-fuchsia-400 bg-fuchsia-50/80', badgeColor: '#C026D3',
    desc: 'Student taps a mic, speaks their answer, and the browser transcribes it live. Use for pronunciation, reading aloud, language practice. Auto-graded against the correct sentence. Works in Chrome/Edge.',
    example: <ExSpeech />,
    defaultSize: { w: 22, h: 9 },
    defaultProps: { correctAnswer: '', placeholder: 'Tap mic and speak', text: 'en-US' },
  },
  {
    type: 'wordsearch', section: 'questions',
    label: 'Wordsearch', shortLabel: 'WordSrch',
    icon: <Grid3x3 className="w-4 h-4" />,
    color: 'bg-rose-500', borderColor: 'border-rose-400 bg-rose-50/80', badgeColor: '#F43F5E',
    desc: 'A letter grid with hidden words. Students click the first and last letter to mark each word. Auto-generated grid — change word list or grid size to regenerate. Auto-graded.',
    example: <ExWordsearch />,
    defaultSize: { w: 45, h: 45 },
    defaultProps: { options: ['CAT', 'DOG', 'BIRD', 'FISH'], text: '10' },
  },
  {
    type: 'dragdrop', section: 'questions',
    label: 'Drag & Drop', shortLabel: 'Drag',
    icon: <Boxes className="w-4 h-4" />,
    color: 'bg-cyan-500', borderColor: 'border-cyan-400 bg-cyan-50/80', badgeColor: '#06B6D4',
    desc: 'Students drag items into the correct category bins. Great for sorting, classification, grouping. Auto-graded — each item in the right bin scores points.',
    example: <ExDragDrop />,
    defaultSize: { w: 50, h: 30 },
    defaultProps: { options: ['Apple|Fruits', 'Banana|Fruits', 'Carrot|Vegetables', 'Potato|Vegetables'] },
  },
  {
    type: 'formula', section: 'questions',
    label: 'Formula Answer', shortLabel: 'Formula',
    icon: <FunctionSquare className="w-4 h-4" />,
    color: 'bg-violet-500', borderColor: 'border-violet-400 bg-violet-50/80', badgeColor: '#7C3AED',
    desc: 'Students type a math expression using LaTeX syntax (e.g. \\frac{1}{2}, x^2, \\sqrt{x}). Live KaTeX preview renders as they type. A symbol palette helps with common operators. Graded by string match.',
    example: <ExFormula />,
    defaultSize: { w: 24, h: 9 },
    defaultProps: { correctAnswer: '', placeholder: 'Type a math expression' },
  },

  // ── Texts section ──
  {
    type: 'text', section: 'texts',
    label: 'Text', shortLabel: 'Text',
    icon: <PenLine className="w-4 h-4" />,
    color: 'bg-slate-500', borderColor: 'border-slate-300 bg-white/70', badgeColor: '#64748B',
    desc: 'Place a plain text label anywhere on the worksheet. Use for instructions, captions, notes. Display-only — not graded.',
    example: <ExText />,
    defaultSize: { w: 30, h: 6 },
    defaultProps: {
      text: 'Your text here',
      fontSize: 14, fontWeight: 'normal', fontStyle: 'normal',
      textAlign: 'left', color: '#1F2937',
    },
    isDisplayOnly: true,
  },
  {
    type: 'heading', section: 'texts',
    label: 'Heading', shortLabel: 'Title',
    icon: <Heading1 className="w-4 h-4" />,
    color: 'bg-zinc-700', borderColor: 'border-zinc-300 bg-white/70', badgeColor: '#3F3F46',
    desc: 'Large title text. Bold by default. Display-only — for section titles.',
    example: <ExHeading />,
    defaultSize: { w: 40, h: 7 },
    defaultProps: {
      text: 'Section Title',
      fontSize: 22, fontWeight: 'bold', fontStyle: 'normal',
      textAlign: 'left', color: '#111827',
    },
    isDisplayOnly: true,
  },
  {
    type: 'link', section: 'texts',
    label: 'Link', shortLabel: 'Link',
    icon: <Link2 className="w-4 h-4" />,
    color: 'bg-indigo-500', borderColor: 'border-indigo-300 bg-white/70', badgeColor: '#6366F1',
    desc: 'A clickable hyperlink — opens in a new tab. Useful for video explainers, references or hints.',
    example: <ExLink />,
    defaultSize: { w: 25, h: 5 },
    defaultProps: {
      text: 'Click here',
      url: 'https://',
      fontSize: 13, fontWeight: 'normal',
      color: '#4F46E5',
    },
    isDisplayOnly: true,
  },

  // ── Media section ──
  {
    type: 'emojiGroup', section: 'media',
    label: 'Emoji Group', shortLabel: 'Emojis',
    icon: <Sparkles className="w-4 h-4" />,
    color: 'bg-amber-500', borderColor: 'border-amber-300 bg-amber-50/40', badgeColor: '#F59E0B',
    desc: 'A container that holds multiple emojis side-by-side — perfect for counting questions, patterns, sets, fractions. Pick from the library or paste emojis straight in.',
    example: <ExEmojiGroup />,
    defaultSize: { w: 32, h: 12 },
    defaultProps: {
      options: ['🍎', '🍎', '🍎'],
      fontSize: 28,
      textAlign: 'center',
      bgColor: '',
    },
    isDisplayOnly: true,
  },
  {
    type: 'image', section: 'media',
    label: 'Image', shortLabel: 'Image',
    icon: <ImageIcon className="w-4 h-4" />,
    color: 'bg-emerald-500', borderColor: 'border-emerald-300 bg-white/40', badgeColor: '#10B981',
    desc: 'Upload a picture, emoji or illustration to decorate the page — logos, photos, characters. Click to place, then upload your image in the right panel. Display-only.',
    example: <ExImage />,
    defaultSize: { w: 12, h: 12 },
    defaultProps: { imageUrl: '' },
    isDisplayOnly: true,
  },

  // ── Decor section ──
  {
    type: 'highlight', section: 'decor',
    label: 'Highlight', shortLabel: 'Highlight',
    icon: <Highlighter className="w-4 h-4" />,
    color: 'bg-yellow-500', borderColor: 'border-yellow-300', badgeColor: '#EAB308',
    desc: 'A semi-transparent rectangle that highlights an area of the worksheet. Decorative — no answer required.',
    example: <ExHighlight />,
    defaultSize: { w: 25, h: 8 },
    defaultProps: { bgColor: 'rgba(250, 204, 21, 0.35)' },
    isDisplayOnly: true,
  },
]

export const TOOLS_BY_TYPE: Record<OverlayFieldType, ToolDef> = TOOLS.reduce((acc, t) => {
  acc[t.type] = t
  return acc
}, {} as Record<OverlayFieldType, ToolDef>)

export const SECTIONS: { id: ToolSection; label: string }[] = [
  { id: 'questions', label: 'Questions' },
  { id: 'texts', label: 'Texts' },
  { id: 'media', label: 'Media' },
  { id: 'decor', label: 'Decor' },
]

export const DISPLAY_ONLY_TYPES = new Set<OverlayFieldType>(['text', 'heading', 'link', 'highlight', 'image', 'emojiGroup'])
