import React from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App.jsx'
import { configured } from './supabase'
import './styles.css'

createRoot(document.getElementById('root')).render(
  configured ? (
    <HashRouter>
      <App />
    </HashRouter>
  ) : (
    <main>
      <h1>Setup needed</h1>
      <div className="card">
        <p><b>Supabase settings are missing.</b></p>
        <p className="sub">
          Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> as environment variables
          (in <code>.env.local</code> when running locally, or in Vercel → Settings → Environment Variables),
          then rebuild or redeploy.
        </p>
      </div>
    </main>
  )
)
