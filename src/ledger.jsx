import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { STARTER_PRODUCTS } from './lib/items.js'

const Ctx = createContext(null)
export const useLedger = () => useContext(Ctx)

// Loads all of this user's data once; fine for a personal-scale dataset.
export function LedgerProvider({ children }) {
  const [retailers, setRetailers] = useState([])
  const [entries, setEntries] = useState([])
  const [products, setProducts] = useState([])
  const [items, setItems] = useState([])
  const [needsSetup, setNeedsSetup] = useState(false) // products/items tables not created yet
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)

  const reload = useCallback(async () => {
    const [r, e, p, i] = await Promise.all([
      supabase.from('retailers').select('*').order('name'),
      supabase.from('entries').select('*').order('entry_date').order('created_at'),
      supabase.from('products').select('*').order('sort').order('created_at'),
      supabase.from('entry_items').select('*').order('created_at'),
    ])
    const err = r.error || e.error
    if (err) return setError(err.message)
    setRetailers(r.data); setEntries(e.data); setError(''); setReady(true)
    // The app keeps working before migration 003 has been run; products just stay empty.
    setNeedsSetup(Boolean(p.error || i.error))
    setProducts(p.error ? [] : p.data); setItems(i.error ? [] : i.data)
  }, [])

  useEffect(() => { reload() }, [reload])

  const run = async (query) => {
    const { error } = await query
    if (error) { setError(error.message); return false }
    await reload()
    return true
  }

  const api = {
    retailers, entries, products, items, needsSetup, error, ready, reload,
    saveRetailer: (v) => run(v.id ? supabase.from('retailers').update(v).eq('id', v.id) : supabase.from('retailers').insert(v)),
    deleteRetailer: (id) => run(supabase.from('retailers').delete().eq('id', id)),
    saveEntry: (v) => run(v.id ? supabase.from('entries').update(v).eq('id', v.id) : supabase.from('entries').insert(v)),
    deleteEntry: (id) => run(supabase.from('entries').delete().eq('id', id)),
    // Order + its line items saved together (see supabase/migration-003)
    saveOrder: (entry, orderItems) => run(supabase.rpc('save_order', { p_entry: entry, p_items: orderItems })),
    saveProduct: (v) => run(v.id ? supabase.from('products').update(v).eq('id', v.id) : supabase.from('products').insert(v)),
    deleteProduct: (id) => run(supabase.from('products').delete().eq('id', id)),
    seedProducts: () => run(supabase.from('products').insert(STARTER_PRODUCTS)),
  }
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}
