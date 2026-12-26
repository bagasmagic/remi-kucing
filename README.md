# Remi Kucing · Kampung Sore

Klik dua kali **Main Remi Kucing.cmd** di Windows. Node.js 24 sudah tersedia di komputer pengembangan. Game tidak membutuhkan instalasi paket tambahan untuk dimainkan. Alternatifnya, jalankan `node server.js` dan buka [meja lokal](http://localhost:4173).

## Main lewat internet

1. Di Windows dengan Node.js 24 dan cloudflared di PATH, klik dua kali **Main Online Cloudflare.cmd**. Alternatifnya jalankan `node live.js`.
2. Buka alamat HTTPS berakhiran trycloudflare.com yang muncul di terminal. Buat meja dari alamat ini. Sesi ini punya server tersendiri dan profil browser terpisah dari localhost.
3. Pilih peta, Rumahku, Duduk di karpet, Buat meja privat. Sesuaikan jumlah orang termasuk dirimu. Setelah meja dibuat, tekan Salin lalu bagikan tautan secara pribadi.
4. Teman membuka tautan dan memilih Gabung meja. Semua tekan Duduk, lalu tuan rumah tekan Mulai.
5. Jaga komputer tetap menyala. Ctrl+C menghentikan akses dan menghapus sesi meja dari memori. Alamat berikutnya bisa berubah. Siapa pun dengan tautan bisa membuka game. Gunakan hanya untuk uji coba bersama orang tepercaya.

[Panduan Quick Tunnels](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/). Untuk hosting dengan alamat tetap, gunakan satu instans [Render Web Service](https://render.com/docs/web-services) dengan build `npm ci --omit=dev` dan start `npm start`. Restart server menghilangkan meja aktif.

## Bermain

- Ketuk nama di tabel akhir ronde untuk melihat kombinasi, potongan tiap kartu sisa, bonus, dan denda pemain. Ketuk lagi untuk menutup rinciannya.

- Ketuk angka skor di kiri atas meja untuk melihat klasemen. Skor total dihitung saat ronde selesai.
- Jika satu kartu masuk melengkapi Seri alami, Joker boleh dipakai untuk kelompok berikutnya saat tutup. Contohnya 6♥ 7♥ J♥ K♥ J♠ J♣ 3♥ dengan K sebagai Joker menunggu 5♥ atau 8♥.

- Ketuk nama pemain untuk mengganti nama dan memilih satu dari lima kucing. Ketuk titik tujuan, seret di permukaan kampung untuk berjalan, atau pakai WASD dan tombol panah. Kamera mengikuti karakter. Ketuk bangunan, gunakan tombol peta, atau tekan E di dekat pintu untuk masuk. Di dalam pilih objek, tombol aktivitas, atau tekan E di dekat objek.
- Kampung utama dan NPC berjalan lokal. Tombol Main remi membawa kucing ke dalam Pos Ronda. Ketuk karpet atau Duduk & main untuk membuka daftar permainan bot dan meja publik.
- Di Rumahku pilih Duduk di karpet, buat meja privat berisi 2–5 pemain termasuk tuan rumah, lalu salin kode atau tautannya. Tamu bisa masuk ke Rumah Teman dari peta, pilih Kode undangan, masukkan kode lalu tekan Enter. Tautan undangan juga membuka Rumah Teman. Tamu melihat kucing, pakaian dan perabot tuan rumah. Semua orang perlu duduk agar tuan rumah bisa memulai. Tekan Berdiri untuk kembali berjalan.
- Gunakan Salin undangan saat teman tersambung ke Wi-Fi yang sama. Biarkan jendela server tetap berjalan. Jika perangkat tidak bisa terhubung, cek apakah jaringan mengizinkan komunikasi antarperangkat dan Node.js diizinkan pada jaringan privat. Jangan membuka port ke internet.
- Geser kartu ke kiri atau kanan dengan mouse atau sentuhan, termasuk sebelum mengambil kartu. Urutan dipertahankan saat mendapat kartu baru. Tombol Urutkan bergantian antara urutan angka dan kembang.
- Ambil dari dek atau pilih kartu bekal di tangan lalu ketuk sampah yang terbuka. Saat mengeruk, lihat jumlah sisa sebelum konfirmasi. Turun otomatis memilih kombinasi. Untuk memilih sendiri setelah ambil dek, ketuk beberapa kartu lalu Turunkan pilihan. Ketuk satu kartu lalu Buang. Bisa juga langsung seret satu kartu ke tumpukan sampah sampai muncul tanda Buang di sini lalu lepaskan. Ketuk ulang untuk membatalkan pilihan.
- Pilihan awal untuk 3–5 pemain adalah dua dek. Untuk dua pemain, satu dek. Pemilik meja tetap bebas memilih. Tempo awal bot adalah Santai. Pilihan Per langkah hanya menjalankan satu aksi bot setiap kali kamu menekan Lanjut. Normal dan Cepat juga tersedia. Saat offline, membuka bantuan atau berpindah tab menghentikan timer dan bot sementara. Satu giliran penuh berlangsung maksimal 75 detik. Saat waktu habis bot menyelesaikan langkah yang tersisa termasuk Ceki. Waktu online dikendalikan server.

## Jam kampung dan cerita warga

Tekan **E** untuk berinteraksi dengan objek terdekat. Di luar ruangan, nama aksi muncul di atas deretan tombol bawah. Tekan jam untuk melihat jadwal dan pilih **Temui** agar kucing berjalan ke warga tersebut. **Tunggu** memajukan jam menuju sif berikutnya setelah konfirmasi.

Satu menit kampung setara satu detik nyata. Satu hari berlangsung 24 menit nyata. Jam misi tetap berjalan ketika dialog terbuka atau browser ditutup. Terima misi lalu kembali ke warga yang sama sebelum sif berakhir. Melewati batas waktu berarti perlu menerima misi lagi pada sif berikutnya. Setiap hadiah bisa diklaim sekali per sif.

| Warga | Jam kampung | Misi | Koin tambahan |
|---|---|---|---:|
| Mochi | 06.00–12.00 | Serahkan dua jeruk untuk resep ibunya | 38 |
| Oyen | 10.00–17.00 | Selesaikan satu pesanan kain di Butik Pita | 25 |
| Cimol | 15.00–21.00 | Selesaikan tantangan ingatan di Minimarket | 30 |
| Boba | 18.00–06.00 | Selesaikan satu ronde remi saat ronda | 35 |

Siklus siang dan malam serta jadwal warga berjalan di perangkat masing-masing. Penghitung giliran remi terpisah dari jam kampung.

## Koin dan koleksi

Mulai dengan 25 koin. Tidak ada pembelian uang asli. Ketuk saldo untuk melihat isi kantong dan mengganti pakaian atau motif yang sudah dimiliki.

| Lokasi | Aktivitas | Koin |
|---|---|---:|
| Kebun → Warung | Petik buah bertanda jeruk dan jual | 12 per buah |
| Warung | Ingat urutan pesanan minuman | 22 |
| Minimarket | Cocokkan kartu di tantangan Cimol | 22 |
| Butik Pita | Pilah kain sesuai warna | 25 |
| Griya Kayu | Urutkan peti dari yang teringan | 30 |
| Pos atau rumah | Selesaikan ronde | 15, tambah 15 jika menang |
| Rumahku | Klaim koleksi tiga perabot | 60 sekali |

Pohon berbuah lagi setelah 65 detik. Tantangan toko tersedia lagi 45 detik setelah berhasil. Pemain dapat membeli pakaian di Butik Pita, perabot yang otomatis dipasang di Griya Kayu, dan motif kartu di Pos Ronda atau Minimarket. Punggung kartu hanya berubah untuk perangkat sendiri. Saldo, barang, pilihan karakter dan permainan bot tersimpan di browser. Hapus data situs akan menghapus progres. Memulai pertandingan bot baru menggantikan pertandingan lokal sebelumnya.

## Tangan dan tumpukan kartu

Saat kartu melebihi lebar layar, gunakan tombol kiri dan kanan, roda mouse atau usap mendatar. Untuk memindah kartu pada layar sentuh saat tangan penuh, tahan sebentar sebelum menggeser. Tarik kartu ke atas ke arah sampah untuk langsung membuangnya. Nilai dan kembang tetap terlihat pada sisi tiap kartu yang ditumpuk.

## Aturan versi lokal

1. Tujuh kartu per pemain. Setiap dek berisi 52 kartu. Setelah membagikan tujuh kartu secara bergiliran, bukaan pertama selain As menandai peringkat Joker dan menjadi dasar tumpukan yang terkunci. Joker yang dibuang mengunci semua kartu sampai dan termasuk dirinya.
2. Seri minimal tiga kartu sekembang. Angka 2–10 terpisah dari J–Q–K. Tris tiga kartu memerlukan kembang berbeda. Dalam dua dek, empat kartu senilai boleh mengulang kembang, termasuk dua pasang dari dua kembang. Setiap kartu fisik hanya boleh dipakai sekali. As hanya dengan As (boleh memakai Joker setelah Seri pertama). Empat As tidak menjadi Seri pertama. Setiap pemain wajib membuka dengan Seri alami sebelum menurunkan Tris, termasuk saat mengambil dari dek. Seri dan Tris boleh turun berurutan pada giliran yang sama. Setelah itu boleh satu Joker per kombinasi, senilai kartu pengganti. K dan Q sekembang dapat memakai Joker sebagai J setelah Seri pembuka. Joker di tangan yang tersisa bernilai minus 25.
3. Rel menyambung ujung urutan. Makan tengah mengisi celah. Sebelum dasar, makan Seri harus didukung dua kartu berurutan di tangan. Kombinasi yang sudah turun di meja tidak boleh ditambah kartu lagi; penambahan hanya bisa dilakukan saat kartu masih di tangan.
4. Saat keruk, ambil sasaran dan semua kartu di atasnya. Hanya kombinasi sasaran yang turun otomatis. Bekal untuk membuktikan sasaran harus sudah ada di tangan sebelum keruk. Kamu boleh menurunkan kombinasi tambahan. Batas tujuh kartu diperiksa setelah satu kartu dibuang. Dari delapan menjadi tujuh aman. Dari sembilan menjadi delapan, pemain Ngebom dan ronde langsung selesai untuk semua tanpa pemenang tutup. Jika dek habis, selesaikan giliran dan hitung skor.
5. Setelah buang, bila tinggal menunggu satu kartu untuk tutup, tekan Ceki! untuk meneruskan giliran. Penilaian Set memakai tangan setelah buang. Kartu lama yang belum diturunkan tidak diam-diam disambung ke kelompok di meja. Setelah punya Seri, AA K 5 belum Set. AAA K dan KKK 5 bisa Set jika masih ada kartu yang dapat menutup. Lawan melihat lencana CEKI! sampai tangan berubah. Bot mengumumkan sendiri. Hanya pemain aktif tepat setelah pembuang yang bisa menangkap jika sudah mengumumkan Ceki. Ketuk buangan terakhir langsung tanpa bekal untuk menangkap. Ambil dari dek atau keruk seperti biasa untuk melanjutkan giliran. Jika waktu habis, tangkapan dilewati. Daftar tungguan hanya terlihat oleh pemilik tangan. Tanda * berarti hanya dari dek. Membuang ulang kartu tarikan tanpa mengubah kombinasi tidak memerlukan pengumuman ulang selama masih ada tungguan yang memungkinkan. Untuk tutup dari dek, tekan Tutup pada kartu penutup yang ditampilkan. Di permainan dua dek, Tris penutup boleh memakai dua salinan identik jika salah satunya kartu penentu. Harus ada Seri dan tepat satu kartu penutup. Pembuang yang tertangkap terkena minus sebesar bonus kartu penutup (−50 angka, −100 gambar, −150 As, −250 Joker). Tutup dari dek tanpa korban. Salah makan atau buang yang dikirim sebagai keputusan dikenai 50 poin, salah tutup 150 poin. Antarmuka memblokir pratinjau yang salah sehingga denda tersebut umumnya tidak muncul. Kartu penentu dan kombinasi pemenang ditampilkan di hasil. Saat menangkap, semua pemain melihat tangan sebelum tangkapan, kartu yang masuk, kombinasi akhir dan penutup. Setelah ronde berakhir, semua pemain melihat kartu penutup dibalik di atas sampah, bonus, dan seluruh kombinasi pemenang.
6. Kartu turun positif, sisa dan Tris tanpa Seri negatif. As 15, J/Q/K 10, angka 2–10 masing-masing 5. Skor total minimum nol. Target 500 poin tanpa batas jumlah ronde. Bonus berdasarkan kartu terakhir yang dibuang tertutup. Angka bernilai +50, gambar +100, As +150 dan Joker +250. Jika lebih dari satu penutup sah, sistem memilih bonus penutup tertinggi. Kartu yang baru masuk harus digunakan dalam kombinasi. Lawan hanya melihat kategori kartu penutup dan bonusnya. Jika seri di puncak, lanjut hingga ada pemimpin tunggal. Kamu bisa keluar setelah hasil ronde dan melanjutkan pertandingan offline dari Pos Ronda pada perangkat ini. Memulai pertandingan bot baru menggantikan simpanan lama.

## Cakupan teknis

- Backend Node.js menggunakan HTTP dan pembaruan berkala. Server memeriksa sesi, giliran, versi meja, kartu dan hasil. Setelah 60 detik terputus bot mengisi giliran selama pemain belum kembali. Gunakan Kembali ke meja online di Pos Ronda pada browser yang sama. Meja hilang ketika server ditutup atau semua pemain tidak aktif selama satu menit.
- Frontend JavaScript, Canvas 2D, CSS dan SVG. Mesin aturan bersama di public/game.js. Pencarian kombinasi otomatis memiliki batas komputasi sehingga pilihan tidak selalu optimal. Aset inti dapat digunakan dari cache browser setelah pemuatan pertama di localhost atau HTTPS.
- Versi lokal ini belum dihosting publik. Ruang kampung bersifat lokal. Kehadiran bersama tersedia di rumah undangan dan meja. Minigame PvP terpisah, akun lintas perangkat dan penyimpanan server permanen belum tersedia.
- Jalankan `node --test` untuk mesin permainan. Untuk uji Chrome dengan server aktif, gunakan `npm ci` lalu `node check.js` serta `node interactions.js`, `node village-check.js` `node economy-check.js` dan `node story-check.js`. Dokumen PRD dan spesifikasi v0.2 disertakan sebagai riwayat rancangan.






## Jadwal warga

Satu menit kampung berlangsung satu detik. Panel Jadwal menampilkan posisi warga dan jam misi. Ketuk Temui untuk berjalan ke lokasi warga, atau tekan E saat berada di dekatnya. Warga mulai berjalan 24 menit kampung sebelum tiba. Rumah Teman menjadi tempat istirahat warga lokal. Dalam sesi undangan hanya peserta ruangan yang terlihat.

| Warga | Jam misi | Lokasi | Tiba di pos |
| --- | --- | --- | --- |
| Mochi | 06.00–12.00 | Kafe & Warung | 19.00 |
| Oyen | 10.00–17.00 | Butik Pita | 19.30 |
| Cimol | 15.00–21.00 | Minimarket | 21.30 |
| Boba | 18.00–06.00 | Pos Ronda | 18.00 |

Layanan toko tetap tersedia saat penjaga sedang bepergian. Untuk menguji tampilan interior dan batas konter jalankan node room-check.js saat server aktif.
