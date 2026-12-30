# Mémoire partagée des sessions Claude — Chantiers MGDS

**À lire en entier au début de chaque session, et à mettre à jour à la fin de chaque série de modifications.**
**Règle de Steven (10/12/2026) : toute modification majeure (nouvel onglet ou écran, nouvelle règle de calcul ou de lecture,
nouvelle table, nouvelle consigne iMac ou tâche planifiée, publication) est notée TOUT DE SUITE dans la mémoire, sans attendre
la fin de la session : la page « Mémoire application MGDS » (journal + section concernée), ce fichier, sa copie Supabase
`outil/memoire/MEMOIRE.md`, et après une publication le bundle dans `outil/depot/`.**

Steven (gérant de MGDS, menuiserie) n'est pas développeur : lui répondre en français, simplement.
Plusieurs sessions Claude travaillent en parallèle sans se voir : cette mémoire est le seul fil commun.

- **Page à jour (la plus pratique) : « Mémoire application MGDS », https://claude.ai/artifact/VTDW6pygZPA97raYPibxJL** (doc Claude ; la lire avec l'outil Artifact ou les outils Claude Docs).
- Copie de référence : stockage Supabase, bucket `outil`, fichier `memoire/MEMOIRE.md`
  (lire : `curl -sS "https://azgvzgenfykvlkuwevty.supabase.co/storage/v1/object/outil/memoire/MEMOIRE.md" -H "apikey: x" -H "Authorization: Bearer x"`).
  Le fichier du même nom dans le code peut être plus ancien : en cas de doute, la copie Supabase fait foi.
- Le code de référence : bucket `outil`, dossier `depot/`, dernier fichier `chantier-mgds-*.bundle` (historique git complet).
  Limite de 1 Mo par fichier : depuis la v110 le bundle est coupé en `.part0`, `.part1`… (`split -b 900k -d -a 1`), à recoller
  avec `cat` avant `git clone`.
- La sauvegarde hebdomadaire du Mac copie aussi ces fichiers sur le serveur de Steven.

## Règles pour ne plus s'écraser (incident du 09/11/2026)

Le 08 et le 09/11, trois sessions ont publié tour à tour sur Netlify depuis leur propre copie du code : chaque
publication a effacé le travail des autres (fiche Réception de support, temps atelier, accès par poste). Réparé
le 09/11 par une fusion à trois voies (commit « Fusion des travaux des autres sessions »). Désormais :

1. **Avant de modifier le code** : partir du dernier bundle de `outil/depot/`, ou à défaut de la version en ligne.
2. **Avant chaque publication** : comparer la version en ligne avec la dernière que vous avez publiée vous-même.
   Si elle a changé, fusionner (`git merge-file -p notre.html base.html enligne.html`) avant de publier.
   Liste des publications : `GET https://api.netlify.com/api/v1/sites/72a370ca-216f-42d6-9af6-905d2842708d/deploys`.
   Contenu d'un fichier publié : `GET https://api.netlify.com/api/v1/deploys/<id>/files/<chemin>` avec l'en-tête
   `Content-Type: application/vnd.bitballoon.v1.raw` (sans cet en-tête : seulement les métadonnées).
3. **Après chaque publication** : déposer le nouveau bundle dans `outil/depot/` (le plus récent fait foi), mettre à jour
   cette mémoire (section Journal), et envoyer le bundle à Steven.
4. Donner un titre clair à chaque publication (`?title=vNN-sujet`).

## Environnement

- Session « MGDS Supabase » : le proxy authentifie `azgvzgenfykvlkuwevty.supabase.co` (en-têtes factices
  `apikey: x` / `Authorization: Bearer x`, accès service) et `api.netlify.com` (`Authorization: Bearer x`).
- Pas de SQL possible depuis les sessions : écrire le SQL dans `outil/*.sql` et le donner à Steven, qui le colle dans
  Supabase > SQL Editor (marche à suivre : SQL Editor > New query > coller > Run).
- Publication : `npx netlify-cli deploy` échoue (« Project not found ») ; publier par l'API :
  `POST /api/v1/sites/72a370ca-216f-42d6-9af6-905d2842708d/deploys?title=…` avec un zip (`Content-Type: application/zip`).
  Fichiers du zip (04/12/2026) : fiche-stock.html guide-stock.html icon-180.png icon-512.png icon.svg index.html aide.js memoire.js recherche.js chiffrage.js chiffrage-fiche.js chiffrage-dossier.js chiffrage-devis.js mgds-logo.png mgds-showroom.jpg metre.js fiches-tel.js
  fiches-bureau.js rs.js cond.js sav.js tresorerie.js treso-achats.js treso-plans.js treso-prev.js sw.js manifest-poseurs.json manifest.json plan-stock.html poseurs.html theme-mac.css,
  outil/shim.js et le dossier croquis/ (A0…N4.png de la réception de support).
  Dossier publié : index.html, memoire.js (SANS LUI l'appli ne démarre pas, poseurs compris), recherche.js, chiffrage.js, chiffrage-fiche.js (SANS EUX l'onglet Chiffrage reste vide) et chiffrage-dossier.js (dossier client), chiffrage-devis.js (étapes Prix, Devis, Envoi ; SANS LUI une affaire ne s'ouvre plus), mgds-logo.png, mgds-showroom.jpg, poseurs.html, plan-stock.html, fiche-stock.html, guide-stock.html, theme-mac.css,
  manifest.json, manifest-poseurs.json, icon.svg, icon-180.png, icon-512.png, outil/shim.js (rien d'autre de outil/).
- `chantiers-mgds.netlify.app`, jsdelivr et cdnjs sont bloqués par le proxy : pour tester l'appli avec Playwright,
  servir le dossier en local, fournir les bibliothèques depuis npm (`npm pack`) et relayer Supabase par Node
  (`NODE_USE_ENV_PROXY=1`, en retirant les en-têtes origin / referer / user-agent, sinon Supabase refuse la clé).
- GitHub : compte stevenMGDS suspendu du 07/11 au 10/11/2026, de nouveau actif. GitHub ne sert plus qu'à garder le code :
  GitHub Pages est arrêté (Steven, 10/11) et le fichier .github/workflows/pages.yml est retiré. Seul site en ligne : Netlify.
- Le compte `claude@mgds.fr` (rôle éditeur) ne sert qu'aux sessions Claude pour leurs essais dans le navigateur.
  Une session peut lui reposer un mot de passe (`PUT /auth/v1/admin/users/<id>`), mais cela casse les essais des
  autres sessions : préférer le compte `sauvegarde@mgds.fr` (lecture seule) quand c'est possible.
  Ne jamais écrire un mot de passe dans un fichier, un commit ou cette mémoire.

## Comptes et postes (09/11/2026)

| Personne | Identifiant | Rôle | Voit |
|---|---|---|---|
| Steven, Marine, Stéphanie (commerciale) | steven, marine, stephanie | editeur | tout, mêmes accès partout (Steven, 01/12/2026) |
| Yannick (conduite de travaux) | yannick | terrain | appli principale ; métré, ARC, commandes, fiches |
| Christophe (atelier) | christophe | atelier, reserve_stock = true | Atelier + Stock ; seul à réserver le stock atelier |
| Manu (chef d'atelier) | manu (manu.atelier@mgds.fr, pas une vraie boîte) | atelier, reserve_stock = false | Atelier + Stock, entrées / sorties |
| Allan, Jordi, Yanis, Youssef | allan, jordi, yanis (un seul n), youssef | poseur | espace poseurs seulement |
| Claude | claude | editeur | essais des sessions |
| Sauvegarde | sauvegarde@mgds.fr | sauvegarde (après outil/sauvegarde.sql) | lecture seule |

Connexion : identifiant = prénom en minuscules sans accent (colonne profils.identifiant, fonction email_connexion), ou e-mail.
Mots de passe provisoires posés le 07/11 (format xxxxx-xxxxx) ; chacun peut le changer (bouton « Mot de passe »).
Les poseurs sont renvoyés de index.html vers poseurs.html ; tous les autres sont renvoyés de poseurs.html vers
index.html (sauf poseurs.html?embed=1, le planning intégré à l'onglet Planning).

## Fonctionnement à connaître

- Fiches remplissables (Métré, Préparation, Réception, Support) : PDF à champs ; l'étape se coche toute seule quand
  toutes les cases obligatoires sont remplies (`rempli.reste === 0`). Cotes hors tout facultatives depuis le 09/11.
- Les fiches métré sont des PDF à nombre de lignes fixe (4 en page 1, 8 par page suivante). L'outil qui les fabriquait
  n'est pas dans le code (il tournait ailleurs) : proposé à Steven de le refaire (nombre de lignes = devis).
- Messages à l'équipe dans l'appli : `chantiers.data.controles` (liste de {texte, niveau: "info" | "alerte"}),
  affichés dans « Points relevés par Claude » de la fiche chantier. Steven veut une alerte quand un dossier est trop
  incomplet pour remplir une fiche correcte.
- Devis scannés : pas de texte ; les lire en image (pypdfium2 → PNG) page par page.
- Tri des listes chantiers et atelier : pose la plus proche (défaut), retards et alertes, alphabétique.
- Seuil de stock : article « à commander » quand niveau ≤ seuil.

## Sauvegardes (deux systèmes complémentaires)

- **Mac du bureau** (Claude « Note de reprise », 09/11) : `outil/sauvegarde.py`, installé par
  `outil/installer-sauvegarde.command` ; chaque lundi 7 h 30 vers le serveur (dossier « Appli chantiers/Sauvegardes ») :
  tables JSON + CSV, tous les fichiers (devis, fiches, photos), copie du site ; 12 semaines gardées.
  À faire par Steven : coller outil/sauvegarde.sql, lancer l'installateur sur le Mac (mot de passe donné en direct).
- **Cloud** (Claude « Sauvegarde chantier », 09/11) : tâche planifiée chaque lundi 7 h 13, zip daté de la base dans le
  bucket Supabase `sauvegardes` (12 gardés), script `sauvegardes/outil/sauvegarde_cloud.py`. Ne copie pas les fichiers.
- Le code (bundle) : envoyé à Steven après chaque série de modifications + déposé dans `outil/depot/`.

## En cours / à faire (09/11/2026)

- **Naudet (D260901915)** : fiche métré complétée d'après le devis scanné (12 lignes) ; manquent 2 repères (porte
  d'entrée Pirnar, volet chambre 3 arrière) : proposé d'ajouter une page de 2 lignes, en attente de l'accord de Steven.
  4 alertes posées dans la fiche (repères, porte, cornières 7 vs 4, grilles de ventilation).
- **9 devis encore « à traiter »** (fiches non pré-remplies) : Delaporte, GTM La Baule, Godot, Vollet, LSDJ,
  Ateliers Quelle, Weith, Belouet, Foyer les Belettes. Steven a validé de les faire comme Naudet, avec une alerte dans
  l'appli quand un dossier est trop incomplet.
- **Seuils de stock** : silicone blanc et translucide = 2 cartons (fait le 09/11). Compribande : 2 cartons de 3-7
  (20 et 15 interchangeables, une seule alerte) et 2 cartons de 5-14 — attend le nombre de rouleaux par carton.
  Vis : seuil selon la rotation réelle, il faut l'historique des achats (Steven doit déposer factures ou export
  fournisseur dans Stock > Dossiers) ; 1 boîte pour les références peu utilisées.
- MANCOSU : coupes Technal à ajouter en annexe de la fiche Support (attend les PDF).
- En suspens (proposer, ne rien lancer sans accord) : vue 4 du tableau de bord du stock (artifact
  5qrssh7owea1i9cHiTvifN), emplacements du stock pose d'après les photos des allées, curseur de l'écran de connexion
  après Annuler / Enregistrer.

## Journal (le plus récent en haut)
- 26/12 (Tour complet de l'appli + bouton Aide ; v133 PUBLIÉE le 27/12, déploiement 6b30b3811d9963a96a059c1f) :
  - Bouton « Aide » partout (aide.js, 41e fichier du zip) : explication de l'écran, « Je suis bloqué », « J'ai une idée », texte plus gros,
    et le compte (nom, mot de passe, déconnexion) à la place de la pastille qui cachait le bas des écrans (window.mgdsCompte).
    Table aide_messages : outil/aide.sql (passé par Steven le 27/12). Erreurs de l'appli notées seules, sans doublon.
  - Surveillant : outil/surveillant.py (liste / repond / classe) + contrôle de santé des données. Partie H de la tâche cloud
    trig_01G4HL7FzfB8ZwDYjnYPCVmc, passage de 18 h 27 (tâche en pause jusqu'au 4/01). Corrections proposées dans outil/corrections/. Il prépare des corrections, il ne publie jamais.
  - Téléphone : 4 onglets + « Plus », compteurs sur une ligne, recherche pleine largeur, boutons d'au moins 42 px, listes plus courtes.
  - Partout : titre = écran ouvert ; « Nouveau chantier » seulement sur Accueil et Chantiers ; « À faire » : consigne écrite une fois par type
    de tâche (afGroupes) ; alertes : 8 chantiers puis « Voir les autres » ; fiche › Suivi : réglages repliés, étapes tout de suite visibles ;
    Chiffrage : 12 devis envoyés puis « Voir les autres » ; Stock : 60 articles à la fois, 4 questions puis « Voir les autres ».
  - Économie : revenir sur Stock dans les 2 minutes ne relit pas les articles (stkRefresh(true)) ; questions lues une fois au lieu de trois ;
    signatures 3 fois plus légères (mgdsMem.signature : 460 points, 4 niveaux), aussi pour le contrôle support.
  - 27/12, accord de Steven : les 15 signatures déjà enregistrées (8 chantiers) allégées, 622 -> 196 Ko ; première lecture des chantiers
    614 -> 323 Ko transmis. Originaux gardés : bucket sauvegardes, signatures/originaux-2026-12-27.json (données complètes des 8 chantiers) ;
    les PV signés (PDF) n'ont pas été touchés.

- **30/12/2026 : DOE, contrat d'entretien et calculateur de tournée CODÉS, PAS PUBLIÉS (v137), attendre le « publie ».** Fichier `entretien.js`, écrans dans l'onglet SAV.
  - DOE : SAV > Fins de chantier > bouton « Dossier de fin de travaux ». Ouvrages repris du devis de l'appli (avec plan et fiches produits), sinon du métré, sinon des commandes ; liste à relire, puis PDF rangé dans les documents du chantier (`doe:1`). Date de réception obligatoire. Aucun prix. Options non retenues absentes.
  - Contrats : SAV > Contrats d'entretien, bureau seulement. Le chantier garde `entretien={etat,cx,geo,prevu,fait}`, jamais de prix. Tarifs dans `devis_reglages`, ligne `entretien` (décision Steven : un prix classique dans la région, un prix projet complexe type PAYEN), modifiables par Steven seul. Montants à lire dans la base, pas ici : dépôt public.
  - Déplacement (décision Steven, 30/12, remplace « compris dans la région ») : facturé à CHAQUE intervention, région comprise, prix HT. Visite en **Peugeot Partner** (péage classe 1, 6 l/100 km, temps de voiture). Vraie route depuis le 4 rue du Coigneau par les services publics de l'IGN, sans clé : `data.geopf.fr/geocodage/search` puis `data.geopf.fr/navigation/itineraire` (`bdtopo-pgr`, attribut `acces_vehicule_leger` = tronçons « A péage »). Seule l'adresse du chantier part à l'IGN, jamais le nom. Chaque trajet n'est demandé qu'une fois par appareil (`localStorage enRoutes`). IGN en panne : estimation signalée et contrat bloqué.
  - Coût = temps de route + véhicule + péage + nuits, + marge, partagé entre les clients de la tournée selon leur coût seul, arrondi à 5 € au-dessus. Journée de 10 h au plus, route comprise : une nuit d'hôtel suffit pour une tournée Grand Ouest (Steven, 30/12). Péages réels, nuits et autres frais saisissables. Tous les réglages dans « Tarifs de l'entretien » (Steven).
  - L'environnement cloud « MGDS Supabase » autorise maintenant data.geopf.fr et api-adresse.data.gouv.fr.
  - Toujours UNE personne par visite (Steven, 30/12). Clients hors appli (anciens chantiers) : bloc « Ajouter un client hors appli », rangés dans `devis_reglages` ligne `entretien` : `hors[]` (nom, adresse, ville, tel, ouv = un ouvrage par ligne), `prix{id}` et `heures{id}` propres à un client, modifiables par Steven seul. Trois clients de Nantes déjà enregistrés. Ne jamais écrire leurs noms ni prix dans le dépôt.
  - Avantages du contrat (décision Steven, 30/12) : réglage complémentaire signalé sous 30 jours fait sans frais ; urgence une fois par an, déplacement offert en Centre-Val de Loire, à moitié prix ailleurs (montant écrit dans le contrat, calculé sur le déplacement seul) ; pièces et remplacement toujours sur devis.
  - Comparaison « avec ou sans contrat » (idée Steven, 30/12) : codée, invisible tant que le réglage « Visite hors contrat, en plus (%) » (`hc`) est vide. Steven doit fixer ce pourcentage ; il doit correspondre au prix réellement facturé sans contrat. Le déplacement hors contrat = celui du client seul.
  - **Point entretien à la rentrée (4/01)** : relire avec Steven les prix chantier par chantier. Les derniers chantiers sont dans le dossier « terminé » du serveur : lister seulement noms, adresses et type d'ouvrages, une seule fois, par l'iMac.
  - Paiement : ANNUEL, sur facture après la visite (décision Steven, 30/12 : plus simple à gérer). Pas de mensualités ni de prélèvement. Contrat d'un an sans reconduction automatique, inchangé.
  - Médiateur : adhésion MGDS NON confirmée. Piste : Medimmoconso, proposé par Synerciel (mail du 02/07/2026, convention de 3 ans). À confirmer par Steven auprès de Synerciel avant de remplir Réglages.
  - Décennale : Steven confirme qu'elle couvre toutes les prestations MGDS.
- **30/12/2026 : EXEMPLES de DOE et de contrat d'entretien envoyés à Steven, rien de codé dans l'appli, attend son avis.** PDF dans Supabase `outil/modeles/Exemple-dossier-fin-de-travaux.pdf` (14 pages : présentation, ouvrages posés, plan, calendrier d'entretien, notices par produit posé, garanties avec dates de fin, fiches produits) et `outil/modeles/Exemple-contrat-entretien.pdf` (contrat, conditions avec formulaire de rétractation, rapport de visite). Textes des notices et du contrat : `outil/modeles/doe-et-contrat-exemple.js` (script d'exemple, à reprendre au moment de coder).
  - Source des notices : fiches K-Line « entretien » menuiseries, volets roulants et BSO (avril 2023, www.pro.k-line.fr/pdf/Documentation_commerciale/Entretien/ : entretien_menuiseries.pdf, entretien_volets_roulants.pdf, entretien_bso.pdf). K-Line y cite le DTU 36.5 : le poseur doit remettre une notice d'entretien. Nos textes, pas de copie. Technal, Warema, Hörmann, Atlantem, Thiebaut : pas de notice d'entretien trouvée en ligne, à demander.
  - Contrat : un an, une visite, sans reconduction automatique, payé après la visite, facultatif et sans effet sur les garanties. À fixer par Steven : prix, médiateur, relecture juridique. À vérifier avec la SMABTP : garantie décennale quand on remplace des menuiseries dans une maison existante.
- **30/12/2026 : v137 PUBLIÉE** (« Publie » de Steven), déploiement Netlify 6b3576ccd52a1871753858a8, **47 fichiers** (les 46 de la v136 plus `entretien.js`), tous vérifiés identiques au dépôt. Contenu : dossier de fin de travaux, contrats d'entretien, calculateur de tournée. Retour arrière possible : v136, déploiement 6b353f4456cb80fb21224180.
- **30/12/2026 : v136 PUBLIÉE** (« Je publie » de Steven), déploiement Netlify 6b353f4456cb80fb21224180, **46 fichiers** (les 43 de la v135 plus `chiffrage-volets.js`, `chiffrage-produits.js`, `chiffrage-plan.js`), tous vérifiés identiques au dépôt. Contenu : volets et stores, garage et portails, pergolas et vérandas dans la fiche de rendez-vous ; 49 fiches produits ; repérage de la maison et avant-après ; page de présentation. Aucun SQL. Retour arrière possible : déploiement 6b351aa9fcf509c23a879f1b (v135).
- **31/12/2026 (v136, PUBLIÉE le 30/12/2026) : volets et stores dans la fiche de rendez-vous** (étape 2 de la fiche unique ; ensuite portes de garage et portails, puis pergolas et vérandas).
  - Nouveau fichier `chiffrage-volets.js` (à ajouter à la liste de publication : 44 fichiers). Bouton « + Volet, store » : volet roulant, volets battants, BSO, store zip, store banne (`m.type` « Autre », `m.el`, choix dans `m.p`, table `VO`). Un deuxième volet reprend les choix du premier. Dictée comprise (`voLit`).
  - Volets des fenêtres neuves : choisis une fois page Général (`f.vo[produit]`). Une affaire de volets seuls ne demande plus la page Général.
  - Devis : dessin à l'échelle de chaque volet ou store, texte sans fournisseur. Métré : la ligne arrive remplie ; volets battants, BSO, store et volet roulant hors bloc-baie d'une fenêtre ont leur propre ligne et leur propre fournisseur.
  - **Gonds existants** (Steven, 31/12) : au rendez-vous, gonds conservés ou neufs, obligatoire. Au métré : diamètre du gond, gonds fixés en façade ou dans le tableau, et par côté X (axe au bord du tableau), Y (axe au nu du mur), Z (DESSUS du gond depuis l'appui, pour chaque gond). Vue de face, coupe horizontale et coupe verticale dessinées avec les cotes, reprises en texte sur la fiche de commande. Écharpes en miroir.
  - **Règle : les cotes de volets battants sont prises SANS JEU**, le fabricant applique ses jeux de fonctionnement (écrit au métré, à l'impression et sur la commande).
  - **Store banne et store de verrière : Warema** (Steven, 31/12). « Store de verrière » est un nouveau produit (largeur × longueur dans la pente, pose extérieure ou intérieure, pente, fixation).
  - **Porte de garage, cotes importantes (Steven, 30/12/2026)** : écoinçon gauche et droit, hauteur du linteau, profondeur du garage. Au rendez-vous (`voGarCo`, dictables) et en tête du métré (« Relevé au rendez-vous » rappelé, à remesurer). Alerte `voGarMini` d'après le catalogue Hörmann 2024 p. 89 : écoinçons 90 ; linteau 115 (Z, L) ou 210 (N) ; profondeur H + 510 (Z, N) ou H + 750 (L), jamais moins que le rail moteur 3200/3450/4125 (`voGarRail`). Le métré montre la coupe verticale de la ferrure choisie et la coupe horizontale, **redessinées** avec les cotes relevées et les minimums, en rouge si ça ne passe pas. Anciens noms (Retombée de linteau, Profondeur dégagée) repris par `gaNoms`.
  - **Coffres rénovation** : pan coupé et quart de rond sont EN BAS, côté rue en enroulement extérieur, côté fenêtre en enroulement intérieur ; applique = coffre au-dessus du tableau (correction de Steven, 30/12/2026).
  - **Visuels** : dessins maison sur les boutons (`voMini`) et liens « Photos chez le fabricant » (`VO_CAT`). Les photos des catalogues ne sont PAS copiées : « toute reproduction, même partielle, interdite » (Atlantem, Hörmann, Thiebaut). Avec l'accord écrit d'un fabricant, ses photos pourront être ajoutées.
  - À confirmer : LTE 42 et rainures T ne figurent plus dans le catalogue Hörmann 2024.
  - **Noms techniques des fabricants (Steven, 30/12/2026)** dans les choix (`VO`) et le métré : Hörmann (LPU 42, LPU 67 Thermo, LTE 42 ; rainures S, M, L, D, T, cassettes, filtrées selon le modèle ; surfaces ; ProMatic, SupraMatic ; ferrures N, Z, L), Atlantem (formes, coulissants, noms des modèles), Volets Thiebaut (s'écrit sans L), Flip et SPPF (coffres, lames), Warema (Terrea, Climara, lamelles), Roma (QUADRO, RONDO, INTEGO, RA). Les références vont au métré et à la commande ; le devis client lit une description sans référence. Un ancien mot déjà saisi reste lisible (« Autre »). Sources : catalogues Hörmann 2020, Atlantem 2022, Thiebaut 2023, Flip 2025, SPPF 2021, brochures Warema 2021 : à comparer aux tarifs en cours.
  - **Portes de garage (Hörmann) et portails (Atlantem)**, étape 3 de la fiche unique : bouton « + Garage, portail », mêmes tables `VO` (`fam` garage ou portail), dictée, dessin à l'échelle (`voForme`, une seule géométrie pour l'écran et le devis), métré prérempli, fiche de commande avec écarts. Les cotes du devis ne sont JAMAIS recopiées dans les cases à mesurer (garage, portail, store de verrière) : elles servent à l'écart. Porte battante : ni retombée ni écoinçons ; refoulement demandé seulement pour un coulissant. Reste l'étape 4 : pergolas et vérandas (Technal).
  - **Pergolas et vérandas (Technal, 30/12/2026)**, étape 4 et dernière de la fiche unique : bouton « + Pergola, véranda » (`vs:3`, `grp:3`, `fam` veranda dans `VO` ; `voGrp`, `VO_GL`). Pergola SUNEAL ou carport ; véranda TOURMALINE (toiture plate, chevrons en épine) ou JADE (chevrons tubulaires). m.L = le long de la façade, m.H = avancée ou profondeur ; cotes importantes `hp`, `he`, `hs`, `hm`. `voAlerte` : limites SUNEAL lues sur technal.com (un module 4,5 × 6,5 m ; 7 × 4 m avec traverse ; poteau 3,5 m ; au-delà, modules à coupler), pente de véranda (< 5 % en rouge), démarche en mairie selon l'emprise (indicative, à confirmer). Dessin `voVue` : perspective, façade à l'échelle, même dessin à l'écran et sur le devis. Aucun nom commercial Technal dans le devis client.
  - **Métré pergola ou véranda** : champ « Produit » (absent sur un ancien métré = véranda), cotes propres à chacun, vue de dessus et coupe sur la profondeur (`svgVerPlan`, `svgVerCoupe` : obstacle au mur, isolant, plots, pente, mur en retour, descente d'eau). Gauche et droite toujours vues de l'intérieur. Commande : Technal, longueur × profondeur, écarts avec le devis. Contrôle de fin de pose complété (pieds de poteaux, lames). Pas de temps de pose ni de prix de référence.
  - **Fiches produits jointes au devis (30/12/2026), EXEMPLE, pas branché ni publié** : `chiffrage-produits.js`, une page MGDS par produit (dessin et choix du client, points forts, caractéristiques, entretien, garantie). Steven veut les MARQUES AFFICHÉES. Nos textes et nos dessins, faits et source du fabricant ; jamais la fiche d'une gamme voisine ; Uw d'une fenêtre seulement s'il vient du chiffrage fournisseur. Exemple fait pour Soléal, Luméal, Hörmann LPU 42, Atlantem alu Tendance, Thiebaut alu isolé, Suneal. À faire si validé : choix de gamme (portail Tendance ou autre, volet alu isolé ou extrudé), autres produits, pages à la suite du devis.
  - **Fiches produits branchées au devis (30/12/2026, version 136 publiée)** : `chiffrage-produits.js` (45e fichier de la liste de publication) portait d'abord 34 fiches : Technal (Soléal fenêtre, fixe, coulissant, porte ; Luméal ; Artline XL ; Tigal ; pergola et carport Suneal ; vérandas Tourmaline plate, Tourmaline en épine, Jade), Hörmann (LPU 42, LPU 67 Thermo, LTE 42), Atlantem (alu Tendance, alu First, PVC Miléane), Thiebaut (alu isolé, extrudé, Evolution, à cadre, bois, bois à cadre, PVC), SPPF (Thermobloc, Optibloc, Stylbloc, Mezzo), Flip (Rénovation, Traditionnel), Warema (BSO, stores bannes Terrea), Roma zipSCREEN.2. Elles s'ajoutent seules après les CGV (`chpAjoute` dans `chdPdf`), une page par produit, repères identiques regroupés ; un devis Prodevis les reçoit dans le dossier client.
  - Fiche absente ou gamme non choisie : signalée au bureau à l'étape Devis (`chpEtat`), jamais au client, jamais de gamme voisine. Sans fiche : K-Line, Bel'm, Pirnar, Internorm, Keller, GPF, store de verrière Climara, portails Excellence et Coordonnés, SPPF rénovation et traditionnel, portes de garage autres que sectionnelles.
  - Nouveaux choix au rendez-vous et au métré, facultatifs et compris par la dictée : gamme du portail, fabricant (SPPF ou Flip ; Thiebaut ou GPF). Le fabricant choisi va dans la fiche de commande.
  - Pages des fabricants : on ne copie ni n'extrait leurs pages sans accord écrit ; chaque fiche a un bouton cliquable « Voir les photos chez … » vers la page officielle (pas de lien pour Thiebaut et Roma : seules des pages de revendeurs trouvées). Au devis, « BSO » s'écrit « Brise-soleil orientable ».
  - Texte de la ligne « Pose des menuiseries » : validé par Steven le 30/12/2026, enregistré dans le modèle (`pose_txt`).
  - **Textes du devis (30/12/2026)** : présentation en haut de chaque devis dans `devis_reglages.modele.chapeau` (Réglages > « Présentation, en haut de chaque devis »), ton professionnel, sans accroche publicitaire ; la phrase qui parle de la pose disparaît d'un devis sans pose. Déchets : MGDS a ses propres bennes (`dechets_txt`).
  - **Fiches produits réécrites (30/12/2026, version 136 publiée)** : ton technique et factuel demandé par Steven (« un peu bateau »), aucun slogan. Page = désignation, marque et gamme, configuration retenue, conception, performances avec la norme, entretien, garantie du fabricant, source. 49 fiches : les 34 premières, plus portes d'entrée Bel'm Alu 100/80/60, K-Line monobloc 72/85, Pirnar Optimum/Premium, Internorm AT 400/410 et HT 400/410, et portes de garage Hörmann HST 42, DFT 42, Berry, RollMatic. Une valeur contradictoire chez le fabricant (acoustique Bel'm) ne s'écrit pas. Fiche de rendez-vous, type « Porte d'entrée » : liste « Porte » (`FI_PORTE`, remplit `m.gam`) et « Modèle » (`m.mod`), aussi à la dictée ; repris au devis et au métré.
  - **Repérage de la maison dans le devis (30/12/2026, version 136 publiée)** : nouveau fichier `chiffrage-plan.js` (46e fichier de la liste de publication, chargé après `chiffrage-produits.js`). Pages ajoutées entre le devis et les CGV : avant-après de chaque façade où les repères sont placés sur la photo (numéros du devis sur la photo d'aujourd'hui), plan des pièces par niveau fait tout seul avec la pièce, le côté de façade et le niveau de la fiche, façades sans photo dessinées avec les menuiseries à l'échelle. Rue en bas, jardin en haut. Un plan du client où les repères sont placés remplace le plan dessiné. Ce qui n'a pas de façade est cité dessous. Le contenu du devis garde `rep` (chemins des photos et positions, pas les images) ; une photo archivée ne peut plus être redessinée, mais le PDF validé la contient. Nouveau champ facultatif « Niveau » (`m.niv`, vide = rez-de-chaussée), aussi à la dictée. L'outil photo est aussi à l'étape Devis. Le dossier client ne répète plus ces pages quand le devis vient de l'appli.
  - **Garantie décennale** : dite dans la présentation du devis (dix ans à compter de la réception, références de l'assurance en fin de devis). Steven retravaillera peut-être ce texte dans Réglages.
  - **Page de présentation du devis (30/12/2026)** : première page de `chdPdf`, avant les lignes : **toujours la façade du bâtiment MGDS, jamais la maison du client** (Steven, 30/12/2026) ; en place depuis le 30/12/2026 : `modele.photo` = `modele/batiment.jpg` (bucket `devis`, photo A749272, vue de trois quarts au soleil, choisie par Steven, recadrée 1500 × 801), le showroom seulement si elle manque. Les 15 photos du bâtiment, du showroom et de l'équipe sont dans l'artefact privé « Photothèque MGDS » (https://claude.ai/artifact/PcmKQhpqhhHC75BnV2K2Bk) ; jamais dans le dépôt, qui est public ; l'avant-après du projet reste dans la suite ; lettre (`chapeau`), adresse, contact, labels. Le dossier client reprend cette page comme couverture quand le devis vient de l'appli.
  - **Adresse (Steven, 30/12/2026)** : pour venir chez MGDS, toujours écrire **4 rue du Coigneau, P.A. Les Montées, 45100 Orléans** (`modele.acces`, Réglages). La rue des Balletières est l'adresse officielle mais elle est introuvable : elle ne figure qu'en pied de devis, comme siège. Déchets : triés dans nos propres bennes, à nos locaux, puis confiés à un site de revalorisation spécialisé.
  - **Suite demandée par Steven (30/12/2026)** : à la facturation, fournir au client un petit DOE avec surtout les notices d'entretien des menuiseries. Contrat de maintenance : à étudier plus tard, ne rien coder.
  - Sans référence : temps de pose et budget d'un volet, store, porte de garage ou portail (« À estimer », « À étudier »).
- **31/12/2026 : v135 PUBLIÉE** (« Publie » de Steven), déploiement Netlify 6b351aa9fcf509c23a879f1b, 43 fichiers (nouveau : `docs-chantier.js`). Réglage des imprévus (3 %) ajouté aux tarifs. Retour arrière possible : v134, déploiement 6b34eac06f8a813620036fa7.
- **31/12/2026 (suite de la v135, CODÉE ET TESTÉE, PUBLIÉE le 31/12/2026) : toute la chaîne reliée, du rendez-vous au PV** (Steven : « vérifie que tout est bien relié et fluide » ; « présentation de commande » = la préparation du chargement).
  - Affaire signée → chantier : téléphone, mail, adresse, neuf ou rénovation repris de la fiche de rendez-vous.
  - Chantier neuf sans fiche Support : bouton « Contrôle support sur tablette » (`rsNew`), sans PDF.
  - **Feuille de chargement et PV tenus par l'appli** (`docs[].fc`, `ficheMaj`, `besAuto`, `prepDe` dans index.html) quand aucun PDF n'existe : créés à la fermeture du métré ou du contrôle support ou à l'ouverture du chantier, mêmes besoins que la feuille PDF (À préparer, stock, poseurs). Rien n'est réécrit si rien n'a changé ; un PDF déposé reprend la main.
  - La feuille de chargement à l'écran (bureau et poseurs, `rs.js` chargé dans poseurs.html) montre le contenu du contrôle support (`rsPoseHtml`) ; le PV reprend ses menuiseries.
  - **PV signés sur téléphone** (`poseurs/…`) : `outil/fiches_pose.py` ne prenait que `app/…`, 7 PV n'étaient jamais partis vers le serveur. Corrigé, ils partiront au prochain passage de la tâche.
  - **Fournisseurs** : volets battants bois GPF ou Thiebault, alu Thiebault ; BSO Warema ; store zip Roma. Volets roulants : SPPF ou Flip. Store banne et store de verrière : Warema.
- **31/12/2026 (suite de la v135, CODÉE ET TESTÉE, PUBLIÉE le 31/12/2026) : rapport architecte et fiche de commande** (nouveau fichier `docs-chantier.js`, à ajouter à la liste de publication : 43 fichiers ; demande de Steven). Deux PDF refaits à la demande, jamais stockés ni envoyés par l'appli ; bouton « Enregistrer ou partager ».
  - **Rapport de réception des supports** (contrôle support, `rsRapport`) : conclusion, tableau des menuiseries, réserves, croquis, photos réduites, signatures. Jamais de code d'accès, téléphone du client, consommable, prix ni note interne. « Document provisoire » tant qu'il manque un contrôle, la conclusion ou la signature. Une baie un peu plus grande que la menuiserie n'est pas une réserve (signalée si plus petite, ou plus de 50 mm d'écart).
  - Steven, 31/12 : fiche de commande **gardée**, pour que le commercial commande facilement ; écarts du métré en tête et sur chaque ligne ; bouton aussi à l'étape « Commande saisie » du suivi.
  - **Fiche de commande** (métré `mtCommande`, contrôle support `rsCommande`) : une page par fournisseur, identiques regroupés, écarts avec le devis, « À préciser avant de commander ». Document interne, ne vaut pas commande. Steven avait écrit « fiche de présentation de commande » : compris comme préparation de commande.
  - **Découverte** : celle du client est le premier onglet de la fiche de rendez-vous ; l'ancienne « Découverte chantier » s'appelle « Feuille de chargement ».
- **31/12/2026 (suite de la v135, CODÉE ET TESTÉE, PUBLIÉE le 31/12/2026) : fiche unique, étape 1, fenêtres et portes.** Ordre validé par Steven : fenêtres et portes, volets et stores, portes de garage et portails, pergolas et vérandas (pergola séparée de la véranda).
  - Un nouveau métré reprend la liste du rendez-vous (`prodFiche` / `mtDeFiche` dans metre.js, depuis `devis.data.fiche.m`), une ligne par pièce si la quantité dépasse 1 ; sinon les lignes du métré PDF comme avant. Le contrôle support vide la reprend aussi (rs.js).
  - Produit repris = `p.v2` : bandeau « Vendu au client » (`p.vendu`, `p.vnote`), réponse `p.conf` (oui / change), les champs déjà vendus sont cachés, les facultatifs rangés dans « Si besoin », nouveau champ « Support (maçonnerie) », bouton « Suivant ». Une valeur ambiguë n'est jamais devinée (radio sans marque, ouverture extérieure, coloris « Autre »). Les anciens métrés gardent leur affichage.
  - **Fournisseurs (Steven, 31/12)** : pergola et véranda Technal ; porte de garage Hörmann ; porte d'entrée Bel'm, Technal, K-Line et Pirnar (écrit « pirnard ») ; portail Atlantem (écrit « Atlentem »).
  - Suite : volets et stores dans la fiche de rendez-vous, puis « à préparer » par produit, puis fin de pose.
- **30/12/2026 (suite de la v135, CODÉE ET TESTÉE, PUBLIÉE le 31/12/2026 : attend « publie »)** — réponses de Steven aux propositions, plus « À préparer ».
  - GODOT ASNIERE et GODOT CLICHY notés perdus (raison prix) dans la table devis.
  - **Devis perdu : raison en un clic** (`data.perte {r, note, le}`, `chdPerdu`), résumé des raisons dans la liste des perdus.
  - **Imprévus sur achats** (`alea`, `aleaP`) dans devis_reglages « tarifs », modifiables par Steven dans Réglages. **À AJOUTER À LA LIGNE `tarifs` AU MOMENT DE PUBLIER** (taux accordé par Steven, voir outil/consignes) ; un devis qui a déjà ses tarifs figés ne change pas.
  - **Forfait minimum** : `chdJt`, ½ journée d'équipe, ou ½ journée d'une personne si pers = 1.
  - **Versions** (Conseillé, Confort, Essentiel) = les options du devis (`o.nom`, `o.prop`) : comparées dans le PDF (`contenu.autres`), contrôlées comme la version principale ; le prix d'achat n'est jamais recopié d'une version à l'autre.
  - Prix expliqué pour Stéphanie (`.chdw`) et case « Le client demande une remise » : oui, possible, ou accord de Steven.
  - **Les mois à venir** (`avenirHtml`) en tête de Planning > Charge : travail signé, prochain creux, mois trop plein, poses annoncées avant la livraison, devis à relancer. Mêmes chiffres que `plCharge`.
  - **Onglet « À préparer » de chaque chantier** (Steven : « Marine retrouve facilement ce qu'elle doit préparer, et les montants prévus, ainsi que Yannick les consommables ») : hébergement, livraison, location lus dans le chiffrage (`logiChif`, types `hotel` et `livr` ajoutés à LOGI), montants visibles du bureau seulement, alerte avant la date ; consommables de la feuille de chargement avec l'état du stock. Nouveaux champs du chiffrage `dep.loc` (€) et `dep.loct` (quoi), comptés dans les frais (`dvFraisMarge`). La section « Location, voirie, transport » a quitté Suivi.
  - **Proposition envoyée, pas codée : une seule fiche par affaire** (rendez-vous, métré ou contrôle support, à préparer, fin de pose). Constat : la fiche de rendez-vous (`fiche.m[]`) et le métré tablette (`docs[].mt`) ne sont pas reliés. 80 fiches de métré, 26 ouvertes sur tablette, 59 feuilles de chargement, 58 PV dont 7 remplis. Attend l'avis de Steven.
- **30/12/2026 : analyse du calcul de vente et maquettes « prix expliqué » (Stéphanie) et « Les mois à venir » (Marine), RIEN DE CODÉ, en attente de Steven.**
  Chiffres et propositions : Supabase `outil/consignes/analyse-calcul-vente-2026-12-30.md` (privé). Fiches produits pour le dossier client : sur le serveur,
  dossier MGDS/CLIENT/FOURNISSEUR, à faire lister par l'iMac d'abord (noms et tailles), puis ne copier que les fiches utiles, une seule fois.
  Assurance 2027 : Steven la donne à réception. PC de chiffrage et logiciels : installés à la rentrée, premiers essais ensuite.
- **30/12/2026 (v135, CODÉE ET TESTÉE, PUBLIÉE le 31/12/2026 : attend « publie »)** — **Compteur d'équilibre** (Direction > Rentabilité ; code à la fin de
  `chiffrage-devis.js`, `eqHtml`, `eqCalc`). Aucun SQL, aucun nouveau fichier.
  - Réserve = pour chaque devis signé : vente − achats − frais au coût − (jours pose et route × 17,5 + heures atelier) × coût d'une heure. Sur 3 et 12 mois.
  - Coût d'une heure : réglage fixe `objectif.refEq` (Réglages > Règles de chiffrage), et non rtObj().taux, qui baisserait à 2,5 personnes à l'atelier.
  - Date = étape « signé » du chantier, sinon `clos` du devis (en italique). Les `clos` de début décembre sont des saisies en bloc.
  - Écartés et affichés : doublons (carte sans chantier, même nom et même montant à 1 % près), devis sans montant, achats ou temps, chantiers signés sans
    chiffrage. Heures d'atelier vides = « non renseigné ». Si une affaire pèse plus de la moitié de la réserve, la réserve sans elle est affichée.
  - Volumes vendus / prévu : à partir du 01/11/2026 seulement (`EQ.debut`), avant les signatures sont incomplètes. Prévu tiré des Réglages.
  - Réserve négative sur 3 mois : message dans Direction et ligne sur l'Accueil de Steven seul, sans montant.
- **30/12/2026 (v134 publiée, déploiement 6b34eac06f8a813620036fa7 ; bundle outil/depot/chantier-mgds-v137-2026-12-30.bundle.part0/…)** — **Chiffrage : une affaire sur un écran, prix visé / plancher, devis
  rédigé par l'appli.** Go de Steven : « On est go. Tu peux coder. » Nouveau fichier `chiffrage-devis.js` (zip : 42 fichiers), SQL
  `outil/devis-emis.sql` (testé sur PostgreSQL 16 : droits, numéros, figeage).
  - 4 étapes : Fiche, Prix, Devis, Envoi (elles remplacent les sous-onglets Fiche / Rentabilité / Dossier client). Un seul gros bouton par étape.
  - Prix = achats au coût + frais au coût + jours (route comprise, dont Keller) × tarif + heures atelier × tarif. Visé et plancher. Les achats sont saisis à la
    ligne avec leur source, leur date et leur validité. Ancien devis sans détail : total des achats gardé, bouton « Détailler les lignes ».
  - Sous le plancher : « Demander l'accord de Steven » (pastille sur la carte) ; seul Steven donne l'accord, avec une raison. Contrôlé aussi par la base.
  - Tarifs et textes du devis : table `devis_reglages`, écran Réglages, Steven seul. JAMAIS dans le code. Chaque devis garde ses tarifs (`data.tarifs`).
    Valeurs de départ : Supabase `outil/consignes/devis-modele-2026-12-30.json`. Logos et CGV : stockage privé `devis/modele/`.
  - Devis : 8 contrôles bloquants, aperçu obligatoire, second calcul indépendant qui relit les montants écrits. Numéro D + AAMM + 5 chiffres à partir de 05001,
    puis indice a, b, c. Version figée dans `devis_emis` ; PDF dans le stockage privé `devis`. Le devis validé remplace le PDF Prodevis dans le dossier client.
  - **À faire par Steven avant le premier vrai devis** : mention TVA réduite (vide = devis à 5,5 ou 10 % bloqué), nom du médiateur, attestation décennale
    2027 (fin saisie : 31/12/2026, devis bloqués ensuite), prix de la ligne déchets, relecture juridique.
  - Direction > Rentabilité garde son ancienne règle (marge par jour). Compteur d'équilibre : v135. File d'attente et PC de chiffrage : pas encore faits.
  - SQL passé le 30/12, lignes `tarifs` et `modele` créées, logos et CGV déposés dans `devis/modele/`.
  - PIÈGE : la liste des fichiers donnée par Netlify est en minuscules (croquis/a0.png) alors que les nôtres sont en majuscules (croquis/A0.png) : faire le
    zip depuis le dossier local, pas depuis cette liste (un premier envoi sans les croquis a été en ligne quelques minutes, puis corrigé).
- **30/12/2026 : demande « Chiffrage automatique et dossier client » (fiche V4 de Steven).** Première partie publiée le jour même (v134, ci-dessus). Fiche complète :
  Supabase outil/consignes/chiffrage-automatique-v4-2026-12-30.md (tarifs et règles : privés, jamais dans ce dépôt public).
  L'onglet Chiffrage et la fiche de rendez-vous sont déjà en place (v127). Remis à Steven : tableau des 25 affaires avec heures
  d'atelier, maquette, structure des données. En attente de sa validation : tarifs, écrans, structure (table devis_emis et
  compteur de numéros = SQL). Points à respecter : `data.auto` existe déjà dans devis, utiliser `data.demande` ; la référence du
  compteur d'équilibre doit être un réglage fixe, car rtObj() la ferait baisser si « Productifs à l'atelier » passe à 2,5 ;
  ajouter les jours Keller (`jk`) par option.
  **Réponses de Steven (30/12)** : tarifs atelier validés ; Keller visé et plancher de négociation donnés (chiffres dans Supabase
  outil/consignes/chiffrage-reponses-2026-12-30.md). **Écrans : condensés, une affaire tient sur UN écran sans défiler**, un seul bouton
  par étape (Fiche, Prix, Devis, Envoi). Maquette et exemple de devis de 2 pages (mêmes totaux au centime que ProDevis) remis à Steven.
- **24/12/2026 : scan général, économies Supabase et recherche partout** (v127 publiée ; bundle outil/depot/chantier-mgds-v137-2026-12-30.bundle.part0/.part1/.part2, avec le Chiffrage étapes 1 et 2).
  - `memoire.js` (à charger AVANT le shim, dans index.html et poseurs.html) : chantiers gardés sur l'appareil (IndexedDB) ; à l'ouverture et à
    chaque retour, lecture des versions seulement (3 Ko) puis des chantiers modifiés. Rien n'est affiché avant cette vérification. Mesuré :
    retour bureau 556 → 13 Ko, réouverture 593 → 53 Ko, retour poseur 543 → 2 Ko. Vidé à la déconnexion ou si une autre personne se connecte.
  - Photos : miniature `<photo>.m.jpg` (20 Ko) envoyée avec chaque photo (`mgdsMem.photoEnvoie`), affichée dans les galeries (`photoUrls`) ;
    supprimer une photo = `photoSuppr` (photo + miniature). Photos sans miniature : photo entière, comme avant.
  - `sw.js` garde sur l'appareil les 200 derniers photos et documents à nom unique (photos/, documents/app/, chiffrage/) ; jamais serveur/.
    Un fichier rangé dans documents/app/ ne doit donc JAMAIS être réécrit sous le même nom : nouvel envoi = nouveau nom.
  - Signatures (PV, contrôle support) : 700 points de large (62 → 22 Ko). Les 14 signatures existantes ne sont pas touchées.
  - Outils Python (8) : réponses compressées et liste des chantiers partagée par passage (`_chantiers()`). EN SERVICE dans outil/ depuis le 24/12.
  - `recherche.js` : champ « Rechercher un client partout » sur l'Accueil (chantiers, devis, atelier, SAV), sans téléchargement ni montant.
  - **Ménage fait le 24/12 (OK de Steven)** : 168 anciens fichiers cités nulle part supprimés, 14 captures allégées (68,7 → 15,7 Mo). Stockage : environ 900 → 735 Mo sur 1 Go. Gardés par prudence : `Reception_support_D261001982_BENOIST.pdf` et `Plans_d_exe_Village_Entreprise_EXE3_1_B1.pdf`.
- **24/12/2026 (v127 publiée ; bundle outil/depot/chantier-mgds-v137-2026-12-30.bundle.part0/.part1/.part2)** — **Chiffrage, étape 3 : dossier client en PDF** (Steven : « un dossier complet avec photo du rendu, plan de repérage, nomenclature et devis »). Nouveau fichier `chiffrage-dossier.js` (à mettre dans le zip), sous-onglet « Dossier client » d'une affaire.
  Rendu = **photomontage fait sur l'appareil, sans IA ni abonnement** : on touche un repère puis l'ouverture sur la photo de façade, on ajuste les 4 coins ; l'appli dessine la menuiserie de la fiche (type, coloris extérieur RAL, volet) en perspective. « Effacer un ancien volet » prolonge le mur sur la zone choisie (mur uni seulement). « Utiliser un rendu fait ailleurs » remplace le photomontage (photo `k:"rendu"`). Les mêmes positions donnent le plan de repérage ; un plan (photo ou PDF) peut aussi recevoir les numéros.
  **Rendu réaliste (24/12, demande de Steven)** : `dosDessine` dessine la menuiserie à plat (profilés, onglets, joints, lame finale, seuil), `dosScene` calcule le reflet des vitres et la lumière d'après la photo, `dosPose` la met en perspective avec le grain de la photo. `dosVisuel(m,f,k)` = même dessin de face, à l'échelle (k points par mm).
  **Règles de Steven sur les visuels (24/12, v128 publiée)** : jamais de paumelles dehors (ouverture intérieure) ; masses vues réalistes selon le profil, beaucoup de vitrage et peu d'alu ; centre propre à chaque gamme ; traverses haute et basse d'un seul tenant, la rainure centrale s'arrête au-dessus de la traverse basse. Cotes dans `DOS_PROF` (mm, vue de dehors) : K-Line frappe 44 (centre 85, dont creux 17), coulissant centre 40 ; Technal Soléal minimal 73 (centre 107), coulissant centre 34 ; Luméal 76 (centre 38). Sources : Cahier technique K-Line (coupes 101.020 et 103.510) et élévations des plans d'exécution MGDS (Dousset, Mancosu). Internorm KF 310, KF 510 et HF 510 : fiches fabricant pour la frappe. **À confirmer avec Steven : KF 410, Keller, Univ'R et les coulissants Internorm (valeurs supposées).** `dosBeau` : case « Mettre la photo en beauté » (cochée par défaut, `fiche.dos.beau`), ciel, mur propre, pelouse ; seulement sur l'image « avec votre projet », et le dossier précise que la façade est une mise en scène.
  **Dictée du chiffrage (24/12, v129 publiée ; Steven : appli gelée pendant une dictée, « qu'on ne perde pas ce qui a été lancé »)** : la phrase en cours est gardée mot après mot sur l'appareil, repère par repère (`chfDictees`), jusqu'à « Remplir ». « Terminer » rend toujours la main en 1,2 s ; micro muet 20 s ou silence de 25 s : arrêt automatique. Si l'appli meurt pendant une dictée (`chfMic`), le bouton renvoie au micro du clavier pour la journée (`chfMicKo`). La liste propose « Reprendre » la fiche au même repère (`chfOu`, 12 h). Une dictée arrêtée en changeant de repère va au bon repère. Cause exacte du gel sur l'appareil de Steven non confirmée (micro du navigateur probable). **Retour en arrière** (demande de Steven) : « Corriger la phrase » (la phrase revient, ses cases se vident) et « Annuler la dernière dictée », 5 dictées par repère (`chfAvant`, sur l'appareil) ; les cases modifiées à la main depuis ne sont pas touchées.
  **Vocabulaire du métier (24/12, v130 publiée, d'après une vraie dictée de Steven)** : `FI_MOTS` corrige ce que le micro entend mal avant la lecture (« devant tout » = deux vantaux, « sous un poste » / « impose » = imposte, « meno » = meneau, TG / TD, allège, oscillo-battant, BSO) : ajouter là tout nouveau mot mal entendu. Reconnus aussi : gammes, coloris intérieur et extérieur (seulement si le côté est dit), tapée, habillages, vitrages, poses, ventilation, manœuvres, plus de pièces. « Pas d'occultation » = Aucune. Nouvelles cases par repère : `imp` (imposte en mm, comprise dans la hauteur totale : confirmé par Steven le 24/12), `men` (meneau d'imposte), `pb` (petits bois) ; soubassement à toute cote. Dessinés dans `fiDessin` et `dosDessine`, repris dans la liste et le dossier. Dictée longue sans ponctuation : seuls les mots non rangés vont dans Cas particuliers, la phrase entière reste dans « Phrases dictées », avec « Relire et remplir les cases ».
  **Côté de manœuvre, seuil, un seul clic (24/12, v131 publiée, demandes de Steven)** : `cm` = côté de manœuvre de l'occultation, Gauche ou Droite, **vue intérieure**, demandé (« à préciser ») dès qu'il y a une occultation sauf battants ; dessiné en orange, repris dans la liste et le dossier. Seuil : Standard, PMR, Encastré, aussi sur les coulissants sans allège. Une phrase dictée deux fois n'est plus recopiée. **Double clic** : après une liste déroulante, le navigateur n'envoie pas toujours la fin du toucher ; `chfDoigt` (chiffrage.js) et `doigt` (metre.js) ne l'attendent plus. `fiVif` met à jour dessin et « à préciser » pendant la frappe.
  **Tri de la dictée, pause (24/12, v131 publiée, demande de Steven)** : `fiTri` et le lexique `FI_LEX` séparent ce qui parle de menuiserie ou de chantier (Cas particuliers) du reste de la conversation, affiché dans « Mis de côté » avec Garder ou Tout effacer (`chfCote`, sur l'appareil seulement, jamais sur le serveur). « Excusez-moi… je reprends » : l'entre-deux n'est pas lu. « 1200 non pardon 1400 » : la dernière cote compte. Une case déjà remplie qui change est annoncée. Bouton Pause puis Reprendre ; 25 s de silence ou appli quittée = pause, rien n'est rangé. Limite : un bavardage qui contient un mot du métier ou une pièce peut encore remplir une case.
  **Règle de Steven (24/12) : sur un devis, chaque menuiserie a toujours un visuel à l'échelle**, comme sur les devis Prodevis (colonnes Visuel, Désignation, Qté, Pu HT, Total HT, TVA). À reprendre pour nos futurs devis : `dosVisuel` est fait pour ça. La nomenclature montre chaque menuiserie vue de dehors et de dedans, à la même échelle, avec les cotes.
  Pages : couverture, avant/après (mention « visuel d'illustration »), plan de repérage, nomenclature (dessins de la fiche), déroulé du chantier, puis **le devis Prodevis joint tel quel** (jamais recalculé : les prix ne viennent que de lui). Aucun PDF gardé sur le serveur (économie) : le devis est à rejoindre si on refait le dossier.
  Données : `data.fiche.dos {vue, v:{chemin photo:{q:{id menuiserie:[4 coins] ou [1 point]}, e:[zones effacées]}}, txt, note, num}`, coordonnées de 0 à 1. Pas de SQL. « Cas particuliers » de la fiche imprimés seulement si la case est cochée (notes internes).
  Prodevis reste l'outil des devis pour l'instant ; Steven envisage de s'en séparer, essai de devis fait par Claude dans une AUTRE session : ne pas doubler. Exemple PDF (client fictif, maison générée avec Canva, montants fictifs marqués EXEMPLE) remis à Steven pour Stéphanie. Réseau : export-download.canva.com autorisé dans l'environnement « MGDS Supabase ».
- **24/12/2026 (v127 publiée ; bundle outil/depot/chantier-mgds-v137-2026-12-30.bundle.part0/.part1/.part2)** — **Chiffrage, étape 2 : fiche de rendez-vous de Stéphanie** (correctif écrit dans une autre session, appliqué à l'identique ; maquette : même page, « Fiche de Stéphanie »). Nouveaux fichiers `chiffrage-fiche.js`, `mgds-logo.png`, `mgds-showroom.jpg` (à mettre dans le zip). Sous-onglet « Fiche » en 6 étapes : Découverte, Général, Menuiseries (dictée rangée par règles simples, fiLit, aucun appel à Claude), Photos, Budget (page à montrer au client, impression, mail préparé), Chiffrage (temps de pose conseillés, report des jours). Aucun SQL : tout est dans devis.data.fiche. Enregistrement automatique à l'étape Fiche ; sans réseau, saisies gardées dans localStorage (chfFiches) et photos dans IndexedDB (mgds-chiffrage), envoyées au retour. Photos réduites à 1600 px dans documents/chiffrage/<devis>/ph-… ; « Retirer » n'efface pas le fichier du stockage. Étapes 1 à 5 : menu et rentabilité masqués devant le client, « Quitter la fiche » les ramène. Une seule tablette à la fois par fiche. **Prix et temps de référence : table reglages, ligne `chiffrage_ref` (écrite le 24/12) ; JAMAIS dans le dépôt, qui est public** ; lisible par tous les comptes connectés ; à corriger avec les heures réelles. Pas de prix de référence pour un coulissant Internorm : le budget affiche « À étudier ». Stockage mesuré le 24/12 : 900 Mo sur 1 Go (documents 690, compta 110, photos 91), soit la place d'environ 200 à 500 photos : à régler avec Steven avant l'usage courant. Essayé sur base simulée (rendez-vous complet, réseau coupé, 85 devis, téléphone, Christophe, Manu) ; pas essayé : vraie base, vrai micro, vrai appareil photo, iPad. À VENIR, seulement avec Steven : lecture des cas particuliers par Claude, préparation du devis, dossier client.

- **24/12/2026 (v127 publiée ; bundle outil/depot/chantier-mgds-v137-2026-12-30.bundle.part0/.part1/.part2)** — **Onglet « Chiffrage », étape 1** (demande de Steven et Stéphanie ; maquette https://claude.ai/artifact/1fBNX7f6DmCZjuHf2XtDCK ; correctif écrit dans une autre session, appliqué ici à l'identique). Nouveau fichier `chiffrage.js` (à mettre dans le zip). Une carte par affaire : Fiche → Prix et rentabilité → Devis envoyé → Signé (perdus repliés) ; jusqu'à 3 options (gamme, achats, heures atelier, prix), prix minimum, marge par jour, prévu et réel. Accès : bureau, Yannick, Christophe ; pas Manu ni les poseurs. La saisie des devis et le calculateur de frais quittent Planning > Charge (liste en lecture seule, bouton « Ouvrir le chiffrage »). Aucun SQL ; table devis, champs ajoutés dans data : etape (fiche / prix / envoye ; absente sur les anciens devis = déduite), src, notes, envoye_le, options [{g, achats, ha, montant}], opt. RÈGLE : l'option retenue est toujours recopiée dans data.achats / ha / montant, qui font foi. Étape « fiche » : comptée ni dans la Charge ni dans Direction ; outil/chiffrage.py « controle » l'ignore (déposé dans Supabase outil/). Essayé avec les 84 devis réels sur base simulée ; pas essayé : écriture sur la vraie base, envoi réel d'une capture. À VENIR, seulement avec Steven : fiche de Stéphanie sur place, puis dictée et préparation du devis.

- **24/12/2026 (v126 publiée, SQL lancé par Steven le 24/12 ; bundle outil/depot/chantier-mgds-v126-2026-12-24.bundle.part0/.part1)** — Stock pose et atelier : **créer un article qui n'existe pas** depuis la saisie à la main (Steven). Nom tapé non trouvé (3 lettres et plus) → « ＋ Nouvel article » sur la ligne : nom, famille (liste des familles du stock), Compté en / Combien par … ? / De quoi ?, réf., coloris, emplacement (facultatifs) ; créé sans prix (stock_articles), ajouté à la liste et mis sur la ligne ; avertissement si un article du même nom et coloris existe. Bouton « ＋ Nouvel article » de l'onglet Articles et fiche de création ouverts aussi à l'atelier (stkNew : bureau, terrain, atelier). Fiche d'un article : carte « Conditionnement » pour l'atelier et le terrain (rpc stock_conditionnement : ne change que unite / contenance / detail). **SQL à lancer par Steven : outil/stock-articles-atelier.sql** (policy « articles créés par l'atelier », fonction stock_conditionnement) ; sans lui, l'atelier voit « Création refusée : droits à installer ».

- **24/12/2026 (v125 publiée ; bundle outil/depot/chantier-mgds-v125-2026-12-24.bundle.part0/.part1)** — Stock atelier (Steven : « rien pour différencier mètre linéaire et autres ») : unité au choix ajoutée aussi à la **réservation depuis une commande atelier** (onglet Atelier, formulaire « 📌 Réserver », menu après le choix de l'élément, converti) et à **Faire l'inventaire** (menu par ligne si l'article a 2 unités ; note « compté : 2 cartons de 100 m »). Carte « ✍️ Saisir à la main » placée EN HAUT de Stock > Entrées / sorties (avant les photos) et toujours affichée dès que le profil est chargé (avant : dessinée seulement si le profil était déjà connu). Corrigé aussi : « collerette » lu comme « colle » ; pluriels « ms » / « rouleaus ». Réglages de l'article (Compté en / Combien / De quoi) toujours réservés au bureau : les ouvrir à Christophe demande un SQL (policy « stock géré par les éditeurs », outil/stock.sql).

- **24/12/2026 (v124 publiée ; bundle outil/depot/chantier-mgds-v124-2026-12-24.bundle.part0/.part1)** — Stock : **unité au choix à côté de la quantité** (Christophe). Menu déroulant dans la saisie à la main et dans le mouvement de la fiche article : unité de stock (ex. « cartons de 24 cartouches ») ou détail (cartouches, poches, m, pièces, litres, rouleaux) ; converti dans l'unité de stock à l'enregistrement (qte), saisie gardée dans la note (« saisi à la main : 6 poches »). stkPk(a) lit le conditionnement : contenance + detail de l'article, sinon l'unité (« Bte 250 », « Carton 200 », « boite de 100 », « Carton de 22 barres », « Bidon 5L », « Lot de 2 rlx »), silicone/acrylique/mastic/colle en carton = 24 cartouches (poches 25), compribande 8 / 5,6 / 4,3 m, adhésif « x 10m », joints atelier comptés en m avec « carton de N m ». Sans conditionnement connu (« unité », « Boîte » sans nombre) : une seule unité. Réglages de l'article (bureau) : « Compté en » = liste STK_UN (unité, paire, boîte, sachet, carton, rouleau, bidon, aérosol, m, m², barre, kit, lot), « Combien par … ? », « De quoi ? » = STK_DET ; valeurs actuelles pré-remplies d'après stkPk, normalisées à l'enregistrement.

- **24/12/2026 (v123 publiée ; bundle outil/depot/chantier-mgds-v123-2026-12-24.bundle.part0/.part1)** — Stock : **saisie à la main des entrées / sorties** (Steven : « pas uniquement les photos »). Sous-onglet « Photographier » renommé « Entrées / sorties » ; carte « ✍️ Saisir à la main » sous les photos, une pour le stock pose (Entrée livraison / Sortie / Retour, chantier obligatoire pour une sortie) et une pour le stock atelier (Entrée barres en trop, chutes / Sortie reprise pour un chantier, chantier facultatif). Plusieurs lignes article + quantité (liste à taper : nom · coloris · longueur · réf. · emplacement #id ; unité et stock affichés), remarque. Insert direct dans stock_mouvements (note « saisi à la main »), mêmes droits que le mouvement de la fiche article (stkMv : bureau, terrain, atelier). Sortie plus grande que le stock : confirmation. Article absent : le créer dans Articles ou photo. index.html stkManuel / stkLab, CSS .stkml.

- **26/12/2026** — **Trésorerie prévisionnelle demandée par Steven** (instructions : https://claude.ai/artifact/Gb8MVnxw6LK1uE4Bp9FEid ; maquette : https://claude.ai/artifact/KYun6qtcnuQwBQvfdxXegU). Structure proposée, **structure validée par Steven le 26/12** ; SQL prêt et essayé sur une base d'essai : `outil/treso-prevision.sql`, **à lancer par Steven, pas encore lancé**. Écran et import pas encore codés. Structure : garder treso_echeances / comptes / lignes, ajouter 4 tables Direction seulement : treso_plans (échéancier client par chantier), treso_achats (un achat = ARC + pro forma + acompte + facture finale), treso_reglages (conditions fournisseurs, TVA, total de charges par mois), treso_imports (trace et annulation). Réponse à Marine version 2 : outil/liaison/Reponse-application.md. La liste des chantiers (noms de clients) n'est plus dans le dépôt public : elle est dans Supabase outil/liaison. Essai des 24 factures toujours pas fait (fichier jamais reçu).
  - À corriger dans l'existant : pro forma comptée comme facture (TVA et marge) ; TVA par trimestre et à la date de facture ; ARC prévu à livraison + 45 j sans retirer les factures déjà reçues (risque de double compte) ; `rapprocher` note « payée » tout seul à l'import du relevé, ce que Steven ne veut pas ; `GARDE` de tresorerie.py ignore calc1, calc2 (perdus si la facture est relue) et devra garder tous les nouveaux champs. Taux de TVA du devis non enregistré (l'appli compte 10 % partout).
  - Restent à décider par Steven : total mensuel à la place des 16 charges fixes dans la prévision ; relevé bancaire qui propose « payée » au lieu de la noter seul. La sauvegarde du lundi prend les 4 nouvelles tables toute seule (vérifié).
  - Supabase : 734 Mo au 26/12 ; règles d'usage appliquées à partir du 11/01/2027 (mail du 11/12). Passage en Pro non confirmé.
- **26/12/2026 : v132 PUBLIÉE** (« v132-tresorerie-previsionnelle », déploiement 6b302f52b71d1ba69f951711, version précédente 6b2d4027990c7dc3571c2c0a) — trésorerie prévisionnelle complète ; outil/tresorerie.py et rentabilite.py déposés. Marine doit saisir : soldes, charges fixes, crédit de TVA au 01/01/2027.
- **26/12/2026 (Trésorerie prévisionnelle, étape 1, publiée en v132)** — SQL passé par Steven (4 tables vérifiées). Nouveau fichier treso-achats.js (à mettre dans le zip) :
  vues « Pro forma » et « Importer » de la Trésorerie. Pro forma = paiement à prévoir, jamais dans la marge ni la TVA. Achat (treso_achats) = ARC + pro forma + acompte +
  facture finale : un seul achat, un seul décaissement ; liens proposés, Marine confirme. Import CSV/Excel : aperçu, enregistrer, trace treso_imports, annulation ; « déjà payé » ne marque
  jamais payé ; doute = « à vérifier », hors marge. outil/tresorerie.py du dépôt garde les champs de l'appli et de l'import et rattache le PDF à la ligne importée : à déposer dans outil/ AU MOMENT de publier.
  Suite : échéancier clients et solde, prévision 12 semaines et TVA au mois, simulation. L'essai des 24 factures attend le fichier.
- **26/12/2026 (relevé bancaire, règle de Steven « Oui », publié en v132)** — L'import d'un relevé ne marque plus une facture payée : il la propose (treso_lignes.data.prop), Marine confirme
  dans Trésorerie > Banque (« Payée » / « Réglée » ou « Ce n'est pas ça », gardé dans data.non, jamais reproposé). Tant que ce n'est pas confirmé, la prévision compte encore la facture. L'étape « Payé »
  du chantier se coche à la confirmation. Les charges fixes restent pointées « passé » toutes seules. 
- **26/12/2026 (charges fixes, règle de Steven « Oui mais il faut avoir le détail si on clique dessus », publié en v132)** — Un seul total par mois dans la prévision et dans « Charges fixes », le détail au clic
  (lignes conservées : montant du mois et « passé » modifiables dans le détail ; ajout, renommage et import repliés dessous). Salaires toujours en une ligne globale.
- **26/12/2026 (Trésorerie prévisionnelle, étapes 3 et 4, publiées en v132)** — Nouveau fichier treso-prev.js (à mettre dans le zip) : une seule liste de mouvements à venir (tresoPrev.tout), dont partent la courbe de
  12 semaines, la TVA et la simulation. En haut de la prévision : semaines sous zéro, point bas, solde à 12 semaines, et la liste de ce qui n'est PAS compté. TVA (vue « TVA », réglages treso_reglages id « tva ») :
  collectée à l'encaissement au taux du chantier, déductible sur vraie facture seulement (sinon 14 j après livraison), acompte puis finale comptés une fois ; 4e trimestre 2026 puis au mois dès janvier 2027
  (acceptation des impôts à cocher), paiement le 20, crédit reporté ; le crédit estimé du 4e trimestre n'est JAMAIS reporté (factures incomplètes) : Marine saisit le crédit au 1er janvier.
  ARC validés : condition de chaque fournisseur (vue Pro forma, « Conditions des fournisseurs », treso_reglages « four_<NOM> » {nom, condition, jours, tva, plafond, note}) : réglée, sinon délai constaté sur ses
  factures, sinon à la commande ; fournisseur inconnu 45 j ; Keller et Ceyssens payés HT. Déjà facturé ou en pro forma = déduit. Plafond d'encours (K-Line, montant en base) : factures ouvertes + livraisons à venir ;
  le dépassement est compté payé à la commande (confirmé par Steven le 26/12/2026) ; Technal : sans limite. Livraison dépassée de plus de 14 j et pas cochée = hors prévision, signalée.
  Simulation (vue « Simulation ») : acompte %, solde avant la pose, fournisseurs plus tard, clients en retard ; n'écrit rien. Acompte conseillé par devis en attente = achats TTC ÷ devis TTC. Remplace tvaTrimestres, tvaPrev, arcPrev.
- **26/12/2026 (Trésorerie prévisionnelle, étape 2, publiée en v132)** — Nouveau fichier treso-plans.js (à mettre dans le zip) : vue « Échéancier clients ». Échéancier calculé tout seul pour chaque
  chantier signé (40 % commande / 60 % livraison = pose + 7 j ; ou les conditions du devis : 10/40/30/20, virement 30 j) ; suit le planning ; les factures lues remplacent les échéances ; une étape cochée au suivi
  couvre une facture non lue. treso_plans ne garde que ce qui est changé à la main (parts, situations, taux, sous-traitance, retenue libérée un an après réception). Posé non facturé ou sans date = affiché, hors prévision.
  Taux de TVA et conditions lus sur le devis signé : direction.vente_<id>.data.tva [[taux, ht, tva]] et .regl (58 chantiers remplis le 26/12, HT juste au centime ; outil/rentabilite.py recap_devis, déposé,
  le fait pour les nouveaux ; mémoire « recap|… » dans outil/cache/rentabilite.json). Solde bancaire : bouton « toujours exact aujourd'hui », historique dans treso_comptes.data.histo.
  L'ancien calcul « TTC ≈ HT × 1,1 » est supprimé. Reste : import de l'échéancier, des conditions fournisseurs et des charges (CSV de Marine), étape 3 (12 semaines, TVA au mois), étape 4 (simulation).
- **26/12/2026 (Archivage, Steven : « pas besoin de validation pour la suppression, ne pas nous ajouter de tâches »)** — outil/archivage.py (déposé) lancé par la tâche cloud « Archivage appli MGDS »
  (mardi et vendredi 13 h 41). Preuve exigée : même md5 que l'original sur le serveur (documents/serveur/_empreintes.json, fait par l'iMac avec outil/empreintes.py, moins de 4 jours).
  Photos de plus de 500 Ko ramenées à 1600 px (une photo témoin d'abord) ; transit vers-serveur-fait de plus de 14 jours et documents que l'appli ne cite plus (chantier terminé) retirés.
  Jamais compta, chiffrage, atelier. **En attente : iMac éteint ; coller une fois outil/consigne-imac-archivage.txt sur l'iMac (rappel le 04/01).** Tant que ce n'est pas fait, rien n'est touché.
- **23/12/2026** — Demande de Marine (liaison factures, via son Claude) : réponse rédigée dans outil/liaison/Reponse-application.md + chantiers-application.csv (67 chantiers), à déposer par Steven dans COMPTABILITE > CLAUDEDIRECTION > LIAISON APPLICATION. Points clés : l'appli lit déjà les PDF de « 2026. Factures fournisseurs » (le plus simple : son Claude enregistre les PDF reçus sur service.comptabilite dans ce dossier) ; fichier CSV daté proposé (Temps 1) seulement pour les compléments (chantier, à vérifier, répartition, déjà payé), compte rendu en retour ; Temps 2 (écriture directe) déconseillé (clé). Essai des 24 factures PAS fait : LIAISON APPLICATION n'est pas recopié par l'iMac → ligne de consigne à ajouter par Steven ; import CSV pas encore codé dans tresorerie.py (à faire après l'essai, sur copie).

- **23/12/2026 (v122 publiée ; bundle outil/depot/chantier-mgds-v122-2026-12-23.bundle.part0/.part1)** — Direction > Achats > **Déboursés refait** (Steven : « on ne voit pas où on gagne, où on perd »). debHtml : 3 cases (chantiers qui gagnent / qui perdent / résultat), phrase « Prévu au devis +X · les achats ont fait gagner/coûté Y · les heures Z · résultat », « Plus grosses pertes » (3 premières, achats ou heures). Tableau par chantier trié du pire au meilleur : Vente, Résultat prévu (vente − achats prévus − heures prévues × taux), Achats (écart prévu − réel, « 2 226 € au lieu de 2 420 € »), Heures (écart × taux, « 14 h au lieu de 9 h »), Résultat (+ % de la vente), barre perd/gagne. Vert = au-dessus de l'objectif (le taux 126 €/h comprend charges et résultat visé), rouge = en dessous. Sans prévu, la partie compte pour 0 d'écart ; en cours : seuls les dépassements comptent (projection). Hors totaux : « chantiers à vérifier » (terminés, heures < moitié du prévu) et « sans prix de vente ». Ancien tableau détaillé (achats prévus modifiables) dans « Détail des chiffres ».

- **23/12/2026 (v121 publiée ; bundle outil/depot/chantier-mgds-v121-2026-12-23.bundle.part0/.part1)** — Tableur Trésorerie : **tris et filtres comme Excel** (demande de Marine). Bouton ▾ dans chaque titre (trMenu / trHeads / trApply, tresorerie.js ; CSS .trf* dans index.html) : trier dates du plus ancien au plus récent ou l'inverse, texte A→Z / Z→A (fournisseur, chantier par nom, vides en dernier), montants ; filtre par valeurs (liste à cocher avec recherche, comptes, « (Vides) », Tout sélectionner), période Du/Au pour les dates, minimum/maximum pour les montants ; filtres cumulables, la liste ne montre que ce que laissent les autres filtres. Ligne « Filtres : … · Tri : … » + « Effacer tous les filtres et le tri ». Barre : « N lignes sur M (filtrées) ». Filtres/tri gardés par vue tant que l'appli est ouverte (TG.gf). Les filtres/tri d'origine de Jspreadsheet sont coupés (le tri du chantier se faisait sur le code, pas le nom) ; clic droit > « Trier et filtrer cette colonne… ».

- **23/12/2026** — Décision de Steven : la récupération des factures se fera **par le compte Microsoft 365 de Marine** (factures envoyées à service.comptabilite@mgds.fr). Ni nouvelle boîte, ni délégation vers le compte de Steven. Le connecteur Microsoft 365 de cette session est celui de Steven (s.gallais) : il ne lit pas service.comptabilite (accès refusé, normal). À faire : Marine connecte Microsoft 365 dans son propre Claude, puis on crée la tâche planifiée depuis son compte.

- **23/12/2026 (v120 publiée ; bundle outil/depot/chantier-mgds-v120-2026-12-23.bundle.part0/.part1)** — Trésorerie **en tableur dans l'appli** (Steven : « pas un export : l'Excel dans l'appli, Marine n'a plus qu'un seul outil »). À payer et À encaisser (en attente / payées-réglées) s'affichent dans un tableur Jspreadsheet CE 4.13.4 + jSuites 4.17.7 (MIT, chargés à la demande depuis cdn.jsdelivr.net ; tresorerie.js, gridHtml / trGridMount / trGridSave / trGridBar / trGridPaint ; CSS .trg* dans index.html). Filtre (liste à cocher) et tri sur chaque colonne, recherche, copier-coller avec Excel, formules « = » (ex. =K3*20/100, K = TTC : colonne A cachée = id de la facture, qui garde le lien après un tri). Cellules jaunes modifiables, enregistrées tout de suite (putEch) : échéance, fournisseur (tiers_m), nature, chantier (liste), TTC, payée/réglée le, payée par, note, Calcul 1 / Calcul 2 (d.calc1/calc2, formule gardée telle quelle). Retards en rouge, payées en vert. Barre du bas : nombre de lignes et totaux HT/TTC/reste des lignes affichées (suit filtres et recherche) + somme de la sélection. Bouton « Vue liste » / « Vue tableur » (choix gardé dans le navigateur, treso.vue). Le bouton d'export Excel essayé avant a été retiré.
  - Au-dessus du tableur À payer : **récapitulatif à une date** (recapHtml, date choisie TR.recapD, aujourd'hui par défaut) : « LCR et traites en attente » (non payées, mode prévu ou nature LCR/Traite, prélevées d'ici la date), « Virements en retard » (mode Virement, échéance avant la date), « Proformas en attente de paiement » (nature Proforma, non payées, dont échues à la date). Montant et nombre ; un clic sur une case filtre le tableur sur ces factures (TR.recapF), « Tout afficher » pour revenir. Marine dira quelles formules ajouter.

- **23/12/2026** — Document « Automatiser le travail de Marine » (https://claude.ai/artifact/9rkW8Fn12ofAfJ4LhbC4n8, Claude Docs) : tableau tâche par tâche, ordre proposé, mise en place de la prise en main du poste de Marine. Au 23/12 : connecteur Microsoft 365 en « connexion non terminée » (invisible dans la session) ; prise en main d'un ordinateur refusée (« Remote tool calling is not available for this account », à activer par l'admin de l'organisation). Rappel : brouillons seulement, rien envoyé, aucun paiement, aucun mot de passe.

- **23/12/2026** — Page « Marine et Claude » (https://claude.ai/artifact/2nxQbdsbMu4wB3HPmGjekN, partagée à l'organisation, base `taches` + `reunions`) : Marine avait listé 24 tâches le 18/11 sans réponse. Réponse écrite sous chaque tâche (champ `reponse`) : « Déjà fait » ou « Proposition » à valider par Steven. Propositions ouvertes : récap mensuel des paies et jours de prime de déplacement (règles à fixer, aucun salaire), mail de relance prêt à copier, tableau TVA encaissée par trimestre, alerte DGD à établir, case retenue de garantie / « à ne pas facturer », date confirmée au client, pièces administratives avec date de fin, dimensions des caisses sur la ligne transport, facture STOCK + chantier répartie, historique des changements de planning, dossiers Qualibat et formation. Réunions choisies par Marine : administrative le mardi à 9 h chaque semaine ; commerciale un vendredi par mois à 9 h.

- **23/12/2026 (v119 publiée ; bundle outil/depot/chantier-mgds-v119-2026-12-23.bundle.part0/.part1)** — Prévu / réalisé et déboursés (Steven et Marine).
  - Fiche du chantier, Résumé : bloc **« Prévu / réalisé »** (pvrData/pvrHtml), automatique, en heures seulement (pas de prix, visible par tous) : barres Atelier (prévu = commandes atelier du chantier, sinon heures d'atelier du chiffrage ; pointé = heures sur ces commandes) et Pose (prévu = jours du chiffrage pose + route × 17,5 h, sinon jours de la fiche, sinon planning ; pointé = heures de pose des gars). Pastille : en cours « Dans les temps » / « Attention 80 % » / « Déjà au-dessus » ; terminé « Mieux que prévu » / « Conforme » (±5 %) / « Dépassé ». Une partie sans temps prévu n'est pas comptée dans le total. Direction seulement : « achats à X % du prévu » (sans montant). Se met à jour avec les heures (temps réel de loadTerrain).
  - Direction > Achats > **Déboursés** refait (debHtml, sur rtData) : par chantier vente, achats prévus (modifiables) / réels, heures prévues / réelles, déboursé prévu / réel, **reste** = vente − déboursé. Main-d'œuvre = toutes les heures × **taux horaire de l'objectif de marge jour** (rtObj().taux, 126 €/h pour 2 210 €/jour au 23/12) — choix de Steven, à rediscuter ; jamais les salaires. Taux = charges + résultat visé : reste ≥ 0 = objectif atteint. Onglets Terminés / En cours (projection = le plus haut du prévu et du réel). « incomplet ? » si chantier terminé avec moins de la moitié des heures prévues (pointage dans l'appli seulement depuis novembre 2026). L'onglet s'affiche même sans export Cense.

- **22/12/2026 (v118 publiée, Netlify ready ; bundle outil/depot/chantier-mgds-v118-2026-12-22.bundle.part0/.part1 ; treso-pdf.sql lancé par Steven le 22/12)** — Retours de Marine.
  - Planning (poseurs.html) : un chantier réceptionné reste proposé 30 jours après la réception (MARTIN posé et réceptionné le 21/12 n'apparaissait plus dans la liste pour le reporter au planning).
  - Case **« Fourniture seule »** (`j.fourniture`, fiche du chantier) : ni métré, contrôle support, consommables, feuille de chargement, dates de pose, posé, réception (FOURN_OUT) ; pas dans la charge ni « à placer » du planning. À cocher par Marine sur FOUCAULT et OROUSSET.
  - Heures (espace poseurs) : ligne « Total du <jour> » quand il y a au moins 2 pointages ce jour-là, en h/min et en décimal.
  - Alertes : « Livraison non reçue » retirée de « Mes alertes » de Marine (Yannick note les livraisons) ; plus d'alerte quand le chantier est posé ou qu'une pose a eu lieu après la date prévue (SMBL, NOUVEL'R) ; boutons « Reçue » et « Décalée » directement sur l'alerte (BOURDERIOUX décalé en S2). Pose en plusieurs fois : motif « Annulée par le client (pas de pose) » qui compte comme faite (SCI BD STANDING).
  - Trésorerie : fournisseur modifiable (`tiers_m`, case texte si non identifié, ✎ sinon), nom du dossier serveur par défaut ; case Facture / Proforma / Traite (`nature`) ; mode de paiement aussi dans « À payer » ; PDF : fenêtre ouverte tout de suite. Cause des PDF inaccessibles : le stockage « compta » n'était lisible que par la synchro → **outil/treso-pdf.sql à lancer par Steven** (lecture des factures CLAUDEDIRECTION par la Direction). tresorerie.py : `tiers_m` et `nature` gardés (GARDE), facture déjà lue sans fournisseur = nom du dossier ; envoyé dans outil.
  - DECORY (D261102002) créé le 11/12 par la synchro depuis CLIENTS/3. CHANTIERS/DECORY MATHILDE - D261102002 (devis : une télécommande SIMU) ; LECOUR créé le 29/10 depuis CLIENTS/3. CHANTIERS/Lecour (seule la facture F260701061). Supprimés de l'appli le 22/12 avec l'accord de Steven (chantiers D261102002 et LECOUR + copie du devis DECORY dans documents/app, 2,7 Mo ; aucun planning, heure ni échéance liée). Si la synchro les recrée, c'est que le dossier serveur existe encore.

- **18/12/2026 (v117 publiée, Netlify ready ; bundle outil/depot/chantier-mgds-v117-2026-12-18.bundle.part0/.part1)** — Métré tablette, volet battant (retour de Yannick sur Vasquez D260601848) : deux coloris, « Coloris du volet (RAL) » et « Coloris quincaillerie (pentures, espagnolette) » (l'ancien champ « Coloris » est repris dans le premier à l'ouverture) ; dans Dimensions, « Hauteur d'allège » et « Hauteur d'espagnolette (depuis l'appui) » (facultative), seulement pour le volet battant / persienne, pas le volet roulant. Feuille de chargement : coloris « 7016 · quincaillerie 9005 ».

- **17/12/2026 (v116 publiée, Netlify ready ; bundle outil/depot/chantier-mgds-v116-2026-12-17.bundle.part0/.part1)** — Photos du contrôle support de ROBLEDO (D260401766) impossibles à ouvrir : les photos sont bien au serveur ; l'appli gardait le lien signé (valable 1 h) sans limite, ouvrir la photo plus tard donnait l'erreur du serveur (lien expiré). rs.js et metre.js : `phLien` (lien gardé 50 min au plus, sinon redemandé) et `phOuvre` (fenêtre ouverte tout de suite, nouveau lien si besoin, message clair si la photo manque).

- **17/12/2026 (v116 publiée, Netlify ready ; bundle outil/depot/chantier-mgds-v116-2026-12-17.bundle.part0/.part1)** — Levage et transport : alerte pour Marine (Steven : « elle réserve ses outils au moins 2 semaines avant la date du chantier »).
  - Page Général (métré ou contrôle support) : Échafaudage, Nacelle, Monte-matériaux, et nouveau choix « Transport (camion grue, plateau) » → ligne ajoutée toute seule dans « Location / voirie / transport » de la fiche (`logiAuto`, champ `auto`), texte « Location à réserver » sur la ligne qu'il cite. Ventouses et escabeaux : pas d'alerte (matériel MGDS).
  - Délai 14 j pour échafaudage, nacelle, levage, transport (transport passé de 7 à 14 j) ; voirie 21 j. L'alerte apparaît 7 j avant la limite (`LOGI_AV`), dans « À faire – Marine » et aussi dans « À faire – Yannick » (Steven : « pour être sûr qu'il n'y ait pas de loupé ») : « À réserver : … · à réserver avant le … ». Sa case coche « Commandé » dans la fiche. Sans date de pose : pas d'alerte.
  - Une ligne automatique retirée à la main reste dans `j.logi` avec `off:true` et ne revient pas.

- **17/12/2026 (v115 publiée, Netlify ready ; bundle outil/depot/chantier-mgds-v115-2026-12-17.bundle.part0/.part1)** — Métré, Contrôle support, Feuille de chargement (Steven : « la plus concise possible »).
  - **Noms** : Métré / **Contrôle support** (ex-réception de support) / **Feuille de chargement** (ex-préparation de chantier) / **PV de réception** (ex-réception de chantier). Dans l'app et les nouvelles fiches ; le type interne reste `Support` / `Préparation` / `Réception` (TYPE_LAB dans index.html), les fichiers déjà au serveur gardent leur nom.
  - **Page « Général du chantier »** en tête du métré tablette (`mt.gen`) et du contrôle support (`rs.gen`) : accès et protections (contact, horaires, accès, logement, protections bâche / porte provisoire / panneaux…, matériel, location, accessoires), étanchéité, habillages, fixations. Chaque produit est « comme le général » (`etG/habG/fixG` ≠ false) ; seules les particularités se notent (« ⚠ particularité »). Ancien métré sans général : pré-rempli avec les valeurs les plus fréquentes (BERRANG : 3x7x15 / 5010, particularités N°19-20-21 et N°11).
  - **Contrôle support** : consommables par menuiserie (étanchéité particulière, fixation particulière) + fixations au général (type, longueur, espacement, vis par point).
  - **Feuille de chargement mise à jour toute seule** à chaque enregistrement (fermeture) du métré ou du contrôle support : `chargeMaj` (métré, hash `tabH`) / `supMaj` (neuf, hash `supH`) — refaite seulement si le contenu a changé. Remplit le PDF : accès (cases et textes, écrit sur la page si le modèle n'a pas de case), consommables avec quantités (silicone en cartouches, compribande en rouleaux, habillages par profil + coloris en ml, vis, bâche, cartons, porte provisoire, accessoires), « Ce qu'on pose » une ligne par produit avec une ligne « TOUT LE CHANTIER ». Titre redessiné « FEUILLE DE CHARGEMENT ». Besoins stock repris (`besoins`).
  - Longueurs : tableau, sinon hors tout, sinon cote de commande, sinon cote devis ; sinon « à compter ».
  - Tâche automatique (trig_01G4HL7FzfB8ZwDYjnYPCVmc) : noms des nouvelles fiches « 01 - Feuille de chargement (remplissable).pdf », « Controle support <n°> <NOM>.pdf », « 03 - PV de reception (remplissable).pdf ».

- 16/12 (métré tablette, demande de Yannick ; choix final de Steven : « oublie la modification du PDF, je veux simplement
  qu'il soit visible ») : bouton « 📄 Devis » dans la fiche Métré tablette (metre.js) = écran partagé, devis PDF à gauche
  (pdf.js, lecture seule, zoom − +, choix du devis s'il y en a plusieurs), poignée pour élargir (25-75 %) ; en portrait le
  devis passe en haut. Le devis suit le produit choisi (repère ou 3 premiers mots surlignés en jaune). Aucune annotation,
  aucun PDF créé ni modifié ; fiches_pose.py inchangé. Devis téléchargé une fois puis gardé dans la tablette (cache
  « mgds-devis », clé id + taille). Publié le 16/12 (v114, Netlify ready) ; bundle outil/depot/chantier-mgds-v114-2026-12-16.bundle.part0/.part1.
- 16/12 (tâches automatiques regroupées, demande de Steven) : « Écriture dans l'appli » (planning du vendredi + import
  atelier) et la synchro iMac tournaient dans un environnement « Cowork » sans clé Supabase (401 depuis le 15/12 : atelier
  pas importé, ligne « synchro » plus écrite, devis illisibles pas lus). Une seule tâche cloud maintenant :
  « Appli Chantiers MGDS – tâche automatique » trig_01G4HL7FzfB8ZwDYjnYPCVmc, environnement « MGDS Supabase »
  (env_01X5rCBmMtmYY7CDi6ddXHtG), lun.–ven. 7 h 27 / 12 h 27 / 18 h 27 : 7 h 27 = contrôle des documents (+ planning le
  vendredi) ; 12 h 27 et 18 h 27 = relevés photos, fiches atelier, ARC atelier, fiches de pose, chiffrage, Direction,
  trésorerie, SAV + chantiers SANS FICHES ; lundi midi = sauvegarde ; reçoit aussi ---JSON--- (atelier) et ---SYNCHRO---
  (bloquants OFFRE MGDS) envoyés par l'iMac. Supprimées : Relevé, Contrôle des documents, Écriture dans l'appli et 5
  anciennes tâches désactivées. Gardées : synchro iMac (trig_011ou1xG8Em5wZyktagNWWNX), débrief audience, publications
  réseaux, rappel sport. Nouvelle consigne iMac (outil/consigne-synchro-imac.txt, version 16/12) à coller par Steven : plus
  aucun appel Supabase depuis la session de l'iMac, plus de recopie OFFRE MGDS, envoi à la nouvelle tâche seulement si
  atelier.json ou les bloquants ont changé. Règle : toute tâche cloud se crée avec environment_id « MGDS Supabase ».
- 14/12 (BLAISE F261201178) : l'ancienne version erronée (19 700,81, marquée réglée le 10/12) est passée en annulee +
  hors_direction ; la bonne (17 952,44) reste en attente. Steven : pas réglée a priori, le suivi du paiement est à Marine.
- 14/12 (consigne iMac collée par Steven, vérifiée ; copies de devis retirées) : 160 copies de OFFRE MGDS retirées de
  documents/serveur (317 Mo ; les devis arrivent déjà dans documents/app ; rien touché sur le serveur). GARDÉES : les copies
  des 8 chantiers dont le devis signé est scanné et dont la vente est lue dans OFFRE MGDS (offre_lisible de rentabilite.py) :
  D261102022, D240701057, D260801906, D260901915, D260901934, D261001964, D261102006, D261102007 (19 fichiers, 51 Mo).
  Attention : reglages devis_illisibles ne liste que les devis scannés SANS copie lisible ; un nouveau devis scanné y entre,
  l'iMac recopie son OFFRE MGDS, puis il en sort. Ne jamais effacer les OFFRE MGDS d'un chantier dont vente_<id> cite
  « lu à la place du devis signé scanné ». Stockage : ≈ 716 Mo / 1 Go (documents 600, compta 69, photos 42).
- 14/12 (v113 publiée, économie Supabase, suite) : fiches_pose.py ne retélécharge plus chaque fiche remplie pour la
  comparer (taille gardée dans son état ; 9 Mo par passage avant). releve_conso.py purge : photos d'inventaire
  (conso_*, commande, atl_*) supprimées du stockage une fois relues, sans question en cours, après 3 jours (sortie de
  chantier : gardée jusqu'au retour relu, 60 j au plus) ; le relevé reste (releve.photo_supprimee) ; lancé à chaque passage
  par la commande « questions » ; 40 photos retirées. Appli : photos de fiche et captures du chiffrage réduites à 2400 px,
  img sans photo masquée. Nouvelle consigne iMac (outil/consigne-synchro-imac.txt) à coller par Steven : registre local
  recopies.tsv (jamais de renvoi), plus de COMPTABILITE, OFFRE MGDS seulement pour les devis signés scannés, veille atelier
  lancée seulement si atelier.json a changé. Stockage : 1,03 Go mesuré. Règle d'économie ajoutée à CLAUDE.md.
- 14/12 (Supabase au-delà de la partie gratuite : Egress 5,72 Go / 5, stockage 1,005 Go / 1) : cause principale =
  rentabilite.py (Direction, 12 h 27 et 18 h 27) retéléchargeait TOUS les devis et ARC de tous les chantiers à chaque passage
  (238 Mo, ≈ 10 Go/mois). Corrigé : mémoire des lectures outil/cache/rentabilite.json (résultat gardé tant que la taille du
  PDF ne change pas) -> 0 Mo au passage suivant ; script envoyé dans outil/. Stockage : retirés de Supabase (rien sur le serveur)
  les 4 anciens dossiers de factures de « compta » (244 fichiers, 88 Mo ; tout est dans CLAUDEDIRECTION) et 20 anciennes
  sauvegardes de outil/depot (gardée : v112). À faire par Steven : retirer de la consigne iMac la recopie COMPTABILITE du
  25/11 (sinon ces dossiers reviennent) — l'appli ne peut pas changer la consigne sans son accord sur l'iMac. Appli (pas
  encore publié) : photoLegere() réduit à 2400 px les photos déposées dans une fiche et les captures du chiffrage.
  Règle : tout outil planifié qui lit des PDF doit garder une mémoire de ce qu'il a déjà lu (jamais tout relire).
- 11/12 (v112 publiée) : réceptionné sans réserve -> « Réserves levées » réputée faite à la date de réception (sd()
  dans index.html ; case cochée grisée, case « Avec réserves » verte dans la barre ; pas de mail « réserves levées » ;
  se décoche si on coche « Avec réserves »). Demande de Steven sur NICOLLIN.
- 11/12 (Trésorerie, publié en v112) : graphique 13 semaines refait (Steven : « peu lisible ») : dessiné à la taille réelle
  de l'écran (redessiné si la fenêtre change), axe des montants en k€, ligne du zéro, date sous chaque barre (une sur deux sur
  téléphone), montant sur chaque barre quand il y a la place, légende au-dessus, toucher une semaine -> détail (début,
  entrées, sorties, solde, disponible, 8 plus gros mouvements). tresorerie.js barres(), TR.sem, data-trsem ; CSS .trgr .trleg .trdet.
- 11/12 (Trésorerie, Steven) : Marine met toute la partie financière dans CLAUDEDIRECTION -> tresorerie.py ne lit plus
  que compta/CLAUDEDIRECTION/ (ventes et achats ; anciens dossiers seulement si CLAUDEDIRECTION absent). Rien ne manquait.
  Facture déjà rangée depuis un ancien dossier : même identifiant gardé (pointages bancaires, payée, chantier), retrouvée
  par sens + nom + taille, sinon par nom seul s'il est unique. Facture d'un ancien dossier absente de CLAUDEDIRECTION et non
  payée : statut annulee + hors_direction (sans alerte, rien d'effacé). Alerte doublon HEIB levée : « F261201176 - HEIB.pdf »
  était une vieille copie mal nommée de F261201175 (la 176 est SIGURET, 3 300 €). À voir avec Marine : BLAISE F261201178
  existe en deux versions (19 700,81 € marquée réglée le 10/12 ; 17 952,44 € dans CLAUDEDIRECTION, prix baissés, en attente).
- 11/12 (v111 publiée, Trésorerie) : alerte « facture en doublon » en ligne. Fournisseur des factures posées à la racine
  de « Factures fournisseurs » (sans dossier fournisseur) : on ne devine plus avec les 5 premières lettres du nom du fichier
  (Marine : facture SETIN 1 164 € passée au nom de DELIXIR, idem FAAC et Prestige IT). Ordre : nom de dossier fournisseur
  cité dans le nom du fichier puis en haut de la facture ; préfixe chiffré connu (TECHNAL) ; ligne d'en-tête avec forme
  sociale (SAS, SARL, GROUPE…, sans MGDS ni nom de chantier) ; un seul mot du nom de fichier présent dans la facture ; nom
  connu cité plus bas (CGV « UNIV’R ») ; sinon vide (Marine complète). Montants : « capital de 1.000.000 € » n'est plus lu
  comme 1,00 € (NUM refuse un nombre suivi d'un chiffre, point ou virgule ; FAAC = 5 200 € autoliquidé) ; libellé répété :
  on prend la 1re occurrence suivie d'un montant ; Technal à « Montant Total TTC 0,00 » = 0 € (avant : le poids 1,152 kg). V = 6 (tout relu).
- 11/12 (Trésorerie) : consigne CLAUDEDIRECTION collée sur l'iMac, passage lancé par Steven : 114 factures recopiées
  (compta/CLAUDEDIRECTION/), 116 échéances (23 nouvelles), aucune comptée deux fois. tresorerie.py (V = 5) : même facture de
  vente sous deux noms -> la 2e marquée « doublon », sortie de la prévision, alerte à Marine (F261201176 - HEIB.pdf contient
  F261201175) ; facture à 0,00 € acceptée ; avoir fournisseur (nom du fichier ou « AVOIR ») en négatif ; date de facture
  jamais une échéance ni une date future (Foussier : ligne « Du 30/11/2026 »). L'alerte des doublons est dans tresorerie.js :
  à publier (v111).
- 10/12 (Trésorerie, retours de Marine) : **v110 publiée** (bundle en 2 morceaux, le stockage refuse plus de 1 Mo par fichier :
  outil/depot/chantier-mgds-v110-2026-12-10.bundle.part0 et .part1 ; recoller : `cat …part0 …part1 > chantier-mgds-v110.bundle`).
  Factures lues dans CLAUDEDIRECTION (ventes : case « Réglée » ; fournisseurs : « Payée le » + mode, chantier reconnu dans les
  références → achats réels du chantier) ; charges fixes : import Excel, montant et case « passé » par mois, pointage
  automatique à l'import du relevé. Lecture des montants fournisseurs : TTC gardé seulement s'il vaut un HT présent + TVA,
  sinon trio HT + TVA = TTC (Saint-Gobain : « Total T.T.C. » suivi du poids ; Riou Glass : espace fine dans les milliers) ;
  14 factures corrigées. **En attente : consigne iMac CLAUDEDIRECTION** (texte donné à Steven le 10/12, l'iMac ne recopie
  que COMPTABILITE, arrêté au 04/12).
- 07/12 (Trésorerie) : Direction › Trésorerie (tables treso_*, outil/tresorerie.sql passé par Steven) : comptes et court
  terme, import CSV/OFX, rapprochement, échéancier (outil/tresorerie.py, tâche 12 h 27 / 18 h 27), prévision 13 semaines /
  6 mois prudente, TVA trimestrielle estimée, ARC à venir, impôts dans les charges fixes, alertes de Marine sur l'Accueil.
  v108 (Waze pour tous les salariés) puis v109 publiées. Note pour Marine et Stéphanie : https://claude.ai/artifact/J8F6xHeBUasq56CE6VHwXh
- 04/12 : onglet SAV (dictée, origine, facturation, fins de chantier reprises de la réception ; dictées mises au propre par
  outil/sav_propre.py) ; croquis A0–N4 dans la réception de support (dossier croquis/) ; planning « CEIVOK » relié à
  NICOLLIN-AIMANTE ; liens Waze.
- 03/12 : adresses cliquables (Plans / Google Maps), téléphone et email cliquables.
- 02/12 : Direction en instantané (ARC et devis lus dans l'appli) ; ARC = dernière ligne HT après remise (règle ci-dessous) ;
  lecture des totaux de nombreux fournisseurs ; service worker sw.js (bandeau « Nouvelle version ») ; Accueil par personne
  avec « C'est fait » ; devis signé → chantier pré-rempli ; Stock « Commandé » avec dates.
- 01/12 : architecture B : fiche chantier en 6 sous-onglets (Résumé, Suivi, Fiches, Documents, Planning et heures en lecture
  seule, Chiffrage relié au devis) ; Accueil ; Stock en 5 sous-onglets ; Direction : ARC sans doublon, marge jour seulement
  si données complètes ; Stéphanie éditrice, mêmes accès que Steven et Marine.
- 30/11 – 25/11 : métré et réception : file d'enregistrement + bouton Enregistrer ; devis : temps du métré non compté, frais
  (déplacement, transport, métré) dans les achats réels, détail en 5 blocs ; alerte « Métré à programmer » ; chiffrage
  (achats réels, marge à dégager, prix minimum) ; conditionnement atelier (pupitres, plans d'exé) ; réception de support et
  préparation en HTML ; Direction ouverte à Marine et Stéphanie ; dépôt comptable (bucket compta, consigne iMac
  COMPTABILITE) ; heures de Marine (absences) ; ARC validés du serveur.
- 24/11 – 18/11 : voir la page « Mémoire application MGDS » (journal détaillé) ; dernier bundle avant le 10/12 : v43.
- 10/11 après-midi (Note de reprise) : NOUVEL'R IMMOBILIER (D250101270, neuf) : fiche Réception de support de 27 menuiseries
  (une par ligne du devis, bât. B / 2A / 2B / 4A / 4B) déposée à la place du métré vierge
  (outil/generateurs/support_nouvelr.py + apparences.py, modèle = RS MANCOSU). Synchronisation serveur lancée à la demande de
  Steven (nouveau chantier pour Yannick + plan EXE 3_2 mis à jour) : refusée depuis une session cloud (« run not approved for
  iMac ») → à lancer depuis l'iMac ou passage automatique de 19 h 07.

- 10/11 (Note de reprise) : **v17 publiée** (deploy 6af2cbe5f1161f67d80d0b45, bundle outil/depot/chantier-mgds-v17-2026-11-10.bundle) :
  réservation dans le stock pose des consommables des fiches de préparation (jusqu'à la pose) ; pattes de fixation
  calculées d'après le texte du métré (« … tous les 40 cm 2 montant 1 traverse haute », JOIN_V=2) ; chantiers neufs
  (SUP_V=5) : silicone en cartouches (12 m/cartouche), compribande en rouleaux (3-7 = 8 m, 4-11 = 5,6, 5-14 = 4,3,
  9-20 / 5-20 = ISO-BLOCO MAX 600 R rouleaux 12 m, cartons 72 m), colle membrane ISO-TOP COLLE XP 600 ml ≈ 8 m/sachet
  (estimation, site iso-chemie.eu bloqué depuis les sessions). Christophe : accessoires atelier = reliquats, pas de
  réassort (aucun seuil ; double bac seulement sur les consommables atelier).

- 09/11 après-midi (Note de reprise) : fusion des travaux écrasés (Réception de support du 08/11, temps atelier du
  09/11) ; espace poseurs réservé aux poseurs ; création de cette mémoire.
- 09/11 (Note de reprise) : accès par poste ; onglet Stock (photos) pour les poseurs ; cotes hors tout facultatives ;
  Naudet ; compte et script de sauvegarde Mac ; seuils silicones.
- 09/11 matin (Suivi atelier et commandes) : temps atelier Christophe / Manu (+20 %), métré dans la fiche atelier,
  pièces validées du serveur ; bundle dans outil/depot.
- 09/11 matin (Sauvegarde chantier) : sauvegarde cloud du lundi 7 h 13.
- 08/11 (Note de reprise) : habillage façon Mac (theme-mac.css), tri des listes, réservations Christophe seul, Manu.
- 08/11 (Correction feuille de métré) : fiche Réception de support (neuf), MANCOSU.
- 07/11 (Note de reprise) : reprise depuis le bundle v4, identifiants par prénom, mots de passe provisoires, v4 publiée.

## Lecture des ARC (Steven, 02/12/2026)
- Montant retenu = la dernière ligne HT, remises comprises : celle qui, TVA 20 % comprise, donne le Total TTC final (ex. Internorm : HT brut 16 281,05, remise 58 %, « Montant intermédiaire » 6 858,89 → 6 858,89).
- Une version « validée » d'un ARC passe avant les autres ; plans et récapitulatifs sans prix ne comptent pas.

## Trésorerie (Steven, 07/12/2026) — Direction › Trésorerie, pour Marine
- Comptes : Caisse d'Épargne (principal, court terme 180 000 €), Crédit Mutuel (court terme 40 000 €), CIC = SCI Les Roulettes
  (propriétaire du bâtiment, hors prévision MGDS). Relevés importés par export CSV / OFX ; connexion directe prévue plus tard.
- Échéancier : outil/tresorerie.py lit COMPTABILITE (factures de vente Prodevis, factures fournisseurs) -> treso_echeances ;
  garde ce que Marine a noté (payée, corrigée). Salaires : une ligne globale, sans nom. TVA trimestrielle.
- Marine (10/12/2026) : elle enregistre les factures sur le serveur dans CLAUDEDIRECTION (« Factures de vente prodevis »,
  « 2026 - Factures fournisseurs »), plus dans Cense. L'iMac recopie ces deux dossiers seulement vers « compta »/CLAUDEDIRECTION/ ;
  tresorerie.py trouve les dossiers par leur nom (racine ou CLAUDEDIRECTION/), une facture en double n'est comptée qu'une fois.
  Ventes : case « Réglée ». Fournisseurs : « Payée le » (date de paiement ou de passage en LCR) + mode ; chantier reconnu dans
  les références de la facture (« Réf. Cde : MANCOSU ») ou choisi par Marine -> achats réels du chantier (Rentabilité, Déboursés ;
  l'ARC reste le plancher tant que les factures sont partielles). Charges fixes : import Excel/CSV (colonnes par mois reconnues),
  montant par mois (ENERGEO, ULYS, URSSAF, CIBTP), case « passé » par mois ; l'import du relevé la coche tout seul (nom + date).
  Rapprochement : nom du fournisseur, puis charge fixe du même nom, le montant seul en dernier.
- Montant d'une facture fournisseur (10/12/2026, signalé par Marine) : un TTC lu près de son libellé n'est gardé que s'il vaut
  un HT présent sur la facture + TVA (20 / 10 / 5,5 / 2,1 %) ; sinon le plus grand trio HT + TVA = TTC de la facture.
  Nombres : espaces des milliers normale, insécable, fine (U+202F, U+2009). Ce que Marine corrige à la main n'est jamais écrasé.
- Prévision prudente : client en retard = semaine suivante, > 60 j = non compté ; fournisseur en retard = tout de suite ;
  estimations des chantiers en option (décochée).
