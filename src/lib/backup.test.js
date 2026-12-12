import { describe, it, expect } from 'vitest'
import { buildBackup, entriesCsv, parseBackup, toCsv } from './backup.js'

const r = { id: 'r1', user_id: 'u1', name: 'Sharma', opening_paise: 0, customer_type: 'retailer' }
const e = { id: 'e1', user_id: 'u1', retailer_id: 'r1', kind: 'order', status: 'delivered', entry_date: '2026-12-01', amount_paise: 3800000, note: null }
const p = { id: 'p1', user_id: 'u1', name: 'Ultratech PPC', unit: 'bag', default_rate_paise: 38000, sort: 1 }
const line = { id: 'i1', user_id: 'u1', entry_id: 'e1', product_id: 'p1', product_name: 'Ultratech PPC', unit: 'bag', quantity: 100, rate_paise: 38000, amount_paise: 3800000 }

describe('backup', () => {
  it('round-trips with products and items, and drops user_id', () => {
    const { data, error } = parseBackup(JSON.stringify(buildBackup([r], [e], [p], [line])))
    expect(error).toBeUndefined()
    expect(data.retailers[0].user_id).toBeUndefined()
    expect(data.products).toHaveLength(1)
    expect(data.items[0].product_id).toBe('p1')
  })
  it('still reads old v1 backups', () => {
    const v1 = { app: 'retailer-ledger', version: 1, retailers: [r], entries: [e] }
    const { data, error } = parseBackup(JSON.stringify(v1))
    expect(error).toBeUndefined()
    expect(data.items).toEqual([])
  })
  it('unlinks items whose product is not in the file', () => {
    const { data } = parseBackup(JSON.stringify(buildBackup([r], [e], [], [line])))
    expect(data.items[0].product_id).toBeNull()
    expect(data.items[0].product_name).toBe('Ultratech PPC')
  })
  it('rejects bad files', () => {
    expect(parseBackup('nope').error).toMatch(/JSON/)
    expect(parseBackup('{"app":"other"}').error).toMatch(/not a Retailer Ledger/)
    expect(parseBackup(JSON.stringify(buildBackup([r], [{ ...e, amount_paise: -5 }]))).error).toMatch(/amount/)
    expect(parseBackup(JSON.stringify(buildBackup([r], [{ ...e, retailer_id: 'zzz' }]))).error).toMatch(/unknown customer/)
    expect(parseBackup(JSON.stringify(buildBackup([r], [e], [p], [{ ...line, quantity: 0 }]))).error).toMatch(/quantity/)
    expect(parseBackup(JSON.stringify(buildBackup([r], [e], [p], [{ ...line, entry_id: 'nope' }]))).error).toMatch(/unknown order/)
  })
  it('escapes csv and blocks formulas', () => {
    const csv = toCsv([{ h: 'A', v: (x) => x.a }], [{ a: 'x,"y"' }, { a: '=SUM(1)' }, { a: 12.5 }])
    expect(csv).toContain('"x,""y"""')
    expect(csv).toContain("'=SUM(1)")
    expect(csv).toContain('12.5')
  })
  it('entries csv lists the products on an order', () => {
    expect(entriesCsv([r], [e], [line])).toContain('100 bags Ultratech PPC @ ₹380')
  })
})
