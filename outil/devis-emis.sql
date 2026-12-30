-- Devis rédigés par l'appli (Steven, 30/12/2026). À coller une fois dans Supabase > SQL Editor > New query > Run.
-- Peut être relancé sans risque ; ne modifie aucune table existante. À passer après aide.sql (fonction est_steven).
begin;
-- tarifs et modèle du devis (jamais dans le code : le site est public). Lus par ceux qui voient les devis, écrits par Steven.
create table if not exists public.devis_reglages (
  id     text primary key,
  data   jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  maj_le timestamptz not null default now()
);
alter table public.devis_reglages enable row level security;
revoke all on public.devis_reglages from anon, authenticated;
grant select, insert, update on public.devis_reglages to authenticated;
grant all on public.devis_reglages to service_role;
drop policy if exists "tarifs lus" on public.devis_reglages;
create policy "tarifs lus" on public.devis_reglages for select to authenticated
  using (public.est_editeur() or public.est_terrain() or public.est_reservant());
drop policy if exists "tarifs créés" on public.devis_reglages;
create policy "tarifs créés" on public.devis_reglages for insert to authenticated with check (public.est_steven());
drop policy if exists "tarifs modifiés" on public.devis_reglages;
create policy "tarifs modifiés" on public.devis_reglages for update to authenticated using (public.est_steven()) with check (public.est_steven());

-- une ligne par version validée, figée
create sequence if not exists public.devis_numero_seq start with 5001;
revoke all on sequence public.devis_numero_seq from public, anon, authenticated;
create table if not exists public.devis_emis (
  id        bigint generated always as identity primary key,
  devis_id  text not null,
  numero    text not null,
  indice    text not null default '',
  contenu   jsonb not null check (jsonb_typeof(contenu) = 'object'),
  total_ht  numeric(12,2) not null check (total_ht > 0),
  motif     text,                                  -- prix sous le plancher : raison donnée par Steven
  pdf       text,
  par       uuid default auth.uid() references public.profils(id) on delete set null,
  valide_le timestamptz not null default now(),
  unique (numero, indice)
);
create index if not exists devis_emis_devis on public.devis_emis (devis_id, id desc);
alter table public.devis_emis enable row level security;
revoke all on public.devis_emis from anon, authenticated;
grant select on public.devis_emis to authenticated;
grant all on public.devis_emis to service_role;
drop policy if exists "devis validés lus" on public.devis_emis;
create policy "devis validés lus" on public.devis_emis for select to authenticated using (public.est_direction());

create or replace function public.devis_emis_fige() returns trigger language plpgsql set search_path = public as
$$ begin
  if tg_op = 'UPDATE' and old.pdf is null and new.pdf is not null
     and to_jsonb(new) - 'pdf' = to_jsonb(old) - 'pdf' then return new; end if;
  -- départ d'une personne : seul son nom s'efface
  if tg_op = 'UPDATE' and new.par is null and to_jsonb(new) - 'par' = to_jsonb(old) - 'par' then return new; end if;
  raise exception 'Un devis validé ne se modifie pas : faites une nouvelle version.';
end $$;
drop trigger if exists devis_emis_fige on public.devis_emis;
create trigger devis_emis_fige before update or delete on public.devis_emis for each row execute function public.devis_emis_fige();

-- valide un devis : recalcule le total, donne le numéro (ou l'indice suivant), enregistre la version figée
create or replace function public.devis_valider(p_devis text, p_contenu jsonb, p_total numeric, p_motif text default null)
returns table (id bigint, numero text, indice text) language plpgsql security definer set search_path = public as
$$ declare n text; i text; k int; t numeric;
begin
  if not est_direction() then raise exception 'Seuls Steven, Marine et Stéphanie valident un devis.'; end if;
  if not exists (select 1 from devis d where d.id = p_devis) then raise exception 'Affaire introuvable.'; end if;
  if coalesce((p_contenu->>'sous_plancher')::boolean, true) then
    if not (est_steven() or exists (select 1 from devis_accords a where a.devis_id = p_devis and a.prix <= p_total)) then
      raise exception 'Prix sous le plancher : accord de Steven nécessaire.'; end if;
  end if;
  select sum(round((l->>'q')::numeric * (l->>'pu')::numeric, 2)) into t from jsonb_array_elements(p_contenu->'lignes') l;
  if t is null or t <> p_total then raise exception 'Total différent de la somme des lignes (% / %).', t, p_total; end if;
  perform pg_advisory_xact_lock(hashtext('devis:' || p_devis));
  select e.numero, count(*) over () into n, k from devis_emis e where e.devis_id = p_devis order by e.id limit 1;
  if n is null then
    n := 'D' || to_char(now() at time zone 'Europe/Paris', 'YYMM') || lpad(nextval('devis_numero_seq')::text, 5, '0'); i := '';
  elsif k > 26 then raise exception 'Trop de versions de ce devis.';
  else i := chr(96 + k); end if;
  return query insert into devis_emis as x (devis_id, numero, indice, contenu, total_ht, motif)
    values (p_devis, n, i, p_contenu, p_total, nullif(left(p_motif, 500), '')) returning x.id, x.numero, x.indice;
end $$;

-- accord de Steven pour un prix sous le plancher
create table if not exists public.devis_accords (
  devis_id text primary key,
  prix     numeric(12,2) not null check (prix > 0),
  motif    text not null check (length(motif) between 3 and 500),
  le       timestamptz not null default now()
);
alter table public.devis_accords enable row level security;
revoke all on public.devis_accords from anon, authenticated;
grant select, insert, update on public.devis_accords to authenticated;
grant all on public.devis_accords to service_role;
drop policy if exists "accords lus" on public.devis_accords;
create policy "accords lus" on public.devis_accords for select to authenticated using (public.est_direction());
drop policy if exists "accords donnés" on public.devis_accords;
create policy "accords donnés" on public.devis_accords for insert to authenticated with check (public.est_steven());
drop policy if exists "accords modifiés" on public.devis_accords;
create policy "accords modifiés" on public.devis_accords for update to authenticated using (public.est_steven()) with check (public.est_steven());

create or replace function public.devis_pdf(p_id bigint, p_pdf text) returns void
language plpgsql security definer set search_path = public as
$$ begin
  if not est_direction() then raise exception 'Accès réservé.'; end if;
  if not exists (select 1 from storage.objects o where o.bucket_id = 'devis' and o.name = p_pdf) then raise exception 'PDF introuvable.'; end if;
  update devis_emis set pdf = p_pdf where devis_emis.id = p_id and pdf is null;
end $$;
revoke all on function public.devis_valider(text,jsonb,numeric,text), public.devis_pdf(bigint,text) from public, anon;
grant execute on function public.devis_valider(text,jsonb,numeric,text), public.devis_pdf(bigint,text) to authenticated, service_role;

-- PDF des devis validés : dossier privé, jamais remplacés
insert into storage.buckets (id, name, public) values ('devis', 'devis', false) on conflict (id) do update set public = false;
drop policy if exists "devis PDF lus" on storage.objects;
create policy "devis PDF lus" on storage.objects for select to authenticated using (bucket_id = 'devis' and public.est_direction());
drop policy if exists "devis PDF déposés" on storage.objects;
create policy "devis PDF déposés" on storage.objects for insert to authenticated with check (bucket_id = 'devis' and public.est_direction());
commit;
-- contrôle : doit afficher 3 lignes, protegee = true
select c.relname as table_creee, c.relrowsecurity as protegee, (select count(*) from pg_policies p where p.schemaname='public' and p.tablename=c.relname) as regles
from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname in ('devis_reglages','devis_emis','devis_accords') order by 1;
