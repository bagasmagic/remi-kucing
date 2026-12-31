# Piala Kampung
Draf desain v2 · Untuk dibahas sebelum implementasi

**Janji ke pemain** — Pilih 4 atau 8 kursi, kumpulkan peserta, mulai bersama. Bawa pulang piala yang bisa dilihat siapa pun yang mampir ke Rumahku.

## Satu turnamen dari awal sampai akhir

Di **Pos Ronda → Ruang Publik** pemain bisa membuka turnamen atau langsung duduk di ruang yang sudah ada. Ruang muncul sejak host pertama duduk. Gratis masuk, satu kursi aktif per akun. Rumahku menyediakan pintasan ke turnamen privat.

**Alur utama** — Cari atau buat ruang → kumpulkan peserta → konfirmasi siap → kunci peserta dan undi meja → main → sahkan hasil → bagikan hadiah otomatis → podium dan riwayat.

## 1. Menemukan dan membuka ruang

Daftar Pos Ronda menampilkan **Semua · Biasa · Turnamen**. Setiap kartu turnamen memuat nama host, avatar peserta, jumlah kursi manusia dan bot, ukuran, status hadiah, serta tombol Gabung atau Lihat. Misalnya “Piala Bagas · 5/8 · Resmi jika penuh manusia · Sisa 3 kursi”. Ruang penuh yang menunggu konfirmasi hanya bisa dilihat. Hapus dari daftar saat peserta terkunci.

**Gabung Cepat** meminta pilihan 4 atau 8, lalu menawarkan ruang publik resmi yang paling penuh untuk ukuran itu. Jika sama penuh, dahulukan yang paling lama terbuka. Ruang yang sudah diisi bot langsung masuk cek Siap dan tidak menerima peserta baru. Jika kosong, tawarkan **Buka turnamen 4 pemain** atau **Buka turnamen 8 pemain** sesuai pilihan. Tidak ada antrean tersembunyi. Bila kursi terakhir sudah diambil, tampilkan alternatif tanpa memindahkan pemain otomatis.

**Buat Ruang** membuka tiga pilihan berurutan.

1. Pilih **Remi Biasa** atau **Turnamen**. Remi Biasa tetap memakai pengaturan yang ada.
2. Pilih **Publik**, **Privat** atau **Lawan Bot**. Publik bisa mengundang teman sekaligus menerima orang dari daftar. Privat hanya lewat kode, tautan atau menu Teman. Latihan langsung mengisi seluruh kursi lawan dengan bot.
3. Pilih **4** atau **8**. Tampilkan babak, jumlah ronde, aturan seri, status hadiah dan pratinjau piala. Jika ada ruang publik seukuran yang masih terbuka, sarankan “Piala Oyen sudah 6/8, tinggal dua kursi” dengan **Gabung Sekarang** atau **Tetap Buat Ruang**. Saran hanya berlaku saat membuat ruang publik.

Host otomatis duduk di kursi pertama. Akses tetap selama ruang hidup. Undangan membuka rincian terkini dan tidak memesan kursi. Tamu Rumahku tidak otomatis menjadi peserta. Kode kedaluwarsa saat peserta terkunci atau ruang tutup. Tautan lama menampilkan status dan jalan kembali ke Pos Ronda.

### Format yang terlihat sebelum bergabung

| Ukuran | Babak pembuka | Babak berikutnya | Jatah main |
|---|---|---|---|
| 4 pemain | Langsung final, 3 ronde | Podium | 3 ronde |
| 8 pemain | Semifinal A dan B, masing-masing 4 pemain, 2 ronde | Final 4 besar, 3 ronde. Meja hiburan posisi 5–8, 2 ronde | 5 ronde bagi finalis, 4 jika ikut hiburan |

**Contoh undian 8 kursi**

    Meja A   Oyen   Miko   Putih   Abu      ┐
    Meja B   Nala   Ucil   Momo    Kiko     ┘ mulai bersama
                   ↓ urutan hasil tiap meja
    Final    Oyen   Miko   Nala    Ucil     → posisi 1–4
    Hiburan  Putih  Abu    Momo    Kiko     → posisi 5–8

Dua teratas tiap meja lolos. Skor mulai lagi dari nol agar hasil pembagian kartu di meja lain tak memengaruhi final. Meja hiburan ikut mulai saat final dimulai. Pemain gugur boleh pulang dengan hadiah partisipasi atau lanjut mengejar posisi 5. Bot mengganti kursi kosong di meja hiburan dan tidak mendapat peringkat. Jika tak ada yang lanjut, batalkan meja itu. Bot latihan atau bot pengisi yang tersisih tidak mengambil posisi di meja hiburan. Podium final langsung muncul tanpa menunggu meja hiburan.

## 2. Menunggu tanpa harus diam di lobby

- **Host** melihat kursi, tombol Undang Teman, Salin Tautan, Bagikan ke Kampung dan opsi saat sepi. Host tidak bisa memilih lawan, mengeluarkan peserta publik sesuka hati atau memulai sebelum siap. Jika host keluar, hak berpindah ke manusia yang paling lama duduk. Ruang tutup saat manusia terakhir pergi.
- **Peserta** bisa keliling kampung dan belanja. Pita kecil “Piala Bagas · 6/8 · Kembali” tetap terlihat. Masuk pertandingan lain meminta konfirmasi melepas kursi. Sebelum penguncian, keluar tanpa penalti. Saat koneksi hilang, tahan kursi maksimal 60 detik atau hingga batas Siap jika lebih dulu.
- **Promosi publik** memakai satu banner di kampung. Prioritaskan ruang hampir penuh. Kirim paling banyak satu pemberitahuan per ruang per pemain saat sisa 1 kursi untuk 4 atau 2 kursi untuk 8. Abaikan pemain yang sedang bertanding atau mematikan notifikasi. Privat tidak muncul di banner.
- **Lawan Bot** — Satu pemain dan 3 atau 7 bot. Gunakan bot standar dengan informasi kartu yang sama seperti pemain. Simulasikan semifinal lain di latar belakang. Jika gugur, boleh lihat hasil akhir instan atau main hiburan. Simpan progres terpisah dari permainan bot biasa.

### Kalau ruang masih sepi setelah 90 detik

Tetap menunggu adalah pilihan bawaan. Host boleh mengusulkan satu perubahan pada satu waktu. Tampilkan dampak sebelum pemungutan suara.

| Usulan | Kapan tersedia | Dampak |
|---|---|---|
| Kecilkan 8 menjadi 4 | Maksimal 4 manusia duduk | Langsung final setelah penuh. Hadiah mengikuti ukuran 4 |
| Isi semua kursi kosong dengan bot | Publik atau privat dengan minimal 2 manusia | Persahabatan. Piala resmi, gelar dan progres kemenangan resmi tidak berlaku |
| Pindah ke latihan | Host sendirian | Tutup ruang setelah konfirmasi, mulai latihan ukuran yang sama |

Usulan berlaku 30 detik. Jeda penerimaan peserta selama voting. Semua manusia termasuk host harus menyetujui. Satu penolakan, waktu habis, atau peserta keluar membatalkan usulan dan membuka kembali ruang semula. Jika disetujui, perbarui semua tampilan termasuk tautan undangan, lalu mulai cek Siap jika penuh. Bila cek Siap campuran gagal, lepaskan semua bot pengisi dan buka lagi kursi manusia. Evaluasi ulang status hadiah sebelum cek berikutnya.

### Status hadiah di layar konfirmasi

| Isi ruang saat dikunci | Label | Hadiah selain koin |
|---|---|---|
| Publik penuh manusia, termasuk teman undangan | Resmi | Piala, gelar, medali dan progres resmi sesuai hasil |
| Publik dengan bot pengisi | Persahabatan | Piala kayu untuk juara manusia |
| Privat dengan atau tanpa bot | Persahabatan | Foto kenangan untuk peserta manusia yang menyelesaikan babaknya. Juara manusia mendapat piala kayu |
| Sendiri melawan bot | Latihan | Pin untuk kemenangan pertama tiap ukuran |

Di semifinal dan final, bot pengisi dan bot latihan ikut bersaing sesuai skor, termasuk saat menentukan siapa lolos. Jika bot juara, hadiah juara tidak turun ke posisi kedua. Bot pengganti pemain yang gugur tidak berhak lolos. Bantuan otomatis sementara karena koneksi putus tidak mengubah label ruang.

## 3. Mulai bersama dan perpindahan babak

1. Saat penuh, munculkan panggilan Siap di mana pun pemain berada, termasuk di toko. Tampilkan ukuran, jumlah bot, status hadiah, durasi konfirmasi 30 detik, **Saya Siap** dan **Batal & Keluar**. Bot otomatis siap. Begitu ada yang batal, hentikan hitung mundur dan buka kursinya. Saat waktu habis, lepaskan semua yang belum siap. Peserta lain tetap duduk. Konfirmasi diulang saat penuh lagi. Latihan cukup menekan Mulai.
2. Server mengunci daftar, mengundi kursi, menyiapkan kedua meja, lalu mengirim satu waktu mulai dengan hitung mundur 5 detik. Aksi baru diterima saat waktu itu tiba. Jika satu meja gagal disiapkan, keduanya tetap menunggu. Sesudah terkunci, koneksi putus mengikuti aturan sambung ulang.
3. Kedua semifinal berjalan mandiri. Ronde kedua dimulai otomatis 12 detik setelah hasil ronde pertama di masing-masing meja. Jangan menahan satu meja setiap ronde.
4. Meja yang selesai dulu melihat posisi sendiri, status meja lain seperti “B · ronde 2/2”, serta tombol cek hadiah. Sembunyikan kartu, skor langsung, obrolan lintas meja dan tontonan pertandingan aktif. Beri bunyi pengingat saat lawan sudah selesai.
5. Setelah kedua hasil sah, tampilkan jalur ke final selama 20 detik. Pemain yang gugur bisa memilih **Lanjut main**. Finalis otomatis ikut. Gunakan waktu mulai bersama lagi. Tampilkan “Mulai dalam …” selama transisi.
6. Setelah hasil disahkan, ikuti alur pembagian hadiah dan podium di bagian 6.

## 4. Penilaian dan tempo

Gunakan aturan kartu Standar yang sama di semua mode, termasuk denda, bonus tutup dan skor negatif. Kunci jumlah dek ke konfigurasi standar yang valid untuk empat pemain. Ganti target 500 dengan jumlah ronde tetap khusus turnamen. Hitung jumlah perubahan skor bersih tiap ronde. Menutup ronde belum tentu memenangi babak.

Urutkan berdasarkan total skor, lalu jumlah ronde yang berhasil ditutup, lalu total pengurang kartu dan denda paling kecil. Jika semua sama persis, gunakan urutan undian pemecah seri yang ditetapkan server sebelum pembagian kartu dan terlihat di aturan meja. Tampilkan alasan hasil seri, terutama di batas lolos. Contoh dua pemain sama-sama 180, satu menutup sekali dan satunya belum pernah menutup. Yang menutup sekali lolos.

Uji 30 detik per giliran dengan satu tambahan otomatis 15 detik per pemain per babak, dibanding 75 detik di meja biasa. Putar pemain pembuka tiap ronde. Tampilkan peringkat sementara dan selisih ke posisi kedua setelah tiap ronde semifinal. Beri label jelas “Sisa 1 ronde” meski ada yang sudah melewati 500.

## 5. Hadiah yang dikenali pemain lain

**Piala Ikan Emas** berupa ikan dengan ekor kipas kartu di atas alas kayu. Versi 4 kursi punya satu bintang dan versi 8 kursi punya dua bintang. Di Rumahku, tamu bisa mengetuknya untuk membaca nama juara, tanggal, ukuran, skor final dan jumlah kemenangan. Sediakan satu dudukan gratis agar piala pertama langsung bisa dipajang tanpa membeli perabot atau slot tas.

| Prestasi | Hadiah permanen | Yang tampak di kampung |
|---|---|---|
| Juara resmi 4 | Piala Ikan Emas ★ dan gelar Jago Pos Ronda | Gelar di bawah nama saat duduk |
| Juara resmi 8 | Piala Ikan Emas ★★ dan gelar Jawara Kampung | Bingkai profil emas dengan dua telinga kucing |
| Posisi 2 dan 3 resmi | Medali perak dan perunggu sesuai ukuran | Pilih satu medali untuk profil |
| Juara persahabatan | Piala kayu bertanda Laga Sahabat | Bisa dipajang di Rumahku |
| Juara latihan | Pin Pelatih Kucing dari penyelesaian pertama tiap ukuran | Koleksi profil bertanda Latihan |

Foto dibuat dari avatar dalam game dan nama tampilan, disimpan untuk peserta saja. Untuk pajangan yang terlihat tamu gunakan avatar tanpa nama teman. Barang prestasi tidak dijual, tidak bisa ditukar dan tidak memberi bonus kartu. Jubah Juara yang sudah ada tetap mengikuti syarat lama.

**Alasan kembali** — Kemenangan resmi berulang memperbarui ukiran dan penghitung per ukuran. Tiga gelar juara resmi 8 membuka motif belakang kartu Sirip Emas. Sepuluh membuka versi piala berkilau. Tampilkan progres “2/3 kemenangan” di lemari. Simpan semua rekor di profil, biarkan pemain memilih satu gelar aktif. Tunda musim dan papan peringkat sampai antrean publik cukup ramai.

### Usulan koin untuk diuji

| Mode dan ukuran | Juara | Posisi 2 | Posisi 3 | Lainnya |
|---|---:|---:|---:|---:|
| Resmi 4 | 90 | 65 | 50 | 35 |
| Resmi 8 | 160 | 115 | 85 | 60 untuk posisi 4, 30 untuk semifinalis |
| Persahabatan dan latihan | Sesuai ronde biasa | Sama | Sama | Sama |

Turnamen resmi menggunakan satu pembayaran pengganti hadiah ronde. Sebagai pembanding, tiga ronde biasa memberi 36–96 koin dan lima ronde 60–160 sesuai hasil. Semifinalis mendapat 30 saat tersisih dan tambahan 15 jika menyelesaikan hiburan. Persahabatan dan latihan mengikuti 12 koin selesai atau 32 menang tiap ronde yang dimainkan sendiri, tanpa bonus juara berupa koin. Simulasi tidak menghasilkan koin. Pertahankan progres misi bermain untuk ronde yang benar-benar diikuti. Cek pengali ekonomi yang berlaku sebelum menetapkan angka akhir.

## 6. Dari skor terakhir sampai hadiah masuk

1. **Sahkan hasil.** Server memeriksa hasil kedua semifinal sebelum menetapkan siapa lolos dan siapa tersisih. Untuk turnamen resmi 8, bayar 30 koin kepada peserta yang sah tersisih saat itu juga. Mereka boleh pulang tanpa menunggu final. Tambahan 15 hanya setelah menyelesaikan hiburan. Finalis menerima satu nominal sesuai peringkat akhir, tanpa tambahan 30.
2. **Hitung hak setiap akun.** Di persahabatan dan latihan, catat 12 atau 32 per ronde yang selesai dimainkan, termasuk hiburan. Di semua mode, abaikan ronde simulasi. Pisahkan koin, barang, gelar, progres koleksi dan misi agar rincian bisa diperiksa. Perbarui penghitung kemenangan sekali saja meski barang sudah dimiliki.
3. **Masukkan otomatis.** Catat setiap pemberian dengan identitas turnamen, akun, tahap atau ronde dan jenis hadiah. Jika proses terputus, ulangi hanya bagian yang belum tercatat. Hasil yang sudah disahkan tetap berlaku meski pemain menutup game. Tidak perlu tombol klaim.
4. **Tampilkan podium.** Sorot tiga besar, posisi pribadi, alasan pemecah seri, rincian koin, koleksi baru dan progres berikutnya. Jika masih diproses, tampilkan “Hadiah sedang dikirim” sampai ada konfirmasi. Tawarkan Pajang atau Pakai hanya untuk barang yang sudah masuk. Jangan mengganti pajangan lama tanpa konfirmasi.
5. **Simpan di Profil → Riwayat Turnamen.** Tampilkan tanggal, ukuran, label, hasil per babak, hadiah dan status pengiriman. Saat masuk kembali, tampilkan ringkasan yang belum dilihat. Main Lagi membuat ruang baru dengan pilihan akses dan ukuran sebelumnya, tanpa otomatis menarik peserta lama.

### Contoh perjalanan pemain untuk uji desain

- **Bagas membuka publik 8.** Empat teman masuk melalui tautan, tiga pemain dari Pos Ronda. Semua siap, kedua meja mulai bersama. Bagas finis kedua di A lalu juara final. Ia menerima 160 koin, piala ★★, gelar, bingkai dan progres 1/3. Ia menutup game saat podium muncul. Saat kembali, riwayat menunjukkan satu pembayaran.
- **Oyen ikut ruang yang sama.** Ia finis ketiga di B. Pulang langsung memberi 30 koin. Menyelesaikan hiburan memberi total 45. Ia tidak perlu menunggu podium utama.
- **Ruang publik 8 baru terisi empat.** Jika semua setuju mengecilkan ruang, mereka masuk final resmi 4 dengan hadiah juara 90. Jika memilih empat bot pengisi, layar Siap menunjukkan Persahabatan. Juara manusia mendapat piala kayu dan koin per ronde. Jika satu orang menolak, ruang tetap 8 tanpa bot.

## 7. Penanganan gangguan

- Putus koneksi memberi 90 detik untuk kembali ke kursi yang sama. Bot mengambil giliran saat batas waktu habis. Pemain kembali memegang kendali setelah aksi bot yang sedang berjalan selesai. Muat ulang halaman menampilkan **Kembali ke turnamen**.
- Keluar dengan sengaja saat masih bertanding, lewat 90 detik, atau tiga giliran otomatis berturut-turut membuat peserta gugur tanpa hadiah babak itu. Beri peringatan sebelum gugur. Bot melanjutkan agar meja tetap berjalan. Pemain aktif selalu mengungguli pengganti.
- Untuk turnamen resmi 8, jika satu meja kekurangan peserta yang berhak lolos, ambil peserta aktif berikut dari meja lain berdasarkan urutan hasil. Jika total tersisa 2–3 manusia, isi final dengan bot pengganti tanpa peringkat. Umumkan sebelum final bahwa hadiah eksklusif resmi batal dan juara mendapat piala kayu. Pertahankan nominal koin resmi sesuai posisi manusia sebagai kompensasi, tanpa tambahan per ronde. Jika tersisa satu manusia sebelum final, akhiri dengan 30 koin partisipasi. Jika tidak ada, tutup tanpa podium. Setelah final resmi dimulai, keluarnya lawan tidak mencabut status resmi.
- Di persahabatan atau latihan, bila hanya bot yang lolos final, simulasikan hasil dan tawarkan hiburan kepada manusia yang tersisih. Jika seluruh manusia sudah pergi, tutup ruang. Hadiah yang sudah sah tetap tersimpan.
- Jika server bermasalah, pulihkan babak dari status tersimpan. Jika gagal, batalkan tanpa mencatat kekalahan dan bayar ronde selesai sesuai tarif biasa hanya untuk babak yang belum mendapat pembayaran. Jangan hukum pemain atas gangguan server.
- Catat pasangan akun yang berulang, pola keluar dan giliran otomatis untuk peninjauan. Jangan menghukum hanya karena berbagi jaringan. Sembunyikan kode privat dari daftar publik.

## 8. Tahapan pengerjaan dan syarat rilis

1. **Uji aturan dengan bot.** Pisahkan akhir ronde dari penentuan juara di public/game.js khusus turnamen. Uji kedua ukuran, skor negatif, seri tiga arah, skor melampaui 500, dan simulasi meja lain. Pastikan pertandingan biasa tetap memakai aturan lama.
2. **Uji bersama teman.** Tambahkan pengelola turnamen di server lokal dan worker.js dengan satu sumber waktu dan status untuk kedua meja. Simpan peserta, nomor babak, hasil meja, batas waktu, dan riwayat pembayaran. Uji 8 sesi sekaligus, dua orang berebut kursi terakhir, pembuat keluar, sambung ulang, dan hasil meja tiba dua kali.
3. **Buka publik.** Server menghitung peringkat dan memberikan hadiah sekali per turnamen, akun dan jenis hadiah. Uji pemulihan setelah pembayaran terputus, akses kartu meja lain, klaim ganda, serta pemisahan koleksi latihan dan publik. Pastikan piala terlihat oleh tamu di ponsel dan desktop.
4. **Uji tempo sebelum menetapkan durasi.** Target awal median 12 menit untuk 4 dan 20 menit untuk 8. Catat waktu mengisi ruang, selisih selesai semifinal, frekuensi giliran otomatis, pemain keluar, dan koin per menit dibanding meja biasa. Jika lebih dari 10% semifinal menunggu di atas 3 menit, uji satu ronde semifinal dan bandingkan kepuasan serta pengaruh keberuntungan. Jika banyak pemain kehabisan waktu, tambah waktu giliran sebelum memendekkan babak.

### Pemeriksaan sebelum uji publik

- Daftar kosong → buat ruang → terlihat oleh pemain kedua. Privat tidak muncul. Gabung Cepat mendahulukan 7/8 dibanding 5/8 ketika memilih 8.
- Host keluar ketika voting, dua orang merebut kursi terakhir, undangan lama dibuka, dan peserta batal saat Siap. Tidak boleh ada kursi ganda atau perubahan hadiah tanpa pemberitahuan.
- Pemain di toko menerima panggilan. Kedua meja mulai pada waktu server yang sama. Tidak ada kartu yang bisa dimainkan lebih dulu.
- Uji hasil dengan skor seri, bot di posisi pertama, pemain gugur, serta final dan hiburan selesai dalam urutan berbeda. Periksa saldo setelah koneksi putus dan hasil dikirim ulang.

**Keputusan untuk uji pertama** — Pertahankan meja hiburan opsional supaya rombongan tetap bermain. Uji apakah hadiah teman cukup menarik, apakah pemain menerima undian sebagai pemecah seri terakhir, dan apakah gelar resmi 8 terasa sepadan dengan waktu tunggu. Semua angka tempo dan hadiah masih hipotesis desain.
