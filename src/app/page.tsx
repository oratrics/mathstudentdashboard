import Link from 'next/link'
import { Mic, Users, BarChart3, Zap, CheckCircle, ArrowRight, Brain, Layers, Send, ClipboardCheck } from 'lucide-react'

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-gray-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl gradient-primary flex items-center justify-center">
              <Mic className="w-5 h-5 text-white" />
            </div>
            <div className="leading-tight">
              <div className="text-xl font-extrabold text-gray-900">Oratrics</div>
              <div className="text-[10px] text-indigo-600 font-bold tracking-widest uppercase">Work Sheet</div>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-600">
            <a href="#features" className="hover:text-indigo-600 transition-colors">Features</a>
            <a href="#workflow" className="hover:text-indigo-600 transition-colors">Workflow</a>
            <a href="#grades" className="hover:text-indigo-600 transition-colors">Grades</a>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm font-semibold text-indigo-600 hover:text-indigo-700 transition-colors">
              Sign In
            </Link>
            <Link href="/login" className="btn-primary text-sm px-5 py-2.5">
              Get Started →
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden pt-20 pb-24 px-6">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 right-0 w-[600px] h-[600px] rounded-full bg-indigo-50 -translate-y-1/2 translate-x-1/3 opacity-70" />
          <div className="absolute bottom-0 left-0 w-[400px] h-[400px] rounded-full bg-purple-50 translate-y-1/2 -translate-x-1/3 opacity-60" />
        </div>
        <div className="relative max-w-7xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-indigo-50 text-indigo-700 text-sm font-semibold px-4 py-2 rounded-full mb-6">
            <Zap className="w-4 h-4" />
            Oratrics — Where East Meets West for Personality Excellence
          </div>
          <h1 className="text-5xl md:text-6xl font-extrabold text-gray-900 leading-tight mb-6 max-w-4xl mx-auto">
            Build Worksheets That
            <span className="text-transparent bg-clip-text gradient-primary"> Spark Brilliance</span>
          </h1>
          <p className="text-xl text-gray-500 max-w-2xl mx-auto mb-10">
            Creators build worksheets. Teachers review & publish. Students learn — all through one elegant Oratrics workflow.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
            <Link href="/login" className="btn-primary text-base px-8 py-3.5 flex items-center justify-center gap-2">
              Sign In <ArrowRight className="w-4 h-4" />
            </Link>
            <a href="#workflow" className="text-base font-semibold text-gray-700 border-2 border-gray-200 rounded-xl px-8 py-3.5 hover:border-indigo-300 transition-colors">
              See the Workflow
            </a>
          </div>

          <div className="flex flex-wrap justify-center gap-10 text-center">
            {[
              { label: 'Creators Empowered', value: '∞', icon: '✨' },
              { label: 'Teacher Reviewed', value: '100%', icon: '🛡️' },
              { label: 'Auto-Graded', value: 'Instant', icon: '⚡' },
              { label: 'Share Anywhere', value: '1-Click', icon: '🔗' },
            ].map((stat) => (
              <div key={stat.label}>
                <div className="text-3xl mb-1">{stat.icon}</div>
                <div className="text-2xl font-extrabold text-gray-900">{stat.value}</div>
                <div className="text-sm text-gray-500">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Workflow */}
      <section id="workflow" className="py-20 px-6 bg-gray-50">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">A 3-Step Quality Workflow</h2>
            <p className="text-gray-500 text-lg">Every worksheet is reviewed before students see it</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                step: '01',
                role: 'Creator',
                title: 'Build the Worksheet',
                desc: 'Upload PDFs/images or use the visual builder. Add interactive inputs, MCQs, match pairs, drag-sort, equations & more. Submit for review.',
                icon: '✏️',
                color: 'from-indigo-500 to-blue-500',
              },
              {
                step: '02',
                role: 'Teacher',
                title: 'Review & Publish',
                desc: 'Verify questions and answers, add review notes, then publish with one click. The share link becomes live for all teachers.',
                icon: '🛡️',
                color: 'from-amber-500 to-orange-500',
              },
              {
                step: '03',
                role: 'Student',
                title: 'Solve & Get Graded',
                desc: 'Open the public link — no signup. Enter name and email. Solve, submit, get an auto-graded report card with a Math Star celebration.',
                icon: '🎯',
                color: 'from-green-500 to-emerald-500',
              },
            ].map((s) => (
              <div key={s.step} className="card p-7">
                <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${s.color} flex items-center justify-center text-2xl mb-4`}>
                  {s.icon}
                </div>
                <div className="text-xs font-bold text-indigo-600 mb-1">STEP {s.step} — {s.role.toUpperCase()}</div>
                <h3 className="font-bold text-gray-900 mb-3 text-lg">{s.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">Everything You Need</h2>
            <p className="text-gray-500 text-lg max-w-xl mx-auto">A complete toolkit for the Oratrics worksheet workflow</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: <Layers className="w-6 h-6 text-indigo-600" />,
                bg: 'bg-indigo-50',
                title: 'PDF / Image Upload',
                desc: 'Upload any existing worksheet PDF or image. Drop interactive input boxes right on top.',
              },
              {
                icon: <Brain className="w-6 h-6 text-purple-600" />,
                bg: 'bg-purple-50',
                title: 'AI Question Generator',
                desc: 'Pick a topic & difficulty. Auto-generated visual questions appear in seconds.',
              },
              {
                icon: <Send className="w-6 h-6 text-amber-600" />,
                bg: 'bg-amber-50',
                title: 'Submit for Review',
                desc: 'Creators send work to teachers. Teachers verify everything before publishing.',
              },
              {
                icon: <ClipboardCheck className="w-6 h-6 text-green-600" />,
                bg: 'bg-green-50',
                title: 'One-Click Publish',
                desc: 'One teacher reviews and publishes. All teachers instantly see the share link.',
              },
              {
                icon: <CheckCircle className="w-6 h-6 text-blue-600" />,
                bg: 'bg-blue-50',
                title: 'Auto-Grading Engine',
                desc: 'MCQ, fill-blanks, match-pairs, sequences, true/false — all graded instantly.',
              },
              {
                icon: <BarChart3 className="w-6 h-6 text-orange-500" />,
                bg: 'bg-orange-50',
                title: 'Submission Tracking',
                desc: 'Every student submission with name & email shows up in the teacher dashboard.',
              },
            ].map((f) => (
              <div key={f.title} className="card p-6 hover:shadow-md transition-shadow">
                <div className={`w-12 h-12 ${f.bg} rounded-xl flex items-center justify-center mb-4`}>
                  {f.icon}
                </div>
                <h3 className="font-bold text-gray-900 mb-2">{f.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Grades */}
      <section id="grades" className="py-20 px-6 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">Pre-School to Grade 12</h2>
            <p className="text-gray-500 text-lg">Age-appropriate content for every level</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Pre-School', emoji: '🐣', topics: 'Tracing, Shapes, Colors', color: 'from-pink-50 to-rose-50 border-pink-200' },
              { label: 'KG – Grade 2', emoji: '🌱', topics: 'Counting, Addition, Patterns', color: 'from-green-50 to-emerald-50 border-green-200' },
              { label: 'Grade 3–5', emoji: '🔢', topics: 'Fractions, Decimals, Geometry', color: 'from-blue-50 to-cyan-50 border-blue-200' },
              { label: 'Grade 6–8', emoji: '📐', topics: 'Algebra, Ratio, Statistics', color: 'from-indigo-50 to-violet-50 border-indigo-200' },
              { label: 'Grade 9–10', emoji: '📊', topics: 'Quadratics, Trigonometry', color: 'from-purple-50 to-fuchsia-50 border-purple-200' },
              { label: 'Grade 11–12', emoji: '∫', topics: 'Calculus, Matrices, Vectors', color: 'from-orange-50 to-amber-50 border-orange-200' },
              { label: 'Olympiad', emoji: '🏆', topics: 'Competition Math, Puzzles', color: 'from-yellow-50 to-lime-50 border-yellow-200' },
              { label: 'Personality', emoji: '🎤', topics: 'Speaking, Soft Skills', color: 'from-red-50 to-orange-50 border-red-200' },
            ].map((g) => (
              <div key={g.label} className={`bg-gradient-to-br ${g.color} border rounded-2xl p-5 hover:shadow-md transition-shadow`}>
                <div className="text-3xl mb-2">{g.emoji}</div>
                <div className="font-bold text-gray-900 text-sm mb-1">{g.label}</div>
                <div className="text-xs text-gray-500">{g.topics}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-6">
        <div className="max-w-4xl mx-auto gradient-primary rounded-3xl p-12 text-center text-white">
          <h2 className="text-3xl md:text-4xl font-extrabold mb-4">Ready to Transform Learning?</h2>
          <p className="text-indigo-100 mb-8 text-lg">Sign in to your Oratrics Work Sheet account and start building.</p>
          <Link href="/login" className="bg-white text-indigo-700 font-bold px-10 py-4 rounded-xl text-base hover:bg-indigo-50 transition-colors inline-flex items-center gap-2">
            Sign In <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 py-10 px-6 text-center text-sm text-gray-400">
        <div className="flex items-center justify-center gap-2 mb-3">
          <div className="w-7 h-7 rounded-lg gradient-primary flex items-center justify-center">
            <Mic className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-gray-700">Oratrics Work Sheet</span>
        </div>
        <p className="text-xs text-gray-400 mb-1">Where East Meets West for Personality Excellence</p>
        <p>© {new Date().getFullYear()} Oratrics. All rights reserved.</p>
      </footer>
    </div>
  )
}
