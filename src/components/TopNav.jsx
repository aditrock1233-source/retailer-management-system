import { NavLink } from 'react-router-dom'
import { supabase } from '../supabase'
import { useSettings } from '../settings.jsx'

// Classic top bar: brand on the left, page links, quick actions on the right.
export default function TopNav() {
  const s = useSettings()
  return (
    <header className="top">
      <div className="top-in">
        <NavLink to="/" className="brand">{s.business || 'Retailer Ledger'}</NavLink>
        <nav className="links">
          <NavLink to="/" end>Retailers</NavLink>
          <NavLink to="/today">Today</NavLink>
          <NavLink to="/monthly">Monthly</NavLink>
          <NavLink to="/settings">Settings</NavLink>
        </nav>
        <div className="top-r">
          <button className="sm" onClick={() => s.set({ privacy: !s.privacy })}>{s.privacy ? 'Show amounts' : 'Hide amounts'}</button>
          <button className="sm" onClick={() => supabase.auth.signOut()}>Sign out</button>
        </div>
      </div>
    </header>
  )
}
