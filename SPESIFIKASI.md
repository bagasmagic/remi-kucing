**Arsip rancangan awal. Keputusan final untuk versi lokal tercantum di [panduan rilis](README.md).**

> Catatan historis. Lihat [panduan versi lokal](README.md) dan [rencana kerja terbaru](HANDOFF.md) untuk status implementasi dan pengujian.

# Spesifikasi Remi Kucing Kampung

Versi 0.2 • Pendamping [PRD](PRD.md) • Semua keputusan berlabel usulan masih terbuka

## 1. Keputusan aturan tongkrongan

Klarifikasi pemain mengoreksi lampiran, terutama butir 5 dan 7. Kolom terakhir berisi pertanyaan atau usulan yang belum disepakati.

| ID | Aturan | Pertanyaan atau usulan |
|---|---|---|
| D1 | Setelah Set, pemain boleh tutup dari dek atau menangkap buangan lawan. Hanya pada tangkapan, pembuang terkena busted. | Apakah semua pemain Set boleh menyela? Jika ya, usulan buka jendela klaim sebelum giliran berikut dan prioritaskan kursi terdekat searah giliran. Berapa dampak busted pada skor? |
| D2 | Set berarti tinggal menunggu satu kartu untuk menang. Wajib diumumkan. | Usulan mesin memeriksa kemungkinan tutup setelah buang dan mengumumkan Set otomatis tanpa mengungkap kartu incaran. Hitung ulang setiap tangan berubah. |
| D3 | Empat As boleh menjadi dasar makan sesuai lampiran 6. Tetap wajib punya Seri untuk tutup dan mengesahkan Tris. As hanya berkelompok dengan As. | Dugaan pemain, Rel berarti menyambung ujung urutan. [Salinan aturan yang sama](https://www.scribd.com/document/538884827/ATURAN-REMI) menyebutnya bersama makan tengah tanpa contoh. Jangan jadikan istilah ini syarat validasi. |
| D4 | Keruk dari sasaran sampai teratas. Sasaran wajib langsung turun. Lebih dari tujuh kartu setelah turun sebelum buang berarti Ngebom. | Usulan pemain Ngebom keluar dari ronde dan tetap dihitung skornya. Jika hanya satu pemain aktif tersisa, akhiri ronde. |
| D5 | Peringkat bukaan pertama menentukan Joker. Setelah Seri pertama, Joker bisa menggantikan kartu apa pun. | Nilai mengikuti kartu pengganti masih tentatif. Berapa nilai Joker tersisa? Jika As dibuka, apakah buka ulang? Apakah Joker boleh mewakili As dalam kelompok As? |
| D6 | Apa batasan buang, nilai denda dan penanganan salah langkah? | As boleh dibuang kapan saja. Tolak aksi ilegal, kenakan satu denda per aksi permainan salah yang dikonfirmasi. Salah tutup hanya −150. Salah makan atau buang −50. Tentukan contoh salah buang lain dan apakah boleh membuang kembali kartu hasil tarik. |
| D7 | Penambahan ke kombinasi, dek habis dan seri skor | Hanya tambah ke kombinasi sendiri. Jika dek habis, selesaikan giliran itu lalu hitung skor. Poin tertinggi ≥500 menang. Jika tertinggi sama, lanjut satu ronde dan evaluasi ulang. |

### Dua hasil dari posisi Set yang sama

Rina sudah punya Seri dan memegang 5♣, 6♣, K♦ setelah buang. Joker ronde ini adalah 4. Rina Set. Jika ia menarik 7♣ dari dek, ia turunkan 5♣–6♣–7♣ lalu tutup dengan K♦ tanpa korban. Jika Budi membuang 7♣ dan Rina menangkapnya, Rina tutup dengan cara yang sama dan Budi terkena busted. K♦ yang dibuang tertutup tidak dihitung sebagai sisa.

## 2. Mesin aturan

### Persiapan dan giliran

1. Hanya host mengubah jumlah kursi 2–5 dan dek 1–2 sebelum mulai. Jumlah kursi mencakup host. Offline mengisi sisanya dengan bot. Online menunggu seluruh kursi siap. Perubahan konfigurasi menghapus status siap.
2. Gunakan 52 kartu per dek tanpa Joker cetak. Acak dengan ID unik untuk setiap kartu, bagikan tujuh per kursi. Usulan bukaan pertama sekaligus sampah awal dan penanda Joker yang terkunci. Jika terbuka 4♦, semua 4 adalah Joker, termasuk dari dek kedua. Sisa dek = 52 × jumlah dek − 7 × jumlah pemain − 1. Lima pemain menyisakan 16 atau 68 kartu.
3. Usulan pemain pertama dipilih acak lalu bergeser satu kursi tiap ronde. Giliran berjalan mengikuti urutan kursi aktif. Target pertandingan 500 poin sesuai lampiran 1. Skor dibawa ke ronde berikut, kartu dikocok ulang.

| Fase | Aksi dan validasi | Berikutnya |
|---|---|---|
| Ambil | Tarik satu dari dek tertutup | Tutup jika Set dan tarikannya cocok, atau turun opsional |
| Ambil | Pilih sampah terbuka, susun semua kombinasi dalam pratinjau lokal. Kirim satu paket berisi sasaran dan rencana turun | Validasi sekaligus, lalu periksa Ngebom atau lanjut ke Buang |
| Turun opsional | Turunkan nol atau lebih kombinasi sah. Sisakan kartu untuk buang dan jangan sampai tangan kosong setelah buang biasa | Buang |
| Buang | Buang satu terbuka, periksa Set. Joker mengunci tumpukan. | Selesaikan klaim sebelum giliran berikut |
| Tutup | Validasi Set, Seri, penggunaan kartu pemicu dan tepat satu kartu penutup secara atomik. Catat sumber dek atau ID pembuang yang tertangkap. | Hitung ronde |
| Hitung ronde | Klasifikasikan kombinasi, hitung sisa dan denda, akumulasikan skor | Ronde berikut atau hasil pertandingan |

### Validasi kombinasi dan sampah

**Rel dan makan tengah (tafsiran sementara).** Dengan 7♥–8♥ di tangan, makan 6♥ atau 9♥ menyambung ujung urutan (Rel). Dengan 7♥ dan 9♥, makan 8♥ mengisi celah (makan tengah). Istilah ini menjelaskan posisi kartu dalam Seri, bukan kedalamannya di tumpukan sampah. Contoh dasar di bawah tetap berlaku.

- Seri minimal tiga kartu berurutan dengan kembang sama. Tris/Kembar minimal tiga angka sama dengan kembang berbeda, maksimum empat. Dua 8♣ dari dek berbeda tidak bisa masuk Tris yang sama. Setiap ID hanya boleh berada di satu tempat.
- **Dasar belum ada** (lampiran 2–3). Pemain boleh memilih posisi sampah mana pun yang terbuka. Kartu sasaran harus dipakai langsung untuk membuka dasar. Memegang 7♥ dan 9♥ lalu makan 8♥ ditolak. Memegang 7♥, 9♥, 10♥ lalu makan 8♥ sah karena 9♥–10♥ sudah berurutan. Usulan pasangan asal harus ada sebelum mengambil sampah. Tris biasa boleh turun setelah tarik dek tetapi belum menjadi dasar.
- **Dasar sudah ada** (lampiran 4). Makan 8♥ dengan 7♥ dan 9♥ diizinkan. Kartu sasaran tetap wajib masuk kombinasi sah saat makan. Posisi di tumpukan dan posisi di urutan Seri diperiksa terpisah.
- **Joker** (D5). Usulan Seri pertama harus alami. Setelah itu 7♥–4♣–9♥ sah saat 4 menjadi Joker pengganti 8♥, sementara bernilai 8 poin. Catat kartu yang diwakili. Pada sampah [3♣, 4♦, 6♦, 8♠], hanya 6♦ dan 8♠ terbuka bila Joker adalah 4. Kunci selalu mengikuti Joker terakhir.
- **As** (lampiran 6 dan 9). Tiga As boleh makan As keempat. Empat As dapat turun sebagai dasar makan, tetapi tidak membuka kemampuan Joker. Tanpa Seri, kelompok As tetap hangus. A–2–3, Q–K–A dan K–A–2 dilarang. As boleh dibuang tanpa dasar.
- **Ngebom** (D4). Tujuh di tangan + empat dari sampah − tiga turun = delapan, kalah ronde sebelum buang. Bila turun empat, tersisa tujuh dan aman. Tarik satu dari dek dengan tujuh di tangan tetap boleh buang biasa. Tampilkan peringatan sebelum konfirmasi Ngebom. Langkah makan ilegal ditolak sebelum pemeriksaan ini. Sorot kartu yang belum mendapat pasangan. Batas tujuh berlaku pada total sisa, tanpa syarat tambahan bahwa semua kartu yang ikut terangkat wajib turun.

### Buku skor

Angka 2–10 sesuai nominal, J/Q/K masing-masing 10, As 15. Nilai Joker menunggu D5. Hitung setiap kartu tepat sekali. Catat busted akibat tangkapan terpisah dari Ngebom karena kelebihan kartu. Jangan otomatis memakai denda salah buang untuk korban tangkap.

**Perubahan skor = nilai kombinasi sah − nilai tangan − nilai Tris hangus − denda.**

Tanpa Seri, seluruh Tris dipindahkan dari kategori positif ke kategori hangus, termasuk milik pemain Ngebom. Pemain tanpa Seri tidak boleh tutup. Tidak ada bonus menang atau denda tambahan Ngebom yang ditentukan. Usulan skor boleh negatif. Kartu yang dibuang tertutup tidak menghasilkan poin.

| Contoh akhir ronde | Perhitungan | Hasil |
|---|---|---|
| Seri 5–6–7, Tris 9, sisa As | 18 + 27 − 15 | +30 |
| Tris 9 tanpa Seri, sisa As | −27 − 15 | −42 |
| Contoh pertama dengan satu salah makan (lampiran 10) | 30 − 50 | −20 |
| Contoh pertama dengan satu salah tutup (lampiran 11) | 30 − 150 | −120 |

## 3. Arsitektur yang diusulkan

Satu repositori TypeScript. Mesin aturan murni dipakai server, mode lokal dan pengujian agar keduanya memberi hasil sama. Teknologi berikut merupakan usulan awal.

### A. Backend online

- **Node.js + Socket.IO** mengelola sesi tamu, daftar meja publik, kode unik, kursi, hak host, giliran dan pengiriman peristiwa. Buat kode acak enam karakter yang mudah dibaca, periksa benturan, batasi percobaan masuk dan kedaluwarsakan kode saat meja ditutup.
- **PostgreSQL** menyimpan sesi, kondisi pertandingan privat, urutan aksi, skor per ronde, misi dan koleksi. Simpan perubahan dan nomor versi dalam transaksi yang sama. Satu antrean aksi per meja. Server mengacak kartu dan menghitung hasil sendiri.
- **Keadaan publik** mencakup ID meja, visibilitas, host, konfigurasi, kursi, avatar, siap, koneksi, jumlah kartu, Set, Ngebom, kombinasi, sampah, peringkat Joker, batas kunci, ukuran dek, ronde, giliran, fase, skor dan versi. **Keadaan pribadi** hanya memuat tangan dan pilihan sah penerima. Urutan dek, tangan lawan, token sesi dan identitas kartu penutup tetap di server selama permainan.
- **Putus koneksi** — usulan tahan kursi dan jeda maksimal 60 detik. Pulihkan lewat token sesi dan kirim ulang tampilan khusus pemilik. Setelah batas, bot mengambil alih hingga akhir ronde. Jika host keluar saat lobby, pindahkan hak ke kursi aktif paling awal. Tutup meja kosong setelah masa tunggu. Pemain baru tidak masuk di tengah ronde.

| Pesan klien | Isi utama | Respons server |
|---|---|---|
| room.create / room.join / room.list | Visibilitas dan konfigurasi, kode atau filter | Ringkasan meja yang boleh dilihat |
| room.configure / room.ready / room.start | Kursi dan dek, status siap atau permintaan mulai | Kondisi lobby terbaru atau alasan penolakan |
| game.draw / game.meld / game.discard | Tarik dek, kelompok ID atau satu ID dan status Set | Tampilan baru per penerima |
| game.take / game.close | Sasaran dan kelompok kartu, untuk tutup sertakan sumber, kartu pemicu dan penutup | Server memverifikasi riwayat tarik atau buangan terakhir dan mencatat paling banyak satu pemenang |
| session.resume / round.next | Sesi dan meja, kesiapan lanjut | Pemulihan kondisi atau pembagian baru |

Sertakan roomId, actionId unik dan expectedVersion pada setiap perubahan meja. Ambil identitas dari sesi. Periksa duplikasi, versi, kursi, giliran, fase, kepemilikan ID, kunci, dasar, kombinasi dan jumlah akhir. Hitung sendiri kartu yang ikut terangkat. Abaikan klaim skor dari klien. Kirim hasil lama untuk aksi duplikat. Pesan rusak, aksi di luar giliran, koneksi ulang dan versi usang tidak memicu denda. Denda sah dicatat sekali dan memperbarui versi meskipun kartu tidak berpindah.

### B. Frontend dan bot

- **React + CSS** untuk lobby, meja, koleksi, skor dan aksesibilitas. **PixiJS** untuk kampung berlapis. Muat aset kampung terpisah agar masuk lewat undangan tetap ringan. Simpan aset inti melalui service worker dan permainan lokal di IndexedDB.
- **Pengendali meja** menerima tampilan pemain dari server atau mesin lokal. Pilihan, urutan tangan dan simulasi makan bersifat lokal. Tunggu konfirmasi sebelum mengubah posisi kartu resmi. Sediakan batal sebelum kirim dan pulihkan pilihan yang masih sah saat ditolak.
- **Bot sederhana** hanya melihat tangan sendiri dan informasi publik. Cari kombinasi sah dari sampah terbuka, prioritaskan tutup sah dari kedua sumber, pembukaan dasar, lalu pengurangan poin sisa. Hindari Ngebom. Jika tidak ada makan yang menguntungkan, tarik dek. Pertahankan pasangan berurutan dan buang kartu bernilai tinggi yang paling sulit dipakai. Gunakan validator yang sama untuk setiap aksi. Simulasikan jeda pendek agar giliran terbaca.
- **Progres** — usulan simpan hadiah bot di perangkat dan hadiah online di server. Jangan percaya data lokal untuk skor atau hadiah kompetitif. Sinkronisasi akun lintas perangkat di luar MVP.

## 4. Rencana verifikasi sebelum rilis

| Kelompok | Skenario yang harus lolos |
|---|---|
| Pembagian | Semua konfigurasi 2–5 × 1–2, tolak enam kursi. Lima pemain menyisakan 16 atau 68 di dek. Jumlah ID di semua zona selalu 52 atau 104 termasuk kartu penutup |
| Aturan | Jalankan seluruh contoh D1–D7 dan lampiran 1–11 dengan koreksi D1 dan D5. Uji dua klaim bersamaan, tutup dari dek tanpa korban, As tanpa Seri. Uji dua Joker berturut-turut, kartu tepat setelah kunci, kombinasi ganda, duplikat kembang, tangan tersisa 0/1/2 saat tutup |
| Akhir ronde | Uji Tris hangus, Ngebom dengan dua dan tiga pemain, dek habis, skor negatif, ambang 499/500, dua pemain melewati target bersamaan |
| Online | Dua aksi bersamaan pada versi sama, klik ganda, sambung ulang saat makan, nonhost mencoba ubah dek, ID milik lawan, audit isi pesan privat dan daftar publik |
| Bot dan UI | Simulasikan permainan berulang dengan acakan yang dapat diulang di tes. Periksa giliran buntu, kemampuan lanjut setelah rotasi, sampah panjang, navigasi keyboard dan mode tanpa jaringan |

Dokumen ini menetapkan rencana uji. Belum ada kode atau hasil pengujian.

