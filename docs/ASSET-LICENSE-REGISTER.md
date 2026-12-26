# TukangKit — Register Aset dan Kepatuhan Lisensi

Status audit: 26 Desember 2026  
Repositori yang diperiksa: `pudinaistudio/Tukangkit-revew`, branch `main`, commit `0ea27877dc854cb04902a1ad380b1e5c14ab8492`.

## Aturan wajib

1. Jangan mengunduh, menyalin, mengubah, atau mengemas model 3D, tekstur, ikon, gambar, font, kode, maupun dokumentasi pihak ketiga sebelum lisensi dan asalnya diperiksa.
2. Jangan mengganti lisensi karya pihak ketiga menjadi lisensi TukangKit. Lisensi asli dan pemberitahuan hak cipta wajib dipertahankan sesuai syaratnya.
3. Aset yang tidak memiliki lisensi jelas, lisensi nonkomersial, atau larangan redistribusi tidak boleh masuk paket komersial TukangKit tanpa izin tertulis yang sesuai.
4. Prioritas utama adalah aset prosedural dan model yang dibuat khusus untuk TukangKit. Catat pembuat, tanggal pembuatan, sumber file, dan bukti penyerahan hak/izin dari setiap kontributor.
5. Karya yang dibuat kontributor tidak otomatis menjadi milik pemilik proyek hanya karena dimasukkan ke repositori. Simpan perjanjian tertulis yang mengatur hak ekonomi, penggunaan komersial, modifikasi, dan redistribusi.
6. Pisahkan lisensi kode aplikasi dari lisensi setiap aset. Satu lisensi repositori tidak otomatis mencakup semua aset pihak ketiga.
7. Jika asal atau hak suatu aset belum terbukti, tandai `HOLD` dan jangan distribusikan.

## Temuan awal repositori

- Mesin katalog, pustaka, geometri, struktur, perakitan, dan penghubung RAB berada di folder `engine/`.
- Katalog saat ini berisi definisi parametrik untuk elemen struktur, dinding, bukaan, beberapa perangkat listrik, ventilasi, dan tulangan.
- Kumpulan kamar tidur berada di `engine/assets/bedroom/`, dengan file JavaScript dan manifest.
- Pada pohon file yang diperiksa, belum terlihat paket model 3D eksternal seperti GLB/GLTF/FBX/OBJ atau tekstur gambar terpisah. Ini hanya temuan pada file yang terlacak di commit tersebut, bukan jaminan bahwa tidak ada aset eksternal yang dimuat secara dinamis di tempat lain.
- Definisi parametrik di repositori tidak sama dengan aset visual siap pakai. Beberapa entri masih berupa `metadata`, sehingga perlu model/geometri visual yang benar-benar dapat ditampilkan.
- Belum ditemukan bukti perjanjian kontribusi atau pengalihan hak untuk setiap pembuat kode/aset. Karena itu status kepemilikan hukum belum boleh dinyatakan final hanya dari struktur repositori.

## Status lisensi

| Status | Arti | Boleh dikemas untuk penjualan? |
|---|---|---|
| `ORIGINAL-PENDING-PROOF` | Dibuat khusus untuk TukangKit; bukti pembuat/kontribusi masih harus dilengkapi | Belum sampai bukti dan hak kontribusi jelas |
| `THIRD-PARTY-CLEARED` | Lisensi/izin tertulis sudah diverifikasi dan syaratnya dipenuhi | Ya, sesuai ruang lingkup izin |
| `ATTRIBUTION-REQUIRED` | Lisensi mengizinkan penggunaan dengan atribusi/kewajiban tertentu | Ya, hanya setelah semua syarat dipenuhi |
| `HOLD` | Asal, lisensi, atau hak redistribusi tidak jelas/ tidak cocok | Tidak |
| `PLANNED-ORIGINAL` | Belum dibuat; akan dibuat orisinal untuk TukangKit | Setelah dibuat dan bukti kontribusinya dicatat |

## Gerbang sebelum sebuah aset diterima

Setiap aset harus memiliki catatan minimal:
- ID unik dan nama;
- kategori konstruksi dan fungsi;
- pembuat/pemegang hak;
- asal dan URL sumber (jika ada);
- lisensi dan versi lisensi;
- izin penggunaan komersial;
- izin modifikasi;
- izin redistribusi di dalam APK/aplikasi;
- kewajiban atribusi atau penyertaan berkas lisensi;
- format, ukuran, satuan, material, titik sambungan;
- mode kerangka, potongan/internal, dan hasil jadi;
- bukti izin/perjanjian yang disimpan secara privat bila memuat data pribadi.

## Alur audit referensi

Referensi seperti openPlan3D atau Aedifex hanya dipakai untuk mempelajari konsep dan daftar kebutuhan. Kode, model, tekstur, ikon, font, katalog, dan demo dari repositori tersebut tidak boleh disalin ke TukangKit sebelum setiap file/komponen diperiksa secara terpisah. Lisensi kode proyek tidak otomatis melisensikan aset yang dibundel atau ditautkan olehnya.

## Keputusan awal

Gunakan definisi parametrik dan geometri yang dibuat khusus untuk TukangKit sebagai jalur utama. Aset eksternal hanya boleh menjadi pilihan tambahan setelah lolos pemeriksaan lisensi dan atribusi. Jangan mengubah lisensi pihak lain menjadi lisensi kepemilikan TukangKit.

Dokumen ini adalah register teknis awal, bukan pendapat hukum atau bukti kepemilikan. Status akhir harus didukung catatan penciptaan, perjanjian kontributor, serta salinan lisensi/izin yang berlaku.

## Aset parametrik tapak dan sanitasi tambahan

Aset berikut dibuat sebagai definisi parametrik/geometri prosedural khusus TukangKit. Semuanya berstatus `ORIGINAL-PENDING-PROOF` sampai bukti penciptaan dan hak kontribusi dilengkapi: `SITE-TREE-001`, `SITE-POOL-001`, `SITE-FISHPOND-001`, `SITE-CARPORT-001`, `SITE-GATE-001`, `SITE-GARDEN-001`, `SITE-STAIR-001`, `BATH-WASHER-001`, `BATH-SHOWER-001`, dan `FURN-TV-001`. Tidak ada model pihak ketiga yang dimasukkan dalam perubahan ini.
