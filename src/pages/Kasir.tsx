import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { db, type ItemTransaksi, type MetodeBayar, type Produk } from '../db'
import { Scanner } from '../components/Scanner'
import { Cari, Halaman, Ikon, InputAngka, konfirmasi, Kosong, Modal, pesanError, toast } from '../components/ui'
import { PilihPelanggan } from '../components/PilihPelanggan'
import { angka, linkWa, rupiah } from '../lib/format'
import { buatItem, daftarSatuan, itemManual, totalKeranjang } from '../lib/harga'
import { useKeranjang, type BarisKeranjang } from '../lib/keranjang'
import { saldoPelanggan, simpanTransaksi } from '../lib/operasi'
import { ambilInfoWarung } from '../lib/pengaturan'
import { NAMA_METODE, teksStruk } from '../lib/struk'
import { bagikanTeks } from '../lib/bagikan'

export default function Kasir() {
  const nav = useNavigate()
  const keranjang = useKeranjang()
  const [cari, setCari] = useState('')
  const [kategoriId, setKategoriId] = useState<number | null>(null)
  const [scan, setScan] = useState(false)
  const [lihatKeranjang, setLihatKeranjang] = useState(false)
  const [bayar, setBayar] = useState(false)
  const [manual, setManual] = useState(false)
  const [selesaiId, setSelesaiId] = useState<number | null>(null)
  const [tidakDikenal, setTidakDikenal] = useState<string | null>(null)

  const produk = useLiveQuery(() => db.produk.filter((p) => p.aktif).toArray(), [])
  const kategori = useLiveQuery(() => db.kategori.orderBy('nama').toArray(), [])
  const terlaris = useLiveQuery(hitungTerlaris, [])

  const peta = useMemo(() => new Map((produk ?? []).map((p) => [p.id!, p])), [produk])

  const tampil = useMemo(() => {
    if (!produk) return []
    const q = cari.trim().toLowerCase()
    let hasil = produk.filter(
      (p) =>
        (kategoriId === null || p.kategoriId === kategoriId) &&
        (!q || p.nama.toLowerCase().includes(q) || p.barcode === q),
    )
    const skor = terlaris ?? new Map<number, number>()
    hasil = hasil.sort((a, b) => (skor.get(b.id!) ?? 0) - (skor.get(a.id!) ?? 0) || a.nama.localeCompare(b.nama))
    return hasil
  }, [produk, cari, kategoriId, terlaris])

  const items: ItemTransaksi[] = useMemo(
    () => keranjang.baris.flatMap((b) => itemDariBaris(b, peta) ?? []),
    [keranjang.baris, peta],
  )
  const { subtotal, total } = totalKeranjang(items, keranjang.diskon)
  const jumlahItem = keranjang.baris.reduce((s, b) => s + b.qty, 0)

  function tambah(p: Produk) {
    keranjang.tambahProduk(p.id!)
    navigator.vibrate?.(20)
  }

  function hasilScan(kode: string) {
    setScan(false)
    const p = produk?.find((x) => x.barcode === kode)
    if (p) {
      tambah(p)
      toast(`+1 ${p.nama}`)
    } else setTidakDikenal(kode)
  }

  const qtyDiKeranjang = (id: number) =>
    keranjang.baris.reduce((s, b) => s + (b.jenis === 'produk' && b.produkId === id ? b.qty : 0), 0)

  return (
    <Halaman
      judul="Kasir"
      aksi={
        <button aria-label="Scan barcode" className="rounded-full p-2 active:bg-white/20" onClick={() => setScan(true)}>
          <Ikon nama="scan" />
        </button>
      }
      bawah={
        keranjang.baris.length > 0 && (
          <button className="btn-primary w-full justify-between" onClick={() => setLihatKeranjang(true)}>
            <span>
              {angka(jumlahItem)} item · {rupiah(total)}
            </span>
            <span>Bayar →</span>
          </button>
        )
      }
    >
      <div className="flex gap-2">
        <Cari nilai={cari} ubah={setCari} placeholder="Cari produk / barcode" />
        <button className="btn-secondary px-3" onClick={() => setManual(true)} aria-label="Item manual">
          <Ikon nama="tambah" />
        </button>
      </div>

      {kategori && kategori.length > 0 && (
        <div className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1">
          <button className={kategoriId === null ? 'chip-active' : 'chip'} onClick={() => setKategoriId(null)}>
            Semua
          </button>
          {kategori.map((k) => (
            <button
              key={k.id}
              className={kategoriId === k.id ? 'chip-active' : 'chip'}
              onClick={() => setKategoriId(k.id!)}
            >
              {k.nama}
            </button>
          ))}
        </div>
      )}

      {produk && produk.length === 0 ? (
        <Kosong
          judul="Belum ada produk"
          isi={
            <button className="btn-primary mt-2" onClick={() => nav('/produk/baru')}>
              Tambah produk pertama
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {tampil.map((p) => {
            const di = qtyDiKeranjang(p.id!)
            const menipis = p.stok <= p.stokMin
            return (
              <button
                key={p.id}
                onClick={() => tambah(p)}
                className={`card relative flex min-h-24 flex-col items-start p-3 text-left active:bg-brand-50 ${
                  di ? 'ring-2 ring-brand-600' : ''
                }`}
              >
                {di > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-6 min-w-6 items-center justify-center rounded-full bg-brand-700 px-1.5 text-xs font-bold text-white">
                    {angka(di)}
                  </span>
                )}
                <span className="line-clamp-2 font-semibold leading-tight">{p.nama}</span>
                <span className="mt-auto pt-1 font-bold text-brand-700">{rupiah(p.hargaJual)}</span>
                <span className={`text-xs ${menipis ? 'font-semibold text-red-600' : 'text-slate-500'}`}>
                  Stok {angka(p.stok)} {p.satuan}
                </span>
              </button>
            )
          })}
          {tampil.length === 0 && produk && (
            <p className="col-span-2 py-8 text-center text-slate-500">Produk tidak ditemukan</p>
          )}
        </div>
      )}

      <Scanner buka={scan} tutup={() => setScan(false)} hasil={hasilScan} />

      <Modal buka={tidakDikenal !== null} tutup={() => setTidakDikenal(null)} judul="Barcode belum terdaftar">
        <p>
          Barcode <b>{tidakDikenal}</b> belum ada di daftar produk.
        </p>
        <button
          className="btn-primary w-full"
          onClick={() => nav(`/produk/baru?barcode=${encodeURIComponent(tidakDikenal ?? '')}`)}
        >
          Tambah sebagai produk baru
        </button>
        <button className="btn-secondary w-full" onClick={() => setTidakDikenal(null)}>
          Batal
        </button>
      </Modal>

      <ModalManual
        buka={manual}
        tutup={() => setManual(false)}
        simpan={(nama, harga, modal, qty) => {
          keranjang.tambahManual(nama, harga, modal, qty)
          setManual(false)
        }}
      />

      <Modal buka={lihatKeranjang} tutup={() => setLihatKeranjang(false)} judul="Keranjang">
        {keranjang.baris.map((b) => (
          <BarisItem
            key={b.kunci}
            baris={b}
            produk={b.jenis === 'produk' ? peta.get(b.produkId) : undefined}
            item={itemDariBaris(b, peta)}
            ubah={(x) => keranjang.ubah(b.kunci, x)}
            hapus={() => keranjang.hapus(b.kunci)}
          />
        ))}
        {keranjang.baris.length === 0 && <p className="text-center text-slate-500">Keranjang kosong</p>}
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <span className="text-slate-600">Subtotal</span>
          <span className="font-semibold">{rupiah(subtotal)}</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="diskon" className="text-slate-600">
            Diskon (Rp)
          </label>
          <InputAngka
            id="diskon"
            className="input w-36 py-2 text-right"
            nilai={keranjang.diskon}
            ubah={keranjang.setDiskon}
            placeholder="0"
          />
        </div>
        <div className="flex items-center justify-between text-lg font-bold">
          <span>Total</span>
          <span>{rupiah(total)}</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            className="btn-secondary"
            onClick={async () => {
              if (await konfirmasi('Kosongkan keranjang?', { ya: 'Kosongkan', bahaya: true })) {
                keranjang.kosongkan()
                setLihatKeranjang(false)
              }
            }}
          >
            Kosongkan
          </button>
          <button
            className="btn-primary"
            disabled={items.length === 0}
            onClick={() => {
              setLihatKeranjang(false)
              setBayar(true)
            }}
          >
            Lanjut bayar
          </button>
        </div>
      </Modal>

      <ModalBayar
        buka={bayar}
        tutup={() => setBayar(false)}
        total={total}
        simpan={async (metode, dibayar, pelangganId) => {
          try {
            const id = await simpanTransaksi(db, {
              items,
              diskon: keranjang.diskon,
              metode,
              dibayar,
              pelangganId,
            })
            keranjang.kosongkan()
            setBayar(false)
            setSelesaiId(id)
          } catch (e) {
            toast(pesanError(e), 'gagal')
          }
        }}
      />

      <ModalSelesai id={selesaiId} tutup={() => setSelesaiId(null)} />
    </Halaman>
  )
}

/** Skor produk terlaris 30 hari terakhir, untuk mengurutkan tombol produk di kasir. */
async function hitungTerlaris(): Promise<Map<number, number>> {
  const m = new Map<number, number>()
  const sejak = Date.now() - 30 * 86_400_000
  await db.transaksi
    .where('waktu')
    .aboveOrEqual(sejak)
    .each((t) => {
      if (t.status !== 'selesai') return
      for (const i of t.items) m.set(i.produkId, (m.get(i.produkId) ?? 0) + 1)
    })
  return m
}

function itemDariBaris(b: BarisKeranjang, peta: Map<number, Produk>): ItemTransaksi | null {
  if (b.jenis === 'manual') return itemManual(b.nama, b.harga, b.modal, b.qty)
  const p = peta.get(b.produkId)
  if (!p) return null
  const satuan = daftarSatuan(p)[b.satuanIdx] ?? daftarSatuan(p)[0]
  return buatItem(p, satuan, b.qty)
}

function BarisItem({
  baris,
  produk,
  item,
  ubah,
  hapus,
}: {
  baris: BarisKeranjang
  produk?: Produk
  item: ItemTransaksi | null
  ubah: (x: { qty?: number; satuanIdx?: number }) => void
  hapus: () => void
}) {
  if (!item) {
    return (
      <div className="flex items-center justify-between rounded-xl bg-red-50 p-3 text-sm text-red-700">
        Produk sudah dihapus
        <button className="font-semibold" onClick={hapus}>
          Hapus
        </button>
      </div>
    )
  }
  const satuan = produk ? daftarSatuan(produk) : []
  const kebutuhan = item.qty * item.isi
  const kurang = produk && kebutuhan > produk.stok
  return (
    <div className="rounded-xl bg-slate-50 p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold leading-tight">{item.nama}</p>
          <p className="text-sm text-slate-500">
            {rupiah(item.hargaJual)} / {item.satuan}
          </p>
          {kurang && <p className="text-xs font-semibold text-amber-600">Stok tercatat hanya {angka(produk.stok)}</p>}
        </div>
        <p className="font-bold">{rupiah(item.subtotal)}</p>
      </div>
      <div className="mt-2 flex items-center gap-2">
        {baris.jenis === 'produk' && satuan.length > 1 && (
          <select
            aria-label="Satuan"
            className="input w-auto py-2"
            value={baris.satuanIdx}
            onChange={(e) => ubah({ satuanIdx: Number(e.target.value) })}
          >
            {satuan.map((s, i) => (
              <option key={s.nama} value={i}>
                {s.nama}
              </option>
            ))}
          </select>
        )}
        <div className="ml-auto flex items-center gap-1">
          <button
            aria-label="Kurangi"
            className="btn-secondary h-10 w-10 p-0"
            onClick={() => (baris.qty <= 1 ? hapus() : ubah({ qty: baris.qty - 1 }))}
          >
            <Ikon nama={baris.qty <= 1 ? 'hapus' : 'kurang'} ukuran={18} />
          </button>
          <InputAngka
            aria-label="Jumlah"
            desimal
            className="input w-16 py-2 text-center"
            nilai={baris.qty}
            ubah={(n) => n > 0 && ubah({ qty: n })}
          />
          <button aria-label="Tambah" className="btn-secondary h-10 w-10 p-0" onClick={() => ubah({ qty: baris.qty + 1 })}>
            <Ikon nama="tambah" ukuran={18} />
          </button>
        </div>
      </div>
    </div>
  )
}

function ModalManual({
  buka,
  tutup,
  simpan,
}: {
  buka: boolean
  tutup: () => void
  simpan: (nama: string, harga: number, modal: number, qty: number) => void
}) {
  const [nama, setNama] = useState('')
  const [harga, setHarga] = useState(0)
  const [modal, setModal] = useState(0)
  const [qty, setQty] = useState(1)
  return (
    <Modal buka={buka} tutup={tutup} judul="Item manual">
      <p className="text-sm text-slate-500">Untuk barang yang belum ada di daftar produk. Tidak memotong stok.</p>
      <div>
        <label className="label">Nama barang</label>
        <input className="input" value={nama} onChange={(e) => setNama(e.target.value)} placeholder="mis. Es batu" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="label">Harga jual</label>
          <InputAngka nilai={harga} ubah={setHarga} placeholder="0" />
        </div>
        <div>
          <label className="label">Jumlah</label>
          <InputAngka nilai={qty} ubah={setQty} desimal />
        </div>
      </div>
      <div>
        <label className="label">Harga modal (opsional, untuk hitung laba)</label>
        <InputAngka nilai={modal} ubah={setModal} placeholder="0" />
      </div>
      <button
        className="btn-primary w-full"
        disabled={!nama.trim() || harga <= 0 || qty <= 0}
        onClick={() => {
          simpan(nama.trim(), harga, modal, qty)
          setNama('')
          setHarga(0)
          setModal(0)
          setQty(1)
        }}
      >
        Masukkan ke keranjang
      </button>
    </Modal>
  )
}

/** Pecahan uang yang mungkin diberikan pembeli, untuk tombol cepat. */
export function saranUang(total: number): number[] {
  const hasil = new Set<number>([total])
  for (const pecahan of [1000, 2000, 5000, 10000, 20000, 50000, 100000]) {
    const n = Math.ceil(total / pecahan) * pecahan
    if (n > total) hasil.add(n)
  }
  return [...hasil].sort((a, b) => a - b).slice(0, 6)
}

function ModalBayar({
  buka,
  tutup,
  total,
  simpan,
}: {
  buka: boolean
  tutup: () => void
  total: number
  simpan: (metode: MetodeBayar, dibayar: number, pelangganId: number | null) => Promise<void>
}) {
  const [metode, setMetode] = useState<MetodeBayar>('tunai')
  const [uang, setUang] = useState(0)
  const [pelangganId, setPelangganId] = useState<number | null>(null)
  const [proses, setProses] = useState(false)

  const pelanggan = useLiveQuery(
    async () => {
      if (!pelangganId) return null
      const p = await db.pelanggan.get(pelangganId)
      return p ? { ...p, saldo: await saldoPelanggan(db, pelangganId) } : null
    },
    [pelangganId],
  )

  const kembalian = uang - total
  const utangBaru = Math.max(0, total - uang)
  const lewatLimit =
    metode === 'kasbon' && pelanggan && pelanggan.limitUtang > 0 && pelanggan.saldo + utangBaru > pelanggan.limitUtang

  const bisa =
    !proses &&
    (metode === 'tunai' ? uang >= total : metode === 'kasbon' ? !!pelangganId && uang < total : true)

  return (
    <Modal buka={buka} tutup={tutup} judul="Pembayaran">
      <div className="rounded-2xl bg-brand-50 p-4 text-center">
        <p className="text-sm text-brand-800">Total belanja</p>
        <p className="text-3xl font-bold text-brand-800">{rupiah(total)}</p>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {(Object.keys(NAMA_METODE) as MetodeBayar[]).map((m) => (
          <button
            key={m}
            className={`${metode === m ? 'chip-active' : 'chip'} py-2.5`}
            onClick={() => {
              setMetode(m)
              setUang(0)
            }}
          >
            {NAMA_METODE[m]}
          </button>
        ))}
      </div>

      {metode === 'tunai' && (
        <>
          <div>
            <label className="label" htmlFor="uang">
              Uang diterima
            </label>
            <InputAngka id="uang" className="input text-xl font-bold" nilai={uang} ubah={setUang} placeholder="0" />
          </div>
          <div className="grid grid-cols-3 gap-2">
            {saranUang(total).map((n) => (
              <button key={n} className="chip py-2" onClick={() => setUang(n)}>
                {n === total ? 'Uang pas' : rupiah(n)}
              </button>
            ))}
          </div>
          <div
            className={`flex justify-between rounded-xl p-3 text-lg font-bold ${
              kembalian >= 0 ? 'bg-slate-100' : 'bg-red-50 text-red-700'
            }`}
          >
            <span>{kembalian >= 0 ? 'Kembalian' : 'Kurang'}</span>
            <span>{rupiah(Math.abs(kembalian))}</span>
          </div>
        </>
      )}

      {(metode === 'qris' || metode === 'transfer') && (
        <p className="rounded-xl bg-slate-100 p-3 text-sm text-slate-600">
          Pastikan dana {rupiah(total)} sudah masuk sebelum menyimpan transaksi.
        </p>
      )}

      {metode === 'kasbon' && (
        <>
          <PilihPelanggan nilai={pelangganId} ubah={setPelangganId} />
          {pelanggan && (
            <p className="text-sm text-slate-600">
              Kasbon saat ini: <b>{rupiah(pelanggan.saldo)}</b>
              {pelanggan.limitUtang > 0 && <> · batas {rupiah(pelanggan.limitUtang)}</>}
            </p>
          )}
          <div>
            <label className="label">Uang muka (opsional)</label>
            <InputAngka nilai={uang} ubah={setUang} placeholder="0" />
          </div>
          <div className="flex justify-between rounded-xl bg-amber-50 p-3 font-bold text-amber-800">
            <span>Dicatat sebagai kasbon</span>
            <span>{rupiah(utangBaru)}</span>
          </div>
          {lewatLimit && (
            <p className="flex items-center gap-2 text-sm font-semibold text-red-600">
              <Ikon nama="peringatan" ukuran={18} /> Melebihi batas kasbon pelanggan ini
            </p>
          )}
        </>
      )}

      <button
        className="btn-primary w-full py-4 text-lg"
        disabled={!bisa}
        onClick={async () => {
          setProses(true)
          await simpan(metode, metode === 'qris' || metode === 'transfer' ? total : uang, pelangganId)
          setProses(false)
          setUang(0)
          setPelangganId(null)
          setMetode('tunai')
        }}
      >
        Simpan transaksi
      </button>
    </Modal>
  )
}

function ModalSelesai({ id, tutup }: { id: number | null; tutup: () => void }) {
  const data = useLiveQuery(async () => {
    if (!id) return null
    const t = await db.transaksi.get(id)
    if (!t) return null
    const p = t.pelangganId ? await db.pelanggan.get(t.pelangganId) : undefined
    const saldo = p ? await saldoPelanggan(db, p.id!) : undefined
    return { t, p, saldo, info: await ambilInfoWarung() }
  }, [id])

  const t = data?.t
  return (
    <Modal buka={id !== null} tutup={tutup} judul="Transaksi berhasil">
      {t && data && (
        <>
          <div className="text-center">
            <p className="text-sm text-slate-500">{t.nomor}</p>
            {t.metode === 'tunai' ? (
              <>
                <p className="mt-2 text-slate-600">Kembalian</p>
                <p className="text-4xl font-bold text-brand-700">{rupiah(t.kembalian)}</p>
              </>
            ) : (
              <p className="mt-2 text-2xl font-bold text-brand-700">
                {rupiah(t.total)} · {NAMA_METODE[t.metode]}
              </p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <a
              className="btn-secondary"
              href={linkWa(data.p?.noWa, teksStruk(t, data.info, data.p?.nama, data.saldo))}
              target="_blank"
              rel="noreferrer"
            >
              <Ikon nama="wa" ukuran={18} /> Kirim WA
            </a>
            <button
              className="btn-secondary"
              onClick={() => bagikanTeks(teksStruk(t, data.info, data.p?.nama, data.saldo), `Struk ${t.nomor}`)}
            >
              <Ikon nama="struk" ukuran={18} /> Cetak/Bagikan
            </button>
          </div>
          <button className="btn-primary w-full py-4 text-lg" onClick={tutup}>
            Transaksi baru
          </button>
        </>
      )}
    </Modal>
  )
}
