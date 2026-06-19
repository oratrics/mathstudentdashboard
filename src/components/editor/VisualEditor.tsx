'use client'

import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { DndContext, closestCenter, DragEndEvent } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy, arrayMove, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  Plus, Save, Eye, GripVertical, Trash2, ChevronDown, ChevronUp,
  Sparkles, X, Loader2, Copy, Share2, Check, Link2, FileUp
} from 'lucide-react'
import PdfImportModal from './PdfImportModal'
import toast from 'react-hot-toast'
import { GRADES, SUBJECTS, cn } from '@/lib/utils'
import { IQuestion, VisualQuestionType } from '@/models/Worksheet'

// ── Common emoji sets ──
const EMOJI_SETS = {
  fruits: ['🍎', '🍊', '🍋', '🍇', '🍓', '🍌', '🍉', '🍒', '🫐', '🥭'],
  animals: ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯'],
  food: ['🍕', '🍔', '🌮', '🍰', '🧁', '🍩', '🍫', '🎂', '🍦', '🥐'],
  shapes: ['⭐', '❤️', '🔵', '🔴', '🟢', '🟡', '🔷', '🔶', '⬛', '⬜'],
  nature: ['🌸', '🌻', '🌈', '⛅', '🌊', '🏔️', '🌺', '🍀', '🌙', '☀️'],
  objects: ['🎈', '🎁', '🎀', '🪀', '🎯', '🎲', '🧸', '🪁', '🎨', '✏️'],
  numbers: ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'],
}

const BG_COLORS = [
  '#FFF8E1', '#E8F5E9', '#E3F2FD', '#FCE4EC', '#F3E5F5',
  '#E0F7FA', '#FBE9E7', '#EFEBE9', '#E8EAF6', '#F1F8E9',
]

const QUESTION_TYPES: { value: VisualQuestionType; label: string; emoji: string; desc: string }[] = [
  { value: 'count_objects', label: 'Count Objects', emoji: '🔢', desc: 'Show emojis → student counts' },
  { value: 'click_answer', label: 'Click the Answer', emoji: '👆', desc: '4 emoji options → click correct' },
  { value: 'true_false', label: 'True or False', emoji: '✅', desc: 'Statement → True/False' },
  { value: 'mcq', label: 'Multiple Choice', emoji: '📋', desc: 'Text options with labels' },
  { value: 'fill_visual', label: 'Fill in Blank', emoji: '✏️', desc: 'Expression with ___ gap' },
  { value: 'missing_number', label: 'Missing Number', emoji: '❓', desc: 'Sequence with ___ gap' },
  { value: 'compare_groups', label: 'Compare Groups', emoji: '⚖️', desc: 'Which group has more?' },
  { value: 'match_pairs', label: 'Match Pairs', emoji: '🔗', desc: 'Match left to right items' },
  { value: 'drag_sort', label: 'Sort & Classify', emoji: '📦', desc: 'Drag into categories' },
  { value: 'sequence_order', label: 'Sequence Order', emoji: '📊', desc: 'Put items in order' },
  { value: 'short_answer', label: 'Short Answer', emoji: '💬', desc: 'Text input answer' },
]

function makeQuestion(type: VisualQuestionType): IQuestion {
  const id = `q_${Date.now()}_${Math.random().toString(36).slice(2)}`
  const base: IQuestion = { id, type, instruction: '', bgColor: BG_COLORS[Math.floor(Math.random() * BG_COLORS.length)], points: 1 }

  switch (type) {
    case 'count_objects': return { ...base, instruction: 'Count the objects and write the number', emoji: '🍎', emojiCount: 3, correctAnswer: '3' }
    case 'click_answer': return { ...base, instruction: 'Click the correct answer', options: ['🐶', '🐱', '🐭', '🐰'], optionLabels: ['Dog', 'Cat', 'Mouse', 'Rabbit'], correctAnswer: '🐶' }
    case 'true_false': return { ...base, instruction: 'Is this statement true or false?', expression: '2 + 2 = 4', correctAnswer: 'True' }
    case 'mcq': return { ...base, instruction: 'Choose the correct answer', options: ['Option A', 'Option B', 'Option C', 'Option D'], correctAnswer: 'Option A' }
    case 'fill_visual': return { ...base, instruction: 'Fill in the blank', expression: '🍎🍎🍎 + ___ = 5', correctAnswer: '2' }
    case 'missing_number': return { ...base, instruction: 'What is the missing number?', expression: '2, 4, ___, 8', correctAnswer: '6' }
    case 'compare_groups': return { ...base, instruction: 'Which group has more?', groupA: ['🍎', '🍎', '🍎'], groupB: ['🍎', '🍎', '🍎', '🍎', '🍎'], compareAnswer: 'B', correctAnswer: 'B' }
    case 'match_pairs': return { ...base, instruction: 'Match the numbers to the objects', pairs: [{ left: '3', right: '🍎🍎🍎' }, { left: '2', right: '⭐⭐' }], correctAnswer: '' }
    case 'drag_sort': return { ...base, instruction: 'Sort the items into the correct groups', categories: [{ label: 'Fruits', emoji: '🍎', items: [] }, { label: 'Animals', emoji: '🐶', items: [] }], dragItems: ['🍎', '🐶', '🍊', '🐱'], correctAnswer: '' }
    case 'sequence_order': return { ...base, instruction: 'Put these in the correct order', options: ['1️⃣', '3️⃣', '2️⃣', '4️⃣'], correctAnswer: JSON.stringify(['1️⃣', '2️⃣', '3️⃣', '4️⃣']) }
    case 'short_answer': return { ...base, instruction: 'Write your answer', correctAnswer: '' }
    default: return base
  }
}

// ── Sortable Question Card ──
function SortableQuestionCard({ question, index, onChange, onRemove }: {
  question: IQuestion
  index: number
  onChange: (q: IQuestion) => void
  onRemove: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: question.id })
  const [expanded, setExpanded] = useState(true)
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.4 : 1 }
  const typeInfo = QUESTION_TYPES.find(t => t.value === question.type)

  const updateOption = (i: number, val: string) => {
    const opts = [...(question.options || [])]
    opts[i] = val
    onChange({ ...question, options: opts })
  }
  const updatePair = (i: number, side: 'left' | 'right', val: string) => {
    const pairs = [...(question.pairs || [])]
    pairs[i] = { ...pairs[i], [side]: val }
    onChange({ ...question, pairs })
  }
  const addPair = () => onChange({ ...question, pairs: [...(question.pairs || []), { left: '', right: '' }] })
  const removePair = (i: number) => onChange({ ...question, pairs: question.pairs?.filter((_, j) => j !== i) })

  return (
    <div ref={setNodeRef} style={style} className="rounded-2xl border-2 border-gray-200 overflow-hidden shadow-sm">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 bg-gray-50 border-b border-gray-100">
        <button {...attributes} {...listeners} className="text-gray-300 hover:text-gray-500 cursor-grab">
          <GripVertical className="w-5 h-5" />
        </button>
        <span className="text-lg">{typeInfo?.emoji}</span>
        <span className="w-6 h-6 rounded-full gradient-primary text-white text-xs font-bold flex items-center justify-center">{index + 1}</span>
        <div className="flex-1 min-w-0">
          <span className="text-sm font-semibold text-gray-700 truncate block">{question.instruction || 'New Question'}</span>
          <span className="text-xs text-gray-400">{typeInfo?.label}</span>
        </div>
        <div
          className="w-5 h-5 rounded-full border-2 border-white shadow-sm cursor-pointer flex-shrink-0"
          style={{ background: question.bgColor }}
          onClick={() => {
            const i = BG_COLORS.indexOf(question.bgColor || '')
            onChange({ ...question, bgColor: BG_COLORS[(i + 1) % BG_COLORS.length] })
          }}
          title="Change color"
        />
        <button onClick={() => setExpanded(!expanded)} className="p-1 hover:bg-gray-200 rounded-lg text-gray-500">
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        <button onClick={onRemove} className="p-1 hover:bg-red-50 rounded-lg text-red-400">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {expanded && (
        <div className="p-4 space-y-3" style={{ background: question.bgColor + '66' }}>
          {/* Instruction */}
          <div>
            <label className="text-xs font-bold text-gray-600 uppercase tracking-wide mb-1 block">Instruction</label>
            <input className="input-field text-sm" placeholder="Question instruction for students..."
              value={question.instruction} onChange={e => onChange({ ...question, instruction: e.target.value })} />
          </div>

          {/* Type-specific fields */}
          {question.type === 'count_objects' && (
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-bold text-gray-600 mb-1 block">Emoji</label>
                <input className="input-field text-2xl text-center" value={question.emoji || ''} onChange={e => onChange({ ...question, emoji: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-600 mb-1 block">Count</label>
                <input type="number" min={1} max={20} className="input-field text-center text-lg font-bold"
                  value={question.emojiCount || 3} onChange={e => onChange({ ...question, emojiCount: parseInt(e.target.value), correctAnswer: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-600 mb-1 block">Answer</label>
                <input className="input-field text-center font-bold bg-green-50" value={question.correctAnswer || ''}
                  onChange={e => onChange({ ...question, correctAnswer: e.target.value })} />
              </div>
              {/* Emoji quick pick */}
              <div className="col-span-3">
                <label className="text-xs font-bold text-gray-600 mb-1 block">Quick Pick</label>
                <div className="flex flex-wrap gap-1">
                  {EMOJI_SETS.fruits.map(e => (
                    <button key={e} onClick={() => onChange({ ...question, emoji: e })}
                      className={cn('text-xl p-1 rounded hover:bg-white transition', question.emoji === e && 'bg-white ring-2 ring-indigo-400')}>
                      {e}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {question.type === 'click_answer' && (
            <div>
              <label className="text-xs font-bold text-gray-600 mb-2 block">Options (click radio = correct answer)</label>
              <div className="grid grid-cols-2 gap-2">
                {(question.options || []).map((opt, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input type="radio" name={`correct_${question.id}`}
                      checked={question.correctAnswer === opt}
                      onChange={() => onChange({ ...question, correctAnswer: opt })}
                      className="accent-indigo-600" />
                    <input className="input-field text-xl text-center py-2 flex-1" value={opt}
                      onChange={e => updateOption(i, e.target.value)} placeholder="Emoji or text" />
                    <input className="input-field text-xs py-2 w-24" value={question.optionLabels?.[i] || ''}
                      onChange={e => {
                        const labels = [...(question.optionLabels || ['', '', '', ''])]
                        labels[i] = e.target.value
                        onChange({ ...question, optionLabels: labels })
                      }} placeholder="Label" />
                  </div>
                ))}
              </div>
              <label className="text-xs font-bold text-gray-600 mt-2 block">Quick Emoji Sets</label>
              <div className="flex flex-wrap gap-1">
                {Object.entries(EMOJI_SETS).map(([name, emojis]) => (
                  <button key={name} onClick={() => onChange({ ...question, options: emojis.slice(0, 4), correctAnswer: emojis[0] })}
                    className="text-xs px-2 py-1 bg-white rounded-lg border border-gray-200 hover:border-indigo-300 capitalize">
                    {emojis[0]} {name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {question.type === 'true_false' && (
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="text-xs font-bold text-gray-600 mb-1 block">Statement / Expression</label>
                <input className="input-field" placeholder="e.g. 3 + 4 = 7 or 🍎🍎🍎 = 3 apples"
                  value={question.expression || ''} onChange={e => onChange({ ...question, expression: e.target.value })} />
              </div>
              <div className="col-span-2">
                <label className="text-xs font-bold text-gray-600 mb-1 block">Emoji (optional)</label>
                <input className="input-field text-2xl text-center" value={question.emoji || ''}
                  onChange={e => onChange({ ...question, emoji: e.target.value })} placeholder="🍎" />
              </div>
              <div className="col-span-2">
                <label className="text-xs font-bold text-gray-600 mb-1 block">Correct Answer</label>
                <div className="flex gap-3">
                  {['True', 'False'].map(v => (
                    <button key={v} onClick={() => onChange({ ...question, correctAnswer: v })}
                      className={cn('flex-1 py-2 rounded-xl font-bold border-2 transition-all',
                        question.correctAnswer === v ? 'border-indigo-500 bg-indigo-50' : 'border-gray-200 bg-white')}>
                      {v === 'True' ? '✅ True' : '❌ False'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {question.type === 'mcq' && (
            <div>
              <label className="text-xs font-bold text-gray-600 mb-2 block">Options</label>
              <div className="space-y-2">
                {(question.options || []).map((opt, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input type="radio" name={`mcq_${question.id}`}
                      checked={question.correctAnswer === opt}
                      onChange={() => onChange({ ...question, correctAnswer: opt })}
                      className="accent-indigo-600" />
                    <input className="input-field text-sm flex-1" value={opt}
                      onChange={e => updateOption(i, e.target.value)} placeholder={`Option ${['A','B','C','D'][i]}`} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {(question.type === 'fill_visual' || question.type === 'missing_number') && (
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="text-xs font-bold text-gray-600 mb-1 block">Expression (use ___ for blank)</label>
                <input className="input-field font-mono" placeholder="e.g. 🍎🍎🍎 + ___ = 5"
                  value={question.expression || ''} onChange={e => onChange({ ...question, expression: e.target.value })} />
              </div>
              <div className="col-span-2">
                <label className="text-xs font-bold text-gray-600 mb-1 block">Correct Answer</label>
                <input className="input-field bg-green-50 font-bold" value={question.correctAnswer || ''}
                  onChange={e => onChange({ ...question, correctAnswer: e.target.value })} placeholder="Answer for the blank" />
              </div>
            </div>
          )}

          {question.type === 'compare_groups' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                {['A', 'B'].map(group => {
                  const items = group === 'A' ? (question.groupA || []) : (question.groupB || [])
                  const key = group === 'A' ? 'groupA' : 'groupB'
                  return (
                    <div key={group}>
                      <label className="text-xs font-bold text-gray-600 mb-1 block">Group {group} (emojis, comma separated)</label>
                      <input className="input-field text-lg" value={items.join(',')}
                        onChange={e => onChange({ ...question, [key]: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })}
                        placeholder="🍎,🍎,🍎" />
                      <span className="text-xs text-gray-400">{items.length} items</span>
                    </div>
                  )
                })}
              </div>
              <div>
                <label className="text-xs font-bold text-gray-600 mb-1 block">Correct Answer</label>
                <div className="flex gap-2">
                  {[{v:'A',l:'A has more'},{v:'equal',l:'Equal'},{v:'B',l:'B has more'}].map(opt => (
                    <button key={opt.v} onClick={() => onChange({ ...question, compareAnswer: opt.v as 'A'|'B'|'equal', correctAnswer: opt.v })}
                      className={cn('flex-1 py-2 text-xs font-bold rounded-xl border-2 transition-all',
                        question.compareAnswer === opt.v ? 'border-indigo-500 bg-indigo-50' : 'border-gray-200 bg-white')}>
                      {opt.l}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {question.type === 'match_pairs' && (
            <div>
              {/* Column headers */}
              <div className="grid grid-cols-[1fr_24px_1fr_28px] gap-2 mb-2">
                <div className="text-center py-1 rounded-lg bg-indigo-600 text-white text-xs font-bold">Column A</div>
                <div />
                <div className="text-center py-1 rounded-lg bg-purple-600 text-white text-xs font-bold">Column B</div>
                <div />
              </div>
              <div className="space-y-2">
                {(question.pairs || []).map((pair, i) => (
                  <div key={i} className="grid grid-cols-[1fr_24px_1fr_28px] gap-2 items-center">
                    <input className="input-field text-sm text-center" value={pair.left}
                      onChange={e => updatePair(i, 'left', e.target.value)} placeholder={`Item ${i + 1}`} />
                    <span className="text-center text-gray-400 text-sm">↔</span>
                    <input className="input-field text-sm text-center" value={pair.right}
                      onChange={e => updatePair(i, 'right', e.target.value)} placeholder={`Match ${String.fromCharCode(97 + i)}`} />
                    <button onClick={() => removePair(i)} className="p-1 text-red-400 hover:text-red-600 flex justify-center">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
              <button onClick={addPair} className="mt-2 text-xs text-indigo-600 font-semibold flex items-center gap-1 hover:text-indigo-700">
                <Plus className="w-3.5 h-3.5" /> Add Pair
              </button>
              <p className="text-xs text-gray-400 mt-1.5">Column B will be shuffled for students. Each correct pair = full points.</p>
            </div>
          )}

          {question.type === 'drag_sort' && (
            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-gray-600 mb-1 block">Drag Items (comma separated emojis)</label>
                <input className="input-field text-lg" value={(question.dragItems || []).join(',')}
                  onChange={e => onChange({ ...question, dragItems: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })}
                  placeholder="🍎,🐶,🍊,🐱" />
              </div>
              {(question.categories || []).map((cat, i) => (
                <div key={i} className="grid grid-cols-3 gap-2 items-center">
                  <input className="input-field text-xl text-center" value={cat.emoji}
                    onChange={e => {
                      const cats = [...(question.categories || [])]
                      cats[i] = { ...cats[i], emoji: e.target.value }
                      onChange({ ...question, categories: cats })
                    }} placeholder="📦" />
                  <input className="input-field text-sm col-span-2" value={cat.label}
                    onChange={e => {
                      const cats = [...(question.categories || [])]
                      cats[i] = { ...cats[i], label: e.target.value }
                      onChange({ ...question, categories: cats })
                    }} placeholder="Category name" />
                </div>
              ))}
            </div>
          )}

          {question.type === 'sequence_order' && (
            <div>
              <label className="text-xs font-bold text-gray-600 mb-1 block">Items to sequence (comma separated)</label>
              <input className="input-field text-lg" value={(question.options || []).join(',')}
                onChange={e => {
                  const opts = e.target.value.split(',').map(s => s.trim()).filter(Boolean)
                  onChange({ ...question, options: opts, correctAnswer: JSON.stringify(opts) })
                }} placeholder="1️⃣,2️⃣,3️⃣,4️⃣" />
              <p className="text-xs text-gray-400 mt-1">Enter in correct order — students will see them shuffled</p>
            </div>
          )}

          {question.type === 'short_answer' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-gray-600 mb-1 block">Emoji (optional)</label>
                <input className="input-field text-2xl text-center" value={question.emoji || ''}
                  onChange={e => onChange({ ...question, emoji: e.target.value })} placeholder="🌟" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-600 mb-1 block">Correct Answer</label>
                <input className="input-field bg-green-50" value={question.correctAnswer || ''}
                  onChange={e => onChange({ ...question, correctAnswer: e.target.value })} />
              </div>
            </div>
          )}

          {/* Points + Explanation */}
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/50">
            <div>
              <label className="text-xs font-bold text-gray-600 mb-1 block">Points</label>
              <input type="number" min={1} max={10} className="input-field text-center"
                value={question.points} onChange={e => onChange({ ...question, points: parseInt(e.target.value) || 1 })} />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-600 mb-1 block">Hint / Explanation</label>
              <input className="input-field text-sm" placeholder="Optional hint..."
                value={question.explanation || ''} onChange={e => onChange({ ...question, explanation: e.target.value })} />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Main Editor ──
interface Props {
  initialData?: Partial<{
    _id: string; title: string; description: string; grade: string; subject: string;
    topic: string; difficulty: string; questions: IQuestion[]; status: string;
    shareCode: string; shareEnabled: boolean
  }>
}

export default function VisualEditor({ initialData }: Props) {
  const router = useRouter()
  const [meta, setMeta] = useState({
    title: initialData?.title || '',
    description: initialData?.description || '',
    grade: initialData?.grade || '',
    subject: initialData?.subject || 'Mathematics',
    topic: initialData?.topic || '',
    difficulty: initialData?.difficulty || 'easy',
  })
  const [questions, setQuestions] = useState<IQuestion[]>((initialData?.questions as IQuestion[]) || [])
  const [saving, setSaving] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [showAiModal, setShowAiModal] = useState(false)
  const [showTypeModal, setShowTypeModal] = useState(false)
  const [aiForm, setAiForm] = useState({ topic: '', count: '5', difficulty: 'easy' })
  const [savedId, setSavedId] = useState(initialData?._id || '')
  const [shareCode, setShareCode] = useState(initialData?.shareCode || '')
  const [copied, setCopied] = useState(false)
  const [showPdfModal, setShowPdfModal] = useState(false)

  const updateQuestion = useCallback((id: string, updated: IQuestion) => {
    setQuestions(qs => qs.map(q => q.id === id ? updated : q))
  }, [])

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (over && active.id !== over.id) {
      setQuestions(qs => {
        const oldIdx = qs.findIndex(q => q.id === active.id)
        const newIdx = qs.findIndex(q => q.id === over.id)
        return arrayMove(qs, oldIdx, newIdx)
      })
    }
  }

  async function handleSave(status: 'draft' | 'pending_review' = 'draft') {
    if (!meta.title.trim()) { toast.error('Please enter a title'); return }
    if (!meta.grade) { toast.error('Please select a grade'); return }
    if (status === 'pending_review' && questions.length === 0) {
      toast.error('Add at least one question before submitting')
      return
    }
    setSaving(true)
    try {
      const body = { ...meta, questions, status }
      const url = savedId ? `/api/worksheets/${savedId}` : '/api/worksheets'
      const method = savedId ? 'PUT' : 'POST'
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error || 'Save failed'); return }
      const ws = data.worksheet
      setSavedId(ws._id)
      setShareCode(ws.shareCode || '')
      toast.success(status === 'pending_review' ? '✅ Submitted for teacher review!' : '💾 Saved as draft')
    } finally { setSaving(false) }
  }

  async function generateWithAI() {
    if (!aiForm.topic) { toast.error('Enter a topic'); return }
    setAiLoading(true)
    try {
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...aiForm, grade: meta.grade, subject: meta.subject }),
      })
      const data = await res.json()
      if (!res.ok) { toast.error('AI generation failed'); return }
      setQuestions(qs => [...qs, ...data.questions])
      setShowAiModal(false)
      toast.success(`🎉 ${data.questions.length} questions added!`)
    } finally { setAiLoading(false) }
  }

  function copyShareLink() {
    const url = `${window.location.origin}/ws/${shareCode}`
    navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
    toast.success('Share link copied!')
  }

  const totalPoints = questions.reduce((s, q) => s + (q.points || 1), 0)
  const shareUrl = shareCode ? `${typeof window !== 'undefined' ? window.location.origin : ''}/ws/${shareCode}` : ''

  return (
    <div className="flex flex-col lg:flex-row gap-6">
      {/* Questions area */}
      <div className="flex-1 min-w-0 space-y-5">
        {/* Metadata */}
        <div className="card p-5">
          <h2 className="font-bold text-gray-900 mb-4">Worksheet Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-1">Title *</label>
              <input className="input-field text-lg font-semibold" placeholder="e.g. Counting Fun — Grade 1"
                value={meta.title} onChange={e => setMeta({ ...meta, title: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Grade *</label>
              <select className="input-field" value={meta.grade} onChange={e => setMeta({ ...meta, grade: e.target.value })}>
                <option value="">Select grade</option>
                {GRADES.map(g => <option key={g.value} value={g.value}>{g.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Subject</label>
              <select className="input-field" value={meta.subject} onChange={e => setMeta({ ...meta, subject: e.target.value })}>
                {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Topic</label>
              <input className="input-field" placeholder="e.g. Counting 1-10"
                value={meta.topic} onChange={e => setMeta({ ...meta, topic: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Difficulty</label>
              <select className="input-field" value={meta.difficulty} onChange={e => setMeta({ ...meta, difficulty: e.target.value })}>
                <option value="easy">🌟 Easy</option>
                <option value="medium">🔥 Medium</option>
                <option value="hard">💎 Hard</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-1">Description</label>
              <textarea rows={2} className="input-field resize-none text-sm"
                placeholder="Brief description..."
                value={meta.description} onChange={e => setMeta({ ...meta, description: e.target.value })} />
            </div>
          </div>
        </div>

        {/* Questions */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-bold text-gray-900">Questions <span className="text-gray-400">({questions.length})</span></h2>
              <p className="text-xs text-gray-400">Drag to reorder • Click color dot to change card color</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setShowPdfModal(true)}
                className="flex items-center gap-1.5 text-xs font-semibold text-red-600 border border-red-200 bg-red-50 hover:bg-red-100 px-3 py-2 rounded-xl">
                <FileUp className="w-3.5 h-3.5" /> PDF
              </button>
              <button onClick={() => setShowAiModal(true)}
                className="flex items-center gap-1.5 text-xs font-semibold text-purple-600 border border-purple-200 bg-purple-50 hover:bg-purple-100 px-3 py-2 rounded-xl">
                <Sparkles className="w-3.5 h-3.5" /> AI
              </button>
              <button onClick={() => setShowTypeModal(true)}
                className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 px-3 py-2 rounded-xl">
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
          </div>

          <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={questions.map(q => q.id)} strategy={verticalListSortingStrategy}>
              <div className="space-y-3">
                {questions.map((q, i) => (
                  <SortableQuestionCard key={q.id} question={q} index={i}
                    onChange={updated => updateQuestion(q.id, updated)}
                    onRemove={() => setQuestions(qs => qs.filter(x => x.id !== q.id))} />
                ))}
              </div>
            </SortableContext>
          </DndContext>

          {questions.length === 0 && (
            <div className="card p-12 text-center border-2 border-dashed border-gray-200">
              <div className="text-5xl mb-3">📝</div>
              <h3 className="font-bold text-gray-700 mb-2">Start building your worksheet</h3>
              <p className="text-gray-400 text-sm mb-5">Choose a question type or let AI generate questions</p>
              <div className="flex gap-3 justify-center flex-wrap">
                <button onClick={() => setShowTypeModal(true)} className="btn-primary text-sm px-5 py-2.5 flex items-center gap-2">
                  <Plus className="w-4 h-4" /> Add Question
                </button>
                <button onClick={() => setShowAiModal(true)}
                  className="flex items-center gap-2 text-sm font-semibold text-purple-600 border border-purple-200 bg-purple-50 px-5 py-2.5 rounded-xl">
                  <Sparkles className="w-4 h-4" /> AI Generate
                </button>
                <button onClick={() => setShowPdfModal(true)}
                  className="flex items-center gap-2 text-sm font-semibold text-red-600 border border-red-200 bg-red-50 px-5 py-2.5 rounded-xl">
                  <FileUp className="w-4 h-4" /> Import PDF
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right panel */}
      <div className="w-full lg:w-64 flex-shrink-0">
        <div className="sticky top-6 space-y-4">
          {/* Save/Publish */}
          <div className="card p-5">
            <h3 className="font-bold text-gray-900 mb-3">Publish</h3>
            <div className="text-sm text-gray-600 space-y-1.5 mb-4">
              <div className="flex justify-between"><span>Questions</span><strong>{questions.length}</strong></div>
              <div className="flex justify-between"><span>Total Points</span><strong>{totalPoints}</strong></div>
              <div className="flex justify-between"><span>Grade</span><strong>{meta.grade || '—'}</strong></div>
            </div>
            <div className="space-y-2">
              <button onClick={() => handleSave('draft')} disabled={saving}
                className="w-full flex items-center justify-center gap-2 py-2.5 border-2 border-gray-200 rounded-xl text-sm font-semibold text-gray-700 hover:border-indigo-300 transition-colors">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save Draft
              </button>
              <button onClick={() => handleSave('pending_review')} disabled={saving}
                className="btn-primary w-full flex items-center justify-center gap-2 py-2.5 text-sm">
                <Eye className="w-4 h-4" /> Submit for Review
              </button>
              <p className="text-[11px] text-gray-400 text-center leading-relaxed">
                Once reviewed by a teacher, your worksheet will be published with a shareable link.
              </p>
            </div>
          </div>

          {/* Review status info */}
          {savedId && (
            <div className="card p-4 bg-amber-50 border border-amber-100">
              <h3 className="font-bold text-amber-800 mb-1 text-sm flex items-center gap-2">
                <Eye className="w-4 h-4" /> Awaiting Teacher Review
              </h3>
              <p className="text-xs text-amber-700">
                Once a teacher publishes your worksheet, the share link will appear in their dashboard.
              </p>
            </div>
          )}

          {/* Quick add by type */}
          <div className="card p-4">
            <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-3">Quick Add</h4>
            <div className="grid grid-cols-2 gap-1.5">
              {QUESTION_TYPES.slice(0, 8).map(t => (
                <button key={t.value} onClick={() => setQuestions(qs => [...qs, makeQuestion(t.value)])}
                  className="flex flex-col items-center gap-1 p-2 rounded-xl border border-gray-200 hover:border-indigo-300 hover:bg-indigo-50 transition-colors">
                  <span className="text-xl">{t.emoji}</span>
                  <span className="text-xs text-gray-600 text-center leading-tight">{t.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Question Type Modal */}
      {showTypeModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-xl max-h-[80vh] overflow-y-auto">
            <div className="p-5 border-b border-gray-100 sticky top-0 bg-white flex items-center justify-between">
              <h2 className="font-bold text-gray-900">Choose Question Type</h2>
              <button onClick={() => setShowTypeModal(false)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-4 grid grid-cols-2 gap-3">
              {QUESTION_TYPES.map(t => (
                <button key={t.value} onClick={() => { setQuestions(qs => [...qs, makeQuestion(t.value)]); setShowTypeModal(false) }}
                  className="flex items-start gap-3 p-3 rounded-xl border-2 border-gray-200 hover:border-indigo-400 hover:bg-indigo-50 transition-all text-left">
                  <span className="text-3xl">{t.emoji}</span>
                  <div>
                    <div className="text-sm font-bold text-gray-900">{t.label}</div>
                    <div className="text-xs text-gray-500">{t.desc}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* AI Modal */}
      {showAiModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-xl">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2"><Sparkles className="w-5 h-5 text-purple-600" /><h2 className="font-bold">AI Question Generator</h2></div>
              <button onClick={() => setShowAiModal(false)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="text-sm font-semibold text-gray-700 mb-1 block">Topic</label>
                <input className="input-field" placeholder="e.g. Counting 1-10, Fractions, Shapes..."
                  value={aiForm.topic} onChange={e => setAiForm({ ...aiForm, topic: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-semibold text-gray-700 mb-1 block">Questions</label>
                  <select className="input-field" value={aiForm.count} onChange={e => setAiForm({ ...aiForm, count: e.target.value })}>
                    {[3,5,8,10].map(n => <option key={n} value={n}>{n}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700 mb-1 block">Level</label>
                  <select className="input-field" value={aiForm.difficulty} onChange={e => setAiForm({ ...aiForm, difficulty: e.target.value })}>
                    <option value="easy">🌟 Easy</option>
                    <option value="medium">🔥 Medium</option>
                    <option value="hard">💎 Hard</option>
                  </select>
                </div>
              </div>
              <p className="text-xs text-gray-400">Grade: <strong>{meta.grade || 'not set'}</strong> • Subject: <strong>{meta.subject}</strong></p>
            </div>
            <div className="p-5 border-t border-gray-100 flex gap-3">
              <button onClick={() => setShowAiModal(false)} className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600">Cancel</button>
              <button onClick={generateWithAI} disabled={aiLoading}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold text-white transition-all"
                style={{ background: 'linear-gradient(135deg, #7C3AED, #4F46E5)' }}>
                {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {aiLoading ? 'Generating...' : 'Generate'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PDF Import Modal */}
      {showPdfModal && (
        <PdfImportModal
          onClose={() => setShowPdfModal(false)}
          onImport={(importedQs, importedTitle) => {
            setQuestions(qs => [...qs, ...importedQs])
            if (!meta.title) setMeta(m => ({ ...m, title: importedTitle }))
          }}
        />
      )}
    </div>
  )
}
