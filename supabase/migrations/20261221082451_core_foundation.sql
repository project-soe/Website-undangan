-- 20261221000100_core_foundation.sql
begin;

create extension if not exists pgcrypto with schema extensions;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.admin_users (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null unique references auth.users(id) on delete restrict,
  name text not null check (length(btrim(name)) between 1 and 160),
  role text not null default 'editor' check (role in ('super_admin','admin','editor')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 180),
  phone text,
  email text,
  address text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.event_types (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 100),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.templates (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 160),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  category text not null check (category in ('universal','event_specific')),
  preview_image text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.template_event_types (
  template_id uuid not null references public.templates(id) on delete cascade,
  event_type_id uuid not null references public.event_types(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (template_id, event_type_id)
);

create table public.template_versions (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.templates(id) on delete restrict,
  version integer not null check (version > 0),
  design_config jsonb not null default '{}'::jsonb check (jsonb_typeof(design_config) = 'object'),
  status text not null default 'draft' check (status in ('draft','published','retired')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  unique (template_id, version)
);

create table public.template_sections (
  id uuid primary key default gen_random_uuid(),
  template_version_id uuid not null references public.template_versions(id) on delete cascade,
  section_key text not null check (section_key ~ '^[a-z][a-z0-9_]*$'),
  section_type text not null check (length(btrim(section_type)) between 1 and 80),
  default_content jsonb not null default '{}'::jsonb check (jsonb_typeof(default_content) = 'object'),
  default_style jsonb not null default '{}'::jsonb check (jsonb_typeof(default_style) = 'object'),
  sort_order integer not null default 0,
  is_required boolean not null default false,
  created_at timestamptz not null default now(),
  unique (template_version_id, section_key)
);

create index customers_name_idx on public.customers using btree (name);
create index customers_phone_idx on public.customers (phone) where phone is not null;
create index template_versions_template_status_idx on public.template_versions (template_id, status);
create index template_sections_order_idx on public.template_sections (template_version_id, sort_order);

create trigger admin_users_set_updated_at before update on public.admin_users
for each row execute function public.set_updated_at();
create trigger customers_set_updated_at before update on public.customers
for each row execute function public.set_updated_at();
create trigger event_types_set_updated_at before update on public.event_types
for each row execute function public.set_updated_at();
create trigger templates_set_updated_at before update on public.templates
for each row execute function public.set_updated_at();

commit;