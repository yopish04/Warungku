import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import type { InfoWarung } from './struk'

export const INFO_KOSONG: InfoWarung = { nama: '', alamat: '', noHp: '', catatanStruk: 'Terima kasih sudah berbelanja' }

export async function ambilInfoWarung(): Promise<InfoWarung> {
  const rows = await db.pengaturan.toArray()
  const info: InfoWarung = { ...INFO_KOSONG }
  for (const r of rows) if (r.key in info) (info as unknown as Record<string, string>)[r.key] = r.value
  return info
}

export function useInfoWarung(): InfoWarung {
  return useLiveQuery(ambilInfoWarung, [], INFO_KOSONG)
}

export async function simpanInfoWarung(info: InfoWarung): Promise<void> {
  await db.pengaturan.bulkPut(Object.entries(info).map(([key, value]) => ({ key, value })))
}

export async function catatBackupTerakhir(): Promise<void> {
  await db.pengaturan.put({ key: 'backupTerakhir', value: String(Date.now()) })
}

export function useBackupTerakhir(): number | null | undefined {
  return useLiveQuery(async () => {
    const r = await db.pengaturan.get('backupTerakhir')
    return r ? Number(r.value) : null
  })
}
