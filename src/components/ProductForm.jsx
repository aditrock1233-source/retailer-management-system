import { useState } from 'react'
import Modal from './Modal.jsx'
import { useLedger } from '../ledger.jsx'
import { toPaise } from '../lib/money.js'
import { UNITS } from '../lib/items.js'

export default function ProductForm({ product, onClose }) {
  const { products, saveProduct, deleteProduct } = useLedger()
  const p = product || {}
  const [v, setV] = useState({ name: p.name || '', unit: p.unit || 'bag', rate: p.default_rate_paise ? String(p.default_rate_paise / 100) : '' })
  const [err, setErr] = useState('')
  const [armed, setArmed] = useState(false)

  async function save() {
    if (!v.name.trim()) return setErr('Enter a product name.')
    const sort = p.id ? p.sort : Math.max(0, ...products.map((x) => x.sort || 0)) + 1
    const ok = await saveProduct({ ...(p.id ? { id: p.id } : {}), name: v.name.trim(), unit: v.unit, default_rate_paise: v.rate ? toPaise(v.rate) : 0, sort })
    if (ok) onClose()
  }
  async function remove() {
    if (!armed) return setArmed(true)
    if (await deleteProduct(p.id)) onClose()
  }

  return (
    <Modal title={p.id ? 'Edit product' : 'New product'} onClose={onClose}>
      <label>Name</label>
      <input value={v.name} placeholder="e.g. Ultratech PPC or TMT 12mm" onChange={(e) => setV({ ...v, name: e.target.value })} />
      <label>Sold by</label>
      <select value={v.unit} onChange={(e) => setV({ ...v, unit: e.target.value })}>
        {UNITS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
      </select>
      <label>Usual rate per unit (₹, optional)</label>
      <input type="number" step="any" inputMode="decimal" value={v.rate} onChange={(e) => setV({ ...v, rate: e.target.value })} />
      <p className="sub">The rate is only a starting point. You can change it on each order, and the app remembers what each customer paid last time.</p>
      <div className="bar">
        <button className="p" onClick={save}>Save</button>
        <button onClick={onClose}>Cancel</button>
        {p.id && <button className="d" onClick={remove}>{armed ? 'Tap again to confirm' : 'Delete'}</button>}
      </div>
      {err && <p className="err">{err}</p>}
    </Modal>
  )
}
