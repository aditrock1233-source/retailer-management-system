import { supabase } from '../supabase'
import { useSettings } from '../settings.jsx'
import BackupCard from '../components/BackupCard.jsx'
import { DEFAULT_TEMPLATE, reminderText } from '../lib/remind.js'

const THEMES = [
  ['auto', 'Auto', 'linear-gradient(135deg,#f6f5f1 50%,#161715 50%)', '#888'],
  ['light', 'Light', '#f6f5f1', '#1d1d1b'],
  ['dark', 'Dark', '#161715', '#eeeee9'],
  ['amoled', 'Black', '#000000', '#eeeeee'],
  ['khata', 'Khata', '#f3e9d2', '#3a2f1b'],
]
const ACCENTS = [['green', '#1f6f5c'], ['indigo', '#4338ca'], ['saffron', '#c2570c'], ['rose', '#be185d']]

export default function Settings() {
  const s = useSettings()
  const preview = reminderText(s.template, { name: 'Ramesh', paise: 1250000, business: s.business || 'Your Shop' })
  return (
    <>
      <h1>Settings</h1>
      <div className="cols2">
      <div className="card">
        <div className="k">Theme</div>
        <div className="tiles">
          {THEMES.map(([k, label, bg, fg]) => (
            <button key={k} className={`tile ${s.theme === k ? 'on' : ''}`} onClick={() => s.set({ theme: k })}>
              <span className="sw" style={{ background: bg, color: fg }}>Aa</span>{label}
            </button>
          ))}
        </div>
        <div className="k" style={{ marginTop: 14 }}>Accent colour</div>
        <div className="bar">
          {ACCENTS.map(([k, c]) => (
            <button key={k} aria-label={k} className={`dot ${s.accent === k ? 'on' : ''}`} style={{ background: c }} onClick={() => s.set({ accent: k })} />
          ))}
        </div>
        <div className="k" style={{ marginTop: 6 }}>Text size</div>
        <div className="bar">
          {[['normal', 'Normal'], ['large', 'Large']].map(([k, l]) => (
            <button key={k} className={`sm ${s.size === k ? 'on' : ''}`} onClick={() => s.set({ size: k })}>{l}</button>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="k">Privacy mode</div>
        <p className="sub" style={{ margin: '4px 0 8px' }}>Hides every amount on screen, handy when a customer is looking at your phone.</p>
        <button className={s.privacy ? 'on' : ''} onClick={() => s.set({ privacy: !s.privacy })}>{s.privacy ? 'Amounts hidden – tap to show' : 'Hide amounts'}</button>
      </div>

      <div className="card">
        <div className="k">Business name</div>
        <input value={s.business} placeholder="e.g. Sharma Traders" onChange={(e) => s.set({ business: e.target.value })} />
        <label>Payment reminder message (WhatsApp)</label>
        <textarea rows={4} value={s.template} onChange={(e) => s.set({ template: e.target.value })} />
        <p className="sub">Use {'{name}'}, {'{amount}'} and {'{business}'}.</p>
        <div className="k">Preview</div>
        <p className="sub" style={{ marginTop: 4 }}>{preview}</p>
        <button className="sm" onClick={() => s.set({ template: DEFAULT_TEMPLATE })}>Reset message</button>
      </div>

      <BackupCard />
      </div>
      <p className="sub">Look and message settings are saved on this device.</p>
      <button className="d" onClick={() => supabase.auth.signOut()}>Sign out</button>
    </>
  )
}
