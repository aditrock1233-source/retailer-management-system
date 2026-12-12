import { useState } from 'react'
import { useLedger } from '../ledger.jsx'
import { inr } from '../lib/money.js'
import { today } from '../lib/dates.js'
import EntryForm from '../components/EntryForm.jsx'

export default function Today() {
  const { retailers, entries, saveEntry, deleteEntry } = useLedger()
  const [form, setForm] = useState(null) // { kind } or { entry }
  const name = (id) => retailers.find((r) => r.id === id)?.name || '?'
  const byNewest = [...entries].sort((a, b) => b.created_at.localeCompare(a.created_at))
  const todays = byNewest.filter((e) => e.entry_date === today())
  const pending = entries.filter((e) => e.kind === 'order' && e.status === 'pending')
  const last = byNewest[0]

  const Row = ({ e }) => (
    <div className="row" onClick={() => setForm({ entry: e })}>
      <div>
        <b>{name(e.retailer_id)}</b>
        <div className="sub">{e.kind === 'order' ? 'Order' : 'Payment'} · {e.entry_date}{e.note ? ` · ${e.note}` : ''}{e.status !== 'delivered' && <span className="bd">{e.status}</span>}</div>
      </div>
      <div style={{ textAlign: 'right' }}>
        <b className={e.kind === 'payment' ? 'grn' : ''}>{e.kind === 'payment' ? '−' : ''}{inr(e.amount_paise)}</b>
        {e.status === 'pending' && (
          <div><button className="sm" onClick={(ev) => { ev.stopPropagation(); saveEntry({ id: e.id, status: 'delivered' }) }}>Mark delivered</button></div>
        )}
      </div>
    </div>
  )

  return (
    <>
      <h1>Today</h1>
      <div className="bar f">
        <button className="p" onClick={() => retailers.length && setForm({ kind: 'order' })}>+ Order</button>
        <button className="p" onClick={() => retailers.length && setForm({ kind: 'payment' })}>+ Payment</button>
      </div>
      <div className="two">
      <div>
      <div className="card">
        <div className="k">Entered today</div>
        {todays.length ? todays.map((e) => <Row key={e.id} e={e} />) : <p className="msg">Nothing yet today.</p>}
      </div>
      {last && (
        <div className="bar">
          <button className="sm d" onClick={() => deleteEntry(last.id)}>Undo last entry ({name(last.retailer_id)}, {inr(last.amount_paise)})</button>
        </div>
      )}
      </div>
      <div>
      <div className="card">
        <div className="k">Pending orders ({pending.length})</div>
        {pending.length ? pending.map((e) => <Row key={e.id} e={e} />) : <p className="msg">No pending orders.</p>}
      </div>
      </div>
      </div>
      {form && <EntryForm kind={form.kind} entry={form.entry} onClose={() => setForm(null)} />}
    </>
  )
}
