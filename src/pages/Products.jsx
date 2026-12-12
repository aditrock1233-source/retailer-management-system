import { useState } from 'react'
import { useLedger } from '../ledger.jsx'
import { inr } from '../lib/money.js'
import ProductForm from '../components/ProductForm.jsx'

export default function Products() {
  const { products, needsSetup, seedProducts } = useLedger()
  const [edit, setEdit] = useState(null) // product, or {} for a new one

  return (
    <>
      <div className="bar" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ margin: 0 }}>Products</h1>
        <button className="p" onClick={() => setEdit({})}>+ Product</button>
      </div>
      {needsSetup && (
        <div className="card">
          <p className="warn" style={{ margin: 0 }}>
            Products are not set up in your database yet. Run <code>migration-003-products-items.sql</code> in the Supabase SQL Editor, then refresh this page.
          </p>
        </div>
      )}
      <div className="card">
        {!products.length && (
          <div className="msg">
            No products yet.
            <div className="bar" style={{ justifyContent: 'center' }}>
              <button className="p" onClick={seedProducts}>Add Ultratech PPC, Super+, Weather+ and TMT Rebars</button>
            </div>
          </div>
        )}
        {products.map((p) => (
          <div className="row" key={p.id} onClick={() => setEdit(p)}>
            <div><b>{p.name}</b><div className="sub">Sold by {p.unit}</div></div>
            <div style={{ textAlign: 'right' }}>{p.default_rate_paise ? <b>{inr(p.default_rate_paise)}</b> : <span className="sub">no usual rate</span>}<div className="sub">per {p.unit}</div></div>
          </div>
        ))}
      </div>
      <p className="sub">Tip: for TMT, add one product per size (for example “TMT 10mm”, “TMT 12mm”) if you want sales reports by size. Change “Sold by” to tonne if you quote rebars per tonne.</p>
      {edit && <ProductForm product={edit.id ? edit : null} onClose={() => setEdit(null)} />}
    </>
  )
}
