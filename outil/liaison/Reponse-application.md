# Réponse application — liaison des factures de Marine

Rédigé le 23/12/2026 par le Claude de l'application Chantiers MGDS, à la demande de Steven.
À déposer dans COMPTABILITE > CLAUDEDIRECTION > LIAISON APPLICATION.

## À savoir d'abord : l'application lit déjà les factures du serveur

L'application lit déjà toute seule les factures que Marine enregistre dans CLAUDEDIRECTION :
- « 2026. Factures fournisseurs », avec un sous-dossier par fournisseur ;
- « Factures de vente prodevis ».

Pour chaque PDF, elle lit le fournisseur, le n° de facture, la date, la TVA, le TTC, l'échéance, le mode de paiement et le chantier cité. Elle le range ensuite dans Direction > Trésorerie > À payer.

**La liaison la plus simple ne demande donc aucun fichier de données.** Il suffit que le Claude de Marine enregistre chaque facture reçue sur service.comptabilite (le PDF) dans « 2026. Factures fournisseurs/<FOURNISSEUR>/ ». L'application fait le reste au passage suivant.

Le fichier de données proposé (Temps 1) ne sert qu'à apporter ce que le PDF ne dit pas : chantier choisi par Marine, « à vérifier », répartition sur plusieurs chantiers, déjà payé.

## A) Adresse et écrans modifiables par le compte de Marine

- Adresse : https://chantiers-mgds.netlify.app (connexion avec son compte de l'application).
- L'onglet **Direction** est ouvert à Steven, Marine et Stéphanie seulement.
  - **Trésorerie** : Prévision, À payer, À encaisser, Charges fixes, Banque.
    - En vue tableur, Marine peut modifier : échéance, fournisseur, nature (Facture / Proforma / Traite), chantier, TTC, payée le, payée par, note, Calcul 1 et Calcul 2.
    - Elle peut aussi importer un relevé bancaire (CSV / OFX) et les charges fixes (Excel).
  - **Achats** : À affecter (affecter une ligne d'achat à un chantier, au stock ou aux frais généraux), Déboursés (achats prévus modifiables), Prix d'achat, Analyses.
  - **Rentabilité** : prix de vente d'un chantier, s'il n'a pas été lu dans le devis.
- Les autres onglets (chantiers, planning, alertes) sont communs à l'équipe.

## B) Champs d'une facture fournisseur (nom exact dans l'application)

Les factures sont stockées une par ligne : table `treso_echeances`, colonne `data`.

| Champ | Contenu | Rempli par |
|---|---|---|
| `sens` | `sortie` (fournisseur) ou `entree` (client) | lecture |
| `tiers` | fournisseur lu (nom du dossier fournisseur, sinon en-tête de la facture) | lecture |
| `tiers_m` | fournisseur corrigé par Marine, qui passe avant `tiers` | Marine |
| `ref` | n° de facture | lecture |
| `date` | date de facture (AAAA-MM-JJ) | lecture |
| `echeance` | date d'échéance (AAAA-MM-JJ) ; `echeance_estimee` = true si calculée | lecture / Marine |
| `ttc`, `tva` | montants (HT = TTC − TVA). Avoir = montants négatifs | lecture / Marine |
| `mode` | mode de paiement prévu : LCR, Virement, Prélèvement, Traite, Chèque… | lecture |
| `type` | `facture` ou `avoir` | lecture |
| `nature` | Facture, Proforma ou Traite | Marine |
| `chantier` | code chantier (colonne `code_chantier` du point C), ou `-` pour frais généraux | lecture des références / Marine |
| `devis_cites` | n° de devis trouvés dans la facture | lecture |
| `statut` | `payee` quand Marine a noté le paiement ; vide = en attente | Marine uniquement |
| `paye_le`, `mode_paye`, `paye_par` | date, mode et auteur du paiement | Marine uniquement |
| `note`, `calc1`, `calc2` | colonnes libres du tableur | Marine |
| `doc`, `taille` | chemin du PDF sur le serveur et taille (sert à éviter les doublons) | lecture |

## C) Liste des chantiers

Voir le fichier joint **chantiers-application.csv** (67 chantiers, colonnes `code_chantier ; nom ; numero_devis ; statut`).
- Le `code_chantier` est en général le n° de devis (D + 9 chiffres). Quelques chantiers ont un code en lettres (SMBL-CHEVRE, SCI-HOURY…).
- Tous sont « en cours » : un chantier rangé dans Z.TERMINÉS sur le serveur sort de l'application.
- La liste change chaque jour : elle sera redonnée à chaque compte rendu.

## D) Dossiers du serveur lus, horaires, doublons

- **Dossiers lus** : dans CLAUDEDIRECTION, seulement les sous-dossiers « …Factures fournisseurs » et « …Factures de vente… ». Les autres dossiers de CLAUDEDIRECTION ne sont pas lus, y compris LIAISON APPLICATION pour l'instant.
- **Horaires** : du lundi au vendredi.
  - L'iMac recopie les PDF nouveaux ou modifiés à 7 h 37, 12 h 37 et 19 h 37.
  - L'application les lit à 12 h 27 et 18 h 27.
  - Une facture enregistrée le matin apparaît donc en général dans l'après-midi.
- **Doublons**, à trois niveaux :
  1. l'iMac ne recopie jamais un fichier déjà envoyé (registre : chemin, taille, date) ;
  2. chaque PDF a un identifiant fixe tiré de son chemin, si bien qu'une relecture met à jour la même ligne sans en créer une autre. Une facture déplacée garde sa ligne (même sens, même nom, même taille) ;
  3. la même facture sous deux noms est marquée « doublon », sortie de la prévision et signalée à Marine.
- Ce que Marine a corrigé ou noté à la main (payée, chantier, fournisseur, montant) n'est jamais écrasé par une relecture.

## E) Où l'application enregistre, et import

- Données : base Supabase de l'application, table `treso_echeances` (une ligne par facture ou échéance). Les PDF recopiés sont dans le stockage `compta`.
- Il n'existe pas aujourd'hui d'import de fichier de données pour les factures : l'application lit les PDF. Il existe déjà un import Excel ou CSV pour les charges fixes et pour les relevés bancaires.
- **Proposition (Temps 1), qui reprend vos règles :**
  - Le Claude de Marine dépose dans LIAISON APPLICATION/a-importer/ un fichier daté `factures-AAAA-MM-JJ-HHMM.csv`, séparateur `;`, encodage UTF-8, une ligne par facture, ou une ligne par chantier en cas de répartition.
  - Colonnes : `fournisseur ; numero_facture ; date_facture ; echeance ; ht ; tva ; ttc ; type (facture/avoir) ; nature ; mode_paiement ; numero_devis ; montant_ht_chantier ; a_verifier ; deja_paye ; date_paiement ; fichier_pdf ; commentaire`.
  - L'iMac le recopie avec les factures.
  - Au passage suivant, l'application :
    - rapproche chaque ligne de la facture PDF (même fournisseur + même n° = une seule ligne) ;
    - complète seulement ce qui est vide ;
    - met « à vérifier » en évidence dans le tableur, et ne compte pas la ligne dans la marge du chantier tant que Marine ne l'a pas validée ;
    - traite `deja_paye` vide comme inconnu ;
    - quand `numero_devis` est vide, propose le chantier lu, à confirmer ;
    - répartit le HT entre plusieurs chantiers.
  - L'application ne supprime rien et ne note jamais « payé » : le paiement reste à Marine.
  - Elle dépose un compte rendu `compte-rendu-AAAA-MM-JJ-HHMM.csv` (ligne, résultat : importée / complétée / refusée, raison) dans le stockage, que l'iMac ramène dans LIAISON APPLICATION/comptes-rendus/.
- **Temps 2 (écriture directe)** : pas recommandé pour l'instant. Il faudrait donner une clé au Claude de Marine, ce qui va contre la règle « aucun mot de passe ni clé ». Le Temps 1 couvre le besoin sans clé, avec une trace et sans risque.

## Essai sur les 24 factures

**Pas encore fait.** Le fichier d'essai est sur le serveur, dans LIAISON APPLICATION, un dossier que l'iMac ne recopie pas. L'application ne l'a donc pas reçu.

Pour le faire :
1. Steven ajoute une ligne à la consigne de l'iMac : il recopie aussi le dossier LIAISON APPLICATION (CSV, XLSX et PDF, nouveaux seulement) et ramène les comptes rendus.
2. L'essai se fait sur une copie : lecture du fichier, rapprochement avec les factures déjà connues, compte rendu ligne par ligne, **sans rien écrire dans les données réelles**.
3. Le résultat est ajouté à ce document.
