'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'

type Phase = 'idle' | 'playing' | 'leaving' | 'done'
type Box = { top: number; left: number; width: number; height: number }

const FADE_MS = 650
const FAILSAFE_MS = 12000
const HOLD_AFTER_END_MS = 1600

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

const VEIL: React.CSSProperties = {
  backgroundColor: 'rgba(252, 252, 255, 0.62)',
  backdropFilter: 'blur(16px)',
  WebkitBackdropFilter: 'blur(16px)',
}

function canPlay() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  // Safari can't render alpha in WebM — a black box is worse than no intro.
  const ua = navigator.userAgent
  return !(/safari/i.test(ua) && !/chrome|chromium|android|edg/i.test(ua))
}

// The white content panel (sidebar excluded), clipped to what is on screen.
function measurePanel(): Box {
  const el = document.getElementById('student-content')
  const r = el?.getBoundingClientRect()
  if (!r) return { top: 0, left: 0, width: window.innerWidth, height: window.innerHeight }
  const top = Math.max(r.top, 0)
  const bottom = Math.min(r.bottom, window.innerHeight)
  return { top, left: r.left, width: r.width, height: Math.max(bottom - top, 0) }
}

interface ArenaIntroProps {
  videoSrc: string
  kicker: string
  title: string
  tagline: string
  playbackRate?: number
}

export default function ArenaIntro({ videoSrc, kicker, title, tagline, playbackRate = 1.4 }: ArenaIntroProps) {
  const [phase, setPhase] = useState<Phase>('idle')
  const [box, setBox] = useState<Box | null>(null)
  const [textOn, setTextOn] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)

  useIsoLayoutEffect(() => {
    if (canPlay()) {
      setBox(measurePanel())
      setPhase('playing')
    } else {
      setPhase('done')
    }
  }, [])

  const leave = () => setPhase((p) => (p === 'playing' ? 'leaving' : p))

  useEffect(() => {
    if (phase !== 'playing') return
    const video = videoRef.current
    if (video) video.playbackRate = playbackRate
    video?.play().catch(() => setPhase('done'))
    const failsafe = setTimeout(leave, FAILSAFE_MS)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') leave()
    }
    const onResize = () => setBox(measurePanel())
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    window.addEventListener('resize', onResize)
    return () => {
      clearTimeout(failsafe)
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onResize)
    }
  }, [phase === 'playing'])

  useEffect(() => {
    if (phase !== 'leaving') return
    const t = setTimeout(() => setPhase('done'), FADE_MS)
    return () => clearTimeout(t)
  }, [phase])

  // Server-rendered veil: hides the page behind a blur until hydration decides whether to play.
  if (phase === 'idle') {
    return <div aria-hidden className="absolute inset-0 z-[200] rounded-3xl" style={VEIL} />
  }
  if (phase === 'done' || !box) return null

  const leaving = phase === 'leaving'

  // Slow-motion reveal: each line drifts down, un-blurs and fades in, starting with the video.
  const reveal = (
    delayMs: number,
    durMs: number,
    from = 'translateY(-26px) scale(0.94)',
  ): React.CSSProperties => ({
    opacity: textOn ? 1 : 0,
    transform: textOn ? 'none' : from,
    filter: textOn ? 'blur(0)' : 'blur(12px)',
    transition: `opacity ${durMs}ms ease-out ${delayMs}ms, transform ${durMs}ms cubic-bezier(0.16,1,0.3,1) ${delayMs}ms, filter ${durMs}ms ease-out ${delayMs}ms`,
  })

  return (
    <div
      aria-hidden
      className="fixed z-[200] flex flex-col items-center justify-center overflow-hidden rounded-3xl"
      style={{
        ...box,
        ...VEIL,
        opacity: leaving ? 0 : 1,
        transition: `opacity ${FADE_MS}ms ease-in`,
        pointerEvents: leaving ? 'none' : 'auto',
      }}
    >
      <div
        className="flex flex-col items-center px-6 text-center"
        style={{
          transform: leaving ? 'scale(1.06)' : 'scale(1)',
          transition: `transform ${FADE_MS}ms ease-in`,
        }}
      >
        <p
          className="text-sm font-bold uppercase tracking-[0.5em] text-indigo-700 [text-shadow:0_0_12px_rgba(255,255,255,0.95),0_0_24px_rgba(255,255,255,0.9)] sm:text-base md:text-xl"
          style={reveal(0, 1500)}
        >
          {kicker}
        </p>
        <h2
          className={`mt-1 bg-gradient-to-r from-[#01196F] via-[#4F46E5] to-[#9333EA] bg-clip-text pb-1 font-black uppercase leading-none tracking-tight text-transparent drop-shadow-[0_4px_18px_rgba(79,70,229,0.35)] ${title.length > 8 ? 'text-5xl sm:text-6xl md:text-7xl lg:text-8xl' : 'text-6xl sm:text-7xl md:text-8xl lg:text-9xl'}`}
          style={reveal(350, 2000, 'translateY(-34px) scale(0.86)')}
        >
          {title}
        </h2>
        <div
          className="mt-3 h-1 rounded-full bg-gradient-to-r from-transparent via-amber-400 to-transparent"
          style={{
            width: textOn ? 'min(320px, 60%)' : '0px',
            opacity: textOn ? 1 : 0,
            transition: 'width 1800ms cubic-bezier(0.16,1,0.3,1) 1100ms, opacity 1200ms ease-out 1100ms',
          }}
        />
        <p
          className="mt-3 text-base font-bold text-slate-900 [text-shadow:0_0_12px_rgba(255,255,255,0.95),0_0_24px_rgba(255,255,255,0.9)] sm:text-lg md:text-2xl"
          style={reveal(1500, 1700, 'translateY(-14px)')}
        >
          {tagline}
        </p>
      </div>

      <video
        ref={videoRef}
        muted
        playsInline
        preload="auto"
        onPlaying={() => setTextOn(true)}
        onEnded={() => setTimeout(leave, HOLD_AFTER_END_MS)}
        onError={() => setPhase('done')}
        className="-mt-4 max-h-[56%] w-full max-w-[900px] select-none object-contain"
        style={{
          transform: leaving ? 'scale(1.1)' : 'scale(1)',
          transition: `transform ${FADE_MS}ms ease-in`,
        }}
        src={videoSrc}
      />

      <button
        type="button"
        onClick={leave}
        className="absolute bottom-5 right-5 rounded-full border border-slate-400/40 bg-white/40 px-4 py-1.5 text-sm font-semibold text-slate-700 backdrop-blur transition hover:bg-white/70"
      >
        Skip
      </button>
    </div>
  )
}
