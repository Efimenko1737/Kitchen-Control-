-- Kitchen Control 7.8: rezerwacje stolików. Można uruchomić ponownie, niczego nie usuwa. Wymaga dodatku 7.3.
-- 1. Pracownik dostaje rezerwacje tych lokali firmy, w których jest w grafiku (rez_pull). Kto nie jest w żadnym grafiku, widzi swój lokal,
--    a kto już nie pracuje (data „do” w ekipie), nie widzi nic.
-- 2. Nowy dostęp „tel”: telefony gości i zaznaczanie, kto potwierdził. Włącza go właściciel, każdej osobie osobno.
-- 3. Telefony leżą osobno (rez/t-…): zwykły podgląd i pracownik bez „tel” ich nie przeczytają, także wprost z bazy.
-- 4. Potwierdzenia zapisuje serwer, po jednym (rez_mark), więc dwie osoby dzwoniące naraz nie nadpiszą sobie pracy.
alter table public.members drop constraint if exists members_acc_check;
alter table public.members add constraint members_acc_check check (acc is null or acc <@ array['rec','ciasto','stan','zam','roz','bar','wyn','tel']);
alter table public.invites drop constraint if exists invites_acc_check;
alter table public.invites add constraint invites_acc_check check (acc is null or acc <@ array['rec','ciasto','stan','zam','roz','bar','wyn','tel']);

drop policy if exists d_tajne on public.docs; create policy d_tajne on public.docs as restrictive for select to authenticated using ((path !~ '^((graf|sales|inv|bar-inv|log|backups)/|rez/t-)' or public.sees_money(restaurant_id)) and (path !~ '^backups/' or public.has_role(restaurant_id,'{owner,editor}')));

-- lokale, których rezerwacje widzi zalogowany pracownik restauracji p_rid. Drugi lokal tylko wtedy, gdy obie restauracje są połączone po obu stronach
create or replace function public.rez_where(p_rid uuid) returns setof uuid language plpgsql stable security definer set search_path to 'public' as $function$
declare who text; g jsonb;
begin
  select data->>'p' into who from docs where restaurant_id = p_rid and path = 'avail/' || auth.uid();
  if who is not null then select data into g from docs where restaurant_id = p_rid and path = 'graf/ustawienia'; end if;
  if coalesce(g->'people'->who->>'do','') ~ '^\d{4}-\d\d-\d\d$' and g->'people'->who->>'do' < to_char(now() at time zone 'Europe/Warsaw','YYYY-MM-DD') then return; end if;
  return query select distinct x.id from (
      select case when l.value->>'rs' ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then (l.value->>'rs')::uuid else p_rid end as id
      from jsonb_each(case when jsonb_typeof(g->'locs') = 'object' then g->'locs' else '{}'::jsonb end) l
      where l.value->'team' ? who and coalesce(l.value->>'hid','') in ('','0','false')) x
    where x.id = p_rid or exists (select 1 from docs a, docs b where a.restaurant_id = p_rid and a.path = 'meta/settings' and a.data->'sis' ? x.id::text
      and b.restaurant_id = x.id and b.path = 'meta/settings' and b.data->'sis' ? p_rid::text);
  if not found then return next p_rid; end if;
end $function$;

-- rezerwacje dla pracownika: od wczoraj, a telefony od dziś i tylko z dostępem „tel”.
-- p_v = odcisk tego, co program już ma: gdy nic się nie zmieniło, odpowiedź jest pusta, więc telefon nie pobiera w kółko całej listy
create or replace function public.rez_pull(p_rid uuid, p_v text default '') returns jsonb language plpgsql stable security definer set search_path to 'public' as $function$
declare a text[] := public.my_acc(p_rid); d0 text := to_char(now() at time zone 'Europe/Warsaw','YYYY-MM-DD'); d1 text := to_char((now() at time zone 'Europe/Warsaw') - interval '1 day','YYYY-MM-DD'); v text; l jsonb;
begin
  if a is null then raise exception 'forbidden' using errcode = '42501'; end if;
  with r as (select x.id, coalesce(nullif(trim(s.data->>'name'),''),x.name) as n from public.rez_where(p_rid) w(id) join restaurants x on x.id = w.id left join docs s on s.restaurant_id = x.id and s.path = 'meta/settings'
      where exists (select 1 from docs z where z.restaurant_id = x.id and z.path = 'rez/stan')),
    d as (select r.id, r.n, d.path, d.data, d.updated_at from r join docs d on d.restaurant_id = r.id and (d.path = 'rez/stan'
      or d.path ~ '^rez/(p-)?\d{4}-\d\d-\d\d$' and right(d.path,10) >= d1
      or 'tel' = any(a) and d.path ~ '^rez/t-\d{4}-\d\d-\d\d$' and right(d.path,10) >= d0)),
    o as (select id, n, jsonb_object_agg(substr(path,5),data) as docs from d group by id, n)
  select (select md5(coalesce(string_agg(id::text || n || path || updated_at::text,',' order by id, path),'') || a::text) from d),
    (select jsonb_agg(jsonb_build_object('id',id,'n',n,'docs',docs) order by id <> p_rid, n) from o) into v, l;
  if v = p_v then return jsonb_build_object('v',v); end if;
  return jsonb_build_object('v',v,'L',coalesce(l,'[]'::jsonb));
end $function$;

-- po telefonie: ok = potwierdzona, no = nie odbiera, x = odwołana, puste = usuń oznaczenie. Kto i kiedy, wpisuje serwer
create or replace function public.rez_mark(p_rid uuid, p_day text, p_id text, p_s text) returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare h uuid; who text := 'szef'; m jsonb; r jsonb;
begin
  if not public.has_role(p_rid,'{owner,editor}') then
    select x.restaurant_id into h from members x where x.user_id = auth.uid() and x.role = 'cook' and 'tel' = any(x.acc) and p_rid in (select public.rez_where(x.restaurant_id)) order by x.restaurant_id <> p_rid limit 1;
    if h is null then raise exception 'forbidden' using errcode = '42501'; end if;
    who := coalesce((select p->>'n' from docs a, docs e, jsonb_array_elements(case when jsonb_typeof(e.data->'p') = 'array' then e.data->'p' else '[]'::jsonb end) p
      where a.restaurant_id = h and a.path = 'avail/' || auth.uid() and e.restaurant_id = h and e.path = 'graf/ekipa' and p->>'id' = a.data->>'p' limit 1), split_part(auth.jwt()->>'email','@',1), '');
  end if;
  if coalesce(p_day,'') !~ '^\d{4}-\d\d-\d\d$' or coalesce(p_id,'') !~ '^[a-z0-9]{4,24}$' or coalesce(p_s,'?') not in ('','ok','no','x') then raise exception 'bad data' using errcode = '22023'; end if;
  if not exists (select 1 from docs d, jsonb_array_elements(case when jsonb_typeof(d.data->'g') = 'array' then d.data->'g' else '[]'::jsonb end) g where d.restaurant_id = p_rid and d.path = 'rez/' || p_day and g->>'h' = p_id) then raise exception 'rez not found' using errcode = 'P0002'; end if;
  m := case when p_s = '' then '{}'::jsonb else jsonb_build_object(p_id,jsonb_build_object('s',p_s,'t',to_jsonb(now()),'u',left(who,40))) end;
  insert into docs as d (restaurant_id,path,data,updated_at) values (p_rid,'rez/p-' || p_day,jsonb_build_object('m',m),clock_timestamp())
    on conflict (restaurant_id,path) do update set data = jsonb_build_object('m',((case when jsonb_typeof(d.data->'m') = 'object' then d.data->'m' else '{}'::jsonb end) - p_id) || m), updated_at = clock_timestamp()
    returning d.data into r;
  return r;
end $function$;

revoke execute on function public.rez_where(uuid), public.rez_pull(uuid,text), public.rez_mark(uuid,text,text,text) from public, anon, authenticated;
grant execute on function public.rez_pull(uuid,text), public.rez_mark(uuid,text,text,text) to authenticated;
create or replace function public.kc_ver() returns int language sql stable set search_path to 'public' as $function$ select 78 $function$;
notify pgrst, 'reload schema';
