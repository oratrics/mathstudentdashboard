import ArenaIntro from '@/components/math-arena/ArenaIntro'

export default function DuelLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ArenaIntro
        videoSrc="/math-arena/duel-intro/duel-intro.webm"
        kicker="Welcome to"
        title="AI Duel"
        tagline="Answer faster. Think sharper. Beat the AI."
      />
      {children}
    </>
  )
}
