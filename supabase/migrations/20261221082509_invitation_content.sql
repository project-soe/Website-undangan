-- 20261221000200_invitation_content.sql
begin;

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete restrict,
  event_type_id uuid not null references public.event_types(id) on delete restrict,
  template_version_id uuid references public.template_versions(id) on delete restrict,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (length(btrim(title)) between 1 and 200),
  status text not null default 'draft' check (status in ('draft','published','archived')),
  theme_config jsonb not null default '{}'::jsonb check (jsonb_typeof(theme_config) = 'object'),
  published_snapshot jsonb check (published_snapshot is null or jsonb_typeof(published_snapshot) = 'object'),
  published_at timestamptz,
  created_by uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint invitations_publish_state_check check (
    (status <> 'published') or (published_snapshot is not null and published_at is not null)
  )
);

create table public.invitation_sections (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  section_key text not null check (section_key ~ '^[a-z][a-z0-9_]*$'),
  section_type text not null check (length(btrim(section_type)) between 1 and 80),
  content jsonb not null default '{}'::jsonb check (jsonb_typeof(content) = 'object'),
  style jsonb not null default '{}'::jsonb check (jsonb_typeof(style) = 'object'),
  sort_order integer not null default 0,
  is_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (invitation_id, section_key)
);

create table public.invitation_people (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  person_type text not null check (length(btrim(person_type)) between 1 and 60),
  name text not null check (length(btrim(name)) between 1 and 180),
  profile jsonb not null default '{}'::jsonb check (jsonb_typeof(profile) = 'object'),
  photo_path text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.event_schedules (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  title text not null check (length(btrim(title)) between 1 and 160),
  start_at timestamptz not null,
  end_at timestamptz,
  location text,
  address text,
  map_url text,
  latitude numeric(9,6) check (latitude between -90 and 90),
  longitude numeric(9,6) check (longitude between -180 and 180),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint event_schedules_time_check check (end_at is null or end_at >= start_at)
);

create table public.invitation_media (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  file_path text not null check (length(btrim(file_path)) > 0),
  media_type text not null check (media_type in ('image','video','audio')),
  alt_text text,
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.invitation_revisions (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  revision_number integer not null check (revision_number > 0),
  snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object'),
  created_by uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (invitation_id, revision_number)
);

create index invitations_status_created_idx on public.invitations (status, created_at desc);
create index invitations_customer_idx on public.invitations (customer_id);
create index invitations_event_type_idx on public.invitations (event_type_id);
create index invitations_template_version_idx on public.invitations (template_version_id);
create index invitation_sections_order_idx on public.invitation_sections (invitation_id, sort_order);
create index invitation_people_order_idx on public.invitation_people (invitation_id, sort_order);
create index event_schedules_start_idx on public.event_schedules (invitation_id, start_at);
create index invitation_media_order_idx on public.invitation_media (invitation_id, sort_order);
create index invitation_revisions_latest_idx on public.invitation_revisions (invitation_id, revision_number desc);

create trigger invitations_set_updated_at before update on public.invitations
for each row execute function public.set_updated_at();
create trigger invitation_sections_set_updated_at before update on public.invitation_sections
for each row execute function public.set_updated_at();
create trigger invitation_people_set_updated_at before update on public.invitation_people
for each row execute function public.set_updated_at();
create trigger event_schedules_set_updated_at before update on public.event_schedules
for each row execute function public.set_updated_at();

commit;