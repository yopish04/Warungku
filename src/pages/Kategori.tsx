import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from '../db'
import { Halaman, Ikon, konfirmasi, Kosong, mintaIsian, toast } from '../components/ui'

export default function KategoriPage() {
  const [nama, setNama] = useState('')
  const data = useLiveQuery(async () => {
    const [kategori, produk] = await Promise.all([db.kategori.orderBy('nama').toArray(), db.produk.toArray()])
    return kategori.map((k) => ({ ...k, jumlah: produk.filter((p) => p.kategoriId === k.id).length }))
  }, [])

  async function tambah() {
    if (!nama.trim()) return
    await db.kategori.add({ nama: nama.trim() })
    setNama('')
  }

  return (
    <Halaman judul="Kategori produk" kembali>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          tambah()
        }}
      >
        <input className="input" placeholder="Nama kategori baru" value={nama} onChange={(e) => setNama(e.target.value)} />
        <button className="btn-primary" disabled={!nama.trim()}>
          Tambah
        </button>
      </form>
      {data?.length === 0 ? (
        <Kosong ikon="tag" judul="Belum ada kategori" isi={<p className="text-sm">mis. Sembako, Minuman, Rokok, Mie Instan</p>} />
      ) : (
        <div className="card divide-y divide-slate-100 p-0">
          {data?.map((k) => (
            <div key={k.id} className="flex items-center gap-3 px-4 py-3">
              <span className="flex-1">
                <span className="block font-semibold">{k.nama}</span>
                <span className="text-sm text-slate-500">{k.jumlah} produk</span>
              </span>
              <button
                aria-label={`Ubah ${k.nama}`}
                className="btn-ghost"
                onClick={async () => {
                  const baru = await mintaIsian('Ubah nama kategori', k.nama)
                  if (baru) await db.kategori.update(k.id!, { nama: baru })
                }}
              >
                <Ikon nama="edit" ukuran={20} />
              </button>
              <button
                aria-label={`Hapus ${k.nama}`}
                className="btn-ghost text-red-600"
                onClick={async () => {
                  if (!(await konfirmasi(`Hapus kategori ${k.nama}? Produk di dalamnya menjadi tanpa kategori.`, { ya: 'Hapus', bahaya: true }))) return
                  await db.transaction('rw', db.kategori, db.produk, async () => {
                    await db.produk.where('kategoriId').equals(k.id!).modify({ kategoriId: null })
                    await db.kategori.delete(k.id!)
                  })
                  toast('Kategori dihapus')
                }}
              >
                <Ikon nama="hapus" ukuran={20} />
              </button>
            </div>
          ))}
        </div>
      )}
    </Halaman>
  )
}
