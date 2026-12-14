import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

const axis = { stroke: '#9ca3af', fontSize: 12, tickLine: false }
const tip = { contentStyle: { background: '#0b1020', border: '1px solid #232a47', borderRadius: 10 }, cursor: { fill: '#ffffff0a' } }

export function CompareBars({ data, x, series, height = 240 }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data}>
        <CartesianGrid stroke="#232a47" vertical={false} />
        <XAxis dataKey={x} {...axis} /><YAxis {...axis} width={48} />
        <Tooltip {...tip} /><Legend />
        {series.map((s) => <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color} radius={[6, 6, 0, 0]} maxBarSize={56} />)}
      </BarChart>
    </ResponsiveContainer>
  )
}

export function Trend({ data }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <AreaChart data={data}>
        <CartesianGrid stroke="#232a47" vertical={false} />
        <XAxis dataKey="day" {...axis} /><YAxis {...axis} width={48} />
        <Tooltip {...tip} /><Legend />
        <Area dataKey="original" name="Original tokens" stroke="#8b35ff" fill="#8b35ff33" strokeWidth={2} dot />
        <Area dataKey="optimized" name="Optimized tokens" stroke="#00d9ff" fill="#00d9ff26" strokeWidth={2} dot />
      </AreaChart>
    </ResponsiveContainer>
  )
}
