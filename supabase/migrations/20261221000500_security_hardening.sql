-- 20261221000500_security_hardening.sql
begin;

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

alter function public.is_active_admin() set schema private;
alter function public.is_super_admin() set schema private;

revoke all on function private.is_active_admin() from public, anon;
revoke all on function private.is_super_admin() from public, anon;
grant execute on function private.is_active_admin() to authenticated;
grant execute on function private.is_super_admin() to authenticated;

-- A pre-existing platform helper was flagged as callable by API roles.
-- It is not part of the invitation platform API and must not be remotely callable.
revoke all on function public.rls_auto_enable() from public, anon, authenticated;

create index if not exists template_event_types_event_type_idx
  on public.template_event_types (event_type_id);
create index if not exists invitations_created_by_idx
  on public.invitations (created_by) where created_by is not null;
create index if not exists invitation_revisions_created_by_idx
  on public.invitation_revisions (created_by) where created_by is not null;
create index if not exists rsvps_guest_id_idx
  on public.rsvps (guest_id) where guest_id is not null;
create index if not exists audit_logs_admin_user_idx
  on public.audit_logs (admin_user_id) where admin_user_id is not null;

commit;