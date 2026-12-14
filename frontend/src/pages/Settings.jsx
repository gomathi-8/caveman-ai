import { KeyRound, Plus, Save, Settings as Gear, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button, Card, ErrorNote, PageTitle } from '../components/ui'
import { api, apiKey, errorMessage } from '../services/api'

export default function Settings() {
  const [rows, setRows] = useState([])
  const [health, setHealth] = useState(null)
  const [key, setKey] = useState(apiKey.get())
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const load = () => {
    api.health().then(setHealth).catch((e) => setError(errorMessage(e)))
    api.pricing().then((r) => setRows(Object.entries(r.pricing).map(([model, p]) => ({ model, ...p })))).catch((e) => setError(errorMessage(e)))
  }
  useEffect(load, [])
  const edit = (i, field, value) => setRows(rows.map((r, j) => (j === i ? { ...r, [field]: value } : r)))
  const save = async () => {
    setError(''); setNote('')
    try {
      await api.savePricing(Object.fromEntries(rows.filter((r) => r.model.trim()).map((r) => [r.model.trim(), { input: Number(r.input), output: Number(r.output) }])))
      setNote('Prices saved')
    } catch (e) { setError(errorMessage(e)) }
  }
  return (
    <>
      <PageTitle icon={Gear} title="Settings">Model prices, access key and server status. Provider keys are set in the backend .env file only.</PageTitle>
      <ErrorNote message={error} />
      <div className="space-y-5">
        <Card title="Model prices (USD per 1M tokens)">
          <p className="text-sm text-muted mb-3">The starting values are examples. Check your provider's pricing page and edit them.</p>
          {rows.map((r, i) => (
            <div key={i} className="grid grid-cols-[1fr_90px_90px_auto] gap-2 mb-2">
              <input aria-label="Model name" className="field" value={r.model} onChange={(e) => edit(i, 'model', e.target.value)} />
              <input aria-label="Input price" type="number" min="0" step="0.01" className="field" value={r.input} onChange={(e) => edit(i, 'input', e.target.value)} />
              <input aria-label="Output price" type="number" min="0" step="0.01" className="field" value={r.output} onChange={(e) => edit(i, 'output', e.target.value)} />
              <Button variant="ghost" icon={Trash2} aria-label={`Remove ${r.model}`} className="!px-3" onClick={() => setRows(rows.filter((_, j) => j !== i))} />
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-3 mt-3">
            <Button icon={Save} onClick={save}>Save prices</Button>
            <Button variant="ghost" icon={Plus} onClick={() => setRows([...rows, { model: '', input: 0, output: 0 }])}>Add model</Button>
            <span role="status" className="text-cyan text-sm">{note}</span>
          </div>
        </Card>
        <Card title="Backend access key">
          <p className="text-sm text-muted mb-3">Needed only if APP_API_KEY is set on the server. Kept for this browser tab only.</p>
          <div className="flex gap-3">
            <input aria-label="Access key" type="password" className="field" value={key} onChange={(e) => setKey(e.target.value)} />
            <Button icon={KeyRound} onClick={() => { apiKey.set(key); setError(''); load() }}>Use key</Button>
          </div>
        </Card>
        {health && (
          <Card title="Server status">
            <dl className="grid sm:grid-cols-2 gap-x-8 text-sm">
              {[['Database', health.database], ['Cache', health.cache], ['Tokenizer', health.tokenizer], ['Similarity', health.similarity],
                ['OpenAI key', health.providers.openai ? 'configured' : 'not set'], ['Anthropic key', health.providers.anthropic ? 'configured' : 'not set']].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-b border-line py-2"><dt className="text-muted">{k}</dt><dd className="text-right">{v}</dd></div>
              ))}
            </dl>
          </Card>
        )}
      </div>
    </>
  )
}
