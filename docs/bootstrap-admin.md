# Bootstrap Super Admin Pertama

Dokumen ini hanya untuk pemilik proyek saat instalasi pertama. Tidak ada akun, email, atau password default di aplikasi.

## 1. Buat akun Auth

1. Buka [Supabase Authentication Users](https://supabase.com/dashboard/project/aovqmwxirueexwvwhzaa/auth/users).
2. Pilih **Add user** lalu buat user dengan email milik pengelola.
3. Gunakan password kuat yang dibuat sendiri dan simpan melalui password manager.
4. Pastikan user tercatat di daftar Users dan email sudah dikonfirmasi.
5. Salin UUID user tersebut. Jangan menyalin atau membagikan password.

## 2. Daftarkan sebagai super admin

Buka **SQL Editor** pada proyek Supabase yang benar, lalu jalankan skrip berikut setelah mengganti dua placeholder. Skrip sengaja hanya berjalan jika tabel `public.admin_users` masih kosong sehingga tidak dapat dipakai untuk menambah super admin kedua melalui prosedur bootstrap.

```sql
do $bootstrap$
declare
  v_auth_user_id uuid := 'GANTI_DENGAN_UUID_AUTH_USER';
  v_name text := 'Nama Pengelola';
begin
  if not exists (
    select 1 from auth.users where id = v_auth_user_id
  ) then
    raise exception 'Auth user UUID tidak ditemukan';
  end if;

  if exists (select 1 from public.admin_users) then
    raise exception 'Bootstrap dihentikan: admin_users tidak kosong';
  end if;

  insert into public.admin_users (auth_user_id, name, role, is_active)
  values (v_auth_user_id, v_name, 'super_admin', true);
end
$bootstrap$;
```

Jalankan hanya satu kali. Jangan mengubah UUID menjadi email; kolom `auth_user_id` harus berisi UUID dari `auth.users`.

## 3. Verifikasi dan login

Jalankan query verifikasi berikut di SQL Editor:

```sql
select au.id, au.auth_user_id, au.name, au.role, au.is_active,
       u.email
from public.admin_users au
join auth.users u on u.id = au.auth_user_id;
```

Pastikan hanya akun milik pengelola yang tampil dengan role `super_admin` dan `is_active = true`. Setelah itu login melalui halaman `/login` aplikasi.

## Keamanan

- Jangan membuat public signup atau kredensial default.
- Jangan memasukkan password ke SQL, source code, issue, atau commit.
- Jangan menonaktifkan RLS untuk menyelesaikan masalah login.
- Penambahan admin berikutnya dilakukan oleh super admin melalui alur manajemen tim yang akan disediakan terpisah.
- Jika bootstrap gagal karena `admin_users` sudah berisi data, hentikan dan audit data terlebih dahulu; jangan menghapus baris untuk memaksa bootstrap.
