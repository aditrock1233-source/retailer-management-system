import { useState } from 'react'
import { useLedger } from '../ledger.jsx'
import { monthSummary } from '../lib/calc.js'
import { inr } from '../lib/money.js'
import { thisMonth } from '../lib/dates.js'
import { productSales, unitLabel } from '../lib/items.js'

export default function Monthly() {
  const { retailers, entries, items } = useLedger()
  const [m, setM] = useState(thisMonth())
  const sold = productSales(entries, items, m)
  const rows = retailers.map((r) => ({ r, ...monthSummary(r, entries, m) }))
  const T = (k) => rows.reduce((a, x) => a + x[k], 0)
  const tone = (n) => (n > 0 ? 'red' : n < 0 ? 'grn' : '')
  return (
    <>
      <h1>Monthly report</h1>
      <label>Month</label>
      <input type="month" value={m} onChange={(e) => e.target.value && setM(e.target.value)} />
      <div className="card tw" style={{ marginTop: 12 }}>
        <table>
          <thead><tr><th>Retailer</th><th>Opening</th><th>Orders</th><th>Paid</th><th>Closing</th></tr></thead>
          <tbody>
            {rows.map((x) => (
              <tr key={x.r.id}><td>{x.r.name}</td><td>{inr(x.opening)}</td><td>{inr(x.orders)}</td><td>{inr(x.payments)}</td><td className={tone(x.closing)}>{inr(x.closing)}</td></tr>
            ))}
          </tbody>
          <tfoot><tr><td>Total</td><td>{inr(T('opening'))}</td><td>{inr(T('orders'))}</td><td>{inr(T('payments'))}</td><td>{inr(T('closing'))}</td></tr></tfoot>
        </table>
      </div>
      {sold.length > 0 && (
        <div className="card tw">
          <div className="k">Sold this month, by product</div>
          <table>
            <thead><tr><th>Product</th><th>Quantity</th><th>Average rate</th><th>Amount</th></tr></thead>
            <tbody>
              {sold.map((x) => (
                <tr key={x.name + x.unit}><td>{x.name}</td><td>{x.qty} {unitLabel(x.unit, x.qty)}</td><td>{inr(Math.round(x.amount / x.qty))} / {x.unit}</td><td>{inr(x.amount)}</td></tr>
              ))}
            </tbody>
          </table>
          <p className="sub">Delivered orders with products only. Orders entered as just an amount are not included.</p>
        </div>
      )}
    </>
  )
}
