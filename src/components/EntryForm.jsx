import { useState } from 'react'
import Modal from './Modal.jsx'
import { useLedger } from '../ledger.jsx'
import { toPaise } from '../lib/money.js'
import { today } from '../lib/dates.js'

// kind: 'order' | 'payment'. Pass retailerId to lock the retailer, or omit to choose one.
export default function EntryForm({ kind, retailerId, entry, onClose }) {
  const { retailers, saveEntry, deleteEntry } = useLedger()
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
