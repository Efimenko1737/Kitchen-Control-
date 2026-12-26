-- Kitchen Control 5.7, dodatek do bazy (część 1 z 2): powiadomienia na telefon, kto już widział grafik,
-- nowe hasła dla ekipy i zgłoszenia błędów programu.
-- Supabase → SQL Editor → New query → wklej całość → Run. Można uruchomić ponownie, niczego nie usuwa.

-- telefony, które chcą powiadomień; dostęp tylko przez funkcje poniżej
create table if not exists public.push_subs(
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  person text,
  seen_at timestamptz not null default now(),
  primary key (restaurant_id,endpoint));
create index if not exists push_subs_ep on public.push_subs(endpoint);

-- klucze do podpisywania powiadomień; tworzy je i czyta tylko funkcja kitchen
create table if not exists public.push_keys(
  id int primary key default 1 check (id=1),
  pub text not null,
  priv text not null,
  created_at timestamptz not null default now());

-- kiedy kto ostatnio oglądał swój grafik (bez niepotwierdzonych zmian)
create table if not exists public.grafik_seen(
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  at timestamptz not null default now(),
  primary key (restaurant_id,user_id));

-- błędy programu z telefonów ekipy, trzymane 30 dni
create table if not exists public.app_err(
  id bigint generated always as identity primary key,
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  at timestamptz not null default now(),
  txt text not null);
create index if not exists app_err_r on public.app_err(restaurant_id,at desc);

alter table public.push_subs enable row level security;
alter table public.push_keys enable row level security;
alter table public.grafik_seen enable row level security;
alter table public.app_err enable row level security;
revoke all on public.push_subs, public.push_keys, public.grafik_seen, public.app_err from public, anon, authenticated;
grant select on public.push_keys to service_role;

-- 1. Dla aplikacji: klucz publiczny (pusty, dopóki część 2 nie jest gotowa).
create or replace function public.push_key() returns text
language sql stable security definer set search_path='' as $$ select pub from public.push_keys where id=1 $$;

-- 2. Ten telefon chce powiadomień. Kucharz dostaje swoje zmiany; właściciel i edytor podają, kim są w grafiku.
create or replace function public.push_save(p_rid uuid,p_endpoint text,p_p256dh text,p_auth text,p_person text default null) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not public.has_role(p_rid,'{owner,editor,cook}') then raise exception 'forbidden'; end if;
  if coalesce(length(p_endpoint),0) not between 20 and 1000 or p_endpoint !~ '^https://(fcm\.googleapis\.com|jmt17\.google\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com)/'
    or coalesce(p_p256dh,'') !~ '^[A-Za-z0-9_-]{87}$' or coalesce(p_auth,'') !~ '^[A-Za-z0-9_-]{22}$' then raise exception 'bad subscription'; end if;
  delete from public.push_subs where endpoint=p_endpoint and user_id<>auth.uid();  -- na tym telefonie zalogował się ktoś inny
  insert into public.push_subs(restaurant_id,user_id,endpoint,p256dh,auth,person)
    values (p_rid,auth.uid(),p_endpoint,p_p256dh,p_auth,nullif(left(trim(coalesce(p_person,'')),60),''))
    on conflict (restaurant_id,endpoint) do update set user_id=excluded.user_id,p256dh=excluded.p256dh,auth=excluded.auth,person=excluded.person,seen_at=now();
  delete from public.push_subs s where s.restaurant_id=p_rid and s.user_id=auth.uid() and s.endpoint in  -- najwyżej 8 urządzeń na osobę
    (select x.endpoint from public.push_subs x where x.restaurant_id=p_rid and x.user_id=auth.uid() order by x.seen_at desc,x.endpoint offset 8);
end $$;

-- 3. Ten telefon już ich nie chce: w jednej restauracji albo (p_rid pusty, przy wylogowaniu) we wszystkich.
create or replace function public.push_del(p_rid uuid,p_endpoint text) returns void
language sql security definer set search_path='' as $$ delete from public.push_subs where endpoint=p_endpoint and user_id=auth.uid() and (p_rid is null or restaurant_id=p_rid) $$;

-- 4. Telefony restauracji razem z imieniem z grafiku. Kto odszedł z restauracji, znika sam.
create or replace function public.push_list(p_rid uuid) returns table(endpoint text,p256dh text,auth text,user_id uuid,person text)
language sql stable security definer set search_path='' as $$
  select s.endpoint,s.p256dh,s.auth,s.user_id,case when m.role='cook' then d.data->>'p' else coalesce(s.person,d.data->>'p') end
  from public.push_subs s
  join public.members m on m.restaurant_id=s.restaurant_id and m.user_id=s.user_id and m.role in ('owner','editor','cook')
  left join public.docs d on d.restaurant_id=s.restaurant_id and d.path='avail/'||s.user_id::text
  where s.restaurant_id=p_rid $$;

-- 5. Pracownik obejrzał swój aktualny grafik.
create or replace function public.grafik_ok(p_rid uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not public.has_role(p_rid,'{owner,editor,cook}') then raise exception 'forbidden'; end if;
  insert into public.grafik_seen(restaurant_id,user_id) values (p_rid,auth.uid()) on conflict (restaurant_id,user_id) do update set at=now();
end $$;

-- 6. Dla właściciela i edytora: imię z grafiku → n = ile telefonów z powiadomieniami, s = kiedy ostatnio oglądał grafik.
create or replace function public.push_who(p_rid uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not public.has_role(p_rid,'{owner,editor}') then raise exception 'forbidden'; end if;
  return coalesce((select jsonb_object_agg(x.p,jsonb_build_object('n',x.n,'s',x.s)) from (
    select u.p,sum(u.n) as n,max(u.s) as s from (
      select l.person as p,1 as n,(select g.at from public.grafik_seen g where g.restaurant_id=p_rid and g.user_id=l.user_id) as s from public.push_list(p_rid) l
      union all
      select d.data->>'p',0,g.at from public.members m
        join public.docs d on d.restaurant_id=m.restaurant_id and d.path='avail/'||m.user_id::text
        left join public.grafik_seen g on g.restaurant_id=m.restaurant_id and g.user_id=m.user_id
        where m.restaurant_id=p_rid) u
    where u.p is not null group by u.p) x),'{}'::jsonb);
end $$;

-- 7. Zgłoszenie błędu programu: krótki opis techniczny, najwyżej 20 na osobę dziennie.
create or replace function public.err_save(p_rid uuid,p_txt text) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not exists(select 1 from public.members m where m.restaurant_id=p_rid and m.user_id=auth.uid()) then raise exception 'forbidden'; end if;
  delete from public.app_err e where e.restaurant_id=p_rid and e.at<now()-interval '30 days';
  if (select count(*) from public.app_err e where e.user_id=auth.uid() and e.at>now()-interval '1 day')<20 and trim(coalesce(p_txt,''))<>'' then
    insert into public.app_err(restaurant_id,user_id,txt) values (p_rid,auth.uid(),left(p_txt,600)); end if;
end $$;
create or replace function public.err_list(p_rid uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not public.has_role(p_rid,'{owner}') then raise exception 'forbidden'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('t',x.at,'x',x.txt) order by x.at desc) from (select e.at,e.txt from public.app_err e where e.restaurant_id=p_rid order by e.at desc limit 30) x),'[]'::jsonb);
end $$;

-- 8. Tylko dla funkcji kitchen: komu wysłać, zapis kluczy, usuwanie wyłączonych telefonów.
create or replace function public.push_for(p_rid uuid,p_uid uuid,p_own boolean) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare r text;
begin
  select m.role into r from public.members m where m.restaurant_id=p_rid and m.user_id=p_uid;
  if r is null or not (p_own or r in ('owner','editor')) then raise exception 'forbidden'; end if;
  return coalesce((select jsonb_agg(to_jsonb(l)) from public.push_list(p_rid) l where not p_own or l.user_id=p_uid),'[]'::jsonb);
end $$;
create or replace function public.push_init(p_uid uuid,p_pub text,p_priv text) returns text
language plpgsql security definer set search_path='' as $$
begin
  if not exists(select 1 from public.members m where m.user_id=p_uid and m.role='owner') then raise exception 'forbidden'; end if;
  insert into public.push_keys(id,pub,priv) values (1,p_pub,p_priv) on conflict (id) do nothing;
  return (select k.pub from public.push_keys k where k.id=1);
end $$;
create or replace function public.push_drop(p_endpoints text[]) returns void
language sql security definer set search_path='' as $$ delete from public.push_subs where endpoint=any(p_endpoints) $$;

-- 9. Tylko dla funkcji kitchen: czy właściciel może ustawić tej osobie nowe hasło.
-- Tak: kucharz albo podgląd z jego restauracji. Nie: konto używane też w cudzej restauracji albo z większymi prawami.
create or replace function public.pass_ok(p_rid uuid,p_uid uuid,p_who uuid) returns text
language plpgsql stable security definer set search_path='' as $$
begin
  if not exists(select 1 from public.members m where m.restaurant_id=p_rid and m.user_id=p_uid and m.role='owner')
    or not exists(select 1 from public.members m where m.restaurant_id=p_rid and m.user_id=p_who and m.role in ('cook','viewer')) then raise exception 'forbidden'; end if;
  if exists(select 1 from public.members m where m.user_id=p_who and (m.role not in ('cook','viewer') or not exists(
    select 1 from public.members o where o.restaurant_id=m.restaurant_id and o.user_id=p_uid and o.role='owner'))) then raise exception 'other restaurant'; end if;
  return 'ok';
end $$;

revoke execute on function public.push_key(), public.push_save(uuid,text,text,text,text), public.push_del(uuid,text), public.push_who(uuid), public.grafik_ok(uuid), public.err_save(uuid,text), public.err_list(uuid),
  public.push_list(uuid), public.push_for(uuid,uuid,boolean), public.push_init(uuid,text,text), public.push_drop(text[]), public.pass_ok(uuid,uuid,uuid) from public, anon, authenticated;
grant execute on function public.push_key(), public.push_save(uuid,text,text,text,text), public.push_del(uuid,text), public.push_who(uuid), public.grafik_ok(uuid), public.err_save(uuid,text), public.err_list(uuid) to authenticated;
grant execute on function public.push_for(uuid,uuid,boolean), public.push_init(uuid,text,text), public.push_drop(text[]), public.pass_ok(uuid,uuid,uuid) to service_role;
notify pgrst, 'reload schema';
