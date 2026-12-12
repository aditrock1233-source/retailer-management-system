import { useSettings } from '../settings.jsx'

const THEMES = ['auto', 'light', 'dark', 'khata']
const FEATURES = [
  ['Remaining payment, always clear', 'See what every retailer owes you in rupees, with the total at the top. Balances are worked out from your entries, so they never drift.'],
  ['Orders and payments', 'Log orders as delivered, pending or cancelled, and record payments in seconds. Only delivered orders count toward the balance.'],
  ['Charts for every retailer', 'Tap through monthly orders against payments and the balance over time. Tap a month to see exactly what happened.'],
  ['Chase dues on WhatsApp', 'One tap opens WhatsApp with a polite reminder already written, with the retailer’s name and amount filled in.'],
  ['Overdue and credit limits', 'See days since the last payment, a “chase today” list, and a warning when an order takes someone past their credit limit.'],
  ['Your look, your privacy', 'Light, dark, black and a ledger-book Khata theme. Hide every amount with one tap when someone is looking at your screen.'],
]
const STEPS = [
  ['Add your retailers', 'Name, phone, WhatsApp number, area and opening balance.'],
  ['Log orders and payments', 'Quick buttons on the home screen. Date defaults to today.'],
  ['Chase what is due', 'Filter by overdue, send a reminder, and watch the balance fall.'],
]

export default function Landing({ onSignIn }) {
  const s = useSettings()
  const nextTheme = () => s.set({ theme: THEMES[(THEMES.indexOf(s.theme) + 1) % THEMES.length] })
  const go = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })

  return (
    <>
      <header className="top">
        <div className="top-in">
          <span className="brand">Retailer Ledger</span>
          <div className="top-r">
            <button className="sm" onClick={nextTheme}>Theme: {s.theme}</button>
            <button className="sm p" onClick={onSignIn}>Sign in</button>
          </div>
        </div>
      </header>

      <div className="land">
        <section className="hero">
          <div>
            <div className="k">For traders who sell on credit</div>
            <h1>Know who owes you, before the month ends.</h1>
            <p>A simple ledger for retailers, purchase orders and payments, in rupees. Track balances, see who is overdue and chase dues on WhatsApp in one tap.</p>
            <div className="bar">
              <button className="p btn-lg" onClick={onSignIn}>Sign in</button>
              <button className="btn-lg" onClick={() => go('features')}>See features</button>
            </div>
          </div>
          <div className="card" aria-label="Example screen">
            <div className="k">Example · total remaining payment</div>
            <div className="big red">₹1,12,400</div>
            {[['Sharma Traders', 'Delhi · last paid 34 days ago', '₹42,500', 'warn', '34d'],
              ['Gupta Stores', 'Noida · last paid 6 days ago', '₹18,200', 'ok', '6d'],
              ['Verma & Sons', 'Gurgaon · last paid 71 days ago', '₹51,700', 'late', '71d']].map(([n, sub, amt, tone, d]) => (
              <div className="row" key={n} style={{ cursor: 'default' }}>
                <div><b>{n}</b><div className="sub">{sub}<span className={`age ${tone}`}>{d}</span></div></div>
                <b className="red">{amt}</b>
              </div>
            ))}
            <div className="sub">Sample data for illustration.</div>
          </div>
        </section>

        <h2 id="features">Everything a credit ledger needs, nothing it doesn’t</h2>
        <div className="feat">
          {FEATURES.map(([t, d]) => <div className="card" key={t}><h3>{t}</h3><div className="sub">{d}</div></div>)}
        </div>

        <h2>How it works</h2>
        <div className="feat">
          {STEPS.map(([t, d], i) => <div className="card" key={t}><div className="k">Step {i + 1}</div><h3>{t}</h3><div className="sub">{d}</div></div>)}
        </div>

        <div className="card cta">
          <h2 style={{ margin: '0 0 8px' }}>Ready to see your numbers?</h2>
          <button className="p btn-lg" onClick={onSignIn}>Sign in</button>
        </div>
        <p className="foot">Each account only sees its own records. Your data is stored in a private database.</p>
      </div>
    </>
  )
}
