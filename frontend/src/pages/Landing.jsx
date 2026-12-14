import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, Brain, Calculator, Cpu, Gauge, Play, RotateCcw, Scissors, ShieldCheck, Waypoints } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Background from '../components/Background'
import Logo from '../components/Logo'
import { Button } from '../components/ui'

// [text, isFiller]. Word counts below are computed from this sample.
const SAMPLE = [['Hello, I hope you are doing well.', true], ['I would like you to please', true], ['Summarize the Q3 report', false], ['basically', true],
  ['for the board,', false], ['and really just', true], ['keep every figure', false], ['and do not include names.', false], ['Thank you so much in advance!', true]]
const count = (list) => list.join(' ').split(/\s+/).length

function Demo() {
  const reduced = useReducedMotion()
  const [packed, setPacked] = useState(false)
  useEffect(() => {
    if (reduced) { setPacked(true); return }
    const t = setTimeout(() => setPacked(!packed), packed ? 4200 : 2600)
    return () => clearTimeout(t)
  }, [packed, reduced])
  const shown = SAMPLE.filter(([, filler]) => !packed || !filler)
  return (
    <div className="panel p-6 shadow-[0_30px_90px_-30px_#8b35ff88]">
      <div className="flex justify-between text-sm text-muted mb-4">
        <span>{packed ? 'Optimized prompt' : 'Original prompt'}</span>
        <span className="font-mono text-cyan tabular-nums">{count(shown.map((s) => s[0]))} words</span>
      </div>
      <motion.div layout className="flex flex-wrap gap-2 min-h-44 content-start font-mono text-sm">
        <AnimatePresence mode="popLayout">
          {shown.map(([text, filler]) => (
            <motion.span layout key={text} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.3, rotate: -6, filter: 'blur(6px)' }} transition={{ type: 'spring', stiffness: 260, damping: 24 }}
              className={`px-2.5 py-1.5 rounded-md border ${filler ? 'border-pink/50 text-pink bg-pink/10 line-through decoration-pink/60' : 'border-cyan/40 bg-cyan/10'}`}>
              {text}
            </motion.span>
          ))}
        </AnimatePresence>
      </motion.div>
      <p className="text-xs text-muted mt-3">Illustration of the idea. Run your own text in the compressor for real token counts.</p>
    </div>
  )
}

const FEATURES = [
  [Scissors, 'Smart context compressor', 'Four levels, a side-by-side view and a highlighted list of every removed word.'],
  [Calculator, 'Token and cost analyzer', 'Counts with tiktoken and estimates spend from prices you control.'],
  [Cpu, 'Hybrid compression engine', 'Rules, duplicate detection and sentence ranking, with code, links and numbers protected.'],
  [Waypoints, 'LLM proxy gateway', 'Optimizes a request, forwards it to OpenAI or Anthropic and compares both replies.'],
  [Brain, 'Context memory manager', 'Spots repeated and outdated facts and builds a context that fits your token budget.'],
  [Gauge, 'Performance benchmarking', 'Compares strategies on saving, speed, similarity and retained facts.'],
]
const STEPS = [['Paste a prompt', 'Or send it through the gateway API.'], ['Protect what matters', 'Numbers, links, code and "do not" rules are locked.'],
  ['Cut the waste', 'Filler, repeats and low-value sentences go.'], ['Check the result', 'Similarity and fact retention flag risky output.']]

export default function Landing() {
  const go = useNavigate()
  return (
    <div>
      <Background />
      <nav className="max-w-6xl mx-auto flex items-center justify-between p-5">
        <span className="flex items-center gap-2.5 font-display font-bold text-lg"><Logo />Caveman AI</span>
        <Button variant="ghost" onClick={() => go('/app')}>Open dashboard</Button>
      </nav>
      <section className="max-w-6xl mx-auto px-5 py-14 grid lg:grid-cols-[1.1fr_1fr] gap-12 items-center">
        <div>
          <h1 className="text-5xl sm:text-7xl font-bold leading-[1.02]">
            {['Think less.', 'Optimize more.'].map((line, i) => (
              <span key={line} className="block overflow-hidden pb-2">
                <motion.span className="block" initial={{ y: '110%' }} animate={{ y: 0 }} transition={{ delay: 0.15 + i * 0.16, duration: 0.7, ease: [0.2, 0.9, 0.2, 1] }}>{line}</motion.span>
              </span>
            ))}
          </h1>
          <p className="text-lilac text-lg mt-5 max-w-[52ch]">Caveman AI trims prompts and conversation history before they reach the model, then shows you what was saved and whether the meaning survived.</p>
          <div className="flex flex-wrap gap-3 mt-8">
            <Button icon={Play} onClick={() => go('/app/compressor')}>Compress a prompt</Button>
            <Button variant="ghost" icon={ArrowRight} onClick={() => go('/app')}>See the dashboard</Button>
          </div>
        </div>
        <Demo />
      </section>

      <section className="max-w-6xl mx-auto px-5 py-14">
        <h2 className="text-3xl font-bold mb-8">How it works</h2>
        <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="border-t-2 border-violet pt-4">
              <span className="font-mono text-cyan text-sm">{i + 1}</span>
              <h3 className="font-semibold text-lg mt-1">{title}</h3>
              <p className="text-muted text-sm mt-1">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="max-w-6xl mx-auto px-5 py-14">
        <h2 className="text-3xl font-bold mb-8">What you get</h2>
        <div className="grid md:grid-cols-2 gap-x-12">
          {FEATURES.map(([Icon, title, text]) => (
            <motion.div key={title} whileHover={{ x: 8 }} className="group flex gap-4 py-5 border-b border-line">
              <Icon className="text-violet shrink-0 transition-all group-hover:text-cyan group-hover:-rotate-12 group-hover:scale-125" />
              <div><h3 className="font-semibold">{title}</h3><p className="text-muted text-sm mt-1">{text}</p></div>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-5 py-14">
        <div className="panel p-8 sm:p-12 flex flex-wrap gap-8 items-center justify-between">
          <div className="max-w-[56ch]">
            <h2 className="text-3xl font-bold">Shorter is not always better</h2>
            <p className="text-muted mt-3">Every result carries a similarity score and a retention check. Built with FastAPI, React, tiktoken, SQLAlchemy and optional sentence-transformers. API keys stay on the server.</p>
          </div>
          <Button icon={ShieldCheck} onClick={() => go('/app/benchmark')}>Benchmark it</Button>
        </div>
      </section>
      <footer className="border-t border-line py-7 text-center text-sm text-muted">Caveman AI, an LLM optimization and context compression platform</footer>
    </div>
  )
}
