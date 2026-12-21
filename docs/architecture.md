# Arsitektur Platform Undangan Digital

## Keputusan produk
- Model operasional **private**: admin internal membuat dan mengelola undangan.
- Pelanggan disimpan sebagai data customer; tidak ada akun pelanggan pada fase awal.
- Editor berupa **form editor** dengan pengaturan tema, urutan/visibilitas section, preview, draft, dan publish.
- Sistem template mendukung **universal** dan **event-specific**.
- Template wedding premium "The Red Moon" adalah salah satu template, bukan fondasi renderer tunggal.

## Komponen
1. Admin app — dashboard, customer, invitation, template, media, guest list, pengaturan.
2. Form editor — mengedit data undangan secara terstruktur; tidak menerima arbitrary HTML/JS.
3. Template registry — komponen UI terdaftar di source code dengan key stabil.
4. Public renderer — merender snapshot undangan terpublikasi berdasarkan slug.
5. Publish service — validasi, kompilasi snapshot, pencatatan revision, dan perubahan status.
6. Supabase — Postgres, Auth admin, Storage.
7. Cloudflare — hosting/deployment aplikasi.

## Alur data dan keamanan
- Draft canonical disimpan di `invitation_sections`, `invitation_people`, `event_schedules`, dan `invitation_media`.
- Publish mengompilasi data menjadi `invitations.published_snapshot` dan mencatat `invitation_revisions`.
- Public renderer hanya membaca snapshot untuk invitation berstatus published.
- Admin role diverifikasi dari `admin_users` di server; role client/user metadata tidak dipercaya.
- RLS aktif pada seluruh 19 tabel public. Public signup dan akses anon langsung ke data operasional tidak digunakan.
- Customer contact, guest token, guest list, dan draft tidak boleh terbaca publik.
- Service role/secret key tidak boleh berada di browser.
- Template/section hanya memakai komponen terdaftar; tidak ada arbitrary HTML/JS.
- Jenis acara yang telah dipakai tidak dihapus; pengelola menonaktifkannya agar relasi historis tetap aman.

## Status implementasi
- Fondasi database diterapkan ke Supabase project `aovqmwxirueexwvwhzaa` melalui lima migration:
  - `20261221082451_core_foundation`
  - `20261221082509_invitation_content`
  - `20261221082523_guest_operations`
  - `20261221082538_admin_rls_baseline`
  - `20261221082606_security_hardening`
- PR #3 menyediakan fondasi Next.js, login admin, middleware refresh sesi, dan dashboard.
- PR #4 menyediakan manajemen pelanggan internal.
- PR #5 menambahkan katalog jenis acara dan panduan bootstrap super admin pertama.
- Bootstrap admin pertama dilakukan manual oleh project owner; tidak ada kredensial default atau public signup.
