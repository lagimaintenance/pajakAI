# Pajak AI

Aplikasi web akuntansi dan perpajakan Indonesia **100% client-side** (berjalan langsung di browser tanpa backend server, menggunakan `pdf.js`, `SheetJS`, `ExcelJS`, dan `JSZip`).

- **Live Web (Firebase Hosting):** https://pajakai-4cbfa.web.app
- **Mirror (GitHub Pages):** https://lagimaintenance.github.io/pajakAI/

---

## Fitur Utama (3 Modul Mandiri)

### 1. Rekening Koran → GL
- Membaca file PDF (atau ZIP berisi PDF) mutasi rekening bank Indonesia (BCA, BSI, CIMB Niaga, Mandiri, Muamalat, Permata, dan format tabel generik).
- Menghasilkan tabel General Ledger terstandar dan ekspor `.xlsx` berformula dengan styling `Calibri 12`.

### 2. Pipeline SPT 1771 (5 Langkah)
- **Step 1 — Konsolidasi Multi-Sheet GL:**
  - Mendukung workbook multi-sheet (`Cash / Bank Auto-Mirror` & `Memo / Journal Double-Entry`), format **Grouped Akun** (nama/kode akun di atas blok transaksi dalam satu sheet), serta deteksi otomatis / pilihan manual kolom (`Tanggal`, `Kode Akun`, `Nama Akun`, `Keterangan`, `Debet`, `Kredit`, `Nilai Tunggal`).
  - Mendukung **Referensi Tahun Lalu** (Mode A tanpa referensi, Mode B prior-year TB, Mode C full prior-year Working Paper).
- **Step 2 — Aset Tetap Fiskal (`FA`):**
  - Perhitungan penyusutan fiskal garis lurus sesuai **UU PPh Pasal 11 / PMK 72/2023** (Golongan 1–4, Bangunan Permanen & Non-Permanen) beserta jurnal otomatis `Auto-FA`.
- **Step 3 — Trial Balance (`TB`) & Mapping WP:**
  - Import TB dari Excel (pilih sheet, mode `Saldo Awal` tahun ini atau `Saldo Akhir` tahun lalu, dan mapping kolom).
  - Auto-mapping berbasis nama akun (Indonesia & Inggris) dengan konsistensi prefix BS/PL, input kategori bebas/custom, dan simpan mapping di browser (`localStorage`).
- **Step 4 — Working Paper (`WP`) & PPh Badan SPT 1771:**
  - Analisis vertikal (`%`), rekonsiliasi fiskal (`Beda Tetap` & `Beda Waktu`), perhitungan PKP (`ROUNDDOWN -3`), PPh Terutang (Pasal 31E & 22%), serta kredit pajak **PPh 22, PPh 23, dan PPh 25**.
- **Step 5 — Laporan Posisi Keuangan (`BS`) & Laba Rugi (`PL`) + Ekspor 7-Sheet Excel:**
  - Mendukung tampilan & ekspor **Bahasa Indonesia / English** (`Auto-Detect`, `ID`, `EN`).
  - Ekspor `.xlsx` tepat **7 sheet berformula aktif** (`Status`, `GL`, `TB`, `WP`, `FA`, `BS`, `PL`) dengan styling `Calibri 12` dan header `#BFBFBF`.

### 3. Rekap SPT Masa
- Membaca batch PDF SPT Masa **CoreTax (2025+)** maupun **DJP Online / Legacy (≤2024)** untuk **PPN**, **PPh Unifikasi**, dan **PPh 21**.
- Matriks kelengkapan 12 bulan, penanganan pembetulan otomatis (`P0`/`P1`/dst.), pratinjau tabel yang bisa diedit langsung, dan ekspor `.xlsx` tepat **3 sheet berformula aktif** (`PPN`, `PPh Unifikasi`, `PPh 21`).

---

## Struktur Repository

```text
├── public/
│   ├── index.html              # Antarmuka utama & navigasi 3 modul
│   └── js/
│       ├── excelStyles.js      # Utilitas styling ExcelJS (Calibri 12, #BFBFBF)
│       ├── pdfUtils.js         # Ekstraksi teks PDF via pdf.js
│       ├── rkParser.js         # Parser & exporter Rekening Koran → GL
│       ├── pipelineEngine.js   # Engine 5 langkah SPT 1771 & parser GL/TB/FA
│       ├── pipelineExcel.js    # Exporter 7-sheet formula-linked SPT 1771
│       ├── sptMasaParser.js    # Parser PDF SPT Masa CoreTax & Legacy
│       └── sptMasaExcel.js     # Exporter 3-sheet formula-linked Rekap SPT Masa
├── firebase.json               # Konfigurasi Firebase Hosting (no-cache HTML/JS)
└── .github/workflows/
    ├── deploy-firebase.yml     # Auto-deploy ke Firebase Hosting
    └── deploy-pages.yml        # Auto-deploy ke GitHub Pages
```

## Menjalankan Secara Lokal

Cukup sajikan folder `public/` dengan HTTP server statis apa pun:

```bash
python3 -m http.server 8080 --directory public
```

Lalu buka `http://localhost:8080`.

## Keamanan & Privasi

Seluruh pembacaan file PDF/Excel dan penyusunan laporan keuangan dilakukan **100% di sisi browser pengguna** — tidak ada dokumen transaksi atau laporan pajak yang dikirim ke server eksternal.
