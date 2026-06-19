// Shared grading for image_overlay worksheets — browser- and server-safe.
// Used by /api/public/submit AND the teacher preview mode (client-side).

import { normaliseSpeech } from './numberWords'

const DISPLAY_ONLY = new Set(['text', 'heading', 'link', 'highlight', 'image', 'emojiGroup'])

interface FieldLike {
  id: string
  fieldType: string
  correctAnswer?: string
  points?: number
  options?: string[]
}

interface PageLike {
  id: string
  fields: FieldLike[]
}

interface AnswerInput {
  fieldId: string
  pageId?: string
  answer: string
}

export interface GradedAnswer {
  fieldId: string
  pageId?: string
  answer: string
  isCorrect: boolean
  pointsEarned: number
}

export interface GradeResult {
  totalScore: number
  maxScore: number
  percentage: number
  gradedAnswers: GradedAnswer[]
}

function normalize(s: unknown): string {
  return String(s ?? '').toLowerCase().trim()
}

function compareAnswers(given: string, correct: string): boolean {
  const g = normalize(given)
  const c = normalize(correct)
  if (!g || !c) return false
  if (g === c) return true
  const gNum = parseFloat(g)
  const cNum = parseFloat(c)
  if (!isNaN(gNum) && !isNaN(cNum)) return gNum === cNum
  return false
}

function gradeOne(field: FieldLike, given: string): boolean {
  if (DISPLAY_ONLY.has(field.fieldType)) return true

  if (field.fieldType === 'matchpairs') {
    try {
      const studentMatches: Record<string, string> = JSON.parse(given || '{}')
      const correctPairs = (field.options || []).map(o => {
        const [l, r] = o.split('|').map(s => s.trim())
        return { left: l, right: r }
      })
      return correctPairs.length > 0 &&
        correctPairs.every(p => studentMatches[p.left] === p.right) &&
        Object.keys(studentMatches).length === correctPairs.length
    } catch { return false }
  }

  if (field.fieldType === 'checkbox') {
    const correct = (field.correctAnswer || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean).sort()
    const got = String(given || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean).sort()
    return correct.length > 0 && JSON.stringify(correct) === JSON.stringify(got)
  }

  if (field.fieldType === 'speech') {
    const c = normaliseSpeech(field.correctAnswer || '')
    const g = normaliseSpeech(given || '')
    return !!c && (g === c || g.includes(c))
  }

  if (field.fieldType === 'wordsearch') {
    try {
      const foundWords: { word: string }[] = JSON.parse(String(given || '[]'))
      const required = new Set(
        (field.options || []).map(w => w.toUpperCase().replace(/[^A-Z]/g, '')).filter(Boolean)
      )
      const got = new Set(foundWords.map(f => String(f.word || '').toUpperCase()))
      return required.size > 0 && [...required].every(w => got.has(w))
    } catch { return false }
  }

  if (field.fieldType === 'dragdrop') {
    try {
      const studentAssign: Record<string, string> = JSON.parse(String(given || '{}'))
      const correctMap: Record<string, string> = {}
      for (const o of (field.options || [])) {
        const [name, cat] = o.split('|').map(s => s.trim())
        if (name && cat) correctMap[name] = cat
      }
      const keys = Object.keys(correctMap)
      return keys.length > 0 && keys.every(k => normalize(studentAssign[k]) === normalize(correctMap[k]))
    } catch { return false }
  }

  if (field.fieldType === 'formula') {
    const n = (s: string) => String(s).replace(/\s+/g, '').toLowerCase()
    return !!field.correctAnswer && n(given || '') === n(field.correctAnswer)
  }

  // input, mcq, truefalse, dropdown — all fall through to text compare
  return compareAnswers(given, field.correctAnswer || '')
}

export function gradeOverlay(
  pages: PageLike[],
  answers: AnswerInput[],
  // legacy single-page fields
  legacyFields?: FieldLike[],
): GradeResult {
  const fieldMap = new Map<string, FieldLike>()
  if (pages?.length) {
    for (const pg of pages) {
      for (const f of pg.fields) fieldMap.set(f.id, f)
    }
  } else if (legacyFields?.length) {
    for (const f of legacyFields) fieldMap.set(f.id, f)
  }

  let totalScore = 0
  const gradedAnswers: GradedAnswer[] = (answers || []).map(a => {
    const field = fieldMap.get(a.fieldId)
    if (!field) {
      return { fieldId: a.fieldId, pageId: a.pageId, answer: a.answer, isCorrect: false, pointsEarned: 0 }
    }
    if (DISPLAY_ONLY.has(field.fieldType)) {
      return { fieldId: a.fieldId, pageId: a.pageId, answer: '', isCorrect: true, pointsEarned: 0 }
    }
    const isCorrect = gradeOne(field, a.answer)
    const pointsEarned = isCorrect ? (field.points ?? 1) : 0
    totalScore += pointsEarned
    return { fieldId: a.fieldId, pageId: a.pageId, answer: a.answer, isCorrect, pointsEarned }
  })

  const gradableFields = Array.from(fieldMap.values()).filter(f => !DISPLAY_ONLY.has(f.fieldType))
  const maxScore = gradableFields.reduce((s, f) => s + (f.points ?? 1), 0)
  const percentage = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0

  return { totalScore, maxScore, percentage, gradedAnswers }
}
