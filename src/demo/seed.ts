import { TABEL, type MetodeBayar, type WarungDB } from '../db'
import { awalHari } from '../lib/format'
import { buatItem, daftarSatuan } from '../lib/harga'
import { simpanTransaksi, tambahProduk, type DataProduk } from '../lib/operasi'
import { simpanInfoWarung } from '../lib/pengaturan'

/** Data contoh untuk mode demo: produk warung kelontong, pelanggan, dan ±2 minggu penjualan. */

type Contoh = [nama: string, kategori: string, satuan: string, modal: number, jual: number, sisa: number, laku: number, ekstra?: Partial<DataProduk>]

const PRODUK: Contoh[] = [
  ['Mie Goreng Instan', 'Mie Instan', 'pcs', 2800, 3500, 64, 9, {
    barcode: '8990000000017',
    satuanLain: [{ nama: 'dus', isi: 40, hargaJual: 125000 }],
    hargaGrosir: [{ minQty: 5, harga: 3300 }, { minQty: 10, harga: 3200 }],
  }],
  ['Mie Kuah Ayam Bawang', 'Mie Instan', 'pcs', 2600, 3200, 37, 6, { barcode: '8990000000024', satuanLain: [{ nama: 'dus', isi: 40, hargaJual: 115000 }] }],
  ['Beras Medium 5kg', 'Sembako', 'karung', 62000, 70000, 6, 1],
  ['Gula Pasir 1kg', 'Sembako', 'kg', 15500, 17500, 3, 2],
  ['Minyak Goreng 1L', 'Sembako', 'btl', 15000, 17000, 11, 2],
  ['Telur Ayam', 'Sembako', 'butir', 1900, 2500, 48, 8, { hargaGrosir: [{ minQty: 10, harga: 2300 }] }],
  ['Tepung Terigu 1kg', 'Sembako', 'kg', 11000, 13000, 2, 1],
  ['Air Mineral 600ml', 'Minuman', 'btl', 2500, 3500, 22, 7, { barcode: '8990000000031', satuanLain: [{ nama: 'dus', isi: 24, hargaJual: 72000 }] }],
  ['Teh Botol 350ml', 'Minuman', 'btl', 3500, 5000, 15, 4],
  ['Kopi Sachet', 'Minuman', 'sachet', 1200, 1500, 45, 8, { satuanLain: [{ nama: 'renceng', isi: 10, hargaJual: 14000 }] }],
  ['Teh Celup isi 25', 'Minuman', 'kotak', 6000, 7500, 8, 1],
  ['Susu Kental Manis Sachet', 'Minuman', 'sachet', 1300, 2000, 30, 4],
  ['Kecap Manis Sachet', 'Bumbu & Dapur', 'sachet', 900, 1500, 40, 3, { satuanLain: [{ nama: 'renceng', isi: 12, hargaJual: 16000 }] }],
  ['Garam Dapur 250g', 'Bumbu & Dapur', 'bks', 2500, 3500, 12, 1],
  ['Bumbu Nasi Goreng', 'Bumbu & Dapur', 'bks', 2000, 3000, 4, 2],
  ['Sabun Mandi Batang', 'Kebutuhan Rumah', 'pcs', 3200, 4500, 16, 2],
  ['Deterjen Sachet', 'Kebutuhan Rumah', 'sachet', 900, 1500, 35, 4, { satuanLain: [{ nama: 'renceng', isi: 6, hargaJual: 8000 }] }],
  ['Sampo Sachet', 'Kebutuhan Rumah', 'sachet', 800, 1000, 50, 3],
  ['Biskuit Kelapa', 'Jajanan', 'bks', 5500, 7000, 9, 2],
  ['Wafer Cokelat', 'Jajanan', 'pcs', 1600, 2000, 25, 4],
  ['Kerupuk Udang', 'Jajanan', 'bks', 4000, 6000, 1, 1],
]

const PELANGGAN = [
  { nama: 'Bu Wati', noWa: '081234560001', limitUtang: 300000, catatan: 'Rumah depan masjid' },
  { nama: 'Pak Budi', noWa: '081234560002', limitUtang: 200000, catatan: '' },
  { nama: 'Mbak Rina', noWa: '081234560003', limitUtang: 0, catatan: 'Gajian tiap tanggal 25' },
  { nama: 'Mas Joko', noWa: '', limitUtang: 150000, catatan: 'Tukang ojek pangkalan' },
]

/** PRNG deterministik agar data contoh selalu sama. */
function acak(seed: number) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

export async function isiDataContoh(db: WarungDB): Promise<void> {
  const r = acak(42)
  const HARI = 14
  const hariIni = awalHari(Date.now())

  // 1. Rencana penjualan dulu, agar stok awal = terjual + sisa yang diinginkan.
  type Rencana = { waktu: number; baris: [idx: number, qty: number, satuanIdx: number][]; metode: MetodeBayar; pelanggan?: number }
  const rencana: Rencana[] = []
  const terjual = new Array(PRODUK.length).fill(0)
  for (let h = HARI; h >= 0; h--) {
    const jumlahTrx = h === 0 ? 6 : 9 + Math.floor(r() * 8)
    for (let t = 0; t < jumlahTrx; t++) {
      const jamKe = 6 + r() * 15 // 06.00–21.00
      let waktu = hariIni - h * 86_400_000 + Math.floor(jamKe * 3_600_000)
      if (h === 0) waktu = Math.min(waktu, Date.now() - (jumlahTrx - t) * 600_000)
      const baris: Rencana['baris'] = []
      const n = 1 + Math.floor(r() * 3)
      for (let i = 0; i < n; i++) {
        // pilih produk berbobot "laku"
        const total = PRODUK.reduce((s, p) => s + p[6], 0)
        let x = r() * total
        let idx = 0
        while ((x -= PRODUK[idx][6]) > 0) idx++
        if (baris.some((b) => b[0] === idx)) continue
        const p = PRODUK[idx]
        const punyaLain = (p[7]?.satuanLain?.length ?? 0) > 0
        const satuanIdx = punyaLain && r() < 0.08 ? 1 : 0
        const qty = satuanIdx ? 1 : 1 + Math.floor(r() * (p[4] < 5000 ? 5 : 2))
        const isi = satuanIdx ? p[7]!.satuanLain![0].isi : 1
        terjual[idx] += qty * isi
        baris.push([idx, qty, satuanIdx])
      }
      const u = r()
      const metode: MetodeBayar = u < 0.68 ? 'tunai' : u < 0.82 ? 'qris' : u < 0.9 ? 'transfer' : 'kasbon'
      rencana.push({ waktu, baris, metode, pelanggan: metode === 'kasbon' ? Math.floor(r() * PELANGGAN.length) : undefined })
    }
  }

  await db.transaction('rw', TABEL.map((t) => db.table(t)), async () => {
    for (const t of TABEL) await db.table(t).clear()
  })

  await simpanInfoWarung({
    nama: 'Warung Bu Sri',
    alamat: 'Jl. Melati No. 5',
    noHp: '0812-3456-7890',
    catatanStruk: 'Terima kasih sudah berbelanja',
  })

  // 2. Kategori, produk, pelanggan
  const kategoriId = new Map<string, number>()
  for (const k of new Set(PRODUK.map((p) => p[1]))) kategoriId.set(k, (await db.kategori.add({ nama: k })) as number)

  const mulai = hariIni - (HARI + 1) * 86_400_000
  const produkId: number[] = []
  for (const [i, [nama, kat, satuan, modal, jual, sisa, , ekstra]] of PRODUK.entries()) {
    const id = await tambahProduk(
      db,
      {
        nama,
        kategoriId: kategoriId.get(kat)!,
        barcode: undefined,
        satuan,
        hargaModal: modal,
        hargaJual: jual,
        stokMin: Math.max(3, Math.round((PRODUK[i][6] * 5) / 2)),
        satuanLain: [],
        hargaGrosir: [],
        aktif: true,
        ...ekstra,
      },
      terjual[i] + sisa,
    )
    produkId.push(id)
  }
  await db.mutasiStok.toCollection().modify({ waktu: mulai })
  await db.produk.toCollection().modify({ dibuat: mulai, diubah: mulai })

  const pelangganId: number[] = []
  for (const p of PELANGGAN) pelangganId.push((await db.pelanggan.add({ ...p, dibuat: mulai })) as number)

  // 3. Transaksi
  const produk = new Map((await db.produk.toArray()).map((p) => [p.id!, p]))
  for (const t of rencana) {
    const items = t.baris.map(([idx, qty, satuanIdx]) => {
      const p = produk.get(produkId[idx])!
      return buatItem(p, daftarSatuan(p)[satuanIdx], qty)
    })
    const total = items.reduce((s, i) => s + i.subtotal, 0)
    const dibayar =
      t.metode === 'tunai'
        ? [total, Math.ceil(total / 5000) * 5000, Math.ceil(total / 10000) * 10000, Math.ceil(total / 50000) * 50000][Math.floor(r() * 4)]
        : t.metode === 'kasbon'
          ? 0
          : total
    await simpanTransaksi(db, {
      items,
      diskon: 0,
      metode: t.metode,
      dibayar,
      pelangganId: t.pelanggan !== undefined ? pelangganId[t.pelanggan] : null,
      waktu: t.waktu,
    })
  }

  // 4. Beberapa pembayaran kasbon
  const bayar: [pelanggan: number, hariLalu: number, jumlah: number][] = [
    [0, 9, 20000],
    [1, 6, 15000],
    [2, 3, 30000],
    [0, 1, 10000],
  ]
  for (const [p, h, jumlah] of bayar) {
    await db.mutasiUtang.add({
      pelangganId: pelangganId[p],
      waktu: hariIni - h * 86_400_000 + 17 * 3_600_000,
      jenis: 'bayar',
      jumlah,
      catatan: 'Bayar tunai',
    })
  }
}
