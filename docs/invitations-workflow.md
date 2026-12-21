# Alur Pembuatan Undangan

## Fase pertama: membuat draft
1. Admin membuka **Dashboard → Manajemen undangan**.
2. Admin memilih pelanggan yang sudah terdaftar.
3. Admin memilih jenis acara yang masih aktif.
4. Admin mengisi judul undangan dan slug opsional.
5. Admin dapat memilih versi template yang sudah berstatus `published` dan kompatibel dengan jenis acara.
6. Sistem membuat baris `invitations` dengan status `draft`, lalu mencatat audit log.

Slug yang tidak diisi akan dibuat dari judul dan diberi akhiran acak untuk menghindari tabrakan. Slug manual harus unik dan mengikuti format huruf kecil, angka, serta tanda hubung.

## Batas keamanan
- Semua halaman dan aksi memerlukan sesi admin aktif.
- Pelanggan dan jenis acara diverifikasi ulang di server; data formulir browser tidak dipercaya.
- Template harus merupakan versi published dari template aktif. Template universal dapat dipakai lintas acara; template event-specific harus memiliki mapping untuk jenis acara tersebut.
- Draft tidak memiliki snapshot publik dan tidak dapat diakses melalui renderer publik.
- Tidak ada perubahan skema database pada fase ini.

## Fase berikutnya
- Detail undangan dan editor form untuk section, data orang, jadwal, media, serta tema.
- Preview aman.
- Validasi dan proses publish yang mengompilasi `published_snapshot` serta menyimpan revision.
