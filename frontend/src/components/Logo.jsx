import { motion } from 'framer-motion'

export default function Logo({ size = 30 }) {
  return (
    <motion.svg width={size} height={size} viewBox="0 0 32 32" whileHover={{ rotate: -12, scale: 1.1 }} aria-hidden>
      <path d="M9 2h18l3 6-4 20-7 2-15-4L2 12z" fill="#8B35FF" />
      <motion.path d="M21 11c-6-3-11 0-11 5s5 8 11 5" fill="none" stroke="#F5F5FF" strokeWidth="3.4" strokeLinecap="round"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1 }} />
    </motion.svg>
  )
}
