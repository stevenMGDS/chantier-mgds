# Chantiers MGDS — consignes pour chaque session Claude

- Lire d'abord la mémoire : page « Mémoire application MGDS » (https://claude.ai/artifact/VTDW6pygZPA97raYPibxJL),
  puis MEMOIRE.md (la copie Supabase `outil/memoire/MEMOIRE.md` fait foi si elle est plus récente).
- **Règle de Steven (10/12/2026) : toute modification majeure est notée TOUT DE SUITE dans la mémoire**, sans attendre la
  fin de la session : nouvel onglet ou écran, nouvelle règle de calcul ou de lecture, nouvelle table ou SQL, nouvelle
  consigne iMac ou tâche planifiée, publication. À mettre à jour : le Journal de la page Mémoire (et la section concernée),
  MEMOIRE.md et sa copie Supabase, et après une publication le bundle dans `outil/depot/` (coupé en `.part0`, `.part1` au-delà
  de 1 Mo).
- Répondre à Steven en français, simplement ; demander « publie » avant chaque publication Netlify.
- **Règle de Steven (14/12/2026) : tout traitement doit être économe.** Une tâche planifiée ou un outil ne retélécharge
  jamais ce qu'il a déjà lu : il garde une mémoire (taille, date) et ne traite que le nouveau ou le modifié. Jamais de
  « tout relire » à chaque passage, pas de copie en double, photos réduites avant envoi ; photos d'inventaire supprimées
  du stockage une fois lues et validées. Supabase gratuit : 1 Go de stockage, 5 Go téléchargés par mois.
