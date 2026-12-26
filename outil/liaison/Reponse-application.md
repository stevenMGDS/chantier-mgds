# Réponse application : liaison avec les données de Marine

Version 2, 26/12/2026. Remplace celle du 23/12/2026. Répond à la demande de Marine du 23/12.
À déposer dans COMPTABILITE > CLAUDEDIRECTION > LIAISON APPLICATION, avec `chantiers-application.csv`.

**État : l'import et la prévision de trésorerie ne sont pas encore construits.** Les noms de colonnes ci-dessous sont proposés, à confirmer par Steven et par l'essai des 24 factures. Ce qui existe déjà est décrit aux points A, B et D.

## A) Adresse et écrans que le compte de Marine peut modifier

Adresse : https://chantiers-mgds.netlify.app

| Écran | Ce que Marine peut modifier |
|---|---|
| Direction > Trésorerie > À payer | échéance, fournisseur, nature (Facture / Proforma / Traite), chantier, TTC, payée le, payée par, note, Calcul 1, Calcul 2 |
| Direction > Trésorerie > À encaisser | échéance, réglée le, note, Calcul 1, Calcul 2 |
| Direction > Trésorerie > Charges fixes | montants, montants par mois, jour, case « passé », import Excel ou CSV |
| Direction > Trésorerie > Banque | solde et date du solde, import d'un relevé CSV ou OFX, classement et rapprochement |
| Direction > Achats | affectation d'un achat à un chantier, achats prévus |
| Direction > Rentabilité | prix de vente, s'il n'a pas été lu dans le devis |
| Chantiers, planning, alertes | comme toute l'équipe |

La HT et la TVA d'une facture sont affichées mais pas modifiables aujourd'hui.

## B) Champs d'une facture fournisseur

Table `treso_echeances` : une ligne par facture, un identifiant `id` et une fiche `data`.

| Champ | Contenu | Qui le remplit |
|---|---|---|
| `sens` | `sortie` pour un fournisseur, `entree` pour un client | lecture du PDF |
| `source` | `facture` quand la ligne vient d'un PDF | lecture |
| `tiers` | fournisseur lu | lecture |
| `tiers_devine` | vrai si le fournisseur a été déduit : à contrôler | lecture |
| `tiers_m` | fournisseur corrigé, qui passe avant `tiers` | Marine |
| `ref` | n° de facture | lecture |
| `date` | date de facture, AAAA-MM-JJ | lecture |
| `echeance` | date d'échéance, AAAA-MM-JJ | lecture, Marine |
| `echeance_estimee` | vrai si l'échéance n'était pas écrite (30 jours fin de mois) | lecture |
| `ttc`, `tva` | montants. Le HT n'est pas enregistré : HT = TTC - TVA. Avoir = montants négatifs | lecture ; Marine pour le TTC |
| `type` | `facture` ou `avoir` | lecture |
| `nature` | `Facture`, `Proforma`, `Traite` ; vide = facture | Marine |
| `mode` | mode prévu : LCR, Traite, Virement, Prélèvement, Chèque, Carte | lecture |
| `refs`, `devis_cites` | références et n° de devis trouvés dans le PDF | lecture |
| `chantier` | code du point C, ou `-` = aucun chantier | Marine ; sinon proposé d'après les références |
| `statut` | vide = en attente, `payee`, `annulee` | Marine pour `payee` |
| `paye_le`, `mode_paye`, `paye_par` | date, mode et auteur du paiement | Marine |
| `note`, `calc1`, `calc2` | colonnes libres | Marine |
| `manuel` | vrai si l'échéance ou le TTC a été corrigé : la lecture ne l'écrase plus | application |
| `ok`, `etat` | facture lue en entier ou non ; raison (par exemple `scan`) | lecture |
| `doc`, `taille`, `v`, `lu_le` | PDF, taille, version et date de lecture | lecture |
| `doublon`, `hors_direction` | ligne écartée de la prévision | lecture |

Il n'existe pas encore de champ pour : n° de commande, « à vérifier », répartition sur plusieurs chantiers, « déjà payé inconnu », lien entre une pro forma et sa facture.

## C) Liste des chantiers

Fichier joint `chantiers-application.csv`, contrôlé le 26/12/2026 : 67 chantiers, tous « en cours ».
Colonnes : `code_chantier ; nom ; numero_devis ; statut`. Six chantiers n'ont pas de n° de devis.
Un chantier rangé dans Z.TERMINÉS sort de l'application. La liste change : la reprendre avant chaque préparation.

## D) Dossiers lus et doublons

- Dossiers de CLAUDEDIRECTION : seulement ceux dont le nom contient « Factures fournisseurs » ou « Factures de vente ». LIAISON APPLICATION n'est pas encore recopié.
- Recopie par l'iMac en semaine à 8 h 37, 12 h 37 et 19 h 37. Lecture par l'application vers 12 h 27 et 18 h 27. Les deux tâches sont en pause pendant les congés, jusqu'au 4 janvier 2027.
- Un PDF déjà envoyé et non modifié n'est pas renvoyé. Un PDF garde toujours la même ligne.
- Une même facture de vente sous deux noms est signalée en doublon. Ce contrôle n'existe pas encore pour les fournisseurs : l'import l'apportera (même fournisseur et même numéro).

## E) Import : proposition

**Aucun import de factures n'existe aujourd'hui.** Il existe seulement pour les relevés bancaires et les charges fixes.

Fonctionnement proposé :
1. Le Claude de Marine dépose un fichier dans LIAISON APPLICATION.
2. Marine ouvre ce fichier depuis Direction > Trésorerie > Importer. Elle n'attend pas l'iMac.
3. L'application montre d'abord un aperçu, sans rien écrire : nouvelle, complétée, déjà connue, à vérifier, refusée avec la raison.
4. Marine valide. Chaque ligne laisse une trace et l'import entier peut être annulé.

Règles : même fournisseur et même numéro = une seule ligne ; seules les cases vides sont complétées ; un écart avec une valeur déjà présente est montré, jamais remplacé tout seul ; `deja_paye` ne marque jamais une facture payée ; `a_verifier` = oui tient la ligne hors de la marge du chantier ; plusieurs chantiers = une ligne par chantier avec son montant HT.

### Format commun
CSV en UTF-8, séparateur `;`, dates AAAA-MM-JJ, montants avec une virgule et sans symbole €. Case inconnue = vide, jamais 0. Oui / non en toutes lettres.
Chaque fichier se termine par `a_verifier ; question`.

| Fichier | Colonnes |
|---|---|
| `factures-AAAA-MM-JJ.csv` | `fournisseur ; numero_facture ; numero_commande ; numero_devis ; code_chantier ; type (facture, acompte, avoir) ; date_facture ; echeance ; ht ; tva ; ttc ; mode_paiement ; montant_ht_chantier ; deja_paye ; date_paiement ; fichier_pdf` |
| `proformas-AAAA-MM-JJ.csv` | `fournisseur ; numero_proforma ; numero_commande ; numero_devis ; code_chantier ; ht ; tva ; ttc ; date_a_payer ; date_paiement ; date_livraison ; facture_recue ; numero_facture ; date_facture ; fichier_pdf` |
| `echeancier-clients-AAAA-MM-JJ.csv`, une ligne par échéance | `numero_devis ; code_chantier ; libelle ; evenement (commande, livraison, pose, situation, reception, date) ; date_prevue ; pourcentage ; ttc ; taux_tva ; numero_facture ; montant_regle ; date_reglement ; sous_traitance ; retenue_garantie` |
| `fournisseurs-AAAA-MM-JJ.csv` | `fournisseur ; condition (commande, livraison, 30 jours, traite) ; tva (France, hors taxe) ; delai_facture_jours` |
| `charges-AAAA-MM-JJ.csv` | `mois (AAAA-MM) ; total` : un seul total par mois, aucun salaire, aucun nom |

Écriture directe (temps 2) : non retenue pour l'instant, car il faudrait confier une clé.

## Essai des 24 factures

**Pas fait.** Le fichier est sur le serveur, dans un dossier que l'application ne reçoit pas, et il n'était pas joint au mail du 23/12.
Dès que Steven l'a transmis, l'essai se fait sur une copie : aperçu ligne par ligne, rapprochement avec les factures déjà connues, aucune écriture dans les données réelles. Le résultat sera ajouté ici.
