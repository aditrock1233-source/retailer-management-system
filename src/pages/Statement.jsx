import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useLedger } from '../ledger.jsx'
import { useSettings } from '../settings.jsx'
import { buildStatement, fmtDate, presetRange, statementText } from '../lib/statement.js'
import { inrPlain } from '../lib/money.js'
import { waHref } from '../lib/contact.js'
import { itemText, itemsOfEntry } from '../lib/items.js'

const PRESETS = [['month', 'This month'], ['last', 'Last month'], ['q', 'Last 3 months'], ['fy', 'This financial year'], ['all', 'All time']]

// A statement is a document you hand to the retailer, so it always shows real amounts.
export default function Statement() {
  const { id } = useParams()
  const nav = useNavigate()
  const { retailers, entries, items } = useLedger()
  const s = useSettings()
  const [preset, setPreset] = useState('month')
  const [range, setRange] = useState(presetRange('month'))
  const [note, setNote] = useState('')
  const r = retailers.find((x) => x.id === id)

  useEffect(() => {
    if (!r) return
    const old = document.title
    document.title = `Statement - ${r.name}` // becomes the default PDF file name
    return () => { document.title = old }
  }, [r?.name])

  if (!r) return <p className="msg">Retailer not found. <Link to="/">Back</Link></p>

  const { from, to } = range
  const st = buildStatement(r, entries, from, to)
  const text = statementText({ business: s.business, retailer: r, st, from, to, items })
  const choose = (k) => { setPreset(k); setRange(presetRange(k)) }
  const custom = (patch) => { setPreset('custom'); setRange({ ...range, ...patch }) }
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setNote('Copied. Paste it into any chat.') } catch { setNote('Could not copy on this browser.') }
  }

  return (
    <>
      <div className="no-print">
        <div className="bar"><button onClick={() => nav(`/retailer/${r.id}`)}>← Back</button></div>
        <h1>Statement · {r.name}</h1>
        <div className="card">
          <div className="k">Period</div>
          <div className="bar">
            {PRESETS.map(([k, l]) => <button key={k} className={`sm ${preset === k ? 'on' : ''}`} onClick={() => choose(k)}>{l}</button>)}
          </div>
          <div className="grid">
            <div><label>From</label><input type="date" value={from} onChange={(e) => custom({ from: e.target.value })} /></div>
            <div><label>To</label><input type="date" value={to} onChange={(e) => custom({ to: e.target.value })} /></div>
          </div>
          <div className="bar">
            <button className="p" onClick={() => window.print()}>Print / Save as PDF</button>
            <a className="lnk hi" style={{ margin: 0, padding: '10px 16px', borderRadius: 10 }} target="_blank" rel="noopener noreferrer" href={waHref(r.whatsapp || r.phone, text)}>Send on WhatsApp</a>
            <button onClick={copy}>Copy text</button>
          </div>
          <p className="sub">In the print window, choose “Save as PDF” as the destination to get a file you can send.</p>
          {note && <p className="sub">{note}</p>}
        </div>
      </div>

      <div className="paper">
        <div className="paper-h">
          <div>
            <h2>{s.business || 'Statement of account'}</h2>
            <div className="sub">Statement of account</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="sub">Period</div>
            <b>{from ? fmtDate(from) : 'Beginning'} – {to ? fmtDate(to) : 'Today'}</b>
          </div>
        </div>
        <div style={{ marginBottom: 12 }}>
          <div className="sub">To</div>
          <b>{r.name}</b>
          <div className="sub">{[r.contact_person, r.phone, r.address || r.area].filter(Boolean).join(' · ')}</div>
        </div>
        <div className="tw">
          <table>
            <thead><tr><th>Date</th><th>Details</th><th>Order</th><th>Payment</th><th>Balance</th></tr></thead>
            <tbody>
              <tr><td></td><td>Opening balance</td><td></td><td></td><td>{inrPlain(st.opening)}</td></tr>
              {st.rows.map((e) => (
                <tr key={e.id}>
                  <td>{fmtDate(e.entry_date)}</td>
                  <td style={{ textAlign: 'left' }}>
                    {itemsOfEntry(items, e.id).map((i) => <div key={i.id}>{itemText(i, inrPlain)}</div>)}
                    {e.note || (itemsOfEntry(items, e.id).length ? '' : e.kind === 'order' ? 'Order' : 'Payment received')}
                  </td>
                  <td>{e.kind === 'order' ? inrPlain(e.amount_paise) : ''}</td>
                  <td>{e.kind === 'payment' ? inrPlain(e.amount_paise) : ''}</td>
                  <td>{inrPlain(e.run)}</td>
                </tr>
              ))}
              {!st.rows.length && <tr><td colSpan="5" className="sub">No entries in this period.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="paper-sum">
          <div><span>Opening balance</span><span>{inrPlain(st.opening)}</span></div>
          <div><span>Orders</span><span>{inrPlain(st.orders)}</span></div>
          <div><span>Payments</span><span>− {inrPlain(st.payments)}</span></div>
          <div className="due"><span>{st.closing < 0 ? 'Advance / credit' : 'Balance due'}</span><span>{inrPlain(Math.abs(st.closing))}</span></div>
        </div>
        {st.pending.length > 0 && (
          <p className="sub" style={{ marginTop: 14 }}>
            Pending orders not included above: {st.pending.map((e) => `${fmtDate(e.entry_date)} ${inrPlain(e.amount_paise)}`).join(', ')}.
          </p>
        )}
        <p className="sub" style={{ marginTop: 14 }}>Generated on {fmtDate(new Date().toLocaleDateString('en-CA'))}. Please check and report any difference.</p>
      </div>
    </>
  )
}
