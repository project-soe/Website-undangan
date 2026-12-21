# Website-undangan

Platform privat untuk membuat dan mengelola undangan digital berbagai jenis acara.

## Stack
- Next.js App Router + TypeScript
- Tailwind CSS
- Supabase Auth + PostgreSQL
- Cloudflare untuk deployment (tahap konfigurasi berikutnya)

## Pengembangan lokal
Gunakan Node.js 22 dan npm.

```bash
cp .env.example .env.local
npm install
npm run dev
```

Isi `.env.local` dengan Project URL dan publishable/anon key dari proyek Supabase **Website-undangan**. Jangan pernah memasukkan service-role key ke browser atau repository.

## Admin pertama
1. Buat akun melalui Supabase Dashboard > Authentication > Users (jangan mengaktifkan public signup).
2. Tambahkan profil admin yang menghubungkan UUID Auth ke `public.admin_users` melalui SQL Editor sebagai pemilik proyek.
3. Login melalui `/login`.

Tidak ada endpoint registrasi publik. Admin yang belum memiliki baris `admin_users` aktif akan ditolak meskipun autentikasi Supabase berhasil.

## Validasi
```bash
npm run lint
npm run build
```
