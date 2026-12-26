-- Kitchen Control 5.10: oferty z gazetek. Jedna mała tabela, wspólna dla wszystkich restauracji: kategoria → lista ofert.
-- Czyta i zapisuje ją tylko funkcja „gazetki” (funkcje/gazetki.js), aplikacja nie ma do niej bezpośredniego dostępu.
create table if not exists public.gazetki (
  k text primary key check (k ~ '^[a-z-]{2,40}$'),
  at timestamptz,
  pr timestamptz,
  o jsonb not null default '[]'::jsonb
);
alter table public.gazetki enable row level security;
revoke all on public.gazetki from public, anon, authenticated;
grant select, insert, update, delete on public.gazetki to service_role;
notify pgrst, 'reload schema';
