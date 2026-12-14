import { Gauge, History, Play, Trophy } from 'lucide-react'
import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { CompareBars } from '../components/Charts'
import { QUALITY_TONE, SAMPLE_PROMPT } from '../components/samples'
import { Button, Card, DownloadButton, ErrorNote, PageTitle, Processing } from '../components/ui'
import { useAction } from '../hooks'
import { api } from '../services/api'

export function toMarkdown(r) {
  const head = `# Caveman AI benchmark\n\nModel: ${r.model}. Runs: ${r.runs}. Similarity: ${r.similarity_method}. ${r.created_at}\n\n`
  return head + '| Level | Tokens | Saved | Reduction | Compress ms | Total ms | Similarity | Retention | Verdict |\n|---|---|---|---|---|---|---|---|---|\n' +
    r.rows.map((x) => `| ${x.level} | ${x.original_tokens} to ${x.optimized_tokens} | ${x.tokens_saved} | ${x.reduction_percent}% | ${x.compression_ms} | ${x.latency_ms} | ${(x.similarity * 100).toFixed(1)}% | ${(x.retention * 100).toFixed(0)}% | ${x.verdict} |`).join('\n') + '\n'
}

export default function Benchmark() {
  const [text, setText] = useState(SAMPLE_PROMPT)
  const { data, error, loading, run } = useAction(api.benchmark)
  const [history, setHistory] = useState([])
  const [shown, setShown] = useState(null)
  useEffect(() => { api.history().then((h) => setHistory(h.reports)).catch(() => {}) }, [data])
  useEffect(() => { if (data) setShown(data) }, [data])
  const rows = shown?.rows.map((r) => ({ ...r, similarity_pct: +(r.similarity * 100).toFixed(1), retention_pct: +(r.retention * 100).toFixed(1) }))

  return (
    <>
      <PageTitle icon={Gauge} title="Performance benchmarking">Run every strategy on the same text and compare saving, speed and meaning.</PageTitle>
      <Card>
        <textarea aria-label="Benchmark text" className="field h-40" value={text} onChange={(e) => setText(e.target.value)} />
        <div className="mt-3"><Button icon={Play} loading={loading} disabled={!text.trim()} onClick={() => run({ text, runs: 3 })}>Run benchmark</Button></div>
        <ErrorNote message={error} />
      </Card>
      {loading && <Processing label="Running four strategies, three times each" />}
      {shown && !loading && (
        <div className="mt-5 space-y-5">
          <p className="flex items-center gap-2 text-sm"><motion.span animate={{ rotate: [0, -12, 12, 0] }} transition={{ duration: 0.8, delay: 0.3 }}><Trophy size={18} className="text-cyan" /></motion.span>
            {shown.recommended ? <>Best safe strategy: <b className="capitalize">{shown.recommended}</b></> : 'No strategy passed the quality check with a saving. Keep the original.'}</p>
          <div className="grid gap-5 lg:grid-cols-2">
            <Card title="Tokens"><CompareBars data={rows} x="level" series={[{ key: 'original_tokens', name: 'Original', color: '#8b35ff' }, { key: 'optimized_tokens', name: 'Optimized', color: '#00d9ff' }]} /></Card>
            <Card title="Meaning kept (%)"><CompareBars data={rows} x="level" series={[{ key: 'similarity_pct', name: 'Similarity', color: '#c9c2e3' }, { key: 'retention_pct', name: 'Facts retained', color: '#ff3cac' }]} /></Card>
          </div>
          <Card title="Report" action={<DownloadButton name="caveman-benchmark.md" content={toMarkdown(shown)} label="Download report" />}>
            <div className="overflow-x-auto">
              <table className="w-full text-sm whitespace-nowrap">
                <thead className="text-muted text-left"><tr>{['Level', 'Saved', 'Reduction', 'Compression', 'Total time', 'Similarity', 'Retention', 'Verdict'].map((h) => <th key={h} className="pb-2 pr-4 font-medium">{h}</th>)}</tr></thead>
                <tbody>{shown.rows.map((r) => (
                  <tr key={r.level} className="border-t border-line hover:bg-violet/10 font-mono">
                    <td className="py-2 pr-4 capitalize font-sans">{r.level}</td><td>{r.tokens_saved}</td><td>{r.reduction_percent}%</td><td>{r.compression_ms} ms</td><td>{r.latency_ms} ms</td>
                    <td>{(r.similarity * 100).toFixed(1)}%</td><td>{(r.retention * 100).toFixed(0)}%</td><td className={`capitalize font-sans ${QUALITY_TONE[r.verdict]}`}>{r.verdict}</td>
                  </tr>))}</tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
      {history.length > 0 && (
        <Card title="Past reports" className="mt-5">
          <div className="flex flex-wrap gap-2">{history.map((h) => <Button key={h.id} variant="ghost" icon={History} onClick={() => setShown(h)}>Report {h.id}</Button>)}</div>
        </Card>
      )}
    </>
  )
}
