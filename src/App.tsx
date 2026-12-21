import { NavLink, Route, Routes } from 'react-router-dom'
import { DialogHost, Ikon, Toaster, type NamaIkon } from './components/ui'
import Kasir from './pages/Kasir'
import DaftarProduk from './pages/DaftarProduk'
import FormProduk from './pages/FormProduk'
import DetailProduk from './pages/DetailProduk'
import Kasbon from './pages/Kasbon'
import DetailPelanggan from './pages/DetailPelanggan'
import LaporanPage from './pages/Laporan'
import Lainnya from './pages/Lainnya'
import Riwayat from './pages/Riwayat'
import DetailTransaksi from './pages/DetailTransaksi'
import Pengaturan from './pages/Pengaturan'
import KategoriPage from './pages/Kategori'
import { DEMO } from './lib/mode'

const MENU: { ke: string; label: string; ikon: NamaIkon }[] = [
  { ke: '/', label: 'Kasir', ikon: 'kasir' },
  { ke: '/produk', label: 'Produk', ikon: 'produk' },
  { ke: '/kasbon', label: 'Kasbon', ikon: 'kasbon' },
  { ke: '/laporan', label: 'Laporan', ikon: 'laporan' },
  { ke: '/lainnya', label: 'Lainnya', ikon: 'lainnya' },
]

export default function App() {
  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col bg-slate-50 shadow-xl">
      {DEMO && (
        <p className="bg-amber-300 px-3 py-1.5 text-center text-xs font-semibold text-amber-950">
          Demo · data contoh, tersimpan di browser ini saja
        </p>
      )}
      <div className="flex-1 pb-16">
        <Routes>
          <Route path="/" element={<Kasir />} />
          <Route path="/produk" element={<DaftarProduk />} />
          <Route path="/produk/baru" element={<FormProduk />} />
          <Route path="/produk/:id" element={<DetailProduk />} />
          <Route path="/produk/:id/ubah" element={<FormProduk />} />
          <Route path="/kasbon" element={<Kasbon />} />
          <Route path="/kasbon/:id" element={<DetailPelanggan />} />
          <Route path="/laporan" element={<LaporanPage />} />
          <Route path="/lainnya" element={<Lainnya />} />
          <Route path="/transaksi" element={<Riwayat />} />
          <Route path="/transaksi/:id" element={<DetailTransaksi />} />
          <Route path="/pengaturan" element={<Pengaturan />} />
          <Route path="/kategori" element={<KategoriPage />} />
        </Routes>
      </div>
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 mx-auto flex max-w-md border-t border-slate-200 bg-white">
        {MENU.map((m) => (
          <NavLink
            key={m.ke}
            to={m.ke}
            end={m.ke === '/'}
            className={({ isActive }) =>
              `flex h-16 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-medium ${
                isActive ? 'text-brand-700' : 'text-slate-500'
              }`
            }
          >
            <Ikon nama={m.ikon} />
            {m.label}
          </NavLink>
        ))}
      </nav>
      <Toaster />
      <DialogHost />
    </div>
  )
}
