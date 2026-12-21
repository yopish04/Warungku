import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { db } from '../db'
import { Halaman, Ikon, Kosong, Modal, pesanError, toast } from '../components/ui'
import { bagikanTeks } from '../lib/bagikan'
import { angka, linkWa, rupiah, tanggalJam } from '../lib/format'
import { batalkanTransaksi, saldoPelanggan } from '../lib/operasi'
import { ambilInfoWarung } from '../lib/pengaturan'
import { NAMA_METODE, teksStruk } from '../lib/struk'

export default function DetailTransaksi() {
  const id = Number(useParams().id)
  const [batal, setBatal] = useState(false)
  const [alasan, setAlasan] = useState('')

  const data = useLiveQuery(async () => {
    const t = await db.transaksi.get(id)
    if (!t) return null
    const p = t.pelangganId ? await db.pelanggan.get(t.pelangganId) : undefined
    const saldo = p ? await saldoPelanggan(db, p.id!) : undefined
    return { t, p, saldo, info: await ambilInfoWarung() }
  }, [id])

  if (data === undefined) return <Halaman judul="Transaksi" kembali><p /></Halaman>
  if (data === null) return <Halaman judul="Transaksi" kembali><Kosong judul="Transaksi tidak ditemukan" /></Halaman>

  const { t, p, saldo, info } = data
  const modal = t.items.reduce((s, i) => s + i.hargaModal * i.qty, 0)
  const struk = teksStruk(t, info, p?.nama, saldo)

  return (
    <Halaman judul={t.nomor} kembali>
      {t.status === 'batal' && (
        <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
          <b>Transaksi dibatalkan.</b> {t.alasanBatal}
        </div>
      )}
      <section className="card space-y-2">
        <div className="flex justify-between text-sm text-slate-500">
          <span>{tanggalJam(t.waktu)}</span>
          <span>{NAMA_METODE[t.metode]}</span>
        </div>
        {p && (
          <Link to={`/kasbon/${p.id}`} className="block text-sm text-brand-700">
            Pelanggan: {p.nama} →
          </Link>
        )}
        <div className="divide-y divide-slate-100">
          {t.items.map((i, k) => (
            <div key={k} className="flex justify-between gap-3 py-2 text-sm">
              <div>
                <p className="font-medium">{i.nama}</p>
                <p className="text-slate-500">
                  {angka(i.qty)} {i.satuan} × {rupiah(i.hargaJual)}
                </p>
              </div>
              <p className="font-semibold">{rupiah(i.subtotal)}</p>
            </div>
          ))}
        </div>
        <div className="space-y-1 border-t border-slate-200 pt-2 text-sm">
          {t.diskon > 0 && (
            <>
              <Baris k="Subtotal" v={rupiah(t.subtotal)} />
              <Baris k="Diskon" v={`−${rupiah(t.diskon)}`} />
            </>
          )}
          <Baris k="Total" v={rupiah(t.total)} tebal />
          <Baris k="Dibayar" v={rupiah(t.dibayar)} />
          {t.metode === 'tunai' && <Baris k="Kembalian" v={rupiah(t.kembalian)} />}
          {t.metode === 'kasbon' && <Baris k="Kasbon" v={rupiah(t.total - t.dibayar)} />}
          <Baris k="Laba kotor" v={rupiah(t.total - modal)} />
        </div>
      </section>

      <div className="grid grid-cols-2 gap-2">
        <a className="btn-secondary" href={linkWa(p?.noWa, struk)} target="_blank" rel="noreferrer">
          <Ikon nama="wa" ukuran={18} /> Kirim WA
        </a>
        <button className="btn-secondary" onClick={() => bagikanTeks(struk, `Struk ${t.nomor}`)}>
          <Ikon nama="struk" ukuran={18} /> Cetak/Bagikan
        </button>
      </div>

      {t.status === 'selesai' && (
        <button className="btn-ghost w-full text-red-600" onClick={() => setBatal(true)}>
          Batalkan transaksi
        </button>
      )}

      <Modal buka={batal} tutup={() => setBatal(false)} judul="Batalkan transaksi?">
        <p className="text-sm text-slate-600">
          Stok barang akan dikembalikan{t.metode === 'kasbon' ? ' dan kasbon pelanggan dikurangi' : ''}. Transaksi tetap
          tersimpan dengan tanda batal.
        </p>
        <div>
          <label className="label">Alasan</label>
          <input
            className="input"
            value={alasan}
            onChange={(e) => setAlasan(e.target.value)}
            placeholder="mis. Salah input / barang dikembalikan"
          />
        </div>
        <button
          className="btn-danger w-full"
          disabled={!alasan.trim()}
          onClick={async () => {
            try {
              await batalkanTransaksi(db, id, alasan.trim())
              toast('Transaksi dibatalkan')
              setBatal(false)
            } catch (e) {
              toast(pesanError(e), 'gagal')
            }
          }}
        >
          Ya, batalkan
        </button>
      </Modal>
    </Halaman>
  )
}

function Baris({ k, v, tebal }: { k: string; v: string; tebal?: boolean }) {
  return (
    <div className={`flex justify-between ${tebal ? 'text-base font-bold' : ''}`}>
      <span className={tebal ? '' : 'text-slate-600'}>{k}</span>
      <span>{v}</span>
    </div>
  )
}
