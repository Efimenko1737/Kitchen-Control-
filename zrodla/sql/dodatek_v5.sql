-- Kitchen Control v5, dodatek do bazy. Supabase → SQL Editor → New query → wklej całość → Run.
-- Można uruchomić ponownie, niczego nie usuwa.

-- 1. Kucharz widzi zatwierdzony grafik: imiona, dni i godziny. Bez stawek i kosztów.
create or replace function public.grafik_pull(p_rid uuid) returns jsonb
language sql stable security definer set search_path=public as $$
  select case when public.has_role(p_rid,'{owner,editor,cook}')
    then coalesce((select data->'p' from public.docs where restaurant_id=p_rid and path='graf/ekipa'),'[]'::jsonb)
    else '[]'::jsonb end $$;
revoke execute on function public.grafik_pull(uuid) from public, anon;
grant execute on function public.grafik_pull(uuid) to authenticated;

-- 2. Stawki ekipy (grafik), sprzedaż i kopie zapasowe czyta tylko właściciel i edytor.
drop policy if exists d_tajne on public.docs;
create policy d_tajne on public.docs as restrictive for select to authenticated
  using (path !~ '^(graf|sales|backups)/' or public.has_role(restaurant_id,'{owner,editor}'));
