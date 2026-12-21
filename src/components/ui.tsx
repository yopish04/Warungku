import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { angka, parseAngka } from '../lib/format'

export function Halaman({
  judul,
  kembali,
  aksi,
  children,
  bawah,
}: {
  judul: string
  kembali?: boolean
  aksi?: ReactNode
  children: ReactNode
  /** Konten yang menempel di bawah layar (di atas navigasi). */
  bawah?: ReactNode
}) {
  const nav = useNavigate()
  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-20 flex items-center gap-2 bg-brand-700 px-3 py-3 text-white shadow">
        {kembali && (
          <button aria-label="Kembali" className="rounded-full p-1 active:bg-white/20" onClick={() => nav(-1)}>
            <Ikon nama="kembali" />
          </button>
        )}
        <h1 className="flex-1 truncate text-lg font-bold">{judul}</h1>
        {aksi}
      </header>
      <main className="flex-1 space-y-3 p-3">{children}</main>
      {bawah && <div className="sticky bottom-16 z-10 border-t border-slate-200 bg-white p-3">{bawah}</div>}
    </div>
  )
}

export function Modal({
  buka,
  tutup,
  judul,
  children,
}: {
  buka: boolean
  tutup: () => void
  judul: string
  children: ReactNode
}) {
  useEffect(() => {
    if (!buka) return
    const f = (e: KeyboardEvent) => e.key === 'Escape' && tutup()
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [buka, tutup])
  if (!buka) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={tutup}>
      <div
        role="dialog"
        aria-label={judul}
        className="pb-safe max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-4 py-3">
          <h2 className="text-lg font-bold">{judul}</h2>
          <button aria-label="Tutup" className="rounded-full p-1 text-slate-500 active:bg-slate-100" onClick={tutup}>
            <Ikon nama="tutup" />
          </button>
        </div>
        <div className="space-y-3 p-4">{children}</div>
      </div>
    </div>
  )
}

/** Input angka dengan pemisah ribuan. */
export function InputAngka({
  nilai,
  ubah,
  className = 'input',
  desimal = false,
  ...rest
}: {
  nilai: number
  ubah: (n: number) => void
  className?: string
  desimal?: boolean
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  const [teks, setTeks] = useState(nilai ? angka(nilai) : '')
  useEffect(() => {
    if (parseAngka(teks) !== nilai) setTeks(nilai ? angka(nilai) : '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nilai])
  return (
    <input
      {...rest}
      className={className}
      inputMode={desimal ? 'decimal' : 'numeric'}
      value={teks}
      onChange={(e) => {
        const raw = e.target.value
        const n = parseAngka(raw)
        if (desimal && /[.,]$/.test(raw)) setTeks(raw)
        else setTeks(raw.trim() === '' ? '' : angka(n))
        ubah(n)
      }}
    />
  )
}

export function Kosong({ ikon = 'kotak', judul, isi }: { ikon?: NamaIkon; judul: string; isi?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 py-12 text-center text-slate-500">
      <div className="rounded-full bg-slate-200 p-4 text-slate-400">
        <Ikon nama={ikon} ukuran={32} />
      </div>
      <p className="font-semibold text-slate-700">{judul}</p>
      {isi}
    </div>
  )
}

export function Stat({ label, nilai, sub, warna }: { label: string; nilai: string; sub?: string; warna?: string }) {
  return (
    <div className="card p-3">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`text-lg font-bold ${warna ?? ''}`}>{nilai}</p>
      {sub && <p className="text-xs text-slate-500">{sub}</p>}
    </div>
  )
}

export function Cari({ nilai, ubah, placeholder }: { nilai: string; ubah: (s: string) => void; placeholder: string }) {
  return (
    <div className="relative flex-1">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
        <Ikon nama="cari" ukuran={20} />
      </span>
      <input
        type="search"
        className="input pl-10"
        placeholder={placeholder}
        value={nilai}
        onChange={(e) => ubah(e.target.value)}
      />
    </div>
  )
}

const PATH = {
  kasir: 'M3 3h18v4H3zM5 7v14h14V7M9 11h6M9 15h6',
  produk: 'M21 8l-9-5-9 5v8l9 5 9-5V8zM3 8l9 5 9-5M12 13v8',
  kasbon: 'M4 4h12a4 4 0 014 4v12H8a4 4 0 01-4-4V4zM8 9h8M8 13h5',
  laporan: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  lainnya: 'M4 6h16M4 12h16M4 18h16',
  kembali: 'M15 18l-6-6 6-6',
  tutup: 'M6 6l12 12M18 6L6 18',
  cari: 'M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3',
  scan: 'M3 7V4h3M21 7V4h-3M3 17v3h3M21 17v3h-3M7 8v8M10 8v8M13 8v8M17 8v8',
  tambah: 'M12 5v14M5 12h14',
  kurang: 'M5 12h14',
  hapus: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  wa: 'M3 21l1.6-4.8A8.5 8.5 0 1112 20.5a8.4 8.4 0 01-4.2-1.1L3 21z',
  bagikan: 'M4 12v8h16v-8M12 3v13M7 8l5-5 5 5',
  kotak: 'M21 8l-9-5-9 5v8l9 5 9-5V8z',
  orang: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0',
  peringatan: 'M12 3l10 18H2L12 3zM12 10v5M12 18h.01',
  struk: 'M6 3h12v18l-3-2-3 2-3-2-3 2V3zM9 8h6M9 12h6',
  pengaturan:
    'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 01-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 010-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 014 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 010 4h-.1a1.7 1.7 0 00-1.5 1z',
  backup: 'M12 3v12M7 10l5 5 5-5M4 17v4h16v-4',
  tag: 'M3 12V3h9l9 9-9 9-9-9zM7.5 7.5h.01',
  edit: 'M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4',
} as const

export type NamaIkon = keyof typeof PATH

export function Ikon({ nama, ukuran = 24 }: { nama: NamaIkon; ukuran?: number }) {
  return (
    <svg
      width={ukuran}
      height={ukuran}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={PATH[nama]} />
    </svg>
  )
}

/** Notifikasi singkat di bagian atas layar. */
let setPesanGlobal: ((p: { teks: string; jenis: 'ok' | 'gagal' } | null) => void) | null = null

export function toast(teks: string, jenis: 'ok' | 'gagal' = 'ok') {
  setPesanGlobal?.({ teks, jenis })
}

export function Toaster() {
  const [pesan, setPesan] = useState<{ teks: string; jenis: 'ok' | 'gagal' } | null>(null)
  useEffect(() => {
    setPesanGlobal = setPesan
    return () => {
      setPesanGlobal = null
    }
  }, [])
  useEffect(() => {
    if (!pesan) return
    const t = setTimeout(() => setPesan(null), 2500)
    return () => clearTimeout(t)
  }, [pesan])
  if (!pesan) return null
  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex justify-center px-4">
      <div
        role="status"
        className={`rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-lg ${
          pesan.jenis === 'ok' ? 'bg-slate-900' : 'bg-red-600'
        }`}
      >
        {pesan.teks}
      </div>
    </div>
  )
}

export function pesanError(e: unknown): string {
  return e instanceof Error ? e.message : 'Terjadi kesalahan'
}

// ---------------------------------------------------------------- Dialog konfirmasi & isian

type PermintaanDialog =
  | { jenis: 'konfirmasi'; pesan: string; ya: string; bahaya: boolean; selesai: (v: boolean) => void }
  | { jenis: 'isian'; judul: string; awal: string; selesai: (v: string | null) => void }

let bukaDialogGlobal: ((d: PermintaanDialog) => void) | null = null

/** Pengganti window.confirm yang tampil sebagai dialog di dalam aplikasi. */
export function konfirmasi(pesan: string, opsi: { ya?: string; bahaya?: boolean } = {}): Promise<boolean> {
  return new Promise((selesai) => {
    if (!bukaDialogGlobal) return selesai(false)
    bukaDialogGlobal({ jenis: 'konfirmasi', pesan, ya: opsi.ya ?? 'Ya', bahaya: opsi.bahaya ?? false, selesai })
  })
}

/** Pengganti window.prompt. */
export function mintaIsian(judul: string, awal = ''): Promise<string | null> {
  return new Promise((selesai) => {
    if (!bukaDialogGlobal) return selesai(null)
    bukaDialogGlobal({ jenis: 'isian', judul, awal, selesai })
  })
}

export function DialogHost() {
  const [d, setD] = useState<PermintaanDialog | null>(null)
  const [teks, setTeks] = useState('')
  useEffect(() => {
    bukaDialogGlobal = (x) => {
      if (x.jenis === 'isian') setTeks(x.awal)
      setD(x)
    }
    return () => {
      bukaDialogGlobal = null
    }
  }, [])
  if (!d) return null
  const tutup = (v: boolean) => {
    if (d.jenis === 'konfirmasi') d.selesai(v)
    else d.selesai(v && teks.trim() ? teks.trim() : null)
    setD(null)
  }
  return (
    <Modal buka tutup={() => tutup(false)} judul={d.jenis === 'konfirmasi' ? 'Konfirmasi' : d.judul}>
      {d.jenis === 'konfirmasi' ? (
        <p className="text-slate-700">{d.pesan}</p>
      ) : (
        <input
          className="input"
          autoFocus
          value={teks}
          onChange={(e) => setTeks(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && tutup(true)}
        />
      )}
      <div className="grid grid-cols-2 gap-2">
        <button className="btn-secondary" onClick={() => tutup(false)}>
          Batal
        </button>
        <button
          className={d.jenis === 'konfirmasi' && d.bahaya ? 'btn-danger' : 'btn-primary'}
          onClick={() => tutup(true)}
        >
          {d.jenis === 'konfirmasi' ? d.ya : 'Simpan'}
        </button>
      </div>
    </Modal>
  )
}
