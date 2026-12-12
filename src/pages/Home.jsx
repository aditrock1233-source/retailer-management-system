import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLedger } from '../ledger.jsx'
import { useSettings } from '../settings.jsx'
import { balance, lastPayment, monthSummary, totalRemaining } from '../lib/calc.js'
import { ageing } from '../lib/ageing.js'
import { reminderHref } from '../lib/remind.js'
import { inr } from '../lib/money.js'
import { telHref, waHref } from '../lib/contact.js'
import { thisMonth } from '../lib/dates.js'
import CreditBar from '../components/CreditBar.jsx'
import EntryForm from '../components/EntryForm.jsx'
import RetailerForm from '../components/RetailerForm.jsx'

const FILTERS = [['all', 'All'], ['retailer', 'Retailers'], ['individual', 'Individuals'], ['owes', 'Owes'], ['overdue', 'Overdue 30d+'], ['pending', 'Pending orders'], ['limit', 'Over limit']]

function Reach({ r, bal, s }) {
  const num = r.whatsapp || r.phone
  const stop = (e) => e.stopPropagation()
  return (
    <>
      {r.phone && <a className="lnk" href={telHref(r.phone)} onClick={stop}>Call</a>}
      {num && bal > 0 && <a className="lnk hi" target="_blank" rel="noopener noreferrer" href={reminderHref(r, bal, s)} onClick={stop}>Remind</a>}
      {num && <a className="lnk" target="_blank" rel="noopener noreferrer" href={waHref(num)} onClick={stop}>WhatsApp</a>}
    </>
  )
}

export default function Home() {
  const { retailers, entries } = useLedger()
  const s = useSettings()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [f, setF] = useState('all')
  const [form, setForm] = useState(null) // 'order' | 'payment' | 'retailer'

  const m = thisMonth()
  const month = retailers.map((r) => monthSummary(r, entries, m))
  const orders = month.reduce((a, x) => a + x.orders, 0)
  const paid = month.reduce((a, x) => a + x.payments, 0)
  const total = totalRemaining(retailers, entries)

  const all = retailers.filter((r) => !r.archived).map((r) => {
    const bal = balance(r, entries)
    return {
      r, bal, age: ageing(r, entries),
      pend: entries.some((e) => e.retailer_id === r.id && e.kind === 'order' && e.status === 'pending'),
      over: r.credit_limit_paise > 0 && bal > r.credit_limit_paise,
    }
  })
  const test = { all: () => true, retailer: (x) => x.r.customer_type !== 'individual', individual: (x) => x.r.customer_type === 'individual', owes: (x) => x.bal > 0, overdue: (x) => x.age && x.age.days >= 30, pending: (x) => x.pend, limit: (x) => x.over }
  const needle = q.toLowerCase()
  const rows = all
    .filter((x) => test[f](x) && (!needle || [x.r.name, x.r.contact_person, x.r.phone, x.r.area].join(' ').toLowerCase().includes(needle)))
    .sort((a, b) => b.bal - a.bal)
  const chase = all.filter(test.overdue).sort((a, b) => b.bal - a.bal).slice(0, 3)

  const backupAge = s.lastBackup ? Math.floor((Date.now() - new Date(s.lastBackup + 'T00:00:00')) / 864e5) : null
  const needBackup = entries.length > 0 && (backupAge === null || backupAge >= 7)
  const open = (kind) => setForm(retailers.length ? kind : 'retailer')

  return (
    <>
      <h1>Customers</h1>
      <div className="dash">
      <div className="side">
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
      {needBackup && (
        <div className="card">
          <div className="k">Backup</div>
          <div className="sub">{backupAge === null ? 'You have not downloaded a backup yet.' : `Last backup was ${backupAge} days ago.`}</div>
          <button className="sm" style={{ marginTop: 8 }} onClick={() => nav('/settings')}>Back up now</button>
        </div>
      )}

      {chase.length > 0 && f === 'all' && !q && (
        <div className="card">
          <div className="k">Chase today</div>
          {chase.map((x) => (
            <div className="row" key={x.r.id} onClick={() => nav(`/retailer/${x.r.id}`)}>
              <div>
                <b>{x.r.name}</b>
                <div className="sub">{x.age.days} days since {x.age.since}</div>
                <Reach r={x.r} bal={x.bal} s={s} />
              </div>
              <b className="red">{inr(x.bal)}</b>
            </div>
          ))}
        </div>
      )}

      </div>
      <div className="mainc">
      <div className="bar">
        <input style={{ flex: 1 }} placeholder="Search name, phone or area" value={q} onChange={(e) => setQ(e.target.value)} />
        <button onClick={() => setForm('retailer')}>+ Customer</button>
      </div>
      <div className="chips">
        {FILTERS.map(([k, l]) => (
          <button key={k} className={`chip ${f === k ? 'on' : ''}`} onClick={() => setF(k)}>{l} {k !== 'all' && <span className="sub">{all.filter(test[k]).length}</span>}</button>
        ))}
      </div>

      <div className="card">
        {rows.length === 0 && <p className="msg">{retailers.length ? 'No retailers match.' : 'No retailers yet. Add your first one.'}</p>}
        {rows.map((x) => {
          const lp = lastPayment(x.r, entries)
          return (
            <div className="row" key={x.r.id} onClick={() => nav(`/retailer/${x.r.id}`)}>
              <div style={{ minWidth: 0, flex: 1 }}>
                <b>{x.r.name}</b>
                <div className="sub">{[x.r.contact_person, x.r.area].filter(Boolean).join(' · ')}</div>
                <div className="sub">
                  {lp ? `Last paid ${lp}` : 'No payment yet'}
                  {x.age && x.age.days !== null && <span className={`age ${x.age.tone}`}>{x.age.days}d</span>}
                  {x.pend && <span className="age ok">pending order</span>}
                  {x.over && <span className="age late">over limit</span>}
                  {x.r.customer_type === 'individual' && <span className="age">individual</span>}
                </div>
                <CreditBar bal={x.bal} limit={Number(x.r.credit_limit_paise)} />
                <Reach r={x.r} bal={x.bal} s={s} />
              </div>
              <div style={{ textAlign: 'right' }} className={x.bal > 0 ? 'red' : x.bal < 0 ? 'grn' : ''}>
                <b>{inr(x.bal)}</b>
                <div className="sub">remaining</div>
              </div>
            </div>
          )
        })}
      </div>
      </div>
      </div>
      {form === 'retailer' && <RetailerForm defaultType={f === 'individual' ? 'individual' : 'retailer'} onClose={() => setForm(null)} />}
      {(form === 'order' || form === 'payment') && <EntryForm kind={form} onClose={() => setForm(null)} />}
    </>
  )
}
