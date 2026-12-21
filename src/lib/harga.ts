import type { ItemTransaksi, Produk } from '../db'

export interface PilihanSatuan {
  nama: string
  isi: number
  hargaJual: number
}

/** Semua satuan yang bisa dijual untuk produk, satuan dasar di urutan pertama. */
export function daftarSatuan(p: Produk): PilihanSatuan[] {
  return [{ nama: p.satuan, isi: 1, hargaJual: p.hargaJual }, ...p.satuanLain]
}

/**
 * Harga jual per satuan untuk jumlah tertentu.
 * Harga grosir hanya berlaku untuk satuan dasar: dipakai tingkat dengan minQty tertinggi yang terpenuhi.
 */
export function hargaSatuan(p: Produk, satuan: PilihanSatuan, qty: number): number {
  if (satuan.isi !== 1 || satuan.nama !== p.satuan) return satuan.hargaJual
  let harga = p.hargaJual
  let minTerbaik = 0
  for (const t of p.hargaGrosir) {
    if (qty >= t.minQty && t.minQty > minTerbaik) {
      harga = t.harga
      minTerbaik = t.minQty
    }
  }
  return harga
}

export function buatItem(p: Produk, satuan: PilihanSatuan, qty: number): ItemTransaksi {
  const hargaJual = hargaSatuan(p, satuan, qty)
  return {
    produkId: p.id!,
    nama: p.nama,
    satuan: satuan.nama,
    isi: satuan.isi,
    qty,
    hargaJual,
    hargaModal: p.hargaModal * satuan.isi,
    subtotal: Math.round(hargaJual * qty),
  }
}

export function totalKeranjang(items: ItemTransaksi[], diskon: number) {
  const subtotal = items.reduce((s, i) => s + i.subtotal, 0)
  const d = Math.min(Math.max(0, diskon), subtotal)
  return { subtotal, diskon: d, total: subtotal - d }
}

/** Margin dalam persen terhadap harga jual. */
export function marginPersen(hargaModal: number, hargaJual: number): number {
  if (hargaJual <= 0) return 0
  return ((hargaJual - hargaModal) / hargaJual) * 100
}

/** produkId untuk item yang diketik manual di kasir (tidak ada di daftar produk, tidak memotong stok). */
export const ID_MANUAL = 0

export function itemManual(nama: string, harga: number, modal: number, qty: number): ItemTransaksi {
  return {
    produkId: ID_MANUAL,
    nama,
    satuan: 'pcs',
    isi: 1,
    qty,
    hargaJual: harga,
    hargaModal: modal,
    subtotal: Math.round(harga * qty),
  }
}

/** Kebutuhan stok (satuan dasar) per produk dari isi keranjang. Item manual diabaikan. */
export function kebutuhanStok(items: ItemTransaksi[]): Map<number, number> {
  const m = new Map<number, number>()
  for (const i of items) {
    if (i.produkId === ID_MANUAL) continue
    m.set(i.produkId, (m.get(i.produkId) ?? 0) + i.qty * i.isi)
  }
  return m
}
