const{T,COL}=require('./src/schema.js'),fs=require('fs');const S=[],ts=Object.keys(T),w=x=>S.push(x);
const ty={t:'text',T:'text',n:'numeric',d:'date',m:'text',b:'boolean',j:'jsonb',r:'text',s:'text'},q=a=>"'{"+a.join(',')+"}'::text[]";
w(`-- Finanse restauracji 1.0: baza danych. Uruchom raz w Supabase: SQL Editor, wklej całość, Run.
-- Kod można uruchomić ponownie. Nie usuwa danych.
begin;

create table if not exists public.members (user_id uuid primary key, email text, name text, role text not null check (role in ('owner','acc','mgr','view')), place_id text, created_at timestamptz not null default now());
create table if not exists public.invites (code text primary key, role text not null check (role in ('owner','acc','mgr','view')), place_id text, created_at timestamptz not null default now());
create table if not exists public.audit (id bigint generated always as identity primary key, t text not null, row_id text not null, op text not null, old jsonb, new jsonb, who text, why text, batch_id text, at timestamptz not null default now());
create index if not exists audit_row on public.audit (t, row_id);
create index if not exists audit_at on public.audit (at desc);

create or replace function public.app_role() returns text language sql stable security definer set search_path = public as $$ select role from members where user_id = auth.uid() $$;
create or replace function public.app_place() returns text language sql stable security definer set search_path = public as $$ select place_id from members where user_id = auth.uid() $$;
`);
for(const t of ts){w(`create table if not exists public.${t} (id text primary key, ver integer not null default 1, created_at timestamptz not null default now(), upd_at timestamptz not null default now(), by_ text, why text${T[t].b?', batch_id text':''});`);
 w(`alter table public.${t} ${T[t].c.map(([c])=>`add column if not exists ${c} ${ty[COL[t][c].k]}`).join(', ')};`)}
w('');
/* klucze obce: sprawdzane na końcu transakcji */
w(`do $$ declare r record; begin
  for r in select * from (values
${ts.flatMap(t=>T[t].c.filter(([c])=>COL[t][c].ref).map(([c])=>`    ('${t}','${c}','${COL[t][c].ref}',${COL[t][c].cas})`)).join(',\n')}
  ) v(t,c,ref,cas) loop
    if not exists (select 1 from pg_constraint where conname = 'fk_' || r.t || '_' || r.c) then
      execute format('alter table public.%I add constraint %I foreign key (%I) references public.%I(id) %s deferrable initially deferred', r.t, 'fk_' || r.t || '_' || r.c, r.c, r.ref, case when r.cas then 'on delete cascade' else '' end);
      execute format('create index if not exists %I on public.%I (%I)', 'ix_' || r.t || '_' || r.c, r.t, r.c);
    end if;
  end loop;
end $$;
create unique index if not exists tx_hash on public.tx (account_id, hash) where hash is not null;`);
for(const t of ts)if(T[t].u)w(`create unique index if not exists ${t}_uq on public.${t} (${T[t].u});`);
w(`
-- zamknięty miesiąc: nie można dodać, zmienić ani usunąć danych bez ponownego otwarcia
create or replace function public.app_closed(p_place text, p_month text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from periods where closed and month = p_month and (p_place is null or place_id = p_place)) $$;

-- wspólny wyzwalacz: wersja wiersza, autor, blokada zamkniętego miesiąca, historia zmian (bez zawartości plików)
create or replace function public.app_row() returns trigger language plpgsql security definer set search_path = public as $$
declare o jsonb; n jsonb; k text; dold jsonb := '{}'; dnew jsonb := '{}'; em text := coalesce(auth.jwt()->>'email','');
begin
  if tg_op = 'INSERT' then new.ver := 1; new.created_at := now(); new.upd_at := now(); new.by_ := em; end if;
  if tg_op = 'UPDATE' then new.id := old.id; new.ver := old.ver + 1; new.created_at := old.created_at; new.upd_at := now(); new.by_ := em; end if;
  if tg_op <> 'INSERT' then o := to_jsonb(old) - 'data' - 'txt'; end if;
  if tg_op <> 'DELETE' then n := to_jsonb(new) - 'data' - 'txt'; end if;
  if tg_op = 'INSERT' then
    insert into audit(t,row_id,op,who,why,batch_id) values (tg_table_name,new.id,'ins',em,new.why,n->>'batch_id'); new.why := null; return new;
  elsif tg_op = 'DELETE' then
    insert into audit(t,row_id,op,old,who,why,batch_id) values (tg_table_name,old.id,'del',o,em,current_setting('app.why',true),o->>'batch_id'); return old;
  end if;
  for k in select jsonb_object_keys(n) loop
    if k not in ('ver','upd_at','by_','why') and (o->k) is distinct from (n->k) then dold := dold || jsonb_build_object(k,o->k); dnew := dnew || jsonb_build_object(k,n->k); end if;
  end loop;
  if dnew <> '{}'::jsonb then insert into audit(t,row_id,op,old,new,who,why,batch_id) values (tg_table_name,new.id,'upd',dold,dnew,em,new.why,n->>'batch_id'); end if;
  new.why := null; return new;
end $$;
do $$ declare t text; begin
  foreach t in array ${q(ts)} loop
    execute format('drop trigger if exists app_row on public.%I', t);
    execute format('create trigger app_row before insert or update or delete on public.%I for each row execute function public.app_row()', t);
  end loop;
end $$;`);
for(const t of ts)if(T[t].p){const m=v=>T[t].p.replace(/%/g,v),pl=T[t].c.some(x=>x[0]==='place_id');w(`create or replace function public.app_lock_${t}() returns trigger language plpgsql as $$
begin
  if tg_op <> 'INSERT' and public.app_closed(${pl?'old.place_id':'null'}, ${m('old')}) then raise exception 'zamkniety okres' using errcode = 'P0001'; end if;
  if tg_op <> 'DELETE' and public.app_closed(${pl?'new.place_id':'null'}, ${m('new')}) then raise exception 'zamkniety okres' using errcode = 'P0001'; end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
drop trigger if exists app_lock on public.${t};
create trigger app_lock before insert or update or delete on public.${t} for each row execute function public.app_lock_${t}();`)}
const mg=ts.filter(t=>T[t].m===1),dict=['firms','places','cats','partners','products','recipes','settings','templates','periods'];
w(`
-- prawa: właściciel i księgowość całość; wspólnik tylko podgląd; menedżer tylko swoja restauracja, bez banku, płac i wyniku
do $$ declare t text; begin
  foreach t in array ${q(ts)} loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists p_full on public.%I', t);
    execute format('drop policy if exists p_view on public.%I', t);
    execute format('drop policy if exists p_mgr on public.%I', t);
    execute format('drop policy if exists p_mgr_ins on public.%I', t);
    execute format('drop policy if exists p_mgr_upd on public.%I', t);
    execute format('create policy p_full on public.%I for all to authenticated using ((select public.app_role()) in (''owner'',''acc'')) with check ((select public.app_role()) in (''owner'',''acc''))', t);
    execute format('create policy p_view on public.%I for select to authenticated using ((select public.app_role()) = ''view'')', t);
  end loop;
  foreach t in array ${q(dict)} loop
    execute format('create policy p_mgr on public.%I for select to authenticated using ((select public.app_role()) = ''mgr'')', t);
  end loop;
  foreach t in array ${q(mg)} loop
    execute format('create policy p_mgr on public.%I for all to authenticated using ((select public.app_role()) = ''mgr'' and place_id = (select public.app_place())) with check ((select public.app_role()) = ''mgr'' and place_id = (select public.app_place()))', t);
  end loop;
end $$;
create policy p_mgr on public.invoices for select to authenticated using ((select public.app_role()) = 'mgr' and place_id = (select public.app_place()));
create policy p_mgr_ins on public.invoices for insert to authenticated with check ((select public.app_role()) = 'mgr' and place_id = (select public.app_place()) and st = 'draft');
create policy p_mgr_upd on public.invoices for update to authenticated using ((select public.app_role()) = 'mgr' and place_id = (select public.app_place()) and st = 'draft') with check ((select public.app_role()) = 'mgr' and place_id = (select public.app_place()) and st = 'draft');
create policy p_mgr on public.lines for select to authenticated using ((select public.app_role()) = 'mgr' and exists (select 1 from public.invoices i where i.id = invoice_id and i.place_id = (select public.app_place())));
create policy p_mgr_ins on public.lines for insert to authenticated with check ((select public.app_role()) = 'mgr' and exists (select 1 from public.invoices i where i.id = invoice_id and i.place_id = (select public.app_place()) and i.st = 'draft'));
create policy p_mgr_upd on public.lines for update to authenticated using ((select public.app_role()) = 'mgr' and exists (select 1 from public.invoices i where i.id = invoice_id and i.place_id = (select public.app_place()) and i.st = 'draft'));
create policy p_mgr on public.files for select to authenticated using ((select public.app_role()) = 'mgr' and place_id = (select public.app_place()));
create policy p_mgr_ins on public.files for insert to authenticated with check ((select public.app_role()) = 'mgr' and place_id = (select public.app_place()));
create policy p_mgr on public.batches for select to authenticated using ((select public.app_role()) = 'mgr' and by_ = auth.jwt()->>'email');
create policy p_mgr_ins on public.batches for insert to authenticated with check ((select public.app_role()) = 'mgr');

alter table public.members enable row level security; alter table public.invites enable row level security; alter table public.audit enable row level security;
drop policy if exists m_sel on public.members; create policy m_sel on public.members for select to authenticated using (user_id = auth.uid() or (select public.app_role()) = 'owner');
drop policy if exists m_del on public.members; create policy m_del on public.members for delete to authenticated using ((select public.app_role()) = 'owner' and user_id <> auth.uid());
drop policy if exists m_upd on public.members; create policy m_upd on public.members for update to authenticated using ((select public.app_role()) = 'owner' and user_id <> auth.uid()) with check ((select public.app_role()) = 'owner');
drop policy if exists i_all on public.invites; create policy i_all on public.invites for all to authenticated using ((select public.app_role()) = 'owner') with check ((select public.app_role()) = 'owner');
drop policy if exists a_sel on public.audit; create policy a_sel on public.audit for select to authenticated using ((select public.app_role()) in ('owner','acc'));

-- zapis paczki zmian w jednej transakcji: albo wszystko, albo nic. Konflikt wersji zatrzymuje zapis.
create or replace function public.app_write(ops jsonb, why text default null) returns jsonb language plpgsql security invoker set search_path = public as $$
declare o jsonb; r jsonb; res jsonb := '[]'; tb text; cl text; n int;
begin
  if public.app_role() is null or public.app_role() = 'view' then raise exception 'forbidden' using errcode = '42501'; end if;
  if jsonb_typeof(ops) <> 'array' or jsonb_array_length(ops) > 5000 then raise exception 'bad ops' using errcode = '22023'; end if;
  perform set_config('app.why', coalesce(why,''), true);
  for o in select x from jsonb_array_elements(ops) with ordinality q(x,i) order by i loop
    tb := o->>'t';
    if tb is null or not (tb = any(${q(ts)})) then raise exception 'bad table' using errcode = '22023'; end if;
    if o->>'op' = 'ins' then
      execute format('insert into public.%I select (jsonb_populate_record(null::public.%I, $1)).* returning to_jsonb(%I) - ''data''', tb, tb, tb) into r using (o->'row') || jsonb_build_object('ver',1,'created_at',now(),'upd_at',now(),'why',why);
    elsif o->>'op' = 'upd' then
      cl := (select string_agg(quote_ident(column_name), ',') from information_schema.columns where table_schema = 'public' and table_name = tb and column_name in (select jsonb_object_keys(o->'row')) and column_name not in ('id','ver','created_at','upd_at','by_'));
      if cl is null then continue; end if;
      execute format('update public.%I t set (%s,why) = (select %s,$4 from jsonb_populate_record(t, $1)) where t.id = $2 and ($3 is null or t.ver = $3) returning to_jsonb(t) - ''data''', tb, cl, cl) into r using o->'row', o->>'id', (o->>'ver')::int, why;
      get diagnostics n = row_count;
      if n = 0 then raise exception 'conflict' using errcode = 'P0002', detail = tb || '/' || (o->>'id'); end if;
    elsif o->>'op' = 'del' then
      if tb = 'files' then raise exception 'files stay' using errcode = '22023'; end if;
      execute format('delete from public.%I where id = $1', tb) using o->>'id';
      r := jsonb_build_object('id', o->>'id', '_del', true);
    else raise exception 'bad op' using errcode = '22023'; end if;
    res := res || jsonb_build_array(jsonb_build_object('t', tb, 'row', r));
  end loop;
  return res;
end $$;

-- cofnięcie całego importu; oryginały plików zostają z oznaczeniem
create or replace function public.app_undo(p_batch text, why text default null) returns integer language plpgsql security invoker set search_path = public as $$
declare tb text; n int; s int := 0;
begin
  if public.app_role() not in ('owner','acc') then raise exception 'forbidden' using errcode = '42501'; end if;
  perform set_config('app.why', coalesce(nullif(why,''),'cofnięcie importu'), true);
  foreach tb in array ${q(['lines','invoices','tx','statements',...ts.filter(t=>T[t].b&&!['lines','invoices','tx','statements','files'].includes(t))])} loop
    execute format('delete from public.%I where batch_id = $1', tb) using p_batch; get diagnostics n = row_count; s := s + n;
  end loop;
  update files set st = 'undo' where batch_id = p_batch;
  update batches set undone = true where id = p_batch;
  return s;
end $$;

-- przywrócenie poprzedniej wersji z historii zmian
create or replace function public.app_restore(p_audit bigint) returns jsonb language plpgsql security invoker set search_path = public as $$
declare a audit; r jsonb;
begin
  if public.app_role() not in ('owner','acc') then raise exception 'forbidden' using errcode = '42501'; end if;
  select * into a from audit where id = p_audit;
  if a.id is null or a.old is null or not (a.t = any(${q(ts)})) then raise exception 'nothing to restore' using errcode = '22023'; end if;
  if a.op = 'del' then r := public.app_write(jsonb_build_array(jsonb_build_object('t',a.t,'op','ins','row',a.old)), 'przywrócono usunięty wpis');
  else r := public.app_write(jsonb_build_array(jsonb_build_object('t',a.t,'op','upd','id',a.row_id,'row',a.old)), 'przywrócono wersję z ' || to_char(a.at at time zone 'Europe/Warsaw','YYYY-MM-DD HH24:MI')); end if;
  return r;
end $$;

-- pierwsza osoba zostaje właścicielem; kolejne wchodzą tylko kodem zaproszenia
create or replace function public.app_claim(p_name text default null) returns text language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not authenticated' using errcode = '42501'; end if;
  lock table members in exclusive mode;
  if exists (select 1 from members where user_id = auth.uid()) then return (select role from members where user_id = auth.uid()); end if;
  if exists (select 1 from members) then return null; end if;
  insert into members(user_id,email,name,role) values (auth.uid(), auth.jwt()->>'email', p_name, 'owner'); return 'owner';
end $$;
create or replace function public.app_invite(p_role text, p_place text default null) returns text language plpgsql security definer set search_path = public as $$
declare c text := substr(replace(gen_random_uuid()::text,'-',''),1,12);
begin
  if public.app_role() is distinct from 'owner' then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_role = 'mgr' and p_place is null then raise exception 'place required' using errcode = '22023'; end if;
  insert into invites(code,role,place_id) values (c,p_role,p_place); return c;
end $$;
create or replace function public.app_join(p_code text, p_name text default null) returns text language plpgsql security definer set search_path = public as $$
declare i invites;
begin
  if auth.uid() is null then raise exception 'not authenticated' using errcode = '42501'; end if;
  if exists (select 1 from members where user_id = auth.uid()) then raise exception 'already member'; end if;
  delete from invites where code = lower(trim(p_code)) and created_at > now() - interval '14 days' returning * into i;
  if i.code is null then raise exception 'invalid code'; end if;
  insert into members(user_id,email,name,role,place_id) values (auth.uid(), auth.jwt()->>'email', p_name, i.role, i.place_id); return i.role;
end $$;

revoke all on all functions in schema public from anon;
revoke all on function public.app_role(), public.app_place(), public.app_closed(text,text), public.app_write(jsonb,text), public.app_undo(text,text), public.app_restore(bigint), public.app_claim(text), public.app_invite(text,text), public.app_join(text,text) from public;
grant execute on function public.app_role(), public.app_place(), public.app_closed(text,text), public.app_write(jsonb,text), public.app_undo(text,text), public.app_restore(bigint), public.app_claim(text), public.app_invite(text,text), public.app_join(text,text) to authenticated;
revoke all on ${[...ts,'members','invites','audit'].map(t=>'public.'+t).join(', ')} from anon;
grant select, insert, update, delete on ${ts.map(t=>'public.'+t).join(', ')}, public.members, public.invites to authenticated;
revoke all on public.audit from authenticated; grant select on public.audit to authenticated;
notify pgrst, 'reload schema';
commit;
select 'Gotowe: baza finansów działa' as wynik;`);
fs.writeFileSync('baza.sql',S.join('\n')+'\n');console.log('sql',S.join('\n').length,'tabel',ts.length);
