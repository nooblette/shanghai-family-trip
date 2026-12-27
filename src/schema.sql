-- 상하이 여행 체크리스트: 비밀 여행 코드 + 항목별 동기화
-- 테이블은 API에 노출되지 않는 trip 스키마에 두고, 공개 함수 두 개로만 접근합니다.
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create schema if not exists trip;
revoke all on schema trip from public, anon, authenticated;

create table if not exists trip.config (
  id boolean primary key default true check (id),
  code_hash text,              -- 여행 코드의 bcrypt 해시 (원문은 저장하지 않음)
  content_key text not null    -- 일정 본문을 푸는 열쇠
);
create table if not exists trip.attempts (
  id bigint generated always as identity primary key,
  at timestamptz not null default clock_timestamp()
);
create table if not exists trip.devices (
  token_hash bytea primary key, -- 기기 토큰의 해시
  created_at timestamptz not null default now(),
  last_seen timestamptz not null default now()
);
create table if not exists trip.items (
  k text primary key,
  v jsonb not null,
  ts bigint not null
);
alter table trip.config enable row level security;
alter table trip.attempts enable row level security;
alter table trip.devices enable row level security;
alter table trip.items enable row level security;
revoke all on all tables in schema trip from public, anon, authenticated;

insert into trip.config (content_key) values ('__CONTENT_KEY__')
on conflict (id) do update set content_key = excluded.content_key;

-- 코드 설정 (SQL Editor 전용). 바꾸면 모든 기기가 다시 코드를 입력해야 합니다.
create or replace function trip.set_code(p text) returns text
language plpgsql set search_path = '' as $$
begin
  if p is null or p !~ '^[0-9]{6}$' then raise exception '코드는 6자리 숫자여야 합니다'; end if;
  update trip.config set code_hash = extensions.crypt(p, extensions.gen_salt('bf', 10)) where id;
  delete from trip.devices where true;
  delete from trip.attempts where true;
  return '여행 코드를 설정했습니다';
end $$;
revoke all on function trip.set_code(text) from public, anon, authenticated;

-- 코드 확인: 틀린 시도는 전체 합산 15분에 5번, 하루 30번까지
create or replace function public.trip_open(p_code text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare c trip.config; n15 int; n24 int; a bigint; t text;
begin
  if p_code is null or p_code !~ '^[0-9]{6}$' then return '{"ok":false,"why":"format"}'; end if;
  if not pg_catalog.pg_try_advisory_xact_lock(20270116) then return '{"ok":false,"why":"busy"}'; end if;
  delete from trip.attempts where at < clock_timestamp() - interval '1 day';
  select count(*) filter (where at > clock_timestamp() - interval '15 minutes'), count(*) into n15, n24 from trip.attempts;
  if n24 >= 30 then return '{"ok":false,"why":"day"}'; end if;
  if n15 >= 5 then return '{"ok":false,"why":"wait"}'; end if;
  select * into c from trip.config where id;
  if c.code_hash is null then return '{"ok":false,"why":"setup"}'; end if;
  insert into trip.attempts default values returning id into a;
  if extensions.crypt(p_code, c.code_hash) <> c.code_hash then
    return jsonb_build_object('ok', false, 'why', 'code', 'left', least(4 - n15, 29 - n24));
  end if;
  delete from trip.attempts where id = a;
  t := encode(extensions.gen_random_bytes(32), 'hex');
  insert into trip.devices (token_hash) values (extensions.digest(t, 'sha256'));
  return jsonb_build_object('ok', true, 'token', t, 'key', c.content_key);
end $$;

-- 항목별 동기화: 더 나중에 바꾼 쪽이 남습니다
create or replace function public.trip_sync(p_token text, p_changes jsonb default '[]') returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare lim bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint + 60000;
begin
  update trip.devices set last_seen = now() where token_hash = extensions.digest(coalesce(p_token, ''), 'sha256');
  if not found then return '{"ok":false,"why":"token"}'; end if;
  if jsonb_typeof(p_changes) is distinct from 'array' or length(p_changes::text) > 200000 then
    return '{"ok":false,"why":"size"}';
  end if;
  insert into trip.items as i (k, v, ts)
  select distinct on (e->>'k') e->>'k', e->'v', least((e->>'ts')::numeric::bigint, lim)
  from jsonb_array_elements(p_changes) e
  where e->>'k' ~ '^[ui]:[A-Za-z0-9:]{1,80}$'
    and jsonb_typeof(e->'v') = 'object' and length((e->'v')::text) <= 600
    and e->>'ts' ~ '^[0-9]{1,15}$'
  order by e->>'k', (e->>'ts')::numeric desc
  on conflict (k) do update set v = excluded.v, ts = excluded.ts where excluded.ts > i.ts;
  if (select count(*) from trip.items) > 3000 then raise exception 'too many items'; end if;
  return jsonb_build_object('ok', true, 'items',
    (select coalesce(jsonb_agg(jsonb_build_object('k', k, 'v', v, 'ts', ts)), '[]') from trip.items));
end $$;

revoke all on function public.trip_open(text), public.trip_sync(text, jsonb) from public, authenticated;
grant execute on function public.trip_open(text), public.trip_sync(text, jsonb) to anon;
notify pgrst, 'reload schema';
