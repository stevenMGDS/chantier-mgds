-- ===== Stock : Christophe et Manu (atelier) créent les articles qui manquent, et réglent leur conditionnement (Steven, 24/12/2026) =====
-- Comme le terrain (Yannick, Stéphanie) : création sans prix. Conditionnement (compté en / combien / de quoi) modifiable par
-- l'atelier et le terrain via une fonction qui ne touche QUE ces trois champs (jamais le prix, le seuil ni le reste).
drop policy if exists "articles créés par l'atelier" on public.stock_articles;
create policy "articles créés par l'atelier" on public.stock_articles for insert to authenticated
  with check (public.est_atelier() and pu is null);

create or replace function public.stock_conditionnement(p_article bigint, p_unite text, p_contenance numeric, p_detail text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not (public.est_editeur() or public.est_atelier() or public.est_terrain()) then
    raise exception 'non autorisé';
  end if;
  update stock_articles set unite = coalesce(nullif(trim(p_unite), ''), 'unité'),
    contenance = case when p_contenance > 0 then p_contenance else null end,
    detail = nullif(trim(p_detail), '')
  where id = p_article;
end $$;
grant execute on function public.stock_conditionnement(bigint, text, numeric, text) to authenticated;
