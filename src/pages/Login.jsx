import { useState } from 'react'
import { supabase } from '../supabase'

export default function Login({ onBack }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState('in')
  const [msg, setMsg] = useState('')

  async function submit(e) {
    e.preventDefault()
    setMsg('')
    const { error } =
      mode === 'in'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password })
    if (error) setMsg(error.message)
    else if (mode === 'up') setMsg('Account created. If email confirmation is on, confirm your email, then sign in.')
  }

  return (
    <main>
      {onBack && <button className="link" onClick={onBack}>← Back</button>}
      <h1>Retailer Ledger</h1>
      <form className="card" onSubmit={submit}>
        <label>Email</label>
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <label>Password</label>
        <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
        <div className="bar">
          <button className="p" type="submit">{mode === 'in' ? 'Sign in' : 'Create account'}</button>
          <button type="button" onClick={() => setMode(mode === 'in' ? 'up' : 'in')}>
            {mode === 'in' ? 'New here? Create account' : 'Have an account? Sign in'}
          </button>
        </div>
        {msg && <p className="sub">{msg}</p>}
      </form>
    </main>
  )
}
