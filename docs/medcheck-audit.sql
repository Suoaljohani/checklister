-- MedCheck audit history and photo flag. Run ONLY in the dedicated smart-ed-medication test project,
-- never in the live checklist database. Safe to run more than once.
create table if not exists public.medcheck_audit (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  action text not null check (action in ('create','update','delete')),
  medication_id uuid not null,
  medication_name text not null default '',
  actor text not null default '',
  changes jsonb not null default '{}'::jsonb
);
create index if not exists medcheck_audit_at_idx on public.medcheck_audit (at desc);
create index if not exists medcheck_audit_med_idx on public.medcheck_audit (medication_id, at desc);
alter table public.medcheck_audit enable row level security;
revoke all on public.medcheck_audit from public, anon, authenticated, service_role;
-- Append-only for the server: it may add and read entries, never edit or delete them.
grant select, insert on public.medcheck_audit to service_role;

-- Lets the medication list say whether a package photo exists without sending the photo itself.
alter table public.medcheck_medications add column if not exists has_photo boolean generated always as (package_photo <> '') stored;
