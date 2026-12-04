# Logsheet Cooling Water

Aplikasi web statis untuk mencatat logsheet operasional cooling water, menggantikan formulir kertas yang diisi tiga kali sehari (08.00, 12.00, 16.00). Dilengkapi pemeriksa kewajaran otomatis yang menandai angka yang tidak masuk akal langsung di tabel, grafik tren, ekspor CSV, dan tampilan cetak.

Tanpa dependensi luar sama sekali. Cukup buka `index.html` di browser, atau sajikan folder ini dengan server statis apa pun. Semua data tersimpan di localStorage browser yang dipakai.

## Berkas

| Berkas | Isi |
| --- | --- |
| `index.html` | Struktur halaman: formulir, tabel rekap, grafik, pengaturan |
| `styles.css` | Gaya tampilan, termasuk gaya khusus cetak |
| `app.js` | Logika aplikasi: penyimpanan, pemeriksa kewajaran, grafik SVG, ekspor CSV |
| `README.md` | Dokumen ini |

## Kolom yang dicatat

Tanggal, Hari (otomatis dari tanggal), Waktu (08.00, 12.00, 16.00, atau jam lain), T Inlet CW, T Outlet CW, T Inlet CCW, T Outlet CCW, Flow Rate (m3/jam), tiga pasangan tekanan menurut sirkuitnya (Pressure Inlet dan Pressure Outlet Air Laut, Pressure Inlet dan Pressure Outlet CCWP, Pressure Inlet dan Pressure Outlet Air Demin, semuanya dalam bar), Beban (MW), dan Catatan opsional.

Kolom hitungan otomatis:

- ΔT CW = T Outlet CW dikurangi T Inlet CW
- ΔT CCW = T Outlet CCW dikurangi T Inlet CCW
- ΔP Air Laut = Pressure Inlet Air Laut dikurangi Pressure Outlet Air Laut
- ΔP CCWP = Pressure Inlet CCWP dikurangi Pressure Outlet CCWP
- ΔP Air Demin = Pressure Inlet Air Demin dikurangi Pressure Outlet Air Demin

## Aturan pemeriksa kewajaran

Status **Janggal** (merah) bila salah satu terpenuhi:

- T Outlet CW sama atau lebih rendah dari T Inlet CW
- T Outlet CCW sama atau lebih rendah dari T Inlet CCW
- Pressure Outlet Air Laut sama atau lebih besar dari Pressure Inlet Air Laut
- Pressure Outlet CCWP sama atau lebih besar dari Pressure Inlet CCWP
- Pressure Outlet Air Demin sama atau lebih besar dari Pressure Inlet Air Demin

Status **Perlu cek** (kuning) bila:

- Nilai berada di luar rentang normal pada panel Pengaturan. Nilai bawaan: suhu 15 s.d. 60 °C, flow 0 s.d. 5000 m3/jam, pressure 0 s.d. 16 bar (berlaku untuk keenam kolom tekanan: inlet dan outlet Air Laut, CCWP, dan Air Demin), beban 0 s.d. 500 MW.
- Suhu atau ΔT berubah lebih dari ambang lonjakan (bawaan 8 °C) dibanding bacaan sebelumnya pada hari yang sama.

Setiap entri bermasalah menampilkan alasannya dengan bahasa sederhana di kolom Status. Jumlah entri janggal dan perlu cek diringkas di bagian atas halaman.

## Data contoh

Tombol **Isi data contoh** memuat 6 entri contoh (tanggal 30 November dan 1 Desember 2026). Sebagian contoh memang sengaja dibuat janggal atau melonjak supaya pemeriksa terlihat bekerja: satu entri dengan T Outlet CW lebih rendah dari inlet, satu entri dengan pressure outlet air laut lebih besar dari inlet, dan satu entri dengan lonjakan suhu. Data contoh adalah data rekaan untuk uji coba, bukan data operasional. Gunakan tombol **Hapus semua data** untuk membersihkannya sebelum mulai mencatat data sungguhan.

## Ekspor dan cetak

- **Ekspor CSV**: mengunduh semua entri beserta kolom hitungan, status, dan alasan kewajaran. Pemisah kolom memakai titik koma agar langsung terbaca rapi di Excel.
- **Cetak**: membuka dialog cetak browser dengan tampilan tabel saja, cocok disimpan sebagai PDF.

## Catatan pemakaian

- Satu tanggal dan jam yang sama hanya boleh berisi satu entri. Untuk memperbaiki, gunakan tombol Edit pada entri tersebut.
- Data hanya tersimpan di browser dan perangkat yang sama. Ekspor CSV secara berkala sebagai cadangan.
- Rentang normal dan ambang lonjakan dapat diubah di panel Pengaturan dan ikut tersimpan di browser.
- Entri lama yang tersimpan sebelum tekanan disusun ulang menjadi tiga pasangan (Air Laut, CCWP, Air Demin) tetap terbaca normal. Nilai Pressure Inlet dan Pressure Outlet lama kini tampil sebagai pasangan Air Laut, sedangkan kolom CCWP dan Air Demin tampil kosong (tanda strip) pada entri lama dan dapat diisi lewat tombol Edit. Nilai tunggal Pressure OCWP dan Pressure CCWP dari versi sebelumnya tidak lagi dipakai dan diabaikan.
