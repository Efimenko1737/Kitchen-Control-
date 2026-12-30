-- Kitchen Control 7.2: porządek w dostępach. Można uruchomić ponownie, niczego nie usuwa. Wymaga dodatku 6.4.
-- 1. Kod zaproszenia działa 7 dni także na serwerze, nie tylko w programie.
-- 2. „Podgląd właściciela”: rola viewer z dostępem 'wyn' czyta sprzedaż, grafik, inwentaryzacje i historię, niczego nie zmienia.
--    Zwykły podgląd nie widzi sprzedaży nigdzie (dotąd dało się ją odczytać z inwentaryzacji).
-- 3. Pracownik poprawia i usuwa tylko własne wpisy (inwentaryzacja, straty, rozbiór) i tylko przez dobę.
-- 4. Pracownik nie dostaje celów food cost i telefonów dostawców.
alter table public.members drop constraint if exists members_acc_check;
alter table public.members add constraint members_acc_check check (acc is null or acc <@ array['rec','ciasto','stan','zam','roz','bar','wyn']);
alter table public.invites drop constraint if exists invites_acc_check;
alter table public.invites add constraint invites_acc_check check (acc is null or acc <@ array['rec','ciasto','stan','zam','roz','bar','wyn']);

create or replace function public.join_restaurant(p_code text) returns uuid language plpgsql security definer set search_path to 'public' as $function$
declare rid uuid; r text; s text; a text[];
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select restaurant_id, role, sup, acc into rid, r, s, a from invites where code = lower(trim(p_code)) and created_at > now() - interval '7 days' for update;
  if rid is null then raise exception 'invalid code'; end if;
  if exists (select 1 from members where restaurant_id = rid and user_id = auth.uid()) then raise exception 'already member'; end if;
  delete from invites where code = lower(trim(p_code));
  insert into members(restaurant_id,user_id,email,role,sup,acc) values (rid,auth.uid(),auth.jwt()->>'email',r,s,case when r in ('cook','viewer') then coalesce(a,'{}') end);
  return rid;
end $function$;

-- kto czyta sprzedaż, koszt ekipy i wynik
create or replace function public.sees_money(p_rid uuid) returns boolean language sql stable security definer set search_path to 'public' as $function$
  select exists(select 1 from public.members where restaurant_id = p_rid and user_id = auth.uid() and (role in ('owner','editor') or role = 'viewer' and 'wyn' = any(coalesce(acc,'{}')))) $function$;
create or replace function public.new_invite_view(p_rid uuid, p_wyn boolean) returns text language plpgsql security definer set search_path to 'public' as $function$
declare c text;
begin
  if not public.has_role(p_rid,'{owner}') then raise exception 'forbidden' using errcode = '42501'; end if;
  c := substr(replace(gen_random_uuid()::text,'-',''),1,12);
  insert into invites(code,restaurant_id,role,acc) values (c,p_rid,'viewer',case when p_wyn then '{wyn}'::text[] else '{}'::text[] end);
  return c;
end $function$;
drop policy if exists d_sel on public.docs; create policy d_sel on public.docs for select to authenticated using (public.has_role(restaurant_id,'{owner,editor}') or (path !~ '^(avail|backups)/' and public.has_role(restaurant_id,'{viewer}')));
drop policy if exists d_tajne on public.docs; create policy d_tajne on public.docs as restrictive for select to authenticated using ((path !~ '^(graf|sales|inv|bar-inv|log|backups)/' or public.sees_money(restaurant_id)) and (path !~ '^backups/' or public.has_role(restaurant_id,'{owner,editor}')));

create or replace function public.cook_pull(p_rid uuid) returns jsonb language plpgsql stable security definer set search_path to 'public' as $function$
declare a text[] := public.my_acc(p_rid);
begin
  if a is null then raise exception 'forbidden' using errcode = '42501'; end if;
  return jsonb_build_array(jsonb_build_object('path','meta/ckv','data',jsonb_build_object('v',3,'acc',to_jsonb(a)))) || coalesce((select jsonb_agg(jsonb_build_object('path', d.path, 'data',
    case x.c
      when 'products' then (d.data - 'h') || '{"price":1,"h":[]}'::jsonb
      when 'recipes'  then d.data - 'ver'
      when 'fc'       then jsonb_build_object('extra', coalesce(d.data->'extra','[]'::jsonb))
      when 'inv'      then d.data - 'value' - 'sales' - 'sold'
      when 'waste'    then d.data - 'value'
      when 'prod'     then (d.data - 'price')
                           || jsonb_build_object('main', case when jsonb_typeof(d.data->'main') = 'object' then (d.data->'main') - 'costKg' end)
                           || jsonb_build_object('parts', coalesce((select jsonb_agg(y - 'costKg') from jsonb_array_elements(case when jsonb_typeof(d.data->'parts') = 'array' then d.data->'parts' else '[]'::jsonb end) y),'[]'::jsonb))
      when 'meta'     then case when d.path = 'meta/settings' and not a && '{rec,stan,zam,roz}'
                           then jsonb_strip_nulls(jsonb_build_object('name', d.data->'name', 'dough', case when 'ciasto' = any(a) then d.data->'dough' end)) else d.data - 'tgt' - 'tgtS' - 'tgtC' - 'supC' end
      else d.data end))
    from docs d cross join lateral (select d.path like 'bar-%' as b, regexp_replace(split_part(d.path,'/',1),'^bar-','') as c, regexp_replace(d.path,'^bar-','') as p) x
    where d.restaurant_id = p_rid and (
      (not x.b and (x.p = 'meta/settings'
        or (x.c in ('products','items') or x.p = 'meta/abc') and a && '{rec,stan,zam,roz}'
        or (x.c in ('recipes','maps','fc') or x.p = 'meta/fcmode') and 'rec' = any(a)
        or x.c = 'inv' and a && '{stan,zam}' or x.c = 'waste' and 'stan' = any(a) or x.c = 'prod' and 'roz' = any(a)
        or x.c = 'ord' and 'zam' = any(a) and d.data->>'d' >= to_char(now() - interval '60 days','YYYY-MM-DD')))
      or (x.b and 'bar' = any(a) and (x.c in ('products','items','recipes','maps','fc','inv','waste') or x.p in ('meta/settings','meta/abc','meta/fcmode')
        or x.c = 'ord' and d.data->>'d' >= to_char(now() - interval '60 days','YYYY-MM-DD'))))), '[]'::jsonb);
end $function$;

create or replace function public.cook_save(p_rid uuid, p_path text, p_data jsonb) returns void language plpgsql security definer set search_path to 'public' as $function$
declare a text[] := public.my_acc(p_rid); c text := regexp_replace(split_part(p_path,'/',1),'^bar-',''); cur jsonb; ts timestamptz; it jsonb; em text := auth.jwt()->>'email'; nm text;
begin
  if a is null then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_path !~ '^((bar-)?(inv|waste|ord)|prod)/[A-Za-z0-9_-]{1,60}$' then raise exception 'forbidden path' using errcode = '42501'; end if;
  if not (case when p_path like 'bar-%' then 'bar' when c = 'ord' then 'zam' when c = 'prod' then 'roz' else 'stan' end = any(a)) then raise exception 'forbidden' using errcode = '42501'; end if;
  if c = 'ord' then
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
    if cur is null and (select count(*) from docs where restaurant_id = p_rid and (path like 'ord/%' or path like 'bar-ord/%') and data->>'uid' = auth.uid()::text and updated_at > now() - interval '1 day') >= 50 then raise exception 'limit' using errcode = '22023'; end if;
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
  -- wpis, który już jest: tylko własny i tylko przez dobę od założenia; resztę poprawia szef
  select data, updated_at into cur, ts from docs where restaurant_id = p_rid and path = p_path for update;
  if cur is not null and (cur->>'uid' is distinct from auth.uid()::text or coalesce(case when cur->>'ct' ~ '^\d{4}-\d\d-\d\dT' then (cur->>'ct')::timestamptz end, ts) < now() - interval '1 day') then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_data is null then
    if c <> 'waste' then raise exception 'forbidden' using errcode = '42501'; end if;
    delete from docs where restaurant_id = p_rid and path = p_path;
    return;
  end if;
  if jsonb_typeof(p_data) <> 'object' or pg_column_size(p_data) > 200000 then raise exception 'bad data' using errcode = '22023'; end if;
  -- autora i chwilę założenia wpisuje serwer
  it := (p_data - 'value' - 'sales' - 'sold' - 'price' - 'uid' - 'by' - 'ct') || jsonb_build_object('uid',auth.uid(),'by',em);
  insert into docs(restaurant_id,path,data,updated_at) values (p_rid, p_path, it || jsonb_build_object('ct',to_jsonb(now())), now())
  on conflict (restaurant_id,path) do update set data = (docs.data - 'value') || it, updated_at = now();
end $function$;

-- jedno konto zakłada najwyżej 20 restauracji
create or replace function public.create_restaurant(p_name text) returns uuid language plpgsql security definer set search_path to 'public' as $function$
declare rid uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if (select count(*) from members where user_id = auth.uid() and role = 'owner') >= 20 then raise exception 'limit' using errcode = '22023'; end if;
  insert into restaurants(name) values (trim(p_name)) returning id into rid;
  insert into members(restaurant_id,user_id,email,role) values (rid,auth.uid(),auth.jwt()->>'email','owner');
  return rid;
end $function$;

revoke execute on function public.sees_money(uuid), public.new_invite_view(uuid,boolean) from public, anon;
grant execute on function public.sees_money(uuid), public.new_invite_view(uuid,boolean) to authenticated;
notify pgrst, 'reload schema';
