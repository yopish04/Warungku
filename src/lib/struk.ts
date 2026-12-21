import type { Transaksi } from '../db'
import { angka, rupiah, tanggalJam } from './format'

export interface InfoWarung {
  nama: string
  alamat: string
  noHp: string
  catatanStruk: string
}

export const NAMA_METODE: Record<Transaksi['metode'], string> = {
  tunai: 'Tunai',
  qris: 'QRIS',
  transfer: 'Transfer',
  kasbon: 'Kasbon',
}

const LEBAR = 32 // karakter untuk printer thermal 58 mm

function baris(kiri: string, kanan: string): string {
  const spasi = Math.max(1, LEBAR - kiri.length - kanan.length)
  return kiri + ' '.repeat(spasi) + kanan
}

function tengah(s: string): string {
  const pad = Math.max(0, Math.floor((LEBAR - s.length) / 2))
  return ' '.repeat(pad) + s
}

/** Struk teks polos: bisa dibagikan ke WhatsApp atau aplikasi printer Bluetooth (mis. RawBT). */
export function teksStruk(t: Transaksi, w: InfoWarung, namaPelanggan?: string, sisaUtang?: number): string {
  const garis = '-'.repeat(LEBAR)
  const l: string[] = []
  l.push(tengah(w.nama || 'Warungku'))
  if (w.alamat) l.push(tengah(w.alamat))
  if (w.noHp) l.push(tengah(w.noHp))
  l.push(garis)
  l.push(t.nomor)
  l.push(tanggalJam(t.waktu))
  if (namaPelanggan) l.push(`Pelanggan: ${namaPelanggan}`)
  l.push(garis)
  for (const i of t.items) {
    l.push(i.nama)
    l.push(baris(`  ${angka(i.qty)} ${i.satuan} x ${angka(i.hargaJual)}`, angka(i.subtotal)))
  }
  l.push(garis)
  if (t.diskon > 0) {
    l.push(baris('Subtotal', rupiah(t.subtotal)))
    l.push(baris('Diskon', '-' + rupiah(t.diskon)))
  }
  l.push(baris('TOTAL', rupiah(t.total)))
  l.push(baris(NAMA_METODE[t.metode], rupiah(t.dibayar)))
  if (t.metode === 'tunai') l.push(baris('Kembali', rupiah(t.kembalian)))
  if (t.metode === 'kasbon') l.push(baris('Kasbon', rupiah(t.total - t.dibayar)))
  if (sisaUtang !== undefined && sisaUtang > 0) l.push(baris('Total kasbon', rupiah(sisaUtang)))
  if (t.status === 'batal') l.push(tengah('*** DIBATALKAN ***'))
  l.push(garis)
  l.push(tengah(w.catatanStruk || 'Terima kasih'))
  return l.join('\n')
}

export function teksTagihan(namaWarung: string, namaPelanggan: string, saldo: number): string {
  return (
    `Halo ${namaPelanggan}, ini pengingat dari ${namaWarung || 'warung kami'}.\n\n` +
    `Total kasbon Anda saat ini: *${rupiah(saldo)}*.\n\n` +
    `Mohon dilunasi jika sudah ada rezeki. Terima kasih 🙏`
  )
}
