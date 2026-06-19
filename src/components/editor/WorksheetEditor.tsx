'use client'

import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { DndContext, closestCenter, DragEndEvent } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy, arrayMove, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  Plus, Save, Eye, GripVertical, Trash2, ChevronDown, ChevronUp,
  Type, AlignJustify, CheckSquare, List, Loader2, Sparkles, X
} from 'lucide-react'
import toast from 'react-hot-toast'
import { GRADES, SUBJECTS, cn } from '@/lib/utils'
import { InlineMath } from 'react-katex'
import 'katex/dist/katex.min.css'

interface Question {
  id: string
  type: 'mcq' | 'fill_blank' | 'true_false' | 'match_column' | 'short_answer' | 'long_answer' | 'equation'
  question: string
  options: string[]
  correctAnswer: string
  points: number
  explanation: string
  mathEquation: string
}

interface WorksheetData {
  title: string
  description: string
  grade: string
  subject: string
  topic: string
  difficulty: 'easy' | 'medium' | 'hard'
  questions: Question[]
  status: 'draft' | 'published'
}

interface Props {
  initialData?: Partial<WorksheetData> & { _id?: string }
}

function newQuestion(): Question {
  return {
    id: `q_${Date.now()}_${Math.random().toString(36).slice(2)}`,
    type: 'mcq',
    question: '',
    options: ['Option A', 'Option B', 'Option C', 'Option D'],
    correctAnswer: '',
    points: 1,
    explanation: '',
    mathEquation: '',
  }
}

const QUESTION_TYPES = [
  { value: 'mcq', label: 'Multiple Choice', icon: List },
  { value: 'fill_blank', label: 'Fill in Blank', icon: Type },
  { value: 'true_false', label: 'True / False', icon: CheckSquare },
  { value: 'short_answer', label: 'Short Answer', icon: AlignJustify },
  { value: 'long_answer', label: 'Long Answer', icon: AlignJustify },
  { value: 'equation', label: 'Equation', icon: Type },
]

function SortableQuestion({
  question, index, onChange, onRemove,
}: {
  question: Question
  index: number
  onChange: (q: Question) => void
  onRemove: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: question.id })
  const [expanded, setExpanded] = useState(true)

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  function updateOption(i: number, val: string) {
    const opts = [...question.options]
    opts[i] = val
    onChange({ ...question, options: opts })
  }

  return (
    <div ref={setNodeRef} style={style} className="card border border-gray-200">
      {/* Header */}
      <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-t-2xl border-b border-gray-100">
        <button {...attributes} {...listeners} className="text-gray-300 hover:text-gray-500 cursor-grab active:cursor-grabbing">
          <GripVertical className="w-5 h-5" />
        </button>
        <span className="w-7 h-7 rounded-full gradient-primary text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
          {index + 1}
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-700 truncate">
            {question.question || 'New Question'}
          </p>
        </div>
        <select
          value={question.type}
          onChange={(e) => onChange({ ...question, type: e.target.value as Question['type'] })}
          className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:border-indigo-400"
          onClick={(e) => e.stopPropagation()}
        >
          {QUESTION_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
        <div className="flex items-center gap-1">
          <button onClick={() => setExpanded(!expanded)} className="p-1.5 hover:bg-gray-200 rounded-lg text-gray-500">
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          <button onClick={onRemove} className="p-1.5 hover:bg-red-50 rounded-lg text-red-500">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="p-4 space-y-4">
          {/* Question text */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Question</label>
            <textarea
              rows={2}
              className="input-field text-sm resize-none"
              placeholder="Enter your question here..."
              value={question.question}
              onChange={(e) => onChange({ ...question, question: e.target.value })}
            />
          </div>

          {/* Math equation preview */}
          {question.mathEquation && (
            <div className="p-3 bg-indigo-50 rounded-xl">
              <div className="text-xs text-indigo-600 font-semibold mb-1">Math Preview</div>
              <div className="text-lg">
                <InlineMath math={question.mathEquation} />
              </div>
            </div>
          )}

          {/* Math equation input */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">LaTeX Equation (optional)</label>
            <input
              className="input-field text-sm font-mono"
              placeholder="e.g. \frac{1}{2} + x = 3"
              value={question.mathEquation}
              onChange={(e) => onChange({ ...question, mathEquation: e.target.value })}
            />
          </div>

          {/* MCQ options */}
          {question.type === 'mcq' && (
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-2">Options</label>
              <div className="space-y-2">
                {question.options.map((opt, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name={`correct_${question.id}`}
                      checked={question.correctAnswer === opt}
                      onChange={() => onChange({ ...question, correctAnswer: opt })}
                      className="accent-indigo-600"
                    />
                    <input
                      className="input-field text-sm py-2"
                      value={opt}
                      onChange={(e) => updateOption(i, e.target.value)}
                      placeholder={`Option ${String.fromCharCode(65 + i)}`}
                    />
                  </div>
                ))}
              </div>
              <p className="text-xs text-gray-400 mt-1">Select the radio button for the correct answer</p>
            </div>
          )}

          {/* True/False */}
          {question.type === 'true_false' && (
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-2">Correct Answer</label>
              <div className="flex gap-3">
                {['True', 'False'].map((opt) => (
                  <button
                    key={opt}
                    onClick={() => onChange({ ...question, correctAnswer: opt })}
                    className={cn(
                      'flex-1 py-2.5 rounded-xl text-sm font-semibold border-2 transition-all',
                      question.correctAnswer === opt
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-gray-700 border-gray-200 hover:border-indigo-300'
                    )}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Fill blank / short answer / equation correct answer */}
          {['fill_blank', 'short_answer', 'equation'].includes(question.type) && (
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">Correct Answer</label>
              <input
                className="input-field text-sm"
                placeholder="Enter the correct answer"
                value={question.correctAnswer}
                onChange={(e) => onChange({ ...question, correctAnswer: e.target.value })}
              />
            </div>
          )}

          {/* Points & Explanation */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">Points</label>
              <input
                type="number" min={1} max={100}
                className="input-field text-sm py-2"
                value={question.points}
                onChange={(e) => onChange({ ...question, points: parseInt(e.target.value) || 1 })}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">Explanation</label>
              <input
                className="input-field text-sm py-2"
                placeholder="Optional hint"
                value={question.explanation}
                onChange={(e) => onChange({ ...question, explanation: e.target.value })}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function WorksheetEditor({ initialData }: Props) {
  const router = useRouter()
  const [meta, setMeta] = useState({
    title: initialData?.title || '',
    description: initialData?.description || '',
    grade: initialData?.grade || '',
    subject: initialData?.subject || '',
    topic: initialData?.topic || '',
    difficulty: (initialData?.difficulty || 'medium') as 'easy' | 'medium' | 'hard',
  })
  const [questions, setQuestions] = useState<Question[]>(
    (initialData?.questions as Question[]) || []
  )
  const [saving, setSaving] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [showAiModal, setShowAiModal] = useState(false)
  const [aiForm, setAiForm] = useState({ topic: '', count: '5', difficulty: 'medium' })

  const updateQuestion = useCallback((id: string, updated: Question) => {
    setQuestions((qs) => qs.map((q) => (q.id === id ? updated : q)))
  }, [])

  const removeQuestion = useCallback((id: string) => {
    setQuestions((qs) => qs.filter((q) => q.id !== id))
  }, [])

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (over && active.id !== over.id) {
      setQuestions((qs) => {
        const oldIdx = qs.findIndex((q) => q.id === active.id)
        const newIdx = qs.findIndex((q) => q.id === over.id)
        return arrayMove(qs, oldIdx, newIdx)
      })
    }
  }

  async function handleSave(status: 'draft' | 'published' = 'draft') {
    if (!meta.title) { toast.error('Please enter a title'); return }
    if (!meta.grade) { toast.error('Please select a grade'); return }
    if (!meta.subject) { toast.error('Please select a subject'); return }

    setSaving(true)
    try {
      const body = { ...meta, questions, status }
      const url = initialData?._id ? `/api/worksheets/${initialData._id}` : '/api/worksheets'
      const method = initialData?._id ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error || 'Save failed'); return }
      toast.success(status === 'published' ? 'Worksheet published!' : 'Worksheet saved!')
      if (!initialData?._id) router.push(`/teacher/worksheets/${data.worksheet._id}/edit`)
    } catch {
      toast.error('Something went wrong')
    } finally {
      setSaving(false)
    }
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
      if (!res.ok) { toast.error(data.error || 'AI generation failed'); return }
      setQuestions((qs) => [...qs, ...data.questions])
      setShowAiModal(false)
      toast.success(`${data.questions.length} questions generated!`)
    } catch {
      toast.error('AI generation failed')
    } finally {
      setAiLoading(false)
    }
  }

  const totalPoints = questions.reduce((s, q) => s + q.points, 0)

  return (
    <div className="flex flex-col lg:flex-row gap-6">
      {/* Left: Meta + Questions */}
      <div className="flex-1 min-w-0 space-y-6">
        {/* Metadata card */}
        <div className="card p-6">
          <h2 className="font-bold text-gray-900 mb-4">Worksheet Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Title *</label>
              <input
                className="input-field"
                placeholder="e.g. Fractions Practice — Grade 7"
                value={meta.title}
                onChange={(e) => setMeta({ ...meta, title: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Grade *</label>
              <select className="input-field" value={meta.grade} onChange={(e) => setMeta({ ...meta, grade: e.target.value })}>
                <option value="">Select grade</option>
                {GRADES.map(g => <option key={g.value} value={g.value}>{g.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Subject *</label>
              <select className="input-field" value={meta.subject} onChange={(e) => setMeta({ ...meta, subject: e.target.value })}>
                <option value="">Select subject</option>
                {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Topic</label>
              <input
                className="input-field"
                placeholder="e.g. Adding Fractions"
                value={meta.topic}
                onChange={(e) => setMeta({ ...meta, topic: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Difficulty</label>
              <select className="input-field" value={meta.difficulty} onChange={(e) => setMeta({ ...meta, difficulty: e.target.value as 'easy' | 'medium' | 'hard' })}>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Description</label>
              <textarea
                rows={2}
                className="input-field resize-none text-sm"
                placeholder="Brief description of this worksheet..."
                value={meta.description}
                onChange={(e) => setMeta({ ...meta, description: e.target.value })}
              />
            </div>
          </div>
        </div>

        {/* Questions */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-gray-900">Questions ({questions.length})</h2>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowAiModal(true)}
                className="flex items-center gap-2 text-sm font-semibold text-purple-600 border border-purple-200 bg-purple-50 hover:bg-purple-100 px-4 py-2 rounded-xl transition-colors"
              >
                <Sparkles className="w-4 h-4" /> AI Generate
              </button>
              <button
                onClick={() => setQuestions((qs) => [...qs, newQuestion()])}
                className="flex items-center gap-2 text-sm font-semibold text-indigo-600 border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 px-4 py-2 rounded-xl transition-colors"
              >
                <Plus className="w-4 h-4" /> Add Question
              </button>
            </div>
          </div>

          <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={questions.map((q) => q.id)} strategy={verticalListSortingStrategy}>
              <div className="space-y-3">
                {questions.map((q, i) => (
                  <SortableQuestion
                    key={q.id}
                    question={q}
                    index={i}
                    onChange={(updated) => updateQuestion(q.id, updated)}
                    onRemove={() => removeQuestion(q.id)}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>

          {questions.length === 0 && (
            <div className="card p-12 text-center border-2 border-dashed border-gray-200">
              <Plus className="w-12 h-12 text-gray-200 mx-auto mb-3" />
              <p className="text-gray-400 mb-4">No questions yet. Add manually or use AI.</p>
              <div className="flex gap-3 justify-center">
                <button onClick={() => setQuestions([newQuestion()])} className="btn-primary text-sm px-4 py-2">
                  Add Question
                </button>
                <button onClick={() => setShowAiModal(true)}
                  className="flex items-center gap-2 text-sm font-semibold text-purple-600 border border-purple-200 bg-purple-50 px-4 py-2 rounded-xl">
                  <Sparkles className="w-4 h-4" /> AI Generate
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right: Actions sticky panel */}
      <div className="w-full lg:w-64 flex-shrink-0">
        <div className="sticky top-6 space-y-4">
          <div className="card p-5">
            <h3 className="font-bold text-gray-900 mb-4">Publish</h3>
            <div className="space-y-2 text-sm text-gray-600 mb-5">
              <div className="flex justify-between">
                <span>Questions</span>
                <span className="font-semibold text-gray-900">{questions.length}</span>
              </div>
              <div className="flex justify-between">
                <span>Total Points</span>
                <span className="font-semibold text-gray-900">{totalPoints}</span>
              </div>
              <div className="flex justify-between">
                <span>Difficulty</span>
                <span className="font-semibold text-gray-900 capitalize">{meta.difficulty}</span>
              </div>
            </div>
            <div className="space-y-2">
              <button
                onClick={() => handleSave('draft')}
                disabled={saving}
                className="w-full flex items-center justify-center gap-2 py-2.5 border-2 border-gray-200 rounded-xl text-sm font-semibold text-gray-700 hover:border-indigo-300 transition-colors"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save Draft
              </button>
              <button
                onClick={() => handleSave('published')}
                disabled={saving}
                className="btn-primary w-full flex items-center justify-center gap-2 py-2.5 text-sm"
              >
                <Eye className="w-4 h-4" /> Publish
              </button>
            </div>
          </div>

          <div className="card p-4">
            <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-3">Quick Add</h4>
            <div className="grid grid-cols-2 gap-2">
              {QUESTION_TYPES.map((t) => (
                <button
                  key={t.value}
                  onClick={() => setQuestions((qs) => [...qs, { ...newQuestion(), type: t.value as Question['type'] }])}
                  className="flex flex-col items-center gap-1.5 p-3 rounded-xl border border-gray-200 hover:border-indigo-300 hover:bg-indigo-50 transition-colors"
                >
                  <t.icon className="w-4 h-4 text-indigo-600" />
                  <span className="text-xs text-gray-600 text-center leading-tight">{t.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* AI Modal */}
      {showAiModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-xl">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-purple-600" />
                <h2 className="font-bold text-gray-900">AI Question Generator</h2>
              </div>
              <button onClick={() => setShowAiModal(false)} className="p-1 hover:bg-gray-100 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Topic</label>
                <input
                  className="input-field"
                  placeholder="e.g. Quadratic Equations"
                  value={aiForm.topic}
                  onChange={(e) => setAiForm({ ...aiForm, topic: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Questions</label>
                  <select className="input-field" value={aiForm.count} onChange={(e) => setAiForm({ ...aiForm, count: e.target.value })}>
                    {[3,5,8,10,15].map(n => <option key={n} value={n}>{n} questions</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Difficulty</label>
                  <select className="input-field" value={aiForm.difficulty} onChange={(e) => setAiForm({ ...aiForm, difficulty: e.target.value })}>
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
              </div>
              <p className="text-xs text-gray-400">
                Grade: <strong>{meta.grade || 'not set'}</strong> • Subject: <strong>{meta.subject || 'not set'}</strong>
              </p>
            </div>
            <div className="p-5 border-t border-gray-100 flex gap-3">
              <button onClick={() => setShowAiModal(false)} className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50">Cancel</button>
              <button onClick={generateWithAI} disabled={aiLoading} className="flex-1 btn-primary flex items-center justify-center gap-2 py-2.5 text-sm bg-purple-600 hover:bg-purple-700"
                style={{ background: 'linear-gradient(135deg, #7C3AED, #4F46E5)' }}>
                {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {aiLoading ? 'Generating...' : 'Generate'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
