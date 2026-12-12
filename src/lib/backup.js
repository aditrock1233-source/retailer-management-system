import { balance } from './calc.js'
import { itemText } from './items.js'
import { inrPlain } from './money.js'

export const APP = 'retailer-ledger'
export const VERSION = 2 // v1 backups (no products or items) can still be restored

const RET_COLS = ['id', 'name', 'customer_type', 'contact_person', 'phone', 'whatsapp', 'area', 'address', 'opening_paise', 'credit_limit_paise', 'archived', 'created_at']
const ENT_COLS = ['id', 'retailer_id', 'kind', 'status', 'entry_date', 'amount_paise', 'note', 'created_at']
const PROD_COLS = ['id', 'name', 'unit', 'default_rate_paise', 'sort', 'created_at']
const ITEM_COLS = ['id', 'entry_id', 'product_id', 'product_name', 'unit', 'quantity', 'rate_paise', 'amount_paise', 'created_at']
const pick = (o, cols) => Object.fromEntries(cols.filter((c) => o[c] !== undefined).map((c) => [c, o[c]]))

export function buildBackup(retailers, entries, products = [], items = [], now = new Date()) {
  return {
    app: APP, version: VERSION, exportedAt: now.toISOString(),
    retailers: retailers.map((r) => pick(r, RET_COLS)),
    entries: entries.map((e) => pick(e, ENT_COLS)),
    products: products.map((p) => pick(p, PROD_COLS)),
    items: items.map((i) => pick(i, ITEM_COLS)),
  }
}

// Checks a backup file before anything is written. Returns { error } or { data }.
export function parseBackup(text) {
  let d
  try { d = JSON.parse(text) } catch { return { error: 'This file is not valid JSON.' } }
  if (!d || d.app !== APP) return { error: 'This is not a Retailer Ledger backup file.' }
  if (![1, 2].includes(d.version)) return { error: `Unsupported backup version: ${d.version}.` }
  if (!Array.isArray(d.retailers) || !Array.isArray(d.entries)) return { error: 'The backup is missing its customers or entries.' }
  const products = d.products ?? [], items = d.items ?? []
  if (!Array.isArray(products) || !Array.isArray(items)) return { error: 'The backup has invalid products or items.' }

  const ids = new Set()
  for (const [i, r] of d.retailers.entries()) {
    if (!r || typeof r.id !== 'string' || !r.id || typeof r.name !== 'string' || !r.name.trim()) return { error: `Customer #${i + 1} is invalid.` }
    if (!Number.isInteger(r.opening_paise ?? 0)) return { error: `Customer “${r.name}” has an invalid opening balance.` }
    ids.add(r.id)
  }
  const entryIds = new Set()
  for (const [i, e] of d.entries.entries()) {
    const bad = (why) => ({ error: `Entry #${i + 1} is invalid (${why}).` })
    if (!e || typeof e.id !== 'string' || !e.id) return bad('no id')
    if (!ids.has(e.retailer_id)) return bad('unknown customer')
    if (!['order', 'payment'].includes(e.kind)) return bad('type')
    if (!['pending', 'delivered', 'cancelled'].includes(e.status ?? 'delivered')) return bad('status')
    if (typeof e.entry_date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(e.entry_date)) return bad('date')
    if (!Number.isInteger(e.amount_paise) || e.amount_paise <= 0) return bad('amount')
    entryIds.add(e.id)
  }
  const prodIds = new Set()
  for (const [i, p] of products.entries()) {
    if (!p || typeof p.id !== 'string' || !p.id || typeof p.name !== 'string' || !p.name.trim()) return { error: `Product #${i + 1} is invalid.` }
    if (!['bag', 'kg', 'tonne', 'piece'].includes(p.unit)) return { error: `Product “${p.name}” has an invalid unit.` }
    prodIds.add(p.id)
  }
  for (const [i, it] of items.entries()) {
    const bad = (why) => ({ error: `Order item #${i + 1} is invalid (${why}).` })
    if (!it || typeof it.id !== 'string' || !it.id) return bad('no id')
    if (!entryIds.has(it.entry_id)) return bad('unknown order')
    if (typeof it.product_name !== 'string' || !it.product_name) return bad('no product name')
    if (!(Number(it.quantity) > 0)) return bad('quantity')
    if (!Number.isInteger(it.rate_paise) || it.rate_paise < 0 || !Number.isInteger(it.amount_paise) || it.amount_paise < 0) return bad('rate or amount')
  }
  return {
    data: {
      exportedAt: d.exportedAt,
      retailers: d.retailers.map((r) => pick(r, RET_COLS)),
      entries: d.entries.map((e) => pick(e, ENT_COLS)),
      products: products.map((p) => pick(p, PROD_COLS)),
      // names are stored on each item, so a missing product just becomes "no link"
      items: items.map((i) => ({ ...pick(i, ITEM_COLS), product_id: prodIds.has(i.product_id) ? i.product_id : null })),
    },
  }
}

// ---- CSV (opens cleanly in Excel / Google Sheets) ----
const cell = (v) => {
  let s = v == null ? '' : String(v)
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = "'" + s // stop spreadsheet formulas in text
  return /[",\n\r]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s
}
export const toCsv = (cols, rows) =>
  '\uFEFF' + [cols.map((c) => c.h).join(','), ...rows.map((r) => cols.map((c) => cell(c.v(r))).join(','))].join('\r\n')

const rupees = (p) => Number(p || 0) / 100

export const retailersCsv = (retailers, entries) =>
  toCsv([
    { h: 'Name', v: (r) => r.name }, { h: 'Type', v: (r) => (r.customer_type === 'individual' ? 'Individual' : 'Retailer') },
    { h: 'Contact person', v: (r) => r.contact_person },
    { h: 'Phone', v: (r) => r.phone }, { h: 'WhatsApp', v: (r) => r.whatsapp },
    { h: 'Area', v: (r) => r.area }, { h: 'Address', v: (r) => r.address },
    { h: 'Opening balance (₹)', v: (r) => rupees(r.opening_paise) },
    { h: 'Credit limit (₹)', v: (r) => rupees(r.credit_limit_paise) },
    { h: 'Remaining payment (₹)', v: (r) => rupees(balance(r, entries)) },
  ], retailers)

export function entriesCsv(retailers, entries, items = []) {
  const name = Object.fromEntries(retailers.map((r) => [r.id, r.name]))
  const text = (e) => items.filter((i) => i.entry_id === e.id).map((i) => itemText(i, inrPlain)).join('; ')
  return toCsv([
    { h: 'Date', v: (e) => e.entry_date }, { h: 'Customer', v: (e) => name[e.retailer_id] || '' },
    { h: 'Type', v: (e) => e.kind }, { h: 'Status', v: (e) => e.status },
    { h: 'Amount (₹)', v: (e) => rupees(e.amount_paise) }, { h: 'Items', v: text }, { h: 'Note', v: (e) => e.note },
  ], [...entries].sort((a, b) => a.entry_date.localeCompare(b.entry_date)))
}

// One row per product line, handy for "how many bags did I sell" in a spreadsheet
export function itemsCsv(retailers, entries, items) {
  const name = Object.fromEntries(retailers.map((r) => [r.id, r.name]))
  const byId = Object.fromEntries(entries.map((e) => [e.id, e]))
  const rows = items.filter((i) => byId[i.entry_id]).map((i) => ({ ...i, e: byId[i.entry_id] }))
    .sort((a, b) => a.e.entry_date.localeCompare(b.e.entry_date))
  return toCsv([
    { h: 'Date', v: (x) => x.e.entry_date }, { h: 'Customer', v: (x) => name[x.e.retailer_id] || '' },
    { h: 'Order status', v: (x) => x.e.status }, { h: 'Product', v: (x) => x.product_name },
    { h: 'Quantity', v: (x) => Number(x.quantity) }, { h: 'Unit', v: (x) => x.unit },
    { h: 'Rate (₹)', v: (x) => rupees(x.rate_paise) }, { h: 'Amount (₹)', v: (x) => rupees(x.amount_paise) },
  ], rows)
}

export function download(filename, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url; a.download = filename
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
