import { describe, it, expect } from 'vitest'
import { buildBackup, parseBackup, toCsv } from './backup.js'

const r = { id: 'r1', user_id: 'u1', name: 'Sharma', opening_paise: 0 }
const e = { id: 'e1', user_id: 'u1', retailer_id: 'r1', kind: 'order', status: 'delivered', entry_date: '2026-12-01', amount_paise: 50000, note: null }

describe('backup', () => {
  it('round-trips and drops user_id', () => {
    const { data, error } = parseBackup(JSON.stringify(buildBackup([r], [e])))
    expect(error).toBeUndefined()
    expect(data.retailers[0].user_id).toBeUndefined()
    expect(data.entries).toHaveLength(1)
  })
  it('rejects bad files', () => {
    expect(parseBackup('nope').error).toMatch(/JSON/)
    expect(parseBackup('{"app":"other"}').error).toMatch(/not a Retailer Ledger/)
    const bad = buildBackup([r], [{ ...e, amount_paise: -5 }])
    expect(parseBackup(JSON.stringify(bad)).error).toMatch(/amount/)
    const orphan = buildBackup([r], [{ ...e, retailer_id: 'zzz' }])
    expect(parseBackup(JSON.stringify(orphan)).error).toMatch(/unknown retailer/)
  })
  it('escapes csv and blocks formulas', () => {
    const csv = toCsv([{ h: 'A', v: (x) => x.a }], [{ a: 'x,"y"' }, { a: '=SUM(1)' }, { a: 12.5 }])
    expect(csv).toContain('"x,""y"""')
    expect(csv).toContain("'=SUM(1)")
    expect(csv).toContain('12.5')
  })
})
