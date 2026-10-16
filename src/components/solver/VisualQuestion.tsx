'use client'

import { useState, useEffect } from 'react'
import { cn } from '@/lib/utils'
import { CheckCircle2, XCircle, GripVertical } from 'lucide-react'
import { IQuestion } from '@/models/Worksheet'

interface Props {
  question: IQuestion
  index: number
  answer: string
  onChange: (answer: string) => void
  submitted: boolean
  showResult?: boolean
}

// Repeat an emoji N times
function EmojiDisplay({ emoji, count, size = 'text-3xl' }: { emoji: string; count: number; size?: string }) {
  return (
    <div className="flex flex-wrap gap-2 justify-center my-3">
      {Array.from({ length: count }).map((_, i) => (
        <span
          key={i}
          className={`${size} select-none pop-in`}
          style={{ animationDelay: `${Math.min(i * 0.04, 0.6)}s` }}
        >
          {emoji}
        </span>
      ))}
    </div>
  )
}

export default function VisualQuestion({ question, index, answer, onChange, submitted, showResult }: Props) {
  const bgColors = ['#FFF8E1', '#E8F5E9', '#E3F2FD', '#FCE4EC', '#F3E5F5', '#E0F7FA', '#FBE9E7', '#EFEBE9']
  const bg = question.bgColor || bgColors[index % bgColors.length]

  const isCorrect = submitted && showResult
    ? String(answer).toLowerCase().trim() === String(question.correctAnswer || '').toLowerCase().trim()
    : null

  function ResultBadge() {
    if (!submitted || !showResult) return null
    return isCorrect
      ? <div className="flex items-center gap-1.5 text-green-700 bg-green-100 px-3 py-1 rounded-full text-sm font-bold mt-2"><CheckCircle2 className="w-4 h-4" /> Correct! +{question.points} pts</div>
      : <div className="flex flex-col gap-1 mt-2">
          <div className="flex items-center gap-1.5 text-red-700 bg-red-100 px-3 py-1 rounded-full text-sm font-bold w-fit"><XCircle className="w-4 h-4" /> Incorrect</div>
          {question.correctAnswer && <div className="text-xs text-green-700 font-semibold">Answer: {question.correctAnswer}</div>}
          {question.explanation && <div className="text-xs text-gray-500 italic">{question.explanation}</div>}
        </div>
  }

  const border = submitted && showResult
    ? isCorrect ? 'border-green-400 shadow-md shadow-green-100' : 'border-red-400 shadow-md shadow-red-100'
    : 'border-transparent hover:border-indigo-200 hover:shadow-md'

  return (
    <div
      className={cn('rounded-3xl border-2 shadow-sm overflow-hidden transition-all duration-200', border)}
      style={{ background: bg }}
    >
      {/* Question header */}
      <div className="px-5 pt-5 pb-3">
        <div className="flex items-start gap-3 mb-1">
          <span className="w-8 h-8 rounded-full gradient-primary text-white text-sm font-bold flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm shadow-indigo-300/50">
            {index + 1}
          </span>
          <p className="text-base font-semibold text-gray-800 leading-relaxed pt-0.5">{question.instruction}</p>
          {question.points ? (
            <span className="ml-auto flex-shrink-0 text-[11px] font-bold text-indigo-400 bg-white/70 rounded-full px-2 py-0.5 mt-0.5">
              {question.points} pt{question.points === 1 ? '' : 's'}
            </span>
          ) : null}
        </div>
      </div>

      {/* Question body */}
      <div className="px-5 pb-5">
        {/* COUNT OBJECTS */}
        {question.type === 'count_objects' && (
          <div>
            <EmojiDisplay emoji={question.emoji || '🍎'} count={question.emojiCount || 3} />
            <div className="flex items-center justify-center gap-3 mt-2">
              <input
                type="number"
                min={0} max={99}
                disabled={submitted}
                className="w-24 h-14 text-center text-3xl font-extrabold border-2 border-gray-300 rounded-xl focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 focus:outline-none bg-white transition-all shadow-sm"
                value={answer}
                onChange={e => onChange(e.target.value)}
                placeholder="?"
              />
            </div>
          </div>
        )}

        {/* CLICK ANSWER */}
        {question.type === 'click_answer' && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-2">
            {(question.options || []).map((opt, i) => {
              const selected = answer === opt
              const isOpt = question.type === 'click_answer'
              const optCorrect = submitted && opt === question.correctAnswer
              const optWrong = submitted && selected && opt !== question.correctAnswer
              return (
                <button
                  key={i}
                  disabled={submitted}
                  onClick={() => onChange(opt)}
                  className={cn(
                    'flex flex-col items-center gap-1.5 p-3 rounded-2xl border-2 transition-all duration-150',
                    selected && !submitted ? 'border-indigo-500 bg-indigo-50 scale-105 shadow-md shadow-indigo-100' : '',
                    !selected && !submitted ? 'border-gray-200 bg-white hover:border-indigo-300 hover:scale-105 hover:shadow-sm active:scale-95' : '',
                    optCorrect && submitted ? 'border-green-500 bg-green-50 shadow-sm shadow-green-100' : '',
                    optWrong ? 'border-red-400 bg-red-50' : '',
                    !selected && !optCorrect && submitted ? 'border-gray-200 bg-white opacity-60' : '',
                  )}
                >
                  <span className="text-4xl">{opt}</span>
                  {question.optionLabels?.[i] && (
                    <span className="text-xs text-gray-600 font-medium text-center">{question.optionLabels[i]}</span>
                  )}
                </button>
              )
            })}
          </div>
        )}

        {/* TRUE / FALSE */}
        {question.type === 'true_false' && (
          <div>
            {question.emoji && (
              <div className="text-5xl text-center my-3">{question.emoji}</div>
            )}
            {question.expression && (
              <div className="text-center text-xl font-bold text-gray-700 my-3 bg-white rounded-xl py-3 px-4 border border-gray-200">
                {question.expression}
              </div>
            )}
            <div className="grid grid-cols-2 gap-4 mt-3">
              {['True', 'False'].map(opt => {
                const selected = answer === opt
                const optCorrect = submitted && opt === question.correctAnswer
                const optWrong = submitted && selected && opt !== question.correctAnswer
                return (
                  <button
                    key={opt}
                    disabled={submitted}
                    onClick={() => onChange(opt)}
                    className={cn(
                      'py-4 rounded-2xl border-2 font-extrabold text-lg transition-all duration-150',
                      opt === 'True' ? 'text-green-700' : 'text-red-600',
                      selected && !submitted ? 'border-indigo-500 bg-white scale-105 shadow-md' : '',
                      !selected && !submitted ? 'border-gray-200 bg-white hover:scale-105 hover:border-indigo-200 active:scale-95' : '',
                      optCorrect && submitted ? (opt === 'True' ? 'border-green-500 bg-green-50' : 'border-green-500 bg-green-50') : '',
                      optWrong ? 'border-red-400 bg-red-50' : '',
                      !selected && !optCorrect && submitted ? 'opacity-50' : '',
                    )}
                  >
                    {opt === 'True' ? '✅ True' : '❌ False'}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* MCQ */}
        {question.type === 'mcq' && (
          <div className="space-y-2 mt-2">
            {(question.options || []).map((opt, i) => {
              const selected = answer === opt
              const optCorrect = submitted && opt === question.correctAnswer
              const optWrong = submitted && selected && opt !== question.correctAnswer
              const labels = ['A', 'B', 'C', 'D']
              return (
                <button
                  key={i}
                  disabled={submitted}
                  onClick={() => onChange(opt)}
                  className={cn(
                    'w-full text-left px-4 py-3 rounded-xl border-2 font-medium transition-all duration-150 flex items-center gap-3',
                    selected && !submitted ? 'border-indigo-500 bg-indigo-50 shadow-sm' : '',
                    !selected && !submitted ? 'border-gray-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/30 active:scale-[0.99]' : '',
                    optCorrect && submitted ? 'border-green-500 bg-green-50' : '',
                    optWrong ? 'border-red-400 bg-red-50' : '',
                    !selected && !optCorrect && submitted ? 'border-gray-200 bg-white opacity-60' : '',
                  )}
                >
                  <span className={cn(
                    'w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0',
                    selected || optCorrect ? 'gradient-primary text-white' : 'bg-gray-100 text-gray-600'
                  )}>{labels[i]}</span>
                  <span>{opt}</span>
                </button>
              )
            })}
          </div>
        )}

        {/* FILL VISUAL / MISSING NUMBER */}
        {(question.type === 'fill_visual' || question.type === 'missing_number') && (
          <div>
            <div className="text-center text-2xl font-bold text-gray-700 my-4 bg-white rounded-xl py-4 px-4 border-2 border-dashed border-indigo-200 flex items-center justify-center gap-2 flex-wrap">
              {(question.expression || '').split('___').map((part, i, arr) => (
                <span key={i} className="flex items-center gap-2">
                  <span className="text-2xl">{part}</span>
                  {i < arr.length - 1 && (
                    <input
                      type="text"
                      disabled={submitted}
                      value={answer}
                      onChange={e => onChange(e.target.value)}
                      className="w-16 h-12 text-center text-xl font-extrabold border-b-4 border-indigo-500 bg-transparent focus:outline-none focus:border-purple-500 transition-colors"
                      placeholder="?"
                    />
                  )}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* COMPARE GROUPS */}
        {question.type === 'compare_groups' && (
          <div>
            <div className="grid grid-cols-2 gap-4 my-3">
              {[
                { label: 'Group A', items: question.groupA || [], value: 'A' },
                { label: 'Group B', items: question.groupB || [], value: 'B' },
              ].map(g => (
                <div key={g.label} className="bg-white rounded-2xl border-2 border-dashed border-gray-200 p-3 text-center">
                  <div className="text-xs font-bold text-gray-500 mb-2">{g.label}</div>
                  <div className="flex flex-wrap gap-1 justify-center text-2xl">
                    {g.items.map((item, i) => <span key={i}>{item}</span>)}
                  </div>
                  <div className="text-sm font-bold text-gray-700 mt-2">{g.items.length}</div>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2 mt-3">
              {[
                { label: 'A has more', value: 'A', emoji: '⬆️' },
                { label: 'Equal', value: 'equal', emoji: '⚖️' },
                { label: 'B has more', value: 'B', emoji: '⬆️' },
              ].map(opt => {
                const selected = answer === opt.value
                const optCorrect = submitted && opt.value === question.compareAnswer
                const optWrong = submitted && selected && opt.value !== question.compareAnswer
                return (
                  <button
                    key={opt.value}
                    disabled={submitted}
                    onClick={() => onChange(opt.value)}
                    className={cn(
                      'py-3 rounded-xl border-2 text-sm font-bold transition-all flex flex-col items-center gap-1',
                      selected && !submitted ? 'border-indigo-500 bg-indigo-50 scale-105' : '',
                      !selected && !submitted ? 'border-gray-200 bg-white hover:border-indigo-300' : '',
                      optCorrect && submitted ? 'border-green-500 bg-green-50' : '',
                      optWrong ? 'border-red-400 bg-red-50' : '',
                    )}
                  >
                    <span>{opt.emoji}</span>
                    <span>{opt.label}</span>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* MATCH PAIRS */}
        {question.type === 'match_pairs' && (
          <MatchPairsQuestion
            pairs={question.pairs || []}
            answer={answer}
            onChange={onChange}
            submitted={submitted}
            correct={question.correctAnswer || ''}
          />
        )}

        {/* DRAG SORT */}
        {question.type === 'drag_sort' && (
          <DragSortQuestion
            categories={question.categories || []}
            dragItems={question.dragItems || []}
            answer={answer}
            onChange={onChange}
            submitted={submitted}
            correct={question.correctAnswer || ''}
          />
        )}

        {/* SHORT ANSWER */}
        {question.type === 'short_answer' && (
          <div className="mt-3">
            {question.emoji && <div className="text-5xl text-center mb-3">{question.emoji}</div>}
            <input
              type="text"
              disabled={submitted}
              className="input-field text-base"
              placeholder="Write your answer here..."
              value={answer}
              onChange={e => onChange(e.target.value)}
            />
          </div>
        )}

        {/* SEQUENCE ORDER */}
        {question.type === 'sequence_order' && (
          <SequenceQuestion
            options={question.options || []}
            answer={answer}
            onChange={onChange}
            submitted={submitted}
          />
        )}

        <ResultBadge />
      </div>
    </div>
  )
}

// ── Match Pairs Component ──
const PAIR_COLORS = [
  { border: '#6366F1', bg: '#EEF2FF', text: '#4338CA' },
  { border: '#EC4899', bg: '#FDF2F8', text: '#BE185D' },
  { border: '#F59E0B', bg: '#FFFBEB', text: '#B45309' },
  { border: '#10B981', bg: '#ECFDF5', text: '#065F46' },
  { border: '#3B82F6', bg: '#EFF6FF', text: '#1D4ED8' },
  { border: '#8B5CF6', bg: '#F5F3FF', text: '#6D28D9' },
]

function MatchPairsQuestion({ pairs, answer, onChange, submitted, correct }: {
  pairs: { left: string; right: string }[]
  answer: string
  onChange: (a: string) => void
  submitted: boolean
  correct: string
}) {
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null)
  const [matches, setMatches] = useState<Record<string, string>>(() => {
    try { return JSON.parse(answer) } catch { return {} }
  })
  const [shuffled] = useState(() => [...pairs.map(p => p.right)].sort(() => Math.random() - 0.5))

  // color index for each matched left item
  const colorMap: Record<string, number> = {}
  let colorIdx = 0
  for (const left of Object.keys(matches)) {
    colorMap[left] = colorIdx % PAIR_COLORS.length
    colorIdx++
  }

  function handleLeft(left: string) {
    if (submitted) return
    if (selectedLeft === left) { setSelectedLeft(null); return }
    setSelectedLeft(left)
  }

  function handleRight(right: string) {
    if (submitted || !selectedLeft) return
    // remove old mapping that pointed to this right item
    const cleaned = Object.fromEntries(Object.entries(matches).filter(([, v]) => v !== right))
    const newMatches = { ...cleaned, [selectedLeft]: right }
    setMatches(newMatches)
    onChange(JSON.stringify(newMatches))
    setSelectedLeft(null)
  }

  function clearMatch(left: string) {
    if (submitted) return
    const m = { ...matches }
    delete m[left]
    setMatches(m)
    onChange(JSON.stringify(m))
    setSelectedLeft(null)
  }

  // grading per pair
  let correctPairs: Record<string, boolean> = {}
  if (submitted) {
    const correctMap: Record<string, string> = {}
    pairs.forEach(p => { correctMap[p.left] = p.right })
    pairs.forEach(p => { correctPairs[p.left] = matches[p.left] === correctMap[p.left] })
  }

  const matchedRightItems = new Set(Object.values(matches))
  const allMatched = pairs.every(p => matches[p.left])

  return (
    <div className="mt-3 select-none">
      {/* Column headers */}
      <div className="grid grid-cols-[1fr_32px_1fr] gap-1 mb-2">
        <div className="text-center py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-extrabold tracking-widest uppercase">Column A</div>
        <div />
        <div className="text-center py-1.5 rounded-lg bg-purple-600 text-white text-xs font-extrabold tracking-widest uppercase">Column B</div>
      </div>

      {/* Hint */}
      {!submitted && (
        <p className="text-xs text-center text-gray-400 mb-3">
          {selectedLeft ? `✨ Now click a Column B item to match with "${selectedLeft}"` : 'Click a Column A item, then its match in Column B'}
        </p>
      )}

      {/* Pair rows */}
      <div className="space-y-2">
        {pairs.map((p, i) => {
          const matched = matches[p.left]
          const ci = colorMap[p.left] ?? -1
          const color = ci >= 0 ? PAIR_COLORS[ci] : null
          const isSelectedLeft = selectedLeft === p.left
          const pairCorrect = submitted ? correctPairs[p.left] : null

          // find which row in shuffled this matched item is at
          const matchedShuffledIdx = matched ? shuffled.indexOf(matched) : -1
          // right item for this row position
          const rightItem = shuffled[i]
          const rightMatched = matchedRightItems.has(rightItem)
          const rightMatchedBy = Object.entries(matches).find(([, v]) => v === rightItem)?.[0]
          const rightColor = rightMatchedBy ? PAIR_COLORS[(colorMap[rightMatchedBy] ?? 0) % PAIR_COLORS.length] : null
          const rightCorrect = submitted && rightMatched ? correctPairs[rightMatchedBy!] : null

          return (
            <div key={i} className="grid grid-cols-[1fr_32px_1fr] gap-1 items-center">
              {/* Left item */}
              <button
                onClick={() => matched && !isSelectedLeft ? clearMatch(p.left) : handleLeft(p.left)}
                disabled={submitted}
                className="relative flex items-center gap-2 px-3 py-2.5 rounded-xl border-2 font-semibold text-sm transition-all text-left w-full"
                style={{
                  borderColor: submitted
                    ? pairCorrect ? '#10B981' : '#EF4444'
                    : isSelectedLeft ? '#6366F1'
                    : color ? color.border : '#E5E7EB',
                  background: submitted
                    ? pairCorrect ? '#ECFDF5' : '#FEF2F2'
                    : isSelectedLeft ? '#EEF2FF'
                    : color ? color.bg : 'white',
                  transform: isSelectedLeft ? 'scale(1.03)' : 'scale(1)',
                }}
              >
                <span className="w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center font-extrabold text-xs"
                  style={{ background: isSelectedLeft ? '#6366F1' : color ? color.border : '#E5E7EB', color: 'white' }}>
                  {i + 1}
                </span>
                <span className="flex-1 truncate">{p.left}</span>
                {matched && !submitted && (
                  <span className="text-xs opacity-60">✕</span>
                )}
                {submitted && (pairCorrect ? <span className="text-green-600">✓</span> : <span className="text-red-500">✗</span>)}
              </button>

              {/* Connector dot */}
              <div className="flex items-center justify-center">
                {matched ? (
                  <div className="w-3 h-3 rounded-full border-2"
                    style={{ background: color?.border ?? '#10B981', borderColor: color?.border ?? '#10B981' }} />
                ) : (
                  <div className="w-2 h-2 rounded-full bg-gray-200" />
                )}
              </div>

              {/* Right item (shuffled position i) */}
              <button
                onClick={() => handleRight(rightItem)}
                disabled={submitted || rightMatched}
                className="flex items-center gap-2 px-3 py-2.5 rounded-xl border-2 font-semibold text-sm transition-all text-left w-full"
                style={{
                  borderColor: submitted
                    ? rightCorrect === true ? '#10B981' : rightCorrect === false ? '#EF4444' : '#E5E7EB'
                    : rightMatched ? (rightColor?.border ?? '#10B981')
                    : selectedLeft ? '#A5B4FC' : '#E5E7EB',
                  background: submitted
                    ? rightCorrect === true ? '#ECFDF5' : rightCorrect === false ? '#FEF2F2' : 'white'
                    : rightMatched ? (rightColor?.bg ?? '#ECFDF5') : 'white',
                  opacity: rightMatched && !submitted ? 0.7 : 1,
                  cursor: submitted || rightMatched ? 'default' : selectedLeft ? 'pointer' : 'not-allowed',
                  transform: selectedLeft && !rightMatched ? 'scale(1.02)' : 'scale(1)',
                }}
              >
                <span className="w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center font-extrabold text-xs"
                  style={{ background: rightColor ? rightColor.border : '#E5E7EB', color: 'white' }}>
                  {String.fromCharCode(97 + i)}
                </span>
                <span className="flex-1 truncate">{rightItem}</span>
                {submitted && rightCorrect === true && <span className="text-green-600">✓</span>}
                {submitted && rightCorrect === false && <span className="text-red-500">✗</span>}
              </button>
            </div>
          )
        })}
      </div>

      {/* Summary */}
      {!submitted && (
        <div className="mt-3 flex items-center justify-between text-xs text-gray-500">
          <span>{Object.keys(matches).length}/{pairs.length} matched</span>
          {Object.keys(matches).length > 0 && (
            <button onClick={() => { setMatches({}); onChange('{}') }} className="text-red-400 hover:text-red-600 font-semibold">
              Clear all
            </button>
          )}
        </div>
      )}
      {submitted && (
        <div className="mt-3 p-2 rounded-lg bg-white border border-gray-100 text-xs text-gray-600">
          <p className="font-bold mb-1 text-gray-700">Answer Key:</p>
          {pairs.map((p, i) => (
            <div key={i} className="flex items-center gap-1.5 mb-0.5">
              <span className={correctPairs[p.left] ? 'text-green-600' : 'text-red-500'}>{correctPairs[p.left] ? '✓' : '✗'}</span>
              <span>{p.left}</span>
              <span className="text-gray-400">→</span>
              <span className="font-semibold">{p.right}</span>
              {!correctPairs[p.left] && matches[p.left] && (
                <span className="text-gray-400">(you said: {matches[p.left]})</span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Drag Sort Component ──
function DragSortQuestion({ categories, dragItems, answer, onChange, submitted, correct }: {
  categories: { label: string; emoji: string; items: string[] }[]
  dragItems: string[]
  answer: string
  onChange: (a: string) => void
  submitted: boolean
  correct: string
}) {
  const [buckets, setBuckets] = useState<Record<string, string[]>>(() => {
    try { return JSON.parse(answer) } catch {
      return Object.fromEntries(categories.map(c => [c.label, []]))
    }
  })
  const [unplaced, setUnplaced] = useState<string[]>(() => {
    try {
      const placed = new Set(Object.values(JSON.parse(answer)).flat() as string[])
      return dragItems.filter(i => !placed.has(i))
    } catch { return [...dragItems] }
  })

  function placeItem(item: string, category: string) {
    if (submitted) return
    setUnplaced(u => u.filter(i => i !== item))
    const newBuckets = { ...buckets, [category]: [...(buckets[category] || []), item] }
    setBuckets(newBuckets)
    onChange(JSON.stringify(newBuckets))
  }

  function returnItem(item: string, category: string) {
    if (submitted) return
    const newBuckets = { ...buckets, [category]: buckets[category].filter(i => i !== item) }
    setBuckets(newBuckets)
    setUnplaced(u => [...u, item])
    onChange(JSON.stringify(newBuckets))
  }

  return (
    <div className="mt-3">
      {/* Unplaced items */}
      <div className="flex flex-wrap gap-2 mb-4 p-3 bg-white rounded-xl border-2 border-dashed border-gray-200 min-h-[60px]">
        {unplaced.length === 0 && <span className="text-xs text-gray-400 m-auto">All items placed!</span>}
        {unplaced.map((item, i) => (
          <span key={i} className="text-3xl cursor-pointer hover:scale-110 transition-transform select-none" title="Click a category to place">{item}</span>
        ))}
      </div>
      {/* Category buckets */}
      <div className="grid grid-cols-2 gap-3">
        {categories.map((cat) => (
          <div key={cat.label} className="bg-white rounded-xl border-2 border-dashed border-indigo-200 p-3">
            <div className="text-sm font-bold text-gray-700 mb-2 flex items-center gap-1">
              <span>{cat.emoji}</span> {cat.label}
            </div>
            <div className="flex flex-wrap gap-1 min-h-[40px]">
              {(buckets[cat.label] || []).map((item, i) => (
                <button key={i} onClick={() => returnItem(item, cat.label)}
                  className="text-2xl hover:scale-110 transition-transform" title="Click to remove">
                  {item}
                </button>
              ))}
            </div>
            {unplaced.length > 0 && !submitted && (
              <div className="flex flex-wrap gap-1 mt-2 pt-2 border-t border-dashed">
                {unplaced.map((item, i) => (
                  <button key={i} onClick={() => placeItem(item, cat.label)}
                    className="text-xl bg-gray-50 px-2 py-1 rounded-lg hover:bg-indigo-50 border border-gray-200 transition-colors">
                    +{item}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Sequence Order Component ──
function SequenceQuestion({ options, answer, onChange, submitted }: {
  options: string[]
  answer: string
  onChange: (a: string) => void
  submitted: boolean
}) {
  const [order, setOrder] = useState<string[]>(() => {
    try { return JSON.parse(answer) } catch { return [...options].sort(() => Math.random() - 0.5) }
  })

  function moveItem(from: number, to: number) {
    if (submitted) return
    const newOrder = [...order]
    const [item] = newOrder.splice(from, 1)
    newOrder.splice(to, 0, item)
    setOrder(newOrder)
    onChange(JSON.stringify(newOrder))
  }

  return (
    <div className="mt-3 space-y-2">
      <p className="text-xs text-gray-500">Use ↑↓ buttons to put items in correct order</p>
      {order.map((item, i) => (
        <div key={item} className="flex items-center gap-3 bg-white rounded-xl border-2 border-gray-200 px-4 py-3">
          <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center justify-center">{i + 1}</span>
          <span className="text-2xl flex-1">{item}</span>
          <div className="flex gap-1">
            <button onClick={() => i > 0 && moveItem(i, i - 1)}
              disabled={i === 0 || submitted}
              className="p-1 rounded-lg hover:bg-gray-100 disabled:opacity-30 text-gray-500">↑</button>
            <button onClick={() => i < order.length - 1 && moveItem(i, i + 1)}
              disabled={i === order.length - 1 || submitted}
              className="p-1 rounded-lg hover:bg-gray-100 disabled:opacity-30 text-gray-500">↓</button>
          </div>
        </div>
      ))}
    </div>
  )
}
