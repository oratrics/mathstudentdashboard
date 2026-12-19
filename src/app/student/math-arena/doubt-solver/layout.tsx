import ArenaIntro from '@/components/math-arena/ArenaIntro'

export default function DoubtSolverLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ArenaIntro
        videoSrc="/math-arena/doubt-intro/doubt-intro.webm"
        kicker="Got a doubt?"
        title="Doubt Solver"
        tagline="Ask it. Understand it. Step by step."
      />
      {children}
    </>
  )
}
