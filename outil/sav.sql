-- SAV et suivi de fin de chantier (Steven, 04/12/2026). Une ligne par SAV géré par Yannick (ceux des poseurs passent par
-- le planning de Marine). Lu, créé et modifié par le bureau (éditeurs) et le terrain (Yannick) ; jamais supprimé.
create table if not exists public.sav (
  id      text primary key,                       -- SAV-2026-001
  data    jsonb not null default '{}'::jsonb,     -- client / chantier lié, dictée, texte mis au propre, origine, facturation, statut…
  cree_le timestamptz not null default now(),
  maj_le  timestamptz not null default now()
);
alter table public.sav enable row level security;

drop policy if exists "sav lus" on public.sav;
create policy "sav lus" on public.sav for select to authenticated
  using (public.est_editeur() or public.est_terrain());
drop policy if exists "sav créés" on public.sav;
create policy "sav créés" on public.sav for insert to authenticated
  with check (public.est_editeur() or public.est_terrain());
drop policy if exists "sav modifiés" on public.sav;
create policy "sav modifiés" on public.sav for update to authenticated
  using (public.est_editeur() or public.est_terrain()) with check (public.est_editeur() or public.est_terrain());
-- pas de politique de suppression : un SAV se « clôt », il ne s'efface pas

-- temps réel : l'onglet SAV se met à jour sur tous les appareils
do $$ begin
  alter publication supabase_realtime add table public.sav;
exception when others then null; end $$;
