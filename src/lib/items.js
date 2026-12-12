import { inr } from './money.js'

export const UNITS = [['bag', 'Bag'], ['kg', 'Kilogram (kg)'], ['tonne', 'Tonne'], ['piece', 'Piece']]
export const STARTER_PRODUCTS = [
  { name: 'Ultratech PPC', unit: 'bag', sort: 1 },
  { name: 'Ultratech Super+', unit: 'bag', sort: 2 },
  { name: 'Ultratech Weather+', unit: 'bag', sort: 3 },
  { name: 'TMT Rebars', unit: 'kg', sort: 4 },
]

export function unitLabel(unit, qty = 2) {
  const one = Number(qty) === 1
  if (unit === 'bag') return one ? 'bag' : 'bags'
  if (unit === 'tonne') return one ? 'tonne' : 'tonnes'
  if (unit === 'piece') return one ? 'piece' : 'pieces'
  return unit
}

// quantity (any decimal) x rate in rupees -> paise
export const lineTotal = (qty, rate) => Math.round((parseFloat(qty) || 0) * (Math.round(parseFloat(rate) * 100) || 0))

export const itemsOfEntry = (items, entryId) => items.filter((i) => i.entry_id === entryId)

// "100 bags Ultratech PPC @ ₹380"
export const itemText = (i, fmt = inr) => `${Number(i.quantity)} ${unitLabel(i.unit, i.quantity)} ${i.product_name} @ ${fmt(i.rate_paise)}`

// The rate this customer paid last time for this product (so the form can pre-fill it)
export function lastRateFor(entries, items, retailerId, productId) {
  const byId = Object.fromEntries(entries.map((e) => [e.id, e]))
  let best = null
  for (const i of items) {
    if (i.product_id !== productId) continue
    const e = byId[i.entry_id]
    if (!e || e.retailer_id !== retailerId || e.status === 'cancelled') continue
    const key = e.entry_date + (e.created_at || '')
    if (!best || key > best.key) best = { key, rate: i.rate_paise }
  }
  return best ? best.rate : null
}

// Quantity and value sold per product in a month (delivered orders only)
export function productSales(entries, items, month) {
  const ok = new Set(entries.filter((e) => e.kind === 'order' && e.status === 'delivered' && e.entry_date.slice(0, 7) === month).map((e) => e.id))
  const out = {}
  for (const i of items) {
    if (!ok.has(i.entry_id)) continue
    const o = (out[i.product_name + '|' + i.unit] ||= { name: i.product_name, unit: i.unit, qty: 0, amount: 0 })
    o.qty += Number(i.quantity)
    o.amount += i.amount_paise
  }
  return Object.values(out).map((o) => ({ ...o, qty: Math.round(o.qty * 1000) / 1000 })).sort((a, b) => b.amount - a.amount)
}
