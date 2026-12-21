import { useEffect, useId, useRef, useState } from 'react'
import { Modal } from './ui'

/** Scan barcode memakai kamera belakang HP. */
export function Scanner({
  buka,
  tutup,
  hasil,
  judul = 'Scan barcode',
}: {
  buka: boolean
  tutup: () => void
  hasil: (kode: string) => void
  judul?: string
}) {
  const id = 'scanner-' + useId().replace(/:/g, '')
  const [error, setError] = useState('')
  const [ketik, setKetik] = useState('')
  const hasilRef = useRef(hasil)
  hasilRef.current = hasil

  useEffect(() => {
    if (!buka) return
    setError('')
    let selesai = false
    let scanner: import('html5-qrcode').Html5Qrcode | null = null
    // Library scanner cukup besar, jadi baru dimuat saat dibutuhkan.
    const mulai = import('html5-qrcode')
      .then(({ Html5Qrcode, Html5QrcodeSupportedFormats: F }) => {
        if (selesai) return
        scanner = new Html5Qrcode(id, {
          formatsToSupport: [F.EAN_13, F.EAN_8, F.UPC_A, F.UPC_E, F.CODE_128, F.CODE_39, F.QR_CODE],
          verbose: false,
          useBarCodeDetectorIfSupported: true,
        })
        return scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: (w, h) => ({ width: Math.floor(w * 0.85), height: Math.floor(Math.min(h, w) * 0.45) }) },
        (kode) => {
          if (selesai) return
          selesai = true
          navigator.vibrate?.(80)
          hasilRef.current(kode)
        },
        () => {},
      )
      })
      .catch(() => setError('Kamera tidak bisa dibuka. Pastikan izin kamera untuk aplikasi ini sudah diberikan.'))
    return () => {
      selesai = true
      mulai
        .then(() => {
          if (scanner?.isScanning) return scanner.stop()
        })
        .catch(() => {})
    }
  }, [buka, id])

  return (
    <Modal buka={buka} tutup={tutup} judul={judul}>
      <div id={id} className="overflow-hidden rounded-xl bg-black" style={{ minHeight: 240 }} />
      {error ? (
        <p className="text-sm text-red-600">{error}</p>
      ) : (
        <p className="text-center text-sm text-slate-500">Arahkan kamera ke barcode pada kemasan</p>
      )}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (ketik.trim()) {
            hasilRef.current(ketik.trim())
            setKetik('')
          }
        }}
      >
        <input
          className="input"
          inputMode="numeric"
          aria-label="Ketik barcode"
          placeholder="Atau ketik nomor barcode"
          value={ketik}
          onChange={(e) => setKetik(e.target.value)}
        />
        <button className="btn-primary" disabled={!ketik.trim()}>
          OK
        </button>
      </form>
    </Modal>
  )
}
