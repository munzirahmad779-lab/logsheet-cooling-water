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

Tanggal, Hari (otomatis dari tanggal), Waktu (08.00, 12.00, 16.00, atau jam lain), T Inlet CW, T Outlet CW, T Inlet CCW, T Outlet CCW, Flow Rate (m3/jam), Pressure Air Laut (MPa), Pressure Inlet Air Laut (MPa), Pressure Outlet Air Laut (MPa), Beban (MW), Pressure Air Demin (MPa), Pressure Inlet Air Demin (MPa), Pressure Outlet Air Demin (MPa), dan Catatan opsional. Urutan isian mengikuti pengelompokan tabel kertas: Flow Rate, kelompok Pressure Air Laut, Beban, lalu kelompok Pressure Air Demin. Empat kolom inlet/outlet bersifat opsional pada formulir; kosong berarti tampil tanda strip.

Tabel Rekap Entri diawali kolom **No**, yaitu nomor urut tampil yang dihitung saat tabel ditampilkan mengikuti urutan baris, bukan data yang disimpan. Karena itu nomor selalu rapat kembali sesudah ada entri yang dihapus, dan kolom ini tidak ikut pada ekspor CSV maupun grafik.

Keenam kolom pressure semuanya dalam MPa: tidak ada aturan arah tekanan (outlet yang lebih tinggi dari inlet tidak ditandai merah) dan tidak ada kolom hitungan ΔP. Keenamnya hanya diperiksa terhadap rentang normal pada panel Pengaturan. Kolom inlet/outlet adalah kolom baru dengan kunci data baru: untuk entri yang tersimpan dari versi sebelumnya, kolom ini mulai kosong (tampil tanda strip) dan dapat diisi lewat tombol Edit.

Kolom hitungan otomatis:

- ΔT CW = T Outlet CW dikurangi T Inlet CW
- ΔT CCW = T Inlet CCW dikurangi T Outlet CCW (CCW didinginkan di penukar panas, jadi inletnya lebih panas dari outletnya dan ΔT bernilai positif pada keadaan normal)

Kedua kolom hitungan ini **disembunyikan dari tabel rekap secara bawaan** karena tidak ada pada tabel kertas aslinya. Kolomnya tidak dihapus: nilainya tetap dihitung, tetap tercantum pada ekspor CSV, dan tetap dapat dipilih sebagai parameter Grafik Tren. Untuk menampilkannya di tabel, centang **Tampilkan kolom hitungan (ΔT)** di atas tabel Rekap Entri; pilihan ini tersimpan di browser. Tampilan cetak mengikuti keadaan terakhir: bila kolom sedang disembunyikan, hasil cetak juga tidak memuatnya.

## Judul logsheet

Meniru judul tulisan tangan yang membentang di paling bawah tabel kertas, pengguna dapat mengisi **Judul logsheet** pada panel Pengaturan (misalnya judul analisisnya). Judul yang terisi tampil rata tengah tepat di bawah tabel Rekap Entri dan langsung berubah begitu diketik, tanpa memuat ulang halaman. Judul ikut tercetak pada posisi yang sama di bawah tabel, dan menjadi baris pertama pada ekspor CSV. Bila judul dikosongkan, tidak ada judul yang tampil, tercetak, atau terekspor. Judul tersimpan di browser dan tidak ikut terhapus oleh tombol **Kembalikan Bawaan** pada panel Pengaturan.

## Aturan pemeriksa kewajaran

Status **Janggal** (merah) bila salah satu terpenuhi:

- T Outlet CW sama atau lebih rendah dari T Inlet CW (air laut seharusnya keluar lebih hangat)
- T Outlet CCW lebih tinggi dari T Inlet CCW (CCW seharusnya keluar lebih dingin sesudah didinginkan di penukar panas)

Status **Perlu cek** (kuning) bila:

- Nilai berada di luar rentang normal pada panel Pengaturan. Nilai bawaan: suhu 15 s.d. 60 °C, flow 0 s.d. 5000 m3/jam, pressure 0 s.d. 2 MPa (berlaku untuk keenam kolom pressure), beban 0 s.d. 500 MW.
- Suhu atau ΔT berubah lebih dari ambang lonjakan (bawaan 8 °C) dibanding bacaan sebelumnya pada hari yang sama.

Setiap entri bermasalah menampilkan alasannya dengan bahasa sederhana di kolom Status. Jumlah entri janggal dan perlu cek diringkas di bagian atas halaman.

## Data contoh

Tombol **Isi data contoh** memuat 6 entri contoh (tanggal 30 November dan 1 Desember 2026). Sebagian contoh memang sengaja dibuat janggal atau melonjak supaya pemeriksa terlihat bekerja: satu entri dengan T Outlet CW lebih rendah dari inlet, satu entri dengan T Outlet CCW lebih tinggi dari inlet, dan satu entri dengan lonjakan suhu. Nilai pressure contoh berada pada skala MPa (sekitar 0,25 s.d. 0,45), dengan outlet sedikit di bawah inlet. Data contoh adalah data rekaan untuk uji coba, bukan data operasional. Gunakan tombol **Hapus semua data** untuk membersihkannya sebelum mulai mencatat data sungguhan.

## Ekspor dan cetak

- **Ekspor CSV**: mengunduh semua entri beserta kolom hitungan, status, dan alasan kewajaran. Pemisah kolom memakai titik koma agar langsung terbaca rapi di Excel. Bila judul logsheet diisi, judul menjadi baris pertama berkas.
- **Cetak**: membuka dialog cetak browser dengan tampilan tabel saja, cocok disimpan sebagai PDF. Judul logsheet, bila diisi, ikut tercetak di bawah tabel.

## Catatan pemakaian

- Satu tanggal dan jam yang sama hanya boleh berisi satu entri. Untuk memperbaiki, gunakan tombol Edit pada entri tersebut.
- Data hanya tersimpan di browser dan perangkat yang sama. Ekspor CSV secara berkala sebagai cadangan.
- Rentang normal dan ambang lonjakan dapat diubah di panel Pengaturan dan ikut tersimpan di browser.
- Entri lama yang tersimpan dari versi pasangan tekanan (inlet/outlet, satuan bar) dimigrasikan otomatis saat halaman dimuat: nilai tunggal Pressure Air Laut diisi dari nilai Pressure Inlet Air Laut lama, dan nilai Pressure Air Demin diisi dari nilai Pressure Inlet Air Demin lama. Hasil migrasi itu yang tampil di tabel, di formulir Edit, dan di ekspor CSV. Kunci-kunci lama tidak dihapus dari data tersimpan, hanya tidak ditampilkan dan tidak diekspor lagi. Entri lama yang hanya memiliki nilai outlet (tanpa inlet) tampil kosong (tanda strip) pada kolom pressure barunya dan dapat diisi lewat tombol Edit. Rentang pressure lama (satuan bar) yang tersimpan di panel Pengaturan diabaikan dengan aman; rentang yang berlaku kini adalah rentang MPa untuk keenam kolom pressure. Kolom inlet/outlet MPa yang baru tidak pernah diisi dari kunci lama mana pun: nilai era bar yang masih tersimpan pada entri lama (misalnya Pressure Inlet Air Demin lama sebesar 5,7) tidak muncul di kolom baru; kolom itu mulai kosong untuk semua entri lama.
