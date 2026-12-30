-- Kitchen Control: pełne urządzenie bazy (stan z 26.12.2026), bez żadnych danych.
-- Potrzebne tylko do założenia nowego projektu Supabase od zera albo do odtworzenia bazy po awarii:
--   1. ten plik, 2. dodatek_57.sql, dodatek_510.sql, dodatek_64.sql i dodatek_72.sql, 3. funkcja kitchen z ../funkcje/kitchen.js, 4. w programie „Przywróć z pliku”.
-- Działająca baza ma już to wszystko. Można uruchomić ponownie, niczego nie usuwa.
-- dodatek_v5.sql (grafik_pull i ochrona stawek) jest tu już wliczony.

create table if not exists public.restaurants(
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 80),
  created_at timestamptz not null default now());

create table if not exists public.members(
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  email text,
  role text not null,
  created_at timestamptz not null default now(),
  sup text,                 -- dostawca, gdy to jego przedstawiciel
  seen timestamptz,         -- kiedy przedstawiciel ostatnio zaglądał
  primary key (restaurant_id,user_id),
  constraint members_role_check check (role in ('owner','editor','viewer','cook','supplier') and (role<>'supplier' or coalesce(sup,'')<>'')));

create table if not exists public.invites(
  code text primary key,
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  role text not null,
  created_at timestamptz not null default now(),
  sup text,
  constraint invites_role_check check (role in ('editor','viewer','cook','supplier') and (role<>'supplier' or coalesce(sup,'')<>'')));

-- dokumenty aplikacji: products/p1, recipes/r001, graf/m-2027-01, meta/settings…
create table if not exists public.docs(
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  path text not null check (length(path)<200),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (restaurant_id,path));

alter table public.restaurants enable row level security;
alter table public.members enable row level security;
alter table public.invites enable row level security;
alter table public.docs enable row level security;

CREATE OR REPLACE FUNCTION public.has_role(rid uuid, roles text[])
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists(select 1 from public.members where restaurant_id=rid and user_id=auth.uid() and role=any(roles)) $function$;

CREATE OR REPLACE FUNCTION public.avail_pull(p_rid uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare e jsonb; me jsonb; tk jsonb;
begin
  if not public.has_role(p_rid,'{owner,editor,cook}') then raise exception 'forbidden' using errcode = '42501'; end if;
  select data into e from docs where restaurant_id = p_rid and path = 'graf/ekipa';
  select data - 'email' into me from docs where restaurant_id = p_rid and path = 'avail/' || auth.uid();
  select coalesce(jsonb_agg(data->>'p'),'[]'::jsonb) into tk from docs where restaurant_id = p_rid and path like 'avail/%' and path <> 'avail/' || auth.uid() and data->>'p' is not null;
  return jsonb_build_object('p',coalesce((select jsonb_agg(jsonb_build_object('id',x->'id','n',x->'n')) from jsonb_array_elements(case when jsonb_typeof(e->'p') = 'array' then e->'p' else '[]'::jsonb end) x),'[]'::jsonb),
    'closed',coalesce(e->'closed','[]'::jsonb),'dl',coalesce(e->'dl','25'::jsonb),'taken',tk,'me',me);
end $function$;

CREATE OR REPLACE FUNCTION public.avail_save(p_rid uuid, p_data jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare e jsonb; cur jsonb; pth text := 'avail/' || auth.uid(); who text; d jsonb; h jsonb; st jsonb; ok jsonb; res jsonb;
  t text := to_char(now() at time zone 'Europe/Warsaw','YYYY-MM-DD'); mx text := to_char(now() + interval '400 days','YYYY-MM-DD'); cl jsonb;
begin
  if not public.has_role(p_rid,'{cook}') then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or pg_column_size(p_data) > 60000 then raise exception 'bad data' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtext(p_rid::text || '/avail'));
  select data into e from docs where restaurant_id = p_rid and path = 'graf/ekipa';
  cl := case when jsonb_typeof(e->'closed') = 'array' then e->'closed' else '[]'::jsonb end;
  select data into cur from docs where restaurant_id = p_rid and path = pth for update;
  who := coalesce(cur->>'p', p_data->>'p');
  if who is null or not exists (select 1 from jsonb_array_elements(case when jsonb_typeof(e->'p') = 'array' then e->'p' else '[]'::jsonb end) x where x->>'id' = who) then raise exception 'unknown person' using errcode = '22023'; end if;
  if exists (select 1 from docs where restaurant_id = p_rid and path like 'avail/%' and path <> pth and data->>'p' = who) then raise exception 'taken' using errcode = '22023'; end if;
  -- minione dni i zamknięte miesiące zostają bez zmian, reszta z nowego wpisu
  select coalesce(jsonb_object_agg(k,v),'{}'::jsonb) into d from (
    select key k, value v from jsonb_each_text(case when jsonb_typeof(cur->'d') = 'object' then cur->'d' else '{}'::jsonb end) where key < t or cl ? substr(key,1,7)
    union all
    select key, value from jsonb_each_text(case when jsonb_typeof(p_data->'d') = 'object' then p_data->'d' else '{}'::jsonb end)
      where key ~ '^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$' and key >= t and key <= mx and not cl ? substr(key,1,7) and value in ('W','P','U','H')) q;
  select coalesce(jsonb_object_agg(k,case when k < t or cl ? substr(k,1,7) then cur->'h'->k else
      jsonb_build_array(case when jsonb_typeof(p_data->'h'->k->0) = 'number' and (p_data->'h'->k->>0)::numeric between 0 and 30 then p_data->'h'->k->0 else 'null'::jsonb end,
                        case when jsonb_typeof(p_data->'h'->k->1) = 'number' and (p_data->'h'->k->>1)::numeric between 0 and 30 then p_data->'h'->k->1 else 'null'::jsonb end) end),'{}'::jsonb)
    into h from jsonb_each_text(d) x(k,v) where v = 'H';
  select coalesce(jsonb_object_agg(key,value),'{}'::jsonb) into st from jsonb_each(case when jsonb_typeof(cur->'st') = 'object' then cur->'st' else '{}'::jsonb end)
    where d->>key is not distinct from cur->'d'->>key and (d->>key <> 'H' or h->key is not distinct from cur->'h'->key);
  select coalesce(jsonb_object_agg(key,left(value,10)),'{}'::jsonb) into ok from jsonb_each_text(case when jsonb_typeof(p_data->'ok') = 'object' then p_data->'ok' else '{}'::jsonb end) where key ~ '^\d{4}-(0[1-9]|1[0-2])$';
  res := jsonb_build_object('p',who,'d',d,'h',h,'st',st,'ok',ok,'note',left(coalesce(p_data->>'note',''),200),'t',to_char(now() at time zone 'utc','YYYY-MM-DD"T"HH24:MI:SS"Z"'),'email',auth.jwt()->>'email');
  insert into docs(restaurant_id,path,data,updated_at) values (p_rid,pth,res,now()) on conflict (restaurant_id,path) do update set data = excluded.data, updated_at = now();
  return res - 'email';
end $function$;

CREATE OR REPLACE FUNCTION public.cook_pull(p_rid uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.has_role(p_rid,'{cook}') then raise exception 'forbidden' using errcode = '42501'; end if;
  return '[{"path":"meta/ckv","data":{"v":2}}]'::jsonb || coalesce((select jsonb_agg(jsonb_build_object('path', d.path, 'data',
    case split_part(d.path,'/',1)
      when 'products' then (d.data - 'h') || '{"price":1,"h":[]}'::jsonb
      when 'recipes'  then d.data - 'ver'
      when 'fc'       then jsonb_build_object('extra', coalesce(d.data->'extra','[]'::jsonb))
      when 'inv'      then d.data - 'value' - 'sales' - 'sold'
      when 'waste'    then d.data - 'value'
      when 'prod'     then (d.data - 'price')
                           || jsonb_build_object('main', case when jsonb_typeof(d.data->'main') = 'object' then (d.data->'main') - 'costKg' end)
                           || jsonb_build_object('parts', coalesce((select jsonb_agg(x - 'costKg') from jsonb_array_elements(case when jsonb_typeof(d.data->'parts') = 'array' then d.data->'parts' else '[]'::jsonb end) x),'[]'::jsonb))
      else d.data end))
    from docs d
    where d.restaurant_id = p_rid
      and (split_part(d.path,'/',1) in ('products','recipes','maps','items','fc','inv','waste','prod') or d.path in ('meta/fcmode','meta/settings','meta/abc')
           or (d.path like 'ord/%' and d.data->>'d' >= to_char(now() - interval '60 days','YYYY-MM-DD')))), '[]'::jsonb);
end $function$;

CREATE OR REPLACE FUNCTION public.cook_save(p_rid uuid, p_path text, p_data jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare cur jsonb; it jsonb; em text := auth.jwt()->>'email'; nm text;
begin
  if not public.has_role(p_rid,'{cook}') then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_path !~ '^(inv|waste|prod|ord)/[A-Za-z0-9_-]{1,60}$' then raise exception 'forbidden path' using errcode = '42501'; end if;
  if p_path ~ '^ord/' then
    cur := (select data from docs where restaurant_id = p_rid and path = p_path for update);
    if cur is not null and cur->>'st' = 'done' then raise exception 'forbidden' using errcode = '42501'; end if;
    if p_data is null then
      if cur is not null and cur->>'uid' is distinct from auth.uid()::text then raise exception 'forbidden' using errcode = '42501'; end if;
      delete from docs where restaurant_id = p_rid and path = p_path;
      return;
    end if;
    if cur is not null and p_data->>'st' = 'done' then
      update docs set data = cur || jsonb_build_object('st','done','doneBy',em,'doneAt',to_jsonb(now())), updated_at = now() where restaurant_id = p_rid and path = p_path;
      return;
    end if;
    if cur is not null and cur->>'uid' is distinct from auth.uid()::text then raise exception 'forbidden' using errcode = '42501'; end if;
    if jsonb_typeof(p_data) <> 'object' or jsonb_typeof(p_data->'items') is distinct from 'array' or pg_column_size(p_data) > 100000 then raise exception 'bad data' using errcode = '22023'; end if;
    if cur is null and (select count(*) from docs where restaurant_id = p_rid and path like 'ord/%' and data->>'uid' = auth.uid()::text and updated_at > now() - interval '1 day') >= 50 then raise exception 'limit' using errcode = '22023'; end if;
    it := (select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('pid',left(x->>'pid',80),'name',left(x->>'name',200),'sup',left(coalesce(x->>'sup',''),60),'unit',left(coalesce(x->>'unit',''),10),'q',x->'q')))
           from (select x from jsonb_array_elements(p_data->'items') x where jsonb_typeof(x) = 'object' and coalesce(x->>'name','') <> '' and jsonb_typeof(x->'q') = 'number' and (x->>'q')::numeric > 0 and (x->>'q')::numeric <= 100000 limit 400) y);
    if it is null then raise exception 'bad data' using errcode = '22023'; end if;
    nm := (select p->>'n' from docs a, docs e, jsonb_array_elements(case when jsonb_typeof(e.data->'p') = 'array' then e.data->'p' else '[]'::jsonb end) p
           where a.restaurant_id = p_rid and a.path = 'avail/' || auth.uid() and e.restaurant_id = p_rid and e.path = 'graf/ekipa' and p->>'id' = a.data->>'p' limit 1);
    insert into docs(restaurant_id,path,data,updated_at)
      values (p_rid, p_path, jsonb_build_object('d',coalesce(cur->>'d',to_char(now() at time zone 'Europe/Warsaw','YYYY-MM-DD')),'ts',coalesce(cur->'ts',to_jsonb(now())),'by',em,'uid',auth.uid(),'who',coalesce(nm,''),'st','new','note',left(coalesce(p_data->>'note',''),300),'items',it), now())
    on conflict (restaurant_id,path) do update set data = excluded.data, updated_at = now();
    return;
  end if;
  if p_data is null then
    if p_path !~ '^waste/' then raise exception 'forbidden' using errcode = '42501'; end if;
    delete from docs where restaurant_id = p_rid and path = p_path;
    return;
  end if;
  if jsonb_typeof(p_data) <> 'object' or pg_column_size(p_data) > 200000 then raise exception 'bad data' using errcode = '22023'; end if;
  insert into docs(restaurant_id,path,data,updated_at)
    values (p_rid, p_path, p_data - 'value' - 'sales' - 'sold' - 'price', now())
  on conflict (restaurant_id,path) do update
    set data = (docs.data - 'value') || (excluded.data), updated_at = now();
end $function$;

CREATE OR REPLACE FUNCTION public.create_restaurant(p_name text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare rid uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  insert into restaurants(name) values (trim(p_name)) returning id into rid;
  insert into members(restaurant_id,user_id,email,role) values (rid,auth.uid(),auth.jwt()->>'email','owner');
  return rid;
end $function$;

CREATE OR REPLACE FUNCTION public.grafik_pull(p_rid uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select case when public.has_role(p_rid,'{owner,editor,cook}')
    then coalesce((select data->'p' from public.docs where restaurant_id=p_rid and path='graf/ekipa'),'[]'::jsonb)
    else '[]'::jsonb end $function$;

CREATE OR REPLACE FUNCTION public.join_restaurant(p_code text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare rid uuid; r text; s text;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select restaurant_id, role, sup into rid, r, s from invites where code = lower(trim(p_code)) for update;
  if rid is null then raise exception 'invalid code'; end if;
  if exists (select 1 from members where restaurant_id = rid and user_id = auth.uid()) then raise exception 'already member'; end if;
  delete from invites where code = lower(trim(p_code));
  insert into members(restaurant_id,user_id,email,role,sup) values (rid,auth.uid(),auth.jwt()->>'email',r,s);
  return rid;
end $function$;

CREATE OR REPLACE FUNCTION public.new_invite(p_rid uuid, p_role text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare c text;
begin
  if not public.has_role(p_rid,'{owner}') then raise exception 'forbidden'; end if;
  if p_role not in ('editor','viewer','cook') then raise exception 'bad role'; end if;
  c := substr(replace(gen_random_uuid()::text,'-',''),1,12);
  insert into invites(code,restaurant_id,role) values (c,p_rid,p_role);
  return c;
end $function$;

CREATE OR REPLACE FUNCTION public.new_supplier_invite(p_rid uuid, p_sup text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare c text;
begin
  if not public.has_role(p_rid,'{owner}') then raise exception 'forbidden' using errcode = '42501'; end if;
  if not exists (select 1 from docs where restaurant_id = p_rid and path like 'products/%' and data->>'sup' = p_sup) then raise exception 'unknown supplier'; end if;
  c := substr(replace(gen_random_uuid()::text,'-',''),1,12);
  insert into invites(code,restaurant_id,role,sup) values (c,p_rid,'supplier',p_sup);
  return c;
end $function$;

CREATE OR REPLACE FUNCTION public.supplier_pull(p_rid uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare s text; d0 text := to_char(now() - interval '100 days','YYYY-MM-DD'); out jsonb;
begin
  update members set seen = now() where restaurant_id = p_rid and user_id = auth.uid() and role = 'supplier' returning sup into s;
  if s is null then raise exception 'forbidden' using errcode = '42501'; end if;
  with
  t as (select path, data from docs where restaurant_id = p_rid and path like 'tick/%' and data->>'sup' = s),
  g as (select path, data from docs where restaurant_id = p_rid and path like 'nego/%' and data->>'sup' = s and data->>'st' = 'ok'),
  used as (select data->>'pid' pid from t union select k from g, jsonb_object_keys(case when jsonb_typeof(g.data->'rows') = 'object' then g.data->'rows' else '{}'::jsonb end) k),
  p as (select d.path, d.data, coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('d',e->'d','p',e->'p','q',e->'q','f',e->'f','n',e->'n')) order by e->>'d')
          from jsonb_array_elements(case when jsonb_typeof(d.data->'h') = 'array' then d.data->'h' else '[]'::jsonb end) e
          where e->>'d' >= d0 and e->>'s' is distinct from 'S'),'[]'::jsonb) h
        from docs d where d.restaurant_id = p_rid and d.path like 'products/%' and d.data->>'sup' = s)
  select jsonb_agg(jsonb_build_object('path',x.path,'data',x.data)) into out from (
    select 'meta/sup' path, jsonb_build_object('sup',s) as data
    union all select p.path, jsonb_build_object('id',p.data->'id','name',p.data->'name','code',p.data->'code','cat',p.data->'cat','sup',s,'unit',p.data->'unit','price',p.data->'price','date',p.data->'date','key','','min',0,'stock',0,'h',p.h)
      from p where jsonb_array_length(p.h) > 0 or substr(p.path,10) in (select pid from used where pid is not null)
    union all select g.path, jsonb_build_object('sup',s,'d',g.data->'d','from',g.data->'from','st','ok','ap',g.data->'ap','rows',
        coalesce((select jsonb_object_agg(k, jsonb_build_object('o',v->'o','n',v->'n','q',v->'q','name',v->'name','unit',v->'unit')) from jsonb_each(case when jsonb_typeof(g.data->'rows') = 'object' then g.data->'rows' else '{}'::jsonb end) r(k,v)),'{}'::jsonb)) from g
    union all select d.path, jsonb_build_object('sup',s,'no',d.data->'no','date',d.data->'date','total',d.data->'total','lines',
        coalesce((select jsonb_agg(jsonb_build_object('name',l->'name','qty',l->'qty','unit',l->'unit','price',l->'price','pid',l->'pid','code',l->'code','n',l->'n')) from jsonb_array_elements(case when jsonb_typeof(d.data->'lines') = 'array' then d.data->'lines' else '[]'::jsonb end) l),'[]'::jsonb))
      from docs d where d.restaurant_id = p_rid and d.path like 'invo/%' and d.data->>'sup' = s and d.data->>'date' >= d0
        and not exists (select 1 from regexp_split_to_table(coalesce((select e.data->>'excl' from docs e where e.restaurant_id = p_rid and e.path = 'meta/settings'),''),'[,;]+') w
          where trim(w) <> '' and position(translate(lower(trim(w)),'ąćęłńóśźżĄĆĘŁŃÓŚŹŻ','acelnoszzacelnoszz') in translate(lower(coalesce(d.data->>'addr','')),'ąćęłńóśźżĄĆĘŁŃÓŚŹŻ','acelnoszzacelnoszz')) > 0)
    union all select t.path, t.data from t) x;
  return coalesce(out,'[]'::jsonb);
end $function$;

CREATE OR REPLACE FUNCTION public.supplier_save(p_rid uuid, p_path text, p_data jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare s text; cur jsonb; a jsonb := p_data->'ans'; clean jsonb; em text := auth.jwt()->>'email'; pr numeric; dt text; pid text;
begin
  select sup into s from members where restaurant_id = p_rid and user_id = auth.uid() and role = 'supplier';
  if s is null then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or p_path !~ '^tick/[A-Za-z0-9_-]{1,120}$' then raise exception 'forbidden' using errcode = '42501'; end if;
  select data into cur from docs where restaurant_id = p_rid and path = p_path for update;
  if cur is null and p_path !~ '^tick/(u_|z_)' then raise exception 'forbidden' using errcode = '42501'; end if;
  if cur is not null and (cur->>'sup' is distinct from s or cur->>'st' = 'done') then raise exception 'forbidden' using errcode = '42501'; end if;
  if cur is null and (select count(*) from docs where restaurant_id = p_rid and path like 'tick/%' and data->>'sup' = s) >= 1000 then raise exception 'limit' using errcode = '22023'; end if;
  if cur is null and p_path ~ '^tick/z_' then
    pr := case when jsonb_typeof(p_data->'p') = 'number' then (p_data->>'p')::numeric end;
    dt := case when p_data->>'from' ~ '^\d{4}-\d\d-\d\d$' then p_data->>'from' end;
    if pr is null or pr <= 0 or pr > 100000 or dt is null then raise exception 'bad data' using errcode = '22023'; end if;
    select substr(path,10) into pid from docs where restaurant_id = p_rid and path = 'products/' || (p_data->>'pid') and data->>'sup' = s;
    insert into docs(restaurant_id,path,data,updated_at) values (p_rid,p_path,jsonb_strip_nulls(jsonb_build_object('sup',s,'t','zapowiedz','st','open','pid',pid,'name',left(p_data->>'name',200),'unit',left(p_data->>'unit',10),'p',round(pr,2),'from',dt,'msg',left(p_data->>'msg',500),'at',to_jsonb(now()),'by',em)),now());
    return;
  end if;
  if a is null or a->>'k' is null or a->>'k' not in ('fix','corr','no','price') then raise exception 'bad data' using errcode = '22023'; end if;
  pr := case when jsonb_typeof(a->'p') = 'number' then (a->>'p')::numeric end;
  if a->>'k' = 'price' and (pr is null or pr <= 0 or pr > 100000) then raise exception 'bad data' using errcode = '22023'; end if;
  clean := jsonb_strip_nulls(jsonb_build_object('k',a->>'k','p',round(pr,2),'from',case when a->>'from' ~ '^\d{4}-\d\d-\d\d$' then a->>'from' end,'msg',left(a->>'msg',500),'at',to_jsonb(now()),'by',em));
  if cur is null then
    insert into docs(restaurant_id,path,data,updated_at) values (p_rid,p_path,jsonb_build_object('sup',s,'t','umowa','st','open','at',to_jsonb(now()),'ans',clean),now());
  else
    update docs set data = cur || jsonb_build_object('ans',clean), updated_at = now() where restaurant_id = p_rid and path = p_path;
  end if;
end $function$;

-- kto co widzi i zmienia bezpośrednio; kucharz i przedstawiciel tylko przez funkcje powyżej
drop policy if exists r_sel on public.restaurants; create policy r_sel on public.restaurants for select to authenticated using (public.has_role(id,'{owner,editor,viewer,cook,supplier}'));
drop policy if exists r_upd on public.restaurants; create policy r_upd on public.restaurants for update to authenticated using (public.has_role(id,'{owner}')) with check (public.has_role(id,'{owner}'));
drop policy if exists r_del on public.restaurants; create policy r_del on public.restaurants for delete to authenticated using (public.has_role(id,'{owner}'));
drop policy if exists m_sel on public.members; create policy m_sel on public.members for select to authenticated using (user_id=auth.uid() or public.has_role(restaurant_id,'{owner}'));
drop policy if exists m_upd on public.members; create policy m_upd on public.members for update to authenticated using (public.has_role(restaurant_id,'{owner}') and user_id<>auth.uid()) with check (public.has_role(restaurant_id,'{owner}') and user_id<>auth.uid());
drop policy if exists m_del on public.members; create policy m_del on public.members for delete to authenticated using (public.has_role(restaurant_id,'{owner}') and user_id<>auth.uid());
drop policy if exists i_sel on public.invites; create policy i_sel on public.invites for select to authenticated using (public.has_role(restaurant_id,'{owner}'));
drop policy if exists i_del on public.invites; create policy i_del on public.invites for delete to authenticated using (public.has_role(restaurant_id,'{owner}'));
drop policy if exists d_sel on public.docs; create policy d_sel on public.docs for select to authenticated using (public.has_role(restaurant_id,'{owner,editor}') or (path !~ '^(graf|avail|backups)/' and public.has_role(restaurant_id,'{viewer}')));
drop policy if exists d_tajne on public.docs; create policy d_tajne on public.docs as restrictive for select to authenticated using (path !~ '^(graf|sales|backups)/' or public.has_role(restaurant_id,'{owner,editor}'));
drop policy if exists d_ins on public.docs; create policy d_ins on public.docs for insert to authenticated with check (public.has_role(restaurant_id,'{owner,editor}'));
drop policy if exists d_upd on public.docs; create policy d_upd on public.docs for update to authenticated using (public.has_role(restaurant_id,'{owner,editor}')) with check (public.has_role(restaurant_id,'{owner,editor}'));
drop policy if exists d_del on public.docs; create policy d_del on public.docs for delete to authenticated using (public.has_role(restaurant_id,'{owner,editor}'));

revoke all on public.restaurants, public.members, public.invites, public.docs from anon, authenticated, public;
grant select,update,delete on public.restaurants, public.members to authenticated;
grant select,delete on public.invites to authenticated;
grant select,insert,update,delete on public.docs to authenticated;
revoke execute on function public.avail_pull(uuid), public.avail_save(uuid,jsonb), public.cook_pull(uuid), public.cook_save(uuid,text,jsonb), public.create_restaurant(text), public.grafik_pull(uuid), public.has_role(uuid,text[]), public.join_restaurant(text), public.new_invite(uuid,text), public.new_supplier_invite(uuid,text), public.supplier_pull(uuid), public.supplier_save(uuid,text,jsonb) from public, anon;
grant execute on function public.avail_pull(uuid), public.avail_save(uuid,jsonb), public.cook_pull(uuid), public.cook_save(uuid,text,jsonb), public.create_restaurant(text), public.grafik_pull(uuid), public.has_role(uuid,text[]), public.join_restaurant(text), public.new_invite(uuid,text), public.new_supplier_invite(uuid,text), public.supplier_pull(uuid), public.supplier_save(uuid,text,jsonb) to authenticated;

-- zmiany na żywo (Realtime)
do $$ begin
  begin alter publication supabase_realtime add table public.docs; exception when duplicate_object then null; end;
end $$;
notify pgrst, 'reload schema';
