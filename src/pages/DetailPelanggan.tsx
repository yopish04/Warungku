import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { db } from '../db'
import { Halaman, Ikon, InputAngka, konfirmasi, Kosong, Modal, pesanError, toast } from '../components/ui'
import { linkWa, rupiah, tanggalJam } from '../lib/format'
import { catatUtang, saldoUtang } from '../lib/operasi'
import { useInfoWarung } from '../lib/pengaturan'
import { teksTagihan } from '../lib/struk'
import { FormPelanggan } from './Kasbon'

export default function DetailPelanggan() {
  const id = Number(useParams().id)
  const nav = useNavigate()
  const info = useInfoWarung()
  const [mode, setMode] = useState<'bayar' | 'utang' | null>(null)
  const [ubah, setUbah] = useState(false)

  const p = useLiveQuery(() => db.pelanggan.get(id).then((x) => x ?? null), [id])
  const mutasi = useLiveQuery(() => db.mutasiUtang.where('pelangganId').equals(id).sortBy('waktu'), [id])

  if (p === undefined || mutasi === undefined) return <Halaman judul="Kasbon" kembali><p /></Halaman>
  if (p === null) return <Halaman judul="Kasbon" kembali><Kosong judul="Pelanggan tidak ditemukan" /></Halaman>

  const saldo = saldoUtang(mutasi)
  const riwayat = [...mutasi].reverse()

  return (
    <Halaman
      judul={p.nama}
      kembali
      aksi={
        <button aria-label="Ubah pelanggan" className="rounded-full p-2 active:bg-white/20" onClick={() => setUbah(true)}>
          <Ikon nama="edit" />
        </button>
      }
    >
      <div className={`card ${saldo > 0 ? 'bg-amber-50 ring-amber-200' : ''}`}>
        <p className="text-sm text-slate-600">{saldo >= 0 ? 'Sisa kasbon' : 'Titipan / kelebihan bayar'}</p>
        <p className={`text-3xl font-bold ${saldo > 0 ? 'text-amber-900' : 'text-brand-700'}`}>{rupiah(Math.abs(saldo))}</p>
        {p.limitUtang > 0 && (
          <p className={`text-sm ${saldo > p.limitUtang ? 'font-semibold text-red-600' : 'text-slate-600'}`}>
            Batas kasbon {rupiah(p.limitUtang)}
          </p>
        )}
        {p.noWa && <p className="text-sm text-slate-600">WA: {p.noWa}</p>}
        {p.catatan && <p className="text-sm text-slate-600">{p.catatan}</p>}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button className="btn-primary" onClick={() => setMode('bayar')}>
          Terima bayar
        </button>
        <button className="btn-secondary" onClick={() => setMode('utang')}>
          Tambah kasbon
        </button>
      </div>
      {saldo > 0 && (
        <a
          className="btn-secondary w-full text-green-700"
          href={linkWa(p.noWa, teksTagihan(info.nama, p.nama, saldo))}
          target="_blank"
          rel="noreferrer"
        >
          <Ikon nama="wa" ukuran={18} /> Kirim pengingat via WhatsApp
        </a>
      )}

      <section>
        <h2 className="mb-2 px-1 font-bold">Riwayat</h2>
        <div className="card divide-y divide-slate-100 p-0">
          {riwayat.map((m) => {
            const konten = (
              <>
                <div className="min-w-0">
                  <p className="font-medium">
                    {m.jenis === 'utang' ? 'Kasbon' : m.jenis === 'bayar' ? 'Pembayaran' : 'Pembatalan'}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {tanggalJam(m.waktu)}
                    {m.catatan ? ` · ${m.catatan}` : ''}
                  </p>
                </div>
                <p className={`font-bold ${m.jenis === 'utang' ? 'text-amber-700' : 'text-brand-700'}`}>
                  {m.jenis === 'utang' ? '+' : '−'}
                  {rupiah(m.jumlah)}
                </p>
              </>
            )
            return m.transaksiId ? (
              <Link
                key={m.id}
                to={`/transaksi/${m.transaksiId}`}
                className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm active:bg-slate-50"
              >
                {konten}
              </Link>
            ) : (
              <div key={m.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                {konten}
              </div>
            )
          })}
          {riwayat.length === 0 && <p className="p-4 text-center text-sm text-slate-500">Belum ada riwayat kasbon</p>}
        </div>
      </section>

      {riwayat.length === 0 && (
        <button
          className="btn-ghost w-full text-red-600"
          onClick={async () => {
            if (!(await konfirmasi(`Hapus pelanggan ${p.nama}?`, { ya: 'Hapus', bahaya: true }))) return
            await db.pelanggan.delete(id)
            nav('/kasbon', { replace: true })
          }}
        >
          Hapus pelanggan
        </button>
      )}

      <ModalJumlah
        mode={mode}
        saldo={saldo}
        tutup={() => setMode(null)}
        simpan={async (jumlah, catatan) => {
          try {
            await catatUtang(db, id, mode!, jumlah, catatan || undefined)
            toast(mode === 'bayar' ? 'Pembayaran dicatat' : 'Kasbon dicatat')
            setMode(null)
          } catch (e) {
            toast(pesanError(e), 'gagal')
          }
        }}
      />

      {ubah && (
        <FormPelanggan
          buka
          tutup={() => setUbah(false)}
          awal={{ nama: p.nama, noWa: p.noWa ?? '', limitUtang: p.limitUtang, catatan: p.catatan ?? '' }}
          simpan={async (d) => {
            await db.pelanggan.update(id, d)
            setUbah(false)
            toast('Data pelanggan diperbarui')
          }}
        />
      )}
    </Halaman>
  )
}

function ModalJumlah({
  mode,
  saldo,
  tutup,
  simpan,
}: {
  mode: 'bayar' | 'utang' | null
  saldo: number
  tutup: () => void
  simpan: (jumlah: number, catatan: string) => void
}) {
  const [jumlah, setJumlah] = useState(0)
  const [catatan, setCatatan] = useState('')
  const reset = () => {
    setJumlah(0)
    setCatatan('')
  }
  return (
    <Modal
      buka={mode !== null}
      tutup={() => {
        reset()
        tutup()
      }}
      judul={mode === 'bayar' ? 'Terima pembayaran kasbon' : 'Tambah kasbon manual'}
    >
      <div>
        <label className="label">Jumlah (Rp)</label>
        <InputAngka className="input text-xl font-bold" nilai={jumlah} ubah={setJumlah} autoFocus placeholder="0" />
      </div>
      {mode === 'bayar' && saldo > 0 && (
        <button className="chip" onClick={() => setJumlah(saldo)}>
          Lunasi {rupiah(saldo)}
        </button>
      )}
      <div>
        <label className="label">Catatan</label>
        <input
          className="input"
          value={catatan}
          onChange={(e) => setCatatan(e.target.value)}
          placeholder={mode === 'bayar' ? 'mis. Bayar tunai' : 'mis. Pinjam uang / belanja lama'}
        />
      </div>
      <button
        className="btn-primary w-full"
        disabled={jumlah <= 0}
        onClick={() => {
          simpan(jumlah, catatan)
          reset()
        }}
      >
        Simpan
      </button>
    </Modal>
  )
}
