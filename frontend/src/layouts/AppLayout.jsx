import { AnimatePresence, motion } from 'framer-motion'
import { Activity, Brain, Calculator, Cpu, Gauge, LayoutDashboard, Menu, Scissors, Settings, Waypoints, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useOutlet } from 'react-router-dom'
import Background from '../components/Background'
import Logo from '../components/Logo'
import { api } from '../services/api'

export const NAV = [
  ['/app', 'Dashboard', LayoutDashboard],
  ['/app/compressor', 'Context compressor', Scissors],
  ['/app/analyzer', 'Token and cost', Calculator],
  ['/app/engine', 'Compression engine', Cpu],
  ['/app/gateway', 'LLM gateway', Waypoints],
  ['/app/memory', 'Context memory', Brain],
  ['/app/benchmark', 'Benchmarking', Gauge],
  ['/app/settings', 'Settings', Settings],
]

export default function AppLayout() {
  const location = useLocation()
  const outlet = useOutlet()
  const [open, setOpen] = useState(false)
  const [online, setOnline] = useState(null)
  useEffect(() => {
    setOpen(false)
    api.health().then(() => setOnline(true)).catch(() => setOnline(false))
  }, [location.pathname])

  return (
    <div className="min-h-screen lg:flex">
      <Background intensity={0.55} />
      <div className="lg:hidden flex items-center justify-between p-4">
        <Link to="/" className="flex items-center gap-2 font-display font-bold"><Logo />Caveman AI</Link>
        <button aria-label="Toggle menu" aria-expanded={open} onClick={() => setOpen(!open)} className="p-2 cursor-pointer">{open ? <X /> : <Menu />}</button>
      </div>
      <aside className={`${open ? 'block' : 'hidden'} lg:block lg:w-60 shrink-0 lg:h-screen lg:sticky lg:top-0 border-r border-line bg-bg2/70 backdrop-blur p-4`}>
        <Link to="/" className="hidden lg:flex items-center gap-2.5 font-display font-bold text-lg mb-7 px-2"><Logo />Caveman AI</Link>
        <nav className="space-y-1">
          {NAV.map(([to, label, Icon]) => (
            <NavLink key={to} to={to} end className={({ isActive }) => `group relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm ${isActive ? 'text-white' : 'text-muted hover:text-ink hover:bg-white/5'}`}>
              {({ isActive }) => (<>
                {isActive && <motion.span layoutId="nav" className="absolute inset-0 rounded-lg bg-gradient-to-r from-violet/40 to-violet/5 border-l-2 border-cyan" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
                <Icon size={17} className="relative transition-transform group-hover:scale-125 group-hover:-rotate-12" />
                <span className="relative">{label}</span>
              </>)}
            </NavLink>
          ))}
        </nav>
        <div className="mt-6 flex items-center gap-2 px-3 text-xs text-muted">
          <Activity size={14} className={online ? 'text-cyan' : 'text-pink'} />
          {online === null ? 'Checking backend' : online ? 'Backend connected' : 'Backend offline'}
        </div>
      </aside>
      <main className="flex-1 min-w-0 p-4 sm:p-8 max-w-[1280px] mx-auto">
        <AnimatePresence mode="wait">
          <motion.div key={location.pathname} initial={{ opacity: 0, clipPath: 'inset(0 0 12% 0)' }} animate={{ opacity: 1, clipPath: 'inset(-5% -5% -5% -5%)' }}
            exit={{ opacity: 0 }} transition={{ duration: 0.22 }}>
            {outlet}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  )
}
