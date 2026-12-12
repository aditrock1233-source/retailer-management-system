import { describe, it, expect } from 'vitest'
import { lastRateFor, lineTotal, productSales, unitLabel } from './items.js'

const entry = (id, retailer_id, entry_date, status = 'delivered') => ({ id, retailer_id, kind: 'order', status, entry_date, created_at: entry_date })
const item = (entry_id, product_id, name, unit, quantity, rate_paise) => ({ id: entry_id + name, entry_id, product_id, product_name: name, unit, quantity, rate_paise, amount_paise: Math.round(quantity * rate_paise) })

describe('items', () => {
  it('line totals handle decimals', () => {
    expect(lineTotal('100', '380')).toBe(3800000)
    expect(lineTotal('1250.5', '64.5')).toBe(8065725)
    expect(lineTotal('', '10')).toBe(0)
  })
  it('unit labels', () => {
    expect(unitLabel('bag', 1)).toBe('bag')
    expect(unitLabel('bag', 50)).toBe('bags')
    expect(unitLabel('kg', 50)).toBe('kg')
  })
  const entries = [entry('e1', 'r1', '2026-12-01'), entry('e2', 'r1', '2026-12-05'), entry('e3', 'r2', '2026-12-06'), entry('e4', 'r1', '2026-12-07', 'cancelled')]
  const items = [
    item('e1', 'p1', 'Ultratech PPC', 'bag', 100, 38000), item('e2', 'p1', 'Ultratech PPC', 'bag', 50, 38500),
    item('e3', 'p1', 'Ultratech PPC', 'bag', 10, 39000), item('e3', 'p4', 'TMT Rebars', 'kg', 1000, 6400),
    item('e4', 'p1', 'Ultratech PPC', 'bag', 999, 1),
  ]
  it('uses the latest rate for the same customer and product', () => {
    expect(lastRateFor(entries, items, 'r1', 'p1')).toBe(38500) // the cancelled order (rate 1) is ignored
  })
  it('sales per product ignore cancelled orders', () => {
    const s = productSales(entries, items, '2026-12')
    const ppc = s.find((x) => x.name === 'Ultratech PPC')
    expect(ppc.qty).toBe(160) // 100 + 50 + 10, not the cancelled 999
    expect(s.find((x) => x.name === 'TMT Rebars').qty).toBe(1000)
  })
})
