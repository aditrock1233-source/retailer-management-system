// Pure ledger maths. Balances are always computed from entries, never stored.
// Only payments and delivered orders affect the balance.
export const counts = (e) => e.kind === 'payment' || e.status === 'delivered'
export const signed = (e) => (e.kind === 'order' ? e.amount_paise : -e.amount_paise)
export const entriesOf = (entries, rid) => entries.filter((e) => e.retailer_id === rid)

const sum = (list) => list.reduce((a, e) => a + e.amount_paise, 0)

export function balance(retailer, entries, before) {
  return (
    Number(retailer.opening_paise || 0) +
    entriesOf(entries, retailer.id)
      .filter((e) => counts(e) && (!before || e.entry_date < before))
      .reduce((a, e) => a + signed(e), 0)
  )
}

export function monthSummary(retailer, entries, month) {
  const es = entriesOf(entries, retailer.id).filter((e) => counts(e) && e.entry_date.slice(0, 7) === month)
  const orders = sum(es.filter((e) => e.kind === 'order'))
  const payments = sum(es.filter((e) => e.kind === 'payment'))
  const opening = balance(retailer, entries, month + '-01')
  return { opening, orders, payments, closing: opening + orders - payments }
}

export const totalRemaining = (retailers, entries) => retailers.reduce((a, r) => a + balance(r, entries), 0)

export const lastPayment = (retailer, entries) =>
  entriesOf(entries, retailer.id).filter((e) => e.kind === 'payment').map((e) => e.entry_date).sort().pop()

// ['2026-07', ..., '2026-12'] oldest first
export function monthKeys(n, now = new Date()) {
  const out = []
  let y = now.getFullYear(), m = now.getMonth()
  for (let i = 0; i < n; i++) {
    out.unshift(`${y}-${String(m + 1).padStart(2, '0')}`)
    if (--m < 0) { m = 11; y-- }
  }
  return out
}

export function monthsSinceFirstEntry(retailer, entries, now = new Date()) {
  const first = entriesOf(entries, retailer.id).map((e) => e.entry_date.slice(0, 7)).sort()[0]
  if (!first) return 2
  const span = (now.getFullYear() - +first.slice(0, 4)) * 12 + now.getMonth() + 1 - +first.slice(5)
  return Math.min(60, Math.max(2, span + 1))
}
