import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useLedger } from '../ledger.jsx'
import { balance, counts, entriesOf, monthSummary, signed } from '../lib/calc.js'
import { inr } from '../lib/money.js'
import { itemText, itemsOfEntry } from '../lib/items.js'
import { telHref, waHref } from '../lib/contact.js'
import { monthLong, thisMonth } from '../lib/dates.js'
import Charts from '../components/Charts.jsx'
import EntryForm from '../components/EntryForm.jsx'
import RetailerForm from '../components/RetailerForm.jsx'
import CreditBar from '../components/CreditBar.jsx'
import { useSettings } from '../settings.jsx'
import { ageing } from '../lib/ageing.js'
import { reminderHref } from '../lib/remind.js'

const prevMonth = (m, k = 1) => {
  let y = +m.slice(0, 4), n = +m.slice(5) - k
  while (n < 1) { n += 12; y-- }
  return `${y}-${String(n).padStart(2, '0')}`
}

export default function Retailer() {
  const { id } = useParams()
  const nav = useNavigate()
  const { retailers, entries, items } = useLedger()
  const s = useSettings()
  const [range, setRange] = useState(12)
  const [sel, setSel] = useState(null)
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState(null) // { kind } or { entry }

  const r = retailers.find((x) => x.id === id)
  if (!r) return <p className="msg">Retailer not found. <Link to="/">Back</Link></p>

  const bal = balance(r, entries)
  const age = ageing(r, entries)
  const cur = thisMonth()
  const cm = monthSummary(r, entries, cur)
  const pm = monthSummary(r, entries, prevMonth(cur))
  const avg3 = [1, 2, 3].reduce((a, k) => a + monthSummary(r, entries, prevMonth(cur, k)).orders, 0) / 3
  const growth = pm.orders > 0 ? Math.round(((cm.orders - pm.orders) / pm.orders) * 100) : null
  const live = entriesOf(entries, r.id).filter(counts)
  const ordered = live.filter((e) => e.kind === 'order').reduce((a, e) => a + e.amount_paise, 0)
  const paid = live.filter((e) => e.kind === 'payment').reduce((a, e) => a + e.amount_paise, 0)
  const rate = ordered > 0 ? `${Math.round((paid / ordered) * 100)}%` : '–'

  let run = Number(r.opening_paise || 0)
  const ledger = entriesOf(entries, r.id)
    .map((e) => { if (counts(e)) run += signed(e); return { e, run } })
    .filter((x) => !sel || x.e.entry_date.slice(0, 7) === sel)

  return (
    <>
      <div className="bar"><button onClick={() => nav('/')}>← Back</button><button onClick={() => setEditing(true)}>Edit</button><button onClick={() => nav(`/retailer/${r.id}/statement`)}>Statement</button></div>
      <div className="dash">
      <div className="side">
      <div className="card">
        <h1 style={{ margin: 0 }}>{r.name}</h1>
        <div className="sub">{[r.contact_person, r.area, r.address].filter(Boolean).join(' · ')}</div>
        {r.phone && <a className="lnk" href={telHref(r.phone)}>Call {r.phone}</a>}
        {(r.whatsapp || r.phone) && <a className="lnk" target="_blank" rel="noopener noreferrer" href={waHref(r.whatsapp || r.phone)}>WhatsApp</a>}
        {bal > 0 && (r.whatsapp || r.phone) && <a className="lnk hi" target="_blank" rel="noopener noreferrer" href={reminderHref(r, bal, s)}>Send reminder</a>}
        <div className="k" style={{ marginTop: 12 }}>Remaining payment</div>
        <div className={`big ${bal > 0 ? 'red' : bal < 0 ? 'grn' : ''}`}>{inr(bal)}</div>
        {age && age.days !== null && <span className={`age ${age.tone}`} style={{ marginLeft: 0 }}>{age.days} days since {age.since}</span>}
        <CreditBar bal={bal} limit={Number(r.credit_limit_paise)} />
      </div>
      <div className="bar f">
        <button className="p" onClick={() => setForm({ kind: 'order' })}>+ Order</button>
        <button className="p" onClick={() => setForm({ kind: 'payment' })}>+ Payment</button>
      </div>
      </div>
      <div className="mainc">

      <div className="card">
        <div className="bar">
          {[3, 6, 12, 'all'].map((n) => (
            <button key={n} className={`sm ${range === n ? 'on' : ''}`} onClick={() => setRange(n)}>{n === 'all' ? 'All time' : `${n} months`}</button>
          ))}
        </div>
        <div className="grid g3">
          <div><div className="k">Orders this month</div><div className="mid">{inr(cm.orders)}</div><div className="sub">{growth === null ? 'no orders last month' : `${growth >= 0 ? '+' : ''}${growth}% vs last month`}</div></div>
          <div><div className="k">3-month average</div><div className="mid">{inr(Math.round(avg3))}</div><div className="sub">orders per month</div></div>
          <div><div className="k">Collection rate</div><div className="mid">{rate}</div><div className="sub">paid ÷ ordered</div></div>
        </div>
        <Charts retailer={r} entries={entries} range={range} selected={sel} onSelect={(m) => setSel(sel === m ? null : m)} />
        <p className="sub">Tap a month to see its entries below.</p>
      </div>

      <div className="card">
        <div className="k">Ledger (tap an entry to edit)</div>
        {sel && (
          <div className="bar">
            <span className="sub" style={{ alignSelf: 'center' }}>Showing {monthLong(sel)}</span>
            <button className="sm" onClick={() => setSel(null)}>Show all</button>
          </div>
        )}
        <div className="tw">
          <table>
            <thead><tr><th>Date</th><th>Order</th><th>Paid</th><th>Remaining</th></tr></thead>
            <tbody>
              {r.opening_paise ? !sel && <tr><td>Opening</td><td /><td /><td>{inr(Number(r.opening_paise))}</td></tr> : null}
              {ledger.map(({ e, run }) => (
                <tr key={e.id} style={{ cursor: 'pointer' }} onClick={() => setForm({ entry: e })}>
                  <td>{e.entry_date}{e.status !== 'delivered' && <span className="bd">{e.status}</span>}<div className="sub">{e.note}</div>{itemsOfEntry(items, e.id).map((i) => <div className="sub" key={i.id}>{itemText(i)}</div>)}</td>
                  <td>{e.kind === 'order' ? inr(e.amount_paise) : ''}</td>
                  <td>{e.kind === 'payment' ? inr(e.amount_paise) : ''}</td>
                  <td className={run > 0 ? 'red' : run < 0 ? 'grn' : ''}>{inr(run)}</td>
                </tr>
              ))}
              {!ledger.length && <tr><td colSpan="4" className="sub">No entries</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      </div>
      </div>
      {editing && <RetailerForm retailer={r} onClose={() => setEditing(false)} onDeleted={() => nav('/')} />}
      {form && <EntryForm kind={form.kind} entry={form.entry} retailerId={r.id} onClose={() => setForm(null)} />}
    </>
  )
}
