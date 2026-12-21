# Warungku — Ide & Rancangan Fitur

Dokumen ini berisi kumpulan ide fitur untuk sistem manajemen warung (toko kelontong / warung makan kecil), disusun berdasarkan masalah sehari-hari pemilik warung dan pola yang umum dipakai aplikasi sejenis di Indonesia (aplikasi kasir dan pencatatan seperti BukuWarung, Kasir Pintar, Qasir, Majoo, Moka).

> **Status:** Tahap 1 sudah dibangun sebagai PWA offline untuk HP Android (target: warung kelontong, dipakai pemilik sendiri).
> Data disimpan lokal di HP dengan backup file. Yang belum: login & sinkron cloud, import Excel/CSV, cetak langsung via
> Bluetooth (sementara lewat menu Bagikan ke aplikasi printer seperti RawBT).

Fitur dibagi menjadi **3 tahap prioritas** supaya bisa dibangun bertahap:

- **Tahap 1 (MVP)**: yang wajib ada agar warung bisa langsung pakai.
- **Tahap 2**: yang membuat pemilik lebih hemat waktu dan uang.
- **Tahap 3**: pengembangan lanjutan.

---

## 1. Masalah utama pemilik warung

| Masalah | Fitur yang menjawab |
|---|---|
| Tidak tahu untung/rugi sebenarnya | Kasir + laporan laba (harga jual − harga modal) |
| Stok sering habis tanpa sadar, atau barang kedaluwarsa | Manajemen stok + peringatan stok menipis & kedaluwarsa |
| Banyak pelanggan "ngebon", catatan di buku hilang/lupa | Buku utang-piutang (kasbon) + pengingat via WhatsApp |
| Uang pribadi dan uang warung bercampur | Pencatatan kas masuk/keluar terpisah |
| Harga di supplier berubah-ubah | Riwayat harga beli per supplier |
| Penjaga warung bergantian, takut ada selisih uang | Akun karyawan, shift, dan rekap tutup kas |
| Sinyal internet di daerah sering putus | Mode offline, sinkron otomatis saat online |

---

## 2. Tahap 1 — MVP

### 2.1 Kasir (Point of Sale)
- Cari produk dengan nama, kategori, atau **scan barcode** (pakai kamera HP).
- Keranjang belanja: tambah/kurangi jumlah, diskon per item atau per transaksi.
- Pembayaran: **tunai** (hitung kembalian otomatis), **QRIS**, transfer, dan **utang/kasbon**.
- Tombol cepat untuk produk paling laris.
- Struk: cetak ke **printer thermal Bluetooth** (58 mm) atau kirim via **WhatsApp**.
- Batalkan / retur transaksi (dengan catatan alasan, stok kembali otomatis).

### 2.2 Produk & Stok
- Data produk: nama, kategori, barcode, **harga modal**, **harga jual**, satuan, stok, foto.
- **Multi-satuan**: contoh beli per *dus* isi 40, jual per *pcs* dan per *renceng*; stok dikonversi otomatis.
- **Harga grosir bertingkat**: contoh 1–5 pcs Rp3.000, ≥6 pcs Rp2.800.
- Stok berkurang otomatis setiap penjualan.
- **Peringatan stok menipis** (batas minimum per produk).
- Penyesuaian stok manual (barang rusak, hilang, dipakai sendiri) beserta alasannya.
- Import produk massal dari Excel/CSV.

### 2.3 Utang Pelanggan (Kasbon)
- Daftar pelanggan: nama, nomor WhatsApp, batas maksimal utang.
- Catat utang dari transaksi kasir atau input manual.
- Pembayaran utang (bisa dicicil), sisa utang terhitung otomatis.
- **Kirim pengingat tagihan via WhatsApp** (link `wa.me` berisi rincian utang).
- Riwayat utang per pelanggan.

### 2.4 Laporan Dasar
- Ringkasan harian: omzet, jumlah transaksi, **laba kotor**, metode pembayaran.
- Laporan per periode (harian / mingguan / bulanan).
- Produk terlaris dan produk paling menguntungkan.
- Total piutang yang belum tertagih.

### 2.5 Akun & Keamanan
- Login pemilik (nomor HP + OTP atau email + kata sandi).
- Data tersimpan di cloud, bisa dibuka dari beberapa perangkat.
- Mode **offline-first**: transaksi tetap bisa dicatat tanpa internet, disinkronkan saat online.

---

## 3. Tahap 2 — Efisiensi

### 3.1 Pembelian & Supplier
- Data supplier (nama, kontak, produk yang disuplai).
- Catat pembelian/kulakan → stok bertambah & harga modal ter-update (rata-rata tertimbang).
- **Utang ke supplier** (hutang dagang) dan jatuh temponya.
- Riwayat harga beli per supplier untuk membandingkan harga termurah.
- **Saran belanja (restock)** otomatis berdasarkan rata-rata penjualan & stok minimum.

### 3.2 Kas & Keuangan
- Catatan **pengeluaran operasional**: listrik, sewa, gaji, plastik, dll.
- Pemisahan **prive** (uang diambil pemilik untuk pribadi).
- Laporan **laba bersih** = laba kotor − pengeluaran operasional.
- Arus kas: saldo laci, saldo rekening/e-wallet.

### 3.3 Karyawan & Shift
- Peran: **Pemilik**, **Kasir** (hanya jualan), **Admin Stok**.
- Hak akses per peran (contoh: kasir tidak bisa melihat harga modal atau menghapus transaksi).
- **Buka & tutup shift**: modal awal laci, uang akhir, otomatis menghitung **selisih kas**.
- Riwayat aktivitas (siapa mengubah harga, siapa membatalkan transaksi).

### 3.4 Kedaluwarsa & Stok Opname
- Catat tanggal kedaluwarsa per batch, peringatan H-30 / H-7.
- **Stok opname**: hitung fisik, bandingkan dengan sistem, catat selisih.

### 3.5 Notifikasi
- Ringkasan penjualan harian dikirim ke pemilik (push notifikasi / WhatsApp).
- Peringatan stok menipis, barang hampir kedaluwarsa, utang pelanggan jatuh tempo.

---

## 4. Tahap 3 — Pengembangan Lanjutan

- **Multi-cabang**: satu pemilik mengelola beberapa warung, transfer stok antar cabang.
- **Penjualan produk digital (PPOB)**: pulsa, paket data, token listrik, bayar BPJS/PDAM — sumber pendapatan tambahan (butuh kerja sama dengan penyedia/agregator PPOB).
- **Katalog online / pesan antar**: pelanggan sekitar memesan lewat link katalog dan dikirim ke WhatsApp warung.
- **Program loyalitas**: poin pelanggan, harga khusus pelanggan langganan.
- **Insight cerdas**: prediksi penjualan, jam ramai, rekomendasi harga jual berdasarkan margin.
- **Fitur warung makan**: menu + resep (stok bahan baku berkurang per porsi), pesanan per meja, dine-in/bawa pulang.
- **Ekspor laporan** ke PDF/Excel untuk pengajuan pinjaman modal (KUR) atau pajak UMKM.
- **Backup & restore** data.

---

## 5. Gambaran Model Data (awal)

```
users            (id, nama, no_hp, peran, warung_id)
warung           (id, nama, alamat, pemilik_id)
kategori         (id, warung_id, nama)
produk           (id, warung_id, kategori_id, nama, barcode, harga_modal, harga_jual, stok, stok_min, satuan_dasar)
produk_satuan    (id, produk_id, nama_satuan, isi, harga_jual)          -- multi-satuan
harga_grosir     (id, produk_id, min_qty, harga)
pelanggan        (id, warung_id, nama, no_wa, limit_utang)
transaksi        (id, warung_id, kasir_id, pelanggan_id, total, diskon, metode_bayar, status, waktu)
transaksi_item   (id, transaksi_id, produk_id, qty, satuan, harga_jual, harga_modal)
utang            (id, pelanggan_id, transaksi_id, jumlah, sisa, jatuh_tempo)
pembayaran_utang (id, utang_id, jumlah, waktu)
supplier         (id, warung_id, nama, kontak)
pembelian        (id, supplier_id, total, status_bayar, waktu)
pembelian_item   (id, pembelian_id, produk_id, qty, harga_beli, kedaluwarsa)
mutasi_stok      (id, produk_id, jenis, qty, alasan, referensi_id, waktu)  -- jejak semua perubahan stok
pengeluaran      (id, warung_id, kategori, jumlah, catatan, waktu)
shift            (id, kasir_id, modal_awal, uang_akhir, selisih, buka, tutup)
```

Catatan penting:
- `transaksi_item` menyimpan **harga_modal saat transaksi** agar laporan laba tetap akurat walau harga modal berubah kemudian.
- Semua perubahan stok dicatat di `mutasi_stok` supaya stok bisa ditelusuri dan diaudit.

---

## 6. Usulan Teknologi

| Kebutuhan | Pilihan yang disarankan |
|---|---|
| Aplikasi | **PWA** (web yang bisa di-install di HP Android) — murah, satu kode untuk HP & laptop |
| Frontend | Next.js / React + Tailwind CSS |
| Backend & database | **Supabase** (PostgreSQL, autentikasi, Row Level Security per warung) |
| Offline | IndexedDB (Dexie.js) + antrean sinkronisasi |
| Scan barcode | Kamera HP via library seperti `html5-qrcode` / ZXing |
| Cetak struk | Web Bluetooth ke printer thermal ESC/POS |
| Hosting | Vercel |

Alternatif: jika ingin aplikasi Android native (akses Bluetooth & offline lebih andal), bisa memakai **Flutter** atau **React Native** dengan backend yang sama.

---

## 7. Pertanyaan untuk Menentukan Arah

1. Jenis warung yang menjadi target: **kelontong/sembako**, **warung makan**, atau keduanya?
2. Dipakai sendiri oleh pemilik, atau ada **karyawan/penjaga** bergantian?
3. Perangkat utama: **HP Android**, tablet, atau laptop/PC?
4. Apakah perlu **cetak struk**, atau cukup struk digital via WhatsApp?
5. Satu warung saja, atau ada rencana **banyak cabang**?
6. Apakah akan dijual sebagai produk (SaaS berlangganan) atau untuk pemakaian pribadi?
