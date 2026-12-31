# Remi Kucing · Rencana visual dan serah terima

30 Desember 2026 · Tahap perencanaan. Belum ada perubahan pada game. Mulai dari log paling bawah untuk mengetahui pekerjaan terakhir.

## Sasaran pertama

Pemain bisa melihat Varsity Ceri di butik, memakainya, berjalan ke kafe saat hujan, lalu duduk dan minum. Warna manset, ukuran kepala, sambungan bahu dan posisi telapak harus konsisten sepanjang perjalanan. Gunakan adegan ini untuk menilai hasil sebelum menggambar ulang seluruh koleksi.

## Hasil audit kode lokal

| Bagian | Kondisi sekarang | Keputusan rancangan |
|---|---|---|
| Kucing | `public/actor.js` memakai Canvas 2D. `drawActor` sudah punya titik pijak, tiga sudut gambar dan pencerminan. `body` mencampur anatomi dan motif. `drawSipArm` dan `holdUmbrella` menghitung sebagian pakaian sendiri. | Pertahankan antarmuka pemanggil, cache gambar, wajah dan proporsi khas. Pisahkan bagian tubuh dan pola pakaian secara bertahap. |
| Butik | `public/market.js` memuat delapan ID pakaian. `sample` memakai posisi gambar CSS untuk ikon baju. | Turunkan ikon dan pratinjau dari pola yang juga dipakai saat bermain. Pertahankan ID, harga, kepemilikan dan format simpan. |
| Jendela | `public/interior.js` menggambar langit dan deretan semak di `windowPane(x,t)`. Pos Ronda punya latar terbuka sendiri di `pavilion`. | Hubungkan setiap bukaan ke lokasi dan arah pandang. Pertahankan tata letak perabot serta kondisi ketika jendela tertutup dekorasi. |
| Kampung | `public/world.js` sudah punya bayangan jembatan, riak, gradasi malam dan halo lampu. `public/weather.js` menangani hujan. `public/stories.js` memberi nilai warm yang simetris pagi dan sore. | Perbaiki lapisan yang ada. Hindari dua bayangan atau dua filter warna pada objek yang sama. |

## Urutan kerja

Setiap baris berakhir dengan serah terima. Selesaikan contoh kecil dan tinjau gambarnya sebelum memperluas cakupan.

| Tahap | Pekerjaan | Bukti untuk melanjutkan |
|---|---|---|
| V0 | Kunci waktu, kamera, cuaca, avatar dan langkah di alat pratinjau lokal. Rekam butik, jalan, kafe, warung dan ketiga jembatan. | Gambar acuan yang bisa diulang dan angka waktu per frame pada perangkat yang sama. |
| V1 | Buat contoh satu avatar dengan Kaus Jalan dan Varsity Ceri memakai susunan tubuh di bawah. | Lembar empat arah saat diam, melangkah, duduk, minum dan berpayung untuk pose yang didukung. Periksa juga pergantian arah dalam gerak lambat. |
| V2 | Terapkan pola ke Pelaut, Hoodie Mint, Songket Plum, Jaket Denim, Kimono Senja dan Jubah Juara. Samakan butik, lemari, pemain lokal, pemain lain dan NPC. | Semua delapan ID tampil benar setelah ganti baju dan muat ulang. Bandingkan tampilan butik dengan karakter di map. |
| V3 | Terapkan bayangan kontak, bayangan arah dan kontur putih. Mulai dari warung, satu pohon, jembatan dan kucing. Perluas ke bangunan, perabot dan properti. | Siang tanpa filter tambahan. Kaki menapak, sambungan atap terbaca dan arah bayangan tetap saat kucing berbalik. |
| V4 | Satukan empat suasana waktu, tepi cahaya sore dan cahaya lampu malam. | Empat tangkapan dari kamera sama serta rekaman transisi. Periksa juga warung buka dan tutup. |
| V5 | Pindahkan data pemandangan ke sumber bersama. Uji dua jendela berbeda lalu semua lokasi, termasuk bukaan Pos Ronda. Gambar ulang korden. | Pasangkan gambar tiap bukaan dengan potongan map yang memperlihatkan arah dan objek acuannya. |
| V6 | Tambahkan tekstur, pantulan, riak, kabut, vignette serta cahaya tembus daun dan kertas. | Bandingkan sungai pagi, sore dan malam saat cerah dan hujan. Periksa biaya tiap efek secara terpisah. |
| V7 | Uji integrasi, cache aset, gerak terbatas dan performa. | Catat hasil, kekurangan dan lokasi bukti. Pisahkan keputusan deploy dari pengujian lokal. |

## Cara menyusun kucing

1. Pakai koordinat lokal dengan titik nol di lantai di antara telapak. Ukur posisi panggul, leher, bahu, siku, pergelangan, genggaman, telinga dan pangkal ekor dari gambar acuan. Simpan per sudut depan, samping dan belakang. Cerminkan geometri samping sekali. Motif asimetris mengikuti sisi tubuh yang benar.
2. Hitung pose sekali per frame. Kaki mengikuti langkah, kepala mengikuti leher, dan tangan mengikuti siku. Saat duduk, tekuk kaki dan pindahkan panggul ke dudukan tanpa memperbesar tubuh. Tidur memakai orientasi tersendiri. Gunakan satu titik genggam untuk tangan dan gagang payung, serta satu garis sumbu hingga pusat kanopi. Periksa juga tangan dan cangkir di kafe.
3. Urutan dasar dari belakang ke depan ialah ekor dan lengan jauh, kaki, badan, kain badan, lengan dekat beserta manset, kepala dan aksesori. Tentukan pengecualian per pose untuk tudung, kerah, ekor, payung dan cangkir. Satukan siluet sebelum memberi garis putih agar sambungan tidak bergaris putih. Pertahankan kepala Oyen dari ikon dan periksa potret lobi.
4. Setiap pakaian mendefinisikan bentuk depan, samping, belakang, kerah, lengan, manset, kelim dan motif. Potong motif mengikuti bidang kain. Gunakan titik bahu dan siku yang sama untuk lengan biasa, minum, belanja dan payung. Pratinjau butik memakai pose tetap dengan warna netral. Buat ulang atlas ikon dari pola yang sama jika CSS tetap dipakai.
5. Simpan bagian statis secara terpisah. Batasi jumlah entri cache. Hindari kunci berbasis waktu atau seluruh kombinasi avatar, baju, aksesori dan cuaca. Uji batas gambar untuk telinga, tudung, ujung jubah dan payung.

## Cahaya dan kedalaman

Angka berikut merupakan titik awal untuk uji visual. Semua ukuran mengikuti skala dunia kecuali vignette yang mengikuti layar.

| Efek | Rancangan dan cara menilainya |
|---|---|
| Bayangan kontak | Ganti elips datar di kaki dengan gradasi pekat di tengah dan transparan di luar. Buat pita gelap yang memudar dari bawah atap warung, papan jembatan dan sepanjang tebing mengikuti kurva sungai. Saat duduk, pindahkan kontak ke kursi. |
| Bayangan arah | Gunakan satu vektor layar kanan bawah, misalnya 0,8 dan 0,6 dikali panjang sesuai tinggi objek. Mulai dengan opasitas 12%. Buat siluet pipih bertepi lembut dari pangkal objek sebelum pencerminan karakter. Pendek saat siang, panjang saat sore, redup saat mendung atau malam. |
| Kontur dan cahaya tepi | Pertahankan putih stiker pada siluet luar kucing. Tambahkan sapuan kuning persik tipis hanya pada sisi kiri atas atap dan tajuk yang menghadap cahaya sore. |
| Warna waktu | Gunakan jam kampung yang sama dengan jadwal NPC. Interpolasikan pagi kuning lembut, siang netral terang, sore jingga, malam biru tua. Pisahkan bobot pagi dan sore sambil menjaga pemakai lama dark dan warm. Terapkan warna sekali pada adegan, lindungi teks, kartu dan HUD. |
| Cahaya malam | Pasang pusat cahaya di masing-masing lampion dan bidang kaca warung. Gambar inti terang dan halo transparan dari sprite tersimpan setelah pewarnaan dunia. Sesuaikan dengan jam buka. Hindari lingkaran besar seragam di pusat bangunan. |
| Bahan tipis | Terangkan bagian daun muda yang menghadap matahari sore. Pada lampion, pertahankan rusuk dan pinggir kertas lebih gelap daripada bagian tengah. |

## Pemandangan yang sesuai map

- Ambil posisi dari `sites`, `worldPlots`, `worldRoads`, `worldStream` dan `worldBridges`. Pisahkan data statis yang dibutuhkan dari `mountWorld` supaya interior tidak menjalankan simulasi kedua. Sertakan koordinat pohon dan lampion yang benar-benar digunakan di luar.
- Catat titik bukaan, arah keluar dinding, lebar bidang pandang dan jarak untuk setiap pasangan lokasi dan jendela. Verifikasi orientasi terhadap pintu dan jalan. Jangan menyimpulkan arah dari posisi kiri atau kanan pada layar. Jika arah dinding belum ditentukan, catat pilihan artistik di log.
- Proyeksikan objek di depan bukaan, urutkan dari jauh ke dekat, abaikan bangunan sendiri dan tutup objek yang terhalang. Sebagai uji awal, jalan di dekat Warung berada pada y=40 dan di dekat Butik pada y=-325. Tampilkan jalan hanya bila arah bukaan memang menghadapnya. Jangan menambahkan sungai untuk mengisi ruang kosong.
- Simpan lapisan statis per bukaan dan perubahan map. Tambahkan waktu, cuaca dan cahaya secara dinamis. Potong pemandangan tepat di kaca, kemudian gambar pantulan kaca tipis, kisi, kain dan ambang. Korden punya batang, titik gantung, lipatan gelap terang, jahitan tepi dan bayangan di kusen. Pertahankan perilaku menutup malam. Gerakan kecil hanya pada ujung kain saat terbuka.
- Periksa Warung, Pos Ronda, Rumahku, Minimarket, Butik, Griya Perabot, Rumah Teman, Kafe, Kos Sore dan rumah di kavling yang aktif. Tandai lokasi tanpa bukaan. Untuk kaca luar yang memperlihatkan interior, gunakan siluet isi ruangan terkait, misalnya rak baju butik.

## Sungai dan detail situasional

1. Buat beberapa variasi tekstur tanah dan rumput sekali lewat generator berbiji tetap di `public/art.js` atau aset tile. Pilih berdasarkan koordinat dunia agar bintik tidak bergeser saat kamera bergerak.
2. Bentuk batas air dari kurva sungai dan lebar aktual. Balik sprite pagar jembatan dan lampion yang dekat air terhadap garis kontak, kompres vertikal, lalu pudarkan menurut jarak. Geser irisan horizontal dengan gelombang kecil yang berlanjut antarframe. Batasi seluruh pantulan ke air dan tutup dengan dek serta tepian. Periksa ketiga jembatan termasuk yang lebih lebar di tengah.
3. Pisahkan kilau arus memanjang, cincin tetes hujan yang melebar lalu hilang dan pantulan cahaya berwarna saat malam. Pertahankan keterbacaan pelampung dan tanda memancing. Gunakan waktu dan cuaca yang sama dengan `weather.js`.
4. Gerakkan dua lapis kabut transparan tipis mengikuti aliran pada pagi hari. Pudarkan menjelang siang. Tambahkan vignette ringan sebelum HUD. Saat gerak terbatas aktif, gunakan pantulan statis serta hentikan ayunan kain dan kabut.

## Verifikasi dan batas pekerjaan

- Uji layar 320 dan 390 piksel, lanskap 844 piksel serta desktop 1366 piksel. Periksa pada ukuran main normal dan pembesaran sambungan tubuh. Uji semua baju dalam empat arah, lalu pose ekstrem pada avatar terang, gelap dan Oyen. Uji pemain lain dengan baju berbeda.
- Jalankan pemeriksaan yang relevan satu per satu lewat Node setelah meninjau prasyarat skrip. Kandidat awal ialah `catalog-check.js`, `rain-check.js`, `cafe-check.js`, `room-layout-check.js`, `house-check.js`, `village-check.js` dan `fishing-check.js`. Tambahkan perbandingan gambar untuk hal yang tidak diuji skrip. Jangan menimpa bukti lama.
- Ukur waktu frame persentil ke-95 selama 30 detik setelah pemanasan dengan rute yang sama, terutama malam hujan dekat jembatan. Sasaran awal maksimal 33,3 ms pada HP uji dan kenaikan maksimal 10% dari acuan. Catat perangkat asli atau emulasi. Jika berat, kurangi resolusi pantulan dan frekuensi kabut terlebih dahulu.
- Pertahankan tabrakan, rute NPC, jam, peluang hujan, ekonomi, sinkronisasi dan progres pemain. Periksa `public/sw.js` bila aset atau modul baru ditambahkan. Jangan mengembalikan perubahan lokal milik pekerjaan lain.

## Log serah terima

Tambahkan entri setelah setiap tahap, setiap 30 menit bila tahap panjang, ketika terhambat dan sebelum pindah agen. Simpan hasil parsial meski tes belum lulus. Cantumkan tanggal, tahap, revisi dan file, hasil nyata, perintah dan bukti gambar, masalah tersisa serta satu tindakan pertama untuk penerus. Catat status terakhir di bagian visual `HANDOFF.md`.

### 30 Desember 2026 · Audit selesai · Berikutnya V0

- Acuan lokal `a2680c5` dengan banyak perubahan yang belum di-commit. Audit memakai isi folder kerja saat ini. Commit saja tidak cukup untuk mereproduksinya. Periksa kembali `git status --short` dan perubahan terbaru sebelum mengedit.
- Hanya `RENCANA-VISUAL.md` dan tautan di `HANDOFF.md` yang dibuat atau diperbarui untuk pekerjaan ini. Kode ditinjau secara statis. Belum ada pengujian visual, pengukuran performa, implementasi atau deploy.
- Langkah pertama setelah implementasi diminta adalah memeriksa `preview-scenes.mjs`, `rain-check.js` dan `cafe-check.js` untuk merekam acuan V0 tanpa mengubah jam atau cuaca produksi. Simpan bukti baru terpisah per tahap di `art-source/visual/`.

### 30 Desember 2026 · V0 selesai

node visual-review.mjs V0 --bench merekam sembilan ruangan, tiga jembatan, warung, karakter dan empat viewport di art-source/visual/V0. Chrome desktop, viewport 390 × 844, DPR 1, malam hujan 30 detik, median 16,7 ms dan p95 18,8 ms. Perlebar ruang payung pada lembar pose V1.

### 30 Desember 2026 · V1 selesai

public/actor.js memisahkan sendi, ekor, kaki, badan, lengan dan kain. node visual-review.mjs V1 menghasilkan art-source/visual/V1/cats.png dengan 64 kombinasi. Payung utuh. Lanjut V2 untuk variasi pola dan ikon.

### 30 Desember 2026 · V2 selesai

Pola dan ikon bersama di public/actor.js dan public/market.js. node visual-review.mjs V2 berhasil, lihat art-source/visual/V2/cats.png. catalog-check.js gagal mengakses loopback Chrome, ulang lewat perantara lokal di V7. Berikutnya V3.

### 30 Desember 2026 · V3 selesai

public/lighting.js menyimpan mask bayangan. public/world.js, actor.js dan furnish.js menerapkan bayangan kaki, perabot, bangunan, pohon, tepi air dan jembatan. node visual-review.mjs V3 berhasil. Lihat art-source/visual/V3/warung.png. V4 perlu menyelaraskan pusat lampion dengan gambar.

### 30 Desember 2026 · V4 selesai

public/stories.js memisahkan pagi dan sore. lighting.js, world.js dan interior.js menerapkan warna, kontur dan cahaya malam. node visual-review.mjs V4 berhasil. Lihat art-source/visual/V4/{morning,warung,dusk,open,night}.png. Tes katalog kini bisa memakai visual-loopback.mjs tetapi berhenti saat tombol keluar tersembunyi. V5 hubungkan pemandangan.

### 30 Desember 2026 · V5 selesai

public/geography.js berbagi koordinat antara world.js dan views.js. Arah bukaan merupakan keputusan artistik dalam bearings, bukan data lama. interior.js menyimpan lokasi asli sebelum indeks rumah dinormalkan. node visual-review.mjs V5 merekam 9 ruangan di art-source/visual/V5. Pos melihat butik dan Griya Perabot. Tidak ada interior kavling sawah tersendiri. node --import ./visual-loopback.mjs catalog-check.js lulus setelah tes berjalan ke pintu sebelum keluar. V6 fokus sungai.

### 30 Desember 2026 · V6 selesai

public/river.js, world.js, weather.js dan art.js menambahkan pantulan, lampion jembatan, riak, kabut, vignette dan tekstur. node visual-review.mjs V6 berhasil. Pada wet.png cahaya air melewati atap Kos Sore, perbaiki urutan gambar di V7. Tes node langsung dibatasi EACCES loopback.

### 30 Desember 2026 · V7 dalam pengujian

Pantulan dan kilau air dipindahkan sebelum objek dan balon obrolan sesudah pencahayaan. Cache remi-kucing-154 mencakup keempat modul baru. node --import ./visual-loopback.mjs --test lulus 126/126 melalui handler server di dalam proses, bukan pengujian jaringan. cafe-check.js dan room-layout-check.js lulus. Tunggu hasil rumah, memancing, hujan dan benchmark sebelum menutup tahap.

### 30 Desember 2026 · V7 selesai secara lokal

[Buka review.html](art-source/visual/review.html) bersama folder V0 sampai V7. Pilih tahap, pilih adegan, lalu geser batas kedua gambar jika tersedia. Galeri memakai gambar lokal. Jangan pisahkan HTML dari subfoldernya.

| Bukti | Hasil |
|---|---|
| [Pose](art-source/visual/V7/cats.png) dan [aksi](art-source/visual/V7/actions.png) | Delapan pakaian, empat arah, belanja, tidur, tangan saat minum dan payung. Lembar aksi mengisolasi lengan tanpa cangkir. Interaksi cangkir diuji di kafe. |
| [Sudut pandang map](art-source/visual/V7/map.png) | Panah menunjukkan orientasi artistik, bukan batas bidang pandang presisi. Data koordinat dan objek berasal dari map. Pemandangan disederhanakan dan tidak menyimulasikan NPC yang berjalan di luar. |
| [Malam di jembatan tengah](art-source/visual/V7/nightBridge80.png) | Lampion bergeser ke tiang di atas aliran. Pantulan kini berada di belakang atap Kos Sore. Cahaya lampion di air memakai pantulan pagar dan lampion jembatan yang digeser per irisan. |
| [Tes Node](art-source/visual/V7/tests.txt) | Lulus 126 dari 126. Koneksi loopback ditolak lingkungan ini sehingga pengujian memakai listener server asli dalam proses. Tidak menguji jaringan produksi. |
| [Acuan](art-source/visual/V0/benchmark.json) dan [hasil](art-source/visual/V7/benchmark.json) | Chrome desktop, DPR 1, viewport 390 × 844, kamera bergerak dekat jembatan tengah, 30 detik malam hujan. Median 16,7 ms pada kedua versi. P95 dari 18,8 menjadi 18,3 ms. Ini satu pengukuran per versi, belum mewakili HP fisik. |

Galeri berisi 71 pilihan yang sudah diuji pemuatan gambarnya pada lebar 390 piksel. Folder V7 memuat 32 PNG. Tes katalog, layanan kafe, tata letak ruangan, dua akun dan pakaian tamu, memancing serta hujan lulus. Skrip catalog-check.js kini menggerakkan pemain ke pintu setelah belanja. Aset baru sudah terdaftar pada cache. Saat verifikasi terakhir sw.js sudah bergerak dari 154 ke 155 bersama perubahan app.js di luar sesi visual. Jangan menimpa perubahan itu.

#### Menjalankan ulang dari folder proyek

- Gunakan perintah **node visual-review.mjs cek-baru --bench** untuk pengukuran dasar. Gunakan nama **V7-ulang** sebagai pengganti cek-baru untuk seluruh bukti tambahan. Pilih nama keluaran baru agar gambar acuan tetap utuh.
- Jalankan **node --import ./visual-loopback.mjs --test** jika loopback dibatasi. Untuk tes browser gunakan **node --import ./visual-loopback.mjs catalog-check.js** dan ganti nama tes dengan cafe-check.js, room-layout-check.js, house-check.js atau fishing-check.js. Jalankan **node rain-check.js** tersendiri. Adapter hanya dipakai untuk tes lokal.
- Acuan Git tetap a2680c5 dengan perubahan lokal lain. Empat modul baru di public ialah geography.js, lighting.js, river.js dan views.js. Sertakan keempatnya bersama perubahan actor.js, art.js, furnish.js, interior.js, market.js, stories.js, sw.js, weather.js dan world.js saat memindahkan implementasi. Jangan memasukkan alat tes atau galeri ke public.
- Agenda review berikutnya ialah memeriksa ukuran baju, keterbacaan malam dan kelancaran di HP fisik. Belum ada commit atau deploy dari sesi visual ini.
