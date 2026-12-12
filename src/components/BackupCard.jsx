import { useState } from 'react'
import { supabase } from '../supabase'
import { useLedger } from '../ledger.jsx'
import { useSettings } from '../settings.jsx'
import { buildBackup, download, entriesCsv, parseBackup, retailersCsv } from '../lib/backup.js'
import { today } from '../lib/dates.js'

const chunk = (a, n = 500) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n))

export default function BackupCard() {
  const { retailers, entries, reload } = useLedger()
  const s = useSettings()
  const [pending, setPending] = useState(null) // parsed backup waiting for confirmation
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const stamp = today()
  function saveJson() {
    download(`retailer-ledger-backup-${stamp}.json`, JSON.stringify(buildBackup(retailers, entries), null, 2), 'application/json')
    s.set({ lastBackup: stamp })
    setMsg('Backup downloaded. Keep it somewhere safe, such as Google Drive.')
  }
  const saveCsv = (name, text) => download(`${name}-${stamp}.csv`, text, 'text/csv;charset=utf-8')

  async function onFile(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const { data, error } = parseBackup(await file.text())
    if (error) { setPending(null); return setMsg(error) }
    setMsg(''); setPending(data)
  }

  async function restore() {
    setBusy(true); setMsg('')
    try {
      // Retailers first (entries point at them). Adds missing rows, updates rows with the same id, deletes nothing.
      for (const part of chunk(pending.retailers)) {
        const { error } = await supabase.from('retailers').upsert(part, { onConflict: 'id' })
        if (error) throw error
      }
      for (const part of chunk(pending.entries)) {
        const { error } = await supabase.from('entries').upsert(part, { onConflict: 'id' })
        if (error) throw error
      }
      await reload()
      setMsg(`Restored ${pending.retailers.length} retailers and ${pending.entries.length} entries.`)
      setPending(null)
    } catch (err) {
      setMsg('Restore failed: ' + (err.message || err))
    }
    setBusy(false)
  }

  return (
    <div className="card">
      <div className="k">Backup and restore</div>
      <p className="sub" style={{ margin: '4px 0 8px' }}>
        {s.lastBackup ? `Last backup: ${s.lastBackup}.` : 'You have not downloaded a backup yet.'} {retailers.length} retailers, {entries.length} entries.
      </p>
      <div className="bar">
        <button className="p" onClick={saveJson}>Download backup (JSON)</button>
        <button className="sm" onClick={() => saveCsv('retailers', retailersCsv(retailers, entries))}>Retailers CSV</button>
        <button className="sm" onClick={() => saveCsv('entries', entriesCsv(retailers, entries))}>Entries CSV</button>
      </div>
      <p className="sub">The JSON file is the full backup you can restore from. CSV files are for Excel or Google Sheets.</p>

      <label>Restore from a backup file</label>
      <input type="file" accept="application/json,.json" onChange={onFile} disabled={busy} />
      {pending && (
        <div style={{ marginTop: 10 }}>
          <p className="sub">
            Found {pending.retailers.length} retailers and {pending.entries.length} entries
            {pending.exportedAt ? ` (saved ${pending.exportedAt.slice(0, 10)})` : ''}. Restoring adds missing records and
            updates ones with the same ID. It never deletes anything.
          </p>
          <div className="bar">
            <button className="p" disabled={busy} onClick={restore}>{busy ? 'Restoring…' : 'Restore now'}</button>
            <button disabled={busy} onClick={() => setPending(null)}>Cancel</button>
          </div>
        </div>
      )}
      {msg && <p className="sub" style={{ marginTop: 8 }}>{msg}</p>}
    </div>
  )
}
