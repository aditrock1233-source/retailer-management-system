import { describe, it, expect } from 'vitest'
import { buildStatement, presetRange } from './statement.js'

const r = { id: 'r1', opening_paise: 100000 }
const e = (kind, amount_paise, entry_date, status = 'delivered') => ({ id: Math.random() + '', retailer_id: 'r1', kind, amount_paise, entry_date, status })

describe('statement', () => {
  const entries = [
    e('order', 500000, '2026-11-05'), e('payment', 200000, '2026-11-20'),
    e('order', 300000, '2026-12-02'), e('payment', 100000, '2026-12-10'),
    e('order', 999900, '2026-12-11', 'pending'),
  ]
  it('opening carries earlier months, closing matches the ledger', () => {
    const s = buildStatement(r, entries, '2026-12-01', '2026-12-31')
    expect(s.opening).toBe(100000 + 500000 - 200000)
    expect(s.orders).toBe(300000)
    expect(s.payments).toBe(100000)
    expect(s.closing).toBe(s.opening + 300000 - 100000)
    expect(s.rows).toHaveLength(2)
    expect(s.pending).toHaveLength(1) // listed separately, not counted
  })
  it('all time starts from the opening balance', () => {
    const s = buildStatement(r, entries, '', '')
    expect(s.opening).toBe(100000)
    expect(s.closing).toBe(100000 + 500000 - 200000 + 300000 - 100000)
  })
  it('period presets', () => {
    expect(presetRange('fy', new Date(2026, 11, 12))).toEqual({ from: '2026-04-01', to: '2027-03-31' })
    expect(presetRange('fy', new Date(2027, 1, 3))).toEqual({ from: '2026-04-01', to: '2027-03-31' })
    expect(presetRange('last', new Date(2027, 0, 5))).toEqual({ from: '2026-12-01', to: '2026-12-31' })
    expect(presetRange('q', new Date(2026, 0, 20))).toEqual({ from: '2025-11-01', to: '2026-01-31' })
  })
})
