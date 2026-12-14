// Token field: words drift toward a "press" line; filler words burn away there, the rest get through.
import { useEffect, useRef } from 'react'

const KEEP = ['deadline', '$4,500', 'must', 'API', 'recursion', 'not', '2027', 'schema', 'latency', 'user', 'context']
const DROP = ['basically', 'please', 'really', 'um', 'kindly', 'very', 'just', 'actually', 'in order to', 'thanks so much']

export default function Background({ intensity = 1 }) {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext?.('2d')
    if (!ctx) return
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    let w, h, frame, chips = [], sparks = []
    const mouse = { x: -999, y: -999 }

    const spawn = (anywhere) => {
      const keep = Math.random() < 0.45
      const list = keep ? KEEP : DROP
      return {
        text: list[(Math.random() * list.length) | 0], keep,
        x: anywhere ? Math.random() * w : -120, y: Math.random() * h,
        v: 0.25 + Math.random() * 0.55, phase: Math.random() * 6.3, a: 1,
      }
    }
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = window.innerWidth; h = window.innerHeight
      canvas.width = w * dpr; canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      chips = Array.from({ length: Math.round(Math.min(46, w / 30)) }, () => spawn(true))
    }
    const draw = (t) => {
      ctx.clearRect(0, 0, w, h)
      const press = w * 0.66
      const beam = ctx.createLinearGradient(0, 0, 0, h)
      beam.addColorStop(0, 'transparent'); beam.addColorStop(0.5, `rgba(139,53,255,${0.45 * intensity})`); beam.addColorStop(1, 'transparent')
      ctx.fillStyle = beam
      ctx.fillRect(press, 0, 1.5, h)
      ctx.font = '12px "JetBrains Mono Variable", monospace'
      ctx.textBaseline = 'middle'
      chips.forEach((c, i) => {
        c.x += c.v
        const dy = Math.sin(t / 1400 + c.phase) * 8
        const dist = Math.hypot(c.x - mouse.x, c.y - mouse.y)
        if (dist < 110 && dist > 1) c.y += ((c.y - mouse.y) / dist) * 1.6
        if (!c.keep && c.x > press) {
          if (c.a === 1) for (let k = 0; k < 7; k++) sparks.push({ x: press, y: c.y + dy, vx: Math.random() * 2 - 0.6, vy: Math.random() * 2 - 1, life: 1 })
          c.a -= 0.06
        }
        if (c.a <= 0 || c.x > w + 20) { chips[i] = spawn(false); return }
        const passed = c.keep && c.x > press
        const color = passed ? '0,217,255' : c.keep ? '201,194,227' : '255,60,172'
        const reading = c.x < w * 0.5 ? 0.5 : 1 // keep the text side calm
        const alpha = c.a * intensity * reading * (passed ? 0.55 : 0.28)
        const width = ctx.measureText(c.text).width + 16
        ctx.strokeStyle = `rgba(${color},${alpha * 0.8})`
        ctx.beginPath(); ctx.roundRect(c.x, c.y + dy - 11, width, 22, 6); ctx.stroke()
        ctx.fillStyle = `rgba(${color},${alpha + 0.08})`
        ctx.fillText(c.text, c.x + 8, c.y + dy + 1)
      })
      sparks = sparks.filter((s) => s.life > 0)
      sparks.forEach((s) => {
        s.x += s.vx; s.y += s.vy; s.life -= 0.025
        ctx.fillStyle = `rgba(255,60,172,${s.life * intensity})`
        ctx.fillRect(s.x, s.y, 2, 2)
      })
      if (!still) frame = requestAnimationFrame(draw)
    }
    const move = (e) => { mouse.x = e.clientX; mouse.y = e.clientY }
    const onResize = () => { resize(); if (still) draw(0) }
    resize()
    frame = requestAnimationFrame(draw)
    window.addEventListener('resize', onResize)
    window.addEventListener('pointermove', move)
    return () => { cancelAnimationFrame(frame); window.removeEventListener('resize', onResize); window.removeEventListener('pointermove', move) }
  }, [intensity])

  return (
    <div aria-hidden className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
      <div className="aurora bg-violet w-[46vw] h-[46vw] -top-[18vw] -left-[10vw]" />
      <div className="aurora bg-cyan w-[30vw] h-[30vw] top-[45vh] left-[62vw]" style={{ animationDelay: '-8s', opacity: 0.13 }} />
      <div className="aurora bg-pink w-[28vw] h-[28vw] top-[70vh] left-[8vw]" style={{ animationDelay: '-15s', opacity: 0.11 }} />
      <canvas ref={ref} className="absolute inset-0 w-full h-full" />
    </div>
  )
}
