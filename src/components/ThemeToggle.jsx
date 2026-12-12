import { useSettings } from '../settings.jsx'

export const THEME_ICONS = { auto: '🌓', light: '☀️', dark: '🌙', amoled: '🖤', khata: '📒' }
const ORDER = ['auto', 'light', 'dark', 'amoled', 'khata']

// One button: shows the current theme as an emoji, tap to switch to the next one.
export default function ThemeToggle() {
  const s = useSettings()
  const next = ORDER[(ORDER.indexOf(s.theme) + 1) % ORDER.length]
  return (
    <button
      key={s.theme}
      className="sm icon pop"
      onClick={() => s.set({ theme: next })}
      title={`Theme: ${s.theme}. Tap for ${next}`}
      aria-label={`Theme: ${s.theme}. Switch to ${next}`}
    >
      {THEME_ICONS[s.theme]}
    </button>
  )
}
