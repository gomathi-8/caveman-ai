// Word-level diff so users can see exactly what was removed or rewritten.
import { motion } from 'framer-motion'

export function diffWords(before, after) {
  const a = before.split(/(\s+)/).filter((t) => t.trim())
  const b = after.split(/(\s+)/).filter((t) => t.trim())
  if (a.length * b.length > 4_000_000) return null
  const norm = (w) => w.toLowerCase().replace(/[^\p{L}\p{N}]+$/u, '')
  const t = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1))
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      t[i][j] = norm(a[i]) === norm(b[j]) ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1])
  const out = []
  let i = 0, j = 0
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && norm(a[i]) === norm(b[j])) { out.push({ type: 'same', word: a[i] }); i++; j++ }
    else if (j >= b.length || (i < a.length && t[i + 1][j] >= t[i][j + 1])) { out.push({ type: 'removed', word: a[i] }); i++ }
    else { out.push({ type: 'added', word: b[j] }); j++ }
  }
  return out
}

export default function Diff({ before, after }) {
  const parts = diffWords(before, after)
  if (!parts) return <p className="text-muted text-sm">This text is too long to highlight. Compare the two boxes above.</p>
  let n = 0
  return (
    <p className="font-mono text-[13px] leading-7 whitespace-pre-wrap break-words max-h-72 overflow-auto">
      {parts.map((p, i) => {
        if (p.type === 'same') return <span key={i}>{p.word} </span>
        if (p.type === 'added') return <span key={i} className="text-cyan bg-cyan/10 rounded px-0.5">{p.word} </span>
        return (
          <motion.del key={i} initial={{ color: '#f5f5ff', backgroundColor: '#ff3cac00' }} animate={{ color: '#ff3cacb0', backgroundColor: '#ff3cac1a' }}
            transition={{ delay: Math.min(n++ * 0.035, 1.6) }} className="rounded px-0.5">{p.word} </motion.del>
        )
      })}
    </p>
  )
}
