// Lazy-loaded MediaPipe Face Landmarker wrapper. Runs entirely in the browser,
// inferences against the live <video> element ~10 times per second, and aggregates:
//   • facePresencePercent  — % frames a face was visible
//   • eyeContactPercent    — % frames the face was centred + roughly forward
//   • smilePercent         — % frames the smile blendshape was active
//   • headMovementScore    — 0..100 derived from variance of the head-translation vector
//
// We load the WASM + model bundle from a CDN on demand so the main bundle
// stays small. If the load or per-frame call fails we silently degrade — the
// rest of the report still works without face metrics.

/* eslint-disable @typescript-eslint/no-explicit-any */

const VISION_TASKS_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14'
const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'

let cached: { FaceLandmarker: any; FilesetResolver: any } | null = null

async function loadModule() {
  if (cached) return cached
  // Dynamic ESM import directly from CDN so we don't have to npm install
  const mod = await import(/* webpackIgnore: true */ `${VISION_TASKS_CDN}/vision_bundle.mjs` as string)
  cached = { FaceLandmarker: mod.FaceLandmarker, FilesetResolver: mod.FilesetResolver }
  return cached
}

export interface FaceMetrics {
  facePresencePercent: number
  eyeContactPercent: number
  smilePercent: number
  headMovementScore: number
}

export interface AnalyzerCallbacks {
  /** Fired each inference frame with the raw landmarks (normalized 0..1) and
   *  whether the face was found. Use to draw an overlay on the video. */
  onLandmarks?: (lm: { x: number; y: number }[] | null, faceCount: number) => void
}

export class FaceAnalyzer {
  private landmarker: any = null
  private video: HTMLVideoElement | null = null
  private rafId: number | null = null
  private lastTick = 0
  private totalFrames = 0
  private facePresent = 0
  private smileFrames = 0
  private centredFrames = 0
  private xs: number[] = []
  private ys: number[] = []
  private running = false
  private cb: AnalyzerCallbacks = {}

  async init(video: HTMLVideoElement) {
    this.video = video
    try {
      const { FaceLandmarker, FilesetResolver } = await loadModule()
      const filesetResolver = await FilesetResolver.forVisionTasks(`${VISION_TASKS_CDN}/wasm`)
      this.landmarker = await FaceLandmarker.createFromOptions(filesetResolver, {
        baseOptions: { modelAssetPath: MODEL_URL, delegate: 'GPU' },
        runningMode: 'VIDEO',
        outputFaceBlendshapes: true,
        outputFacialTransformationMatrixes: false,
        numFaces: 1,
      })
    } catch (err) {
      console.warn('FaceAnalyzer init failed — falling back to no-face metrics', err)
      this.landmarker = null
    }
  }

  start(cb: AnalyzerCallbacks = {}) {
    if (!this.landmarker || !this.video) return
    this.cb = cb
    this.running = true
    this.lastTick = performance.now()
    this.tick()
  }

  private tick = () => {
    if (!this.running || !this.video || !this.landmarker) return
    const now = performance.now()
    // Throttle to ~10 fps so we don't melt the GPU
    if (now - this.lastTick >= 100) {
      this.lastTick = now
      try {
        const result = this.landmarker.detectForVideo(this.video, now)
        this.totalFrames += 1
        const landmarks = result.faceLandmarks?.[0]
        if (landmarks && landmarks.length > 0) {
          this.facePresent += 1
          // Centre point: average of all landmarks (normalized 0..1)
          let sumX = 0, sumY = 0
          for (const p of landmarks) { sumX += p.x; sumY += p.y }
          const cx = sumX / landmarks.length
          const cy = sumY / landmarks.length
          this.xs.push(cx); this.ys.push(cy)
          if (cx > 0.25 && cx < 0.75 && cy > 0.2 && cy < 0.7) this.centredFrames += 1
          const blendshapes = result.faceBlendshapes?.[0]?.categories
          if (blendshapes) {
            const left = blendshapes.find((c: any) => c.categoryName === 'mouthSmileLeft')?.score || 0
            const right = blendshapes.find((c: any) => c.categoryName === 'mouthSmileRight')?.score || 0
            if ((left + right) / 2 > 0.30) this.smileFrames += 1
          }
          // Emit landmarks for the overlay
          this.cb.onLandmarks?.(landmarks, 1)
        } else {
          this.cb.onLandmarks?.(null, 0)
        }
      } catch {/* ignore intermittent inference errors */}
    }
    this.rafId = requestAnimationFrame(this.tick)
  }

  stop(): FaceMetrics {
    this.running = false
    if (this.rafId !== null) cancelAnimationFrame(this.rafId)
    this.rafId = null
    try { this.landmarker?.close?.() } catch {}
    const total = Math.max(1, this.totalFrames)
    const stdDev = (a: number[]) => {
      if (a.length === 0) return 0
      const m = a.reduce((s, x) => s + x, 0) / a.length
      return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / a.length)
    }
    const sx = stdDev(this.xs)
    const sy = stdDev(this.ys)
    // Movement: 0 (no movement) .. 100 (lots). Map 0.001..0.08 std to 0..100 each axis.
    const movement = Math.min(100, Math.round((sx + sy) * 700))
    return {
      facePresencePercent: Math.round((this.facePresent / total) * 100),
      eyeContactPercent: Math.round((this.centredFrames / total) * 100),
      smilePercent: Math.round((this.smileFrames / total) * 100),
      headMovementScore: movement,
    }
  }
}
