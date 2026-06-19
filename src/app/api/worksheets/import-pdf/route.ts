import { NextRequest, NextResponse } from 'next/server'
import { getAuthUser } from '@/lib/auth'
import { IQuestion, VisualQuestionType } from '@/models/Worksheet'
import * as pdfParseModule from 'pdf-parse'
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const pdfParse: (buffer: Buffer) => Promise<{ text: string }> = (pdfParseModule as any).default ?? pdfParseModule

const BG_COLORS = ['#FFF8E1','#E8F5E9','#E3F2FD','#FCE4EC','#F3E5F5','#E0F7FA','#FBE9E7','#EFEBE9']

function genId() {
  return `q_${Date.now()}_${Math.random().toString(36).slice(2)}`
}

// Parse raw PDF text into visual questions
function parseTextToQuestions(text: string): IQuestion[] {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean)
  const questions: IQuestion[] = []
  let i = 0
  let qIndex = 0

  while (i < lines.length && questions.length < 20) {
    const line = lines[i]

    // Detect numbered question: "1.", "Q1.", "Q1:", "Question 1:", "1)"
    const qMatch = line.match(/^(?:Q(?:uestion)?\s*)?(\d+)[.):\s]\s*(.+)/)
    if (!qMatch) { i++; continue }

    const instruction = qMatch[2].trim()
    const bg = BG_COLORS[qIndex % BG_COLORS.length]
    qIndex++

    // Peek ahead for options
    const opts: string[] = []
    let j = i + 1
    while (j < lines.length && j < i + 8) {
      const optLine = lines[j]
      const optMatch = optLine.match(/^[A-Da-d][.)]\s*(.+)/)
      if (optMatch) {
        opts.push(optMatch[1].trim())
        j++
      } else {
        break
      }
    }

    // Detect True/False question
    const isTrueFalse = /true.*false|false.*true|correct.*incorrect/i.test(instruction)
      || opts.some(o => /^(true|false|yes|no)$/i.test(o))

    // Detect fill in the blank
    const isFillBlank = /___+|_____|\[.*?\]|\(.*blank.*\)/i.test(instruction)

    // Detect match/pair question
    const isMatch = /match|pair|connect/i.test(instruction)

    let q: IQuestion

    if (isTrueFalse) {
      q = {
        id: genId(),
        type: 'true_false' as VisualQuestionType,
        instruction,
        expression: instruction,
        correctAnswer: 'True',
        points: 1,
        bgColor: bg,
      }
    } else if (isFillBlank) {
      q = {
        id: genId(),
        type: 'fill_visual' as VisualQuestionType,
        instruction,
        expression: instruction,
        correctAnswer: '',
        points: 1,
        bgColor: bg,
      }
    } else if (opts.length >= 2) {
      q = {
        id: genId(),
        type: 'mcq' as VisualQuestionType,
        instruction,
        options: opts,
        correctAnswer: opts[0], // teacher will fix
        points: 1,
        bgColor: bg,
      }
      i = j - 1 // skip options lines
    } else if (isMatch) {
      q = {
        id: genId(),
        type: 'match_pairs' as VisualQuestionType,
        instruction,
        pairs: [
          { left: '?', right: '?' },
          { left: '?', right: '?' },
        ],
        points: 2,
        bgColor: bg,
      }
    } else {
      // Default: short answer
      q = {
        id: genId(),
        type: 'short_answer' as VisualQuestionType,
        instruction,
        correctAnswer: '',
        points: 1,
        bgColor: bg,
      }
    }

    questions.push(q)
    i++
  }

  return questions
}

export async function POST(req: NextRequest) {
  try {
    const authUser = await getAuthUser()
    if (!authUser || !['creator', 'super_admin'].includes(authUser.role)) {
      return NextResponse.json({ error: 'Only creators can import PDFs' }, { status: 403 })
    }

    const formData = await req.formData()
    const file = formData.get('pdf') as File | null
    if (!file) return NextResponse.json({ error: 'No PDF uploaded' }, { status: 400 })
    if (!file.name.endsWith('.pdf') && file.type !== 'application/pdf') {
      return NextResponse.json({ error: 'File must be a PDF' }, { status: 400 })
    }
    if (file.size > 15 * 1024 * 1024) {
      return NextResponse.json({ error: 'PDF must be under 15 MB' }, { status: 400 })
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    const parsed = await pdfParse(buffer)
    const text = parsed.text

    if (!text || text.trim().length < 10) {
      return NextResponse.json({ error: 'Could not extract text from PDF. Make sure it is a text-based PDF.' }, { status: 400 })
    }

    const questions = parseTextToQuestions(text)

    if (questions.length === 0) {
      return NextResponse.json({
        error: 'No questions detected. Make sure questions are numbered (1., 2., Q1., etc.)',
      }, { status: 400 })
    }

    // Try to extract a title from first lines
    const firstLines = text.split('\n').map((l: string) => l.trim()).filter(Boolean)
    const title = firstLines[0]?.slice(0, 80) || 'Imported Worksheet'

    return NextResponse.json({ success: true, questions, title, rawText: text.slice(0, 500) })
  } catch (err) {
    console.error('PDF import error:', err)
    return NextResponse.json({ error: 'Failed to parse PDF' }, { status: 500 })
  }
}
