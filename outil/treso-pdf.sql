-- Trésorerie (Marine, 22/12/2026 : « tes PDF sont inaccessibles ») : la Direction (Steven, Marine, Stéphanie) peut ouvrir
-- les PDF des factures de vente et fournisseurs du stockage « compta » (dossier CLAUDEDIRECTION seulement, rien d'autre :
-- ni grand livre, ni le reste du dépôt comptable). Lecture seule. À lancer une fois : Supabase > SQL Editor > New query > Run.
drop policy if exists "factures lues par la direction" on storage.objects;
create policy "factures lues par la direction" on storage.objects for select to authenticated
  using (bucket_id = 'compta' and public.est_direction() and name like 'CLAUDEDIRECTION/%Factures%');
