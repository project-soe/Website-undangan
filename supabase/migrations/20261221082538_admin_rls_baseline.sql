-- 20261221000400_admin_rls_baseline.sql
begin;

create or replace function public.is_active_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users au
    where au.auth_user_id = (select auth.uid())
      and au.is_active = true
  );
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users au
    where au.auth_user_id = (select auth.uid())
      and au.is_active = true
      and au.role = 'super_admin'
  );
$$;

revoke all on function public.is_active_admin() from public, anon;
revoke all on function public.is_super_admin() from public, anon;
grant execute on function public.is_active_admin() to authenticated;
grant execute on function public.is_super_admin() to authenticated;

alter table public.admin_users enable row level security;
alter table public.customers enable row level security;
alter table public.event_types enable row level security;
alter table public.templates enable row level security;
alter table public.template_event_types enable row level security;
alter table public.template_versions enable row level security;
alter table public.template_sections enable row level security;
alter table public.invitations enable row level security;
alter table public.invitation_sections enable row level security;
alter table public.invitation_people enable row level security;
alter table public.event_schedules enable row level security;
alter table public.invitation_media enable row level security;
alter table public.invitation_revisions enable row level security;
alter table public.guest_lists enable row level security;
alter table public.rsvps enable row level security;
alter table public.wishes enable row level security;
alter table public.invitation_domains enable row level security;
alter table public.audit_logs enable row level security;
alter table public.site_settings enable row level security;

-- Admin profiles: users can read their own profile; only super admins manage team access.
create policy admin_users_select_self_or_super on public.admin_users
for select to authenticated
using (auth_user_id = (select auth.uid()) or (select public.is_super_admin()));
create policy admin_users_insert_super on public.admin_users
for insert to authenticated
with check ((select public.is_super_admin()));
create policy admin_users_update_super on public.admin_users
for update to authenticated
using ((select public.is_super_admin()))
with check ((select public.is_super_admin()));
create policy admin_users_delete_super on public.admin_users
for delete to authenticated
using ((select public.is_super_admin()));

-- All remaining application data is private to active internal admins.
do $policies$
declare
  table_name text;
  tables text[] := array[
    'customers','event_types','templates','template_event_types',
    'template_versions','template_sections','invitations','invitation_sections',
    'invitation_people','event_schedules','invitation_media','invitation_revisions',
    'guest_lists','rsvps','wishes','invitation_domains','audit_logs','site_settings'
  ];
begin
  foreach table_name in array tables loop
    execute format(
      'create policy %I on public.%I for all to authenticated using ((select public.is_active_admin())) with check ((select public.is_active_admin()))',
      table_name || '_admin_all',
      table_name
    );
  end loop;
end
$policies$;

-- No direct anonymous access. Public reads and guest submissions will be exposed
-- later through narrowly scoped, validated RPC/Edge Function endpoints.
revoke all on all tables in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;

commit;