# Manajemen Template dan Sistem Desain

## Katalog
Admin internal dapat membuat template dengan kategori:
- `universal`: tersedia untuk semua jenis acara aktif.
- `event_specific`: hanya tersedia untuk jenis acara yang dipetakan pada template.

Template memiliki slug, nama, gambar preview opsional, dan status aktif/nonaktif.

## Versi
Setiap template dimulai dari versi draft pertama. Hanya ada satu draft aktif yang dapat diedit. Versi baru menyalin konfigurasi desain dan susunan section dari versi terakhir. Versi yang sudah diterbitkan tidak diedit; perubahan selanjutnya dibuat pada versi baru.

## Sistem desain
Konfigurasi desain disimpan pada `template_versions.design_config`:
- `theme`: warna utama, aksen, latar, dan teks.
- `typography`: font judul dan isi dari daftar yang diizinkan.
- `layout`: lebar konten dan jarak section.
- `motion`: preset `none`, `subtle`, atau `cinematic`.

Nilai konfigurasi divalidasi di server action dan tetap berupa JSON terstruktur.

## Section template
Susunan section disimpan pada `template_sections`, termasuk tipe terdaftar, konten default, urutan, dan status wajib. Tipe section memakai registry bersama editor undangan agar field template dan field draft konsisten.

## Publikasi
Versi draft dapat diterbitkan setelah memiliki minimal satu section. Publikasi mengubah status menjadi `published` dan mencatat waktu publikasi. Versi terbit tidak dapat diedit melalui UI ini. Undangan yang memakai versi lama tetap merujuk versi tersebut.

## Keamanan dan audit
- Semua halaman dan server action memerlukan admin aktif melalui Supabase Auth.
- Semua query memakai RLS yang sudah aktif.
- Tidak ada HTML atau JavaScript bebas yang disimpan.
- URL preview dan gambar section harus HTTP/HTTPS.
- Perubahan template, desain, section, pemetaan acara, versi, dan publikasi dicatat ke `audit_logs`.
- Tidak ada migrasi database pada tahap ini.
