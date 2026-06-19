import { NextRequest, NextResponse } from 'next/server'
import { getAuthUser } from '@/lib/auth'
import { IQuestion, VisualQuestionType } from '@/models/Worksheet'

const BG_COLORS = ['#FFF8E1','#E8F5E9','#E3F2FD','#FCE4EC','#F3E5F5','#E0F7FA','#FBE9E7','#EFEBE9']

function id() {
  return `q_${Date.now()}_${Math.random().toString(36).slice(2)}`
}

function bg(i: number) { return BG_COLORS[i % BG_COLORS.length] }

// ── Pre-built visual question banks by topic ──
const TOPIC_BANKS: Record<string, IQuestion[]> = {
  counting: [
    { id: '', type: 'count_objects', instruction: 'Count the apples and write the number', emoji: '🍎', emojiCount: 4, correctAnswer: '4', points: 1, bgColor: '' },
    { id: '', type: 'count_objects', instruction: 'Count the stars', emoji: '⭐', emojiCount: 7, correctAnswer: '7', points: 1, bgColor: '' },
    { id: '', type: 'count_objects', instruction: 'How many balloons?', emoji: '🎈', emojiCount: 3, correctAnswer: '3', points: 1, bgColor: '' },
    { id: '', type: 'count_objects', instruction: 'Count the flowers', emoji: '🌸', emojiCount: 6, correctAnswer: '6', points: 1, bgColor: '' },
    { id: '', type: 'count_objects', instruction: 'Count the hearts', emoji: '❤️', emojiCount: 5, correctAnswer: '5', points: 1, bgColor: '' },
    { id: '', type: 'count_objects', instruction: 'How many dogs are there?', emoji: '🐶', emojiCount: 2, correctAnswer: '2', points: 1, bgColor: '' },
    { id: '', type: 'click_answer', instruction: 'Which group has 3 items?', options: ['🍎🍎', '🍎🍎🍎', '🍎🍎🍎🍎', '🍎'], optionLabels: ['2','3','4','1'], correctAnswer: '🍎🍎🍎', points: 1, bgColor: '' },
    { id: '', type: 'true_false', instruction: 'Is this statement true or false?', expression: '🐶🐶🐶 = 3 dogs', correctAnswer: 'True', points: 1, bgColor: '' },
    { id: '', type: 'missing_number', instruction: 'Fill in the missing number', expression: '1, 2, ___, 4, 5', correctAnswer: '3', points: 1, bgColor: '' },
    { id: '', type: 'compare_groups', instruction: 'Which group has more?', groupA: ['🍎','🍎','🍎'], groupB: ['🍎','🍎','🍎','🍎','🍎'], compareAnswer: 'B', correctAnswer: 'B', points: 1, bgColor: '' },
  ],
  addition: [
    { id: '', type: 'fill_visual', instruction: 'How many in total?', expression: '🍎🍎 + 🍎🍎🍎 = ___', correctAnswer: '5', points: 1, bgColor: '' },
    { id: '', type: 'fill_visual', instruction: 'Add the objects', expression: '⭐⭐⭐ + ⭐ = ___', correctAnswer: '4', points: 1, bgColor: '' },
    { id: '', type: 'missing_number', instruction: 'Find the missing number', expression: '3 + ___ = 7', correctAnswer: '4', points: 1, bgColor: '' },
    { id: '', type: 'click_answer', instruction: 'What is 2 + 3?', options: ['4','5','6','7'], optionLabels: ['four','five','six','seven'], correctAnswer: '5', points: 1, bgColor: '' },
    { id: '', type: 'true_false', instruction: 'Is this correct?', expression: '4 + 3 = 7', correctAnswer: 'True', points: 1, bgColor: '' },
    { id: '', type: 'true_false', instruction: 'Is this correct?', expression: '5 + 2 = 8', correctAnswer: 'False', points: 1, bgColor: '' },
    { id: '', type: 'fill_visual', instruction: 'Complete the addition', expression: '🐶🐶 + 🐶🐶🐶🐶 = ___', correctAnswer: '6', points: 1, bgColor: '' },
    { id: '', type: 'mcq', instruction: 'Solve: 6 + 4 = ?', options: ['8','9','10','11'], correctAnswer: '10', points: 1, bgColor: '' },
    { id: '', type: 'missing_number', instruction: 'Find the missing addend', expression: '___ + 5 = 9', correctAnswer: '4', points: 1, bgColor: '' },
    { id: '', type: 'compare_groups', instruction: 'Which is more: 3+2 or 2+2?', groupA: ['⭐','⭐','⭐','⭐','⭐'], groupB: ['⭐','⭐','⭐','⭐'], compareAnswer: 'A', correctAnswer: 'A', points: 1, bgColor: '' },
  ],
  subtraction: [
    { id: '', type: 'fill_visual', instruction: 'How many are left?', expression: '🍎🍎🍎🍎🍎 - 🍎🍎 = ___', correctAnswer: '3', points: 1, bgColor: '' },
    { id: '', type: 'click_answer', instruction: 'What is 8 - 3?', options: ['4','5','6','7'], correctAnswer: '5', points: 1, bgColor: '' },
    { id: '', type: 'missing_number', instruction: 'Find the missing number', expression: '10 - ___ = 6', correctAnswer: '4', points: 1, bgColor: '' },
    { id: '', type: 'true_false', instruction: 'Is this correct?', expression: '7 - 3 = 4', correctAnswer: 'True', points: 1, bgColor: '' },
    { id: '', type: 'fill_visual', instruction: 'Subtract the animals', expression: '🐶🐶🐶🐶🐶🐶 - 🐶🐶🐶 = ___', correctAnswer: '3', points: 1, bgColor: '' },
    { id: '', type: 'mcq', instruction: 'Solve: 9 - 4 = ?', options: ['3','4','5','6'], correctAnswer: '5', points: 1, bgColor: '' },
  ],
  shapes: [
    { id: '', type: 'click_answer', instruction: 'Which shape is a circle?', options: ['🔵','🔷','▪️','📐'], optionLabels: ['Circle','Diamond','Square','Triangle'], correctAnswer: '🔵', points: 1, bgColor: '' },
    { id: '', type: 'click_answer', instruction: 'Which shape has 3 sides?', options: ['🟡','🔷','🔺','🟥'], optionLabels: ['Circle','Diamond','Triangle','Rectangle'], correctAnswer: '🔺', points: 1, bgColor: '' },
    { id: '', type: 'true_false', instruction: 'Is this statement true?', expression: 'A square has 4 equal sides', correctAnswer: 'True', points: 1, bgColor: '' },
    { id: '', type: 'true_false', instruction: 'Is this statement true?', expression: 'A triangle has 4 corners', correctAnswer: 'False', points: 1, bgColor: '' },
    { id: '', type: 'drag_sort', instruction: 'Sort the shapes', categories: [{label:'Round',emoji:'🔵',items:[]},{label:'Angular',emoji:'🔷',items:[]}], dragItems: ['🔵','🔷','⭕','🔶','🟣','🔺'], correctAnswer: '', points: 1, bgColor: '' },
    { id: '', type: 'fill_visual', instruction: 'A circle has ___ sides', expression: 'A circle has ___ sides', correctAnswer: '0', points: 1, bgColor: '' },
    { id: '', type: 'sequence_order', instruction: 'Order shapes from fewest to most sides', options: ['Circle (0)','Triangle (3)','Square (4)','Pentagon (5)'], correctAnswer: JSON.stringify(['Circle (0)','Triangle (3)','Square (4)','Pentagon (5)']), points: 1, bgColor: '' },
  ],
  fractions: [
    { id: '', type: 'click_answer', instruction: 'Which shows one half?', options: ['🍕🍕','🍕','🍕🍕🍕🍕','🍕🍕🍕'], optionLabels: ['2/2','1/2 ✓','4/4','3/4'], correctAnswer: '🍕', points: 2, bgColor: '' },
    { id: '', type: 'true_false', instruction: 'Is this statement correct?', expression: '½ of 10 = 5', correctAnswer: 'True', points: 2, bgColor: '' },
    { id: '', type: 'true_false', instruction: 'Is this correct?', expression: '¼ > ½', correctAnswer: 'False', points: 2, bgColor: '' },
    { id: '', type: 'fill_visual', instruction: 'Complete the fraction', expression: '½ + ½ = ___', correctAnswer: '1', points: 2, bgColor: '' },
    { id: '', type: 'fill_visual', instruction: 'Find the answer', expression: '¼ of 8 = ___', correctAnswer: '2', points: 2, bgColor: '' },
    { id: '', type: 'mcq', instruction: 'Which fraction is largest?', options: ['¼','½','⅓','⅛'], correctAnswer: '½', points: 2, bgColor: '' },
    { id: '', type: 'compare_groups', instruction: '½ of 10 vs ¼ of 20?', groupA: ['⭐','⭐','⭐','⭐','⭐'], groupB: ['⭐','⭐','⭐','⭐','⭐'], compareAnswer: 'equal', correctAnswer: 'equal', points: 2, bgColor: '' },
  ],
  numbers: [
    { id: '', type: 'sequence_order', instruction: 'Put these numbers in order (smallest first)', options: ['7','2','9','1','5'], correctAnswer: JSON.stringify(['1','2','5','7','9']), points: 1, bgColor: '' },
    { id: '', type: 'click_answer', instruction: 'Which number is greater: 7 or 9?', options: ['6','7','8','9'], correctAnswer: '9', points: 1, bgColor: '' },
    { id: '', type: 'missing_number', instruction: 'Complete the sequence', expression: '5, 10, ___, 20, 25', correctAnswer: '15', points: 1, bgColor: '' },
    { id: '', type: 'true_false', instruction: 'Is this true?', expression: '15 > 12', correctAnswer: 'True', points: 1, bgColor: '' },
    { id: '', type: 'fill_visual', instruction: 'Write the number that comes after 19', expression: '19, ___', correctAnswer: '20', points: 1, bgColor: '' },
    { id: '', type: 'compare_groups', instruction: 'Compare the two groups', groupA: ['1️⃣','2️⃣','3️⃣','4️⃣','5️⃣','6️⃣','7️⃣','8️⃣'], groupB: ['1️⃣','2️⃣','3️⃣','4️⃣','5️⃣'], compareAnswer: 'A', correctAnswer: 'A', points: 1, bgColor: '' },
  ],
  multiplication: [
    { id: '', type: 'fill_visual', instruction: 'Count in groups', expression: '🍎🍎🍎 × 2 groups = ___', correctAnswer: '6', points: 2, bgColor: '' },
    { id: '', type: 'click_answer', instruction: 'What is 3 × 4?', options: ['10','11','12','13'], correctAnswer: '12', points: 2, bgColor: '' },
    { id: '', type: 'true_false', instruction: 'Is this correct?', expression: '5 × 2 = 10', correctAnswer: 'True', points: 2, bgColor: '' },
    { id: '', type: 'fill_visual', instruction: 'Complete', expression: '___ × 3 = 15', correctAnswer: '5', points: 2, bgColor: '' },
    { id: '', type: 'missing_number', instruction: 'Fill the multiplication table', expression: '4 × ___ = 20', correctAnswer: '5', points: 2, bgColor: '' },
    { id: '', type: 'mcq', instruction: 'Which is the same as 3+3+3?', options: ['3×2','3×3','3×4','3×1'], correctAnswer: '3×3', points: 2, bgColor: '' },
  ],
  animals: [
    { id: '', type: 'drag_sort', instruction: 'Sort the animals', categories: [{label:'Farm',emoji:'🐄',items:[]},{label:'Wild',emoji:'🦁',items:[]}], dragItems: ['🐄','🦁','🐔','🐯','🐑','🐘'], correctAnswer: '', points: 1, bgColor: '' },
    { id: '', type: 'click_answer', instruction: 'Which animal lives in water?', options: ['🐶','🦁','🐟','🐘'], optionLabels: ['Dog','Lion','Fish','Elephant'], correctAnswer: '🐟', points: 1, bgColor: '' },
    { id: '', type: 'match_pairs', instruction: 'Match animal to its sound', pairs: [{left:'🐶',right:'Woof'},{left:'🐱',right:'Meow'},{left:'🐄',right:'Moo'},{left:'🐔',right:'Cluck'}], points: 1, bgColor: '' },
    { id: '', type: 'true_false', instruction: 'Is this true?', emoji: '🦋', expression: 'A butterfly is an insect', correctAnswer: 'True', points: 1, bgColor: '' },
    { id: '', type: 'sequence_order', instruction: 'Order by size (smallest first)', options: ['🐘','🐭','🐕','🐋'], correctAnswer: JSON.stringify(['🐭','🐕','🐘','🐋']), points: 1, bgColor: '' },
  ],
}

function findBank(topic: string): IQuestion[] {
  const t = topic.toLowerCase()
  for (const [key, bank] of Object.entries(TOPIC_BANKS)) {
    if (t.includes(key) || key.includes(t.split(' ')[0])) return bank
  }
  return TOPIC_BANKS.counting // default
}

export async function POST(req: NextRequest) {
  try {
    const authUser = await getAuthUser()
    if (!authUser || !['creator', 'super_admin'].includes(authUser.role)) {
      return NextResponse.json({ error: 'Only creators can generate worksheets' }, { status: 403 })
    }

    const { grade, subject, topic, difficulty, count } = await req.json()
    if (!topic) return NextResponse.json({ error: 'Topic required' }, { status: 400 })

    const bank = findBank(topic)
    const n = parseInt(count) || 5
    const pts = difficulty === 'easy' ? 1 : difficulty === 'medium' ? 2 : 3

    // Shuffle and pick
    const shuffled = [...bank].sort(() => Math.random() - 0.5)
    const picked = shuffled.slice(0, Math.min(n, shuffled.length))

    // If need more, repeat with variations
    while (picked.length < n) {
      picked.push(bank[picked.length % bank.length])
    }

    const questions: IQuestion[] = picked.slice(0, n).map((q, i) => ({
      ...q,
      id: id(),
      bgColor: bg(i),
      points: pts,
    }))

    return NextResponse.json({ success: true, questions })
  } catch {
    return NextResponse.json({ error: 'Generation failed' }, { status: 500 })
  }
}
