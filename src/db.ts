import Dexie, { type EntityTable } from 'dexie'

/** Satuan tambahan, misal "dus" berisi 40 pcs. `isi` dalam satuan dasar. */
export interface SatuanLain {
  nama: string
  isi: number
  hargaJual: number
}

/** Harga grosir untuk satuan dasar: beli >= minQty dapat harga ini. */
export interface HargaGrosir {
  minQty: number
  harga: number
}

export interface Kategori {
  id?: number
  nama: string
}

export interface Produk {
  id?: number
  nama: string
  kategoriId?: number | null
  barcode?: string
  /** Nama satuan dasar, misal "pcs", "bks", "kg". */
  satuan: string
  /** Harga modal per satuan dasar. */
  hargaModal: number
  /** Harga jual per satuan dasar. */
  hargaJual: number
  /** Stok dalam satuan dasar. */
  stok: number
  stokMin: number
  satuanLain: SatuanLain[]
  hargaGrosir: HargaGrosir[]
  aktif: boolean
  dibuat: number
  diubah: number
}

export type MetodeBayar = 'tunai' | 'qris' | 'transfer' | 'kasbon'

export interface ItemTransaksi {
  produkId: number
  nama: string
  /** Nama satuan yang dijual (dasar atau satuan lain). */
  satuan: string
  /** Isi satuan ini dalam satuan dasar (1 untuk satuan dasar). */
  isi: number
  qty: number
  hargaJual: number
  /** Harga modal per satuan yang dijual, dicatat saat transaksi. */
  hargaModal: number
  subtotal: number
}

export interface Transaksi {
  id?: number
  nomor: string
  waktu: number
  items: ItemTransaksi[]
  subtotal: number
  diskon: number
  total: number
  metode: MetodeBayar
  /** Uang yang diterima (untuk kasbon: uang muka). */
  dibayar: number
  kembalian: number
  pelangganId?: number | null
  catatan?: string
  status: 'selesai' | 'batal'
  alasanBatal?: string
}

export interface Pelanggan {
  id?: number
  nama: string
  noWa?: string
  /** 0 = tanpa batas. */
  limitUtang: number
  catatan?: string
  dibuat: number
}

/**
 * Buku besar kasbon: saldo = jumlah 'utang' - jumlah 'bayar' - jumlah 'batal'.
 * 'batal' dicatat saat transaksi kasbon dibatalkan, agar riwayat tetap terlihat.
 */
export interface MutasiUtang {
  id?: number
  pelangganId: number
  waktu: number
  jenis: 'utang' | 'bayar' | 'batal'
  jumlah: number
  transaksiId?: number | null
  catatan?: string
}

export type JenisMutasiStok = 'jual' | 'batal' | 'masuk' | 'koreksi' | 'rusak' | 'awal'

export interface MutasiStok {
  id?: number
  produkId: number
  waktu: number
  jenis: JenisMutasiStok
  /** Perubahan stok dalam satuan dasar (negatif = berkurang). */
  qty: number
  stokSetelah: number
  catatan?: string
  refId?: number | null
}

export interface Pengaturan {
  key: string
  value: string
}

export class WarungDB extends Dexie {
  kategori!: EntityTable<Kategori, 'id'>
  produk!: EntityTable<Produk, 'id'>
  transaksi!: EntityTable<Transaksi, 'id'>
  pelanggan!: EntityTable<Pelanggan, 'id'>
  mutasiUtang!: EntityTable<MutasiUtang, 'id'>
  mutasiStok!: EntityTable<MutasiStok, 'id'>
  pengaturan!: EntityTable<Pengaturan, 'key'>

  constructor(name = 'warungku') {
    super(name)
    this.version(1).stores({
      kategori: '++id, nama',
      produk: '++id, nama, kategoriId, barcode, aktif',
      transaksi: '++id, nomor, waktu, status, pelangganId, metode',
      pelanggan: '++id, nama',
      mutasiUtang: '++id, pelangganId, waktu, transaksiId',
      mutasiStok: '++id, produkId, waktu, refId',
      pengaturan: 'key',
    })
  }
}

export const db = new WarungDB()

export const TABEL = [
  'kategori',
  'produk',
  'transaksi',
  'pelanggan',
  'mutasiUtang',
  'mutasiStok',
  'pengaturan',
] as const
