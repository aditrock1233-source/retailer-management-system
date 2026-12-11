import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { supabase } from './supabase'

const Ctx = createContext(null)
export const useLedger = () => useContext(Ctx)

// Loads all of this user's retailers and entries once; fine for a personal-scale dataset.
export function LedgerProvider({ children }) {
  const [retailers, setRetailers] = useState([])
  const [entries, setEntries] = useState([])
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)

  const reload = useCallback(async () => {
    const [r, e] = await Promise.all([
      supabase.from('retailers').select('*').order('name'),
      supabase.from('entries').select('*').order('entry_date').order('created_at'),
    ])
    const err = r.error || e.error
    if (err) return setError(err.message)
    setRetailers(r.data); setEntries(e.data); setError(''); setReady(true)
  }, [])

  useEffect(() => { reload() }, [reload])

  const run = async (query) => {
    const { error } = await query
    if (error) { setError(error.message); return false }
    await reload()
    return true
  }

  const api = {
    retailers, entries, error, ready, reload,
    saveRetailer: (v) => run(v.id ? supabase.from('retailers').update(v).eq('id', v.id) : supabase.from('retailers').insert(v)),
    deleteRetailer: (id) => run(supabase.from('retailers').delete().eq('id', id)),
    saveEntry: (v) => run(v.id ? supabase.from('entries').update(v).eq('id', v.id) : supabase.from('entries').insert(v)),
    deleteEntry: (id) => run(supabase.from('entries').delete().eq('id', id)),
  }
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}
