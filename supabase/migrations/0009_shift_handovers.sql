-- Shift endorsement with two codes. Safe to run more than once. Run after 0008_maintenance_reports.sql.
-- One row per nurse; an endorsement is complete when two rows point at each other (peer_id).
create table if not exists public.shift_handovers (
  id text primary key,
  department_id text not null,
  department_name text not null,
  role text not null check (role in ('out', 'in')),
  employee_id text not null,
  employee_name text not null,
  employee_no text not null default '',
  code text not null,
  expires_at timestamptz not null,
  peer_id text,
  peer_at timestamptz,
  attempts integer not null default 0,
  cancelled boolean not null default false,
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists shift_handovers_created_idx on public.shift_handovers (created_at desc);
alter table public.shift_handovers enable row level security;
revoke all on public.shift_handovers from anon, authenticated;

create or replace function private.chk_table(p_table text)
returns text language plpgsql immutable set search_path = ''
as $$
begin
  if p_table not in ('departments', 'checklists', 'submissions', 'employees', 'news', 'maintenance_reports', 'shift_handovers') then
    raise exception 'unknown table %', p_table;
  end if;
  return p_table;
end $$;

-- Rows of a time range only, so phones waiting for the other nurse stay fast as history grows.
create or replace function public.chk_handovers(p_secret text, p_from timestamptz, p_to timestamptz)
returns jsonb language plpgsql security definer set search_path = ''
as $$
begin
  perform private.chk_auth(p_secret);
  return (
    select coalesce(jsonb_agg(to_jsonb(h.*) order by h.created_at desc), '[]'::jsonb)
    from public.shift_handovers h
    where h.created_at >= p_from and h.created_at < p_to
  );
end $$;

notify pgrst, 'reload schema';
