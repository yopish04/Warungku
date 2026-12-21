const rupiahFmt = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })

export function rupiah(n: number): string {
  const s = rupiahFmt.format(Math.abs(Math.round(n)))
  return `${n < 0 ? '-' : ''}Rp${s}`
}

export function angka(n: number): string {
  return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 3 }).format(n)
}

/** Ambil angka dari input teks, misal "12.500" -> 12500. */
export function parseAngka(s: string): number {
  const bersih = s.replace(/[^\d,-]/g, '').replace(',', '.')
  const n = Number(bersih)
  return Number.isFinite(n) ? n : 0
}

export function tanggal(ms: number): string {
  return new Date(ms).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function jam(ms: number): string {
  return new Date(ms).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
}

export function tanggalJam(ms: number): string {
  return `${tanggal(ms)} ${jam(ms)}`
}

/** Normalisasi nomor HP Indonesia ke format internasional tanpa "+", misal 0812... -> 62812... */
export function normalisasiNoWa(no: string): string {
  let d = no.replace(/\D/g, '')
  if (d.startsWith('0')) d = '62' + d.slice(1)
  else if (d.startsWith('8')) d = '62' + d
  return d
}

export function linkWa(no: string | undefined, pesan: string): string {
  const tujuan = no ? normalisasiNoWa(no) : ''
  return `https://wa.me/${tujuan}?text=${encodeURIComponent(pesan)}`
}

export function awalHari(ms: number): number {
  const d = new Date(ms)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

export function akhirHari(ms: number): number {
  const d = new Date(ms)
  d.setHours(23, 59, 59, 999)
  return d.getTime()
}

/** yyyy-mm-dd untuk input type=date (zona waktu lokal). */
export function keInputTanggal(ms: number): string {
  const d = new Date(ms)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function dariInputTanggal(s: string): number {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d).getTime()
}
