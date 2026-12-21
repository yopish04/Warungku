import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { db } from '../db'
import { Cari, Halaman, Ikon, InputAngka, Kosong, Modal, pesanError, toast } from '../components/ui'
import { rupiah } from '../lib/format'
import { semuaSaldo } from '../lib/operasi'

export default function Kasbon() {
  const nav = useNavigate()
  const [cari, setCari] = useState('')
  const [hanyaUtang, setHanyaUtang] = useState(true)
  const [tambah, setTambah] = useState(false)

  const data = useLiveQuery(async () => {
    const [pelanggan, saldo] = await Promise.all([db.pelanggan.orderBy('nama').toArray(), semuaSaldo(db)])
    return pelanggan.map((p) => ({ ...p, saldo: saldo.get(p.id!) ?? 0 }))
  }, [])

  const total = data?.reduce((s, p) => s + Math.max(0, p.saldo), 0) ?? 0
  const jumlahBerutang = data?.filter((p) => p.saldo > 0).length ?? 0

  const tampil = useMemo(() => {
    const q = cari.trim().toLowerCase()
    return (data ?? [])
      .filter((p) => (!hanyaUtang || p.saldo !== 0) && (!q || p.nama.toLowerCase().includes(q)))
      .sort((a, b) => b.saldo - a.saldo)
  }, [data, cari, hanyaUtang])

  return (
    <Halaman
      judul="Buku Kasbon"
      aksi={
        <button
          className="flex items-center gap-1 rounded-full bg-white/15 px-3 py-1.5 text-sm font-semibold"
          onClick={() => setTambah(true)}
        >
          <Ikon nama="tambah" ukuran={18} /> Pelanggan
        </button>
      }
    >
      <div className="card bg-amber-50 ring-amber-200">
        <p className="text-sm text-amber-800">Total kasbon belum dibayar</p>
        <p className="text-2xl font-bold text-amber-900">{rupiah(total)}</p>
        <p className="text-sm text-amber-800">dari {jumlahBerutang} pelanggan</p>
      </div>

      <Cari nilai={cari} ubah={setCari} placeholder="Cari pelanggan" />
      <div className="flex gap-2">
        <button className={hanyaUtang ? 'chip-active' : 'chip'} onClick={() => setHanyaUtang(true)}>
          Punya kasbon
        </button>
        <button className={!hanyaUtang ? 'chip-active' : 'chip'} onClick={() => setHanyaUtang(false)}>
          Semua pelanggan
        </button>
      </div>

      {data && data.length === 0 ? (
        <Kosong
          ikon="orang"
          judul="Belum ada pelanggan"
          isi={<p className="text-sm">Pelanggan bisa ditambahkan di sini atau saat transaksi kasbon di kasir.</p>}
        />
      ) : (
        <div className="card divide-y divide-slate-100 p-0">
          {tampil.map((p) => (
            <Link key={p.id} to={`/kasbon/${p.id}`} className="flex items-center gap-3 px-4 py-3 active:bg-slate-50">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-800">
                {p.nama.slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{p.nama}</p>
                {p.noWa && <p className="text-sm text-slate-500">{p.noWa}</p>}
              </div>
              <div className="text-right">
                <p className={`font-bold ${p.saldo > 0 ? 'text-amber-700' : p.saldo < 0 ? 'text-brand-700' : 'text-slate-400'}`}>
                  {rupiah(Math.abs(p.saldo))}
                </p>
                {p.saldo < 0 && <p className="text-xs text-brand-700">titipan</p>}
                {p.limitUtang > 0 && p.saldo > p.limitUtang && (
                  <p className="text-xs font-semibold text-red-600">lewat batas</p>
                )}
              </div>
            </Link>
          ))}
          {tampil.length === 0 && <p className="p-6 text-center text-slate-500">Tidak ada pelanggan dengan kasbon</p>}
        </div>
      )}

      <FormPelanggan
        buka={tambah}
        tutup={() => setTambah(false)}
        simpan={async (d) => {
          try {
            const id = await db.pelanggan.add({ ...d, dibuat: Date.now() })
            setTambah(false)
            nav(`/kasbon/${id}`)
          } catch (e) {
            toast(pesanError(e), 'gagal')
          }
        }}
      />
    </Halaman>
  )
}

export interface DataPelanggan {
  nama: string
  noWa: string
  limitUtang: number
  catatan: string
}

export function FormPelanggan({
  buka,
  tutup,
  simpan,
  awal,
}: {
  buka: boolean
  tutup: () => void
  simpan: (d: DataPelanggan) => void
  awal?: DataPelanggan
}) {
  const [d, setD] = useState<DataPelanggan>(awal ?? { nama: '', noWa: '', limitUtang: 0, catatan: '' })
  return (
    <Modal buka={buka} tutup={tutup} judul={awal ? 'Ubah pelanggan' : 'Pelanggan baru'}>
      <div>
        <label className="label">Nama *</label>
        <input className="input" value={d.nama} onChange={(e) => setD({ ...d, nama: e.target.value })} />
      </div>
      <div>
        <label className="label">No. WhatsApp</label>
        <input
          className="input"
          inputMode="tel"
          placeholder="08xx"
          value={d.noWa}
          onChange={(e) => setD({ ...d, noWa: e.target.value })}
        />
      </div>
      <div>
        <label className="label">Batas maksimal kasbon (0 = tanpa batas)</label>
        <InputAngka nilai={d.limitUtang} ubah={(n) => setD({ ...d, limitUtang: n })} placeholder="0" />
      </div>
      <div>
        <label className="label">Catatan</label>
        <input
          className="input"
          placeholder="mis. Rumah dekat masjid"
          value={d.catatan}
          onChange={(e) => setD({ ...d, catatan: e.target.value })}
        />
      </div>
      <button
        className="btn-primary w-full"
        disabled={!d.nama.trim()}
        onClick={() => simpan({ ...d, nama: d.nama.trim(), noWa: d.noWa.trim(), catatan: d.catatan.trim() })}
      >
        Simpan
      </button>
    </Modal>
  )
}
