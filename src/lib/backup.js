import { balance } from './calc.js'

export const APP = 'retailer-ledger'
export const VERSION = 1

const RET_COLS = ['id', 'name', 'contact_person', 'phone', 'whatsapp', 'area', 'address', 'opening_paise', 'credit_limit_paise', 'archived', 'created_at']
const ENT_COLS = ['id', 'retailer_id', 'kind', 'status', 'entry_date', 'amount_paise', 'note', 'created_at']
const pick = (o, cols) => Object.fromEntries(cols.filter((c) => o[c] !== undefined).map((c) => [c, o[c]]))

export function buildBackup(retailers, entries, now = new Date()) {
  return {
    app: APP, version: VERSION, exportedAt: now.toISOString(),
    retailers: retailers.map((r) => pick(r, RET_COLS)),
    entries: entries.map((e) => pick(e, ENT_COLS)),
  }
}

// Checks a backup file before anything is written. Returns { error } or { data }.
export function parseBackup(text) {
  let d
  try { d = JSON.parse(text) } catch { return { error: 'This file is not valid JSON.' } }
  if (!d || d.app !== APP) return { error: 'This is not a Retailer Ledger backup file.' }
  if (d.version !== VERSION) return { error: `Unsupported backup version: ${d.version}.` }
  if (!Array.isArray(d.retailers) || !Array.isArray(d.entries)) return { error: 'The backup is missing its retailers or entries.' }
  const ids = new Set()
  for (const [i, r] of d.retailers.entries()) {
    if (!r || typeof r.id !== 'string' || !r.id || typeof r.name !== 'string' || !r.name.trim()) return { error: `Retailer #${i + 1} is invalid.` }
    if (!Number.isInteger(r.opening_paise ?? 0)) return { error: `Retailer “${r.name}” has an invalid opening balance.` }
    ids.add(r.id)
  }
  for (const [i, e] of d.entries.entries()) {
    const bad = (why) => ({ error: `Entry #${i + 1} is invalid (${why}).` })
    if (!e || typeof e.id !== 'string' || !e.id) return bad('no id')
    if (!ids.has(e.retailer_id)) return bad('unknown retailer')
    if (!['order', 'payment'].includes(e.kind)) return bad('type')
    if (!['pending', 'delivered', 'cancelled'].includes(e.status ?? 'delivered')) return bad('status')
    if (typeof e.entry_date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(e.entry_date)) return bad('date')
    if (!Number.isInteger(e.amount_paise) || e.amount_paise <= 0) return bad('amount')
  }
  return {
    data: {
      exportedAt: d.exportedAt,
      retailers: d.retailers.map((r) => pick(r, RET_COLS)),
      entries: d.entries.map((e) => pick(e, ENT_COLS)),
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
    { h: 'Name', v: (r) => r.name }, { h: 'Contact person', v: (r) => r.contact_person },
    { h: 'Phone', v: (r) => r.phone }, { h: 'WhatsApp', v: (r) => r.whatsapp },
    { h: 'Area', v: (r) => r.area }, { h: 'Address', v: (r) => r.address },
    { h: 'Opening balance (₹)', v: (r) => rupees(r.opening_paise) },
    { h: 'Credit limit (₹)', v: (r) => rupees(r.credit_limit_paise) },
    { h: 'Remaining payment (₹)', v: (r) => rupees(balance(r, entries)) },
  ], retailers)

export function entriesCsv(retailers, entries) {
  const name = Object.fromEntries(retailers.map((r) => [r.id, r.name]))
  return toCsv([
    { h: 'Date', v: (e) => e.entry_date }, { h: 'Retailer', v: (e) => name[e.retailer_id] || '' },
    { h: 'Type', v: (e) => e.kind }, { h: 'Status', v: (e) => e.status },
    { h: 'Amount (₹)', v: (e) => rupees(e.amount_paise) }, { h: 'Note', v: (e) => e.note },
  ], [...entries].sort((a, b) => a.entry_date.localeCompare(b.entry_date)))
}

export function download(filename, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url; a.download = filename
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
