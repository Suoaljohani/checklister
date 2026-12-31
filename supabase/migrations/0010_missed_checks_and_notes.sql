-- N/C marks, per-employee statistics and admin notes. Safe to run more than once. Run after 0009_shift_handovers.sql.
-- Only adds columns and a table; no record is changed.

-- Weekdays (0 = Sunday) a checklist must be checked on. Null = every day, [] = never marked N/C.
do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'checklists' and column_name = 'required_days') then
    alter table public.checklists add column required_days jsonb;
    -- Weekly sheets are not due every day.
    update public.checklists set required_days = '[]'::jsonb where title_en ilike '%weekly%';
  end if;
end $$;

-- Checklists counted in an employee's statistics. Null = all.
alter table public.employees add column if not exists tracked_checklists jsonb;

-- Notes from the admin about a check. The employee must confirm reading before the next check of that list.
create table if not exists public.check_notes (
  id text primary key,
  submission_id text not null,
  checklist_id text not null,
  employee_id text not null,
  record_at timestamptz not null,
  text text not null,
  read_at timestamptz,
  sort integer not null default 0,
  created_at timestamptz not null default now()
);
alter table public.check_notes enable row level security;
revoke all on public.check_notes from anon, authenticated;

create or replace function private.chk_table(p_table text)
returns text language plpgsql immutable set search_path = ''
as $$
begin
  if p_table not in ('departments', 'checklists', 'submissions', 'employees', 'news', 'maintenance_reports', 'shift_handovers', 'check_notes') then
    raise exception 'unknown table %', p_table;
  end if;
  return p_table;
end $$;

notify pgrst, 'reload schema';
