import { useState } from 'react'
import Modal from './Modal.jsx'
import { useLedger } from '../ledger.jsx'
import { inr, toPaise } from '../lib/money.js'
import { balance } from '../lib/calc.js'
import { today } from '../lib/dates.js'

// kind: 'order' | 'payment'. Pass retailerId to lock the retailer, or omit to choose one.
export default function EntryForm({ kind, retailerId, entry, onClose }) {
  const { retailers, entries, saveEntry, deleteEntry } = useLedger()
  const [v, setV] = useState({
    retailer_id: entry?.retailer_id || retailerId || localStorage.getItem('lastRetailer') || retailers[0]?.id || '',
    entry_date: entry?.entry_date || today(),
    amount: entry ? String(entry.amount_paise / 100) : '',
    note: entry?.note || '',
    status: entry?.status || 'delivered',
  })
  const [err, setErr] = useState('')
  const [armed, setArmed] = useState(false)
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value })

  async function save() {
    const paise = toPaise(v.amount)
    if (!(paise > 0)) return setErr('Enter an amount above 0.')
    if (!v.retailer_id) return setErr('Choose a retailer.')
    const ok = await saveEntry({
      ...(entry ? { id: entry.id } : {}),
      retailer_id: v.retailer_id, kind: entry?.kind || kind, entry_date: v.entry_date,
      amount_paise: paise, note: v.note.trim() || null,
      status: (entry?.kind || kind) === 'order' ? v.status : 'delivered',
    })
    if (ok) { localStorage.setItem('lastRetailer', v.retailer_id); onClose() }
  }
  async function remove() {
    if (!armed) return setArmed(true)
    if (await deleteEntry(entry.id)) onClose()
  }

  const k = entry?.kind || kind
  const sorted = [...retailers].sort((a, b) => a.name.localeCompare(b.name))
  // Credit guard: warn (not block) when a delivered order pushes the retailer past their limit
  const rr = retailers.find((x) => x.id === v.retailer_id)
  const already = entry && entry.kind === 'order' && entry.status === 'delivered' ? entry.amount_paise : 0
  const over = k === 'order' && v.status === 'delivered' && rr?.credit_limit_paise > 0 &&
    balance(rr, entries) - already + (toPaise(v.amount) || 0) > rr.credit_limit_paise
  return (
    <Modal title={`${entry ? 'Edit' : 'New'} ${k}`} onClose={onClose}>
      {!retailerId && !entry && (
        <>
          <label>Retailer</label>
          <select value={v.retailer_id} onChange={set('retailer_id')}>
            {sorted.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </>
      )}
      <label>Date</label>
      <input type="date" value={v.entry_date} onChange={set('entry_date')} />
      <label>Amount (₹)</label>
      <input type="number" step="any" inputMode="decimal" autoFocus value={v.amount} onChange={set('amount')} />
      {over && <p className="warn">⚠ This order takes {rr.name} over their credit limit of {inr(rr.credit_limit_paise)}.</p>}
      <label>Note (bill no., payment mode…)</label>
      <input value={v.note} onChange={set('note')} />
      {k === 'order' && (
        <>
          <label>Order status</label>
          <select value={v.status} onChange={set('status')}>
            <option value="delivered">Delivered</option>
            <option value="pending">Pending</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </>
      )}
      <div className="bar">
        <button className="p" onClick={save}>Save</button>
        <button onClick={onClose}>Cancel</button>
        {entry && <button className="d" onClick={remove}>{armed ? 'Tap again to confirm' : 'Delete'}</button>}
      </div>
      {err && <p className="err">{err}</p>}
    </Modal>
  )
}
