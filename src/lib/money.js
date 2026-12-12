// All money is stored as integer paise (1 rupee = 100 paise).
export const toPaise = (v) => Math.round(parseFloat(v) * 100)

const whole = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 0 })
const frac = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 })

// Privacy mode hides every amount shown on screen.
let masked = false
export const setMask = (v) => { masked = !!v }

// Always real digits (used for WhatsApp messages and previews)
export const inrPlain = (p = 0) => (p % 100 === 0 ? whole : frac).format(p / 100)
// 123456789 paise -> ₹12,34,567.89 (or ₹ •••• in privacy mode)
export const inr = (p = 0) => (masked ? '₹ ••••' : inrPlain(p))

// Rupee amount (not paise) -> 1.2 L, 3.4 Cr for chart axes
export function abbr(rupees) {
  if (masked) return '••'
  const a = Math.abs(rupees), s = rupees < 0 ? '-' : ''
  const t = (n) => n.toFixed(1).replace('.0', '')
  if (a >= 1e7) return `${s}${t(a / 1e7)} Cr`
  if (a >= 1e5) return `${s}${t(a / 1e5)} L`
  if (a >= 1e3) return `${s}${Math.round(a / 1e3)}k`
  return `${s}${Math.round(a)}`
}
