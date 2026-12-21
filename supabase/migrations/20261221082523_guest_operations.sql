-- 20261221000300_guest_operations.sql
begin;

create table public.guest_lists (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  guest_name text not null check (length(btrim(guest_name)) between 1 and 180),
  guest_token text not null unique,
  phone text,
  quota integer not null default 1 check (quota between 1 and 100),
  created_at timestamptz not null default now()
);

create table public.rsvps (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  guest_id uuid references public.guest_lists(id) on delete set null,
  guest_name text not null check (length(btrim(guest_name)) between 1 and 180),
  attendance text not null check (attendance in ('attending','not_attending','undecided')),
  guest_count integer not null default 1 check (guest_count between 0 and 100),
  message text,
  created_at timestamptz not null default now()
);

create table public.wishes (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  guest_name text not null check (length(btrim(guest_name)) between 1 and 180),
  message text not null check (length(btrim(message)) between 1 and 3000),
  moderation_status text not null default 'pending'
    check (moderation_status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);

create table public.invitation_domains (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  domain text not null unique check (domain = lower(domain)),
  verification_status text not null default 'pending'
    check (verification_status in ('pending','verified','failed')),
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

create unique index invitation_domains_one_primary_idx
  on public.invitation_domains (invitation_id) where is_primary;
create index guest_lists_invitation_idx on public.guest_lists (invitation_id);
create index rsvps_invitation_created_idx on public.rsvps (invitation_id, created_at desc);
create index wishes_public_moderation_idx on public.wishes (invitation_id, moderation_status, created_at desc);
create index invitation_domains_invitation_idx on public.invitation_domains (invitation_id);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid references public.admin_users(id) on delete set null,
  action text not null check (length(btrim(action)) between 1 and 120),
  entity_type text not null check (length(btrim(entity_type)) between 1 and 100),
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs (created_at desc);
create index audit_logs_entity_idx on public.audit_logs (entity_type, entity_id);

create table public.site_settings (
  key text primary key check (key ~ '^[a-z][a-z0-9_.-]*$'),
  value jsonb not null default '{}'::jsonb check (jsonb_typeof(value) in ('object','array','string','number','boolean','null')),
  updated_at timestamptz not null default now()
);
create trigger site_settings_set_updated_at before update on public.site_settings
for each row execute function public.set_updated_at();

insert into public.event_types (name, slug, description) values
 ('Pernikahan','pernikahan','Undangan akad dan resepsi pernikahan'),
 ('Khitanan','khitanan','Undangan acara khitanan atau sunatan'),
 ('Aqiqah','aqiqah','Undangan acara aqiqah'),
 ('Ulang Tahun','ulang-tahun','Undangan perayaan ulang tahun'),
 ('Wisuda','wisuda','Undangan kelulusan dan wisuda'),
 ('Syukuran','syukuran','Undangan syukuran dan acara keluarga'),
 ('Reuni','reuni','Undangan reuni dan temu kangen')
on conflict (slug) do nothing;

commit;