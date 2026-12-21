import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { db, type JenisMutasiStok } from '../db'
import { Halaman, Ikon, InputAngka, Kosong, Modal, pesanError, Stat, toast } from '../components/ui'
import { angka, rupiah, tanggalJam } from '../lib/format'
import { marginPersen } from '../lib/harga'
import { sesuaikanStok } from '../lib/operasi'

const LABEL_MUTASI: Record<JenisMutasiStok, string> = {
  awal: 'Stok awal',
  jual: 'Terjual',
  batal: 'Transaksi batal',
  masuk: 'Stok masuk',
  koreksi: 'Koreksi stok',
  rusak: 'Rusak / hilang',
}

type Aksi = 'masuk' | 'rusak' | 'koreksi'

export default function DetailProduk() {
  const id = Number(useParams().id)
  const nav = useNavigate()
  const [aksi, setAksi] = useState<Aksi | null>(null)

  const p = useLiveQuery(() => db.produk.get(id).then((x) => x ?? null), [id])
  const kategori = useLiveQuery(async () => (p?.kategoriId ? db.kategori.get(p.kategoriId) : undefined), [p?.kategoriId])
  const mutasi = useLiveQuery(
    () => db.mutasiStok.where('produkId').equals(id).reverse().sortBy('waktu').then((x) => x.slice(0, 50)),
    [id],
  )

  if (p === undefined) return <Halaman judul="Produk" kembali><p /></Halaman>
  if (p === null) return <Halaman judul="Produk" kembali><Kosong judul="Produk tidak ditemukan" /></Halaman>

  const menipis = p.stok <= p.stokMin

  return (
    <Halaman
      judul={p.nama}
      kembali
      aksi={
        <button aria-label="Ubah produk" className="rounded-full p-2 active:bg-white/20" onClick={() => nav(`/produk/${id}/ubah`)}>
          <Ikon nama="edit" />
        </button>
      }
    >
      {!p.aktif && <p className="rounded-xl bg-slate-200 p-3 text-sm font-semibold">Produk nonaktif — tidak tampil di kasir.</p>}
      <div className="grid grid-cols-2 gap-2">
        <Stat
          label="Stok"
          nilai={`${angka(p.stok)} ${p.satuan}`}
          sub={menipis ? `Menipis (batas ${angka(p.stokMin)})` : `Batas ${angka(p.stokMin)}`}
          warna={menipis ? 'text-red-600' : ''}
        />
        <Stat label="Nilai stok (modal)" nilai={rupiah(Math.max(0, p.stok) * p.hargaModal)} />
        <Stat label="Harga jual" nilai={rupiah(p.hargaJual)} sub={`per ${p.satuan}`} />
        <Stat
          label="Harga modal"
          nilai={rupiah(p.hargaModal)}
          sub={`Margin ${marginPersen(p.hargaModal, p.hargaJual).toFixed(1)}%`}
        />
      </div>

      <div className="grid grid-cols-3 gap-2">
        <button className="btn-primary px-2 text-sm" onClick={() => setAksi('masuk')}>
          Stok masuk
        </button>
        <button className="btn-secondary px-2 text-sm" onClick={() => setAksi('koreksi')}>
          Koreksi
        </button>
        <button className="btn-secondary px-2 text-sm" onClick={() => setAksi('rusak')}>
          Rusak/hilang
        </button>
      </div>

      <section className="card space-y-1 text-sm">
        {kategori && <Baris k="Kategori" v={kategori.nama} />}
        {p.barcode && <Baris k="Barcode" v={p.barcode} />}
        {p.satuanLain.map((s) => (
          <Baris key={s.nama} k={`Per ${s.nama} (isi ${angka(s.isi)})`} v={rupiah(s.hargaJual)} />
        ))}
        {p.hargaGrosir.map((g) => (
          <Baris key={g.minQty} k={`Grosir ≥ ${angka(g.minQty)} ${p.satuan}`} v={`${rupiah(g.harga)} / ${p.satuan}`} />
        ))}
        {!kategori && !p.barcode && p.satuanLain.length === 0 && p.hargaGrosir.length === 0 && (
          <Link to={`/produk/${id}/ubah`} className="text-brand-700">
            Lengkapi barcode, kategori, satuan lain, atau harga grosir →
          </Link>
        )}
      </section>

      <section>
        <h2 className="mb-2 px-1 font-bold">Riwayat stok</h2>
        <div className="card divide-y divide-slate-100 p-0">
          {mutasi?.map((m) => (
            <div key={m.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
              <div>
                <p className="font-medium">{LABEL_MUTASI[m.jenis]}</p>
                <p className="text-xs text-slate-500">
                  {tanggalJam(m.waktu)}
                  {m.catatan ? ` · ${m.catatan}` : ''}
                </p>
              </div>
              <div className="text-right">
                <p className={`font-bold ${m.qty < 0 ? 'text-red-600' : 'text-brand-700'}`}>
                  {m.qty > 0 ? '+' : ''}
                  {angka(m.qty)}
                </p>
                <p className="text-xs text-slate-500">sisa {angka(m.stokSetelah)}</p>
              </div>
            </div>
          ))}
          {mutasi?.length === 0 && <p className="p-4 text-center text-sm text-slate-500">Belum ada riwayat</p>}
        </div>
      </section>

      <ModalStok
        aksi={aksi}
        tutup={() => setAksi(null)}
        satuan={p.satuan}
        stok={p.stok}
        modal={p.hargaModal}
        simpan={async (nilai, catatan, modalBaru) => {
          try {
            await sesuaikanStok(db, id, aksi!, nilai, catatan || undefined, modalBaru)
            toast('Stok diperbarui')
            setAksi(null)
          } catch (e) {
            toast(pesanError(e), 'gagal')
          }
        }}
      />
    </Halaman>
  )
}

function Baris({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-3 py-1">
      <span className="text-slate-500">{k}</span>
      <span className="text-right font-medium">{v}</span>
    </div>
  )
}

function ModalStok({
  aksi,
  tutup,
  satuan,
  stok,
  modal,
  simpan,
}: {
  aksi: Aksi | null
  tutup: () => void
  satuan: string
  stok: number
  modal: number
  simpan: (nilai: number, catatan: string, modalBaru?: number) => void
}) {
  const [nilai, setNilai] = useState(0)
  const [catatan, setCatatan] = useState('')
  const [modalBaru, setModalBaru] = useState(0)

  const judul = aksi === 'masuk' ? 'Stok masuk (kulakan)' : aksi === 'koreksi' ? 'Koreksi stok' : 'Barang rusak / hilang'

  return (
    <Modal
      buka={aksi !== null}
      tutup={() => {
        setNilai(0)
        setCatatan('')
        setModalBaru(0)
        tutup()
      }}
      judul={judul}
    >
      <p className="text-sm text-slate-600">
        Stok tercatat sekarang: <b>{angka(stok)} {satuan}</b>
      </p>
      <div>
        <label className="label">
          {aksi === 'koreksi' ? `Jumlah fisik sebenarnya (${satuan})` : `Jumlah (${satuan})`}
        </label>
        <InputAngka nilai={nilai} ubah={setNilai} desimal autoFocus placeholder="0" />
      </div>
      {aksi === 'masuk' && (
        <div>
          <label className="label">Harga modal baru per {satuan} (opsional)</label>
          <InputAngka nilai={modalBaru} ubah={setModalBaru} placeholder={String(modal)} />
          <p className="mt-1 text-xs text-slate-500">
            Jika diisi, harga modal dihitung ulang dengan rata-rata tertimbang.
          </p>
        </div>
      )}
      <div>
        <label className="label">Catatan</label>
        <input
          className="input"
          value={catatan}
          onChange={(e) => setCatatan(e.target.value)}
          placeholder={aksi === 'masuk' ? 'mis. Kulakan di Toko Makmur' : aksi === 'koreksi' ? 'mis. Stok opname' : 'mis. Kemasan sobek'}
        />
      </div>
      {aksi === 'koreksi' && (
        <p className="text-sm text-slate-600">
          Selisih: <b>{nilai - stok > 0 ? '+' : ''}{angka(nilai - stok)} {satuan}</b>
        </p>
      )}
      <button
        className="btn-primary w-full"
        disabled={aksi === 'koreksi' ? nilai < 0 : nilai <= 0}
        onClick={() => {
          simpan(nilai, catatan, aksi === 'masuk' && modalBaru > 0 ? modalBaru : undefined)
          setNilai(0)
          setCatatan('')
          setModalBaru(0)
        }}
      >
        Simpan
      </button>
    </Modal>
  )
}
