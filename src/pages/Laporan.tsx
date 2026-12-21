import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { db, type MetodeBayar } from '../db'
import { Halaman, Stat } from '../components/ui'
import { akhirHari, angka, awalHari, dariInputTanggal, keInputTanggal, rupiah, tanggal } from '../lib/format'
import { hitungLaporan } from '../lib/laporan'
import { semuaSaldo } from '../lib/operasi'
import { NAMA_METODE } from '../lib/struk'

type Periode = 'hari' | 'kemarin' | '7hari' | 'bulan' | 'bulanLalu' | 'pilih'

const LABEL: Record<Periode, string> = {
  hari: 'Hari ini',
  kemarin: 'Kemarin',
  '7hari': '7 hari',
  bulan: 'Bulan ini',
  bulanLalu: 'Bulan lalu',
  pilih: 'Pilih tanggal',
}

export function rentang(p: Periode, sekarang = Date.now()): [number, number] {
  const hari = awalHari(sekarang)
  const d = new Date(sekarang)
  switch (p) {
    case 'hari':
      return [hari, akhirHari(sekarang)]
    case 'kemarin':
      return [awalHari(hari - 1), hari - 1]
    case '7hari':
      return [awalHari(hari - 6 * 86_400_000), akhirHari(sekarang)]
    case 'bulan':
      return [new Date(d.getFullYear(), d.getMonth(), 1).getTime(), akhirHari(sekarang)]
    case 'bulanLalu':
      return [new Date(d.getFullYear(), d.getMonth() - 1, 1).getTime(), new Date(d.getFullYear(), d.getMonth(), 1).getTime() - 1]
    default:
      return [hari, akhirHari(sekarang)]
  }
}

export default function LaporanPage() {
  const [periode, setPeriode] = useState<Periode>('hari')
  const [dari, setDari] = useState(keInputTanggal(Date.now()))
  const [sampai, setSampai] = useState(keInputTanggal(Date.now()))
  const [urut, setUrut] = useState<'qty' | 'laba'>('qty')

  const [mulai, akhir] =
    periode === 'pilih' ? [dariInputTanggal(dari), akhirHari(dariInputTanggal(sampai))] : rentang(periode)

  const transaksi = useLiveQuery(() => db.transaksi.where('waktu').between(mulai, akhir, true, true).toArray(), [mulai, akhir])
  const laporan = useMemo(() => (transaksi ? hitungLaporan(transaksi) : null), [transaksi])

  const lainnya = useLiveQuery(async () => {
    const saldo = await semuaSaldo(db)
    let piutang = 0
    for (const s of saldo.values()) if (s > 0) piutang += s
    let nilaiStok = 0
    await db.produk.each((p) => {
      if (p.aktif && p.stok > 0) nilaiStok += p.stok * p.hargaModal
    })
    return { piutang, nilaiStok }
  }, [])

  const produkUrut = useMemo(
    () =>
      [...(laporan?.produk ?? [])].sort((a, b) => (urut === 'qty' ? b.qtyDasar - a.qtyDasar : b.laba - a.laba)).slice(0, 10),
    [laporan, urut],
  )

  const l = laporan
  const margin = l && l.omzet > 0 ? (l.labaKotor / l.omzet) * 100 : 0

  return (
    <Halaman judul="Laporan">
      <div className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1">
        {(Object.keys(LABEL) as Periode[]).map((p) => (
          <button key={p} className={periode === p ? 'chip-active' : 'chip'} onClick={() => setPeriode(p)}>
            {LABEL[p]}
          </button>
        ))}
      </div>
      {periode === 'pilih' ? (
        <div className="grid grid-cols-2 gap-2">
          <input type="date" aria-label="Dari tanggal" className="input" value={dari} onChange={(e) => e.target.value && setDari(e.target.value)} />
          <input type="date" aria-label="Sampai tanggal" className="input" value={sampai} onChange={(e) => e.target.value && setSampai(e.target.value)} />
        </div>
      ) : (
        <p className="px-1 text-sm text-slate-500">
          {tanggal(mulai) === tanggal(akhir) ? tanggal(mulai) : `${tanggal(mulai)} – ${tanggal(akhir)}`}
        </p>
      )}

      {l && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Omzet" nilai={rupiah(l.omzet)} sub={l.diskon > 0 ? `setelah diskon ${rupiah(l.diskon)}` : undefined} />
            <Stat
              label="Laba kotor"
              nilai={rupiah(l.labaKotor)}
              sub={`margin ${margin.toFixed(1)}%`}
              warna={l.labaKotor < 0 ? 'text-red-600' : 'text-brand-700'}
            />
            <Stat label="Transaksi" nilai={angka(l.jumlahTransaksi)} />
            <Stat label="Rata-rata / transaksi" nilai={rupiah(l.jumlahTransaksi ? l.omzet / l.jumlahTransaksi : 0)} />
          </div>
          <p className="px-1 text-xs text-slate-500">
            Laba kotor = omzet − harga modal barang terjual. Belum dikurangi biaya operasional (listrik, sewa, dll).
          </p>

          <section className="card space-y-2">
            <h2 className="font-bold">Metode pembayaran</h2>
            {(Object.keys(NAMA_METODE) as MetodeBayar[]).map((m) => (
              <div key={m} className="flex justify-between text-sm">
                <span className="text-slate-600">{NAMA_METODE[m]}</span>
                <span className="font-semibold">{rupiah(l.perMetode[m])}</span>
              </div>
            ))}
            <p className="border-t border-slate-100 pt-2 text-xs text-slate-500">
              Uang tunai yang seharusnya ada di laci dari penjualan: <b>{rupiah(l.perMetode.tunai)}</b> (belum termasuk
              uang muka kasbon dan pembayaran kasbon)
            </p>
          </section>

          <section className="card space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="font-bold">Produk teratas</h2>
              <div className="flex gap-1">
                <button className={urut === 'qty' ? 'chip-active' : 'chip'} onClick={() => setUrut('qty')}>
                  Terlaris
                </button>
                <button className={urut === 'laba' ? 'chip-active' : 'chip'} onClick={() => setUrut('laba')}>
                  Laba
                </button>
              </div>
            </div>
            {produkUrut.map((p, i) => (
              <div key={p.produkId} className="flex items-center gap-3 text-sm">
                <span className="w-5 text-slate-400">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate">{p.nama}</span>
                <span className="text-right">
                  <span className="block font-semibold">{urut === 'qty' ? angka(p.qtyDasar) : rupiah(p.laba)}</span>
                  <span className="block text-xs text-slate-500">{urut === 'qty' ? rupiah(p.omzet) : `${angka(p.qtyDasar)} terjual`}</span>
                </span>
              </div>
            ))}
            {produkUrut.length === 0 && <p className="text-sm text-slate-500">Belum ada penjualan di periode ini</p>}
          </section>

          {l.perHari.length > 1 && (
            <section className="card space-y-2">
              <h2 className="font-bold">Per hari</h2>
              <div className="grid grid-cols-3 text-xs font-semibold text-slate-500">
                <span>Tanggal</span>
                <span className="text-right">Omzet</span>
                <span className="text-right">Laba</span>
              </div>
              {[...l.perHari].reverse().map((h) => (
                <div key={h.hari} className="grid grid-cols-3 text-sm">
                  <span>{tanggal(h.hari)}</span>
                  <span className="text-right">{rupiah(h.omzet)}</span>
                  <span className="text-right">{rupiah(h.laba)}</span>
                </div>
              ))}
            </section>
          )}
        </>
      )}

      {lainnya && (
        <div className="grid grid-cols-2 gap-2">
          <Link to="/kasbon">
            <Stat label="Kasbon belum dibayar" nilai={rupiah(lainnya.piutang)} sub="saat ini" warna="text-amber-700" />
          </Link>
          <Link to="/produk">
            <Stat label="Nilai stok (modal)" nilai={rupiah(lainnya.nilaiStok)} sub="saat ini" />
          </Link>
        </div>
      )}
    </Halaman>
  )
}
