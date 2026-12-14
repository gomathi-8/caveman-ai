import { Eye, Send, Waypoints } from 'lucide-react'
import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Button, Card, Empty, ErrorNote, PageTitle, Processing, Segmented, Select } from '../components/ui'
import { useAction, useModels } from '../hooks'
import { api } from '../services/api'

export default function Gateway() {
  const [provider, setProvider] = useState('openai')
  const [model, setModel] = useState('gpt-4o-mini')
  const [mode, setMode] = useState('compare')
  const [level, setLevel] = useState('balanced')
  const [system, setSystem] = useState('')
  const [prompt, setPrompt] = useState('')
  const [configured, setConfigured] = useState({})
  const { models } = useModels()
  const { data, error, loading, run } = useAction(api.chat)
  useEffect(() => { api.health().then((h) => setConfigured(h.providers)).catch(() => {}) }, [])
  const options = models.filter((m) => m.startsWith('claude') === (provider === 'anthropic'))
  const pickProvider = (p) => { setProvider(p); setModel(p === 'anthropic' ? 'claude-haiku-5-5' : 'gpt-4o-mini') }
  const send = (preview) => run({ provider, model, mode, level, preview,
    messages: [...(system.trim() ? [{ role: 'system', content: system }] : []), { role: 'user', content: prompt }] })

  return (
    <>
      <PageTitle icon={Waypoints} title="LLM proxy gateway">Optimize a request, forward it to a provider and compare the replies. System prompts are sent unchanged.</PageTitle>
      <Card>
        <div className="flex flex-wrap items-center gap-3">
          <Segmented name="provider" options={['openai', 'anthropic']} value={provider} onChange={pickProvider} />
          <Select label="Model" value={model} onChange={setModel} options={options.length ? options : [model]} />
          <Segmented name="mode" options={['optimized', 'original', 'compare']} value={mode} onChange={setMode} />
          <Select label="Level" value={level} onChange={setLevel} options={['light', 'balanced', 'aggressive', 'caveman']} />
        </div>
        {configured[provider] === false && <p className="text-sm text-lilac mt-3">No {provider} key on the server yet. Preview works now; to send, add {provider.toUpperCase()}_API_KEY to .env and restart.</p>}
        <input aria-label="System prompt" className="field mt-4" placeholder="System prompt (optional)" value={system} onChange={(e) => setSystem(e.target.value)} />
        <textarea aria-label="Your message" className="field h-36 mt-3" placeholder="Your message" value={prompt} onChange={(e) => setPrompt(e.target.value)} />
        <div className="flex flex-wrap gap-3 mt-3">
          <Button icon={Send} loading={loading} disabled={!prompt.trim()} onClick={() => send(false)}>Send request</Button>
          <Button variant="ghost" icon={Eye} disabled={!prompt.trim() || loading} onClick={() => send(true)}>Preview without sending</Button>
        </div>
        <ErrorNote message={error} />
      </Card>
      {loading && <Processing label="Working on your request" />}
      {data && !loading && (
        <div className="mt-5 space-y-5">
          <Card title={data.preview ? 'Request that would be sent' : 'Request sent'}>
            <p className="text-sm mb-3 font-mono">{data.stats.original_tokens} to <span className="text-cyan">{data.stats.optimized_tokens}</span> tokens, optimized in {data.stats.optimization_ms} ms{data.mode === 'original' && ' (original mode: sent unchanged)'}</p>
            {data.outgoing.map((m, i) => <p key={i} className="text-sm border-t border-line py-2 whitespace-pre-wrap"><b className="capitalize text-violet">{m.role}: </b>{m.content}</p>)}
            {data.stats.warnings.map((w) => <ErrorNote key={w} message={w} />)}
          </Card>
          <div className={`grid gap-5 ${data.mode === 'compare' ? 'lg:grid-cols-2' : ''}`}>
            {Object.entries(data.responses).map(([kind, r]) => (
              <motion.div key={kind} initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
                <Card title={`Reply to ${kind} prompt`}>
                  <p className="whitespace-pre-wrap text-sm">{r.content}</p>
                  <p className="text-xs text-muted mt-3 font-mono">{r.latency_ms} ms, {r.input_tokens ?? '?'} input and {r.output_tokens ?? '?'} output tokens reported by the provider</p>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      )}
      {!data && !loading && <Empty icon={Waypoints}>Write a message, then preview it or send it.</Empty>}
    </>
  )
}
