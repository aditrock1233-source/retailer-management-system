import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { monthKeys, monthsSinceFirstEntry, monthSummary } from '../lib/calc.js'
import { abbr, inr } from '../lib/money.js'
import { monthLabel } from '../lib/dates.js'

const GREEN = '#1f6f5c', AMBER = '#d98e2b'

export default function Charts({ retailer, entries, range, selected, onSelect }) {
  const n = range === 'all' ? monthsSinceFirstEntry(retailer, entries) : range
  const data = monthKeys(n).map((m) => {
    const s = monthSummary(retailer, entries, m)
    return { m, label: monthLabel(m), orders: s.orders / 100, payments: s.payments / 100, closing: s.closing / 100 }
  })
  const pick = (state) => {
    const m = state?.activePayload?.[0]?.payload?.m
    if (m) onSelect(m)
  }
  const dim = (m) => (selected && selected !== m ? 0.35 : 1)
  const tip = (v) => inr(Math.round(v * 100))

  return (
    <>
      <div className="k">Orders and payments</div>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} onClick={pick} margin={{ left: -10, right: 6 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="label" fontSize={11} interval="preserveStartEnd" />
          <YAxis tickFormatter={abbr} fontSize={11} />
          <Tooltip formatter={tip} />
          <Legend />
          <Bar dataKey="orders" name="Orders" fill={GREEN} radius={[3, 3, 0, 0]}>
            {data.map((d) => <Cell key={d.m} fill={GREEN} fillOpacity={dim(d.m)} />)}
          </Bar>
          <Bar dataKey="payments" name="Payments" fill={AMBER} radius={[3, 3, 0, 0]}>
            {data.map((d) => <Cell key={d.m} fill={AMBER} fillOpacity={dim(d.m)} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <div className="k" style={{ marginTop: 12 }}>Remaining payment at month end</div>
      <ResponsiveContainer width="100%" height={180}>
        <LineChart data={data} onClick={pick} margin={{ left: -10, right: 6 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="label" fontSize={11} interval="preserveStartEnd" />
          <YAxis tickFormatter={abbr} fontSize={11} />
          <Tooltip formatter={tip} />
          <Line type="monotone" dataKey="closing" name="Remaining" stroke={GREEN} strokeWidth={2} dot={{ r: 3 }} />
        </LineChart>
      </ResponsiveContainer>
    </>
  )
}
