import { motion } from 'framer-motion'
import { ArrowDownToLine, Coins, Eraser, FileText, Percent, Scissors, ShieldCheck, Sparkles, Upload } from 'lucide-react'
import { useState } from 'react'
import Diff from '../components/Diff'
import { QUALITY_TONE, SAMPLE_PROMPT } from '../components/samples'
import { Button, Card, CopyButton, DownloadButton, Empty, ErrorNote, PageTitle, Processing, Segmented, Select, Stat } from '../components/ui'
import { useAction, useModels } from '../hooks'
import { api } from '../services/api'

const HELP = { light: 'Tidies spacing and drops exact repeats.', balanced: 'Also rewrites wordy phrases and drops near repeats.',
  aggressive: 'Also drops hedging words and low-value sentences.', caveman: 'Also drops articles. Read the result before using it.' }

export default function Compressor() {
  const [text, setText] = useState('')
  const [level, setLevel] = useState('balanced')
  const [model, setModel] = useState('gpt-4o-mini')
  const [source, setSource] = useState('')
  const { models } = useModels()
  const { data, error, loading, run } = useAction(api.compress)
  const submit = async () => { if (await run({ text, level, model })) setSource(text) }
  const load = async (e) => { const f = e.target.files[0]; if (f) setText((await f.text()).slice(0, 100000)); e.target.value = '' }

  return (
    <>
      <PageTitle icon={Scissors} title="Smart context compressor">Paste a prompt or conversation. Numbers, links, code, quotes and "do not" rules are protected.</PageTitle>
      <Card className="mb-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Segmented name="level" options={Object.keys(HELP)} value={level} onChange={setLevel} />
          <Select label="Model" value={model} onChange={setModel} options={models} />
        </div>
        <p className="text-sm text-muted mt-2">{HELP[level]}</p>
      </Card>
      <div className="grid gap-5 xl:grid-cols-2">
        <Card title="Original" action={<span className="text-xs text-muted font-mono">{text.length.toLocaleString()} characters</span>}>
          <textarea aria-label="Original text" className="field h-72" value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste your prompt here" maxLength={100000} />
          <div className="flex flex-wrap gap-3 mt-3">
            <Button icon={Sparkles} loading={loading} disabled={!text.trim()} onClick={submit}>Compress</Button>
            <Button variant="ghost" icon={FileText} onClick={() => setText(SAMPLE_PROMPT)}>Use sample</Button>
            <label className="btn btn-ghost focus-within:ring-2 ring-cyan"><Upload size={16} className="btn-icon" />Open file<input type="file" accept=".txt,.md" className="sr-only" onChange={load} /></label>
            <Button variant="ghost" icon={Eraser} disabled={!text} onClick={() => setText('')}>Clear</Button>
          </div>
          <ErrorNote message={error} />
        </Card>
        <Card title="Optimized" action={data && <span className={`flex items-center gap-1.5 text-sm font-semibold capitalize ${QUALITY_TONE[data.verdict]}`}><ShieldCheck size={16} />{data.verdict}</span>}>
          {loading ? <Processing label="Compressing and checking meaning" /> : data ? (
            <motion.div key={data.text} initial={{ opacity: 0, scaleY: 0.92 }} animate={{ opacity: 1, scaleY: 1 }}>
              <textarea aria-label="Optimized text" readOnly className="field h-72" value={data.text} />
              <div className="flex gap-3 mt-3"><CopyButton text={data.text} /><DownloadButton name="optimized.txt" content={data.text} /></div>
            </motion.div>
          ) : <Empty icon={Scissors}>The shorter version appears here.</Empty>}
        </Card>
      </div>
      {data && !loading && (
        <div className="mt-5 space-y-5">
          <div className="grid gap-4 grid-cols-2 xl:grid-cols-4">
            <Stat icon={ArrowDownToLine} label="Tokens saved" value={data.tokens_saved} suffix={` of ${data.original_tokens}`} tone="text-pink" />
            <Stat icon={Percent} label="Token reduction" value={data.reduction_percent} decimals={1} suffix="%" tone="text-cyan" />
            <Stat icon={ShieldCheck} label="Facts retained" value={data.retention.score * 100} suffix="%" />
            <Stat icon={Coins} label="Saved per 1,000 calls" value={(data.cost_saved || 0) * 1000} decimals={5} prefix="$" />
          </div>
          <p className="text-xs text-muted">Counted with {data.token_method}. Similarity {(data.similarity * 100).toFixed(1)}% using {data.similarity_method}.</p>
          {data.retention.missing.length > 0 && <ErrorNote message={`Check these details, they are missing from the result: ${data.retention.missing.map((m) => m.value).join(', ')}`} />}
          <Card title="What changed"><Diff before={source} after={data.text} /></Card>
        </div>
      )}
    </>
  )
}
