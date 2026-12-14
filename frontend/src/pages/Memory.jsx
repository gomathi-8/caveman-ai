import { AnimatePresence, motion } from 'framer-motion'
import { Brain, MessageSquarePlus, Pin, Plus, Trash2, Wand2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Button, Card, Empty, ErrorNote, PageTitle, Select } from '../components/ui'
import { api, errorMessage } from '../services/api'

export default function Memory() {
  const [list, setList] = useState([])
  const [active, setActive] = useState(null)
  const [messages, setMessages] = useState([])
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [role, setRole] = useState('user')
  const [query, setQuery] = useState('')
  const [budget, setBudget] = useState(300)
  const [built, setBuilt] = useState(null)
  const [error, setError] = useState('')

  const guard = useCallback(async (fn) => { setError(''); try { await fn() } catch (e) { setError(errorMessage(e)) } }, [])
  const refresh = useCallback(() => api.context({ action: 'list' }).then((r) => setList(r.conversations)), [])
  useEffect(() => { guard(refresh) }, [guard, refresh])

  const open = (id) => guard(async () => { setActive(id); setBuilt(null); setMessages((await api.context({ action: 'view', conversation_id: id })).messages) })
  const create = () => guard(async () => { const c = await api.context({ action: 'create', title }); setTitle(''); await refresh(); await open(c.id) })
  const change = (body) => guard(async () => { setMessages((await api.context({ conversation_id: active, ...body })).messages); setBuilt(null) })
  const add = async () => { await change({ action: 'add', role, content }); setContent('') }
  const remove = () => guard(async () => { await api.context({ action: 'delete', conversation_id: active }); setActive(null); setMessages([]); setBuilt(null); await refresh() })
  const build = () => guard(async () => setBuilt(await api.context({ action: 'build', conversation_id: active, query, max_tokens: Math.max(50, budget) })))

  return (
    <>
      <PageTitle icon={Brain} title="Context memory manager">Store a conversation, flag repeats and outdated facts, and build a context that fits your token budget.</PageTitle>
      <ErrorNote message={error} />
      <div className="grid gap-5 lg:grid-cols-[250px_1fr]">
        <Card title="Conversations">
          <form onSubmit={(e) => { e.preventDefault(); create() }} className="flex gap-2 mb-3">
            <input aria-label="New conversation name" className="field" placeholder="New name" value={title} onChange={(e) => setTitle(e.target.value)} />
            <Button type="submit" icon={Plus} aria-label="Create conversation" className="!px-3" />
          </form>
          {list.map((c) => <button key={c.id} onClick={() => open(c.id)} className={`block w-full text-left px-3 py-2 rounded-lg text-sm cursor-pointer ${active === c.id ? 'bg-violet/30' : 'hover:bg-white/5'}`}>{c.title}</button>)}
        </Card>
        {!active ? <Card><Empty icon={MessageSquarePlus}>Create a conversation or pick one to start.</Empty></Card> : (
          <div className="space-y-5 min-w-0">
            <Card title="Messages" action={<Button variant="ghost" icon={Trash2} onClick={remove}>Delete conversation</Button>}>
              <ul className="space-y-2 max-h-96 overflow-auto">
                <AnimatePresence initial={false}>
                  {messages.map((m) => (
                    <motion.li layout key={m.id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className={`flex gap-3 rounded-lg border border-line p-3 ${m.outdated_by || m.repeated_by ? 'opacity-55' : ''}`}>
                      <div className="flex-1 min-w-0 text-sm">
                        <p className="break-words"><b className="capitalize text-violet">{m.role}: </b>{m.content}</p>
                        <p className="text-xs text-muted mt-1">{m.tokens} tokens, importance {m.importance.toFixed(2)}
                          {m.outdated_by && <span className="text-pink ml-2">Outdated by a later message</span>}
                          {m.repeated_by && <span className="text-lilac ml-2">Repeated later</span>}</p>
                      </div>
                      <button aria-label={m.pinned ? 'Unpin message' : 'Pin message'} aria-pressed={m.pinned} onClick={() => change({ action: 'pin', message_id: m.id })} className="self-start p-1 cursor-pointer hover:scale-125 transition-transform">
                        <Pin size={16} className={m.pinned ? 'fill-cyan text-cyan' : 'text-muted'} />
                      </button>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
              <form onSubmit={(e) => { e.preventDefault(); add() }} className="flex flex-wrap gap-3 mt-4 items-center">
                <Select label="From" value={role} onChange={setRole} options={['user', 'assistant', 'system']} />
                <input aria-label="Message" className="field !flex-1 min-w-52" placeholder="Add a message" value={content} onChange={(e) => setContent(e.target.value)} />
                <Button type="submit" icon={Plus} disabled={!content.trim()}>Add message</Button>
              </form>
            </Card>
            <Card title="Build context">
              <div className="flex flex-wrap gap-3 items-center">
                <input aria-label="Next question" className="field !flex-1 min-w-52" placeholder="Next question, to pull in relevant history" value={query} onChange={(e) => setQuery(e.target.value)} />
                <label className="text-sm text-muted flex items-center gap-2">Token limit<input type="number" min="50" className="field !w-24" value={budget} onChange={(e) => setBudget(Number(e.target.value))} /></label>
                <Button icon={Wand2} disabled={!messages.length} onClick={build}>Build context</Button>
              </div>
              {built && (
                <div className="mt-4">
                  <p className="text-sm font-mono mb-2"><span className="text-cyan">{built.tokens_used}</span> of {built.tokens_stored} stored tokens used (limit {built.max_tokens}). Skipped {built.dropped_outdated} outdated and {built.dropped_repeated} repeated.{built.cached && ' Served from cache.'}</p>
                  {built.pinned_left_out > 0 && <ErrorNote message={`${built.pinned_left_out} pinned message(s) did not fit. Raise the token limit.`} />}
                  {built.context.map((m, i) => (
                    <motion.div key={i} initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: i * 0.07 }} className="border-l-2 border-cyan pl-3 py-1.5 mt-2 text-sm">
                      <p className="whitespace-pre-wrap break-words"><b className="capitalize">{m.role}: </b>{m.content}</p><p className="text-xs text-muted">{m.reason}</p>
                    </motion.div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        )}
      </div>
    </>
  )
}
