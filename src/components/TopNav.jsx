import { NavLink } from 'react-router-dom'
import { supabase } from '../supabase'
import { useSettings } from '../settings.jsx'
import ThemeToggle from './ThemeToggle.jsx'

// Classic top bar: brand on the left, page links, quick actions on the right.
export default function TopNav() {
  const s = useSettings()
  return (
    <header className="top">
      <div className="top-in">
        <NavLink to="/" className="brand">{s.business || 'Retailer Ledger'}</NavLink>
        <nav className="links">
          <NavLink to="/" end>Customers</NavLink>
          <NavLink to="/today">Today</NavLink>
          <NavLink to="/monthly">Monthly</NavLink>
          <NavLink to="/products">Products</NavLink>
          <NavLink to="/settings">Settings</NavLink>
        </nav>
        <div className="top-r">
          <ThemeToggle />
          <button className="sm" title="Hide or show amounts" onClick={() => s.set({ privacy: !s.privacy })}>
            {s.privacy ? '🙈' : '👁️'}<span className="hide-sm"> {s.privacy ? 'Show amounts' : 'Hide amounts'}</span>
          </button>
          <button className="sm" onClick={() => supabase.auth.signOut()}>Sign out</button>
        </div>
      </div>
    </header>
  )
}
