import { useState } from 'react'
import Modal from './Modal.jsx'
import { useLedger } from '../ledger.jsx'
import { inr, toPaise } from '../lib/money.js'
import { balance } from '../lib/calc.js'
import { today } from '../lib/dates.js'
import { lastRateFor, lineTotal, unitLabel } from '../lib/items.js'

const blank = () => ({ key: Math.random().toString(36).slice(2), product_id: '', name: '', unit: 'bag', qty: '', rate: '' })

// kind: 'order' | 'payment'. Orders can list products (quantity x rate) or be just an amount.
export default function EntryForm({ kind, retailerId, entry, onClose }) {
  const { retailers, entries, products, items, saveEntry, saveOrder, seedProducts, deleteEntry } = useLedger()
  const k = entry?.kind || kind
  const existing = entry ? items.filter((i) => i.entry_id === entry.id) : []
  const [mode, setMode] = useState(entry && !existing.length ? 'amount' : 'items')
  const [lines, setLines] = useState(
    existing.length
      ? existing.map((i) => ({ key: i.id, product_id: i.product_id || '', name: i.product_name, unit: i.unit, qty: String(Number(i.quantity)), rate: String(i.rate_paise / 100) }))
      : [blank()]
  )
  const [v, setV] = useState({
    retailer_id: entry?.retailer_id || retailerId || localStorage.getItem('lastRetailer') || retailers[0]?.id || '',
    entry_date: entry?.entry_date || today(),
    amount: entry && !existing.length ? String(entry.amount_paise / 100) : '',
    note: entry?.note || '',
    status: entry?.status || 'delivered',
  })
  const [err, setErr] = useState('')
  const [armed, setArmed] = useState(false)
  const [busy, setBusy] = useState(false)
  const set = (key) => (e) => setV({ ...v, [key]: e.target.value })
  const setLine = (key, patch) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)))

  function pickProduct(key, id) {
    if (id === '__kept') return
    const p = products.find((x) => x.id === id)
    if (!p) return setLine(key, { product_id: '', name: '', unit: 'bag', rate: '' })
    const rp = lastRateFor(entries, items, v.retailer_id, p.id) ?? p.default_rate_paise
    setLine(key, { product_id: p.id, name: p.name, unit: p.unit, rate: rp ? String(rp / 100) : '' })
  }

  const total = lines.reduce((a, l) => a + lineTotal(l.qty, l.rate), 0)
  const rr = retailers.find((x) => x.id === v.retailer_id)

  // Credit guard: warn (not block) when a delivered order pushes the customer past their limit
  const already = entry && entry.kind === 'order' && entry.status === 'delivered' ? entry.amount_paise : 0
  const newPaise = k === 'order' && mode === 'items' ? total : toPaise(v.amount) || 0
  const over = k === 'order' && v.status === 'delivered' && rr?.credit_limit_paise > 0 &&
    balance(rr, entries) - already + newPaise > rr.credit_limit_paise

  async function save() {
    if (!v.retailer_id) return setErr('Choose a customer.')
    setBusy(true); setErr('')
    let ok = false
    if (k === 'payment' || mode === 'amount') {
      const paise = toPaise(v.amount)
      if (!(paise > 0)) { setBusy(false); return setErr('Enter an amount above 0.') }
      const row = { ...(entry ? { id: entry.id } : {}), retailer_id: v.retailer_id, kind: k, entry_date: v.entry_date, amount_paise: paise, note: v.note.trim() || null, status: k === 'order' ? v.status : 'delivered' }
      // An order that used to have items goes through save_order so the old items are cleared
      ok = k === 'order' && existing.length ? await saveOrder(row, []) : await saveEntry(row)
    } else {
      const used = lines.filter((l) => l.name || l.qty || l.rate)
      if (!used.length) { setBusy(false); return setErr('Add at least one product.') }
      for (const l of used) {
        if (!l.name) { setBusy(false); return setErr('Choose a product on every line.') }
        if (!(parseFloat(l.qty) > 0)) { setBusy(false); return setErr(`Enter a quantity for ${l.name}.`) }
        if (!(parseFloat(l.rate) > 0)) { setBusy(false); return setErr(`Enter a rate for ${l.name}.`) }
      }
      ok = await saveOrder(
        { ...(entry ? { id: entry.id } : {}), retailer_id: v.retailer_id, entry_date: v.entry_date, status: v.status, note: v.note.trim() || null, amount_paise: used.reduce((a, l) => a + lineTotal(l.qty, l.rate), 0) },
        used.map((l) => ({ product_id: l.product_id || null, product_name: l.name, unit: l.unit, quantity: parseFloat(l.qty), rate_paise: toPaise(l.rate) }))
      )
    }
    setBusy(false)
    if (ok) { localStorage.setItem('lastRetailer', v.retailer_id); onClose() }
  }
  async function remove() {
    if (!armed) return setArmed(true)
    if (await deleteEntry(entry.id)) onClose()
  }

  const sorted = [...retailers].sort((a, b) => a.name.localeCompare(b.name))
  return (
    <Modal title={`${entry ? 'Edit' : 'New'} ${k}`} onClose={onClose}>
      {!retailerId && !entry && (
        <>
          <label>Customer</label>
          <select value={v.retailer_id} onChange={set('retailer_id')}>
            {sorted.map((r) => <option key={r.id} value={r.id}>{r.name}{r.customer_type === 'individual' ? ' (individual)' : ''}</option>)}
          </select>
        </>
      )}
      <label>Date</label>
      <input type="date" value={v.entry_date} onChange={set('entry_date')} />

      {k === 'order' && (
        <div className="bar">
          <button className={`sm ${mode === 'items' ? 'on' : ''}`} onClick={() => setMode('items')}>Products (qty × rate)</button>
          <button className={`sm ${mode === 'amount' ? 'on' : ''}`} onClick={() => setMode('amount')}>Just an amount</button>
        </div>
      )}

      {k === 'order' && mode === 'items' ? (
        <>
          {!products.length && (
            <div className="card">
              <p className="sub" style={{ marginTop: 0 }}>No products yet. Add your cement brands and TMT rebars once, then pick them here.</p>
              <button className="sm p" onClick={seedProducts}>Add starter products</button>
            </div>
          )}
          {lines.map((l, idx) => {
            const known = products.some((p) => p.id === l.product_id)
            return (
              <div className="line" key={l.key}>
                <select value={known ? l.product_id : l.name ? '__kept' : ''} onChange={(e) => pickProduct(l.key, e.target.value)}>
                  <option value="">Choose product…</option>
                  {!known && l.name && <option value="__kept">{l.name}</option>}
                  {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                <div className="grid">
                  <div>
                    <label>Quantity ({unitLabel(l.unit, 2)})</label>
                    <input type="number" step="any" inputMode="decimal" value={l.qty} onChange={(e) => setLine(l.key, { qty: e.target.value })} />
                  </div>
                  <div>
                    <label>Rate per {l.unit} (₹)</label>
                    <input type="number" step="any" inputMode="decimal" value={l.rate} onChange={(e) => setLine(l.key, { rate: e.target.value })} />
                  </div>
                </div>
                <div className="bar" style={{ justifyContent: 'space-between', alignItems: 'center', margin: '6px 0 0' }}>
                  <span className="sub">Line total <b>{inr(lineTotal(l.qty, l.rate))}</b></span>
                  {lines.length > 1 && <button className="sm d" onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))}>Remove</button>}
                </div>
              </div>
            )
          })}
          <div className="bar">
            <button className="sm" onClick={() => setLines((ls) => [...ls, blank()])}>+ Add another product</button>
          </div>
          <div className="bar" style={{ justifyContent: 'space-between' }}>
            <span className="k" style={{ alignSelf: 'center' }}>Order total</span>
            <span className="big">{inr(total)}</span>
          </div>
        </>
      ) : (
        <>
          <label>Amount (₹)</label>
          <input type="number" step="any" inputMode="decimal" autoFocus value={v.amount} onChange={set('amount')} />
        </>
      )}

      {over && <p className="warn">⚠ This order takes {rr.name} over their credit limit of {inr(rr.credit_limit_paise)}.</p>}
      <label>Note (bill no., vehicle, payment mode…)</label>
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
        <button className="p" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
        <button onClick={onClose}>Cancel</button>
        {entry && <button className="d" onClick={remove}>{armed ? 'Tap again to confirm' : 'Delete'}</button>}
      </div>
      {err && <p className="err">{err}</p>}
    </Modal>
  )
}
