# Remi Kucing · Catatan audit permainan

> Catatan historis. Lihat [panduan versi lokal](README.md) dan [rencana kerja terbaru](HANDOFF.md) untuk status implementasi dan pengujian.

## Penilaian Set dan bonus tutup

Set dinilai setelah pemain membuang satu kartu. Pemeriksaan memakai kombinasi yang benar-benar sudah turun dan satu calon kartu masuk. Kartu lama di tangan tidak otomatis disambungkan ke kelompok yang sudah turun untuk membuat tungguan palsu. Setelah ada Seri, AA K 5 belum Set. AAA K dapat dilengkapi As keempat sehingga K menjadi penutup. KKK 5 dapat dilengkapi K keempat sehingga 5 menjadi penutup. Tidak ada syarat Seri tambahan untuk tutup.

Pemilik melihat kartu penutup. Lawan melihat jenis bonusnya. Penutup angka memberi 50 poin, gambar 100, As 150, dan Joker 250. Bonus masuk satu kali ke skor pemenang untuk tutup dari dek maupun tangkapan. Saat beberapa penutup sah, mesin memilih nilai bonus tertinggi. Tidak ada bonus saat dek habis atau Ngebom.

Gunakan node turn-audit.js 120 3 untuk mengukur giliran pada 120 pembagian dengan tiga kursi dan dua dek. Semua kursi dijalankan bot. Pengukuran Ceki dan tutup lawan masing-masing hanya mencakup ronde dengan kejadian terkait.

## Audit pembagian kartu dan Set

Pembagian sekarang berlangsung tujuh putaran, satu kartu per kursi. Sesudah itu mesin memilih penanda Joker dari sisa dek. Versi lama mengambil penanda sebelum pembagian. As yang dilewati saat mencari penanda bisa langsung masuk ke kursi pertama.

Uji lima kursi, 100.000 pembagian independen per konfigurasi untuk setiap versi. Angka berikut adalah frekuensi memperoleh minimal satu Seri alami di tujuh kartu pembuka. Nilai bot merupakan rata-rata empat kursi.

| Konfigurasi | Pemain sebelum | Bot sebelum | Pemain sesudah | Bot sesudah |
|---|---:|---:|---:|---:|
| 1 dek | 3,606% | 3,839% | 3,834% | 3,776% |
| 2 dek | 3,224% | 3,364% | 3,434% | 3,400% |

Ini pengukuran tangan awal, bukan tingkat kemenangan. Jalankan node deal-audit.js 100000 untuk sampel acak baru. Bot tetap memilih kombinasi dan buangan dengan strategi yang sama. Tidak ada pengocokan ulang berdasarkan kualitas tangan.

Saat mengumumkan Ceki, pemilik tangan melihat kartu yang bisa menutup dari dek. Tanda * menandai kartu yang tidak boleh ditangkap dari buangan. Pemain lain hanya melihat status Ceki. Ketika semua salinan tungguan sudah terlihat dan tidak terjadi tangkapan, status dibatalkan. Bila membuang kembali hasil tarik tanpa mengubah tangan, status tetap berlaku selama masih ada tungguan.

## Tempo pada audit sebelumnya

Pengujian menggunakan 20 pembagian kartu tetap per konfigurasi, total 100 ronde sebelum dan 100 sesudah. Setiap kursi dimainkan bot. Kolom giliran dihitung dari jumlah fase ambil per ronde dibagi jumlah pemain dan dirata-ratakan. Angka ini bukan pengukuran waktu manusia atau jaminan durasi.

| Pemain | Dek | Giliran awal | Giliran baru | Dek habis awal | Dek habis baru |
|---|---|---|---|---|---|
| 2 | 1 | 9,88 | 10,82 | 4 | 4 |
| 3 | 1 | 7,32 | 7,62 | 4 | 7 |
| 3 | 2 | 11,17 | 10,50 | 2 | 0 |
| 5 | 1 | 3,35 | 3,30 | 19 | 20 |
| 5 | 2 | 8,14 | 8,76 | 2 | 1 |

Perubahan terbesar berasal dari pilihan awal dua dek pada tiga hingga lima kursi. Dengan lima pemain, satu dek menyisakan 16 kartu setelah pembagian dan pembukaan. Dua dek menyisakan 68. Tempo saat ini untuk ambil dan buang tanpa langkah tambahan sekitar 7,44 detik pada Santai dan 4,8 detik pada Normal. Setiap turun dan Ceki mendapat jeda sendiri. Per langkah menunggu tombol Lanjut. Batas giliran pemain tetap 75 detik. Angka simulasi di tabel adalah riwayat versi terdahulu.

## Keputusan yang memengaruhi hasil

- Setiap pemain membuka sendiri dengan Seri alami. Aturan pemisahan angka dan J–Q–K, satu Joker per kelompok, As hanya dengan As, pembukaan ulang jika As dan nilai Joker di tangan 20 mengikuti versi permainan sebelumnya.
- Sebelum punya Seri, 7 dan 9 belum cukup untuk mengambil 8. Dengan 7, 9 dan 10 sekembang, 8 boleh diambil. Kartu di atas sasaran baru dapat digunakan setelah sasaran terbukti sah. Pemain boleh merapikan tangan sebelum memutuskan buang.
- Kartu Joker terakhir dan semua kartu di bawahnya terkunci. Joker yang turun menampilkan angka perannya dan tanda kartu aslinya. Poin dihitung sesuai peran.
- Setelah keruk, hitung tangan sesudah membuang satu kartu. Delapan menjadi tujuh aman. Jika sisa melebihi tujuh, Ngebom mendahului tangkapan dan mengakhiri ronde untuk semua kursi tanpa pemenang tutup. Kartu yang dibuang berada di sampah. Jika dek habis setelah giliran terakhir, skor dihitung tanpa pemenang tutup.
- Hanya kursi aktif setelah pembuang yang bisa menangkap, dan harus sudah Ceki. Kartu yang baru datang harus masuk kombinasi, menyisakan tepat satu kartu tertutup. Lencana Ceki muncul setelah diumumkan. Sistem mengecualikan tungguan yang seluruh salinannya sudah terlihat saat pengecekan. Tidak ada pembacaan kartu rahasia lawan.
- Denda tertangkap 50 dan batas bawah skor nol tetap digunakan. Pemilihan kartu dan pratinjau tidak didenda. Mesin menerima denda salah makan atau salah buang 50 dan salah tutup 150 untuk keputusan yang benar-benar dikirim. Karena tutup otomatis, permainan biasa tidak menyediakan tombol salah tutup.
- Target 500 poin tanpa batas ronde. Simpanan bot dapat dilanjutkan antar-ronde. Simulasi di atas mengukur ronde, bukan waktu untuk mencapai 500.
- Bot menggunakan aksi legal satu per satu. Pemilihan kombinasi dibatasi jumlah pencarian dan tidak dijamin optimal. Bot menghindari buangan yang langsung menyambung kelompok terbuka pemain berikutnya yang sudah Ceki.

## Pengujian

Jalankan node --test untuk mesin permainan dan waktu kampung. Saat server aktif, gunakan node finish-check.js, node stack-check.js, node bust-check.js, node pace-check.js, node opening-check.js, node ceki.test-ui.js, node interactions.js dan node check.js untuk skenario browser.
