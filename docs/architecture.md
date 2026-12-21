# Arsitektur Platform Undangan Digital

## Keputusan produk

- Model operasional **private**: admin internal membuat dan mengelola undangan.
- Pelanggan disimpan sebagai data customer; tidak ada akun pelanggan pada fase awal.
- Editor berupa **form editor** dengan pengaturan tema, urutan/visibilitas section, preview, draft, dan publish.
- Sistem template mendukung **universal** dan **event-specific**.
- Template wedding premium "The Red Moon" adalah salah satu template, bukan fondasi renderer tunggal.

## Komponen

1. **Admin app** — dashboard, customer, invitation, template, media, guest list, pengaturan.
2. **Form editor** — mengedit data undangan secara terstruktur; tidak menerima arbitrary HTML/JS.
3. **Template registry** — komponen UI terdaftar di source code dengan key stabil.
4. **Public renderer** — merender snapshot undangan terpublikasi berdasarkan slug.
5. **Publish service** — validasi, kompilasi snapshot, pencatatan revision, dan perubahan status.
6. **Supabase** — Postgres, Auth admin, Storage.
7. **Cloudflare** — hosting/deployment aplikasi.

## Alur data

- Draft canonical disimpan di tabel terstruktur: `invitation_sections`, `invitation_people`, `event_schedules`, dan `invitation_media`.
- Saat publish, backend mengompilasi seluruh data relevan menjadi `invitations.published_snapshot`.
- Public renderer hanya membaca snapshot untuk invitation berstatus `published`.
- Perubahan draft tidak mengubah halaman publik sebelum publish berikutnya.
- Setiap publish membuat record `invitation_revisions` untuk riwayat dan rollback.
- Invitation mengacu ke `template_version_id` yang spesifik agar perubahan template tidak merusak undangan lama.

## Keamanan

- Supabase Auth hanya untuk admin internal.
- Role admin diverifikasi di server; jangan mempercayai role dari client atau user metadata.
- RLS aktif pada seluruh tabel di schema exposed; default deny.
- Public endpoint hanya mengembalikan snapshot undangan published dan data publik yang diperlukan.
- Customer contact, guest token, guest list, dan draft tidak boleh terbaca publik.
- RSVP dan wishes melalui endpoint tervalidasi, tersanitasi, rate-limited, dan hanya untuk undangan published.
- Service role/secret key tidak boleh berada di browser.
- Admin preview harus memakai sesi admin atau token preview berumur pendek.
- Media publik dipisah dari file privat; hanya aset yang memang dimaksudkan tampil yang boleh dibaca publik.

## Batas template

- Template dan section menggunakan key komponen yang dikenal renderer.
- Konten dan style fleksibel disimpan sebagai JSONB tervalidasi.
- Admin tidak boleh memasukkan arbitrary script, HTML, atau JavaScript yang dieksekusi.
- Template version yang telah dipakai bersifat immutable; perubahan desain menghasilkan versi baru.

## Tahapan implementasi

1. Audit repository, dokumentasi, dan konfigurasi lokal.
2. Siapkan Next.js + TypeScript dan Supabase CLI config.
3. Implementasikan schema dan migration bertahap.
4. Uji constraints, RLS, dan public read boundary.
5. Bangun autentikasi admin dan dashboard.
6. Bangun template registry, form editor, preview, dan publish.
7. Bangun public renderer, RSVP, wishes, dan media.
8. Integrasi deployment Cloudflare dan CI.

## Non-goals fase awal

- Customer self-service login.
- Visual builder drag-and-drop bebas.
- Multi-tenant SaaS self-service.
- Payment/subscription automation.
- Arbitrary code injection per undangan.
