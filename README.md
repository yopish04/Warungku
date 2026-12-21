# Warungku

Aplikasi kasir, stok, dan buku kasbon untuk **warung kelontong**, dirancang untuk dipakai pemilik sendiri di **HP Android**.

- Bisa di-install di layar utama HP seperti aplikasi biasa (PWA).
- **Bekerja tanpa internet**: semua data tersimpan di HP.
- Backup & pulihkan data lewat file.

## Fitur (Tahap 1)

**Kasir**
- Tombol produk diurutkan dari yang paling laris, filter kategori, pencarian.
- Scan barcode dengan kamera HP.
- Multi-satuan (pcs / renceng / dus) dan harga grosir otomatis.
- Item manual untuk barang yang belum terdaftar.
- Diskon, bayar Tunai (tombol uang pas & pecahan, kembalian otomatis), QRIS, Transfer, Kasbon (bisa uang muka).
- Struk dikirim lewat WhatsApp atau dibagikan ke aplikasi printer Bluetooth (mis. RawBT).

**Produk & stok**
- Harga modal & jual dengan perhitungan untung/margin.
- Stok berkurang otomatis saat terjual, peringatan stok menipis.
- Stok masuk (kulakan) dengan harga modal rata-rata tertimbang, koreksi/stok opname, barang rusak/hilang.
- Riwayat setiap perubahan stok.

**Buku kasbon**
- Saldo kasbon per pelanggan, batas maksimal kasbon.
- Catat pembayaran (bisa dicicil) dan kasbon manual.
- Kirim pengingat tagihan lewat WhatsApp.

**Laporan**
- Omzet, laba kotor, margin, jumlah transaksi per periode.
- Rincian per metode pembayaran, produk terlaris & paling menguntungkan, per hari.
- Total kasbon belum dibayar dan nilai stok.

**Lainnya**
- Riwayat transaksi, kirim ulang struk, batalkan transaksi (stok & kasbon ikut dikembalikan).
- Profil warung untuk struk, kategori produk, backup/pulihkan data.

Rencana fitur berikutnya ada di [docs/IDE-FITUR.md](docs/IDE-FITUR.md).

## Menjalankan

```bash
npm install
npm run dev        # mode pengembangan
npm test           # tes logika (harga, stok, kasbon, laporan, backup)
npm run build      # build produksi ke folder dist/
npm run build:demo # build demo (data contoh, tanpa service worker) ke folder dist-demo/
```

## Memasang di HP Android

1. Hosting folder `dist/` di layanan HTTPS (mis. Vercel, Netlify, atau GitHub Pages). HTTPS wajib agar kamera dan
   mode offline berfungsi.
2. Buka alamatnya di **Chrome** Android → menu ⋮ → **Tambahkan ke layar utama / Instal aplikasi**.
3. Setelah terpasang, aplikasi bisa dibuka tanpa internet.

> **Penting:** data tersimpan di HP. Lakukan **Backup** secara rutin (menu Lainnya) dan simpan filenya di Google Drive
> atau WhatsApp agar data aman jika HP rusak atau ganti HP.

## Teknologi

React + TypeScript + Vite, Tailwind CSS, Dexie (IndexedDB), vite-plugin-pwa, html5-qrcode.

```
src/
  db.ts              skema database lokal
  lib/               logika bisnis (harga, operasi stok/transaksi/kasbon, laporan, struk, backup)
  components/        komponen UI (modal, input angka, scanner, dll.)
  pages/             halaman aplikasi
```
