import { ArrowDownToLine, Calculator, Coins, Hash, Zap } from 'lucide-react'
import { useState } from 'react'
import { CompareBars } from '../components/Charts'
import { SAMPLE_PROMPT } from '../components/samples'
import { Button, Card, ErrorNote, PageTitle, Segmented, Select, Stat } from '../components/ui'
import { useAction, useModels } from '../hooks'
import { api } from '../services/api'

async function analyse({ text, level, model, output, requests }) {
  const c = await api.compress({ text, level, model })
  const cost = c.cost_before === null ? null : await api.cost({ original_tokens: c.original_tokens, optimized_tokens: c.optimized_tokens, output_tokens: output, requests, model })
  return { ...c, cost }
}

export default function Analyzer() {
  const [text, setText] = useState('')
  const [model, setModel] = useState('gpt-4o-mini')
  const [level, setLevel] = useState('balanced')
  const [output, setOutput] = useState(300)
  const [requests, setRequests] = useState(10000)
  const { models } = useModels()
  const { data, error, loading, run } = useAction(analyse)
  const number = (label, value, set) => (
    <label className="text-sm text-muted block">{label}<input type="number" min="0" className="field mt-1" value={value} onChange={(e) => set(Math.max(0, Number(e.target.value)))} /></label>
  )
  return (
    <>
      <PageTitle icon={Calculator} title="Token and cost analyzer">See token counts and estimated spend before and after. These are estimates, not your provider bill.</PageTitle>
      <Card>
        <textarea aria-label="Prompt" className="field h-44" placeholder="Paste a prompt" value={text} onChange={(e) => setText(e.target.value)} />
        <div className="grid sm:grid-cols-2 gap-3 mt-3">{number('Expected output tokens per call', output, setOutput)}{number('Number of calls', requests, setRequests)}</div>
        <div className="flex flex-wrap items-center gap-3 mt-4">
          <Segmented name="alevel" options={['light', 'balanced', 'aggressive', 'caveman']} value={level} onChange={setLevel} />
          <Select label="Model" value={model} onChange={setModel} options={models} />
          <Button icon={Calculator} loading={loading} disabled={!text.trim()} onClick={() => run({ text, level, model, output, requests: Math.max(1, requests) })}>Analyze</Button>
          <Button variant="ghost" onClick={() => setText(SAMPLE_PROMPT)}>Use sample</Button>
        </div>
        <ErrorNote message={error} />
      </Card>
      {data && (
        <div className="mt-5 space-y-5">
          <div className="grid gap-4 grid-cols-2 xl:grid-cols-4">
            <Stat icon={Hash} label="Original tokens" value={data.original_tokens} />
            <Stat icon={Zap} label="Optimized tokens" value={data.optimized_tokens} tone="text-cyan" />
            <Stat icon={ArrowDownToLine} label="Reduction" value={data.reduction_percent} decimals={1} suffix="%" tone="text-pink" />
            {data.cost && <Stat icon={Coins} label="Estimated savings" value={data.cost.savings} decimals={4} prefix="$" />}
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            <Card title="Input tokens"><CompareBars data={[{ name: 'Original', tokens: data.original_tokens }, { name: 'Optimized', tokens: data.optimized_tokens }]} x="name" series={[{ key: 'tokens', name: 'Tokens', color: '#8b35ff' }]} /></Card>
            <Card title="Estimated cost (USD)">
              {data.cost ? <CompareBars data={[{ name: 'Original', usd: data.cost.cost_before }, { name: 'Optimized', usd: data.cost.cost_after }]} x="name" series={[{ key: 'usd', name: 'USD', color: '#00d9ff' }]} />
                : <p className="text-muted text-sm">No price saved for this model. Add one in Settings.</p>}
              {data.cost && <p className="font-mono text-sm mt-2">${data.cost.cost_before.toFixed(4)} to <span className="text-cyan">${data.cost.cost_after.toFixed(4)}</span></p>}
            </Card>
          </div>
          <p className="text-xs text-muted">Counted with {data.token_method}. Output tokens are your assumption and are the same for both.</p>
        </div>
      )}
    </>
  )
}
