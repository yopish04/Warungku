import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from '../db'
import { pesanError, toast } from './ui'

/** Pilih pelanggan yang sudah ada, atau tambah pelanggan baru di tempat. */
export function PilihPelanggan({ nilai, ubah }: { nilai: number | null; ubah: (id: number | null) => void }) {
  const daftar = useLiveQuery(() => db.pelanggan.orderBy('nama').toArray(), [])
  const [baru, setBaru] = useState(false)
  const [nama, setNama] = useState('')
  const [noWa, setNoWa] = useState('')

  if (baru) {
    return (
      <div className="space-y-2 rounded-xl bg-slate-50 p-3">
        <p className="font-semibold">Pelanggan baru</p>
        <input className="input" placeholder="Nama" value={nama} onChange={(e) => setNama(e.target.value)} />
        <input
          className="input"
          placeholder="No. WhatsApp (opsional)"
          inputMode="tel"
          value={noWa}
          onChange={(e) => setNoWa(e.target.value)}
        />
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-secondary" onClick={() => setBaru(false)}>
            Batal
          </button>
          <button
            className="btn-primary"
            disabled={!nama.trim()}
            onClick={async () => {
              try {
                const id = (await db.pelanggan.add({
                  nama: nama.trim(),
                  noWa: noWa.trim(),
                  limitUtang: 0,
                  dibuat: Date.now(),
                })) as number
                ubah(id)
                setBaru(false)
                setNama('')
                setNoWa('')
              } catch (e) {
                toast(pesanError(e), 'gagal')
              }
            }}
          >
            Simpan
          </button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <label className="label" htmlFor="pelanggan">
        Pelanggan
      </label>
      <div className="flex gap-2">
        <select
          id="pelanggan"
          className="input"
          value={nilai ?? ''}
          onChange={(e) => ubah(e.target.value ? Number(e.target.value) : null)}
        >
          <option value="">— Pilih pelanggan —</option>
          {daftar?.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nama}
            </option>
          ))}
        </select>
        <button className="btn-secondary whitespace-nowrap px-3" onClick={() => setBaru(true)}>
          + Baru
        </button>
      </div>
    </div>
  )
}
