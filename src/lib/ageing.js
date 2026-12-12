import { balance, counts, entriesOf } from './calc.js'
import { today } from './dates.js'

const days = (a, b) => Math.floor((new Date(b) - new Date(a)) / 86400000)

// How long has this retailer been sitting on dues? null if they owe nothing.
export function ageing(retailer, entries) {
  if (balance(retailer, entries) <= 0) return null
  const es = entriesOf(entries, retailer.id).filter(counts)
  const lastPay = es.filter((e) => e.kind === 'payment').map((e) => e.entry_date).sort().pop()
  const firstOrder = es.filter((e) => e.kind === 'order').map((e) => e.entry_date).sort()[0]
  const since = lastPay || firstOrder
  if (!since) return { days: null, tone: 'ok', since: '' }
  const d = Math.max(0, days(since, today()))
  return { days: d, tone: d >= 60 ? 'late' : d >= 30 ? 'warn' : 'ok', since: lastPay ? 'last payment' : 'first order' }
}
