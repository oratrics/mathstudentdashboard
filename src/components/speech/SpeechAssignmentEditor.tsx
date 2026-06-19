'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Save, Eye, Loader2, Mic } from 'lucide-react'
import toast from 'react-hot-toast'
import { GRADES } from '@/lib/utils'

interface Form {
  title: string; description: string
  topic: string; instructions: string
  grade: string; subject: string; difficulty: 'easy' | 'medium' | 'hard'
  minDurationSec: number; maxDurationSec: number
}

interface Props {
  initialData?: Form & { _id?: string; status?: string }
}

const SAMPLE_TOPICS = [
  'My favourite hobby and why I love it',
  'A book that changed how I think',
  'The best holiday I have ever had',
  'A problem in my community and how I would solve it',
  'Why kindness matters more than being right',
  'A skill I want to learn this year',
  'Describe your favourite festival',
  'If you could invent anything, what would it be?',
]

export default function SpeechAssignmentEditor({ initialData }: Props) {
  const router = useRouter()
  const [form, setForm] = useState<Form>({
    title: initialData?.title || '',
    description: initialData?.description || '',
    topic: initialData?.topic || '',
    instructions: initialData?.instructions || '',
    grade: initialData?.grade || '',
    subject: initialData?.subject || 'English',
    difficulty: (initialData?.difficulty as Form['difficulty']) || 'easy',
    minDurationSec: initialData?.minDurationSec || 30,
    maxDurationSec: initialData?.maxDurationSec || 120,
  })
  const [saving, setSaving] = useState(false)
  const [savedId, setSavedId] = useState<string | null>(initialData?._id || null)

  function field<K extends keyof Form>(k: K, v: Form[K]) { setForm(f => ({ ...f, [k]: v })) }

  async function save(status: 'draft' | 'pending_review') {
    if (!form.title.trim()) { toast.error('Title is required'); return }
    if (!form.topic.trim()) { toast.error('Topic is required'); return }
    if (!form.grade)        { toast.error('Pick a grade'); return }
    if (form.minDurationSec >= form.maxDurationSec) {
      toast.error('Max duration must be greater than min'); return
    }
    setSaving(true)
    try {
      const url = savedId ? `/api/speech-assignments/${savedId}` : '/api/speech-assignments'
      const res = await fetch(url, {
        method: savedId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, status }),
      })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error || 'Save failed'); return }
      setSavedId(data.assignment?._id || savedId)
      toast.success(status === 'pending_review' ? '✅ Submitted for teacher review!' : '💾 Saved as draft')
      if (status === 'pending_review') router.push('/creator/speech')
    } finally { setSaving(false) }
  }

  return (
    <div className="max-w-3xl">
      <div className="card p-6 mb-4">
        <h2 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
          <Mic className="w-5 h-5 text-fuchsia-500" /> Assignment Details
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-sm font-semibold text-gray-700 mb-1">Title *</label>
            <input className="input-field text-base font-semibold"
              placeholder="e.g. Introduce Yourself in 60 seconds"
              value={form.title} onChange={e => field('title', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Grade *</label>
            <select className="input-field" value={form.grade} onChange={e => field('grade', e.target.value)}>
              <option value="">Select grade</option>
              {GRADES.map(g => <option key={g.value} value={g.value}>{g.label}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Subject</label>
            <input className="input-field" value={form.subject} onChange={e => field('subject', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Difficulty</label>
            <select className="input-field" value={form.difficulty} onChange={e => field('difficulty', e.target.value as Form['difficulty'])}>
              <option value="easy">🌟 Easy</option>
              <option value="medium">🔥 Medium</option>
              <option value="hard">💎 Hard</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Description</label>
            <input className="input-field" placeholder="Short summary for teachers"
              value={form.description} onChange={e => field('description', e.target.value)} />
          </div>
        </div>
      </div>

      <div className="card p-6 mb-4">
        <h2 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
          🎯 Speech Topic
        </h2>
        <textarea rows={3} className="input-field text-base resize-none"
          placeholder="What should the student speak about?"
          value={form.topic} onChange={e => field('topic', e.target.value)} />
        <div className="mt-3">
          <p className="text-xs font-semibold text-gray-500 mb-1.5">Quick samples:</p>
          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_TOPICS.map(t => (
              <button key={t} onClick={() => field('topic', t)}
                className="text-xs px-2 py-1 bg-fuchsia-50 hover:bg-fuchsia-100 text-fuchsia-700 border border-fuchsia-200 rounded-lg">
                {t.slice(0, 35) + (t.length > 35 ? '…' : '')}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-4">
          <label className="block text-sm font-semibold text-gray-700 mb-1">Extra instructions (optional)</label>
          <textarea rows={2} className="input-field text-sm resize-none"
            placeholder="Speak slowly, look at the camera, structure as intro/body/conclusion…"
            value={form.instructions} onChange={e => field('instructions', e.target.value)} />
        </div>
      </div>

      <div className="card p-6 mb-4">
        <h2 className="font-bold text-gray-900 mb-4">⏱️ Duration</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Minimum (seconds)</label>
            <input type="number" min={10} max={600} className="input-field"
              value={form.minDurationSec} onChange={e => field('minDurationSec', parseInt(e.target.value) || 30)} />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Maximum (seconds)</label>
            <input type="number" min={20} max={900} className="input-field"
              value={form.maxDurationSec} onChange={e => field('maxDurationSec', parseInt(e.target.value) || 120)} />
          </div>
        </div>
        <p className="text-xs text-gray-400 mt-2">Recording auto-stops at the maximum. Student gets an error if they finish below the minimum.</p>
      </div>

      <div className="flex gap-3 sticky bottom-4">
        <button onClick={() => save('draft')} disabled={saving}
          className="flex-1 py-3 border-2 border-gray-200 rounded-xl font-semibold text-gray-700 hover:border-indigo-300 flex items-center justify-center gap-2 bg-white shadow">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save Draft
        </button>
        <button onClick={() => save('pending_review')} disabled={saving}
          className="flex-1 py-3 btn-primary flex items-center justify-center gap-2 shadow">
          <Eye className="w-4 h-4" /> Submit for Review
        </button>
      </div>
    </div>
  )
}
