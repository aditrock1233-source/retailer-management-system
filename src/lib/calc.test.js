import { describe, it, expect } from 'vitest'
import { balance, monthSummary, monthKeys } from './calc.js'

const r = { id: 'r1', opening_paise: 100000 } // ₹1,000 opening
const e = (kind, amount_paise, entry_date, status = 'delivered') => ({ retailer_id: 'r1', kind, amount_paise, entry_date, status })

describe('ledger maths', () => {
  const entries = [
    e('order', 500000, '2026-11-05'),
    e('payment', 200000, '2026-11-20'),
    e('order', 300000, '2026-12-02'),
    e('order', 999900, '2026-12-03', 'pending'),   // ignored until delivered
    e('order', 111100, '2026-12-04', 'cancelled'), // ignored
  ]
  it('balance = opening + delivered orders - payments', () => {
    expect(balance(r, entries)).toBe(100000 + 500000 - 200000 + 300000)
  })
  it('month opening equals previous month closing', () => {
    const nov = monthSummary(r, entries, '2026-11')
    const dec = monthSummary(r, entries, '2026-12')
    expect(nov.closing).toBe(400000)
    expect(dec.opening).toBe(nov.closing)
    expect(dec.orders).toBe(300000)
  })
  it('lists months oldest first', () => {
    expect(monthKeys(3, new Date(2026, 0, 15))).toEqual(['2025-11', '2025-12', '2026-01'])
  })
})
