import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLedger } from '../ledger.jsx'
import { balance, lastPayment, monthSummary, totalRemaining } from '../lib/calc.js'
import { inr } from '../lib/money.js'
import { telHref, waHref } from '../lib/contact.js'
import { thisMonth } from '../lib/dates.js'
import EntryForm from '../components/EntryForm.jsx'
import RetailerForm from '../components/RetailerForm.jsx'

export default function Home() {
  const { retailers, entries } = useLedger()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [form, setForm] = useState(null) // 'order' | 'payment' | 'retailer'

  const m = thisMonth()
  const month = retailers.map((r) => monthSummary(r, entries, m))
  const orders = month.reduce((a, x) => a + x.orders, 0)
  const paid = month.reduce((a, x) => a + x.payments, 0)
  const total = totalRemaining(retailers, entries)
  const needle = q.toLowerCase()
  const rows = retailers
    .filter((r) => !r.archived && (!needle || [r.name, r.contact_person, r.phone, r.area].join(' ').toLowerCase().includes(needle)))
    .map((r) => ({ r, bal: balance(r, entries) }))
    .sort((a, b) => b.bal - a.bal)

  const open = (kind) => (retailers.length ? setForm(kind) : setForm('retailer'))

  return (
    <>
      <h1>Retailer Ledger</h1>
      <div className="card">
        <div className="k">Total remaining payment</div>
        <div className={`big ${total > 0 ? 'red' : total < 0 ? 'grn' : ''}`}>{inr(total)}</div>
        <div className="grid" style={{ marginTop: 12 }}>
          <div><div className="k">Orders this month</div><div className="mid">{inr(orders)}</div></div>
          <div><div className="k">Collected this month</div><div className="mid">{inr(paid)}</div></div>
        </div>
      </div>
      <div className="bar f">
        <button className="p" onClick={() => open('order')}>+ Order</button>
        <button className="p" onClick={() => open('payment')}>+ Payment</button>
      </div>
      <div className="bar">
        <input style={{ flex: 1 }} placeholder="Search name, phone or area" value={q} onChange={(e) => setQ(e.target.value)} />
        <button onClick={() => setForm('retailer')}>+ Retailer</button>
      </div>
      <div className="card">
        {rows.length === 0 && <p className="msg">{retailers.length ? 'No match.' : 'No retailers yet. Add your first one.'}</p>}
        {rows.map(({ r, bal }) => {
          const lp = lastPayment(r, entries)
          return (
            <div className="row" key={r.id} onClick={() => nav(`/retailer/${r.id}`)}>
              <div>
                <b>{r.name}</b>
                <div className="sub">{[r.contact_person, r.area].filter(Boolean).join(' · ')}</div>
                <div className="sub">{lp ? `Last paid ${lp}` : 'No payment yet'}</div>
                {r.phone && <a className="lnk" href={telHref(r.phone)} onClick={(e) => e.stopPropagation()}>Call</a>}
                {(r.whatsapp || r.phone) && (
                  <a className="lnk" target="_blank" rel="noopener noreferrer" href={waHref(r.whatsapp || r.phone)} onClick={(e) => e.stopPropagation()}>WhatsApp</a>
                )}
              </div>
              <div style={{ textAlign: 'right' }} className={bal > 0 ? 'red' : bal < 0 ? 'grn' : ''}>
                <b>{inr(bal)}</b>
                <div className="sub">remaining</div>
              </div>
            </div>
          )
        })}
      </div>
      {form === 'retailer' && <RetailerForm onClose={() => setForm(null)} />}
      {(form === 'order' || form === 'payment') && <EntryForm kind={form} onClose={() => setForm(null)} />}
    </>
  )
}
