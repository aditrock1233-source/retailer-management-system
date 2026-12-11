import { useEffect, useState } from 'react'
import { NavLink, Route, Routes } from 'react-router-dom'
import { supabase } from './supabase'
import { LedgerProvider, useLedger } from './ledger.jsx'
import Login from './pages/Login.jsx'
import Home from './pages/Home.jsx'
import Retailer from './pages/Retailer.jsx'
import Today from './pages/Today.jsx'
import Monthly from './pages/Monthly.jsx'

function Shell() {
  const { ready, error } = useLedger()
  return (
    <>
      <main>
        {error && <p className="err">{error}</p>}
        {ready ? (
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/retailer/:id" element={<Retailer />} />
            <Route path="/today" element={<Today />} />
            <Route path="/monthly" element={<Monthly />} />
          </Routes>
        ) : (
          !error && <p className="msg">Loading your records…</p>
        )}
        <button className="link" onClick={() => supabase.auth.signOut()}>Sign out</button>
      </main>
      <nav>
        <NavLink to="/" end>Retailers</NavLink>
        <NavLink to="/today">Today</NavLink>
        <NavLink to="/monthly">Monthly</NavLink>
      </nav>
    </>
  )
}

export default function App() {
  const [session, setSession] = useState(undefined)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (session === undefined) return <p className="msg">Loading…</p>
  if (!session) return <Login />
  return (
    <LedgerProvider>
      <Shell />
    </LedgerProvider>
  )
}
