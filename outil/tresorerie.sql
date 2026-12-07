-- Trésorerie (Steven, 07/12/2026) : comptes bancaires, mouvements des relevés importés, échéancier (factures de vente et
-- fournisseurs, charges fixes, prévisions). Réservé à la Direction (Steven, Marine, Stéphanie : public.est_direction()).
-- Rien n'est jamais supprimé. Les salaires n'y figurent qu'en une ligne globale par mois, sans nom.

-- comptes : Caisse d'Épargne et Crédit Mutuel (MGDS), CIC (SCI Les Roulettes)
create table if not exists public.treso_comptes (
  id     text primary key,                      -- ce, cm, cic
  data   jsonb not null default '{}'::jsonb,    -- banque, nom, entite, plafond (court terme autorisé), solde, solde_le
  maj_le timestamptz not null default now()
);
-- mouvements des relevés (export CSV / OFX de la banque, importé par Marine)
create table if not exists public.treso_lignes (
  id      text primary key,                     -- empreinte : compte + date + montant + libellé (pas de doublon à la réimport)
  compte  text not null references public.treso_comptes(id),
  jour    date not null,
  montant numeric(12,2) not null,               -- + crédit, − débit
  libelle text not null default '',
  data    jsonb not null default '{}'::jsonb,   -- catégorie, rapprochement (facture, traite…), note
  cree_le timestamptz not null default now()
);
create index if not exists treso_lignes_jour on public.treso_lignes (compte, jour);
-- échéancier : factures lues (outil/tresorerie.py), charges fixes, prévisions saisies
create table if not exists public.treso_echeances (
  id     text primary key,
  data   jsonb not null default '{}'::jsonb,    -- sens (entree / sortie), tiers, réf., échéance, TTC, reste, mode, statut, chantier…
  maj_le timestamptz not null default now()
);

alter table public.treso_comptes   enable row level security;
alter table public.treso_lignes    enable row level security;
alter table public.treso_echeances enable row level security;
do $$ declare t text; begin
  foreach t in array array['treso_comptes','treso_lignes','treso_echeances'] loop
    execute format('drop policy if exists "%s lus" on public.%I', t, t);
    execute format('create policy "%s lus" on public.%I for select to authenticated using (public.est_direction())', t, t);
    execute format('drop policy if exists "%s ajoutés" on public.%I', t, t);
    execute format('create policy "%s ajoutés" on public.%I for insert to authenticated with check (public.est_direction())', t, t);
    execute format('drop policy if exists "%s modifiés" on public.%I', t, t);
    execute format('create policy "%s modifiés" on public.%I for update to authenticated using (public.est_direction()) with check (public.est_direction())', t, t);
  end loop;
end $$;

-- les trois comptes connus (plafonds de court terme indiqués par Steven le 07/12/2026)
insert into public.treso_comptes (id, data) values
  ('ce',  '{"banque":"Caisse d''Épargne","nom":"Compte principal","entite":"MGDS","plafond":180000}'),
  ('cm',  '{"banque":"Crédit Mutuel","nom":"Compte courant","entite":"MGDS","plafond":40000}'),
  ('cic', '{"banque":"CIC","nom":"SCI Les Roulettes","entite":"SCI Les Roulettes","plafond":0}')
on conflict (id) do nothing;
