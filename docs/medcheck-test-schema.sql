-- REVIEW ONLY. Execute in a dedicated dummy-data Supabase project, not the live checklist database.
create table public.medcheck_medications (
 id uuid primary key, name text not null, name_ar text not null default '', brand text not null default '',
 strength text not null, barcode text not null unique, indications text not null default '', route text not null default '',
 preparation text not null default '', storage text not null default '', after_opening text not null default '',
 precautions text not null default '', reference text not null default '', high_alert boolean not null default false,
 lasa boolean not null default false, approved boolean not null default false, updated_at timestamptz not null default now(),
 batches jsonb not null default '[]'::jsonb check (jsonb_typeof(batches)='array'),
 check (not approved or length(trim(reference))>0)
);
alter table public.medcheck_medications enable row level security;
revoke all on public.medcheck_medications from public, anon, authenticated;
grant select, insert, update, delete on public.medcheck_medications to service_role;

-- Additional field for admin-managed package photos (never returned by the staff API).
alter table public.medcheck_medications add column package_photo text not null default '' check (length(package_photo)<=500000);
