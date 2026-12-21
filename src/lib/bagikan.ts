import { toast } from '../components/ui'

/**
 * Bagikan teks lewat menu "Bagikan" Android (WhatsApp, aplikasi printer Bluetooth seperti RawBT, dll).
 * Jika tidak didukung, teks disalin ke clipboard.
 */
export async function bagikanTeks(teks: string, judul: string): Promise<void> {
  if (navigator.share) {
    try {
      await navigator.share({ title: judul, text: teks })
      return
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
    }
  }
  try {
    await navigator.clipboard.writeText(teks)
    toast('Struk disalin, silakan tempel di aplikasi lain')
  } catch {
    toast('Perangkat ini tidak mendukung fitur bagikan', 'gagal')
  }
}

export function unduhFile(isi: string, namaFile: string, tipe = 'application/json'): void {
  const url = URL.createObjectURL(new Blob([isi], { type: tipe }))
  const a = document.createElement('a')
  a.href = url
  a.download = namaFile
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
