import { inr } from '../lib/money.js'

// Shows how much of a retailer's credit limit is used. Renders nothing if no limit is set.
export default function CreditBar({ bal, limit }) {
  if (!(limit > 0)) return null
  const pct = Math.max(0, Math.round((bal / limit) * 100))
  const tone = pct >= 100 ? 'late' : pct >= 80 ? 'warn' : 'ok'
  return (
    <div style={{ marginTop: 8 }}>
      <div className="cbar"><i className={tone} style={{ width: Math.min(100, pct) + '%' }} /></div>
      <div className="sub">Credit used {pct}% of {inr(limit)}{pct >= 100 ? ' – over limit' : ''}</div>
    </div>
  )
}
