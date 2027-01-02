-- 상하이 여행: 바뀐 일정 저장 (src/schema.sql을 실행한 뒤 한 번 실행합니다)
-- 기존 테이블, 준비물 동기화 함수, 여행 코드는 건드리지 않습니다.
-- 일정은 기기에서 암호화한 글자로만 들어오므로 DB에서는 내용을 읽을 수 없습니다.
create table if not exists trip.plans (
  k text primary key check (k in ('d1', 'd2', 'd3')),
  v text not null check (length(v) <= 120000),
  ts bigint not null
);
alter table trip.plans enable row level security;
revoke all on trip.plans from public, anon, authenticated;

-- 날짜별 일정 동기화: 더 나중에 바꾼 쪽이 남습니다
create or replace function public.trip_plan_sync(p_token text, p_changes jsonb default '[]') returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare lim bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint + 60000;
begin
  update trip.devices set last_seen = now() where token_hash = extensions.digest(coalesce(p_token, ''), 'sha256');
  if not found then return '{"ok":false,"why":"token"}'; end if;
  if jsonb_typeof(p_changes) is distinct from 'array' or length(p_changes::text) > 400000 or jsonb_array_length(p_changes) > 3 then
    return '{"ok":false,"why":"size"}';
  end if;
  insert into trip.plans as i (k, v, ts)
  select distinct on (e->>'k') e->>'k', e->>'v', least((e->>'ts')::numeric::bigint, lim)
  from jsonb_array_elements(p_changes) e
  where e->>'k' in ('d1', 'd2', 'd3')
    and jsonb_typeof(e->'v') = 'string' and e->>'v' ~ '^[A-Za-z0-9+/=.]+$' and length(e->>'v') <= 120000
    and e->>'ts' ~ '^[0-9]{1,15}$'
  order by e->>'k', (e->>'ts')::numeric desc
  on conflict (k) do update set v = excluded.v, ts = excluded.ts where excluded.ts > i.ts;
  return jsonb_build_object('ok', true, 'items',
    (select coalesce(jsonb_agg(jsonb_build_object('k', k, 'v', v, 'ts', ts) order by k), '[]') from trip.plans));
end $$;
revoke all on function public.trip_plan_sync(text, jsonb) from public, authenticated;
grant execute on function public.trip_plan_sync(text, jsonb) to anon;
notify pgrst, 'reload schema';
