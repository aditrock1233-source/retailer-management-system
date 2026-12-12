import { balance, counts, entriesOf } from './calc.js'
import { inrPlain } from './money.js'
import { itemText, itemsOfEntry } from './items.js'

const pad = (n) => String(n).padStart(2, '0')
const ymd = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`
const lastDay = (y, m) => new Date(y, m, 0).getDate() // m is 1-based

// Ready-made periods. FY = Indian financial year (1 April to 31 March).
export function presetRange(key, now = new Date()) {
  const y = now.getFullYear(), m = now.getMonth() + 1
  if (key === 'month') return { from: ymd(y, m, 1), to: ymd(y, m, lastDay(y, m)) }
  if (key === 'last') {
    const pm = m === 1 ? 12 : m - 1, py = m === 1 ? y - 1 : y
    return { from: ymd(py, pm, 1), to: ymd(py, pm, lastDay(py, pm)) }
  }
  if (key === 'q') {
    let pm = m - 2, py = y
    if (pm < 1) { pm += 12; py-- }
    return { from: ymd(py, pm, 1), to: ymd(y, m, lastDay(y, m)) }
  }
  if (key === 'fy') {
    const sy = m >= 4 ? y : y - 1
    return { from: ymd(sy, 4, 1), to: ymd(sy + 1, 3, 31) }
  }
  return { from: '', to: '' } // all time
}

// Only delivered orders and payments count; pending orders are listed separately.
export function buildStatement(retailer, entries, from, to) {
  const opening = from ? balance(retailer, entries, from) : Number(retailer.opening_paise || 0)
  const mine = entriesOf(entries, retailer.id)
    .filter((e) => (!from || e.entry_date >= from) && (!to || e.entry_date <= to))
    .sort((a, b) => a.entry_date.localeCompare(b.entry_date) || (a.created_at || '').localeCompare(b.created_at || ''))
  let run = opening, orders = 0, payments = 0
  const rows = []
  for (const e of mine.filter(counts)) {
    if (e.kind === 'order') { run += e.amount_paise; orders += e.amount_paise } else { run -= e.amount_paise; payments += e.amount_paise }
    rows.push({ ...e, run })
  }
  const pending = mine.filter((e) => e.kind === 'order' && e.status === 'pending')
  return { opening, rows, orders, payments, closing: run, pending }
}

export const fmtDate = (d) =>
  d ? new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : ''

export function statementText({ business, retailer, st, from, to, items = [] }) {
  const L = [
    `*${business || 'Statement of account'}*`,
    `Statement for ${retailer.name}`,
    `Period: ${from ? fmtDate(from) : 'beginning'} to ${to ? fmtDate(to) : 'today'}`,
    '',
    `Opening balance: ${inrPlain(st.opening)}`,
    `Orders: ${inrPlain(st.orders)}`,
    `Payments: ${inrPlain(st.payments)}`,
    `*${st.closing < 0 ? 'Advance / credit' : 'Balance due'}: ${inrPlain(Math.abs(st.closing))}*`,
  ]
  const recent = st.rows.slice(-15)
  if (recent.length) {
    L.push('', 'Recent entries:')
    for (const e of recent) {
      L.push(`${fmtDate(e.entry_date)} · ${e.kind === 'order' ? 'Order' : 'Payment'} ${inrPlain(e.amount_paise)}${e.note ? ` (${e.note})` : ''}`)
      for (const i of itemsOfEntry(items, e.id)) L.push(`   ${itemText(i, inrPlain)}`)
    }
    if (st.rows.length > recent.length) L.push(`…and ${st.rows.length - recent.length} earlier entries`)
  }
  L.push('', 'Please check and let us know if anything differs.')
  return L.join('\n')
}
