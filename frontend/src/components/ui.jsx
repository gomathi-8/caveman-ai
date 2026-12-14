import { animate, AnimatePresence, motion, useMotionValue, useSpring } from 'framer-motion'
import { AlertTriangle, Check, Copy, Download, Loader2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

export function Button({ children, icon: Icon, variant = 'primary', loading, className = '', ...props }) {
  const x = useSpring(useMotionValue(0), { stiffness: 260, damping: 18 })
  const y = useSpring(useMotionValue(0), { stiffness: 260, damping: 18 })
  const magnet = (e) => {
    if (variant !== 'primary' || props.disabled) return
    const r = e.currentTarget.getBoundingClientRect()
    x.set((e.clientX - r.left - r.width / 2) * 0.12)
    y.set((e.clientY - r.top - r.height / 2) * 0.22)
  }
  return (
    <motion.button type="button" style={{ x, y }} whileTap={{ scale: 0.95 }} onPointerMove={magnet}
      onPointerLeave={() => { x.set(0); y.set(0) }}
      className={`btn btn-${variant} ${className}`} {...props} disabled={props.disabled || loading}>
      {loading ? <Loader2 size={16} className="animate-spin" /> : Icon && <Icon size={16} className="btn-icon" />}
      {children}
    </motion.button>
  )
}

export function PageTitle({ icon: Icon, title, children }) {
  return (
    <header className="mb-7 flex items-start gap-4">
      <motion.span initial={{ rotate: -45, scale: 0 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 14 }}
        className="grid place-items-center size-12 shrink-0 bg-violet/20 text-cyan [clip-path:polygon(25%_0,100%_0,100%_75%,75%_100%,0_100%,0_25%)]">
        <Icon size={22} />
      </motion.span>
      <div>
        <h1 className="text-3xl font-bold">{title}</h1>
        <p className="text-muted mt-1 max-w-[68ch] text-sm">{children}</p>
      </div>
    </header>
  )
}

export const Card = ({ title, action, children, className = '' }) => (
  <section className={`panel p-5 min-w-0 ${className}`}>
    {(title || action) && (
      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 className="font-semibold text-lg">{title}</h2>
        {action}
      </div>
    )}
    {children}
  </section>
)

export function CountUp({ value, decimals = 0, prefix = '', suffix = '' }) {
  const ref = useRef(null)
  const previous = useRef(0)
  const format = (v) => prefix + v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix
  useEffect(() => {
    const controls = animate(previous.current, value, { duration: 0.9, ease: 'easeOut', onUpdate: (v) => { if (ref.current) ref.current.textContent = format(v) } })
    previous.current = value
    return () => controls.stop()
  }, [value])
  return <span ref={ref}>{format(value)}</span>
}

export const Stat = ({ icon: Icon, label, tone = 'text-ink', ...count }) => (
  <motion.div whileHover={{ y: -4 }} className="panel p-4">
    <div className="flex items-center gap-2 text-muted text-sm"><Icon size={15} />{label}</div>
    <div className={`mt-2 font-display text-2xl font-bold tabular-nums ${tone}`}><CountUp {...count} /></div>
  </motion.div>
)

export function Segmented({ options, value, onChange, name }) {
  return (
    <div role="radiogroup" aria-label={name} className="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-black/30 border border-line">
      {options.map((o) => (
        <button key={o} type="button" role="radio" aria-checked={value === o} onClick={() => onChange(o)}
          className={`relative px-3 py-1.5 text-sm rounded-lg capitalize cursor-pointer ${value === o ? 'text-white' : 'text-muted hover:text-ink'}`}>
          {value === o && <motion.span layoutId={`seg-${name}`} className="absolute inset-0 rounded-lg bg-violet" transition={{ type: 'spring', stiffness: 420, damping: 32 }} />}
          <span className="relative">{o}</span>
        </button>
      ))}
    </div>
  )
}

export const Select = ({ label, value, onChange, options }) => (
  <label className="text-sm text-muted flex items-center gap-2">
    {label}
    <select className="field !w-auto !py-1.5" value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  </label>
)

export const ErrorNote = ({ message }) => (
  <AnimatePresence>
    {message && (
      <motion.p role="alert" initial={{ opacity: 0, x: 0 }} animate={{ opacity: 1, x: [0, -8, 8, -4, 0] }} exit={{ opacity: 0 }}
        className="mt-3 flex gap-2 items-start text-sm text-pink bg-pink/10 border border-pink/40 rounded-lg p-3">
        <AlertTriangle size={16} className="mt-0.5 shrink-0" />{message}
      </motion.p>
    )}
  </AnimatePresence>
)

export function Processing({ label }) {
  return (
    <div role="status" className="py-4">
      <div className="flex items-end justify-center gap-1.5 h-12">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <motion.span key={i} className="w-2 rounded-sm bg-gradient-to-t from-violet to-cyan"
            animate={{ height: [10, 44, 10] }} transition={{ repeat: Infinity, duration: 0.9, delay: i * 0.09 }} />
        ))}
      </div>
      <p className="text-center text-muted text-sm mt-3">{label}</p>
    </div>
  )
}

export const Empty = ({ icon: Icon, children }) => (
  <div className="grid place-items-center text-center gap-3 py-12 text-muted text-sm">
    <motion.span animate={{ y: [0, -7, 0] }} transition={{ repeat: Infinity, duration: 3 }}><Icon size={34} className="text-violet" /></motion.span>
    <p className="max-w-[46ch]">{children}</p>
  </div>
)

export function CopyButton({ text }) {
  const [state, setState] = useState('Copy')
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setState('Copied') } catch { setState('Copy blocked') }
    setTimeout(() => setState('Copy'), 1600)
  }
  return <Button variant="ghost" icon={state === 'Copied' ? Check : Copy} onClick={copy}>{state}</Button>
}

export function download(name, content) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }))
  Object.assign(document.createElement('a'), { href: url, download: name }).click()
  URL.revokeObjectURL(url)
}

export const DownloadButton = ({ name, content, label = 'Download' }) => (
  <Button variant="ghost" icon={Download} onClick={() => download(name, content)}>{label}</Button>
)
