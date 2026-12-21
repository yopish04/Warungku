import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { db } from '../db'
import { Scanner } from '../components/Scanner'
import { Cari, Halaman, Ikon, Kosong } from '../components/ui'
import { angka, rupiah } from '../lib/format'

type Filter = 'semua' | 'menipis' | 'nonaktif'

export default function DaftarProduk() {
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const filter = (params.get('filter') as Filter) ?? 'semua'
  const [cari, setCari] = useState('')
  const [scan, setScan] = useState(false)

  const produk = useLiveQuery(() => db.produk.orderBy('nama').toArray(), [])
  const kategori = useLiveQuery(() => db.kategori.toArray(), [])
  const namaKategori = useMemo(() => new Map((kategori ?? []).map((k) => [k.id!, k.nama])), [kategori])

  const jumlahMenipis = produk?.filter((p) => p.aktif && p.stok <= p.stokMin).length ?? 0

  const tampil = useMemo(() => {
    const q = cari.trim().toLowerCase()
    return (produk ?? []).filter((p) => {
      if (filter === 'menipis' && !(p.aktif && p.stok <= p.stokMin)) return false
      if (filter === 'nonaktif' ? p.aktif : filter === 'semua' && !p.aktif) return false
      return !q || p.nama.toLowerCase().includes(q) || p.barcode === q
    })
  }, [produk, filter, cari])

  return (
    <Halaman
      judul="Produk & Stok"
      aksi={
        <Link to="/produk/baru" className="flex items-center gap-1 rounded-full bg-white/15 px-3 py-1.5 text-sm font-semibold">
          <Ikon nama="tambah" ukuran={18} /> Produk
        </Link>
      }
    >
      <div className="flex gap-2">
        <Cari nilai={cari} ubah={setCari} placeholder="Cari produk" />
        <button className="btn-secondary px-3" aria-label="Scan barcode" onClick={() => setScan(true)}>
          <Ikon nama="scan" />
        </button>
      </div>
      <div className="flex gap-2">
        {(['semua', 'menipis', 'nonaktif'] as Filter[]).map((f) => (
          <button
            key={f}
            className={filter === f ? 'chip-active' : 'chip'}
            onClick={() => setParams(f === 'semua' ? {} : { filter: f }, { replace: true })}
          >
            {f === 'semua' ? 'Semua' : f === 'menipis' ? `Stok menipis (${jumlahMenipis})` : 'Nonaktif'}
          </button>
        ))}
      </div>

      {produk && produk.length === 0 ? (
        <Kosong
          judul="Belum ada produk"
          isi={
            <>
              <p className="text-sm">Tambahkan barang dagangan Anda untuk mulai berjualan.</p>
              <Link to="/produk/baru" className="btn-primary mt-2">
                Tambah produk
              </Link>
            </>
          }
        />
      ) : (
        <div className="card divide-y divide-slate-100 p-0">
          {tampil.map((p) => {
            const menipis = p.stok <= p.stokMin
            return (
              <Link key={p.id} to={`/produk/${p.id}`} className="flex items-center gap-3 px-4 py-3 active:bg-slate-50">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{p.nama}</p>
                  <p className="text-sm text-slate-500">
                    {rupiah(p.hargaJual)} / {p.satuan}
                    {p.kategoriId ? ` · ${namaKategori.get(p.kategoriId) ?? ''}` : ''}
                  </p>
                </div>
                <div className={`text-right text-sm ${menipis && p.aktif ? 'text-red-600' : 'text-slate-600'}`}>
                  <p className="font-bold">{angka(p.stok)}</p>
                  <p className="text-xs">{p.satuan}</p>
                </div>
              </Link>
            )
          })}
          {tampil.length === 0 && <p className="p-6 text-center text-slate-500">Tidak ada produk</p>}
        </div>
      )}

      <Scanner
        buka={scan}
        tutup={() => setScan(false)}
        hasil={(kode) => {
          setScan(false)
          const p = produk?.find((x) => x.barcode === kode)
          nav(p ? `/produk/${p.id}` : `/produk/baru?barcode=${encodeURIComponent(kode)}`)
        }}
      />
    </Halaman>
  )
}
