export const today = () => new Date().toLocaleDateString('en-CA') // YYYY-MM-DD, local time
export const thisMonth = () => today().slice(0, 7)
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const monthLabel = (m) => MON[+m.slice(5) - 1] + (m.endsWith('-01') ? ` ’${m.slice(2, 4)}` : '')
export const monthLong = (m) => `${MON[+m.slice(5) - 1]} ${m.slice(0, 4)}`
