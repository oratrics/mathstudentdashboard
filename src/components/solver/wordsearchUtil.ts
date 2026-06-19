// Deterministic wordsearch grid generation.
// Same inputs (words, gridSize, seed) always produce the same grid.

export interface Placement {
  word: string
  start: [number, number]   // [row, col]
  end: [number, number]
  dir: [number, number]     // [dr, dc]
}

export interface WordsearchGrid {
  size: number
  cells: string[][]
  placements: Placement[]
  unplaced: string[]
}

// Mulberry32 seeded PRNG — small, fast, deterministic
function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6D2B79F5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hashString(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h = (h ^ s.charCodeAt(i)) * 16777619
    h = h >>> 0
  }
  return h
}

const DIRS: [number, number][] = [
  [0, 1],   // right
  [1, 0],   // down
  [1, 1],   // diagonal down-right
  [-1, 1],  // diagonal up-right
]

const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

export function generateGrid(words: string[], size: number, seedStr: string): WordsearchGrid {
  const clean = words
    .map(w => w.toUpperCase().replace(/[^A-Z]/g, ''))
    .filter(w => w.length > 0 && w.length <= size)

  const rand = rng(hashString(seedStr + size + clean.join(',')))
  const cells: string[][] = Array.from({ length: size }, () => Array(size).fill(''))
  const placements: Placement[] = []
  const unplaced: string[] = []

  for (const word of clean) {
    let placed = false
    const positions: { r: number; c: number; dir: [number, number] }[] = []
    // Build all valid positions for this word
    for (const dir of DIRS) {
      const [dr, dc] = dir
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          const er = r + dr * (word.length - 1)
          const ec = c + dc * (word.length - 1)
          if (er < 0 || er >= size || ec < 0 || ec >= size) continue
          let ok = true
          for (let i = 0; i < word.length; i++) {
            const rr = r + dr * i
            const cc = c + dc * i
            const ch = cells[rr][cc]
            if (ch && ch !== word[i]) { ok = false; break }
          }
          if (ok) positions.push({ r, c, dir })
        }
      }
    }
    if (positions.length === 0) { unplaced.push(word); continue }
    // Pick a position pseudo-randomly
    const pick = positions[Math.floor(rand() * positions.length)]
    const [dr, dc] = pick.dir
    for (let i = 0; i < word.length; i++) {
      const rr = pick.r + dr * i
      const cc = pick.c + dc * i
      cells[rr][cc] = word[i]
    }
    placements.push({
      word,
      start: [pick.r, pick.c],
      end: [pick.r + dr * (word.length - 1), pick.c + dc * (word.length - 1)],
      dir: pick.dir,
    })
    placed = true
    void placed
  }

  // Fill empties with random letters
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!cells[r][c]) cells[r][c] = ALPHA[Math.floor(rand() * 26)]
    }
  }

  return { size, cells, placements, unplaced }
}

// Returns true if the line from start→end matches the placement of `word`.
export function isStraightLine(start: [number, number], end: [number, number]): { dr: number; dc: number; length: number } | null {
  const dr = end[0] - start[0]
  const dc = end[1] - start[1]
  if (dr === 0 && dc === 0) return null
  const len = Math.max(Math.abs(dr), Math.abs(dc))
  // Must be horizontal, vertical, or diagonal at 45°
  if (dr !== 0 && Math.abs(dr) !== len) return null
  if (dc !== 0 && Math.abs(dc) !== len) return null
  return { dr: Math.sign(dr), dc: Math.sign(dc), length: len + 1 }
}

// Read the letters along start→end and return the word formed.
export function readPath(cells: string[][], start: [number, number], end: [number, number]): string | null {
  const line = isStraightLine(start, end)
  if (!line) return null
  let s = ''
  for (let i = 0; i < line.length; i++) {
    const r = start[0] + line.dr * i
    const c = start[1] + line.dc * i
    if (r < 0 || r >= cells.length || c < 0 || c >= cells.length) return null
    s += cells[r][c]
  }
  return s
}
