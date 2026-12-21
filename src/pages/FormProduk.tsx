import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { db, type HargaGrosir, type SatuanLain } from '../db'
import { Scanner } from '../components/Scanner'
import { Halaman, Ikon, InputAngka, pesanError, toast } from '../components/ui'
import { marginPersen } from '../lib/harga'
import { tambahProduk, ubahProduk, type DataProduk } from '../lib/operasi'
import { rupiah } from '../lib/format'

const SATUAN_UMUM = ['pcs', 'bks', 'btl', 'sachet', 'renceng', 'dus', 'kg', 'liter', 'karung', 'ikat']

const KOSONG: DataProduk = {
  nama: '',
  kategoriId: null,
  barcode: '',
  satuan: 'pcs',
  hargaModal: 0,
  hargaJual: 0,
  stokMin: 5,
  satuanLain: [],
  hargaGrosir: [],
  aktif: true,
}

export default function FormProduk() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const nav = useNavigate()
  const ubah = id !== undefined
  const [d, setD] = useState<DataProduk>({ ...KOSONG, barcode: params.get('barcode') ?? '' })
  const [stokAwal, setStokAwal] = useState(0)
  const [scan, setScan] = useState(false)
  const [simpan, setSimpan] = useState(false)
  const [kategoriBaru, setKategoriBaru] = useState('')

  const kategori = useLiveQuery(() => db.kategori.orderBy('nama').toArray(), [])

  useEffect(() => {
    if (!ubah) return
    db.produk.get(Number(id)).then((p) => {
      if (!p) return
      const { id: _i, stok: _s, dibuat: _d, diubah: _u, ...rest } = p
      setD(rest)
    })
  }, [id, ubah])

  const set = <K extends keyof DataProduk>(k: K, v: DataProduk[K]) => setD((s) => ({ ...s, [k]: v }))

  const margin = marginPersen(d.hargaModal, d.hargaJual)
  const valid = d.nama.trim() && d.satuan.trim() && d.hargaJual > 0

  async function kirim() {
    setSimpan(true)
    try {
      let kategoriId = d.kategoriId
      if (kategoriBaru.trim()) kategoriId = (await db.kategori.add({ nama: kategoriBaru.trim() })) as number
      const data: DataProduk = {
        ...d,
        kategoriId,
        nama: d.nama.trim(),
        satuan: d.satuan.trim(),
        barcode: d.barcode?.trim() || undefined,
        satuanLain: d.satuanLain.filter((s) => s.nama.trim() && s.isi > 0 && s.hargaJual > 0),
        hargaGrosir: d.hargaGrosir.filter((g) => g.minQty > 1 && g.harga > 0).sort((a, b) => a.minQty - b.minQty),
      }
      if (ubah) {
        await ubahProduk(db, Number(id), data)
        toast('Produk diperbarui')
        nav(-1)
      } else {
        const baru = await tambahProduk(db, data, stokAwal)
        toast('Produk ditambahkan')
        nav(`/produk/${baru}`, { replace: true })
      }
    } catch (e) {
      toast(pesanError(e), 'gagal')
    } finally {
      setSimpan(false)
    }
  }

  return (
    <Halaman
      judul={ubah ? 'Ubah produk' : 'Produk baru'}
      kembali
      bawah={
        <button className="btn-primary w-full" disabled={!valid || simpan} onClick={kirim}>
          Simpan
        </button>
      }
    >
      <section className="card space-y-3">
        <div>
          <label className="label" htmlFor="nama">
            Nama produk *
          </label>
          <input
            id="nama"
            className="input"
            value={d.nama}
            onChange={(e) => set('nama', e.target.value)}
            placeholder="mis. Indomie Goreng"
          />
        </div>
        <div>
          <label className="label" htmlFor="barcode">
            Barcode
          </label>
          <div className="flex gap-2">
            <input
              id="barcode"
              className="input"
              value={d.barcode ?? ''}
              onChange={(e) => set('barcode', e.target.value)}
              inputMode="numeric"
              placeholder="Scan atau ketik"
            />
            <button className="btn-secondary px-3" aria-label="Scan barcode" onClick={() => setScan(true)}>
              <Ikon nama="scan" />
            </button>
          </div>
        </div>
        <div>
          <label className="label" htmlFor="kategori">
            Kategori
          </label>
          <select
            id="kategori"
            className="input"
            value={kategoriBaru ? '__baru' : (d.kategoriId ?? '')}
            onChange={(e) => {
              if (e.target.value === '__baru') {
                setKategoriBaru(' ')
              } else {
                setKategoriBaru('')
                set('kategoriId', e.target.value ? Number(e.target.value) : null)
              }
            }}
          >
            <option value="">Tanpa kategori</option>
            {kategori?.map((k) => (
              <option key={k.id} value={k.id}>
                {k.nama}
              </option>
            ))}
            <option value="__baru">+ Kategori baru…</option>
          </select>
          {kategoriBaru && (
            <input
              className="input mt-2"
              autoFocus
              placeholder="Nama kategori baru, mis. Mie Instan"
              value={kategoriBaru.trimStart()}
              onChange={(e) => setKategoriBaru(e.target.value || ' ')}
            />
          )}
        </div>
      </section>

      <section className="card space-y-3">
        <div>
          <label className="label" htmlFor="satuan">
            Satuan jual terkecil *
          </label>
          <input
            id="satuan"
            className="input"
            list="satuan-umum"
            value={d.satuan}
            onChange={(e) => set('satuan', e.target.value)}
          />
          <datalist id="satuan-umum">
            {SATUAN_UMUM.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="label">Harga modal / {d.satuan || 'satuan'}</label>
            <InputAngka nilai={d.hargaModal} ubah={(n) => set('hargaModal', n)} placeholder="0" />
          </div>
          <div>
            <label className="label">Harga jual / {d.satuan || 'satuan'} *</label>
            <InputAngka nilai={d.hargaJual} ubah={(n) => set('hargaJual', n)} placeholder="0" />
          </div>
        </div>
        {d.hargaJual > 0 && d.hargaModal > 0 && (
          <p className={`text-sm ${margin < 0 ? 'font-semibold text-red-600' : 'text-slate-600'}`}>
            Untung {rupiah(d.hargaJual - d.hargaModal)} per {d.satuan} ({margin.toFixed(1)}%)
            {margin < 0 && ' — harga jual di bawah modal!'}
          </p>
        )}
        <div className="grid grid-cols-2 gap-2">
          {!ubah && (
            <div>
              <label className="label">Stok awal</label>
              <InputAngka nilai={stokAwal} ubah={setStokAwal} desimal placeholder="0" />
            </div>
          )}
          <div>
            <label className="label">Peringatan stok di bawah</label>
            <InputAngka nilai={d.stokMin} ubah={(n) => set('stokMin', n)} desimal placeholder="0" />
          </div>
        </div>
        {ubah && <p className="text-xs text-slate-500">Stok diubah lewat tombol "Stok masuk" / "Koreksi" di halaman produk.</p>}
      </section>

      <EditorSatuanLain satuanDasar={d.satuan} nilai={d.satuanLain} ubah={(v) => set('satuanLain', v)} />
      <EditorGrosir satuanDasar={d.satuan} nilai={d.hargaGrosir} ubah={(v) => set('hargaGrosir', v)} />

      {ubah && (
        <section className="card">
          <label className="flex items-center justify-between gap-3">
            <span>
              <span className="block font-semibold">Produk aktif</span>
              <span className="text-sm text-slate-500">Nonaktifkan jika sudah tidak dijual (riwayat tetap tersimpan)</span>
            </span>
            <input
              type="checkbox"
              className="h-6 w-6 accent-brand-700"
              checked={d.aktif}
              onChange={(e) => set('aktif', e.target.checked)}
            />
          </label>
        </section>
      )}

      <Scanner
        buka={scan}
        tutup={() => setScan(false)}
        hasil={(kode) => {
          set('barcode', kode)
          setScan(false)
        }}
      />
    </Halaman>
  )
}

function EditorSatuanLain({
  satuanDasar,
  nilai,
  ubah,
}: {
  satuanDasar: string
  nilai: SatuanLain[]
  ubah: (v: SatuanLain[]) => void
}) {
  const set = (i: number, x: Partial<SatuanLain>) => ubah(nilai.map((s, j) => (j === i ? { ...s, ...x } : s)))
  return (
    <section className="card space-y-3">
      <div>
        <p className="font-semibold">Satuan lain</p>
        <p className="text-sm text-slate-500">Contoh: jual per renceng (isi 10) atau per dus (isi 40).</p>
      </div>
      {nilai.map((s, i) => (
        <div key={i} className="space-y-2 rounded-xl bg-slate-50 p-3">
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label className="label">Nama satuan</label>
              <input
                className="input py-2"
                list="satuan-umum"
                value={s.nama}
                onChange={(e) => set(i, { nama: e.target.value })}
              />
            </div>
            <div className="w-24">
              <label className="label">Isi ({satuanDasar})</label>
              <InputAngka className="input py-2" nilai={s.isi} ubah={(n) => set(i, { isi: n })} />
            </div>
            <button
              aria-label="Hapus satuan"
              className="btn-ghost text-red-600"
              onClick={() => ubah(nilai.filter((_, j) => j !== i))}
            >
              <Ikon nama="hapus" ukuran={20} />
            </button>
          </div>
          <div>
            <label className="label">Harga jual / {s.nama || 'satuan'}</label>
            <InputAngka className="input py-2" nilai={s.hargaJual} ubah={(n) => set(i, { hargaJual: n })} />
          </div>
        </div>
      ))}
      <button className="btn-secondary w-full" onClick={() => ubah([...nilai, { nama: '', isi: 0, hargaJual: 0 }])}>
        + Tambah satuan
      </button>
    </section>
  )
}

function EditorGrosir({
  satuanDasar,
  nilai,
  ubah,
}: {
  satuanDasar: string
  nilai: HargaGrosir[]
  ubah: (v: HargaGrosir[]) => void
}) {
  const set = (i: number, x: Partial<HargaGrosir>) => ubah(nilai.map((g, j) => (j === i ? { ...g, ...x } : g)))
  return (
    <section className="card space-y-3">
      <div>
        <p className="font-semibold">Harga grosir</p>
        <p className="text-sm text-slate-500">Harga lebih murah jika beli banyak (per {satuanDasar}).</p>
      </div>
      {nilai.map((g, i) => (
        <div key={i} className="flex items-end gap-2">
          <div className="w-28">
            <label className="label">Min. beli</label>
            <InputAngka className="input py-2" nilai={g.minQty} ubah={(n) => set(i, { minQty: n })} />
          </div>
          <div className="flex-1">
            <label className="label">Harga / {satuanDasar}</label>
            <InputAngka className="input py-2" nilai={g.harga} ubah={(n) => set(i, { harga: n })} />
          </div>
          <button
            aria-label="Hapus harga grosir"
            className="btn-ghost text-red-600"
            onClick={() => ubah(nilai.filter((_, j) => j !== i))}
          >
            <Ikon nama="hapus" ukuran={20} />
          </button>
        </div>
      ))}
      <button className="btn-secondary w-full" onClick={() => ubah([...nilai, { minQty: 0, harga: 0 }])}>
        + Tambah harga grosir
      </button>
    </section>
  )
}
