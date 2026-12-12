import { useEffect, useState } from 'react'
import { Route, Routes } from 'react-router-dom'
import { supabase } from './supabase'
import { LedgerProvider, useLedger } from './ledger.jsx'
import { SettingsProvider, useSettings } from './settings.jsx'
import Login from './pages/Login.jsx'
import Home from './pages/Home.jsx'
import Retailer from './pages/Retailer.jsx'
import Today from './pages/Today.jsx'
import Monthly from './pages/Monthly.jsx'
import Settings from './pages/Settings.jsx'
import Products from './pages/Products.jsx'
import Statement from './pages/Statement.jsx'
import Landing from './pages/Landing.jsx'
import TopNav from './components/TopNav.jsx'

function Shell() {
  const { ready, error } = useLedger()
  const { privacy } = useSettings()
  return (
    <>
      <TopNav />
      {/* key remounts the page when privacy mode flips so every amount redraws */}
      <main key={String(privacy)}>
        {error && <p className="err">{error}</p>}
        {ready ? (
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/retailer/:id" element={<Retailer />} />
            <Route path="/retailer/:id/statement" element={<Statement />} />
            <Route path="/today" element={<Today />} />
            <Route path="/monthly" element={<Monthly />} />
            <Route path="/products" element={<Products />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        ) : (
          !error && <p className="msg">Loading your records…</p>
        )}
      </main>
    </>
  )
}

// Signed-out visitors see the landing page, then the sign-in form
function Public() {
  const [view, setView] = useState('landing')
  return view === 'login' ? <Login onBack={() => setView('landing')} /> : <Landing onSignIn={() => setView('login')} />
}

function Gate() {
  const [session, setSession] = useState(undefined)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (session === undefined) return <p className="msg">Loading…</p>
  if (!session) return <Public />
  return (
    <LedgerProvider>
      <Shell />
    </LedgerProvider>
  )
}

export default function App() {
  return (
    <SettingsProvider>
      <Gate />
    </SettingsProvider>
  )
}
