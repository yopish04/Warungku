import { useEffect, useState } from 'react'

/** Baris keranjang: produk dari daftar, atau item manual. */
export type BarisKeranjang =
  | { kunci: string; jenis: 'produk'; produkId: number; satuanIdx: number; qty: number }
  | { kunci: string; jenis: 'manual'; nama: string; harga: number; modal: number; qty: number }

export interface Keranjang {
  baris: BarisKeranjang[]
  diskon: number
}

const KUNCI = 'warungku-keranjang'

const kunciBaru = () => crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
const KOSONG: Keranjang = { baris: [], diskon: 0 }

function baca(): Keranjang {
  try {
    const k = JSON.parse(localStorage.getItem(KUNCI) ?? '')
    if (k && Array.isArray(k.baris)) return k
  } catch {
    /* abaikan */
  }
  return KOSONG
}

/** Keranjang disimpan di localStorage agar tidak hilang saat pindah menu atau aplikasi tertutup. */
export function useKeranjang() {
  const [k, setK] = useState<Keranjang>(baca)
  useEffect(() => {
    try {
      localStorage.setItem(KUNCI, JSON.stringify(k))
    } catch {
      /* penyimpanan tidak tersedia: keranjang hanya di memori */
    }
  }, [k])

  const tambahProduk = (produkId: number, satuanIdx = 0, qty = 1) =>
    setK((s) => {
      const ada = s.baris.find((b) => b.jenis === 'produk' && b.produkId === produkId && b.satuanIdx === satuanIdx)
      if (ada) return { ...s, baris: s.baris.map((b) => (b === ada ? { ...b, qty: b.qty + qty } : b)) }
      return {
        ...s,
        baris: [...s.baris, { kunci: kunciBaru(), jenis: 'produk', produkId, satuanIdx, qty }],
      }
    })

  const tambahManual = (nama: string, harga: number, modal: number, qty: number) =>
    setK((s) => ({ ...s, baris: [...s.baris, { kunci: kunciBaru(), jenis: 'manual', nama, harga, modal, qty }] }))

  const ubah = (kunci: string, perubahan: Partial<{ qty: number; satuanIdx: number }>) =>
    setK((s) => ({
      ...s,
      baris: s.baris.map((b) => (b.kunci === kunci ? ({ ...b, ...perubahan } as BarisKeranjang) : b)),
    }))

  const hapus = (kunci: string) => setK((s) => ({ ...s, baris: s.baris.filter((b) => b.kunci !== kunci) }))
  const setDiskon = (diskon: number) => setK((s) => ({ ...s, diskon }))
  const kosongkan = () => setK(KOSONG)

  return { ...k, tambahProduk, tambahManual, ubah, hapus, setDiskon, kosongkan }
}
