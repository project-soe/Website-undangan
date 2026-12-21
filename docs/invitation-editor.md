# Editor Konten Undangan

Editor konten bekerja pada undangan berstatus `draft` dan menyimpan isi setiap bagian ke tabel `invitation_sections`.

## Alur

1. Buat draft undangan dan pilih versi template yang sudah dipublikasikan.
2. Buka detail undangan.
3. Jika template memiliki definisi pada `template_sections`, pilih **Muat section dari template** untuk menyalin definisi beserta konten dan style default ke draft.
4. Jika belum ada definisi template, tambahkan section secara manual.
5. Edit konten melalui field terstruktur, simpan, aktif/nonaktifkan, dan atur urutan section.
6. Undangan yang sudah diterbitkan atau diarsipkan tidak dapat diedit melalui editor draft.

## Section yang didukung editor

- `hero`: sampul, judul, subjudul, gambar, tombol.
- `introduction`: salam dan pengantar.
- `quote`: kutipan atau doa.
- `story`: cerita.
- `gallery`: judul dan deskripsi galeri.
- `schedule`: pengantar jadwal; data jadwal tetap dikelola pada tabel `event_schedules`.
- `location`: pengantar lokasi; alamat dan peta tetap dikelola pada jadwal.
- `rsvp`: pengantar konfirmasi kehadiran.
- `wishes`: pengantar ucapan.
- `closing`: pesan penutup.

## Batasan keamanan

- Konten hanya disimpan sebagai JSONB terstruktur.
- Editor tidak menerima HTML atau JavaScript bebas.
- URL gambar yang diisi harus memakai protokol HTTP atau HTTPS.
- Semua server action memverifikasi admin aktif dan status draft.
- Perubahan section dicatat pada `audit_logs`.
- Fitur ini belum menerbitkan snapshot publik; proses preview dan publish merupakan tahap terpisah.
