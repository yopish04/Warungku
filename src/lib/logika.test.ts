import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { WarungDB, type Produk } from '../db'
import { eksporData, imporData, validasiBackup } from './backup'
import { normalisasiNoWa, parseAngka, rupiah } from './format'
import { buatItem, daftarSatuan, hargaSatuan, totalKeranjang } from './harga'
import { hitungLaporan } from './laporan'
import {
  batalkanTransaksi,
  catatUtang,
  GagalSimpan,
  hargaModalRataRata,
  saldoPelanggan,
  sesuaikanStok,
  simpanTransaksi,
  tambahProduk,
  type DataProduk,
} from './operasi'

const indomie: DataProduk = {
  nama: 'Indomie Goreng',
  kategoriId: null,
  barcode: '089686010947',
  satuan: 'pcs',
  hargaModal: 2800,
  hargaJual: 3500,
  stokMin: 10,
  satuanLain: [{ nama: 'dus', isi: 40, hargaJual: 125000 }],
  hargaGrosir: [
    { minQty: 5, harga: 3300 },
    { minQty: 10, harga: 3200 },
  ],
  aktif: true,
}

let db: WarungDB
let n = 0
beforeEach(async () => {
  db = new WarungDB(`test-${n++}`)
  await db.open()
})

async function ambil(id: number): Promise<Produk> {
  return (await db.produk.get(id))!
}

describe('format', () => {
  it('memformat rupiah', () => {
    expect(rupiah(12500)).toBe('Rp12.500')
    expect(rupiah(-3000)).toBe('-Rp3.000')
  })
  it('membaca angka dari input', () => {
    expect(parseAngka('12.500')).toBe(12500)
    expect(parseAngka('Rp 3.000')).toBe(3000)
    expect(parseAngka('1,5')).toBe(1.5)
  })
  it('menormalisasi nomor WhatsApp', () => {
    expect(normalisasiNoWa('0812-3456-789')).toBe('628123456789')
    expect(normalisasiNoWa('+62 812 3456 789')).toBe('628123456789')
    expect(normalisasiNoWa('8123456789')).toBe('628123456789')
  })
})

describe('harga', () => {
  const p = { ...indomie, id: 1, stok: 0, dibuat: 0, diubah: 0 } as Produk
  const [pcs, dus] = daftarSatuan(p)

  it('memakai harga grosir tertinggi yang terpenuhi', () => {
    expect(hargaSatuan(p, pcs, 1)).toBe(3500)
    expect(hargaSatuan(p, pcs, 5)).toBe(3300)
    expect(hargaSatuan(p, pcs, 12)).toBe(3200)
  })
  it('satuan lain memakai harganya sendiri dan modal dikalikan isi', () => {
    const item = buatItem(p, dus, 2)
    expect(item.hargaJual).toBe(125000)
    expect(item.hargaModal).toBe(2800 * 40)
    expect(item.subtotal).toBe(250000)
  })
  it('diskon tidak melebihi subtotal', () => {
    const items = [buatItem(p, pcs, 2)]
    expect(totalKeranjang(items, 1000).total).toBe(6000)
    expect(totalKeranjang(items, 99999).total).toBe(0)
  })
  it('menghitung harga modal rata-rata tertimbang', () => {
    expect(hargaModalRataRata(10, 2800, 10, 3000)).toBe(2900)
    expect(hargaModalRataRata(-5, 2800, 10, 3000)).toBe(3000)
  })
})

describe('transaksi', () => {
  it('mengurangi stok sesuai satuan dan mencatat mutasi', async () => {
    const id = await tambahProduk(db, indomie, 100)
    const p = await ambil(id)
    const [pcs, dus] = daftarSatuan(p)
    await simpanTransaksi(db, {
      items: [buatItem(p, pcs, 3), buatItem(p, dus, 1)],
      diskon: 0,
      metode: 'tunai',
      dibayar: 200000,
    })
    expect((await ambil(id)).stok).toBe(100 - 3 - 40)
    const mutasi = await db.mutasiStok.where('produkId').equals(id).toArray()
    expect(mutasi.map((m) => m.jenis)).toEqual(['awal', 'jual'])
    const trx = (await db.transaksi.toArray())[0]
    expect(trx.total).toBe(3 * 3500 + 125000)
    expect(trx.kembalian).toBe(200000 - trx.total)
    expect(trx.nomor).toMatch(/^TRX\d{6}-001$/)
  })

  it('menolak tunai yang kurang', async () => {
    const id = await tambahProduk(db, indomie, 10)
    const p = await ambil(id)
    await expect(
      simpanTransaksi(db, { items: [buatItem(p, daftarSatuan(p)[0], 1)], diskon: 0, metode: 'tunai', dibayar: 1000 }),
    ).rejects.toBeInstanceOf(GagalSimpan)
    expect((await ambil(id)).stok).toBe(10)
  })

  it('kasbon menambah saldo utang, batal mengembalikan stok dan utang', async () => {
    const id = await tambahProduk(db, indomie, 10)
    const p = await ambil(id)
    const pelangganId = (await db.pelanggan.add({ nama: 'Bu Sri', limitUtang: 0, dibuat: 0 })) as number
    const trxId = await simpanTransaksi(db, {
      items: [buatItem(p, daftarSatuan(p)[0], 2)],
      diskon: 0,
      metode: 'kasbon',
      dibayar: 2000,
      pelangganId,
    })
    expect(await saldoPelanggan(db, pelangganId)).toBe(7000 - 2000)
    await catatUtang(db, pelangganId, 'bayar', 1000)
    expect(await saldoPelanggan(db, pelangganId)).toBe(4000)

    await batalkanTransaksi(db, trxId, 'salah input')
    expect((await ambil(id)).stok).toBe(10)
    expect(await saldoPelanggan(db, pelangganId)).toBe(-1000) // jadi titipan/deposit
    await expect(batalkanTransaksi(db, trxId, 'lagi')).rejects.toBeInstanceOf(GagalSimpan)
  })

  it('kasbon wajib memilih pelanggan', async () => {
    const id = await tambahProduk(db, indomie, 10)
    const p = await ambil(id)
    await expect(
      simpanTransaksi(db, { items: [buatItem(p, daftarSatuan(p)[0], 1)], diskon: 0, metode: 'kasbon', dibayar: 0 }),
    ).rejects.toThrow('pelanggan')
  })
})

describe('stok', () => {
  it('barang masuk, rusak, dan koreksi stok opname', async () => {
    const id = await tambahProduk(db, indomie, 10)
    await sesuaikanStok(db, id, 'masuk', 10, 'kulakan', 3000)
    let p = await ambil(id)
    expect(p.stok).toBe(20)
    expect(p.hargaModal).toBe(2900)
    await sesuaikanStok(db, id, 'rusak', 2)
    expect((await ambil(id)).stok).toBe(18)
    await sesuaikanStok(db, id, 'koreksi', 15, 'hitung fisik')
    p = await ambil(id)
    expect(p.stok).toBe(15)
    const terakhir = (await db.mutasiStok.where('produkId').equals(id).toArray()).at(-1)!
    expect(terakhir.qty).toBe(-3)
  })

  it('menolak barcode ganda', async () => {
    await tambahProduk(db, indomie, 0)
    await expect(tambahProduk(db, { ...indomie, nama: 'Lain' }, 0)).rejects.toThrow('Barcode')
  })
})

describe('laporan', () => {
  it('menghitung omzet, laba kotor, dan mengabaikan transaksi batal', async () => {
    const id = await tambahProduk(db, indomie, 100)
    const p = await ambil(id)
    const pcs = daftarSatuan(p)[0]
    await simpanTransaksi(db, { items: [buatItem(p, pcs, 2)], diskon: 1000, metode: 'tunai', dibayar: 10000 })
    await simpanTransaksi(db, { items: [buatItem(p, pcs, 1)], diskon: 0, metode: 'qris', dibayar: 0 })
    const batal = await simpanTransaksi(db, { items: [buatItem(p, pcs, 5)], diskon: 0, metode: 'qris', dibayar: 0 })
    await batalkanTransaksi(db, batal, 'tes')

    const l = hitungLaporan(await db.transaksi.toArray())
    expect(l.jumlahTransaksi).toBe(2)
    expect(l.omzet).toBe(6000 + 3500)
    expect(l.modal).toBe(3 * 2800)
    expect(l.labaKotor).toBe(9500 - 8400)
    expect(l.perMetode.tunai).toBe(6000)
    expect(l.perMetode.qris).toBe(3500)
    expect(l.produk[0].qtyDasar).toBe(3)
    expect(Math.round(l.produk[0].laba)).toBe(1100)
  })
})

describe('backup', () => {
  it('ekspor lalu impor mengembalikan data yang sama', async () => {
    await tambahProduk(db, indomie, 7)
    const b = validasiBackup(JSON.parse(JSON.stringify(await eksporData(db))))
    const db2 = new WarungDB(`test-${n++}`)
    await db2.produk.add({ ...indomie, nama: 'akan terhapus', stok: 1, dibuat: 0, diubah: 0, barcode: 'x' })
    await imporData(db2, b)
    const semua = await db2.produk.toArray()
    expect(semua).toHaveLength(1)
    expect(semua[0].nama).toBe('Indomie Goreng')
    expect(semua[0].stok).toBe(7)
  })
  it('menolak file yang bukan backup', () => {
    expect(() => validasiBackup({ foo: 1 })).toThrow()
  })
})
