"""Trésorerie (Steven, 07/12/2026) : échéancier tiré des factures déposées par Marine sur le serveur (stockage privé
« compta », recopié par l'iMac). Depuis le 10/12/2026 Marine enregistre dans CLAUDEDIRECTION (« Factures de vente
prodevis », « 2026 - Factures fournisseurs ») : les dossiers sont trouvés par leur nom, à la racine de « compta » ou dans
CLAUDEDIRECTION/ ; une facture présente aux deux endroits (même nom, même taille) n'est comptée qu'une fois et garde ce que
Marine a déjà noté. Factures fournisseurs : les lignes de référence (« Réf. Cde : MANCOSU », « V/REF », « Affaire : … »)
sont relevées dans « refs » ; l'appli s'en sert pour relier la facture à son chantier (déboursés).

  python3 -I tresorerie.py essai        -> lit toutes les factures et affiche l'échéancier, n'écrit rien
  python3 -I tresorerie.py              -> lit les factures nouvelles ou modifiées et les range dans la table treso_echeances

Factures de vente (Prodevis, « 2026 - Factures de vente prodevis ») : n°, client, chantier (n° de devis D…), échéance,
total TTC, règlements reçus, reste à payer, acompte / solde / avoir.
Factures fournisseurs (« 2026. Factures fournisseurs », un dossier par fournisseur) : fournisseur, n°, total TTC,
échéance, mode de paiement (LCR, traite, virement, prélèvement, chèque, carte). Une facture illisible est rangée « à
compléter » pour Marine, sans montant inventé. Aucun salaire n'est lu : seuls ces deux dossiers sont ouverts.
"""
import datetime, hashlib, json, re, sys, urllib.parse, urllib.request

BASE = "https://azgvzgenfykvlkuwevty.supabase.co"
H = {"apikey": "x", "Authorization": "Bearer x"}
VENTES_RE = re.compile(r"factures?\s+de\s+vente", re.I)
ACHATS_RE = re.compile(r"factures?\s+fournisseurs?", re.I)
V = 6          # version de lecture : une facture lue par une version plus ancienne est relue
NUM = r"(-?\d{1,3}(?:[ .   ]\d{3})*,\d{2}(?![\d.,])|-?\d+[.,]\d{2}(?![\d.,]))"   # espace fine (Riou Glass : « 3 742,51 »)


def req(m, path, body=None, extra=None, raw=False):
    r = urllib.request.Request(BASE + path, method=m, headers={**H, **({"Content-Type": "application/json"} if body is not None else {}), **(extra or {})},
                               data=None if body is None else json.dumps(body).encode())
    with urllib.request.urlopen(r, timeout=120) as x:
        t = x.read()
        return t if raw else (json.loads(t) if t else None)


def liste(prefix, prof=2):
    out = []
    for x in req("POST", "/storage/v1/object/list/compta", {"prefix": prefix, "limit": 1000}) or []:
        if x.get("id") is None and prof > 0: out += liste(prefix + x["name"] + "/", prof - 1)
        elif x.get("id") is not None: out.append({**x, "chemin": prefix + x["name"]})
    return out


def dossiers(motif, prefix="", prof=2):
    """dossiers dont le nom correspond (« Factures de vente prodevis », « 2026 - Factures fournisseurs »…), à la racine
    ou un niveau plus bas (CLAUDEDIRECTION/…)"""
    out = []
    for x in req("POST", "/storage/v1/object/list/compta", {"prefix": prefix, "limit": 1000}) or []:
        if x.get("id") is not None: continue
        if motif.search(x["name"]): out.append(prefix + x["name"] + "/")
        elif prof > 1: out += dossiers(motif, prefix + x["name"] + "/", prof - 1)
    return out


def refs(t):
    """lignes de référence d'une facture fournisseur (chantier) ; « Notre référence » (le commercial) est écartée"""
    L = []
    for l in t.splitlines():
        l = l.strip()
        if not l or len(l) > 120 or re.search(r"notre\s+r[ée]f|nos\s+r[ée]f|bancaire|abonn|article|IBAN|BIC|TVA|appel d'offres", l, re.I): continue
        if re.search(r"(?:v(?:otre|/|os)\s*\.?\s*r[ée]f|r[ée]f(?:[ée]rence)?s?\.?)[^:]{0,20}:|(?:affaire|chantier|objet)\s*:", l, re.I):
            v = re.split(r":", l, 1)[-1].strip()
            if len(v) >= 3: L.append(v)
    dv = sorted(set("D" + x for x in re.findall(r"\bD\s?(\d{9})", t)))
    return " | ".join(dict.fromkeys(L))[:300], dv


def texte(chemin):
    import pymupdf
    b = req("GET", "/storage/v1/object/compta/" + urllib.parse.quote(chemin), raw=True)
    return "\n".join(p.get_text() for p in pymupdf.open(stream=b, filetype="pdf")).replace("\xa0", " ")


def nb(s):
    s = re.sub(r"[\s\u00a0\u202f\u2009€]", "", s)
    if "," in s: s = s.replace(".", "").replace(",", ".")
    return round(float(s), 2)


def date(s):
    s = s.strip().replace(".", "/").replace("-", "/")
    for f in ("%d/%m/%Y", "%d/%m/%y", "%Y/%m/%d"):
        try: return datetime.datetime.strptime(s, f).date().isoformat()
        except ValueError: pass
    return None


D = r"(\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4})"


def apres(t, label, motif, n=160):
    for m in re.finditer(label, t, re.I):          # libellé répété (FAAC : 1re fois sans montant, 2e fois « 5.200,00 »)
        v = re.search(motif, t[m.end():m.end() + n])
        if v: return v.group(1)
    return None


def mode_paiement(t):
    u = t.upper()
    for k, lab in (("LCR", "LCR"), ("TRAITE", "Traite"), ("PRELEVEMENT", "Prélèvement"), ("PRÉLÈVEMENT", "Prélèvement"),
                   ("VIREMENT", "Virement"), ("CHEQUE", "Chèque"), ("CHÈQUE", "Chèque"), ("CARTE BANCAIRE", "Carte")):
        if k in u: return lab
    return None


def lire_vente(chemin, nom):
    t = texte(chemin)
    num = (re.search(r"FACTURE N°\s*(F\d+)", t) or re.search(r"(F\d{9})", nom) or [None, None])[1]
    ttc = apres(t, r"Total TTC\s*:", NUM, 80) or apres(t, r"Net à payer", NUM, 120)
    # mise en page Prodevis : « Net à payer : | Règlement reçu : | <reste> | ... »
    m = re.search(r"Net à payer\s*:\s*\n\s*Règlement reçu\s*:\s*\n\s*" + NUM, t)
    m2 = re.search(r"Règlement reçu\s*:\s*\n\s*" + NUM + r"\s*\n", t)
    lignes = re.findall(NUM + r"\s*\n\s*Total TTC\s*:|Total TVA\s*:\s*\n\s*" + NUM + r"\s*\n\s*" + NUM + r"\s*\n\s*Total TTC", t)
    tot, tva = None, None
    mt = re.search(r"Total TVA\s*:\s*\n\s*" + NUM + r"\s*€?\s*\n\s*" + NUM + r"\s*€?\s*\n\s*Total TTC", t)
    if mt: tot, tva = nb(mt.group(2)), nb(mt.group(1))
    elif ttc: tot = nb(ttc)
    recu = 0.0
    for d in re.finditer(r"\n\s*" + NUM + r"\s*€?\s*\n\s*" + D + r"\s*\n\s*(Virement|Chèque|Cheque|Espèces|Carte|CB|Prélèvement|Traite)", t, re.I):
        recu += nb(d.group(1))
    reste = round((tot or 0) - recu, 2) if tot is not None else None
    ech = date(apres(t, r"[EÉ]ch[ée]ance\s*:", D, 40) or "")
    dev = re.search(r"devis n°\s*D\s*(\d)\s*(\d{8})", t.replace(" ", " "), re.I) or re.search(r"\bD\s?(\d{9})", t)
    devis = ("D" + "".join(g for g in dev.groups() if g)) if dev else None
    typ = "avoir" if re.search(r"AVOIR", nom + t[:600], re.I) else "acompte" if re.search(r"Acompte sur commande", t, re.I) else "facture"
    client = re.sub(r"^F\d+\s*-?\s*", "", nom.rsplit(".", 1)[0]).replace("AVOIR", "").strip() or None
    dfac = date((re.search(r"(?:Date|Le)\s*:?\s*" + D, t) or re.search(D, t) or [None, ""])[1] or "")
    if typ == "avoir" and tot: tot, tva = -abs(tot), -abs(tva or 0)
    return {"v": V, "sens": "entree", "ref": num, "tiers": client, "devis": devis, "type": typ, "date": dfac, "echeance": ech, "ttc": tot, "tva": tva,
            "recu": round(recu, 2), "reste": reste, "mode": None, "ok": tot is not None and ech is not None}


def ttc_generique(t):
    """le plus grand montant qui vaut HT + TVA (20, 10, 5,5 ou 2,1 %) avec HT et TVA présents dans la facture"""
    v = sorted({nb(x) for x in re.findall(NUM, t)})
    S = set(v)
    best = None
    for ht in v:
        if ht <= 0: continue
        for r in (0.2, 0.1, 0.055, 0.021):
            tva = round(ht * r, 2)
            for d in (-0.01, 0, 0.01):
                tv = round(tva + d, 2)
                if tv in S and round(ht + tv, 2) in S:
                    if best is None or ht + tv > best: best = round(ht + tv, 2)
    return best


def coherent(t, ttc):
    """vrai si la facture contient un HT tel que HT × (1 + TVA) = ttc (20, 10, 5,5 ou 2,1 %, ou 0 % : HT = TTC ailleurs)"""
    v = {nb(x) for x in re.findall(NUM, t)}
    return any(abs(h * (1 + r) - ttc) < 0.03 for h in v if 0 < h < ttc for r in (0.2, 0.1, 0.055, 0.021))


def lire_achat(chemin, nom, fournisseur):
    t = texte(chemin)
    if len(t.strip()) < 30: return {"sens": "sortie", "tiers": fournisseur, "ref": nom, "ok": False, "etat": "scan"}
    ttc = None
    for lab in (r"Net à payer|NET A PAYER", r"Total\s+montant\s+TTC\s+à\s+payer", r"Montant\s+Total\s+TTC(?:\s*\|?\s*EUR)?", r"Total\s+€\s+TTC", r"Total\s+TTC(?:\s+EUR)?",
                r"Montant restant dû", r"Total en EUR", r"TOTAL\s+T\.T\.C\.?(?:\s*EUR)*", r"Montant\s+TTC", r"Reste à payer", r"\bTotal\s*:"):
        v = apres(t, lab, NUM, 200)
        if v and nb(v) > 0: ttc = nb(v); break
    if ttc is None:   # facture à 0,00 € (pièce gratuite, Riou Glass 008657) : Net à payer et totaux tous à zéro
        m = re.search(r"Net à payer\s*\n((?:\s*" + NUM + r"\s*\n){2,6})\s*EUR", t)
        if m and all(nb(x) == 0 for x in re.findall(NUM, m.group(1))): ttc = 0.0
        v = apres(t, r"Montant\s+Total\s+TTC(?:\s*EUR)?", NUM, 60)   # Technal : pièce gratuite, « Montant Total TTC EUR 0,00 »
        if ttc is None and v is not None and nb(v) == 0: ttc = 0.0
    g = ttc_generique(t)
    # Marine, 10/12/2026 : Saint-Gobain écrit « Total T.T.C. » juste avant le poids (« 49,18 » = Total Kg) ; un TTC lu
    # près de son libellé n'est gardé que s'il vaut un HT présent sur la facture + TVA, sinon le trio HT + TVA = TTC l'emporte
    if g and (ttc is None or (abs(g - ttc) > 0.02 and (not coherent(t, ttc) or not re.search(r"Total\s+TTC|NET A PAYER|Net à payer", t, re.I)))): ttc = g
    ech, est = None, False
    for lab in (r"[EÉ]ch[ée]ance\s*:?", r"Date\s+(?:d')?[ée]ch[ée]ance\s*:?", r"Traite directe au", r"A régler avant le", r"par VIREMENT au", r"F[äa]llig(?:keit)?|zahlbar bis"):
        v = apres(t, lab, D, 60)
        if v and date(v): ech = date(v); break
    if not ech:
        m = re.search(D + r"\s*\n\s*[EÉ]ch[ée]ance", t, re.I)
        if m: ech = date(m.group(1))
    dfac = None
    # 11/12/2026 : jamais la « Date d'échéance » (Foussier) ni une date à venir (« Assistance à partir du 22/01/2027 », SFR)
    demain = (datetime.date.today() + datetime.timedelta(days=1)).isoformat()
    for m in [re.search(r"Date\s+(?:de\s+)?(?:facture|facturation)\s*:?\s*\n?\s*" + D, t, re.I),
              re.search(r"Date(?!\s*d['’]?\s*[ée]ch)\s*:?\s*\n?\s*" + D, t, re.I), re.search(r"du\s+(\d{2}-\d{2}-\d{4})", nom),
              re.search(r"(?m)^\s*Du\s+" + D + r"\s*$", t)] + \
             [x for x in re.finditer(D, t) if not re.search(r"[ée]ch[ée]ance|à partir du|jusqu|au\s*$", t[max(0, x.start() - 30):x.start()], re.I)]:
        if m and date(m.group(1)) and date(m.group(1)) <= demain: dfac = date(m.group(1)); break
    if not ech and dfac:   # pas d'échéance écrite : 30 jours fin de mois, à vérifier par Marine
        d = datetime.date.fromisoformat(dfac); fm = (d.replace(day=28) + datetime.timedelta(days=4)); fm = fm - datetime.timedelta(days=fm.day)
        nxt = (fm + datetime.timedelta(days=1)).replace(day=28) + datetime.timedelta(days=4); ech = (nxt - datetime.timedelta(days=nxt.day)).isoformat(); est = True
    num = (re.search(r"(?:Facture|FACTURE|Invoice|Rechnung)\s*(?:n[°o]\.?\s*|N°\s*|:)?\s*([A-Z0-9][A-Z0-9-/]{3,})", nom) or re.search(r"(?:Facture|FACTURE|Invoice|Rechnung)\s*(?:n[°o]\.?\s*|N°\s*|:)\s*([A-Z0-9][A-Z0-9-/]{3,})", t) or [None, None])[1] or nom.rsplit(".", 1)[0]
    tva = None
    if ttc:
        for x in sorted({nb(v) for v in re.findall(NUM, t)}, reverse=True):
            if 0 < x < ttc and any(abs(x * (1 + r) - ttc) < 0.03 for r in (0.2, 0.1, 0.055, 0.021)): tva = round(ttc - x, 2); break
        if tva is None and re.search(r"autoliquidation|exon[ée]r|intracommunautaire|innergemeinschaftlich|MwSt 0", t, re.I): tva = 0.0
    if ttc == 0: tva = 0.0
    # avoir fournisseur (11/12/2026 : « avoir_A2612_05797.pdf », SFR, était compté à payer) : en notre faveur, montant négatif
    typ = "avoir" if ttc is not None and (re.search(r"\bavoir", nom, re.I) or re.search(r"\bAVOIR\b", t[:1500])) else "facture"
    if typ == "avoir": ttc, tva = -abs(ttc), (-abs(tva) if tva else tva)
    rf, dv = refs(t)
    return {"v": V, "refs": rf, "devis_cites": dv, "sens": "sortie", "ref": num, "tiers": fournisseur, "tva": tva, "type": typ, "date": dfac, "echeance": ech, "echeance_estimee": est,
            "ttc": ttc, "mode": mode_paiement(t), "ok": ttc is not None and ech is not None}


def tout(old=None):
    """old : échéances déjà rangées ; un fichier de même taille déjà lu (même version) n'est pas relu.
    Une facture présente à deux endroits (même sens, même nom, même taille) n'est gardée qu'une fois : celle déjà rangée
    (pour garder ce que Marine a noté), sinon celle de CLAUDEDIRECTION."""
    old = old or {}
    taille = lambda f: (f.get("metadata") or {}).get("size")
    # Steven, 11/12/2026 : Marine met toute la partie financière dans CLAUDEDIRECTION -> on ne lit que là (les anciens
    # dossiers « 2026 - Factures de vente prodevis »… ne sont lus que si CLAUDEDIRECTION n'existe pas). Une facture déjà
    # rangée depuis un ancien dossier garde son identifiant (pointages bancaires, payée, chantier) : retrouvée par sens + nom + taille
    parcle, parnom = {}, {}
    for i, d in old.items():
        if d.get("doc") and d.get("source") == "facture":
            parcle.setdefault((d.get("sens"), d["doc"].split("/")[-1].lower(), d.get("taille")), (i, d))
            parnom.setdefault((d.get("sens"), d["doc"].split("/")[-1].lower()), []).append((i, d))   # ré-exportée (BLAISE F261201178)
    deja = {}
    cands = {}
    for sens, motif in (("entree", VENTES_RE), ("sortie", ACHATS_RE)):
        bases = dossiers(motif)
        bases = [b for b in bases if b.upper().startswith("CLAUDEDIRECTION/")] or bases
        for base in bases:
            for f in liste(base):
                n = f["name"]
                if not n.lower().endswith(".pdf"): continue
                rel = f["chemin"][len(base):]
                four = rel.split("/")[0] if (sens == "sortie" and "/" in rel) else None
                cle = (sens, n.lower(), taille(f))
                rang = (bool(four), "CLAUDEDIRECTION" in f["chemin"].upper())
                if cle not in cands or rang > cands[cle][0]: cands[cle] = (rang, f, four)
    out = []
    for (sens, _, _), (_, f, four) in cands.items():
        n = f["name"]
        oid, o = parcle.get((sens, n.split("/")[-1].lower(), taille(f))) or (None, None)
        if not oid and len(parnom.get((sens, n.split("/")[-1].lower()), [])) == 1:
            oid, o = parnom[(sens, n.split("/")[-1].lower())][0]
        if o and o.get("taille") == taille(f) and o.get("ok") and o.get("v") == V:
            e = {k: v for k, v in o.items() if k not in ("source", "lu_le")}
            if sens == "sortie" and not four and not o.get("manuel"): e.pop("tiers", None); e.pop("tiers_devine", None)   # recalculé plus bas
            if sens == "sortie" and four and not e.get("tiers"): e["tiers"] = four   # facture déjà lue sans fournisseur : nom du dossier (22/12/2026)
            out.append({**e, "doc": f["chemin"], "_id": oid}); continue
        try: e = lire_vente(f["chemin"], n) if sens == "entree" else lire_achat(f["chemin"], n, four)
        except Exception as x: e = {"sens": sens, "ref": n, "tiers": four, "ok": False, "etat": "erreur " + type(x).__name__}
        out.append({**e, "doc": f["chemin"], "taille": taille(f), "_id": oid})
    # même facture de vente enregistrée sous deux noms (11/12/2026 : « F261201176 - HEIB.pdf » contient la facture F261201175) :
    # on garde celle dont le nom porte son n°, l'autre est marquée doublon (sortie de la prévision, signalée à Marine)
    vus_ref = {}
    for o in sorted(out, key=lambda o: str(o.get("ref") or "") not in o["doc"].split("/")[-1]):
        if o["sens"] != "entree" or not o.get("ref") or o.get("ttc") is None: continue
        k = (o["ref"], o["ttc"])
        if k in vus_ref: o["doublon"] = vus_ref[k]; o["statut"] = "annulee"
        else: vus_ref[k] = o["doc"].split("/")[-1]
    # facture déposée sans sous-dossier (11/12/2026 : « facture setin 5260976.pdf » était mise au nom de DELIXIR parce que
    # son nom commençait comme « Facture - FA008281.pdf ») : 1) un fournisseur connu (nom d'un sous-dossier) cité dans le nom
    # du fichier puis dans la facture ; 2) même début de nom, seulement s'il est en chiffres (2207448901 -> TECHNAL) ;
    # 3) un mot propre du nom du fichier (« setin ») ; 4) l'en-tête de la facture (« FAAC Entrance Solutions France »)
    connus = sorted({o["tiers"] for o in out if o["sens"] == "sortie" and o.get("tiers") and not o.get("tiers_devine")}, key=len, reverse=True)
    conn = {}
    for o in out:
        if o["sens"] == "sortie" and o.get("tiers") and not o.get("tiers_devine"):
            k = o["doc"].split("/")[-1][:5]
            if k.isdigit(): conn.setdefault(k, o["tiers"])
    for o in out:
        if o["sens"] != "sortie" or (o.get("tiers") and not o.get("tiers_devine")): continue
        nom = o["doc"].split("/")[-1].rsplit(".", 1)[0]
        o["tiers"] = fournisseur_devine(nom, o, connus, conn)
        o["tiers_devine"] = True
    return out


GENERIQUES = set("FACTURE FACTURES INVOICE RECHNUNG AVOIR SCAN DOC DOCUMENT PDF MGDS SARL SAS NUMERO JUSTIFICATIFACHAT READABLE VOTRE NOTRE CLIENT FAC".split())


def _plat(x):
    import unicodedata
    return re.sub(r"[^A-Z0-9 ]", " ", unicodedata.normalize("NFD", str(x or "")).encode("ascii", "ignore").decode().upper())


_CHANTIERS = None


def mots_chantiers():
    """noms des chantiers (clients) : jamais pris pour un fournisseur (« … - PELICAN SARL INGRE » chez FAAC)"""
    global _CHANTIERS
    if _CHANTIERS is None:
        _CHANTIERS = set()
        try:
            for r in req("GET", "/rest/v1/chantiers?select=id,data->>client") or []:
                _CHANTIERS |= {w for w in _plat(r["id"].replace("-", " ") + " " + (r.get("client") or "")).split() if len(w) >= 4}
        except Exception: pass
    return _CHANTIERS


def fournisseur_devine(nom, o, connus, conn):
    n = _plat(nom); n2 = n.replace(" ", "")
    def cite(c, x, x2):
        cp = _plat(c).strip()
        return bool(re.search(r"\b" + re.escape(cp) + r"\b", x)) or ((" " in cp or len(cp) >= 5) and cp.replace(" ", "") in x2)
    for c in connus:
        if cite(c, n, n2): return c
    try: brut = texte(o["doc"])
    except Exception: brut = ""
    t = _plat(brut[:2500]); t2 = t.replace(" ", "")
    for c in connus:
        if cite(c, t, t2): return c
    k = nom[:5]
    if k.isdigit() and k in conn: return conn[k]
    for l in brut.splitlines()[:40]:              # ligne d'en-tête avec forme sociale (« FAAC Entrance Solutions », « GROUPE SETIN (Siège) »)
        l = l.strip()
        if not (3 <= len(l) <= 60) or re.search(r"MGDS|capital|RCS|SIRE|PELICAN", l, re.I): continue
        if not re.search(r"\b(SAS|SARL|EURL|SASU|S\.A\.|GROUPE|Solutions|Entrance)\b", l): continue
        nomf = re.sub(r"\s*\(.*$", "", re.sub(r"\b(SAS|SARL|EURL|SASU|S\.A\.|GROUPE)\b", " ", l)).strip(" ,.-")
        if len(re.sub(r"[^A-Za-z]", "", nomf)) >= 3 and not (set(_plat(nomf).split()) & mots_chantiers()):
            return re.sub(r"\s+", " ", nomf)[:40]
    ch = mots_chantiers()
    mots = [w for w in n.split() if len(w) >= 4 and not w.isdigit() and w not in GENERIQUES and w not in ch and not re.match(r"^[A-Z]{0,4}\d", w)]
    if len(mots) == 1 and mots[0] in t: return mots[0]          # « facture setin 5260976 » + « SETIN » dans la facture
    T, T2 = _plat(brut), _plat(brut).replace(" ", "")              # en dernier : nom connu cité plus bas (CGV « UNIV’R DISTRIBUTION »)
    for c in connus:
        if cite(c, T, T2): return c
    return None


GARDE = ("statut", "paye_le", "paye_par", "paye", "ligne", "note", "manuel", "chantier", "mode_paye", "tiers_m", "nature")   # + fournisseur corrigé et proforma / traite (Marine, 22/12/2026)   # ce que Marine a noté dans l'appli


# champs écrits par la lecture du PDF ; tout le reste vient de l'appli ou d'un import et n'est jamais effacé (26/12/2026)
LUS = {"v", "refs", "devis_cites", "sens", "ref", "tiers", "tiers_devine", "tva", "type", "date", "echeance", "echeance_estimee", "ttc", "mode", "ok", "etat",
       "devis", "recu", "reste", "doc", "taille", "source", "lu_le", "doublon", "hors_direction"}


def cle(tiers, ref):
    """même fournisseur + même n° de facture (comme treso-achats.js)"""
    f = re.sub(r"\b(SAS|SARL|SASU|EURL|SA|GROUPE|FRANCE)\b", " ", _plat(tiers)); n = re.sub(r"[^A-Z0-9]", "", _plat(ref))
    return re.sub(r"\s", "", f), n


def existantes():
    out, i = {}, 0
    while True:
        r = req("GET", f"/rest/v1/treso_echeances?select=id,data&order=id&limit=1000&offset={i}") or []
        out.update({x["id"]: x["data"] or {} for x in r})
        if len(r) < 1000: return out
        i += 1000


def ecrire(L):
    """range l'échéancier sans effacer ce que Marine a noté (payée, échéance ou montant corrigés à la main)"""
    le = datetime.datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ")
    old = existantes(); rows = []
    pris = set()
    imp = {cle(o.get("tiers_m") or o.get("tiers"), o.get("ref")): i for i, o in old.items()
           if o.get("source") == "import" and o.get("nature") != "Proforma" and o.get("statut") != "annulee" and o.get("ref")}
    for e in L:
        e = dict(e); id_ = e.pop("_id", None)
        if not id_ and e["sens"] == "sortie" and e.get("ref"): id_ = imp.pop(cle(e.get("tiers"), e["ref"]), None)   # le PDF d'une ligne importée arrive : même ligne
        id_ = id_ or "f_" + hashlib.sha1(e["doc"].encode()).hexdigest()[:16]
        pris.add(id_)
        o = old.get(id_) or {}
        d = {**{k: v for k, v in o.items() if k not in LUS and k not in GARDE}, **e, "source": "facture", "lu_le": le}
        for k in GARDE:
            if k in o and not (k == "statut" and e.get("doublon") and o.get(k) != "payee"): d[k] = o[k]
        if o.get("manuel"):                      # corrigée à la main : on garde ses valeurs
            for k in ("echeance", "ttc", "reste", "tiers", "mode"):
                if k in o: d[k] = o[k]
        for k in o.get("importe") or []:         # complété par un import validé par Marine : gardé à chaque relecture
            if o.get(k) is not None: d[k] = o[k]
        if o.get("importe"): d["ok"] = d.get("ttc") is not None and bool(d.get("echeance"))
        rows.append({"id": id_, "data": d})
    # facture d'un ancien dossier absente de CLAUDEDIRECTION (« F261201176 - HEIB.pdf », copie mal nommée) : sortie de la
    # prévision sans alerte ; rien n'est effacé
    for i_, o in old.items():
        if o.get("source") == "facture" and i_ not in pris and o.get("statut") != "payee" and not o.get("hors_direction"):
            rows.append({"id": i_, "data": {**{k: v for k, v in o.items() if k != "doublon"}, "statut": "annulee", "hors_direction": True, "lu_le": le}})
    for i in range(0, len(rows), 200):
        req("POST", "/rest/v1/treso_echeances?on_conflict=id", rows[i:i + 200], {"Prefer": "resolution=merge-duplicates"})
    print(len(rows), "échéances rangées")


if __name__ == "__main__":
    L = tout() if sys.argv[1:2] == ["essai"] else tout(existantes())
    if sys.argv[1:2] == ["essai"]:
        for e in sorted(L, key=lambda e: (e["sens"], e.get("echeance") or "9999")):
            print(f"{'+' if e['sens']=='entree' else '-'} {str(e.get('echeance') or '?'):<10} {str(e.get('tiers') or '?')[:22]:<22} {str(e.get('ref'))[:18]:<18} "
                  f"TTC {e.get('ttc')!s:>10}  reste {e.get('reste', '')!s:>10}  {e.get('type') or ''} {e.get('mode') or ''} {'' if e.get('ok') else '⚠ ' + e.get('etat', 'à compléter')}")
        ok = sum(1 for e in L if e.get("ok")); print(f"\n{ok}/{len(L)} factures lues en entier")
    else:
        ecrire(L)
