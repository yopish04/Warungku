import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, MemoryRouter } from 'react-router-dom'
import { registerSW } from 'virtual:pwa-register'
import { DEMO } from './lib/mode'
import './index.css'

const root = createRoot(document.getElementById('root')!)

/** Cek apakah IndexedDB bisa dipakai (di beberapa bingkai/sandbox tidak bisa). */
function idbBisa(): Promise<boolean> {
  return new Promise((ok) => {
    try {
      const req = indexedDB.open('warungku-cek')
      req.onsuccess = () => {
        req.result.close()
        ok(true)
      }
      req.onerror = () => ok(false)
      setTimeout(() => ok(false), 1500)
    } catch {
      ok(false)
    }
  })
}

async function mulai() {
  if (DEMO) {
    root.render(<p style={{ padding: 24, fontFamily: 'sans-serif' }}>Menyiapkan data contoh…</p>)
    // Tanpa IndexedDB, demo tetap jalan dengan database di memori.
    if (!(await idbBisa())) await import('fake-indexeddb/auto')
  } else {
    registerSW({ immediate: true })
    // Minta browser agar data warung tidak dihapus otomatis saat memori HP penuh.
    navigator.storage?.persist?.().catch(() => {})
  }

  // Dexie dimuat setelah IndexedDB dipastikan siap.
  const [{ default: App }, { db }] = await Promise.all([import('./App'), import('./db')])
  if (DEMO && (await db.produk.count()) === 0) {
    const { isiDataContoh } = await import('./demo/seed')
    await isiDataContoh(db)
  }

  const Router = DEMO ? MemoryRouter : BrowserRouter
  root.render(
    <StrictMode>
      <Router>
        <App />
      </Router>
    </StrictMode>,
  )
}

mulai()
