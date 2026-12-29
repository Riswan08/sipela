# SIPELA — Sistem Informasi Perencanaan Listrik Distribusi & Aset

> *Pela* dalam budaya Maluku adalah ikatan persaudaraan antar negeri yang saling menolong. Semangat yang sama ada di jaringan distribusi: penyulang saling *back-up* lewat titik manuver (tie).

Aplikasi web untuk **membangun sendiri data jaringan distribusi 20 kV** ketika data SLD dan jarak antar aset belum tersedia.
Tidak butuh server atau database: semua data tersimpan otomatis di browser, dan bisa di-backup ke file.

## Masuk (login)

Aplikasi dibuka lewat `login.html` (otomatis dialihkan bila belum masuk):
- **Tamu / pengunjung**: tanpa akun, bisa melihat semua sistem, peta, SLD, tabel, dan analisis; tidak bisa menambah/mengubah/menghapus/backup (tombol edit, tab Data, dan mode Aset/Saluran disembunyikan; perubahan data diblokir).
- **Admin**: akses penuh. Kredensial disimpan sebagai hash SHA-256 di `login.html` (`ADMIN_HASH` = sha256("user:sandi")); ganti sandi dengan menghitung hash baru. "Ingat saya" menyimpan sesi di perangkat.

Catatan: ini aplikasi statis tanpa server, sehingga pembatasan tamu berlaku di sisi klien, dan data tersimpan **di browser masing-masing** (tamu di perangkat lain tidak otomatis melihat data admin kecuali dibagikan lewat backup).

## Publikasikan data untuk tamu

Di **Data → Publikasikan data untuk tamu** (admin): isi **token GitHub fine-grained** (hanya repo `sipela`, izin *Contents: Read and write*), lalu klik **Publikasikan semua sistem**. Aplikasi mengirim setiap sistem ke folder `data/` di repo lewat API GitHub (`data/systems.json` + `data/sys-<id>.json`), dan GitHub Pages menyajikannya ±1–2 menit kemudian. **Tamu** otomatis memuat data publikasi ini (hanya baca) di perangkat mana pun; admin di perangkat lain bisa **Ambil data publikasi ke perangkat ini**. Token hanya tersimpan di browser admin.

## Server data di Netlify (tanpa GitHub)

Di https://sipela.netlify.app data publikasi disimpan di server Netlify sendiri: `netlify/functions/data.mjs` melayani `/api/data` di atas **Netlify Blobs**. Tamu membaca tanpa login; admin menulis dengan **sandi admin** (diperiksa di server, bukan token GitHub). Kartu *Publikasikan data untuk tamu* otomatis berganti ke mode ini di host selain GitHub Pages; bila server belum berisi, tamu memakai publikasi GitHub Pages sebagai cadangan. Sandi server bisa diganti lewat variabel lingkungan `SIPELA_ADMIN_HASH` (sha256 dari `user:sandi`) di Netlify. Deploy kode ke Netlify dilakukan lewat unggahan (Netlify MCP/CLI), tidak bergantung pada GitHub.

## Cara menjalankan

**Cara cepat (laptop):** klik dua kali `index.html` (butuh internet untuk peta).

**Disarankan (supaya fitur GPS aktif):** jalankan server lokal di folder ini:

```bash
python3 -m http.server 8765
```

lalu buka http://localhost:8765

> Fitur GPS di HP hanya jalan kalau aplikasi dibuka lewat `https://` (misalnya di-hosting di GitHub Pages / Netlify / server internal) atau `localhost`.

## Fitur

| Menu | Fungsi |
|---|---|
| **Peta** | Tambah aset (PLTD, GI, GH, Gardu/Trafo, Recloser, LBS, FCO, Pelanggan TM, Tiang) dengan klik peta, **tempel titik koordinat** (desimal/DMS dari Google Maps atau GIS), atau **GPS saat survei**. Gambar saluran mengikuti jalur (titik belok) dan **panjangnya dihitung otomatis**. Ada layer satelit untuk menelusuri jalur tiang, plus alat ukur jarak. |
| **SLD** | **Single Line Diagram otomatis** dari topologi: trunk lurus, cabang turun, titik buka (NO) & tie antar penyulang ditandai. Bisa zoom/geser, ekspor SVG/PNG/**PDF vektor** (tajam saat di-zoom), dan cetak A3. |
| **Aset / Saluran** | Tabel yang bisa difilter dan diurutkan, rekap panjang (kms) per penyulang & penghantar, ekspor CSV. |
| **Analisis** | Beban hilir, arus, % KHA, **drop tegangan kumulatif**, dan estimasi susut per seksi. **Jarak antar aset** lewat jaringan maupun garis lurus, dan jarak dari satu aset ke semua aset sejenis (misalnya trafo → GH terdekat). |
| **Data** | Import **Excel / CSV / KML / KMZ (Google Earth)**, ekspor Excel / KML / GeoJSON (QGIS), backup/pulihkan JSON, tabel impedansi penghantar, dan parameter. |

## Import data GIS PLN (ArcGIS "Table To Excel")

Di tab **Data → Import data GIS PLN**, pilih file .xlsx hasil ekspor GIS (sheet TRAFO_DISTRIBUSI, TIANG, APP, JTM, JTR, boleh sebagian). Sheet dikenali dari kolomnya, jadi bisa dipakai untuk sistem lain yang diekspor dengan cara yang sama.

Data GIS biasanya belum lengkap untuk kebutuhan perencanaan, jadi aplikasi melengkapinya secara otomatis:

| Kondisi data GIS | Yang dilakukan aplikasi |
|---|---|
| JTM tanpa geometri | Tiang TM disambung dengan *Minimum Spanning Tree* (jalur terpendek antar tiang). Ruas yang lebih panjang dari batas ditandai **merah putus-putus** untuk dicek. |
| Gardu tanpa koordinat | Posisi diestimasi dari tiang TR nomor 01 tiap jurusan, lalu ditempelkan ke tiang TM terdekat (gardu portal). |
| Kapasitas trafo kosong | Beban diestimasi dari Σ daya kontrak pelanggan × faktor kebersamaan (default 0,4). |
| Tiang TR bernomor | JTR dirangkai sesuai urutan nomor tiang per jurusan. Jenis kabel diambil dari sheet JTR. |
| Titik pelanggan (APP) | Ditampilkan sebagai layer *Pelanggan (APP)*, dengan jumlah pelanggan, daya tersambung, dan jarak pelanggan terjauh per gardu. |

Setelah import, **tambahkan PLTD/GI sebagai sumber** (lewat titik koordinat), lalu klik **⚡ Sambung ke jaringan terdekat** — SLD langsung tergambar. Saat menggambar saluran manual, klik yang jatuh dekat tiang otomatis menempel ke tiang itu. SLD otomatis meringkas rangkaian tiang lurus menjadi satu ruas (dengan jumlah gawang).

## Format "Data bersih" per ULP

Importer GIS juga mengenali workbook hasil pembersihan (sheet **TRAFO**, **TIANG TM**, **TIANG TR**, **JTM (SUTM)**, **JTR**, **PERALATAN PELANGGAN**): trafo memakai koordinat & kVA aslinya, tiang TM yang tercatat memiliki Recloser/LBS/CO langsung menjadi peralatan, penghantar per penyulang diambil dari jenis & ukuran kawat JTM, dan daya pelanggan diperkirakan dari ampere MCB. Kode gardu yang tidak ada di sheet TRAFO tidak dibuat sebagai gardu.

Di tab Peta, panel **👁 Aset yang ditampilkan** mengatur jenis aset yang digambar (pembangkit, GI, GH, gardu, recloser, LBS, FCO, tiang TM/TR, saluran JTM/JTR, pelanggan); pilihan tersimpan di perangkat dan berlaku juga untuk tamu.

## Import seluruh UP3 sekaligus (26 sistem)

Daftar **ULP → Sistem → Penyulang** UP3 Masohi tertanam di `js/sistem.js` (sumber: *Data Sistem Per Penyulang.xlsx*). Saat file GIS seluruh UP3 diimport, wizard mengelompokkan tiap penyulang ke sistemnya (nama beda ejaan seperti TAMILOW→Tamilouw ditangani), menampilkan tabel untuk dikoreksi, lalu membuat/memperbarui satu entri sistem per sistem. Pilihan penyulang yang Anda tetapkan manual disimpan untuk import berikutnya. Dropdown **ULP** dan **Sistem** ada di kiri atas; setiap penyulang dalam satu sistem diberi warna berbeda (legenda di kiri bawah peta, klik untuk zoom).

Jenis penghantar JTM diambil dari sheet JTM (kolom `UKURAN_PENGHANTAR_TM`, berupa kode angka): wizard menampilkan pemetaan kode → penghantar (default 1=35, 2=70, 3=150, 4=240 mm²; kode lain Anda tetapkan, pilihan disimpan), dan tiap penyulang memakai penghantar yang dominan menurut panjang di GIS karena JTM di GIS tidak punya geometri per ruas.

Rekonstruksi JTM dilakukan **per penyulang** (MST hanya antar tiang berlabel penyulang yang sama), sehingga penyulang yang berjalan sejajar di koridor yang sama tidak saling tersambung dan tiap penyulang menjadi satu jalur di SLD. Gardu dan peralatan hanya disambungkan ke tiang penyulangnya sendiri.

Pengaman rekonstruksi: tiang dengan kolom PENYULANG kosong mengikuti penyulang tiang terdekat (≤ 300 m); ruas JTM/JTR dan sambungan gardu yang lebih jauh dari batas (default 1.500 m) tidak dibuat, sehingga jaringan boleh terpecah beberapa kelompok daripada tersambung palsu puluhan km.

## Import peralatan (Data Aset: CB, LBS, Recloser, PMCB, FCO, GH)

Di **Data → Import peralatan**, pilih file .xlsx "Data Aset" (kolom Nama Peralatan, Penyulang, Zona, Section, Latitude/Longitude, Merk, RTU, Kondisi, Jumlah Pelanggan). Untuk sistem aktif: peralatan berkoordinat **ditempelkan ke tiang TM terdekat** (≤ 80 m, tiang berubah jadi peralatan sehingga langsung masuk SLD), yang lebih jauh dibuat sebagai aset baru dan disambung otomatis (≤ 1.500 m). Baris **CB F. …** membentuk aset **Gardu Induk** dan outgoing tiap penyulang. RTU "Ada" → Key Point SCADA; LBS ber-RTU → motorised; PMCB dan CB memakai simbol recloser bertuliskan PM/CB. Zona/section, merk, kondisi, dan jumlah pelanggan hilir tersimpan di catatan aset.

Peralatan **tanpa koordinat** masuk daftar **"Peralatan belum bertikor"** di tab Peta (mode ➕ Aset): klik *Tempatkan*, lalu klik posisinya di peta atau tempel koordinatnya. Peralatan otomatis menempel ke tiang TM terdekat / disambung ke jaringan.

SLD dari sumber (PLTD/GI) menggambar **satu keluaran per penyulang** dari bus 20 kV (opsi "Satu keluaran per penyulang"); panjang keluaran = jarak jaringan dari sumber ke titik awal penyulang.

## Pembangkit & busbar

Tambahkan pembangkit lewat koordinat (jenis PLTD / PLTMG / PLTS, tegangan generator, jumlah unit, daya). Aplikasi otomatis **menyusun keluarannya**: G → CB generator → trafo step-up (0,4/20 kV untuk PLTD, 11/20 kV untuk PLTMG) → CB 20 kV → **busbar 20 kV** → **CB tiap penyulang** (dibuat di sekitar pembangkit dan disambung ke tiang awal penyulangnya). Bila sistem punya GI, pembangkit disambung ke busbar GI dan penyulang keluar dari CB GI. Tombol **⚙ Susun keluaran** di panel pembangkit mengulang proses ini (mis. setelah import GIS).

SLD per penyulang **dilengkapi sampai ujung jaringan**: kelompok tiang/gardu penyulang yang belum tersambung di GIS (belum tertaging) digantung ke titik terdekat di jalur penyulangnya dengan ruas **merah putus-putus** berlabel "≈ jarak · belum tertaging" (opsi "Lengkapi sampai ujung"). Di peta, klik nama penyulang di legenda untuk menampilkan penyulang itu saja; klik lagi untuk menampilkan semua.

## Sistem interkoneksi (beberapa pembangkit)

Sistem yang jaringannya menyatu (mis. **Kobisonta + Pasahari**) diperlakukan sebagai satu sistem: daftar grup ada di `INTERKONEKSI` (`js/sistem.js`) sehingga import GIS langsung menggabungkannya; data yang sudah terpisah digabung lewat **Data → Gabungkan sistem**. Tiap pembangkit punya pilihan **penyulang yang keluar dari pembangkit ini** (panel pembangkit); "Susun keluaran" hanya membuat CB untuk penyulang itu. SLD dari salah satu pembangkit menggambar pembangkit lain beserta busbar dan penyulangnya, dihubungkan ruas ungu "interkoneksi" (jarak garis lurus bila jalurnya belum terdata di GIS).

## Menetapkan penyulang secara massal (mode ▭ Area)

Bila tiang di GIS belum tertaging penyulangnya (mis. Pasahari & Loping Mulyo di Kobisonta hanya tercatat sebagai SAMAL/TANAH MERAH), pakai mode **▭ Area** di peta: klik dua sudut kotak → semua tiang/gardu/peralatan/saluran di dalamnya ditetapkan ke penyulang yang dipilih (pembangkit/GI tidak diubah; bisa di-undo). Ringkasan peta memperingatkan penyulang referensi yang belum ada datanya.

## Keterangan & kop gambar SLD

SLD memakai simbol gaya PLN (R hitam/putih = recloser NC/NO, M = LBS motorised, S = sectionalizer, kupu-kupu = LBS manual, FCO, gardu beton/tiang/cantol, gardu belum aktif/rusak, label kuning Key Point SCADA). Di kanan gambar ada panel **Keterangan** dan **kop** (UIW, UP3, ULP, Sistem, Penyulang/sumber, Nomor Gambar, Tanggal, Digambar/Diperiksa/Disetujui). Isi Nomor gambar / Diperiksa / Disetujui langsung di bilah kop pada tab SLD (atau **Data → Kop gambar SLD**); kolom *Digambar* berisi cap logo SIPELA. Panel keterangan & kop berskala mengikuti besar SLD agar tetap terbaca dalam satu lembar. Jenis penghantar bisa disembunyikan lewat centang; ULP dan nama sistem diambil dari sistem aktif. Jenis saklar, jenis gardu, kondisi, dan tanda SCADA diisi di panel aset pada peta.

## Banyak sistem dalam satu aplikasi

Setiap sistem kelistrikan (misalnya Buano, Kairatu, Masohi) disimpan terpisah. Pindah sistem lewat menu di kiri atas; buat, buka, atau hapus sistem di tab **Data → Sistem**. Saat import GIS, centang "Import ke sistem baru" agar tiap file masuk ke sistemnya sendiri. Data disimpan di IndexedDB browser (kapasitas ratusan MB), tetap unduh backup (.json) per sistem secara rutin.

## Alur kerja yang disarankan

1. **Kumpulkan data yang sudah ada**, misalnya daftar gardu (Excel), KMZ hasil survei, atau data dari aplikasi lain. Unduh **Template** di menu Data, isi, lalu import.
2. **Lengkapi di peta.** Pakai layer Satelit untuk menelusuri jalur JTM, lalu sambungkan aset dengan mode *Saluran*.
3. **Survei lapangan dengan HP.** Aktifkan mode *Aset* dan centang "Sambung otomatis", lalu tekan "Tambah aset di posisi GPS" di setiap tiang/gardu. Saluran akan terbentuk sendiri.
4. Kalau ada panjang hasil ukur (as-built), isi **Panjang ukur** di saluran tersebut. Nilai ini lebih diutamakan daripada panjang dari peta.
5. Buka **SLD** dan **Analisis**, lalu ekspor untuk laporan.
6. **Unduh backup (.json) secara rutin.** Data browser bisa hilang jika cache dibersihkan.

## Catatan teknis

- Impedansi penghantar default adalah **nilai pendekatan**. Sesuaikan dengan SPLN/data pabrikan di menu Data.
- Analisis memakai metode beban terpusat di gardu: ΔV = √3·I·(R cosφ + X sinφ)·L. Beban = kVA × % beban terukur (atau % default). Hasilnya cocok untuk kajian awal/perencanaan, bukan pengganti studi aliran daya lengkap (ETAP/DIgSILENT).
- Perhitungan pohon penyulang berhenti di saklar berstatus **NO**, sehingga konfigurasi normal bisa diubah cukup dengan mengganti status LBS.
- Struktur kode: `js/store.js` (data), `js/calc.js` (graf, Dijkstra, analisis), `js/map.js` (peta), `js/sld.js` (SLD), `js/io.js` (import/ekspor), `js/views.js` (tabel & analisis), `js/app.js` (navigasi).
