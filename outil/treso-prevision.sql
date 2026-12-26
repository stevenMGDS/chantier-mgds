-- Trésorerie prévisionnelle (structure validée par Steven le 26/12/2026). À lancer une fois : Supabase > SQL Editor > New query > Run.
-- Ajoute 4 tables réservées à la Direction (Steven, Marine, Stéphanie). Ne modifie et n'efface aucune donnée existante.
-- Peut être relancé sans risque. Aucun salaire, aucun nom de salarié.
begin;

-- 1. échéancier client : une ligne par chantier signé
create table if not exists public.treso_plans (
  id     text primary key,                      -- code du chantier
  data   jsonb not null default '{}'::jsonb,    -- devis, ttc, bases [{taux, ht}], sous_traitance, retenue, lignes [{id, libelle, pct ou montant, evenement ou date, facture, origine, a_confirmer}]
  maj_le timestamptz not null default now(),
  constraint treso_plans_objet check (jsonb_typeof(data) = 'object')
);

-- 2. achats fournisseurs : une ligne par achat (ARC, pro forma, factures d'acompte et finale = un seul achat)
create table if not exists public.treso_achats (
  id     text primary key,
  data   jsonb not null default '{}'::jsonb,    -- fournisseur, commande, devis, chantiers [{chantier, ht}], ht, tva, ttc, arc, proforma, factures [ids], livraison, etat, a_confirmer
  maj_le timestamptz not null default now(),
  constraint treso_achats_objet check (jsonb_typeof(data) = 'object')
);

-- 3. réglages : « tva », « plan », « charges », et un par fournisseur (« four_… »)
create table if not exists public.treso_reglages (
  id     text primary key,
  data   jsonb not null default '{}'::jsonb,
  maj_le timestamptz not null default now(),
  constraint treso_reglages_objet check (jsonb_typeof(data) = 'object')
);

-- 4. trace des imports : une ligne par ligne de fichier, pour pouvoir annuler
create table if not exists public.treso_imports (
  id      text primary key,                     -- import + numéro de ligne
  lot     text not null,                        -- un même lot = un même import
  data    jsonb not null default '{}'::jsonb,   -- fichier, ligne, resultat, raison, cible, avant, apres, par, annule_le
  cree_le timestamptz not null default now(),
  constraint treso_imports_objet check (jsonb_typeof(data) = 'object')
);
create index if not exists treso_imports_lot on public.treso_imports (lot);

-- accès : Direction seulement, aucune suppression possible depuis l'appli
do $$ declare t text; begin
  foreach t in array array['treso_plans','treso_achats','treso_reglages','treso_imports'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('drop policy if exists "%s lus" on public.%I', t, t);
    execute format('create policy "%s lus" on public.%I for select to authenticated using (public.est_direction())', t, t);
    execute format('drop policy if exists "%s ajoutés" on public.%I', t, t);
    execute format('create policy "%s ajoutés" on public.%I for insert to authenticated with check (public.est_direction())', t, t);
    execute format('drop policy if exists "%s modifiés" on public.%I', t, t);
    execute format('create policy "%s modifiés" on public.%I for update to authenticated using (public.est_direction()) with check (public.est_direction())', t, t);
  end loop;
end $$;

-- réglages de départ (modifiables ensuite dans l'appli ; jamais écrasés si le SQL est relancé)
insert into public.treso_reglages (id, data) values
  ('tva',     '{"periode":"mois","depuis":"2027-01","confirme":false,"credit":"reporte","jour_paiement":20,"delai_deduction_j":14}'),
  ('plan',    '{"lignes":[{"libelle":"Acompte à la commande","pct":40,"evenement":"commande"},{"libelle":"Solde à la livraison","pct":60,"evenement":"livraison"}]}'),
  ('charges', '{"mois":{}}')
on conflict (id) do nothing;

commit;

-- contrôle : doit afficher 4 lignes, avec « protegee » = true et « regles » = 3
select c.relname as table_creee, c.relrowsecurity as protegee,
       (select count(*) from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname) as regles
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname in ('treso_plans','treso_achats','treso_reglages','treso_imports')
order by 1;
