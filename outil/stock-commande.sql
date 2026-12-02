-- Commande d'un article du stock (Steven, 02/12/2026) : « Yannick n'a pas la possibilité de valider qu'il l'a commandé ».
-- Une colonne sur l'article (date de commande, réception prévue, quantité, qui) ; notée par le bureau, le terrain ou
-- l'atelier par une fonction ; la prochaine livraison de l'article l'efface. Rien n'est supprimé.
alter table public.stock_articles add column if not exists commande jsonb;

create or replace function public.stock_noter_commande(p_article bigint, p_le date, p_prevu date default null, p_qte numeric default null)
returns void language plpgsql security definer set search_path = public as
$$ begin
  if not (public.est_editeur() or public.est_terrain() or exists (select 1 from profils where id = auth.uid() and role = 'atelier'))
    then raise exception 'non autorisé'; end if;
  update stock_articles set commande = case when p_le is null then null
    else jsonb_build_object('le', p_le, 'prevu', p_prevu, 'qte', p_qte, 'par', auth.uid(), 'note_le', now()) end
  where id = p_article;
end $$;
grant execute on function public.stock_noter_commande(bigint, date, date, numeric) to authenticated;

-- livraison ou inventaire : la commande est reçue, elle disparaît (en plus du « bac vide »)
create or replace function public.stock_livre() returns trigger language plpgsql security definer set search_path = public as
$$ begin
  if new.type in ('livraison','inventaire') then
    update stock_articles set a_commander = null where id = new.article and a_commander is not null;
    update stock_articles set commande = null where id = new.article and commande is not null and new.type = 'livraison';
  end if;
  return new;
end $$;
