import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { setMask } from './lib/money.js'
import { DEFAULT_TEMPLATE } from './lib/remind.js'

const KEY = 'rl-settings'
const DEFAULTS = { theme: 'auto', accent: 'green', size: 'normal', privacy: false, lastBackup: '', business: '', template: DEFAULT_TEMPLATE }

function read() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { return DEFAULTS }
}
function apply(s) {
  const d = document.documentElement.dataset
  d.theme = s.theme; d.accent = s.accent; d.size = s.size
}
apply(read()) // set the look before first paint

const Ctx = createContext(null)
export const useSettings = () => useContext(Ctx)

// Settings are saved on this device (localStorage).
export function SettingsProvider({ children }) {
  const [s, setS] = useState(read)
  setMask(s.privacy)
  useEffect(() => {
    apply(s)
    try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* ignore */ }
  }, [s])
  const value = useMemo(() => ({ ...s, set: (patch) => setS((p) => ({ ...p, ...patch })) }), [s])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
