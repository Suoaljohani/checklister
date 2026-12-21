-- Maintenance incident reports. Apply after 0007_fast_submissions.sql.
create table if not exists public.maintenance_reports (
  id text primary key,
  department_id text not null default '',
  department_name text not null,
  device_name text not null,
  description text not null default '',
  urgency text not null default 'routine' check (urgency in ('routine', 'urgent')),
  status text not null default 'new' check (status in ('new', 'maintenance_contacted', 'in_progress', 'resolved')),
  reporter_id text not null,
  reporter_name text not null,
  admin_note text not null default '',
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists maintenance_reports_created_idx on public.maintenance_reports (created_at desc);
create index if not exists maintenance_reports_status_idx on public.maintenance_reports (status, created_at desc);
alter table public.maintenance_reports enable row level security;
revoke all on public.maintenance_reports from anon, authenticated;

create or replace function private.chk_table(p_table text)
returns text language plpgsql immutable set search_path = ''
as $$
begin
  if p_table not in ('departments', 'checklists', 'submissions', 'employees', 'news', 'maintenance_reports') then
    raise exception 'unknown table %', p_table;
  end if;
  return p_table;
end $$;
