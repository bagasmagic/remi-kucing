**Arsip perencanaan v0.2. Untuk versi yang bisa dimainkan, lihat [panduan rilis](README.md).**

> Catatan historis. Lihat [panduan versi lokal](README.md) dan [rencana kerja terbaru](HANDOFF.md) untuk status implementasi dan pengujian.

# Remi Kucing Kampung

PRD 0.2 • Draf untuk ditinjau sebelum implementasi • Browser ponsel dan desktop

**Janji permainan** — Jalan ke pos ronda, duduk bareng teman, dan main remi kampung sampai 500 poin. Pemain yang kembali bisa langsung lanjut ke meja. Pemain yang suka menjelajah bisa pulang membawa motif kartu baru.

## 1. Pengalaman pemain

| Tempat | Aksi utama | Hasil |
|---|---|---|
| Kampung | Pilih nama dan karakter, ketuk tujuan atau jalan dengan tombol arah | Karakter bergerak dan berbelok mengikuti arah jalan |
| Pos ronda | Pilih Lawan Bot atau Online | Mulai lokal, cari kursi publik, buat meja, atau masukkan kode |
| Rumah teman | Buat meja privat atau buka undangan | Masuk lewat tautan atau kode, tersembunyi dari daftar publik |
| Warung | Ambil misi pertama, misalnya selesaikan satu ronde melawan bot | Klaim motif belakang kartu Bungkus Kopi |
| Minimarket | Contoh misi lanjutan, selesaikan tiga ronde | Klaim motif Struk Belanja |

Contoh misi dan nama hadiah masih usulan. Hadiah bersifat kosmetik. Tampilan belakang kartu seragam untuk seluruh kartu tertutup di layar masing-masing pemain agar motif tidak membocorkan asal kartu.

**Alur pertama** — Pilih avatar → jalan ke pos → Lawan Bot → pilih jumlah pemain (2–5) dan dek → main → lihat rincian skor → lanjut ronde atau kembali ke kampung. Pemain bisa mempelajari aturan lewat contoh kontekstual saat memilih kartu.

**Alur mabar** — Tuan rumah membuka meja → membagikan kode → teman masuk melalui rumah atau pos → semua siap → tuan rumah memulai. Tautan undangan langsung membuka pratinjau meja. Jika koneksi putus, tombol Lanjutkan memulihkan kursi selama masih tersedia.

## 2. Batas rilis dan urutan pengerjaan

| Tahap | Cakupan | Syarat selesai |
|---|---|---|
| 0 · Sepakati aturan | Bahas keputusan di [spesifikasi](SPESIFIKASI.md), simulasikan makan, set, tangkap dan skor di atas kertas | Setiap contoh punya satu hasil yang disepakati |
| 1 · Prototipe meja | Mesin aturan, pengujian, meja responsif, bot lokal, skor lintas ronde | Satu pertandingan sampai 500 dapat selesai tanpa server atau campur tangan pengembang |
| 2 · Mabar | Server, lobby publik, kode privat, validasi, sambung ulang | Dua perangkat bisa menyelesaikan pertandingan. Simulasi lima kursi lolos uji privasi dan sinkronisasi |
| 3 · MVP kampung | Satu jalan pendek, avatar, pos ronda, rumah, warung, satu misi dan koleksi | Pemain bisa berjalan, main, klaim satu hadiah, pakai motif, lalu kembali setelah memuat ulang |
| 4 · Perluasan | Minimarket, misi tambahan, kehadiran pemain di jalan, minigame PvP | Rancang dan uji tiap fitur setelah meja utama stabil |

Usulan MVP memakai kampung lokal dengan sesi online di meja. Avatar teman terlihat di lobby dan meja. Simulasi banyak pemain berjalan bersama di kampung ditunda untuk mengurangi beban jaringan. Mode bot tersedia tanpa internet setelah aset inti tersimpan.

## 3. Arah visual dan interaksi

- **Kampung kertas 2,5D.** Susun langit, atap genteng, dinding, jalan dan pagar dalam lapisan dengan bayangan potongan kertas. Gunakan warna senja, hijau daun, lampu kuning dan tekstur tipis. Urutkan objek berdasarkan posisi kaki agar karakter bisa lewat di belakang pagar.
- **Karakter.** Siapkan pose depan, belakang dan profil kiri/kanan, animasi langkah dan pose peralihan saat berbelok. Kamera mengikuti perlahan. Ketuk bangunan untuk mendekat, lalu tampilkan satu aksi seperti “Duduk”. Sediakan navigasi langsung ke lokasi yang sudah dikunjungi.
- **Meja.** Pertahankan kesan pos ronda lewat alas hijau dan bingkai kayu. Kartu berkontras tinggi, indeks sudut tetap terbaca saat bertumpuk. Bedakan kembang lewat simbol dan warna. Gunakan avatar, jumlah kartu dan penanda giliran untuk lawan.
- **Petunjuk.** Tampilkan satu kalimat sesuai fase, misalnya “Pilih kartu untuk dibuang”. Detail aturan lewat tombol bantuan. Jelaskan penolakan di dekat aksi, misalnya “Butuh dua kartu berurutan untuk dasar”. Jangan menutup tangan dengan notifikasi.

### Sketsa meja ponsel

    Ronde 3 · Joker 4       Skor 85/500       [?]
    [Ayu 5] [Budi 7] [Dian 3]      →
    ┌ Kombinasi di meja ──────────────┐
    │ Ayu   5♣ 6♣ 7♣                 │
    │ Kamu  9♥ 10♥ J♥                │
    └─────────────────────────────────┘
    [Dek 21]  Sampah  ← 🔒 4♦ 5♠ 6♦ 8♥
    Giliranmu · Ambil satu kartu
    [3♠] [4♠] [6♠] [Q♦]
    [Urutkan]             [Aksi fase]

Sketsa menunjukkan struktur. Aksi berubah mengikuti fase dan aturan tangkap yang disepakati.

| Ukuran dalam piksel CSS | Perilaku |
|---|---|
| 320–599 | Tangan dan aksi melekat di bawah, lawan bergeser horizontal dengan pemain aktif selalu terlihat, kombinasi bergulir vertikal, sampah bergulir terpisah |
| 600–1023 atau lanskap pendek | Ringkas header dan avatar, letakkan dek di samping sampah, perluas area kartu, hormati area aman perangkat |
| ≥1024 | Lawan di sekeliling meja, kombinasi di tengah, panel skor di samping dan tangan di bawah |

Ketuk untuk memilih, ketuk lagi untuk batal. Seret hanya sebagai pintasan. Saat memilih sampah, sorot semua kartu yang ikut terambil dan tampilkan simulasi jumlah kartu tersisa sebelum komit. Sediakan pembesaran tangan untuk pilihan rapat, sasaran sentuh minimal 44 × 44 pada kontrol utama, fokus keyboard, label pembaca layar dan opsi kurangi gerakan.

## 4. Kriteria penerimaan produk

- Uji 320 × 568, 390 × 844, 844 × 390, 768 × 1024 dan 1366 × 768 dengan dua dan lima pemain. Tidak ada gulir horizontal halaman, kartu terpilih tertutup, atau aksi hilang setelah rotasi.
- Pemain baru dapat mulai melawan bot tanpa akun, mengenali giliran, mengambil dan membuang tanpa membuka buku aturan. Target uji awal minimal empat dari lima pemain baru berhasil.
- Target respons visual lokal di bawah 100 ms dan minimal 30 fps saat berjalan di ponsel kelas menengah. Ukur di perangkat nyata sebelum rilis. Tampilkan status menunggu server pada aksi online.
- Meja privat tidak muncul di pencarian. Pemain yang kembali memperoleh tangan dan skor yang sama. Hadiah hanya dapat diklaim sekali untuk setiap misi sekali jalan.
- Hasil ronde menjelaskan kombinasi sah, kartu hangus, sisa, denda, perubahan poin dan total setiap pemain.

## 5. Gerbang sebelum coding

Sebelum coding, sepakati prioritas tangkap, dampak busted pada skor dan pengecualian Joker di [spesifikasi](SPESIFIKASI.md). Tahap pertama berupa tes mesin aturan.


## Ikon antarmuka

Emoji generik dilarang untuk menu, tombol, status dan minigame. Gunakan ilustrasi stiker atau SVG yang mengikuti bentuk objek dan palet permainan. Lambang jenis kartu tetap boleh berupa teks. Lihat [HANDOFF](HANDOFF.md) untuk pengujian.
