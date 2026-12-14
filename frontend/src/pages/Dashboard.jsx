import { ArrowDownToLine, Coins, Hash, History, LayoutDashboard, Percent, RefreshCw, Send, Timer, Zap } from 'lucide-react'
import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Trend } from '../components/Charts'
import { Button, Card, Empty, ErrorNote, PageTitle, Processing, Stat } from '../components/ui'
import { useAction } from '../hooks'
import { api } from '../services/api'

export default function Dashboard() {
  const { data: m, error, loading, run } = useAction(api.metrics)
  const go = useNavigate()
  useEffect(() => { run() }, [run])
  return (
    <>
      <PageTitle icon={LayoutDashboard} title="Dashboard">Totals from your compressor and gateway runs. Savings are estimates from your saved prices.</PageTitle>
      <ErrorNote message={error} />
      {!m && loading && <Processing label="Loading metrics" />}
      {m && (
        <div className="space-y-5">
          <div className="grid gap-4 grid-cols-2 xl:grid-cols-4">
            <Stat icon={Send} label="Requests processed" value={m.requests} />
            <Stat icon={Hash} label="Original tokens" value={m.original_tokens} />
            <Stat icon={Zap} label="Optimized tokens" value={m.optimized_tokens} tone="text-cyan" />
            <Stat icon={ArrowDownToLine} label="Tokens saved" value={m.tokens_saved} tone="text-pink" />
            <Stat icon={Coins} label="Estimated savings" value={m.cost_saved} decimals={6} prefix="$" />
            <Stat icon={Percent} label="Average reduction" value={m.compression_percent} decimals={1} suffix="%" />
            <Stat icon={Timer} label="Average latency" value={m.avg_latency_ms} decimals={1} suffix=" ms" />
            <Stat icon={Percent} label="Average similarity" value={m.avg_similarity * 100} decimals={1} suffix="%" />
          </div>
          {m.requests === 0 ? (
            <Card>
              <Empty icon={History}>No runs yet. Compress a prompt and your numbers appear here.</Empty>
              <div className="text-center"><Button onClick={() => go('/app/compressor')}>Compress a prompt</Button></div>
            </Card>
          ) : (
            <div className="grid gap-5 xl:grid-cols-2">
              <Card title="Tokens per day" action={<Button variant="ghost" icon={RefreshCw} loading={loading} onClick={run}>Refresh</Button>}><Trend data={m.daily} /></Card>
              <Card title="Recent activity">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="text-muted text-left"><tr><th className="pb-2 font-medium">When</th><th className="font-medium">Source</th><th className="font-medium">Level</th><th className="font-medium text-right">Tokens</th></tr></thead>
                    <tbody>{m.recent.map((r) => (
                      <tr key={r.id} className="border-t border-line hover:bg-violet/10">
                        <td className="py-2 pr-2">{r.created_at}</td><td className="capitalize">{r.source}</td><td className="capitalize">{r.level}</td>
                        <td className="text-right font-mono">{r.original_tokens} to <span className="text-cyan">{r.optimized_tokens}</span></td>
                      </tr>))}</tbody>
                  </table>
                </div>
              </Card>
            </div>
          )}
        </div>
      )}
    </>
  )
}
