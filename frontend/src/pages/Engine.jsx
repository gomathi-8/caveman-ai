import { motion } from 'framer-motion'
import { Cpu, Fingerprint, Lock, Play, Scale, ShieldCheck, Wand2 } from 'lucide-react'
import { useState } from 'react'
import { QUALITY_TONE, SAMPLE_PROMPT } from '../components/samples'
import { Button, Card, ErrorNote, PageTitle, Segmented } from '../components/ui'
import { useAction } from '../hooks'
import { api } from '../services/api'

const STAGES = [
  [Lock, 'Protect', 'Code, links, emails and quotes are set aside untouched.'],
  [Fingerprint, 'Deduplicate', 'Exact and near repeats go, unless a number or rule differs.'],
  [Wand2, 'Rewrite', 'Wordy phrases become short ones.'],
  [Scale, 'Rank', 'Stronger levels drop the least important sentences.'],
  [ShieldCheck, 'Verify', 'Similarity and fact retention are scored.'],
]

export default function Engine() {
  const [text, setText] = useState(SAMPLE_PROMPT)
  const [level, setLevel] = useState('aggressive')
  const { data, error, loading, run } = useAction(api.compress)
  return (
    <>
      <PageTitle icon={Cpu} title="Compression engine">Follow a prompt through each stage and see why every sentence was removed.</PageTitle>
      <div className="grid sm:grid-cols-5 gap-3 mb-5">
        {STAGES.map(([Icon, name, help], i) => (
          <motion.div key={name} className="panel p-4" animate={loading ? { borderColor: ['#232a47', '#00d9ff', '#232a47'] } : {}} transition={{ repeat: loading ? Infinity : 0, duration: 1, delay: i * 0.18 }}>
            <Icon size={20} className="text-cyan" />
            <h2 className="font-semibold mt-2">{name}</h2>
            <p className="text-xs text-muted mt-1">{help}</p>
          </motion.div>
        ))}
      </div>
      <Card>
        <textarea aria-label="Input text" className="field h-40" value={text} onChange={(e) => setText(e.target.value)} />
        <div className="flex flex-wrap gap-3 mt-3">
          <Segmented name="elevel" options={['light', 'balanced', 'aggressive', 'caveman']} value={level} onChange={setLevel} />
          <Button icon={Play} loading={loading} disabled={!text.trim()} onClick={() => run({ text, level })}>Run engine</Button>
        </div>
        <ErrorNote message={error} />
      </Card>
      {data && (
        <div className="grid gap-5 lg:grid-cols-2 mt-5">
          <Card title={`Removed sentences (${data.removed.length})`}>
            {data.removed.length === 0 && <p className="text-muted text-sm">No whole sentence was removed. Changes, if any, were word-level.</p>}
            <ul className="space-y-2">{data.removed.map((r, i) => (
              <motion.li key={i} initial={{ x: -30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: i * 0.08 }} className="border-l-2 border-pink pl-3 text-sm">
                <p>{r.text}</p><p className="text-pink text-xs mt-0.5">{r.reason}</p>
              </motion.li>))}</ul>
          </Card>
          <Card title="Quality check">
            <p className={`font-display text-4xl font-bold capitalize ${QUALITY_TONE[data.verdict]}`}>{data.verdict}</p>
            {[['Similarity', data.similarity], ['Facts retained', data.retention.score], ['Token reduction', data.reduction_percent / 100]].map(([label, v]) => (
              <div key={label} className="mt-4">
                <div className="flex justify-between text-sm"><span>{label}</span><span className="font-mono">{(v * 100).toFixed(1)}%</span></div>
                <div className="h-2 rounded bg-white/10 mt-1 overflow-hidden"><motion.div className="h-full bg-gradient-to-r from-violet to-cyan" initial={{ width: 0 }} animate={{ width: `${v * 100}%` }} transition={{ duration: 0.9 }} /></div>
              </div>
            ))}
            <p className="text-xs text-muted mt-4">{data.compression_ms} ms compression. Similarity method: {data.similarity_method}.</p>
          </Card>
        </div>
      )}
    </>
  )
}
