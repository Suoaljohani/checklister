-- Faster record lists. Safe to run more than once. Run after 0006_news.sql.
-- Lists used to build every full record (photos and signatures included) and drop them afterwards,
-- which timed out once DLC photos piled up. Now photos and signatures are only read when asked for:
--   withSignature = include signatures, withPhotos = include photos.
-- The app fetches photos one record at a time (chk_get), so no single response gets too big.

create or replace function public.chk_submissions(p_secret text, p_filter jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
set statement_timeout = '30s'
as $$
declare
  r jsonb;
  with_sig boolean := coalesce((p_filter ->> 'withSignature')::boolean, false);
  with_photos boolean := coalesce((p_filter ->> 'withPhotos')::boolean, false);
begin
  perform private.chk_auth(p_secret);
  select coalesce(jsonb_agg(
           jsonb_build_object(
             'id', s.id,
             'checklist_id', s.checklist_id,
             'department_id', s.department_id,
             'employee_name', s.employee_name,
             'employee_no', s.employee_no,
             'submitted_at', s.submitted_at,
             'values', s."values",
             'flagged', s.flagged,
             'note', s.note,
             'shift_code', s.shift_code,
             'shift_date', s.shift_date,
             'signature', case when with_sig then s.signature else '' end,
             'photos', case when with_photos then coalesce(s.photos, '{}'::jsonb) else '{}'::jsonb end
           )
           order by s.submitted_at desc), '[]'::jsonb)
  into r
  from (
    select x.id, x.checklist_id, x.department_id, x.employee_name, x.employee_no, x.submitted_at, x."values",
           x.flagged, x.note, x.shift_code, x.shift_date,
           case when with_sig then x.signature else '' end as signature,
           case when with_photos then x.photos else null end as photos
    from public.submissions x
    where (p_filter ->> 'checklist_id' is null or x.checklist_id = p_filter ->> 'checklist_id')
      and (p_filter ->> 'department_id' is null or x.department_id = p_filter ->> 'department_id')
      and (p_filter ->> 'from' is null or x.submitted_at >= (p_filter ->> 'from')::timestamptz)
      and (p_filter ->> 'to' is null or x.submitted_at < (p_filter ->> 'to')::timestamptz)
    order by x.submitted_at desc
    limit coalesce((p_filter ->> 'limit')::int, 5000)
  ) s;
  return r;
end $$;
