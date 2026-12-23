#!/bin/bash
# lokalna kopia środowiska: Postgres + PostgREST + logowanie
B=/usr/lib/postgresql/16/bin; D=/tmp/finpg; id pgu >/dev/null 2>&1 || useradd -m pgu
su pgu -c "$B/pg_ctl -D $D stop -m immediate" >/dev/null 2>&1; pkill -f "fin/postgrest" ; pkill -f auth.mjs; rm -rf $D; mkdir -p $D; chown pgu $D
su pgu -c "$B/initdb -D $D -U postgres -A trust >/dev/null && $B/pg_ctl -D $D -o '-p 5544 -k /tmp' -l /tmp/finpg.log -w start >/dev/null"
export PGOPTIONS="-c client_min_messages=warning"
P="psql -h /tmp -p 5544 -U postgres -v ON_ERROR_STOP=1 -q"
$P <<'S'
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls; create role authenticator noinherit login; grant anon,authenticated,service_role to authenticator;
create schema auth; grant usage on schema auth to anon,authenticated;
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub','')::uuid $$;
grant usage on schema public to anon,authenticated,service_role;
alter default privileges in schema public grant all on tables to anon,authenticated,service_role; alter default privileges in schema public grant all on functions to anon,authenticated,service_role; alter default privileges in schema public grant all on sequences to anon,authenticated,service_role;
S
$P -f ../baza.sql && $P -f ../baza.sql | tail -3
cat > /tmp/pgrst.conf <<C
db-uri = "postgres://authenticator@localhost:5544/postgres?host=/tmp"
db-schemas = "public"
db-anon-role = "anon"
jwt-secret = "tajny-klucz-do-testow-lokalnych-1234567890"
server-port = 3001
db-max-rows = 1000
C
nohup /home/claude/fin/postgrest /tmp/pgrst.conf >/tmp/pgrst.log 2>&1 &
nohup node auth.mjs >/tmp/auth.log 2>&1 &
sleep 2; curl -s -o /dev/null -w "rest %{http_code}\n" http://localhost:3002/rest/v1/places
