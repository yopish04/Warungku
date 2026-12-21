import { useLiveQuery } from 'dexie-react-hooks'
import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { db } from '../db'
import { Halaman, Ikon, konfirmasi, pesanError, toast, type NamaIkon } from '../components/ui'
import { eksporData, imporData, namaFileBackup, validasiBackup } from '../lib/backup'
import { unduhFile } from '../lib/bagikan'
import { tanggalJam } from '../lib/format'
import { catatBackupTerakhir, useBackupTerakhir, useInfoWarung } from '../lib/pengaturan'
import { DEMO } from '../lib/mode'

export default function Lainnya() {
  const info = useInfoWarung()
  const backupTerakhir = useBackupTerakhir()
  const fileRef = useRef<HTMLInputElement>(null)
  const menipis = useLiveQuery(() => db.produk.filter((p) => p.aktif && p.stok <= p.stokMin).count(), [])

  async function backup() {
    try {
      const data = await eksporData(db)
      if (DEMO) {
        // Di bingkai demo, unduhan file diblokir: data backup disalin sebagai teks.
        await navigator.clipboard.writeText(JSON.stringify(data))
        toast('Demo: unduhan diblokir, data backup disalin ke clipboard')
      } else {
        unduhFile(JSON.stringify(data), namaFileBackup())
        toast('File backup diunduh')
      }
      await catatBackupTerakhir()
    } catch (e) {
      toast(pesanError(e), 'gagal')
    }
  }

  async function pulihkan(f: File) {
    try {
      const b = validasiBackup(JSON.parse(await f.text()))
      if (!(await konfirmasi(`Semua data sekarang akan DIGANTI dengan isi backup tanggal ${tanggalJam(b.dibuat)}. Lanjutkan?`, { ya: 'Ganti data', bahaya: true }))) return
      await imporData(db, b)
      toast('Data berhasil dipulihkan')
    } catch (e) {
      toast(pesanError(e), 'gagal')
    }
  }

  const perluBackup = backupTerakhir === null || (backupTerakhir && Date.now() - backupTerakhir > 7 * 86_400_000)

  return (
    <Halaman judul={info.nama || 'Lainnya'}>
      <div className="card divide-y divide-slate-100 p-0">
        <Item ke="/transaksi" ikon="struk" judul="Riwayat transaksi" sub="Lihat, kirim ulang struk, atau batalkan" />
        <Item
          ke="/produk?filter=menipis"
          ikon="peringatan"
          judul="Stok menipis"
          sub={menipis ? `${menipis} produk perlu belanja ulang` : 'Semua stok aman'}
          tanda={menipis ? String(menipis) : undefined}
        />
        <Item ke="/kategori" ikon="tag" judul="Kategori produk" />
        <Item ke="/pengaturan" ikon="pengaturan" judul="Profil warung & struk" sub={info.nama || 'Atur nama warung'} />
      </div>

      <section className="card space-y-3">
        <div className="flex items-start gap-3">
          <span className="text-brand-700">
            <Ikon nama="backup" />
          </span>
          <div>
            <p className="font-semibold">Backup data</p>
            <p className="text-sm text-slate-500">
              Data warung tersimpan di HP ini saja. Simpan file backup ke Google Drive / WhatsApp secara rutin agar
              tidak hilang jika HP rusak atau ganti HP.
            </p>
            <p className={`mt-1 text-sm ${perluBackup ? 'font-semibold text-amber-700' : 'text-slate-500'}`}>
              Backup terakhir: {backupTerakhir ? tanggalJam(backupTerakhir) : 'belum pernah'}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-primary" onClick={backup}>
            Backup sekarang
          </button>
          <button className="btn-secondary" onClick={() => fileRef.current?.click()}>
            Pulihkan
          </button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) pulihkan(f)
            e.target.value = ''
          }}
        />
      </section>

      {DEMO && (
        <button
          className="btn-secondary w-full"
          onClick={async () => {
            if (!(await konfirmasi('Hapus semua perubahan dan muat ulang data contoh?', { ya: 'Muat ulang' }))) return
            const { isiDataContoh } = await import('../demo/seed')
            await isiDataContoh(db)
            localStorage.removeItem('warungku-keranjang')
            toast('Data contoh dimuat ulang')
          }}
        >
          Muat ulang data contoh
        </button>
      )}

      <p className="text-center text-xs text-slate-400">Warungku v0.1 · bekerja tanpa internet</p>
    </Halaman>
  )
}

function Item({ ke, ikon, judul, sub, tanda }: { ke: string; ikon: NamaIkon; judul: string; sub?: string; tanda?: string }) {
  return (
    <Link to={ke} className="flex items-center gap-3 px-4 py-3 active:bg-slate-50">
      <span className="text-brand-700">
        <Ikon nama={ikon} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{judul}</span>
        {sub && <span className="block truncate text-sm text-slate-500">{sub}</span>}
      </span>
      {tanda && <span className="rounded-full bg-red-600 px-2 py-0.5 text-xs font-bold text-white">{tanda}</span>}
    </Link>
  )
}
