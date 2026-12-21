import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Halaman, toast } from '../components/ui'
import { ambilInfoWarung, INFO_KOSONG, simpanInfoWarung } from '../lib/pengaturan'
import type { InfoWarung } from '../lib/struk'

export default function Pengaturan() {
  const nav = useNavigate()
  const [d, setD] = useState<InfoWarung>(INFO_KOSONG)
  useEffect(() => {
    ambilInfoWarung().then(setD)
  }, [])

  const kolom: { k: keyof InfoWarung; label: string; ph: string; mode?: 'tel' }[] = [
    { k: 'nama', label: 'Nama warung', ph: 'mis. Warung Bu Sri' },
    { k: 'alamat', label: 'Alamat', ph: 'mis. Jl. Melati No. 5' },
    { k: 'noHp', label: 'No. HP', ph: '08xx', mode: 'tel' },
    { k: 'catatanStruk', label: 'Pesan di bawah struk', ph: 'Terima kasih' },
  ]

  return (
    <Halaman
      judul="Profil warung"
      kembali
      bawah={
        <button
          className="btn-primary w-full"
          onClick={async () => {
            await simpanInfoWarung(d)
            toast('Tersimpan')
            nav(-1)
          }}
        >
          Simpan
        </button>
      }
    >
      <section className="card space-y-3">
        {kolom.map((c) => (
          <div key={c.k}>
            <label className="label" htmlFor={c.k}>
              {c.label}
            </label>
            <input
              id={c.k}
              className="input"
              inputMode={c.mode}
              placeholder={c.ph}
              value={d[c.k]}
              onChange={(e) => setD({ ...d, [c.k]: e.target.value })}
            />
          </div>
        ))}
      </section>
      <p className="px-1 text-sm text-slate-500">Data ini ditampilkan di struk dan pesan pengingat kasbon.</p>
    </Halaman>
  )
}
