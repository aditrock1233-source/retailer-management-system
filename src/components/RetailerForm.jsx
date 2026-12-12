import { useState } from 'react'
import Modal from './Modal.jsx'
import { useLedger } from '../ledger.jsx'
import { toPaise } from '../lib/money.js'

export default function RetailerForm({ retailer, defaultType, onClose, onDeleted }) {
  const { saveRetailer, deleteRetailer } = useLedger()
  const r = retailer || {}
  const [v, setV] = useState({
    name: r.name || '', customer_type: r.customer_type || defaultType || 'retailer', contact_person: r.contact_person || '', phone: r.phone || '',
    whatsapp: r.whatsapp || '', area: r.area || '', address: r.address || '',
    opening: r.opening_paise ? String(r.opening_paise / 100) : '',
    credit: r.credit_limit_paise ? String(r.credit_limit_paise / 100) : '',
  })
  const [err, setErr] = useState('')
  const [armed, setArmed] = useState(false)
  const field = (k, label, props = {}) => (
    <>
      <label>{label}</label>
      <input value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} {...props} />
    </>
  )

  async function save() {
    if (!v.name.trim()) return setErr('Enter a name.')
    const { opening, credit, ...rest } = v
    const ok = await saveRetailer({
      ...(r.id ? { id: r.id } : {}), ...rest, name: v.name.trim(),
      opening_paise: opening ? toPaise(opening) : 0,
      credit_limit_paise: credit ? toPaise(credit) : 0,
    })
    if (ok) onClose()
  }
  async function remove() {
    if (!armed) return setArmed(true)
    if (await deleteRetailer(r.id)) { onClose(); onDeleted?.() }
  }

  return (
    <Modal title={r.id ? 'Edit customer' : 'New customer'} onClose={onClose}>
      {field('name', 'Name (shop or person)')}
      <label>Type</label>
      <select value={v.customer_type} onChange={(e) => setV({ ...v, customer_type: e.target.value })}>
        <option value="retailer">Retailer / shop</option>
        <option value="individual">Individual customer</option>
      </select>
      {field('contact_person', 'Contact person')}
      {field('phone', 'Phone', { type: 'tel', inputMode: 'tel' })}
      {field('whatsapp', 'WhatsApp number (if different)', { type: 'tel', inputMode: 'tel' })}
      {field('area', 'Area')}
      {field('address', 'Address')}
      {field('opening', 'Opening balance owed to you (₹)', { type: 'number', step: 'any', inputMode: 'decimal' })}
      {field('credit', 'Credit limit (₹, optional)', { type: 'number', step: 'any', inputMode: 'decimal' })}
      <div className="bar">
        <button className="p" onClick={save}>Save</button>
        <button onClick={onClose}>Cancel</button>
        {r.id && <button className="d" onClick={remove}>{armed ? 'Tap again to confirm' : 'Delete retailer'}</button>}
      </div>
      {err && <p className="err">{err}</p>}
    </Modal>
  )
}
