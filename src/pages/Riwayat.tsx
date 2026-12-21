import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { db } from '../db'
import { Halaman, Kosong } from '../components/ui'
import { akhirHari, dariInputTanggal, jam, keInputTanggal, rupiah } from '../lib/format'
import { NAMA_METODE } from '../lib/struk'

export default function Riwayat() {
  const [hari, setHari] = useState(keInputTanggal(Date.now()))
  const mulai = dariInputTanggal(hari)

  const data = useLiveQuery(async () => {
    const trx = await db.transaksi.where('waktu').between(mulai, akhirHari(mulai), true, true).reverse().sortBy('waktu')
    const pelanggan = new Map((await db.pelanggan.toArray()).map((p) => [p.id!, p.nama]))
    return trx.map((t) => ({ ...t, namaPelanggan: t.pelangganId ? pelanggan.get(t.pelangganId) : undefined }))
  }, [mulai])

  const total = data?.filter((t) => t.status === 'selesai').reduce((s, t) => s + t.total, 0) ?? 0

  return (
    <Halaman judul="Riwayat transaksi" kembali>
      <input type="date" aria-label="Tanggal" className="input" value={hari} onChange={(e) => e.target.value && setHari(e.target.value)} />
      {data && data.length > 0 && (
        <p className="px-1 text-sm text-slate-600">
          {data.length} transaksi · total {rupiah(total)}
        </p>
      )}
      {data?.length === 0 ? (
        <Kosong ikon="struk" judul="Tidak ada transaksi di tanggal ini" />
      ) : (
        <div className="card divide-y divide-slate-100 p-0">
          {data?.map((t) => (
            <Link key={t.id} to={`/transaksi/${t.id}`} className="flex items-center gap-3 px-4 py-3 active:bg-slate-50">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">
                  {jam(t.waktu)} <span className="text-sm font-normal text-slate-500">{t.nomor}</span>
                </p>
                <p className="truncate text-sm text-slate-500">
                  {t.items.length} item · {NAMA_METODE[t.metode]}
                  {t.namaPelanggan ? ` · ${t.namaPelanggan}` : ''}
                </p>
              </div>
              <div className="text-right">
                <p className={`font-bold ${t.status === 'batal' ? 'text-slate-400 line-through' : ''}`}>{rupiah(t.total)}</p>
                {t.status === 'batal' && <p className="text-xs font-semibold text-red-600">Batal</p>}
              </div>
            </Link>
          ))}
        </div>
      )}
    </Halaman>
  )
}
