# Spesifikasi Database — Website Undangan

Database menggunakan PostgreSQL di Supabase. Semua tabel operasional berada di schema `public` kecuali ada alasan keamanan untuk memisahkan fungsi internal.

## Entitas dan tanggung jawab

| Tabel | Tanggung jawab |
|---|---|
| `admin_users` | Profil dan role admin yang terhubung ke `auth.users` |
| `customers` | Data kontak pemesan; bukan akun login |
| `event_types` | Jenis acara seperti wedding, khitanan, aqiqah, ulang tahun, wisuda |
| `templates` | Identitas template dan kategori universal/event-specific |
| `template_event_types` | Relasi kompatibilitas template dengan jenis acara |
| `template_versions` | Versi desain immutable dari template |
| `template_sections` | Definisi section/default pada versi template |
| `invitations` | Identitas undangan, customer, jenis acara, slug, status, template version, snapshot publish |
| `invitation_sections` | Draft konten section per undangan (JSONB) |
| `invitation_people` | Profil orang terkait acara: pasangan, anak, orang tua, dan lainnya |
| `event_schedules` | Jadwal dan lokasi acara terstruktur |
| `invitation_media` | Referensi file foto/video/audio yang digunakan undangan |
| `invitation_revisions` | Snapshot setiap publikasi untuk histori/rollback |
| `guest_lists` | Daftar tamu privat, token, kuota, kontak |
| `rsvps` | Konfirmasi kehadiran tamu |
| `wishes` | Ucapan tamu dan status moderasi |
| `invitation_domains` | Domain custom (tahap lanjutan) |
| `audit_logs` | Jejak aksi penting admin |
| `site_settings` | Pengaturan global platform |

## Kolom inti

### admin_users
- `id uuid primary key`
- `auth_user_id uuid unique references auth.users(id)`
- `name text not null`
- `role text not null check (role in ('super_admin','admin','editor'))`
- `is_active boolean not null default true`
- `created_at`, `updated_at`

### customers
- `id uuid primary key`
- `name text not null`
- `phone text`, `email text`, `address text`, `notes text`
- timestamps

### event_types
- `id uuid primary key`
- `name text not null`, `slug text unique not null`
- `description text`, `is_active boolean not null default true`
- timestamps

### templates
- `id uuid primary key`
- `name text not null`, `slug text unique not null`
- `category text check (category in ('universal','event_specific'))`
- `preview_image text`, `is_active boolean not null default true`
- timestamps

### template_event_types
- `template_id uuid references templates(id)`
- `event_type_id uuid references event_types(id)`
- composite primary key (`template_id,event_type_id`)

### template_versions
- `id uuid primary key`
- `template_id uuid references templates(id)`
- `version integer not null check (version > 0)`
- `design_config jsonb not null default '{}'`
- `status text check (status in ('draft','published','retired'))`
- `published_at timestamptz`
- unique (`template_id,version`)

### template_sections
- `id uuid primary key`
- `template_version_id uuid references template_versions(id)`
- `section_key text not null`, `section_type text not null`
- `default_content jsonb not null default '{}'`
- `default_style jsonb not null default '{}'`
- `sort_order integer not null default 0`
- `is_required boolean not null default false`
- unique (`template_version_id,section_key`)

### invitations
- `id uuid primary key`
- `customer_id uuid references customers(id)`
- `event_type_id uuid references event_types(id)`
- `template_version_id uuid references template_versions(id)`
- `slug text unique not null`
- `title text not null`
- `status text not null check (status in ('draft','published','archived'))`
- `theme_config jsonb not null default '{}'`
- `published_snapshot jsonb`
- `published_at timestamptz`
- `created_by uuid references admin_users(id)`
- timestamps

### invitation_sections
- `id uuid primary key`
- `invitation_id uuid references invitations(id) on delete cascade`
- `section_key text not null`, `section_type text not null`
- `content jsonb not null default '{}'`, `style jsonb not null default '{}'`
- `sort_order integer not null default 0`
- `is_enabled boolean not null default true`
- unique (`invitation_id,section_key`)

### invitation_people
- `id uuid primary key`
- `invitation_id uuid references invitations(id) on delete cascade`
- `person_type text not null`, `name text not null`
- `profile jsonb not null default '{}'`, `photo_path text`
- `sort_order integer not null default 0`

### event_schedules
- `id uuid primary key`
- `invitation_id uuid references invitations(id) on delete cascade`
- `title text not null`, `start_at timestamptz not null`, `end_at timestamptz`
- `location text`, `address text`, `map_url text`, `latitude numeric`, `longitude numeric`, `notes text`

### invitation_media
- `id uuid primary key`
- `invitation_id uuid references invitations(id) on delete cascade`
- `file_path text not null`, `media_type text not null`
- `alt_text text`, `metadata jsonb not null default '{}'`
- `sort_order integer not null default 0`

### invitation_revisions
- `id uuid primary key`
- `invitation_id uuid references invitations(id) on delete cascade`
- `revision_number integer not null`
- `snapshot jsonb not null`
- `created_by uuid references admin_users(id)`
- `created_at timestamptz not null default now()`
- unique (`invitation_id,revision_number`)

### guest_lists
- `id uuid primary key`
- `invitation_id uuid references invitations(id) on delete cascade`
- `guest_name text not null`, `guest_token text unique not null`
- `phone text`, `quota integer not null default 1 check (quota > 0)`

### rsvps
- `id uuid primary key`
- `invitation_id uuid references invitations(id) on delete cascade`
- `guest_id uuid references guest_lists(id) on delete set null`
- `guest_name text not null`, `attendance text not null check (attendance in ('attending','not_attending','undecided'))`
- `guest_count integer not null default 1 check (guest_count >= 0)`
- `message text`, `created_at timestamptz not null default now()`

### wishes
- `id uuid primary key`
- `invitation_id uuid references invitations(id) on delete cascade`
- `guest_name text not null`, `message text not null`
- `moderation_status text not null default 'pending' check (moderation_status in ('pending','approved','rejected'))`
- `created_at timestamptz not null default now()`

### invitation_domains (future)
- `id uuid primary key`
- `invitation_id uuid references invitations(id) on delete cascade`
- `domain text unique not null`, `verification_status text not null default 'pending'`
- `is_primary boolean not null default false`

### audit_logs
- `id uuid primary key`
- `admin_user_id uuid references admin_users(id)`
- `action text not null`, `entity_type text not null`, `entity_id uuid`
- `metadata jsonb not null default '{}'`, `created_at timestamptz not null default now()`

### site_settings
- `key text primary key`, `value jsonb not null default '{}'`
- `updated_at timestamptz not null default now()`

## Aturan konsistensi

1. Draft canonical berada di `invitation_sections`, `invitation_people`, `event_schedules`, dan `invitation_media`; tidak membuat kolom `draft_data` duplikat.
2. `published_snapshot` adalah hasil kompilasi untuk pembacaan publik, bukan sumber draft.
3. Setiap publish membuat revision baru dan snapshot harus konsisten dalam satu transaksi.
4. `template_sections` terikat pada `template_version_id`, bukan hanya template induk.
5. Template version yang sudah dipakai tidak diedit in-place; buat versi baru.
6. Slug dan domain harus unik; indeks dibuat untuk foreign key, status, slug, dan pencarian admin.
7. Semua tabel di schema exposed mengaktifkan RLS. Kebijakan disusun sesuai peran dan kebutuhan, bukan satu pola generik.
8. Data tamu, nomor telepon, customer, audit log, dan draft tidak pernah tersedia melalui endpoint publik.
9. Public read dibatasi pada snapshot undangan berstatus published.
10. RSVP/wishes hanya menerima kiriman untuk undangan published, dengan validasi, sanitasi, rate limit, dan proteksi spam.

## Urutan migration yang direncanakan

1. Extensions, helper timestamp, dan tipe/status dasar.
2. Admin users dan customers.
3. Event types, templates, compatibility, template versions, template sections.
4. Invitations, invitation sections, invitation revisions.
5. People, schedules, media.
6. Guest lists, RSVPs, wishes.
7. Domains, audit logs, site settings.
8. RLS, grants, indexes, constraints tambahan, dan database tests.

> Catatan: migration SQL belum dieksekusi. Nama migration final akan dibuat melalui Supabase CLI pada lingkungan proyek setelah project reference yang tepat diverifikasi.
