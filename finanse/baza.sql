-- Finanse restauracji 1.0: baza danych. Uruchom raz w Supabase: SQL Editor, wklej całość, Run.
-- Kod można uruchomić ponownie. Nie usuwa danych.
begin;

create table if not exists public.members (user_id uuid primary key, email text, name text, role text not null check (role in ('owner','acc','mgr','view')), place_id text, created_at timestamptz not null default now());
create table if not exists public.invites (code text primary key, role text not null check (role in ('owner','acc','mgr','view')), place_id text, created_at timestamptz not null default now());
create table if not exists public.audit (id bigint generated always as identity primary key, t text not null, row_id text not null, op text not null, old jsonb, new jsonb, who text, why text, batch_id text, at timestamptz not null default now());
create index if not exists audit_row on public.audit (t, row_id);
create index if not exists audit_at on public.audit (at desc);

create or replace function public.app_role() returns text language sql stable security definer set search_path = public as $$ select role from members where user_id = auth.uid() $$;
create or replace function public.app_place() returns text language sql stable security definer set search_path = public as $$ select place_id from members where user_id = auth.uid() $$;

create table if not exists public.firms (id text primary key, ver integer not null default 1, created_at timestamptz not null default now(), upd_at timestamptz not null default now(), by_ text, why text);
alter table public.firms add column if not exists name text, add column if not exists nip text, add column if not exists note text;
create table if not exists public.places (id text primary key, ver integer not null default 1, created_at timestamptz not null default now(), upd_at timestamptz not null default now(), by_ text, why text);
alter table public.places add column if not exists name text, add column if not exists short text, add column if not exists firm_id text, add column if not exists addr text, add column if not exists off text, add column if not exists active boolean;
create table if not exists public.accounts (id text primary key, ver integer not null default 1, created_at timestamptz not null default now(), upd_at timestamptz not null default now(), by_ text, why text);
alter table public.accounts add column if not exists name text, add column if not exists kind text, add column if not exists iban text, add column if not exists cur text, add column if not exists firm_id text, add column if not exists place_id text, add column if not exists open numeric, add column if not exists open_d date;
create table if not exists public.cats (id text primary key, ver integer not null default 1, created_at timestamptz not null default now(), upd_at timestamptz not null default now(), by_ text, why text);
alter table public.cats add column if not exists name text, add column if not exists grp text, add column if not exists beh text, add column if not exists dir text, add column if not exists rep text, add column if not exists nodoc boolean, add column if not exists active boolean;
create table if not exists public.partners (id text primary key, ver integer not null default 1, created_at timestamptz not null default now(), upd_at timestamptz not null default now(), by_ text, why text);
alter table public.partners add column if not exists name text, add column if not exists nip text, add column if not exists iban text, add column if not exists cat_id text, add column if not exists place_id text, add column if not exists split jsonb, add column if not exists days numeric, add column if not exists alias text, add column if not exists note text;
create table if not exists public.products (id text primary key, ver integer not null default 1, created_at timestamptz not null default now(), upd_at timestamptz not null default now(), by_ text, why text);
alter table public.products add column if not exists name text, add column if not exists grp text, add column if not exists unit text, add column if not exists cat_id text, add column if not exists alias text, add column if not exists note text;
create table if not exists public.batches (id text primary key, ver integer not null default 1, created_at timestamptz not null default now(), upd_at timestamptz not null default now(), by_ text, why text);
alter table public.batches add column if not exists name text, add column if not exists kind text, add column if not exists cnt numeric, add column if not exists undone boolean, add column if not exists info jsonb;
create table if not exists public.files (id text primary key, ver integer not null default 1, created_at timestamptz not null default now(), upd_at timestamptz not null default now(), by_ text, why text, batch_id text);
alter table public.files add column if not exists name text, add column if not exists mime text, add column if not exists size numeric, add column if not exists sha text, add column if not exists kind text, add column if not exists st text, add column if not exists place_id text, add column if not exists txt text, add column if not exists data text, add column if not exists note text;
create table if not exists public.invoices (id text primary key, ver integer not null default 1, created_at timestamptz not null default now(), upd_at timestamptz not null default now(), by_ text, why text, batch_id text);
alter table public.invoices add column if not exists kind text, add column if not exists typ text, add column if not exists st text, add column if not exists no text, add column if not exists ksef text, add column if not exists kor_no text, add column if not exists partner_id text, add column if not exists partner text, add column if not exists nip text, add column if not exists buyer text, add column if not exists iban text, add column if not exists issue date, add column if not exists sale date, add column if not exists due date, add column if not exists month text, add column if not exists pay text, add column if not exists paid_doc boolean, add column if not exists cur text, add column if not exists fx numeric, add column if not exists net numeric, add column if not exists vat numeric, add column if not exists gross numeric, add column if not exists ded numeric, add column if not exists cat_id text, add column if not exists place_id text, add column if not exists split jsonb, add column if not exists offpos boolean, add column if not exists src text, add column if not exists file_id text, add column if not exists chk jsonb, add column if not exists note text;
create table if not exists public.lines (id text primary key, ver integer not null default 1, created_at timestamptz not null default now(), upd_at timestamptz not null default now(), by_ text, why text, batch_id text);
alter table public.lines add column if not exists invoice_id text, add column if not exists n numeric, add column if not exists name text, add column if not exists code text, add column if not exists qty numeric, add column if not exists unit text, add column if not exists price numeric, add column if not exists disc numeric, add column if not exists net numeric, add column if not exists rate text, add column if not exists vat numeric, add column if not exists base numeric, add column if not exists bunit text, add column if not exists product_id text, add column if not exists cat_id text, add column if not exists place_id text;
create table if not exists public.statements (id text primary key, ver integer not null default 1, created_at timestamptz not null default now(), upd_at timestamptz not null default now(), by_ text, why text, batch_id text);
alter table public.statements add column if not exists account_id text, add column if not exists no text, add column if not exists d_from date, add column if not exists d_to date, add column if not exists open numeric, add column if not exists close numeric, add column if not exists cur text, add column if not exists cnt numeric, add column if not exists ok boolean, add column if not exists file_id text, add column if not exists note text;
create table if not exists public.tx (id text primary key, ver integer not null default 1, created_at timestamptz not null default now(), upd_at timestamptz not null default now(), by_ text, why text, batch_id text);
alter table public.tx add column if not exists account_id text, add column if not exists d date, add column if not exists amount numeric, add column if not exists cur text, add column if not exists partner text, add column if not exists iban text, add column if not exists title text, add column if not exists ref text, add column if not exists hash text, add column if not exists cat_id text, add column if not exists place_id text, add column if not exists split jsonb, add column if not exists partner_id text, add column if not exists incost boolean, add column if not exists st text, add column if not exists pair_id text, add column if not exists statement_id text, add column if not exists note text;
create table if not exists public.links (id text primary key, ver integer not null default 1, created_at timestamptz not null default now(), upd_at timestamptz not null default now(), by_ text, why text);
alter table public.links add column if not exists invoice_id text, add column if not exists tx_id text, add column if not exists amount numeric, add column if not exists how text, add column if not exists note text;
create table if not exists public.sales (id text primary key, ver integer not null default 1, created_at timestamptz not null default now(), upd_at timestamptz not null default now(), by_ text, why text, batch_id text);
alter table public.sales add column if not exists place_id text, add column if not exists d date, add column if not exists net numeric, add column if not exists vat numeric, add column if not exists gross numeric, add column if not exists food numeric, add column if not exists bev numeric, add column if not exists cash numeric, add column if not exists card numeric, add column if not exists online numeric, add column if not exists voucher numeric, add column if not exists otherpay numeric, add column if not exists receipts numeric, add column if not exists guests numeric, add column if not exists disc numeric, add column if not exists voids numeric, add column if not exists refunds numeric, add column if not exists service numeric, add column if not exists tips numeric, add column if not exists fiscal numeric, add column if not exists term numeric, add column if not exists counted numeric, add column if not exists st text, add column if not exists note text;
create table if not exists public.sale_items (id text primary key, ver integer not null default 1, created_at timestamptz not null default now(), upd_at timestamptz not null default now(), by_ text, why text, batch_id text);
alter table public.sale_items add column if not exists place_id text, add column if not exists d date, add column if not exists d_to date, add column if not exists name text, add column if not exists cat text, add column if not exists qty numeric, add column if not exists net numeric, add column if not exists gross numeric, add column if not exists disc numeric, add column if not exists recipe_id text;
create table if not exists public.sale_parts (id text primary key, ver integer not null default 1, created_at timestamptz not null default now(), upd_at timestamptz not null default now(), by_ text, why text, batch_id text);
alter table public.sale_parts add column if not exists place_id text, add column if not exists d date, add column if not exists d_to date, add column if not exists dim text, add column if not exists key text, add column if not exists gross numeric, add column if not exists net numeric, add column if not exists receipts numeric, add column if not exists guests numeric, add column if not exists disc numeric, add column if not exists voids numeric;
create table if not exists public.costs (id text primary key, ver integer not null default 1, created_at timestamptz not null default now(), upd_at timestamptz not null default now(), by_ text, why text, batch_id text);
alter table public.costs add column if not exists name text, add column if not exists kind text, add column if not exists month text, add column if not exists amount numeric, add column if not exists cat_id text, add column if not exists place_id text, add column if not exists split jsonb, add column if not exists est boolean, add column if not exists invoice_id text, add column if not exists note text;
create table if not exists public.plans (id text primary key, ver integer not null default 1, created_at timestamptz not null default now(), upd_at timestamptz not null default now(), by_ text, why text);
alter table public.plans add column if not exists name text, add column if not exists kind text, add column if not exists partner_id text, add column if not exists cat_id text, add column if not exists place_id text, add column if not exists split jsonb, add column if not exists amount numeric, add column if not exists every text, add column if not exists day numeric, add column if not exists d_from date, add column if not exists d_to date, add column if not exists index_d date, add column if not exists index_p numeric, add column if not exists notice_d date, add column if not exists file_id text, add column if not exists active boolean, add column if not exists note text;
create table if not exists public.loans (id text primary key, ver integer not null default 1, created_at timestamptz not null default now(), upd_at timestamptz not null default now(), by_ text, why text);
alter table public.loans add column if not exists name text, add column if not exists partner_id text, add column if not exists place_id text, add column if not exists principal numeric, add column if not exists balance numeric, add column if not exists bal_d date, add column if not exists cap_m numeric, add column if not exists int_m numeric, add column if not exists d_to date, add column if not exists note text;
create table if not exists public.assets (id text primary key, ver integer not null default 1, created_at timestamptz not null default now(), upd_at timestamptz not null default now(), by_ text, why text);
alter table public.assets add column if not exists name text, add column if not exists place_id text, add column if not exists d date, add column if not exists value numeric, add column if not exists months numeric, add column if not exists invoice_id text, add column if not exists note text;
create table if not exists public.balances (id text primary key, ver integer not null default 1, created_at timestamptz not null default now(), upd_at timestamptz not null default now(), by_ text, why text);
alter table public.balances add column if not exists name text, add column if not exists side text, add column if not exists kind text, add column if not exists d date, add column if not exists amount numeric, add column if not exists place_id text, add column if not exists note text;
create table if not exists public.budgets (id text primary key, ver integer not null default 1, created_at timestamptz not null default now(), upd_at timestamptz not null default now(), by_ text, why text);
alter table public.budgets add column if not exists place_id text, add column if not exists month text, add column if not exists row text, add column if not exists amount numeric, add column if not exists kind text;
create table if not exists public.rules (id text primary key, ver integer not null default 1, created_at timestamptz not null default now(), upd_at timestamptz not null default now(), by_ text, why text);
alter table public.rules add column if not exists name text, add column if not exists field text, add column if not exists pat text, add column if not exists side text, add column if not exists cat_id text, add column if not exists place_id text, add column if not exists split jsonb, add column if not exists partner_id text, add column if not exists active boolean;
create table if not exists public.recipes (id text primary key, ver integer not null default 1, created_at timestamptz not null default now(), upd_at timestamptz not null default now(), by_ text, why text);
alter table public.recipes add column if not exists name text, add column if not exists place_id text, add column if not exists grp text, add column if not exists cat text, add column if not exists gross numeric, add column if not exists rate numeric, add column if not exists items jsonb, add column if not exists cost numeric, add column if not exists min numeric, add column if not exists alias text, add column if not exists active boolean, add column if not exists note text;
create table if not exists public.stocks (id text primary key, ver integer not null default 1, created_at timestamptz not null default now(), upd_at timestamptz not null default now(), by_ text, why text, batch_id text);
alter table public.stocks add column if not exists place_id text, add column if not exists d date, add column if not exists grp text, add column if not exists value numeric, add column if not exists items jsonb, add column if not exists note text;
create table if not exists public.waste (id text primary key, ver integer not null default 1, created_at timestamptz not null default now(), upd_at timestamptz not null default now(), by_ text, why text, batch_id text);
alter table public.waste add column if not exists place_id text, add column if not exists d date, add column if not exists kind text, add column if not exists name text, add column if not exists product_id text, add column if not exists qty numeric, add column if not exists value numeric, add column if not exists grp text, add column if not exists reason text, add column if not exists to_place text;
create table if not exists public.hours (id text primary key, ver integer not null default 1, created_at timestamptz not null default now(), upd_at timestamptz not null default now(), by_ text, why text, batch_id text);
alter table public.hours add column if not exists place_id text, add column if not exists d date, add column if not exists person text, add column if not exists dept text, add column if not exists h numeric, add column if not exists over numeric, add column if not exists absent numeric, add column if not exists rate numeric, add column if not exists plan numeric, add column if not exists note text;
create table if not exists public.events (id text primary key, ver integer not null default 1, created_at timestamptz not null default now(), upd_at timestamptz not null default now(), by_ text, why text);
alter table public.events add column if not exists name text, add column if not exists place_id text, add column if not exists d date, add column if not exists typ text, add column if not exists client text, add column if not exists guests numeric, add column if not exists st text, add column if not exists p_rev numeric, add column if not exists p_food numeric, add column if not exists p_staff numeric, add column if not exists p_other numeric, add column if not exists a_rev numeric, add column if not exists a_food numeric, add column if not exists a_staff numeric, add column if not exists a_other numeric, add column if not exists note text;
create table if not exists public.prepays (id text primary key, ver integer not null default 1, created_at timestamptz not null default now(), upd_at timestamptz not null default now(), by_ text, why text);
alter table public.prepays add column if not exists kind text, add column if not exists place_id text, add column if not exists d date, add column if not exists who text, add column if not exists amount numeric, add column if not exists pay text, add column if not exists tx_id text, add column if not exists proof text, add column if not exists event_id text, add column if not exists used_d date, add column if not exists used numeric, add column if not exists back numeric, add column if not exists valid date, add column if not exists note text;
create table if not exists public.mkt (id text primary key, ver integer not null default 1, created_at timestamptz not null default now(), upd_at timestamptz not null default now(), by_ text, why text);
alter table public.mkt add column if not exists month text, add column if not exists place_id text, add column if not exists channel text, add column if not exists spend numeric, add column if not exists clicks numeric, add column if not exists newc numeric, add column if not exists rev numeric, add column if not exists how text, add column if not exists note text;
create table if not exists public.actions (id text primary key, ver integer not null default 1, created_at timestamptz not null default now(), upd_at timestamptz not null default now(), by_ text, why text);
alter table public.actions add column if not exists title text, add column if not exists place_id text, add column if not exists cause text, add column if not exists proof text, add column if not exists impact numeric, add column if not exists sol text, add column if not exists cost numeric, add column if not exists effect numeric, add column if not exists verify text, add column if not exists who text, add column if not exists due date, add column if not exists st text, add column if not exists result numeric, add column if not exists akey text;
create table if not exists public.templates (id text primary key, ver integer not null default 1, created_at timestamptz not null default now(), upd_at timestamptz not null default now(), by_ text, why text);
alter table public.templates add column if not exists name text, add column if not exists kind text, add column if not exists sig text, add column if not exists map jsonb;
create table if not exists public.periods (id text primary key, ver integer not null default 1, created_at timestamptz not null default now(), upd_at timestamptz not null default now(), by_ text, why text);
alter table public.periods add column if not exists place_id text, add column if not exists month text, add column if not exists closed boolean, add column if not exists komplet boolean, add column if not exists snap jsonb, add column if not exists note text;
create table if not exists public.settings (id text primary key, ver integer not null default 1, created_at timestamptz not null default now(), upd_at timestamptz not null default now(), by_ text, why text);
alter table public.settings add column if not exists val jsonb;

do $$ declare r record; begin
  for r in select * from (values
    ('places','firm_id','firms',false),
    ('accounts','firm_id','firms',false),
    ('accounts','place_id','places',false),
    ('partners','cat_id','cats',false),
    ('partners','place_id','places',false),
    ('products','cat_id','cats',false),
    ('files','place_id','places',false),
    ('invoices','partner_id','partners',false),
    ('invoices','cat_id','cats',false),
    ('invoices','place_id','places',false),
    ('invoices','file_id','files',false),
    ('lines','invoice_id','invoices',true),
    ('lines','product_id','products',false),
    ('lines','cat_id','cats',false),
    ('lines','place_id','places',false),
    ('statements','account_id','accounts',false),
    ('statements','file_id','files',false),
    ('tx','account_id','accounts',false),
    ('tx','cat_id','cats',false),
    ('tx','place_id','places',false),
    ('tx','partner_id','partners',false),
    ('tx','statement_id','statements',false),
    ('links','invoice_id','invoices',true),
    ('links','tx_id','tx',true),
    ('sales','place_id','places',false),
    ('sale_items','place_id','places',false),
    ('sale_items','recipe_id','recipes',false),
    ('sale_parts','place_id','places',false),
    ('costs','cat_id','cats',false),
    ('costs','place_id','places',false),
    ('costs','invoice_id','invoices',false),
    ('plans','partner_id','partners',false),
    ('plans','cat_id','cats',false),
    ('plans','place_id','places',false),
    ('plans','file_id','files',false),
    ('loans','partner_id','partners',false),
    ('loans','place_id','places',false),
    ('assets','place_id','places',false),
    ('assets','invoice_id','invoices',false),
    ('balances','place_id','places',false),
    ('budgets','place_id','places',false),
    ('rules','cat_id','cats',false),
    ('rules','place_id','places',false),
    ('rules','partner_id','partners',false),
    ('recipes','place_id','places',false),
    ('stocks','place_id','places',false),
    ('waste','place_id','places',false),
    ('waste','product_id','products',false),
    ('waste','to_place','places',false),
    ('hours','place_id','places',false),
    ('events','place_id','places',false),
    ('prepays','place_id','places',false),
    ('prepays','tx_id','tx',false),
    ('prepays','event_id','events',false),
    ('mkt','place_id','places',false),
    ('actions','place_id','places',false),
    ('periods','place_id','places',false)
  ) v(t,c,ref,cas) loop
    if not exists (select 1 from pg_constraint where conname = 'fk_' || r.t || '_' || r.c) then
      execute format('alter table public.%I add constraint %I foreign key (%I) references public.%I(id) %s deferrable initially deferred', r.t, 'fk_' || r.t || '_' || r.c, r.c, r.ref, case when r.cas then 'on delete cascade' else '' end);
      execute format('create index if not exists %I on public.%I (%I)', 'ix_' || r.t || '_' || r.c, r.t, r.c);
    end if;
  end loop;
end $$;
create unique index if not exists tx_hash on public.tx (account_id, hash) where hash is not null;
create unique index if not exists sales_uq on public.sales (place_id,d);
create unique index if not exists periods_uq on public.periods (place_id,month);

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
  foreach t in array '{firms,places,accounts,cats,partners,products,batches,files,invoices,lines,statements,tx,links,sales,sale_items,sale_parts,costs,plans,loans,assets,balances,budgets,rules,recipes,stocks,waste,hours,events,prepays,mkt,actions,templates,periods,settings}'::text[] loop
    execute format('drop trigger if exists app_row on public.%I', t);
    execute format('create trigger app_row before insert or update or delete on public.%I for each row execute function public.app_row()', t);
  end loop;
end $$;
create or replace function public.app_lock_invoices() returns trigger language plpgsql as $$
begin
  if tg_op <> 'INSERT' and public.app_closed(old.place_id, coalesce(nullif(old.month,''),to_char(coalesce(old.sale,old.issue),'YYYY-MM'))) then raise exception 'zamkniety okres' using errcode = 'P0001'; end if;
  if tg_op <> 'DELETE' and public.app_closed(new.place_id, coalesce(nullif(new.month,''),to_char(coalesce(new.sale,new.issue),'YYYY-MM'))) then raise exception 'zamkniety okres' using errcode = 'P0001'; end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
drop trigger if exists app_lock on public.invoices;
create trigger app_lock before insert or update or delete on public.invoices for each row execute function public.app_lock_invoices();
create or replace function public.app_lock_tx() returns trigger language plpgsql as $$
begin
  if tg_op <> 'INSERT' and public.app_closed(old.place_id, to_char(old.d,'YYYY-MM')) then raise exception 'zamkniety okres' using errcode = 'P0001'; end if;
  if tg_op <> 'DELETE' and public.app_closed(new.place_id, to_char(new.d,'YYYY-MM')) then raise exception 'zamkniety okres' using errcode = 'P0001'; end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
drop trigger if exists app_lock on public.tx;
create trigger app_lock before insert or update or delete on public.tx for each row execute function public.app_lock_tx();
create or replace function public.app_lock_sales() returns trigger language plpgsql as $$
begin
  if tg_op <> 'INSERT' and public.app_closed(old.place_id, to_char(old.d,'YYYY-MM')) then raise exception 'zamkniety okres' using errcode = 'P0001'; end if;
  if tg_op <> 'DELETE' and public.app_closed(new.place_id, to_char(new.d,'YYYY-MM')) then raise exception 'zamkniety okres' using errcode = 'P0001'; end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
drop trigger if exists app_lock on public.sales;
create trigger app_lock before insert or update or delete on public.sales for each row execute function public.app_lock_sales();
create or replace function public.app_lock_sale_items() returns trigger language plpgsql as $$
begin
  if tg_op <> 'INSERT' and public.app_closed(old.place_id, to_char(old.d,'YYYY-MM')) then raise exception 'zamkniety okres' using errcode = 'P0001'; end if;
  if tg_op <> 'DELETE' and public.app_closed(new.place_id, to_char(new.d,'YYYY-MM')) then raise exception 'zamkniety okres' using errcode = 'P0001'; end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
drop trigger if exists app_lock on public.sale_items;
create trigger app_lock before insert or update or delete on public.sale_items for each row execute function public.app_lock_sale_items();
create or replace function public.app_lock_sale_parts() returns trigger language plpgsql as $$
begin
  if tg_op <> 'INSERT' and public.app_closed(old.place_id, to_char(old.d,'YYYY-MM')) then raise exception 'zamkniety okres' using errcode = 'P0001'; end if;
  if tg_op <> 'DELETE' and public.app_closed(new.place_id, to_char(new.d,'YYYY-MM')) then raise exception 'zamkniety okres' using errcode = 'P0001'; end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
drop trigger if exists app_lock on public.sale_parts;
create trigger app_lock before insert or update or delete on public.sale_parts for each row execute function public.app_lock_sale_parts();
create or replace function public.app_lock_costs() returns trigger language plpgsql as $$
begin
  if tg_op <> 'INSERT' and public.app_closed(old.place_id, old.month) then raise exception 'zamkniety okres' using errcode = 'P0001'; end if;
  if tg_op <> 'DELETE' and public.app_closed(new.place_id, new.month) then raise exception 'zamkniety okres' using errcode = 'P0001'; end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
drop trigger if exists app_lock on public.costs;
create trigger app_lock before insert or update or delete on public.costs for each row execute function public.app_lock_costs();
create or replace function public.app_lock_stocks() returns trigger language plpgsql as $$
begin
  if tg_op <> 'INSERT' and public.app_closed(old.place_id, to_char(old.d,'YYYY-MM')) then raise exception 'zamkniety okres' using errcode = 'P0001'; end if;
  if tg_op <> 'DELETE' and public.app_closed(new.place_id, to_char(new.d,'YYYY-MM')) then raise exception 'zamkniety okres' using errcode = 'P0001'; end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
drop trigger if exists app_lock on public.stocks;
create trigger app_lock before insert or update or delete on public.stocks for each row execute function public.app_lock_stocks();
create or replace function public.app_lock_waste() returns trigger language plpgsql as $$
begin
  if tg_op <> 'INSERT' and public.app_closed(old.place_id, to_char(old.d,'YYYY-MM')) then raise exception 'zamkniety okres' using errcode = 'P0001'; end if;
  if tg_op <> 'DELETE' and public.app_closed(new.place_id, to_char(new.d,'YYYY-MM')) then raise exception 'zamkniety okres' using errcode = 'P0001'; end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
drop trigger if exists app_lock on public.waste;
create trigger app_lock before insert or update or delete on public.waste for each row execute function public.app_lock_waste();
create or replace function public.app_lock_hours() returns trigger language plpgsql as $$
begin
  if tg_op <> 'INSERT' and public.app_closed(old.place_id, to_char(old.d,'YYYY-MM')) then raise exception 'zamkniety okres' using errcode = 'P0001'; end if;
  if tg_op <> 'DELETE' and public.app_closed(new.place_id, to_char(new.d,'YYYY-MM')) then raise exception 'zamkniety okres' using errcode = 'P0001'; end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
drop trigger if exists app_lock on public.hours;
create trigger app_lock before insert or update or delete on public.hours for each row execute function public.app_lock_hours();

-- prawa: właściciel i księgowość całość; wspólnik tylko podgląd; menedżer tylko swoja restauracja, bez banku, płac i wyniku
do $$ declare t text; begin
  foreach t in array '{firms,places,accounts,cats,partners,products,batches,files,invoices,lines,statements,tx,links,sales,sale_items,sale_parts,costs,plans,loans,assets,balances,budgets,rules,recipes,stocks,waste,hours,events,prepays,mkt,actions,templates,periods,settings}'::text[] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists p_full on public.%I', t);
    execute format('drop policy if exists p_view on public.%I', t);
    execute format('drop policy if exists p_mgr on public.%I', t);
    execute format('drop policy if exists p_mgr_ins on public.%I', t);
    execute format('drop policy if exists p_mgr_upd on public.%I', t);
    execute format('create policy p_full on public.%I for all to authenticated using ((select public.app_role()) in (''owner'',''acc'')) with check ((select public.app_role()) in (''owner'',''acc''))', t);
    execute format('create policy p_view on public.%I for select to authenticated using ((select public.app_role()) = ''view'')', t);
  end loop;
  foreach t in array '{firms,places,cats,partners,products,recipes,settings,templates,periods}'::text[] loop
    execute format('create policy p_mgr on public.%I for select to authenticated using ((select public.app_role()) = ''mgr'')', t);
  end loop;
  foreach t in array '{sales,sale_items,sale_parts,stocks,waste,hours,events,prepays}'::text[] loop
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
    if tb is null or not (tb = any('{firms,places,accounts,cats,partners,products,batches,files,invoices,lines,statements,tx,links,sales,sale_items,sale_parts,costs,plans,loans,assets,balances,budgets,rules,recipes,stocks,waste,hours,events,prepays,mkt,actions,templates,periods,settings}'::text[])) then raise exception 'bad table' using errcode = '22023'; end if;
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
  foreach tb in array '{lines,invoices,tx,statements,sales,sale_items,sale_parts,costs,stocks,waste,hours}'::text[] loop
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
  if a.id is null or a.old is null or not (a.t = any('{firms,places,accounts,cats,partners,products,batches,files,invoices,lines,statements,tx,links,sales,sale_items,sale_parts,costs,plans,loans,assets,balances,budgets,rules,recipes,stocks,waste,hours,events,prepays,mkt,actions,templates,periods,settings}'::text[])) then raise exception 'nothing to restore' using errcode = '22023'; end if;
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
revoke all on public.firms, public.places, public.accounts, public.cats, public.partners, public.products, public.batches, public.files, public.invoices, public.lines, public.statements, public.tx, public.links, public.sales, public.sale_items, public.sale_parts, public.costs, public.plans, public.loans, public.assets, public.balances, public.budgets, public.rules, public.recipes, public.stocks, public.waste, public.hours, public.events, public.prepays, public.mkt, public.actions, public.templates, public.periods, public.settings, public.members, public.invites, public.audit from anon;
grant select, insert, update, delete on public.firms, public.places, public.accounts, public.cats, public.partners, public.products, public.batches, public.files, public.invoices, public.lines, public.statements, public.tx, public.links, public.sales, public.sale_items, public.sale_parts, public.costs, public.plans, public.loans, public.assets, public.balances, public.budgets, public.rules, public.recipes, public.stocks, public.waste, public.hours, public.events, public.prepays, public.mkt, public.actions, public.templates, public.periods, public.settings, public.members, public.invites to authenticated;
revoke all on public.audit from authenticated; grant select on public.audit to authenticated;
notify pgrst, 'reload schema';
commit;
select 'Gotowe: baza finansów działa' as wynik;
