import type {
  ItemTransaksi,
  JenisMutasiStok,
  MetodeBayar,
  MutasiUtang,
  Produk,
  Transaksi,
  WarungDB,
} from '../db'
import { awalHari } from './format'
import { kebutuhanStok, totalKeranjang } from './harga'

export class GagalSimpan extends Error {}

// ---------------------------------------------------------------- Produk

export type DataProduk = Omit<Produk, 'id' | 'dibuat' | 'diubah' | 'stok'>

export async function tambahProduk(db: WarungDB, data: DataProduk, stokAwal: number): Promise<number> {
  return db.transaction('rw', db.produk, db.mutasiStok, async () => {
    await cekBarcodeUnik(db, data.barcode)
    const now = Date.now()
    const id = (await db.produk.add({ ...data, stok: stokAwal, dibuat: now, diubah: now })) as number
    if (stokAwal !== 0) {
      await db.mutasiStok.add({ produkId: id, waktu: now, jenis: 'awal', qty: stokAwal, stokSetelah: stokAwal })
    }
    return id
  })
}

export async function ubahProduk(db: WarungDB, id: number, data: DataProduk): Promise<void> {
  await db.transaction('rw', db.produk, async () => {
    await cekBarcodeUnik(db, data.barcode, id)
    await db.produk.update(id, { ...data, diubah: Date.now() })
  })
}

async function cekBarcodeUnik(db: WarungDB, barcode: string | undefined, kecualiId?: number) {
  if (!barcode) return
  const ada = await db.produk.where('barcode').equals(barcode).first()
  if (ada && ada.id !== kecualiId) {
    throw new GagalSimpan(`Barcode sudah dipakai oleh "${ada.nama}"`)
  }
}

/**
 * Ubah stok produk.
 * - 'masuk': tambah stok sebanyak `nilai`
 * - 'rusak': kurangi stok sebanyak `nilai`
 * - 'koreksi': set stok menjadi `nilai` (hasil hitung fisik / stok opname)
 */
export async function sesuaikanStok(
  db: WarungDB,
  produkId: number,
  jenis: Extract<JenisMutasiStok, 'masuk' | 'rusak' | 'koreksi'>,
  nilai: number,
  catatan?: string,
  hargaModalBaru?: number,
): Promise<void> {
  await db.transaction('rw', db.produk, db.mutasiStok, async () => {
    const p = await db.produk.get(produkId)
    if (!p) throw new GagalSimpan('Produk tidak ditemukan')
    const delta = jenis === 'masuk' ? nilai : jenis === 'rusak' ? -nilai : nilai - p.stok
    if (delta === 0) return
    const stokSetelah = p.stok + delta
    const ubah: Partial<Produk> = { stok: stokSetelah, diubah: Date.now() }
    if (jenis === 'masuk' && hargaModalBaru !== undefined && hargaModalBaru > 0) {
      ubah.hargaModal = hargaModalRataRata(p.stok, p.hargaModal, nilai, hargaModalBaru)
    }
    await db.produk.update(produkId, ubah)
    await db.mutasiStok.add({ produkId, waktu: Date.now(), jenis, qty: delta, stokSetelah, catatan })
  })
}

/** Rata-rata tertimbang harga modal saat ada barang masuk. Stok negatif/nol dianggap 0. */
export function hargaModalRataRata(stokLama: number, modalLama: number, qtyMasuk: number, modalMasuk: number): number {
  const s = Math.max(0, stokLama)
  if (s + qtyMasuk <= 0) return modalMasuk
  return Math.round((s * modalLama + qtyMasuk * modalMasuk) / (s + qtyMasuk))
}

// ---------------------------------------------------------------- Transaksi

export interface InputTransaksi {
  items: ItemTransaksi[]
  diskon: number
  metode: MetodeBayar
  dibayar: number
  pelangganId?: number | null
  catatan?: string
  waktu?: number
}

export async function buatNomor(db: WarungDB, waktu: number): Promise<string> {
  const mulai = awalHari(waktu)
  const jumlah = await db.transaksi.where('waktu').between(mulai, mulai + 86_400_000, true, false).count()
  const d = new Date(waktu)
  const p = (n: number) => String(n).padStart(2, '0')
  return `TRX${String(d.getFullYear()).slice(2)}${p(d.getMonth() + 1)}${p(d.getDate())}-${String(jumlah + 1).padStart(3, '0')}`
}

export async function simpanTransaksi(db: WarungDB, input: InputTransaksi): Promise<number> {
  if (input.items.length === 0) throw new GagalSimpan('Keranjang masih kosong')
  const { subtotal, diskon, total } = totalKeranjang(input.items, input.diskon)
  const waktu = input.waktu ?? Date.now()

  let kembalian = 0
  let utang = 0
  if (input.metode === 'kasbon') {
    if (!input.pelangganId) throw new GagalSimpan('Pilih pelanggan untuk kasbon')
    if (input.dibayar >= total) throw new GagalSimpan('Uang muka sudah menutup total, pilih metode Tunai')
    utang = total - Math.max(0, input.dibayar)
  } else if (input.metode === 'tunai') {
    if (input.dibayar < total) throw new GagalSimpan('Uang yang diterima kurang')
    kembalian = input.dibayar - total
  }

  return db.transaction('rw', [db.produk, db.transaksi, db.mutasiStok, db.mutasiUtang], async () => {
    const nomor = await buatNomor(db, waktu)
    const trx: Transaksi = {
      nomor,
      waktu,
      items: input.items,
      subtotal,
      diskon,
      total,
      metode: input.metode,
      dibayar: input.metode === 'tunai' || input.metode === 'kasbon' ? input.dibayar : total,
      kembalian,
      pelangganId: input.pelangganId ?? null,
      catatan: input.catatan,
      status: 'selesai',
    }
    const id = (await db.transaksi.add(trx)) as number

    for (const [produkId, qty] of kebutuhanStok(input.items)) {
      const p = await db.produk.get(produkId)
      if (!p) throw new GagalSimpan('Produk di keranjang sudah dihapus')
      const stokSetelah = p.stok - qty
      await db.produk.update(produkId, { stok: stokSetelah })
      await db.mutasiStok.add({ produkId, waktu, jenis: 'jual', qty: -qty, stokSetelah, refId: id, catatan: nomor })
    }

    if (utang > 0) {
      await db.mutasiUtang.add({
        pelangganId: input.pelangganId!,
        waktu,
        jenis: 'utang',
        jumlah: utang,
        transaksiId: id,
        catatan: `Belanja ${nomor}`,
      })
    }
    return id
  })
}

export async function batalkanTransaksi(db: WarungDB, id: number, alasan: string): Promise<void> {
  await db.transaction('rw', [db.produk, db.transaksi, db.mutasiStok, db.mutasiUtang], async () => {
    const trx = await db.transaksi.get(id)
    if (!trx) throw new GagalSimpan('Transaksi tidak ditemukan')
    if (trx.status === 'batal') throw new GagalSimpan('Transaksi sudah dibatalkan')
    const waktu = Date.now()
    await db.transaksi.update(id, { status: 'batal', alasanBatal: alasan })

    for (const [produkId, qty] of kebutuhanStok(trx.items)) {
      const p = await db.produk.get(produkId)
      if (!p) continue
      const stokSetelah = p.stok + qty
      await db.produk.update(produkId, { stok: stokSetelah })
      await db.mutasiStok.add({
        produkId,
        waktu,
        jenis: 'batal',
        qty,
        stokSetelah,
        refId: id,
        catatan: `Batal ${trx.nomor}`,
      })
    }

    const utang = await db.mutasiUtang.where('transaksiId').equals(id).filter((m) => m.jenis === 'utang').first()
    if (utang) {
      await db.mutasiUtang.add({
        pelangganId: utang.pelangganId,
        waktu,
        jenis: 'batal',
        jumlah: utang.jumlah,
        transaksiId: id,
        catatan: `Batal ${trx.nomor}`,
      })
    }
  })
}

// ---------------------------------------------------------------- Kasbon

export function saldoUtang(mutasi: Pick<MutasiUtang, 'jenis' | 'jumlah'>[]): number {
  return mutasi.reduce((s, m) => s + (m.jenis === 'utang' ? m.jumlah : -m.jumlah), 0)
}

export async function saldoPelanggan(db: WarungDB, pelangganId: number): Promise<number> {
  return saldoUtang(await db.mutasiUtang.where('pelangganId').equals(pelangganId).toArray())
}

export async function catatUtang(
  db: WarungDB,
  pelangganId: number,
  jenis: 'utang' | 'bayar',
  jumlah: number,
  catatan?: string,
): Promise<void> {
  if (!(jumlah > 0)) throw new GagalSimpan('Jumlah harus lebih dari 0')
  await db.mutasiUtang.add({ pelangganId, waktu: Date.now(), jenis, jumlah, catatan })
}

/** Saldo kasbon semua pelanggan (hanya yang tidak nol). */
export async function semuaSaldo(db: WarungDB): Promise<Map<number, number>> {
  const m = new Map<number, number>()
  await db.mutasiUtang.each((x) => {
    m.set(x.pelangganId, (m.get(x.pelangganId) ?? 0) + (x.jenis === 'utang' ? x.jumlah : -x.jumlah))
  })
  return m
}
