# Rencana kerja dan serah terima Remi Kucing

## Penyelarasan visual 27 Desember 2026

Status lokal selesai, menunggu tinjauan pengguna sebelum deploy. Tidak ada perubahan produksi.

- Referensi gambar adalah meja kopi Kafe dan mesin jahit depan Butik. Sumber aktif art-source/fixtures.png (3 × 2) dan wardrobe.png (4 × 2) menggantikan sumber lama shop-walls.png dan outfits.png yang tetap diarsipkan. Jalankan `node build-atlas.cjs shop-walls.png outfits.png residents.png` dengan Sharp untuk membangun ulang tiga WebP. Jangan hapus kontur cokelat dari gambar baru. residents.png berisi properti kamar sehingga tepi putih dihapus saat build.
- Butik, Minimarket, Griya Kayu dan kamar Oyen memakai gambar latar baru. Warung menggunakan stoples yang sama di kedua rak. Akuarium memakai kontur gelap. Poster dan rak tidak bertumpuk pada render ruang teman. Akses normal Rumah Teman tetap melalui kode undangan.
- Karpet Pos Ronda digambar di interior.js. Karpet meja pertandingan terpisah dan tetap menggunakan rug.webp. Kurangi detail tekstur lewat art.js dan world.js. Balon dialog disesuaikan ke batas layar. Delapan ikon katalog menggunakan satu atlas. Pakaian saat dikenakan tetap digambar oleh actor.js.
- Verifikasi lokal 101 tes Node lulus dan 6 skrip Chrome lulus. Fixture tes tangkap memakai indikator tetap agar kartu sampah acak tidak menduplikasi kartu 6. Aturan mesin tidak berubah. Setelah koreksi akhir balon dialog, Node, katalog, jadwal dan render peta diulang. Pratinjau lokal final-rooms.png, final-homes.png, final-map.png, final-art.png dan preview-butik.png diabaikan Git.

## Pembaruan lokal 27 Desember 2026

- Pilihan pemain hanya **Standar Remi Ceki** dan **Custom** sesuai keputusan pengguna. Custom langsung membuka aturan khusus. Lima kombinasi lama tetap menjadi data uji mesin. Jangan menambahkannya ke menu. Tes rumah dan pertandingan memakai Custom 300 poin dengan keruk bebas.
- Garis putih hanya untuk karakter pemain dan NPC. Furnitur yang digambar lewat canvas memakai kontur cokelat. Kedua kaki TV masuk ke permukaan meja. Tes piksel di sticker-check.js memeriksa kedua sambungan tanpa perlu koneksi YouTube.
- Ada bayangan kursi dan meja, uap kopi, perubahan cahaya jendela, gerakan duduk dan berdiri, petunjuk objek terdekat, sapaan warga, serta penanda giliran dan kartu pilihan. Saldo membuka kantong, tas membuka slot, statistik ada di profil.
- Toko tutup menawarkan tunggu hingga buka. Pindah jadwal memperingatkan misi yang akan kedaluwarsa. Jam pribadi tetap bawaan agar progres lama terjaga. Jam bersama bersifat opsional dari jurnal, memakai waktu server dari operasi online pada Node dan Worker. Menunggu kembali ke jam pribadi. Pergantian jam tidak menyinkronkan inventaris atau progres misi antarperangkat.
- Cache lokal remi-kucing-80. Folder public turun dari 25,03 MB menjadi sekitar 12,62 MB. WebP dan font diambil dari cache, sedangkan JS, CSS, SVG dan halaman utama memeriksa jaringan terlebih dahulu. API tidak masuk cache. PNG asli disimpan di art-source, termasuk backs.png lama yang tidak lagi dipakai. Jalankan node build-atlas.cjs dengan sharp tersedia jika sumber berubah. Build memeriksa setiap piksel tampak setelah penghapusan tepi dan konversi lossless. WebP hasil build harus ikut Git. Runtime tidak perlu sharp.
- Jadwal operasional **aktif**. open-shops.js hanya memodifikasi respons modul untuk halaman Chrome tes. Setelah konteks ditutup tidak ada perubahan pada game. schedule-check.js menjalankan Chrome baru tanpa intersepsi dan menguji jam 08.00, menunggu Butik buka 09.00, masuk katalog dan cache aset.
- Perubahan ini lokal. Informasi deployment di bawah adalah riwayat sesi sebelumnya.

## Mulai di sini

- Cabang main, basis lokal 29b95ae. Perubahan Antigravity, perbaikan berikutnya dan aset baru bercampur di working tree. Periksa git status -sb dan git diff sebelum mengedit. Jangan menimpa perubahan pengguna. Gambar sumber yang dipakai game ada di public, termasuk file baru yang belum dilacak Git.
- Pengguna menyebut versi terdahulu sudah di GitHub dan Cloudflare Workers. Konfigurasi domain ada di wrangler.jsonc. Versi terdahulu pernah di-deploy ke Cloudflare Workers (`remi.bagasdharma.my.id`, Version ID `079b6b02-7e07-4d51-a5e6-198e7aea7e0b`, cache `remi-kucing-67`). Belum ada git commit atau push dari sesi ini.
- Tujuan visual pengguna ialah stiker sederhana yang serasi dengan kucing. Pakai garis cokelat, warna rata, satu lapis bayangan, tepi putih hanya pada karakter. Hindari tekstur mewah dan detail kecil. Buat aset terpisah bila objek bisa disentuh. Kursi kafe harus tampak samping dan menghadap meja.
- Setelah mengerjakan satu bagian, ubah status dan tulis hasil uji di dokumen ini. Perbarui README untuk perubahan yang terlihat pemain. PRD, SPESIFIKASI dan AUDIT-REMI adalah catatan rancangan sebelumnya.

## Urutan kerja

| Status | Pekerjaan | Bukti atau kriteria selesai |
|---|---|---|
| Selesai lokal | Ruang dan minigame | public/stickers.js memotong atlas shops, goods, home dan residents. Perabot interaktif dirender di interior.js dan furnish.js. |
| Selesai lokal | Duduk di kafe dan sofa | Kursi terpisah dalam chair.webp, posisi kaki memakai koordinat dudukan. Tes pindah sisi, berdiri dan ketuk sofa ada di sticker-check.js. |
| Selesai lokal | Warga | Kos Sore berbagi lokasi nomor 6 dengan akses undangan. Empat kamar memakai jadwal stories.js. Misi Mochi menggunakan dua catnip. |
| Selesai lokal | Kartu dan karakter | Delapan avatar, aksesori, lemari, punggung sederhana untuk indeks 0–2, motif terbatas 3–4. Ubah build-deck.js lalu jalankan node build-deck.js untuk membuat ulang SVG. |
| Selesai lokal | Dokumentasi pemain | README memuat kendali, ekonomi dan aturan. Tiga dokumen historis menautkan panduan dan catatan ini. |
| Selesai lokal | Kantong dan lemari di rumah online | Pemilik dan tamu dapat membuka lemari. Tamu tidak memperoleh menu perabot. server.test.js menguji penyimpanan profil, perubahan pakaian dan penolakan perubahan rumah oleh tamu. |
| Selesai lokal | Kerapian layar kecil | house-check.js menguji 320 × 568, 390 × 844 dan 844 × 390. Dialog dibuka dari atas. Kantong menampilkan kipas tiga kartu. Lemari hanya menampilkan pakaian milik pemain kecuali di Butik. |
| Selesai lokal | Meja | Karpet merah di lantai kayu untuk meja umum dan privat. Desktop menempatkan turunan tepat di bawah lawan. Di bawah 960 px atau tinggi maksimal 560 px, tombol Turunan membuka rincian semua pemain. Pertahankan satu baris avatar dengan jumlah kartu di kanan atas foto dalam kedua orientasi. Turunkan dan Buang memakai dua kolom sama lebar atau dua baris sama tinggi saat mendatar. Ceki menggantikan Buang di posisi yang sama. CSS ada di bagian Lesehan pada public/woven.css. Tungguan mengikuti maxHand saat Ngebom aktif. |
| Selesai lokal | Butik dan rumah | Pertahankan indeks baju 0 sampai 4 untuk profil lama. public/outfits.webp untuk katalog, public/actor.js untuk tiga arah avatar. Cocokkan contoh bahan di market.js dengan interior.js. |
| Selesai lokal | Penonton, pemulihan sesi & TV | `server.js` dan `worker.js` mengizinkan tamu masuk rumah privat saat ronde berlangsung (hingga `MAX_HOUSE_GUESTS`) untuk menonton tanpa membuka kartu tangan. `worker.js` menandai `dirty` saat `outfit`/`accessory` berubah di `poll`. `public/app.js` menjaga interval poll penonton (900 ms) dan mencegah render ulang berlebih. `public/activities.js` menambahkan `referrerpolicy="strict-origin-when-cross-origin"` dan `allowfullscreen` pada iframe YouTube. Cache `public/sw.js` dinaikkan ke `remi-kucing-80` dan dicocokkan oleh `polish.test.js`. |
| Selesai lokal | Uji pertandingan & avatar jarak jauh | `match-check.js` menguji penonton masuk tengah ronde, reload pemulihan sesi host, 1 ronde penuh sampai akhir, dan lanjut ke ronde 2. `house-check.js` memverifikasi perbedaan piksel avatar jarak jauh pada kanvas host untuk 5 baju (`0–4`) dan 3 aksesori (`0–2`). `multiplayer.test.js` menambah uji Worker `fetch` + D1 memori (`schema.sql`), penonton tengah ronde, giliran habis, bot saat idle > 60 detik, dan ronde berikutnya lintas restart `LobbyDO`. |
| Riwayat produksi sebelumnya | Cloudflare Workers | Deploy via `npx wrangler deploy` (11 aset diperbarui, total upload 53.74 KiB / gzip 14.81 KiB) ke `remi.bagasdharma.my.id` (Version ID `079b6b02-7e07-4d51-a5e6-198e7aea7e0b`). Termasuk NPC baju beda & tag nama jarak dekat, YouTube langsung di layar TV, foto profil bulat full muka, sistem tas & kapasitas, harga perabot/kartu naik, dan estimasi skor meja di samping kanan. Uji baca-saja lulus: `GET /sw.js` HTTP 200 (`remi-kucing-67`), `POST /api {"op":"online"}` HTTP 200 (`{"online":1,"invites":[]}`). |
| Belum diverifikasi | Ponsel fisik & YouTube nyata | Pemutaran YouTube nyata pada browser online, perilaku D1 tulis/baca produksi (tidak ditulis saat verifikasi), serta uji perangkat ponsel fisik. |

## Pekerjaan berikut untuk agen penerus

1. Uji satu pertandingan penuh di **ponsel fisik** (sentuhan, orientasi, performa, koneksi terputus nyata, dan pemutaran video YouTube yang mengizinkan penyematan). Sisi simulasi lokal (penonton tengah ronde, reload pemulihan sesi, giliran habis, bot saat idle, ronde berikutnya) sudah lulus lewat `match-check.js` dan `multiplayer.test.js`.
2. Uji penyimpanan dan pemulihan sesi di **lingkungan staging/pengujian Cloudflare Worker + D1 tersendiri**. Hindari menulis ke data pemain produksi saat pengujian.
3. Sebelum merilis, sertakan art-source dan build-atlas.cjs di repositori, periksa `git status -sb` dan pastikan seluruh aset `public` baru, `public/_headers`, `public/sw.js`, skrip uji (`sticker-check.js`, `house-check.js`, `match-check.js`, `table-check.js`, `catalog-check.js`, `schedule-check.js`, `open-shops.js`, `multiplayer.test.js`, `polish.test.js`), dan dokumentasi ikut dalam perubahan. Publikasi/push/deploy belum diminta pada tahap ini.

## Peta kode

- public/app.js mengatur profil, dialog, transisi lokasi dan sesi. Pertahankan identitas objek user karena activities dan stories menyimpan referensinya.
- public/world.js mengatur peta. public/interior.js menangani navigasi, urutan gambar dan area sentuh. Pertahankan urutan lokasi yang dipakai stories.js dan app.js.
- public/market.js berisi harga, syarat dan hadiah. public/activities.js mengatur pembelian, TV dan kantong. public/minigames.js menangani permainan toko dan kebun.
- public/game.js adalah mesin bersama. public/table.js mengatur tampilan. Jangan mengubah aturan dasar berdasarkan spesifikasi lama tanpa memeriksa game.test.js.
- server.js melayani pengembangan lokal. worker.js memiliki implementasi API tersendiri. Sesuaikan kedua sisi bila mengubah profil, anggota atau pesan ruangan. public/sw.js mengatur cache aset.

## Verifikasi

Jalankan dari root repo dengan Node 24. Sesudah npm ci, jalankan `node --test`, `node sticker-check.js`, `node house-check.js`, `node match-check.js`, `node table-check.js`, `node catalog-check.js` dan `node schedule-check.js`. Keenam skrip Chrome memakai server lokal port acak yang ditutup saat selesai. Jangan memakai akun produksi. Tes menyimulasikan tautan YouTube dan memblokir permintaan ke pemutar eksternal.

Hasil lokal pada 27 Desember 2026 — **101 tes Node lulus** dan **6 skrip Chrome lulus**. Chrome lulus untuk pendaftaran, aksesori, motif, pembukaan minigame, 5 format URL YouTube simulasi (`referrerPolicy` & `allowFullscreen`, penolakan `http://`), kursi, sofa, peta, Kos Sore, penonton tengah ronde, reload pemulihan sesi, 1 ronde penuh sampai ronde 2, meja 2/5/8 pemain di 5 viewport, katalog butik/bahan rumah, serta verifikasi piksel avatar jarak jauh untuk 5 baju (`0–4`) dan 3 aksesori (`0–2`). Pratinjau lokal preview-7.png, preview-2.png, preview-6.png dibuat ulang oleh skrip. Pratinjau tidak termasuk aset runtime.

- `polish.test.js` membandingkan target, buka, keruk dan skor kelima preset, melarang emoji generik di `public/` + `server.js` + `worker.js`, dan memastikan seluruh aset runtime di `public/` masuk daftar cache `public/sw.js` (`remi-kucing-64`).
- `multiplayer.test.js` menjalankan tiap preset pada HTTP Node dan `LobbyDO` lokal dengan SQLite memori (termasuk versi usang, privasi kartu, penonton masuk tengah ronde, giliran habis, bot saat terputus, ronde berikutnya, pemulihan penampilan `outfit`/`accessory`, serta `worker.fetch` + D1 memori memakai `schema.sql`). Alarm disimulasikan.
- `match-check.js` membuka 3 konteks Chrome (`TuanMatch`, `TamuMatch`, `Penonton`) pada server lokal: penonton bergabung saat ronde berjalan lalu keluar dari mode nonton, host reload untuk pemulihan sesi, keduanya bermain hingga ronde berakhir, lalu lanjut ke ronde 2.
- `table-check.js` memeriksa Standar dan Custom serta 15 kombinasi untuk 2, 5 dan 8 pemain di 320 × 568, 390 × 844, 844 × 390, 768 × 1024 dan 1366 × 768. Cek pilihan bekal saat rotasi, skor, dialog turunan dan posisi aksi setelah keruk panjang. Jalankan dengan REMI_PREVIEW=1 untuk menyimpan table-8-1366.png, table-8-390.png, table-ceki-390.png dan table-ceki-844.png. Uji mencakup transisi Buang ke Ceki, posisi lencana avatar, pusat elemen ikon dan angka (toleransi 1 px), serta kesamaan ukuran tombol aksi.
- `catalog-check.js` mencoba delapan baju, membeli Pelaut dan mengganti cat, lantai serta karpet. REMI_PREVIEW juga mengaktifkan tangkapan layar katalog dan meja.

Uji rumah membuka dua konteks Chrome dengan akun lokal berbeda. Tes memeriksa lebar kontainer, batas tombol, posisi gulir awal, aksesori tamu di respons polling pemilik, serta perbedaan piksel avatar tamu di kanvas host untuk 5 baju (`0–4`) dan 3 aksesori (`0–2`). Kedua akun lalu bergantian menarik dan membuang kartu di meja privat Custom. Untuk menyimpan pratinjau 320 × 568 di PowerShell, jalankan perintah berikut.

~~~powershell
$env:REMI_PREVIEW='1'
node house-check.js
Remove-Item Env:REMI_PREVIEW
~~~

Berkas preview-host.png, preview-tamu.png, preview-kos.png, preview-kantong.png dan preview-lemari.png berada di root lokal dan diabaikan Git. Pada pemeriksaan visual sebelumnya posisi gulir lama memotong kepala kucing. Tes kini memeriksa scrollTop dan pratinjau ulang memperlihatkan kucing utuh.
