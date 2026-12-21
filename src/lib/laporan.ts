import type { MetodeBayar, Transaksi } from '../db'
import { awalHari } from './format'
import { ID_MANUAL } from './harga'

export interface RingkasanProduk {
  produkId: number
  nama: string
  /** Jumlah terjual dalam satuan dasar. */
  qtyDasar: number
  omzet: number
  laba: number
}

export interface Laporan {
  jumlahTransaksi: number
  omzet: number
  modal: number
  diskon: number
  labaKotor: number
  perMetode: Record<MetodeBayar, number>
  produk: RingkasanProduk[]
  perHari: { hari: number; omzet: number; laba: number }[]
}

export function hitungLaporan(transaksi: Transaksi[]): Laporan {
  const perMetode: Record<MetodeBayar, number> = { tunai: 0, qris: 0, transfer: 0, kasbon: 0 }
  const produk = new Map<number, RingkasanProduk>()
  const hari = new Map<number, { omzet: number; laba: number }>()
  let omzet = 0
  let modal = 0
  let diskon = 0
  let jumlah = 0

  for (const t of transaksi) {
    if (t.status !== 'selesai') continue
    jumlah++
    omzet += t.total
    diskon += t.diskon
    perMetode[t.metode] += t.total
    let modalTrx = 0
    for (const i of t.items) {
      const m = i.hargaModal * i.qty
      modalTrx += m
      // Diskon transaksi dibagi proporsional ke setiap item agar laba per produk akurat.
      const porsiDiskon = t.subtotal > 0 ? (i.subtotal / t.subtotal) * t.diskon : 0
      const omzetItem = i.subtotal - porsiDiskon
      const nama = i.produkId === ID_MANUAL ? 'Item manual' : i.nama
      const r = produk.get(i.produkId) ?? { produkId: i.produkId, nama, qtyDasar: 0, omzet: 0, laba: 0 }
      r.qtyDasar += i.qty * i.isi
      r.omzet += omzetItem
      r.laba += omzetItem - m
      produk.set(i.produkId, r)
    }
    modal += modalTrx
    const h = awalHari(t.waktu)
    const rh = hari.get(h) ?? { omzet: 0, laba: 0 }
    rh.omzet += t.total
    rh.laba += t.total - modalTrx
    hari.set(h, rh)
  }

  return {
    jumlahTransaksi: jumlah,
    omzet,
    modal,
    diskon,
    labaKotor: omzet - modal,
    perMetode,
    produk: [...produk.values()],
    perHari: [...hari.entries()].sort((a, b) => a[0] - b[0]).map(([h, v]) => ({ hari: h, ...v })),
  }
}
