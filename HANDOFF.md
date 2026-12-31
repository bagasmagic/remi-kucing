# Remi Kucing · Serah terima pengembangan

## Mulai di sini · 30 Desember 2026

| Lingkungan | Status saat diperiksa | Langkah verifikasi |
|---|---|---|
| Lokal | Cache `remi-kucing-159` mencakup pratinjau empat arah dan perubahan tampilan meja dari sesi lain. | Baca [sw.js](public/sw.js) dan jalankan tes di bawah. |
| Produksi | Rilis terakhir yang tercatat memakai cache 157 dan versi `63021dbe-9720-463b-bb55-47ac5612fcdb`. Status live belum diperiksa ulang dalam sesi dokumentasi. | Bandingkan [sw.js produksi](https://remi.bagasdharma.my.id/sw.js) dan versi aktif Worker dengan catatan rilis. |
| Git | HEAD `a2680c5` saat pemeriksaan. Banyak modul dan aset belum dilacak. | Jalankan `git status --short` dan `git diff --stat` sebelum mengedit. |

**Jika pindah mesin**, salinan dari commit saja belum cukup. Sertakan dependensi yang masih bertanda `??` seperti `public/rivals.js`, `public/weather.js`, `levels.test.js` dan `visual-loopback.mjs`. Periksa perubahan sesi lain sebelum menyalin atau merilis proyek. Simpan galeri pengujian di luar `public/`.

Baca [panduan pemain](README.md), [instruksi proyek](AGENTS.md) dan [log visual V0–V7](RENCANA-VISUAL.md). [Rencana turnamen](RENCANA-TURNAMEN.md) masih berupa rancangan. Level aktif memakai jumlah ronde selesai hingga level 10. Sistem 50 level berbasis XP masih berupa usulan.

## Verifikasi lokal terakhir

Gunakan Node.js 24 dari akar proyek. Jalankan `npm ci` jika dependensi belum tersedia. Tes browser membutuhkan Chrome.

| Perintah | Hasil sesi dokumentasi |
|---|---|
| `node --test` | Saat kode masih berubah, 111 tes lulus, 14 gagal saat `fetch` dan satu gagal memeriksa tanda baca di `activities.js`. Akses langsung ke 127.0.0.1 menghasilkan `EACCES`. |
| `node --import ./visual-loopback.mjs --test` | 126/126 lulus setelah perubahan lokal. Adapter menjalankan permintaan di dalam proses sehingga koneksi HTTP nyata belum teruji. |
| `node --import ./visual-loopback.mjs catalog-check.js` | Lulus di Chrome untuk Butik dan rumah. Mencakup empat arah, usapan, tombol, keyboard, delapan pratinjau baju, pembelian dan tiga bahan rumah. |

## Pratinjau empat arah di Butik dan Lemari · 30 Desember 2026

Perubahan lokal di public/activities.js dan public/woven.css. Panah dan usapan horizontal memutar tampilan tanpa menyimpan pilihan. Baju yang belum dimiliki bisa dicoba di rumah, pembelian tetap di Butik. Lihat [Butik](art-source/visual/butik/butik-390.png) dan [Lemari](art-source/visual/butik/rumah-390.png). Perintah node --import ./visual-loopback.mjs catalog-check.js lulus untuk rotasi, sentuhan, saldo dan pembelian. Seluruh 126 tes Node lulus. Cache lokal 159 juga mencakup pekerjaan tampilan meja terpisah. Sesi ini belum melakukan deploy.

## Pekerjaan berikut untuk agen penerus

1. Periksa status rilis pratinjau empat arah. Di HP, coba Butik dan lemari rumah dalam dua orientasi. Pastikan arah bertahan saat ganti pilihan dan rotasi tidak mengubah saldo, kepemilikan atau baju yang dipakai.
2. Uji satu pertandingan penuh di **ponsel fisik** (sentuhan, orientasi, performa, koneksi terputus nyata, dan pemutaran video YouTube yang mengizinkan penyematan). Sisi simulasi lokal (penonton tengah ronde, reload pemulihan sesi, giliran habis, bot saat idle, ronde berikutnya) sudah lulus lewat `match-check.js` dan `multiplayer.test.js`.
3. Uji penyimpanan dan pemulihan sesi di **lingkungan staging/pengujian Cloudflare Worker + D1 tersendiri**. Hindari menulis ke data pemain produksi saat pengujian.
4. Untuk rilis selanjutnya, pastikan aset sumber, WebP, skrip build, tes, dokumentasi dan versi cache sesuai sebelum deploy.

## Peta kode

- public/app.js mengatur profil, dialog, transisi lokasi dan sesi. Pertahankan identitas objek user karena activities dan stories menyimpan referensinya.
- public/world.js mengatur peta. public/interior.js menangani navigasi, urutan gambar dan area sentuh. Pertahankan urutan lokasi yang dipakai stories.js dan app.js.
- public/market.js berisi harga, syarat dan hadiah. public/activities.js mengatur pembelian, TV dan kantong. public/minigames.js menangani permainan toko dan kebun.
- public/game.js adalah mesin bersama. public/table.js mengatur tampilan. Jangan mengubah aturan dasar berdasarkan spesifikasi lama tanpa memeriksa game.test.js.
- server.js melayani pengembangan lokal. worker.js memiliki implementasi API tersendiri. Sesuaikan kedua sisi bila mengubah profil, anggota atau pesan ruangan. public/sw.js mengatur cache aset.

| Area | Berkas utama di `public/` | Tes di akar proyek |
|---|---|---|
| Pratinjau dan ikon pakaian | `activities.js`, `actor.js`, `market.js`, `woven.css` | `catalog-check.js` |
| Pos Ronda, level dan lawan | `app.js`, `rivals.js`, `challenges.js`, `rewards.js` | `ronda-check.js`, `levels.test.js`, `rivals.test.js` |
| Jadwal, obrolan dan kafe | `stories.js`, `cafe.js`, `interior.js` | `stories.test.js`, `cafe-check.js` |
| Cuaca, jendela dan sungai | `weather.js`, `lighting.js`, `geography.js`, `views.js`, `river.js` | `rain-check.js`, `visual-review.mjs` |
| Rumah dan meja online | `app.js`, `table.js`, `game.js`, serta `server.js` dan `worker.js` di akar | `server.test.js`, `multiplayer.test.js`, `house-check.js`, `match-check.js` |

Setelah setiap tahap, perbarui ringkasan di atas dengan tanggal, perubahan, hasil tes dan hal yang belum diuji. Catat versi Worker dan cache produksi setelah rilis terverifikasi. Perbarui README jika cara bermain berubah.

## Arsip rilis dan pemeriksaan terdahulu

Nomor cache, daftar aset dan hasil tes berikut berlaku pada saat masing-masing catatan dibuat.

## Produksi 30 Desember 2026 · Cache 157

[Remi Kucing](https://remi.bagasdharma.my.id/) memakai versi 63021dbe-9720-463b-bb55-47ac5612fcdb untuk 100% trafik. Deployment ea9051c3-5861-4325-8a87-f81380945f8c menggantikan ed6f4d8f-3046-4488-ae11-56abaad90b80. Empat aset berubah untuk pakaian butik dan Galeri Kartu di sisi kanan rumah. Dry run dan 126 tes lokal lulus. Halaman awal tampil pada viewport 390 × 844. sw.js menampilkan cache 157 setelah muat ulang. Belum masuk ke akun produksi atau menguji HP fisik.

## Pakaian butik · 30 Desember 2026

Revisi setelah V7 di public/actor.js sudah tayang pada cache remi-kucing-157. [Ikon dan tiga sudut pakaian](art-source/visual/butik/pakaian.png) dibandingkan dengan [versi lama](art-source/visual/butik/awal.png). [Pose berjalan, duduk dan berpayung](art-source/visual/V2-butik/cats.png). Jalankan node outfit-review.mjs untuk merekam ulang. Katalog dan pembelian lulus lewat node --import ./visual-loopback.mjs catalog-check.js. Art Bible edisi 01 masih memakai referensi V7.

## Art Bible edisi 01 — 30 Desember 2026

[Panduan visual](art-source/bible/Remi-Kucing.pdf) dan [sumber halaman](art-source/bible/book.html) memakai referensi V7. Jalankan `node art-source/bible/build.mjs` dari akar proyek dengan Chrome dan dependensi proyek terpasang untuk membuat ulang PDF, atlas.json dan empat PNG karakter. Ekspor memeriksa 128 sel agar tidak kosong atau menyentuh tepi. Ilustrasi Senja.png dan enam SVG adalah aset sumber terpisah. Kostum resmi mengikuti stories.js. Aset masih di art-source, belum dipasang atau dirilis.

## Visual kampung dan pakaian · 30 Desember 2026

[Rencana dan log serah terima visual](RENCANA-VISUAL.md). V0 sampai V7 sudah tayang di [Remi Kucing](https://remi.bagasdharma.my.id/). [Buka galeri perbandingan](art-source/visual/review.html). Lihat catatan V7 terakhir untuk hasil uji, cara menjalankan ulang dan batas pengujian.

## Produksi 30 Desember 2026

Worker remi-kucing aktif 100% pada versi ed6f4d8f-3046-4488-ae11-56abaad90b80, deployment 491adb8b-342a-461b-88e3-383682b5f5a0. Versi sebelumnya 7ac376bc-adb3-458a-85e3-a67f41461e34. Cloudflare menerima 14 aset baru atau berubah dan memakai kembali 100 aset. Binding DB, ASSETS dan LOBBY tetap aktif. Halaman pembuka tampil pada viewport 390 x 844. Cache produksi remi-kucing-155. Belum diuji pada perangkat fisik atau masuk ke akun produksi.

## Produksi 27 Desember 2026

- [Game live](https://remi.bagasdharma.my.id/) memakai [commit 5b01113](https://github.com/bagasmagic/remi-kucing/commit/5b01113) dari main. Worker remi-kucing, Version ID c7721d13-e83f-45f5-9888-ca7f8c39b92e, cache remi-kucing-80.
- 101 tes Node dan dry run lulus sebelum deploy. Wrangler 4.177.0 mengunggah 28 aset dan memakai kembali 14. Binding LOBBY, DB dan ASSETS tetap aktif.
- Chrome baru 390 × 844 menampilkan formulir masuk, HTTP 200, service worker aktif. Seluruh 42 file publik identik byte demi byte dengan rilis lokal. POST /api operasi online memberi HTTP 200 dengan online dan serverTime numerik.
- Pengecekan produksi tanpa login atau pertandingan. Ponsel fisik, video YouTube nyata dan uji tulis D1 staging masih terpisah. Commit setelah rilis hanya memperbarui handoff.

## Penyelarasan visual 27 Desember 2026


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

## Riwayat implementasi

- Tujuan visual pengguna ialah stiker sederhana yang serasi dengan kucing. Pakai garis cokelat, warna rata, satu lapis bayangan, tepi putih hanya pada karakter. Hindari tekstur mewah dan detail kecil. Buat aset terpisah bila objek bisa disentuh. Kursi kafe harus tampak samping dan menghadap meja.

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

## Riwayat verifikasi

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
