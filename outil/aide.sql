-- Bouton Aide et journal des erreurs de l'appli (Steven, 26/12/2026). À coller une fois dans Supabase > SQL Editor > New query > Run.
-- Peut être relancé sans risque ; ne modifie aucune table existante. Chacun voit ses messages ; Steven les voit tous.
begin;
create or replace function public.est_steven() returns boolean
language sql stable security definer set search_path = public as
$$ select public.est_direction() and exists (select 1 from profils where id = auth.uid() and identifiant = 'steven') $$;

create table if not exists public.aide_messages (
  id       bigint generated always as identity primary key,
  type     text not null check (type in ('bloque','idee','erreur','sante')),
  auteur   uuid default auth.uid() references public.profils(id) on delete set null,
  ecran    text check (length(ecran) <= 120),
  appareil text check (length(appareil) <= 300),
  texte    text not null check (length(texte) between 1 and 2000),
  reponse  text,                                  -- écrite par Claude (outil/surveillant.py)
  etat     text not null default 'nouveau' check (etat in ('nouveau','repondu','corrige','vu')),
  nb       int not null default 1,                -- une même erreur est comptée, pas recopiée
  cle      text unique,                           -- empreinte de l'erreur
  cree_le  timestamptz not null default now(),
  maj_le   timestamptz not null default now(),
  lu_le    timestamptz                            -- réponse lue par la personne
);
create index if not exists aide_messages_etat on public.aide_messages (etat, type);
create index if not exists aide_messages_auteur on public.aide_messages (auteur, cree_le desc);
alter table public.aide_messages enable row level security;
revoke all on public.aide_messages from anon, authenticated;
grant select, insert on public.aide_messages to authenticated;
grant all on public.aide_messages to service_role;

drop policy if exists "aide lue" on public.aide_messages;
create policy "aide lue" on public.aide_messages for select to authenticated
  using ((auteur = auth.uid() and type in ('bloque','idee')) or public.est_steven());
drop policy if exists "aide envoyée" on public.aide_messages;
create policy "aide envoyée" on public.aide_messages for insert to authenticated
  with check (auteur = auth.uid() and type in ('bloque','idee') and etat = 'nouveau' and reponse is null and cle is null and nb = 1);

create or replace function public.aide_lu(p_id bigint) returns void
language sql security definer set search_path = public as
$$ update aide_messages set lu_le = now() where id = p_id and auteur = auth.uid() and reponse is not null $$;

create or replace function public.aide_erreur(p_cle text, p_ecran text, p_appareil text, p_texte text) returns void
language plpgsql security definer set search_path = public as
$$ begin
  if auth.uid() is null or coalesce(p_cle,'') = '' or coalesce(p_texte,'') = '' then return; end if;
  update aide_messages set nb = nb + 1, maj_le = now(), auteur = auth.uid(), etat = case when etat in ('corrige','repondu') then 'nouveau' else etat end
   where cle = left(p_cle, 200) and type = 'erreur';
  if found then return; end if;
  if (select count(*) from aide_messages where type = 'erreur' and auteur = auth.uid() and cree_le > now() - interval '1 day') >= 30 then return; end if;
  insert into aide_messages (type, ecran, appareil, texte, cle)
  values ('erreur', left(p_ecran, 120), left(p_appareil, 300), left(p_texte, 1500), left(p_cle, 200)) on conflict (cle) do nothing;
end $$;
revoke all on function public.aide_lu(bigint), public.aide_erreur(text,text,text,text), public.est_steven() from public, anon;
grant execute on function public.aide_lu(bigint), public.aide_erreur(text,text,text,text), public.est_steven() to authenticated, service_role;
commit;
-- contrôle : doit afficher une ligne : aide_messages, protegee = true, regles = 2
select c.relname as table_creee, c.relrowsecurity as protegee, (select count(*) from pg_policies p where p.schemaname='public' and p.tablename=c.relname) as regles
from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname='aide_messages';
