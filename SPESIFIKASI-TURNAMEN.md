# Piala Kampung dan Malam Kentongan
**Spesifikasi implementasi final v1.0 untuk Remi Kucing**

Dokumen ini menjadi acuan tunggal untuk pengembangan dan pengujian. Dua draft awal diarsipkan. Jika teks atau gambar lama berbeda, ikuti aturan di sini. Seluruh layar masih berupa pratinjau. Belum ada implementasi turnamen di game.

**Tujuan pemain** — Buka atau ikuti turnamen gratis dengan 4 atau 8 peserta. Main bareng teman, temui lawan di Pos Ronda, atau langsung lawan bot. Piala dan kartu menunjukkan prestasi tanpa memengaruhi kekuatan bermain.

| Kebutuhan | Bagian |
|---|---|
| Alur pemain dan aturan ruang | 1–3 |
| Pertandingan, bagan dan gangguan | 4–6 |
| Koin, koleksi, podium dan riwayat | 7–9 |
| Cerita dan tampilan festival bulanan | 10 |
| Rujukan desain per layar | 11 |
| Penyimpanan, tahap kerja dan uji penerimaan | 12–14 |

## 1. Keputusan desain yang berlaku

- **Satu pintu untuk bermain.** Pertahankan permainan biasa dan menu yang sudah ada. Pos Ronda menyediakan daftar ruang publik, pilihan membuat ruang serta akses latihan. Rumahku punya pintasan ke Undang teman. Saat acara berlangsung, tambahkan kartu Malam Kentongan di Pos Ronda.
- **Dua keputusan setelah memilih Turnamen.** Pilih cara bermain dan ukuran. Tidak ada pemilih jenis hadiah, jumlah dek, target skor atau aturan kustom. Biaya masuk nol. Satu akun hanya bisa menempati satu kursi aktif.
- **Satu bahasa visual.** Ikuti dialog game yang berlaku saat implementasi. Gunakan krem, teks dan garis cokelat, tombol utama kuning, sudut membulat, Nunito, avatar berikut pakaian pemain dan ikon koin asli. Header hijau tua dan tab hijau pada contoh terdahulu tidak dipakai sebagai tema dialog. Papan fisik di pos tetap boleh hijau sesuai ilustrasi. Centang hijau disertai penanda yang bisa dibaca tanpa mengandalkan warna.
- **Teks pendek.** Ikuti [Better Microcopy](skills/better-microcopy/SKILL.md) dan gunakan bahasa Indonesia serta istilah game. Dahulukan nama tindakan. Jangan mengulang tabel, avatar, peringkat, selisih, angka atau fungsi tombol dalam paragraf. Dilarang menggunakan titik mengambang sebagai pemisah. Letakkan bonus dan waktu di dekat tindakan terkait. Tampilkan konsekuensi penting sebelum keputusan. Bedakan status menunggu, berhasil dan gagal.
- **Riwayat ringkas.** Satu daftar, terbaru dahulu. Satu ketukan membuka hasil dan hadiah sekaligus. Tanpa filter kategori atau tab tambahan. Filter jenis meja hanya ada di daftar ruang.
- **Batas versi ini.** Jangan mengubah kartu lama, aksesori, Jubah Juara, meja biasa, jadwal warga, progres, penyimpanan bot biasa atau hak barang yang sudah dimiliki. Papan peringkat global, musim kompetitif dan piala bergilir ditunda.

**Dasar keputusan.** Alur dan ilustrasi yang disetujui dirujuk di bagian 8, 10 dan 11. Penyederhanaan terakhir berlaku lintas layar. Riwayat ringkas merupakan acuan terbaru. Angka tempo, hadiah, dan jadwal di bawah menjadi nilai awal untuk uji, bukan hasil pengukuran. Pengecualian festival mengalahkan aturan umum hanya untuk sesi festival.

## 2. Masuk, membuka ruang dan mencari peserta

### Dari Pos Ronda

1. **Ruang publik** menampilkan Semua, Biasa, Turnamen. Satu daftar supaya pemain biasa juga menemukan turnamen. Setiap baris memperlihatkan jenis, nama ruang yang mengenali tuan rumah, avatar, kapasitas dan sisa kursi. Perlihatkan bot jika ada. Gunakan **Gabung** saat terbuka dan **Lihat** saat penuh atau voting. Ruang yang terkunci hilang dari daftar.
2. **Gabung cepat** meminta 4 atau 8 lalu menawarkan turnamen publik terbuka tanpa bot yang paling penuh pada ukuran itu. Jika seri, pilih ruang terlama. Bila kosong atau penuh semua, tawarkan membuat ruang seukuran. Jangan buat antrean tersembunyi atau pindahkan orang otomatis. Jika kalah berebut kursi terakhir, perbarui daftar dengan alternatif.
3. **Buat ruang** menyediakan Remi biasa dan Turnamen. Pertahankan pengaturan Remi biasa. Jika masuk dari pintasan turnamen, langsung pilih Turnamen. Sesudah memilih akses dan ukuran, perlihatkan format, hadiah yang berlaku dan akses ke aturan seri. Tampilkan piala atau motif yang sesuai.
4. Jika akan membuka ruang publik dan ada ruang seukuran yang bisa diikuti, tampilkan satu rekomendasi terbaik seperti **Sisa 1 kursi di Piala Nala**. Pilihan **Gabung ke Piala Nala**, **Tetap buat ruang**, **Kembali**. Tutup saran bila calon ruang sudah tidak valid. Tidak ada saran pada ruang undangan atau latihan.

| Pilihan pemain | Perilaku | Hadiah otomatis |
|---|---|---|
| Publik | Terlihat setelah tuan rumah duduk. Teman juga boleh diundang | Hadiah publik bila semua kursi manusia. Bila menambah bot, pakai hadiah persahabatan |
| Undang teman | Privat melalui kode, tautan atau menu Teman. Tersembunyi dari daftar dan promosi publik | Persahabatan, sekalipun semua pemain manusia |
| Lawan bot | Satu pemain melawan 3 atau 7 bot standar | Latihan |
| Malam Kentongan | Kartu acara terpisah di pos, satu pemain dan 7 bot | Hadiah festival sesuai edisi |

Istilah resmi, persahabatan dan latihan dipakai untuk menghitung hak. Pemain cukup melihat hadiah dan syarat yang relevan. Jangan tambahkan kategori ini sebagai langkah pilihan.

### Lobi

- Tuan rumah ikut bermain dan duduk pertama. Akses ruang tetap. Tamu Rumahku tidak otomatis ikut. Undangan membuka keadaan terkini tanpa memesan tempat. Kedaluwarsa saat ruang terkunci atau ditutup. Tautan lama menampilkan status dan jalan kembali ke Pos Ronda.
- Tampilkan satu tempat per peserta, avatar, pakaian, nama, tanda **Kamu**, kursi kosong, pemilik ruang dan hadiah. Empat kursi per baris untuk ukuran 8. Baris awal tidak menentukan lawan. Sediakan **Undang teman**, **Salin tautan** dan **Keliling kampung**. Untuk publik, **Bagikan ke kampung** bisa diletakkan di menu undangan.
- Boleh berjalan dan belanja. Pita kecil menampilkan nama ruang, jumlah peserta dan **Kembali**. Sebelum pindah ke pertandingan lain, konfirmasi bahwa kursi dilepas. Sebelum terkunci, keluar tanpa penalti. Hak tuan rumah pindah ke manusia terlama yang masih duduk. Jika manusia terakhir pergi, tutup ruang. Tuan rumah tidak bisa mengatur lawan, menendang peserta publik untuk memilih lawan atau memulai sepihak.
- Promosi memakai satu banner kampung, utamakan ruang hampir penuh. Maksimal satu notifikasi per ruang per akun saat tersisa 1 kursi dari 4 atau 2 dari 8. Hormati pengaturan notifikasi. Jangan ganggu pemain yang sedang bertanding.

## 3. Perubahan ruang, kesiapan dan waktu mulai

**Urutan server** — Lobi terbuka → voting jika diperlukan → konfirmasi saat penuh → peserta terkunci → undian → hitung mundur → bermain. Voting dan konfirmasi tidak boleh bersamaan. Solo langsung menuju undian setelah pemain memilih Mulai.

### Setelah 90 detik menunggu

Tetap menunggu adalah pilihan awal. Tuan rumah bisa mengirim satu usulan. Tampilkan perubahan jumlah pemain, babak dan hadiah sebelum memilih.

| Tindakan | Kapan tersedia | Jika disetujui |
|---|---|---|
| Ubah jadi 4 pemain | Ruang 8 dengan maksimal 4 manusia | Kapasitas menjadi 4, akses sama. Tunggu sampai penuh bila perlu, lalu langsung final 3 ronde. Hadiah mengikuti 4 kursi dan akses |
| Tambah bot | Sedikitnya 2 manusia, masih ada kursi kosong | Isi semua kursi tersisa. Pertahankan ukuran dan babak. Hilangkan hadiah publik eksklusif, beri piala kayu untuk juara manusia dan koin per ronde |
| Pindah ke latihan | Tuan rumah sendirian | Konfirmasi penutupan ruang dan mulai latihan seukuran. Tidak memerlukan voting |
| Tetap menunggu | Selalu | Tidak ada perubahan |

- Saat voting, hentikan penerimaan peserta termasuk lewat undangan. Tampilkan usulan, penanda suara per avatar, total setuju, waktu tersisa, **Tolak** dan **Setuju**. Pengirim sudah setuju. Semua manusia wajib setuju dalam 30 detik. Untuk usulan satu peserta, persetujuan pengirim sudah cukup.
- Satu penolakan, peserta keluar, atau waktu habis membatalkan usulan. Buka kembali ruang semula, pertahankan peserta yang masih ada dan alihkan tuan rumah bila perlu. Usulan baru membutuhkan suara baru.
- Saat lolos, perbarui daftar, tautan, hadiah dan lobi serentak. Jika penuh, mulai konfirmasi baru. Menyetujui usulan tidak menggantikan kesiapan.

### Saat penuh

- Panggilan muncul juga di toko dan kampung. Tampilkan nama ruang, komposisi, hadiah, jumlah siap serta satu tenggat server 30 detik. Bot otomatis siap. **Saya Siap** mengonfirmasi kursi. Dari luar lobi gunakan **Siap dan kembali**. **Keluar dari lobi** melepas kursi. Waktu habis melepas semua yang belum siap.
- Jika ada yang batal, hentikan konfirmasi segera. Peserta lain tetap duduk. Lepaskan semua bot pengisi jika konfirmasi campuran gagal. Hitung ulang hadiah, buka kembali kursi dan minta konfirmasi ulang dari semua saat penuh lagi. Abaikan respons dari sesi konfirmasi lama.
- Setelah semua siap, server mengunci peserta dan hak hadiah, mengundi meja serta urutan seri, lalu menyiapkan semua meja. Tampilkan centang, sorotan diri dan susunan semifinal A/B atau final langsung. Bila satu meja belum siap, tahan semua. Kirim waktu mulai yang sama dengan hitung mundur **5 detik** setelah semua siap. Tolak aksi sebelum waktu itu. Tuan rumah tidak punya hak tambahan setelah penguncian.

## 4. Aturan pertandingan

| Ukuran | Tahap pertama | Tahap berikutnya | Jumlah ronde per pemain |
|---|---|---|---|
| 4 | Satu final, empat kursi | Podium | 3 |
| 8 | Semifinal A dan B mulai bersama. Empat kursi dan dua ronde per meja | Dua teratas tiap meja masuk final tiga ronde. Peserta lain boleh ikut hiburan dua ronde | 5 bagi finalis, 2 jika pulang, 4 jika ikut hiburan |

- Pakai preset Standar dan konfigurasi dek sah yang sama untuk empat kursi di setiap meja. Pertahankan aturan kartu, bonus tutup, denda, dan skor negatif. Bot standar hanya melihat informasi yang tersedia untuk pemain pada kursinya.
- Pemenang ronde tetap ditentukan aturan remi. Peringkat babak memakai jumlah perubahan skor bersih seluruh ronde dalam babak. Nilai kartu turun ditambah bonus, dikurangi pengurang kartu dan denda. Tutup ronde tidak otomatis memenangi babak.
- Turnamen berakhir menurut jumlah ronde tetap. Lewat ambang positif atau negatif, termasuk +500 atau −500, tidak menghentikan babak atau memicu bonus juara meja biasa. Rotasi pembuka setiap ronde. Skor selalu mulai **0** di babak baru. Jangan jumlahkan semifinal dengan final atau membandingkan skor mentah dari dua meja untuk menentukan kelolosan.
- Urutan pemecah seri per babak adalah skor tertinggi, jumlah tutup terbanyak, jumlah pengurang kartu beserta denda terkecil, lalu urutan undian yang disimpan server sebelum pembagian kartu. Urutan dapat dibuka di aturan meja. Tampilkan alasan hanya ketika memengaruhi hasil. Contoh skor 180 sama, satu tutup mengalahkan nol tutup.
- Tempo awal 30 detik per giliran dengan satu tambahan otomatis 15 detik per peserta per babak. Batas giliran biasa tetap. Antarronde pada meja yang sama beri 12 detik untuk melihat hasil. Jangan sinkronkan ulang dua meja setiap ronde.

## 5. Bagan dan transisi

**Bagan wajib untuk seluruh mode.** Akses dari lobi, hasil ronde, perpindahan babak, permainan, podium dan riwayat. Panel saat bermain tidak menjeda giliran. Sebelum undian tampilkan format dan kursi kosong. Setelah undian serta akhir babak buka bagan otomatis. Tampilkan nama, avatar, Kamu, Bot, posisi, progres dan rincian per ronde. Nama panjang bisa dibuka lengkap.

| Waktu | Yang terlihat dan tindakan |
|---|---|
| Semifinal berjalan | Dua tabel berdampingan di atas, garis emas menuju satu final di bawah. Sorot jalur sendiri dan dua peserta lolos per meja dengan teks atau centang. Posisi sebelum pengesahan masih sementara |
| Meja sendiri selesai dahulu | Klasemen sendiri, progres ronde meja lain dan **Lihat hadiah**. Sembunyikan skor langsung, tangan, obrolan lintas meja dan tontonan aktif. Jangan mengisi final dari prediksi. Bunyi pengingat saat hasil sah, sesuai pengaturan suara |
| Kedua hasil sah | Pertahankan skor semifinal di bagan. Tampilkan empat finalis, meja asal dan waktu mulai. Jelaskan penggantian atau seri yang memengaruhi batas lolos |
| Lolos | Finalis masuk otomatis. Tampilkan hadiah juara, **Lihat hasil semifinal** dan hitung mundur 20 detik. Melihat hasil tidak menunda final |
| Tersisih | Tampilkan tabel dan hadiah sesuai mode. Pada publik resmi, **Pulang (20 dtk)** atau **Ikut meja hiburan** dengan bonus 15 koin setelah 2 ronde. Tanpa pilihan, otomatis pulang. Gunakan tombol tanpa bonus khusus pada mode lain |
| Final dan hiburan | Mulai bersama pada akhir transisi 20 detik. Lima detik terakhir termasuk dalam 20 detik. Keduanya berjalan mandiri. Podium final tidak menunggu hiburan |
| Format 4 | Satu tabel final, progres ronde 1–3 dan podium. Tidak ada semifinal atau hiburan |

Jalur hiburan berasal dari posisi 3–4 masing-masing semifinal dan memperebutkan posisi 5–8. Pemain pulang dicatat **Tidak ikut hiburan**, tanpa peringkat rekaan. Jika ada peminat, isi kursi kosong dengan bot tanpa peringkat. Bila tak ada, batalkan meja hiburan. Peserta yang sedang bermain hiburan melihat hasil mereka dahulu dan dapat melihat podium final setelahnya.

**Solo.** Simulasikan meja bot di latar belakang. Jika tersisih, sediakan **Lihat hasil final** atau **Ikut meja hiburan**. Pilihan pertama menggantikan Pulang agar pemain tetap melihat akhir cerita. Jika waktu memilih habis, tampilkan hasil final. Simulasikan sisa babak tanpa menunggu pemain lain. Festival mengikuti ketentuan cerita dan hadiah di bagian 10.

## 6. Koneksi, pengganti dan pembatalan

| Keadaan | Perilaku |
|---|---|
| Lobi belum terkunci | Tahan kursi yang terputus paling lama 60 detik atau sampai tenggat Siap bila lebih dulu. Saat kursi lepas, ikuti aturan keluar pada voting atau konfirmasi |
| Pertandingan bersama sudah terkunci | Beri 90 detik sejak putus untuk kembali ke kursi semula. Tampilkan **Kembali ke turnamen** saat memuat ulang. Bot membantu saat giliran habis. Kembalikan kendali setelah aksi berjalan selesai |
| Sengaja keluar saat bertanding, 90 detik lewat atau tiga giliran otomatis berturut-turut | Peringatkan sebelum gugur. Terapkan batas yang tercapai dahulu. Putus rangkaian otomatis saat pemain kembali bermain. Peserta gugur kehilangan hadiah babak berjalan. Pengganti meneruskan permainan tanpa peringkat |
| Pulang setelah sah tersisih | Bukan pelanggaran. Pertahankan pembayaran semifinal. Keluar sebelum hiburan selesai tidak mendapat bonus penyelesaian |
| Server gagal | Pulihkan status, kursi dan waktu. Jika mustahil, batalkan tanpa mencatat kalah atau menghukum pemain. Ganti ronde yang selesai dan belum dibayar dengan tarif ronde biasa. Festival memakai pemulihan khusus bagian 10 |

**Tiga peran bot.** Bot latihan, warga festival dan bot yang sengaja ditambahkan adalah peserta sah. Mereka bisa lolos atau juara tanpa menerima hadiah akun. Hadiah juara tidak turun ke posisi kedua. Bot sementara hanya membantu kursi yang masih sah dan tidak mengubah kategori. Bot pengganti tetap mengisi permainan, tetapi tidak boleh merebut posisi, lolos atau memperoleh hadiah.

**Jika peserta gugur sebelum final publik 8.** Dahulukan peserta sah berikutnya dari meja yang sama. Jika meja itu tidak memiliki dua peserta sah, ambil sisa peserta sah menurut urutan meja lain. Selesaikan penggantian sebelum membayar peserta tersisih. Jika ada perubahan selama transisi, jangan tarik kembali hadiah yang telah disahkan atau memanggil ulang pemain yang sudah pulang.

| Manusia yang masih berhak masuk final | Keputusan sebelum mulai |
|---|---|
| 4 | Pertahankan hak publik penuh |
| 2–3 | Lengkapi final dengan pengganti tanpa peringkat. Beri tahu hilangnya hadiah eksklusif sebelum final. Bayar koin publik sesuai posisi manusia dan piala kayu untuk juara, tanpa koin per ronde atau progres resmi |
| 1 | Akhiri dengan 30 koin partisipasi, tanpa gelar |
| 0 | Tutup tanpa podium |

Selama masa sambung ulang, peserta masih berhak lolos. Jika finalis benar-benar gugur setelah hasil semifinal sah tetapi sebelum final dimulai, hitung hanya finalis tersisa menurut tabel di atas. Jangan menghitung peserta hiburan sebagai calon finalis lagi. Jika final dibatalkan, hormati pilihan hiburan dan bonus yang sudah ditawarkan pada waktu yang dijadwalkan.

Begitu final resmi dimulai, keluarnya lawan tidak mencabut status resmi peserta aktif. Dalam pertandingan nonresmi, simulasikan final jika hanya bot yang lolos. Tutup sesi bersama ketika seluruh manusia telah pergi, setelah menyimpan hak yang sudah sah. Jangan anggap sesi solo yang bisa dipulihkan sebagai ruang kosong.

## 7. Koin dan penyerahan hadiah

Tentukan aturan dari akses, komposisi saat terkunci dan edisi acara. Rekam perubahan sah sesuai bagian 6. Tampilkan hanya hadiah yang berlaku. **Nilai di tabel merupakan total per hasil** sebelum penyesuaian ekonomi yang kelak disahkan.

| Jalur pembayaran | Juara | Kedua | Ketiga | Keempat | Tersisih di semifinal |
|---|---:|---:|---:|---:|---|
| Publik 4 tanpa bot | 90 | 65 | 50 | 35 | Tidak ada semifinal |
| Publik 8 tanpa bot | 160 | 115 | 85 | 60 | 30 saat sah tersisih, tambah 15 bila menyelesaikan hiburan |
| Festival berhadiah | 120 | 90 | 75 | 60 | 30, tanpa bonus hiburan |
| Undangan, publik campuran atau latihan | Tarif ronde | Tarif ronde | Tarif ronde | Tarif ronde | Tarif ronde |

1. **Publik resmi dan festival** menggantikan koin ronde serta bonus pertandingan biasa. Finalis tidak menerima 30 lebih dahulu. Publik tersisih menerima 30 atau total 45, tanpa menunggu final. Festival hanya memiliki satu hasil berhadiah menurut bagian 10.
2. **Tarif ronde** adalah 12 koin jika selesai atau 32 jika menang, termasuk hiburan yang dimainkan sendiri. Gunakan salah satu nilai. Tidak ada tambahan koin juara atau pembayaran simulasi. Contoh tiga ronde dengan dua kemenangan menghasilkan 76 koin.
3. **Misi dan akun.** Hitung progres misi dari ronde yang benar-benar diikuti saja. Pertahankan aturan hadiah misi terpisah. Jangan memicu bonus target skor, kredit ganda, atau pengali yang belum disepakati. Uji pengali game sebelum rilis.
4. **Pembayaran otomatis.** Simpan hasil sah sebelum menulis hadiah. Pisahkan koin, barang, penghitung prestasi, album dan misi. Satu identitas pemberian untuk tiap turnamen, akun, tahap atau ronde dan jenis hak. Gunakan identitas edisi pada hak festival. Ulangi hanya bagian yang gagal. Tutup aplikasi, login ulang, pemulihan server, dua perangkat dan pengiriman ulang hasil tidak boleh menggandakan hak.
5. **Tampilan.** Selama proses gunakan **Hadiah sedang dikirim**. Setelah ada bukti penerimaan, **Hadiah sudah masuk**. Tampilkan status per barang bila sebagian tertunda. Tidak ada tombol klaim. Opsi memasang atau memakai barang baru tersedia hanya setelah masuk dan atas tindakan pemain.

## 8. Koleksi dan Rumahku

| Prestasi | Koleksi |
|---|---|
| Juara publik 4 | Piala Ikan Emas satu bintang, gelar Jago Pos Ronda dan motif [Arus Emas](preview-motif-svg/arus-emas.svg) |
| Juara publik 8 | Piala Mahkota Jawara dua bintang dengan wajah kucing, gelar Jawara Kampung, bingkai profil emas bertelinga kucing dan motif [Mahkota Jawara](preview-motif-svg/mahkota-jawara.svg) |
| Kedua dan ketiga publik | Medali perak dan perunggu sesuai ukuran turnamen |
| Pemenang ruang undangan atau publik dengan bot pengisi | Piala kayu bertanda Laga Sahabat untuk juara manusia. Khusus ruang undangan, berikan foto kepada manusia yang menuntaskan babaknya |
| Latihan | Pin Pelatih Kucing untuk kemenangan pertama per ukuran |
| Festival | Hadiah berdasarkan hasil di bagian 10, termasuk motif [Malam Kentongan](preview-motif-svg/malam-kentongan.svg) hanya untuk juara |

**Motif.** Gunakan [tiga SVG yang disetujui bersama pembanding asli](preview-motif-svg/hadiah.svg). Pertahankan enam desain lama beserta urutan, identitas, pilihan aktif dan syaratnya. Tambahkan identitas baru. Buka satu kali saat kemenangan pertama di kategori terkait. Tidak ada syarat tiga kemenangan untuk membuka motif. Tanpa punggung kartu hasil gambar generatif. Uji galeri, kipas dan dek di ukuran permainan. Muka kartu tidak berubah.

**Prestasi.** Simpan seluruh rekor per akun. Kemenangan berulang memperbarui ukiran dan penghitung per ukuran. Sepuluh kemenangan publik resmi 8 membuka piala berkilau. Perlihatkan progres relevan di koleksi. Satu gelar aktif di bawah nama saat duduk dan satu medali pilihan di profil. Kemenangan baru tidak mengganti pilihan aktif. Hadiah prestasi tidak dijual, ditukar atau memberi keuntungan kartu.

**Rak.** [Rak kosong dan tiga contoh piala](preview-motif-svg/rak-piala.png) menjadi acuan bentuk. Rak kayu warna madu dengan lambang telapak dan dua laci tersedia gratis dalam keadaan kosong. Gambar rak terpisah dari tiap piala. Posisi kiri, tengah, kanan masing-masing bisa kosong. Pemilik mengetuk posisi, memilih dari koleksi, memindahkan, mengganti atau menyimpan kembali. Satu piala hanya muncul sekali. Konfirmasi penggantian sebelum menyimpan perubahan. Tidak memakan slot tas dan tidak menghapus barang lama.

Tamu hanya melihat. Ketuk piala untuk nama juara, tanggal, ukuran, skor final dan jumlah kemenangan. Gunakan data kemenangan terkait. Simpan foto dari avatar dan nama tampilan untuk peserta. Pajangan yang terlihat tamu hanya memperlihatkan avatar, tanpa nama teman.

**Furnitur lain.** Paket awal mencakup rak, kursi rotan dan meja teh. Dua terakhir bisa dibeli terpisah di Griya Kayu, harganya perlu mengikuti ekonomi toko saat disiapkan. Hanya rak dan piala yang punya acuan visual final di paket ini. Uji penempatan, akses pintu dan jalur jalan. Tikar pandan, jam dinding, monstera, lemari kaca dan papan foto menjadi cadangan. Tunda radio sampai tersedia permukaan yang sesuai. Miniatur Pos Ronda, lonceng bambu dan lampion ikan dikeluarkan. Lampion merah dekorasi acara tetap digunakan.

## 9. Podium, hasil dan riwayat

- Susunan podium kiri ke kanan **2, 1, 3**. Gunakan avatar dan pakaian asli, mahkota di juara serta nama dan poin peringkat 4 di bawah. Sorot posisi pemain. Tampilkan **Kamu juara!** hanya bila pemain itu juara. Bila bot menang, tampilkan pemenang sebenarnya.
- **Lihat bagan** membuka jalur dan hasil. **Lihat hadiah** membuka daftar hak pemain, koin, status dan tujuan seperti Koleksi piala, Galeri kartu, Profil atau Album kenangan. **Lihat podium** kembali. Gunakan penjelasan pemecah seri hanya saat diperlukan. Jika ada pilihan **Main lagi** di akhir, buat ruang baru dengan akses dan ukuran sebelumnya, tanpa menarik peserta lama. Berlaku pengecualian festival.
- **Profil → Riwayat turnamen** mengurutkan hasil terbaru dahulu. Tampilkan nama, tanggal, ikon, posisi atau babak terakhir dan koin. Ikon piala hanya bagi juara. Hasil semifinal menggunakan ikon kartu. Satu ketukan membuka hasil babak terakhir dan hadiah di layar yang sama. Buka rincian semifinal, bagan lengkap dan hasil seri jika dibutuhkan. Simpan ukuran dan klasifikasi di data. Jangan tampilkan kembali empat filter atau dua tab riwayat lama.
- Jika tidak ada catatan, tampilkan **Belum ada turnamen**. Jangan tampilkan kondisi kosong ketika pengambilan data gagal. Saat masuk kembali, tampilkan ringkasan yang belum dilihat. Riwayat pemain yang pulang tetap diperbarui setelah final selesai tanpa mewajibkan mereka menunggu.

## 10. Malam Kentongan

### Kalender dan sesi

Satu kali per bulan. Jadwal awal Jumat pertama pukul 18.00 WIB sampai Minggu pukul 22.00 WIB pada akhir pekan yang sama. Server menentukan pendaftaran dan edisi. Tampilkan tanggal lengkap dan zona waktu. Jam kampung pribadi hanya memengaruhi cahaya dan suasana. Keempat bab dapat ditamatkan dalam satu sesi, sekalipun pemain datang hari Minggu.

- **H−3** pasang poster. **H−2** warga membicarakan turnamen. **H−1** Boba menyiapkan papan dan Mochi memasang panji.
- Saat buka, tampilkan kartu acara di Pos Ronda. Kentongan berbunyi tiga kali pada kunjungan pertama tiap edisi. Buka penutup piala. **Lihat format** memperlihatkan dua meja sebelum undian. **Mulai turnamen** langsung menuju permainan tanpa lobi publik, voting atau konfirmasi bersama.
- Satu pemain dan tujuh bot, yaitu Oyen, Boba, Mochi, Cimol, Nala, Ucil dan Kiko. Tiga terakhir tamu kampung sebelah. Gunakan aturan 8 pemain. Jangan mengunci warga dari rutinitas, toko atau misi. Pakai potret saat dialog agar tokoh tidak muncul ganda.
- Satu kesempatan berhadiah per akun per edisi. Tampilkan batas ini sebelum mulai. Catat pemakaian saat pembagian kartu pertama beserta undian. Melihat cerita, format, atau hadiah tidak memakai kesempatan. Muat ulang mengembalikan sesi yang sama.
- Penutupan Minggu menghentikan pendaftaran baru. Sesi yang terputus dapat dilanjutkan selama 24 jam sejak pembagian pertama, termasuk setelah tutup. Simpan kartu dan sisa waktu giliran. Saat sesi solo tersimpan, jam giliran berhenti. Batas koneksi pertandingan bersama tidak berlaku. Jika server tidak dapat memulihkan, beri akses pengganti 24 jam dari riwayat dengan identitas hadiah yang sama. Jangan bayar kompensasi ronde tambahan.
- Selama acara masih terbuka, sesudah kesempatan selesai gunakan **Main lagi tanpa hadiah**. Pengulangan tanpa koin, barang, progres misi, atau penambahan rekor. Senin pagi bereskan dekorasi dan pulihkan papan jadwal. Album, riwayat, foto, bagan dan akses pemulihan tersisa tetap tersedia.

### Cerita edisi pertama — Nama di Papan Ronda

Boba menemukan papan juara lama dengan baris terakhir kosong. Hujan dulu menghentikan pertandingan saat kartu Oyen tersisa satu. Ia merasa sudah menang. Cimol menyimpan buktinya. Mochi mengajak mereka kembali bermain.

| Bab dan pemicu | Adegan | Jejak di pos |
|---|---|---|
| 1. Papan berdebu, saat datang | Boba membersihkan papan. Oyen menunjuk baris kosong | Foto pembukaan |
| 2. Skor di balik bon, saat undian | Bon gorengan milik Cimol menunjukkan Oyen tertinggal lima poin | Bon ditempel di sudut papan |
| 3. Satu ronde lagi, setelah semifinal | Mochi menemukan janji melanjutkan permainan di belakang bon | Foto empat warga di bawah payung |
| 4. Akhirnya tamat, saat hasil final | Oyen membawa tikar yang sudah ditambal. Pertandingan selesai | Foto pemenang dan tanda tangan peserta |

Jika pemain juara, Oyen berkata “Ya sudah, namamu dulu yang ditulis. Spidolnya sini, biar aku yang nulis.” Jika Oyen juara, “Nah, kali ini ada fotonya!”

Cerita maju juga ketika pemain kalah. Saat tersisih, pemain boleh melihat hasil final simulasi atau ikut hiburan. Simpan bab yang terlewat di album. Papan **Kenanganmu di Pos Ronda** menampilkan hasil pribadi tiap pemain, tanpa juara global.

### Hak berhadiah

Gunakan nominal festival di bagian 7. Setelah semifinal selesai, simpan hak minimum. Pemain yang tersisih mendapat 30 koin dan foto bersama. Finalis mendapat foto dengan bingkai finalis di album. Juara juga mendapat pin juara, Piala Kentongan beralas bulan sabit dan motif Malam Kentongan. Bingkai album berbeda dari bingkai profil publik. Hiburan festival tidak menambah hadiah. Jika finalis tidak selesai saat sesi kedaluwarsa, bayar 30 koin, foto dan bingkai finalis. Bila semifinal belum selesai, belum ada hak partisipasi. Bayar sekali sesuai hasil tertinggi yang disahkan. Tidak menambah progres publik atau pin latihan.

### Lingkungan yang disetujui

- **Luar.** [Bandingkan dua suasana](preview-festival/kampung.svg), [kampung asli](preview-festival/kampung-asli.png), [kampung festival](preview-festival/kampung-festival.png). Pasang lampion merah dan bohlam kuning pada kedua jembatan, pantulan di sungai, panji lambang kartu menuju pos, spanduk, beberapa konfeti dan cahaya hangat di Kos Sore serta Kafe. Piala dan papan terlihat dari jalan. Gerobak gorengan di rumput kanan pos. Warga berbatik berkumpul di pinggir jalur.
- **Dalam.** [Perbandingan Pos Ronda](preview-festival/pos-ronda.svg), [interior festival](preview-festival/malam-kentongan.png). Pertahankan rangka kayu, karpet merah motif wajik dan pintu masuk. Spanduk merah berlis emas bertuliskan **Malam Kentongan**, panji kartu, lampion merah dan bohlam hangat. Penonton di tepi karpet. Piala di alas kain merah dekat papan bagan. Empat wajah pada papan adalah contoh final. Sesuaikan dengan babak dan buka bagan penuh saat diketuk.
- Pakai dekorasi sementara yang bisa dilepas. Pertahankan sudut pandang, jalan, area ketuk, interaksi dan sif. Siang menonjolkan warna panji, malam menyalakan lampu. Hormati pengaturan suara dan pengurangan gerakan. Redupkan sorakan saat pemain berpikir. Animasi tambahan seperti asap gerobak dan konfeti bergerak boleh diuji setelah fungsi utama stabil.

## 11. Indeks desain

[Ringkasan 16 layar yang disetujui](preview-festival/ringkasan-ponsel.png). Dua tampilan riwayat ringkas melengkapi alur. Buka HTML untuk konteks dan interaksi contoh. Nilai contoh tidak menentukan data aktual. Terapkan palet bagian 1 pada semua dialog. Gunakan **Undang teman** untuk akses privat sekalipun mockup menyebut Privat. Ganti label kategori dengan syarat dan barang konkret bila membantu keputusan.

| Layar | Ponsel | Desktop | HTML |
|---|---|---|---|
| Daftar ruang | [PNG](preview-festival/ruang-publik-ponsel.png) | [PNG](preview-festival/ruang-publik.png) | [Buka](preview-festival/ruang.html) |
| Buat turnamen | [PNG](preview-festival/buat-turnamen-ponsel.png) | [PNG](preview-festival/buat-turnamen.png) | [Buka](preview-festival/ruang.html) |
| Saran ruang | [PNG](preview-festival/saran-ruang-ponsel.png) | [PNG](preview-festival/saran-ruang.png) | [Buka](preview-festival/ruang.html) |
| Lobi menunggu | [PNG](preview-festival/menunggu-ponsel.png) | [PNG](preview-festival/menunggu.png) | [Buka](preview-festival/lobi.html) |
| Semua siap | [PNG](preview-festival/siap-ponsel.png) | [PNG](preview-festival/siap.png) | [Buka](preview-festival/lobi.html) |
| Konfirmasi di lobi | [PNG](preview-festival/konfirmasi-lobi-ponsel.png) | [PNG](preview-festival/konfirmasi-lobi.png) | [Buka](preview-festival/konfirmasi.html) |
| Konfirmasi dari kampung | [PNG](preview-festival/konfirmasi-kampung-ponsel.png) | [PNG](preview-festival/konfirmasi-kampung.png) | [Buka](preview-festival/konfirmasi.html) |
| Pilihan saat sepi | [PNG](preview-festival/opsi-lobi-ponsel.png) | [PNG](preview-festival/opsi-lobi.png) | [Buka](preview-festival/voting.html) |
| Voting ubah kapasitas | [PNG](preview-festival/voting-empat-ponsel.png) | [PNG](preview-festival/voting-empat.png) | [Buka](preview-festival/voting.html) |
| Voting tambah bot | [PNG](preview-festival/voting-bot-ponsel.png) | [PNG](preview-festival/voting-bot.png) | [Buka](preview-festival/voting.html) |
| Menunggu meja sebelah | [PNG](preview-festival/tunggu-meja-ponsel.png) | [PNG](preview-festival/tunggu-meja.png) | [Buka](preview-festival/semifinal.html) |
| Lolos | [PNG](preview-festival/lolos-ponsel.png) | [PNG](preview-festival/lolos.png) | [Buka](preview-festival/semifinal.html) |
| Tersisih | [PNG](preview-festival/tersisih-ponsel.png) | [PNG](preview-festival/tersisih.png) | [Buka](preview-festival/semifinal.html) |
| Bagan | [PNG](preview-festival/bagan-ponsel.png) | [PNG](preview-festival/bagan.png) | [Buka](preview-festival/bagan.html) |
| Podium | [PNG](preview-festival/podium-ponsel.png) | [PNG](preview-festival/podium.png) | [Buka](preview-festival/podium.html) |
| Rincian hadiah | [PNG](preview-festival/hadiah-ponsel.png) | [PNG](preview-festival/hadiah.png) | [Buka](preview-festival/podium.html) |
| Riwayat ringkas | [PNG](preview-festival/riwayat-ringkas-ponsel.png) | [PNG](preview-festival/riwayat-ringkas.png) | [Buka](preview-festival/riwayat-ringkas.html) |
| Detail ringkas | [PNG](preview-festival/detail-ringkas-ponsel.png) | [PNG](preview-festival/detail-ringkas.png) | [Buka](preview-festival/riwayat-ringkas.html) |

**Acuan lain.** Bagian 8 memuat rak, piala dan tiga SVG. Bagian 10 memuat interior serta eksterior. Pratinjau lama berfilter, kartu generatif, Sekop Malam, Sirip Delima dan Keriting Toska tidak masuk produksi. Jangan memakai satu gambar tangkapan layar utuh sebagai antarmuka atau dekorasi permanen.

## 12. Tanggung jawab sistem dan kompatibilitas

| Komponen | Kontrak perilaku |
|---|---|
| Server lokal dan layanan online | Samakan keputusan pada [server lokal](server.js) dan [layanan online](worker.js). Satu pengelola per turnamen mengatur kursi, undangan, jadwal, undian, babak, batas waktu dan hasil. Pertahankan ruang biasa. Setiap meja memiliki permainan dan giliran sendiri |
| Mesin kartu | Gunakan [aturan yang ada](public/game.js). Pisahkan penutupan ronde dari penutupan babak. Jangan menjalankan jalur juara biasa pada turnamen. Simulasi bot menghasilkan hasil sah tanpa menambah kredit pemain yang tidak ikut |
| Klien | Tampilkan status yang disahkan server dan sisa waktu dari tenggat yang sama. Saat pindah lokasi atau kembali dari latar belakang, muat keadaan terbaru tanpa memulai ulang timer. Jangan tampilkan kartu tersembunyi atau data privat meja lain |
| Dompet dan profil | Hubungkan [pencatatan kredit](public/wallet.js), koleksi, album, riwayat dan misi dengan bukti pemberian di server. Pisahkan pembayaran biasa dari turnamen. Rekonsiliasi setelah masuk ulang tanpa menjumlahkan dua salinan saldo |
| Rumah dan galeri | Pertahankan [katalog](public/market.js) dan [perabot](public/furnish.js). Simpan koleksi terpisah dari tiga posisi pajangan. Hanya pemilik mengubah tampilan rumah dan motif |
| Festival | Server memegang kalender, kesempatan dan hasil. Klien mengatur cahaya, adegan dan audio sesuai waktu kampung serta preferensi lokal |

**Data yang wajib bisa dipulihkan**

- Turnamen menyimpan identitas unik, akses, ukuran, edisi, versi aturan dan hadiah, pemilik, daftar peserta dan jenis bot, status ruang, suara, kesiapan, urutan undian, versi perubahan, waktu mulai serta tenggat. Kode undangan terpisah dari identitas permanen.
- Meja menyimpan babak, ronde, kursi, giliran, kartu dan tumpukan privat, skor tiap komponen, jumlah tutup, penalti, waktu tersisa, giliran otomatis, waktu putus, hasil sah dan alasan seri. Simpan privat di server, kirim hanya bagian yang boleh dilihat.
- Profil menyimpan kursi aktif, riwayat dan bagan hasil, status hadiah per komponen, koleksi, pilihan aktif, tiga posisi rak, progres prestasi, album serta hak festival. Data baru punya nilai awal aman bagi akun lama. Jangan pernah menimpa simpanan bot biasa, dompet, barang, nama atau progres lama.
- Proses permintaan berdasarkan identitas akun, keanggotaan dan versi status. Perubahan kursi terakhir, penguncian, pengesahan dua meja dan penetapan hak harus aman terhadap aksi bersamaan. Pesan lama tidak boleh mengubah fase baru. Salinan hasil yang sama tidak menambah pembayaran. Catat aktivitas berulang dan pola keluar untuk peninjauan. Jangan menghukum pemain hanya karena memakai jaringan yang sama.

## 13. Urutan implementasi setelah persetujuan mulai

| Tahap | Bagian yang dikerjakan | Syarat lanjut |
|---|---|---|
| 1 | Format 4 dan 8 melawan bot, skor, seri, undian, status babak | Pertandingan uji selesai sesuai jumlah ronde, permainan biasa tetap sama |
| 2 | Bagan, transisi, hiburan, podium | Dua semifinal menghasilkan finalis benar dan jalur pemain bisa ditelusuri |
| 3 | Dompet, hadiah, riwayat, kartu, rak dan piala | Pemulihan akun dan pengulangan hasil tidak menggandakan atau menghilangkan hak |
| 4 | Pengelolaan ruang daring, undangan, lobi, voting, konfirmasi dan pemulihan | Uji privat bersama teman lebih dulu. Kedua meja mulai serentak pada 8 sesi dan pulih setelah gangguan |
| 5 | Daftar publik, rekomendasi, promosi, Gabung cepat | Uji kursi terakhir, privasi, akses dan pembayaran publik di kedua server sebelum membuka ruang publik |
| 6 | Festival, cerita, dekorasi dan album | Uji kalender singkat internal, akses lintas hari dan gangguan sesi solo |
| 7 | Uji terpadu, keseimbangan dan pemeriksaan visual | Semua kriteria bagian 14 terpenuhi atau selisih dicatat sebelum rilis |

## 14. Uji penerimaan

| ID | Skenario | Hasil yang harus terlihat |
|---|---|---|
| T01 | Publik 8, pembuat + 4 teman + 3 dari daftar | Ruang terlihat sejak kursi pertama. Tetap berhak atas hadiah publik. Privat tidak ikut daftar. Kode lama tidak membuka ruang terkunci |
| T02 | Daftar kosong, lalu ruang 5/8 dan 7/8. Dua akun berebut kursi terakhir | Tawarkan buat ruang saat kosong, utamakan 7/8 saat tersedia. Tepat satu akun diterima, lainnya mendapat alternatif |
| T03 | Empat manusia di ruang 8 setelah 90 detik | Sepakat kecilkan memberi final 4 dan 90 koin untuk juara publik. Sepakat tambah bot memberi tarif ronde dan piala kayu bagi juara manusia. Tolak, diam atau keluar membatalkan. Uji pengalihan tuan rumah |
| T04 | Ruang penuh saat peserta belanja, pindah layar, atau putus | Satu tenggat 30 detik. Keluar dan waktu habis melepaskan kursi yang tepat. Konfirmasi campuran gagal membersihkan bot pengisi. Tidak ada perubahan hadiah diam-diam |
| T05 | Delapan sesi, satu meja gagal siap atau selesai jauh lebih awal | Tidak ada aksi lebih awal. Setelah siap, satu waktu mulai. Hasil sendiri sementara, tidak ada kebocoran kartu atau skor. Final dan hiburan mulai bersama |
| T06 | Skor negatif, melewati kedua batas biasa, seri dua atau tiga peserta dan seri sempurna | Jumlah ronde tetap. Urutan pemecah seri konsisten di semua klien. Tidak ada bonus meja biasa. Skor babak baru nol |
| T07 | Peringkat 3 di semifinal publik | Pulang atau diam mendapat total 30. Menyelesaikan hiburan mendapat total 45. Lolos mendapat satu nominal final. Podium tidak menunggu hiburan |
| T08 | Putus dan kembali, giliran otomatis berulang, kurang calon finalis, bot menang | Uji batas 60 dan 90 detik, semua baris bagian 6 dan larangan memberikan hadiah juara bot kepada peringkat 2 |
| T09 | Juara publik 8 pertama, tutup layar ketika hadiah diproses, dua perangkat dan hasil dikirim dua kali | Tepat 160 koin, motif Mahkota Jawara, piala dua bintang, gelar, bingkai dan progres 1/10. Uji kemenangan ke-10, medali serta pin latihan pertama per ukuran |
| T10 | Akun lama, pajangan kosong, ganti posisi dan kunjungan teman | Enam kartu lama, saldo dan barang tetap sama. Satu piala tidak muncul dua kali. Tamu tidak bisa mengedit. Motif dan barang baru tidak aktif sendiri |
| T11 | Uji festival menjelang tutup Minggu, jam pribadi berubah, muat ulang, dua perangkat dan pemulihan gagal | Satu undian dan kesempatan sah, lanjut hingga batas sesi. Hak pengganti tidak menggandakan hasil. Dekorasi lepas tanpa memutus progres |
| T12 | Contoh festival pada desain | Semifinal A Oyen 210, Kamu 185, Mochi 120, Cimol 70. B Nala 195, Boba 140, Ucil 115, Kiko 80. Final Kamu 325, Nala 270, Oyen 215, Boba 145. Podium, 120 koin dan empat koleksi cocok dengan riwayat |
| T13 | Festival tersisih, final terbengkalai, pengulangan | Foto dan bab penutup tetap terbuka bagi yang tersisih. Finalis kedaluwarsa mendapat 30 dan bingkai foto. Pengulangan tidak menghasilkan kredit, rekor atau misi |
| T14 | Ponsel kecil, lanskap, desktop, nama panjang, suara mati, pengurangan gerakan | Tidak ada tombol terpotong, label bertumpuk, informasi penting yang hanya mengandalkan warna, titik mengambang atau narasi berulang. Periksa 16 layar, riwayat, rumah dan festival |
| T15 | Main biasa, misi, toko, jam, tamu, latihan dan turnamen berurutan | Tidak ada regresi. Satu akun tidak bisa bermain di dua pertandingan aktif. Pengalihan kursi menuntut konfirmasi sebelum meninggalkan lobi |

**Evaluasi setelah uji.** Ukur terpisah waktu menunggu ruang dan durasi bermain. Target median awal 12 menit untuk 4 dan 20 menit untuk 8. Catat selisih waktu semifinal, giliran otomatis, peserta keluar, koin per menit dibanding meja biasa, penggunaan hiburan, pemahaman aturan seri, pembukaan papan festival, partisipasi ulang dan pemakaian hadiah. Jika lebih dari 10% semifinal menunggu lebih dari 3 menit, uji varian satu ronde secara internal. Jika giliran sering habis, uji tambahan waktu dahulu. Format rilis tetap dua ronde semifinal sampai ada keputusan baru.

## Catatan penyelarasan

- Aturan bercabang mengikuti komposisi saat terkunci, bukan asal undangan. Bot bantuan koneksi tidak sama dengan bot pengisi. Pengganti tanpa peringkat tidak sama dengan bot peserta.
- Selama uji awal, 20 detik transisi sudah mencakup 5 detik terakhir agar tidak ada dua hitung mundur. Penggantian finalis dilakukan sebelum hak tersisih disahkan. Sesudahnya, lindungi hak yang sudah diterima, termasuk tawaran hiburan. Saat waktu memilih hiburan solo habis, tampilkan hasil simulasi. Ini penafsiran pelaksanaan untuk celah waktu di draft.
- Pin latihan berdasarkan kemenangan pertama, sesuai tabel utama. Bonus 15 koin hanya untuk hiburan publik resmi. Jadwal bulanan menggantikan jadwal mingguan, buku cap dan hadiah lampion. Riwayat ringkas menggantikan filter serta tab lama.
- [Arsip draft Piala Kampung](RENCANA-TURNAMEN.md) dan [arsip draft Malam Kentongan](USULAN-MALAM-KENTONGAN.md) dipertahankan untuk menelusuri keputusan terdahulu. Jangan menerapkan ketentuan lama yang berbeda dari dokumen ini.
