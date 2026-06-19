import { NextRequest, NextResponse } from 'next/server'
import { connectDB } from '@/lib/mongodb'
import Worksheet from '@/models/Worksheet'
import Submission from '@/models/Submission'
import type { IQuestion, IOverlayField } from '@/models/Worksheet'
import { normaliseSpeech } from '@/lib/numberWords'
import { hit, clientIp, tooManyResponse } from '@/lib/rateLimit'
import { isValidObjectId, detectBot, safeStr, badRequest } from '@/lib/security'

const NAME_MAX = 80
const EMAIL_MAX = 200
const ANSWERS_MAX = 500
const ANSWER_VALUE_MAX = 1000

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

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

export async function POST(req: NextRequest) {
  try {
    // ── Rate limit per IP — two tiers ──
    const ip = clientIp(req)
    const minute = hit(ip, { store: 'submit:minute', windowMs: 60_000, max: 5 })
    if (!minute.ok) return tooManyResponse(minute.retryAfter, 'Too many submissions — wait a moment.')
    const hour = hit(ip, { store: 'submit:hour', windowMs: 60 * 60_000, max: 30 })
    if (!hour.ok) return tooManyResponse(hour.retryAfter, 'You have submitted a lot today — try again in a bit.')

    await connectDB()
    const body = await req.json()
    const {
      worksheetId,
      studentName: rawName,
      studentEmail: rawEmail,
      answers,
      overlayAnswers,
      timeTaken,
    } = body

    // ── Basic shape & ObjectId guard ──
    if (!isValidObjectId(worksheetId)) return badRequest('Invalid worksheet id')

    // ── Bot heuristics — honeypot + speed check ──
    const botReason = detectBot(body)
    if (botReason) {
      // Same generic error so bots can't probe which check tripped them.
      return badRequest('Submission rejected. Please try again from the worksheet page.', 400)
    }

    // ── Trim + cap name/email ──
    const studentName = safeStr(rawName, NAME_MAX)
    const studentEmail = safeStr(rawEmail, EMAIL_MAX)
    if (!studentName) return badRequest('Name is required')
    if (studentEmail && !EMAIL_RE.test(studentEmail)) return badRequest('Please provide a valid email address')

    // ── Per-IP per-worksheet rapid-duplicate guard (1 / 30 s) ──
    const dupKey = `${ip}|${worksheetId}`
    const dup = hit(dupKey, { store: 'submit:dup', windowMs: 30_000, max: 1 })
    if (!dup.ok) return tooManyResponse(dup.retryAfter, 'You just submitted this worksheet — wait a few seconds.')

    // ── Payload size sanity ──
    const overlayLen = Array.isArray(overlayAnswers) ? overlayAnswers.length : 0
    const answersLen = Array.isArray(answers) ? answers.length : 0
    if (overlayLen + answersLen > ANSWERS_MAX) return badRequest('Too many answers in submission')

    const worksheet = await Worksheet.findOne({
      _id: worksheetId,
      shareEnabled: true,
      status: 'published',
    })
    if (!worksheet) {
      return NextResponse.json({ error: 'Worksheet not available' }, { status: 404 })
    }

    // ── Image overlay worksheet grading ──
    if (worksheet.worksheetType === 'image_overlay') {
      const fieldMap = new Map<string, IOverlayField>()
      if (worksheet.overlayPages?.length) {
        for (const pg of worksheet.overlayPages) {
          for (const f of pg.fields) fieldMap.set(f.id, f)
        }
      } else {
        for (const f of (worksheet.overlayFields || [])) fieldMap.set(f.id, f)
      }

      const DISPLAY_ONLY = new Set(['text', 'heading', 'link', 'highlight', 'image', 'emojiGroup'])
      let totalScore = 0
      const gradedAnswers = (overlayAnswers || []).map((answer: { fieldId: string; pageId?: string; answer: string }) => {
        const field = fieldMap.get(answer.fieldId)
        if (!field) {
          return { fieldId: answer.fieldId, pageId: answer.pageId, answer: answer.answer, isCorrect: false, pointsEarned: 0 }
        }
        // Display-only fields (text/heading/link/highlight) are not graded
        if (DISPLAY_ONLY.has(field.fieldType)) {
          return { fieldId: answer.fieldId, pageId: answer.pageId, answer: '', isCorrect: true, pointsEarned: 0 }
        }

        let isCorrect = false
        if (field.fieldType === 'matchpairs') {
          try {
            const studentMatches: Record<string, string> = JSON.parse(answer.answer || '{}')
            const correctPairs = (field.options || []).map((o: string) => {
              const [l, r] = o.split('|').map(s => s.trim())
              return { left: l, right: r }
            })
            isCorrect = correctPairs.length > 0 &&
              correctPairs.every(p => studentMatches[p.left] === p.right) &&
              Object.keys(studentMatches).length === correctPairs.length
          } catch { isCorrect = false }
        } else if (field.fieldType === 'checkbox') {
          const correct = (field.correctAnswer || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean).sort()
          const given = String(answer.answer || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean).sort()
          isCorrect = correct.length > 0 && JSON.stringify(correct) === JSON.stringify(given)
        } else if (field.fieldType === 'speech') {
          // Loose comparison: digitise number-words ("ten"/"das"→"10"), lowercase,
          // strip punctuation, collapse whitespace.
          const correctNorm = normaliseSpeech(field.correctAnswer || '')
          const givenNorm = normaliseSpeech(answer.answer || '')
          // Accept exact match OR student transcript containing the expected phrase
          // (common when "the answer is ten" is said for a simple "10" target).
          isCorrect = !!correctNorm && (givenNorm === correctNorm || givenNorm.includes(correctNorm))
        } else if (field.fieldType === 'wordsearch') {
          try {
            const foundWords: { word: string }[] = JSON.parse(String(answer.answer || '[]'))
            const requiredWords = new Set(
              (field.options || []).map((w: string) => w.toUpperCase().replace(/[^A-Z]/g, '')).filter(Boolean)
            )
            const foundSet = new Set(foundWords.map(f => String(f.word || '').toUpperCase()))
            isCorrect = requiredWords.size > 0 &&
              [...requiredWords].every(w => foundSet.has(w))
          } catch { isCorrect = false }
        } else if (field.fieldType === 'dragdrop') {
          try {
            const studentAssign: Record<string, string> = JSON.parse(String(answer.answer || '{}'))
            const correctMap: Record<string, string> = {}
            for (const o of (field.options || [])) {
              const [name, cat] = o.split('|').map((s: string) => s.trim())
              if (name && cat) correctMap[name] = cat
            }
            const keys = Object.keys(correctMap)
            isCorrect = keys.length > 0 &&
              keys.every(k => normalize(studentAssign[k]) === normalize(correctMap[k]))
          } catch { isCorrect = false }
        } else if (field.fieldType === 'formula') {
          // Whitespace-insensitive LaTeX comparison
          const norm = (s: string) => String(s).replace(/\s+/g, '').toLowerCase()
          isCorrect = !!field.correctAnswer && norm(answer.answer || '') === norm(field.correctAnswer)
        } else {
          isCorrect = compareAnswers(answer.answer, field.correctAnswer)
        }

        const pointsEarned = isCorrect ? field.points : 0
        totalScore += pointsEarned
        return { fieldId: answer.fieldId, pageId: answer.pageId, answer: answer.answer, isCorrect, pointsEarned }
      })

      const allFields = Array.from(fieldMap.values()).filter(f => !DISPLAY_ONLY.has(f.fieldType))
      const maxScore = allFields.reduce((s, f) => s + (f.points || 1), 0)
      const percentage = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0

      const submission = await Submission.create({
        worksheetId: worksheet._id,
        studentName: String(studentName).trim(),
        studentEmail: studentEmail ? String(studentEmail).toLowerCase().trim() : '',
        answers: gradedAnswers,
        totalScore,
        maxScore,
        percentage,
        submittedAt: new Date(),
        timeTaken,
      })

      return NextResponse.json({
        success: true,
        result: {
          submissionId: submission._id,
          studentName,
          totalScore,
          maxScore,
          percentage,
          answers: gradedAnswers,
        },
      })
    }

    // ── Visual worksheet grading ──
    let totalScore = 0
    const gradedAnswers = (answers || []).map((answer: { questionId: string; answer: string }) => {
      const question = worksheet.questions.find((q: IQuestion) => q.id === answer.questionId)
      if (!question) {
        return { ...answer, isCorrect: false, pointsEarned: 0 }
      }

      let isCorrect = false
      if (question.type === 'match_pairs') {
        try {
          const studentMatches: Record<string, string> = JSON.parse(answer.answer || '{}')
          const pairs = question.pairs || []
          isCorrect = pairs.length > 0 &&
            pairs.every((p: { left: string; right: string }) => studentMatches[p.left] === p.right) &&
            Object.keys(studentMatches).length === pairs.length
        } catch { isCorrect = false }
      } else if (question.type === 'compare_groups') {
        isCorrect = normalize(answer.answer) === normalize(question.compareAnswer || question.correctAnswer || '')
      } else if (question.type === 'sequence_order') {
        try {
          const given = Array.isArray(answer.answer) ? answer.answer : JSON.parse(String(answer.answer))
          const correct = JSON.parse(String(question.correctAnswer || '[]'))
          isCorrect = JSON.stringify(given) === JSON.stringify(correct)
        } catch { isCorrect = false }
      } else {
        isCorrect = compareAnswers(answer.answer, question.correctAnswer || '')
      }

      const pointsEarned = isCorrect ? question.points : 0
      totalScore += pointsEarned
      return { ...answer, isCorrect, pointsEarned }
    })

    const maxScore = worksheet.totalPoints || worksheet.questions.length
    const percentage = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0

    const submission = await Submission.create({
      worksheetId: worksheet._id,
      studentName: String(studentName).trim(),
      studentEmail: studentEmail ? String(studentEmail).toLowerCase().trim() : '',
      answers: gradedAnswers,
      totalScore,
      maxScore,
      percentage,
      submittedAt: new Date(),
      timeTaken,
    })

    return NextResponse.json({
      success: true,
      result: {
        submissionId: submission._id,
        studentName,
        totalScore,
        maxScore,
        percentage,
        answers: gradedAnswers,
        worksheet: {
          title: worksheet.title,
          grade: worksheet.grade,
          questions: worksheet.questions,
        },
      },
    })
  } catch (err) {
    console.error('public submit error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
