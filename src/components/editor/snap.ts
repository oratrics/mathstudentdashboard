// Snap-to-align helpers — used by EditorField during drag and resize so the
// canvas behaves like Figma / Canva / Powerpoint: edges, centres and page
// midlines attract the dragged element.

export interface Rect { x: number; y: number; w: number; h: number }
export const SNAP_THRESHOLD = 1.0   // percent — within this distance we snap
export const PAGE_EDGES_X = [0, 50, 100]
export const PAGE_EDGES_Y = [0, 50, 100]

export function buildXCandidates(others: Rect[]): number[] {
  const out = [...PAGE_EDGES_X]
  for (const f of others) {
    out.push(f.x, f.x + f.w / 2, f.x + f.w)
  }
  return out
}

export function buildYCandidates(others: Rect[]): number[] {
  const out = [...PAGE_EDGES_Y]
  for (const f of others) {
    out.push(f.y, f.y + f.h / 2, f.y + f.h)
  }
  return out
}

interface SnapMatch { value: number; dist: number; targetValue: number }

function nearest(value: number, candidates: number[], threshold = SNAP_THRESHOLD): SnapMatch | null {
  let best: SnapMatch | null = null
  for (const c of candidates) {
    const d = Math.abs(value - c)
    if (d <= threshold && (best === null || d < best.dist)) {
      best = { value, dist: d, targetValue: c }
    }
  }
  return best
}

export interface SnapResult {
  x: number
  y: number
  guidesX: number[]   // vertical lines at these % values
  guidesY: number[]   // horizontal lines at these % values
}

// Snap a proposed (x, y) for an element of size (w, h) against other rects.
export function snapMove(
  x: number, y: number, w: number, h: number, others: Rect[],
): SnapResult {
  const xc = buildXCandidates(others)
  const yc = buildYCandidates(others)

  // For X axis: try snapping left edge, center, right edge — pick the closest.
  const candidatesX: { offset: number; snap: SnapMatch | null }[] = [
    { offset: 0,     snap: nearest(x, xc) },
    { offset: w / 2, snap: nearest(x + w / 2, xc) },
    { offset: w,     snap: nearest(x + w, xc) },
  ]
  const bestX = candidatesX
    .filter(c => c.snap !== null)
    .sort((a, b) => a.snap!.dist - b.snap!.dist)[0]

  let newX = x
  const guidesX: number[] = []
  if (bestX) {
    newX = bestX.snap!.targetValue - bestX.offset
    guidesX.push(bestX.snap!.targetValue)
  }

  // Y axis
  const candidatesY: { offset: number; snap: SnapMatch | null }[] = [
    { offset: 0,     snap: nearest(y, yc) },
    { offset: h / 2, snap: nearest(y + h / 2, yc) },
    { offset: h,     snap: nearest(y + h, yc) },
  ]
  const bestY = candidatesY
    .filter(c => c.snap !== null)
    .sort((a, b) => a.snap!.dist - b.snap!.dist)[0]

  let newY = y
  const guidesY: number[] = []
  if (bestY) {
    newY = bestY.snap!.targetValue - bestY.offset
    guidesY.push(bestY.snap!.targetValue)
  }

  return { x: newX, y: newY, guidesX, guidesY }
}

// Snap a resize. Which edges moved depends on the handle being dragged.
export function snapResize(
  rect: Rect, others: Rect[],
  movingEdges: { left?: boolean; right?: boolean; top?: boolean; bottom?: boolean },
): { rect: Rect; guidesX: number[]; guidesY: number[] } {
  const xc = buildXCandidates(others)
  const yc = buildYCandidates(others)
  const guidesX: number[] = []
  const guidesY: number[] = []
  const r = { ...rect }

  if (movingEdges.left) {
    const snap = nearest(r.x, xc)
    if (snap) {
      const right = r.x + r.w
      r.x = snap.targetValue
      r.w = right - r.x
      guidesX.push(snap.targetValue)
    }
  }
  if (movingEdges.right) {
    const snap = nearest(r.x + r.w, xc)
    if (snap) {
      r.w = snap.targetValue - r.x
      guidesX.push(snap.targetValue)
    }
  }
  if (movingEdges.top) {
    const snap = nearest(r.y, yc)
    if (snap) {
      const bottom = r.y + r.h
      r.y = snap.targetValue
      r.h = bottom - r.y
      guidesY.push(snap.targetValue)
    }
  }
  if (movingEdges.bottom) {
    const snap = nearest(r.y + r.h, yc)
    if (snap) {
      r.h = snap.targetValue - r.y
      guidesY.push(snap.targetValue)
    }
  }

  return { rect: r, guidesX, guidesY }
}
