'use client'

import { useState, useEffect, useCallback } from 'react'
import { BookMarked, Plus, Trash2, Loader2, X } from 'lucide-react'
import toast from 'react-hot-toast'

interface PYQQuestion {
  _id: string
  exam: string
  year: number
  grade: string
  topic: string
  difficulty: 'easy' | 'medium' | 'hard'
  type: 'mcq' | 'short_answer'
  instruction: string
  options: string[]
  correctAnswer: string
  explanation: string
  points: number
  status: 'draft' | 'published'
  createdBy?: { name?: string }
  createdAt: string
}

const DIFFICULTY_BADGE: Record<string, string> = {
  easy: 'bg-green-100 text-green-700 border border-green-200',
  medium: 'bg-amber-100 text-amber-700 border border-amber-200',
  hard: 'bg-red-100 text-red-700 border border-red-200',
}

const emptyForm = {
  exam: '',
  year: new Date().getFullYear(),
  grade: '',
  topic: '',
  difficulty: 'medium' as const,
  type: 'short_answer' as 'mcq' | 'short_answer',
  instruction: '',
  options: ['', '', '', ''],
  correctAnswer: '',
  explanation: '',
  points: 1,
  status: 'published' as 'draft' | 'published',
}

export default function AdminPyqPage() {
  const [questions, setQuestions] = useState<PYQQuestion[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    fetch('/api/admin/pyq?limit=200')
      .then((r) => r.json())
      .then((d) => setQuestions(d.success ? d.data.questions : []))
      .catch(() => toast.error('Could not load'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { load() }, [load])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        ...form,
        options: form.type === 'mcq' ? form.options.filter((o) => o.trim()) : [],
      }
      const res = await fetch('/api/admin/pyq', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || 'Could not save')

      toast.success('Question added')
      setForm(emptyForm)
      setShowForm(false)
      load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this question?')) return
    try {
      const res = await fetch(`/api/admin/pyq/${id}`, { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || 'Could not delete')
      setQuestions((prev) => prev.filter((q) => q._id !== id))
      toast.success('Deleted')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    }
  }

  async function toggleStatus(q: PYQQuestion) {
    const nextStatus = q.status === 'published' ? 'draft' : 'published'
    try {
      const res = await fetch(`/api/admin/pyq/${q._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || 'Could not update')
      setQuestions((prev) => prev.map((x) => (x._id === q._id ? { ...x, status: nextStatus } : x)))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    }
  }

  return (
    <div className="fade-in max-w-5xl mx-auto">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <BookMarked className="w-6 h-6 text-indigo-500" />
            PYQ Question Bank
          </h1>
          <p className="text-gray-500 mt-0.5 text-sm">{questions.length} questions total</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl gradient-primary text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" /> Add Question
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => !saving && setShowForm(false)} />
          <form
            onSubmit={handleCreate}
            className="relative bg-white rounded-2xl shadow-2xl w-full max-w-xl p-6 max-h-[85vh] overflow-y-auto fade-in"
          >
            <button type="button" onClick={() => setShowForm(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-bold text-gray-900 mb-4">Add PYQ Question</h2>

            <div className="grid grid-cols-2 gap-3 mb-3">
              <input required placeholder="Exam (e.g. NTSE)" value={form.exam}
                onChange={(e) => setForm({ ...form, exam: e.target.value })}
                className="px-3 py-2 rounded-lg border border-gray-200 text-sm" />
              <input required type="number" placeholder="Year" value={form.year}
                onChange={(e) => setForm({ ...form, year: Number(e.target.value) })}
                className="px-3 py-2 rounded-lg border border-gray-200 text-sm" />
              <input required placeholder="Grade (e.g. 8)" value={form.grade}
                onChange={(e) => setForm({ ...form, grade: e.target.value })}
                className="px-3 py-2 rounded-lg border border-gray-200 text-sm" />
              <input required placeholder="Topic (e.g. Algebra)" value={form.topic}
                onChange={(e) => setForm({ ...form, topic: e.target.value })}
                className="px-3 py-2 rounded-lg border border-gray-200 text-sm" />
              <select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value as typeof form.difficulty })}
                className="px-3 py-2 rounded-lg border border-gray-200 text-sm">
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as typeof form.type })}
                className="px-3 py-2 rounded-lg border border-gray-200 text-sm">
                <option value="short_answer">Short Answer</option>
                <option value="mcq">MCQ</option>
              </select>
            </div>

            <textarea required placeholder="Question" value={form.instruction}
              onChange={(e) => setForm({ ...form, instruction: e.target.value })}
              rows={2} className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm mb-3" />

            {form.type === 'mcq' && (
              <div className="grid grid-cols-2 gap-2 mb-3">
                {form.options.map((opt, i) => (
                  <input key={i} placeholder={`Option ${i + 1}`} value={opt}
                    onChange={(e) => {
                      const next = [...form.options]
                      next[i] = e.target.value
                      setForm({ ...form, options: next })
                    }}
                    className="px-3 py-2 rounded-lg border border-gray-200 text-sm" />
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 mb-3">
              <input required placeholder="Correct answer" value={form.correctAnswer}
                onChange={(e) => setForm({ ...form, correctAnswer: e.target.value })}
                className="px-3 py-2 rounded-lg border border-gray-200 text-sm" />
              <input type="number" placeholder="Points" value={form.points}
                onChange={(e) => setForm({ ...form, points: Number(e.target.value) })}
                className="px-3 py-2 rounded-lg border border-gray-200 text-sm" />
            </div>

            <textarea placeholder="Explanation (optional)" value={form.explanation}
              onChange={(e) => setForm({ ...form, explanation: e.target.value })}
              rows={2} className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm mb-3" />

            <label className="flex items-center gap-2 text-sm text-gray-600 mb-4">
              <input type="checkbox" checked={form.status === 'draft'}
                onChange={(e) => setForm({ ...form, status: e.target.checked ? 'draft' : 'published' })} />
              Save as draft (students won&apos;t see it yet)
            </label>

            <button type="submit" disabled={saving}
              className="w-full py-2.5 rounded-xl gradient-primary text-white font-semibold disabled:opacity-50 flex items-center justify-center gap-2">
              {saving && <Loader2 className="w-4 h-4 animate-spin" />} Save Question
            </button>
          </form>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center h-40">
          <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
        </div>
      ) : questions.length === 0 ? (
        <div className="card p-14 text-center">
          <BookMarked className="w-14 h-14 text-gray-200 mx-auto mb-4" />
          <h3 className="font-bold text-gray-600 text-lg">No PYQ questions yet</h3>
          <p className="text-gray-400 text-sm mt-1">Click &quot;Add Question&quot; to upload the first one.</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="divide-y divide-gray-100">
            {questions.map((q) => (
              <div key={q._id} className="flex items-start gap-3 px-5 py-3.5 hover:bg-gray-50">
                <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full flex-shrink-0 mt-0.5 ${DIFFICULTY_BADGE[q.difficulty]}`}>
                  {q.difficulty}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800">{q.instruction}</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {q.exam} {q.year} · Grade {q.grade} · {q.topic} · Answer: {q.correctAnswer}
                  </p>
                </div>
                <button
                  onClick={() => toggleStatus(q)}
                  className={`text-[10px] font-semibold px-2.5 py-1 rounded-full flex-shrink-0 ${
                    q.status === 'published'
                      ? 'bg-green-100 text-green-700 border border-green-200'
                      : 'bg-blue-100 text-blue-700 border border-blue-200'
                  }`}
                >
                  {q.status}
                </button>
                <button
                  onClick={() => handleDelete(q._id)}
                  className="text-red-400 hover:text-red-600 flex-shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
