import { TABEL, type WarungDB } from '../db'

const FORMAT = 'warungku-backup'
const VERSI = 1

export interface FileBackup {
  format: typeof FORMAT
  versi: number
  dibuat: number
  data: Record<string, unknown[]>
}

export async function eksporData(db: WarungDB): Promise<FileBackup> {
  const data: Record<string, unknown[]> = {}
  for (const t of TABEL) data[t] = await db.table(t).toArray()
  return { format: FORMAT, versi: VERSI, dibuat: Date.now(), data }
}

export function validasiBackup(x: unknown): FileBackup {
  const b = x as FileBackup
  if (!b || b.format !== FORMAT || typeof b.data !== 'object') {
    throw new Error('File ini bukan backup Warungku')
  }
  if (b.versi > VERSI) throw new Error('Backup dibuat oleh versi aplikasi yang lebih baru')
  for (const t of TABEL) {
    if (b.data[t] !== undefined && !Array.isArray(b.data[t])) throw new Error(`Data "${t}" rusak`)
  }
  return b
}

/** Mengganti SELURUH data dengan isi backup. */
export async function imporData(db: WarungDB, backup: FileBackup): Promise<void> {
  await db.transaction('rw', TABEL.map((t) => db.table(t)), async () => {
    for (const t of TABEL) {
      await db.table(t).clear()
      const rows = backup.data[t] ?? []
      if (rows.length) await db.table(t).bulkAdd(rows)
    }
  })
}

export function namaFileBackup(ms = Date.now()): string {
  const d = new Date(ms)
  const p = (n: number) => String(n).padStart(2, '0')
  return `warungku-backup-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.json`
}
