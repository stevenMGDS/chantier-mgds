"""Rentabilité par chantier (Direction, Steven seul) : lit le total HT des devis signés et des ARC de l'appli
et les range dans la table direction (vente_<chantier>, achat_<chantier>, atl_<commande atelier>). Règle de Steven du 17/11/2026 : les prix
ne sont lus que pour la page Direction ; rien n'est écrit ailleurs (ni chantier, ni serveur, ni mémoire).

  python3 -I rentabilite.py essai    montre ce qui serait écrit
  python3 -I rentabilite.py          écrit (une valeur saisie à la main dans Direction n'est jamais écrasée)
"""
import datetime, gzip, json, os, re, sys, tempfile, urllib.parse, urllib.request
import pymupdf

BASE = "https://azgvzgenfykvlkuwevty.supabase.co"
H = {"apikey": "x", "Authorization": "Bearer x"}  # l'hôte est authentifié par le proxy de l'environnement


# Économie Supabase (24/12/2026) : réponses compressées, et la liste complète des chantiers n'est téléchargée qu'une fois par
# passage : les outils lancés à la suite se la partagent (dossier temporaire) et ne relisent que les chantiers modifiés depuis.
def _http(method, path, data, h):
    with urllib.request.urlopen(urllib.request.Request(BASE + path, data=data, headers={**h, "Accept-Encoding": "gzip"}, method=method)) as r:
        b = r.read()
        return gzip.decompress(b) if (r.headers.get("Content-Encoding") or "") == "gzip" else b


def _chantiers():
    p, L = os.path.join(tempfile.gettempdir(), "mgds-chantiers.json"), {}
    try: L = {r["id"]: r for r in json.load(open(p, encoding="utf-8"))}
    except Exception: pass
    cle = lambda r: (r["version"], r["maj_le"])
    V = json.loads(_http("GET", "/rest/v1/chantiers?select=id,version,maj_le&order=id", None, H))
    dem = [r["id"] for r in V if r["id"] not in L or cle(L[r["id"]]) != cle(r)]
    lots = [""] if len(dem) > len(V) / 2 else ["&id=in.(" + urllib.parse.quote(",".join('"%s"' % i for i in dem[k:k + 40])) + ")" for k in range(0, len(dem), 40)]
    for f in lots:
        for r in json.loads(_http("GET", "/rest/v1/chantiers?select=id,data,version,maj_le" + f, None, H)): L[r["id"]] = r
    R = [L[r["id"]] for r in V if r["id"] in L]
    if dem:
        try:
            with open(p + f".{os.getpid()}", "w", encoding="utf-8") as f: json.dump(R, f, ensure_ascii=False)
            os.replace(p + f".{os.getpid()}", p)
        except OSError: pass
    return [{"id": r["id"], "data": r["data"]} for r in R]


def req(method, path, body=None, extra=None, raw=False):
    if method == "GET" and path in ("/rest/v1/chantiers?select=id,data", "/rest/v1/chantiers?select=id,data&order=id"): return _chantiers()
    data = None if body is None else json.dumps(body).encode()
    h = {**H, **(extra or {})}
    if body is not None: h["Content-Type"] = "application/json"
    b = _http(method, path, data, h)
    return b if raw else (json.loads(b) if b else None)


# Mémoire des lectures (Steven, 14/12/2026 : Supabase au-delà de la partie gratuite, 5,7 Go téléchargés pour 5) : chaque
# passage retéléchargeait tous les devis et ARC de tous les chantiers (≈ 170 Mo, 2 fois par jour). Un PDF déjà lu dont la taille
# n'a pas changé n'est plus téléchargé : son résultat est gardé dans outil/cache/rentabilite.json (quelques dizaines de Ko).
CACHE, TAILLE, LISTES = {}, {}, set()
CACHE_CHEMIN = "/storage/v1/object/outil/cache/rentabilite.json"


def charge_cache():
    global CACHE
    try: CACHE = json.loads(req("GET", CACHE_CHEMIN, raw=True)) or {}
    except Exception: CACHE = {}


def garde_cache():
    try: req("POST", CACHE_CHEMIN, CACHE, {"x-upsert": "true"})
    except Exception as e: print("mémoire des lectures non enregistrée :", type(e).__name__, e)


def taille(chemin):
    """taille d'un fichier du stockage documents (liste son dossier une fois par passage)"""
    if chemin not in TAILLE:
        dos = chemin.rsplit("/", 1)[0] + "/" if "/" in chemin else ""
        if dos not in LISTES:
            LISTES.add(dos)
            try:
                for x in ls(dos):
                    if x.get("id") is not None: TAILLE[x["chemin"]] = (x.get("metadata") or {}).get("size")
            except Exception: pass
    return TAILLE.get(chemin)


def memo(genre, chemin, calcul):
    """résultat gardé tant que le fichier garde la même taille ; sinon on relit"""
    s, k = taille(chemin), genre + "|" + chemin
    o = CACHE.get(k)
    if s is not None and o and o.get("s") == s: return o.get("r")
    r = calcul()
    if s is not None: CACHE[k] = {"s": s, "r": r}
    return r


def recap_devis(t):
    """TVA par taux et conditions de règlement du récapitulatif du devis (échéancier client, Steven 26/12/2026) :
    {"tva": [[taux, ht, tva], …], "regl": "40 % à la commande, le solde…"} ; None si le HT ne se retrouve pas (jamais deviné)"""
    t = t.replace("\xa0", " ").replace("\u202f", " ")
    ht, M = total_devis(t), r"(-?\d[\d ]*,\d\d)"
    if ht is None: return None
    B = [(float(a.replace(",", ".")) / 100, nombre(m)) for a, m in re.findall(r"Total TVA\s*\d+\s*\(\s*([\d.,]+)\s*%?\s*\)\s*=\s*" + M, t)]
    B = [(a, m) for a, m in B if m and a]
    L = [[a, round(m / a, 2), m] for a, m in B]
    if len(L) == 1: L[0][1] = ht if abs(L[0][1] - ht) <= max(2, abs(ht) * .001) else L[0][1]
    ecart = round(ht - sum(x[1] for x in L), 2)
    if not L:
        ttc = re.findall(M + r"\s*€?\s*Total TTC|Total TTC\s*:?\s*" + M, t)
        if not ttc or abs(nombre(ttc[-1][0] or ttc[-1][1]) - ht) > 1: return None
        L = [[0, ht, 0]]
    elif abs(ecart) > max(2, abs(ht) * .001): return None
    elif ecart: L[-1][1] = round(L[-1][1] + ecart, 2)
    m = re.findall(r"R[ée]glement\s*:\s*([\s\S]{0,130})", t)
    regl = re.split(r"Acompte demand|Montant HT|Total TVA", m[-1])[0] if m else ""
    return {"tva": L, "regl": " ".join(regl.split())}


def devis_ht(chemin):
    def calc():
        try: t = texte(chemin)
        except Exception: return None
        try: CACHE["recap|" + chemin] = {"s": taille(chemin), "r": recap_devis(t)}
        except Exception: pass
        return total_devis(t)
    return memo("devis", chemin, calc)


def recap_vente(ids, vente):
    """récapitulatif de tous les devis du chantier, s'ils se lisent tous (sans rien télécharger de plus)"""
    R = [(CACHE.get("recap|" + i) or {}).get("r") for i in ids]
    if not R or None in R: return {}
    T = {}
    for x in R:
        for a, h, m in x["tva"]: o = T.setdefault(a, [a, 0, 0]); o[1] = round(o[1] + h, 2); o[2] = round(o[2] + m, 2)
    if abs(sum(o[1] for o in T.values()) - vente) > 1: return {}
    gros = max(R, key=lambda x: sum(y[1] for y in x["tva"]))
    return {"tva": sorted(T.values()), "regl": gros["regl"]}


def texte(doc_id):
    b = req("GET", "/storage/v1/object/documents/" + urllib.parse.quote(doc_id), raw=True)
    d = pymupdf.open(stream=b, filetype="pdf")
    return "\n".join(p.get_text() for p in d).replace("\xa0", " ")


def nombre(s):
    s = s.replace(" ", "").replace(" ", "").replace("€", "")
    if "," in s: s = s.replace(".", "").replace(",", ".")
    return float(s)


NUM = r"(-?\d{1,3}(?:[ . ]?\d{3})*(?:,\d{2})|\d+\.\d{2})"


def total_devis(t):
    """« Total HT : » du récapitulatif (le dernier : celui de la fin du devis)"""
    v = re.findall(r"Total HT\s*:\s*\n?\s*" + NUM, t)
    return nombre(v[-1]) if v else None


def lire_arc(chemin):
    return memo("arc", chemin, lambda: lire_arc0(chemin))


def lire_arc0(chemin):
    """montant HT d'un ARC ; « etat » : scan (image sans texte), sansprix (plan, récapitulatif technique), illisible"""
    try: t = texte(chemin)
    except Exception: return {"ht": None, "etat": "illisible"}
    if len(t.strip()) < 20: return {"ht": None, "etat": "scan"}
    v = total_arc(t)
    if v is not None: return {"ht": round(v, 2)}
    return {"ht": None, "etat": "sansprix" if sans_prix(t) else "illisible"}


def ht_du_ttc(t):
    N2 = r"(\d{1,3}(?:[ \u00a0]\d{3})+\.\d{2}|" + NUM[1:]
    lit = lambda x: nombre(x.replace(" ", "").replace("\u00a0", "") if "." in x and "," not in x else x)
    ttc = re.findall(r"(?:Montant\s+)?Total\s+T\.?\s*T\.?\s*C\.?\s*(?:€|EUR)?\s*:?\s*\n?\s*" + N2, t, re.I)
    if not ttc: return None
    T = lit(ttc[-1])
    if T <= 0: return None
    cands = [lit(x) for x in re.findall(N2, t)]
    for v in reversed(cands):          # la dernière ligne qui correspond
        if v > 0 and abs(v * 1.2 - T) < 0.06: return round(v, 2)
    return None


def sans_prix(t):
    """plan, récapitulatif technique : aucun montant ni mention HT / TTC / € -> pas un ARC à chiffrer"""
    return not re.search(r"€|\bEUR\b|\bH\.?T\b|T\.?T\.?C|montant|prix", t, re.I)


def total_arc(t):
    # règle n° 1 (Steven, 02/12/2026, ARC Internorm de Benoist : « base-toi vraiment sur la dernière ligne ») : le montant HT
    # retenu est celui qui, TVA 20 % comprise, donne le Total TTC final ; il tient compte des remises (Internorm : HT
    # 16 281,05, remise 58 %, « Montant intermédiaire » 6 858,89, TTC 8 230,67 -> 6 858,89)
    v = ht_du_ttc(t)
    if v is not None: return v
    v = re.findall(r"TOTAL NET HT\s*(?:\(?EUR\)?|€)?\s*:?\s*\n?\s*" + NUM, t, re.I) or \
        re.findall(r"(?:Total|Montant) H\.?T\.?(?: net)?\s*(?:\(?EUR\)?|€)?\s*:?\s*\n?\s*" + NUM, t, re.I)
    if v: return nombre(v[-1])
    # mise en page en colonnes (ARC Bel'M / CETIH) : « Mt H.T. Net », puis plus bas la liste des montants
    m = re.search(r"(?:Mt|Montant)\s*H\.?\s*T\.?\s*Net", t, re.I)
    if m:
        v = re.findall(NUM, t[m.end():m.end() + 400])
        if v: return nombre(v[0])
    # autres fournisseurs (Steven, 02/12/2026 : « ils devraient être en PDF ») : le total HT est bien dans le PDF, sous un autre nom
    for pat in (r"Valeur totale art\.?\s*HT",            # Roma
                r"Prix total net",                         # Profils Systèmes
                r"Montant ex\.? TVA",                     # vitrages (offerte)
                r"Base taxable(?: \d)?\s*=?",             # Reveau
                r"TOTAL DU DEVIS"):                        # Keller (devis en colonnes : premier montant après)
        m = re.search(pat, t, re.I)
        if m:
            v = [x for x in re.findall(NUM, t[m.end():m.end() + 300]) if nombre(x) > 0]
            if v: return nombre(v[0])
    m = re.search(NUM + r"\s*\n?\s*(?:EUR|€)?\s*\n?\s*TOTAL HT DE VOTRE COMMANDE", t, re.I)   # montant écrit avant le libellé
    if m: return nombre(re.search(NUM, m.group(0)).group(0))
    m = re.search(r"Total Qt[eé]\s*:\s*[\d.,]+\s*\n\s*" + NUM + r"\s*\n\s*EUR", t, re.I)                # ARC profilés (Total Qte, montant, EUR)
    if m: return nombre(m.group(1))
    # colonnes TOTAL H.T / TVA / TTC sans montant en face (Heljy, Atlantem, Flip) : le montant qui × 1,2 donne le TTC,
    # sinon TTC − TVA ; montants « 7 341.26 » (espace et point) acceptés
    N2 = r"(\d{1,3}(?:[ \u00a0]\d{3})+\.\d{2}|" + NUM[1:]
    ttc = re.findall(r"(?:MONTANT\s+)?TOTAL\s+T\.?T\.?C\.?\s*(?:€)?\s*:?\s*" + N2, t, re.I)
    if ttc:
        T = nombre(ttc[-1].replace(" ", "").replace("\u00a0", "") if "." in ttc[-1] and "," not in ttc[-1] else ttc[-1])
        for x in re.findall(N2, t):
            v = nombre(x.replace(" ", "").replace("\u00a0", "") if "." in x and "," not in x else x)
            if v > 0 and abs(v * 1.2 - T) < 0.06: return v
        tva = re.findall(r"(?:MONTANT|Total)\s+TVA[^\n]*\n?\s*" + N2, t, re.I)
        if tva:
            V = nombre(tva[-1].replace(" ", "") if "." in tva[-1] and "," not in tva[-1] else tva[-1])
            if 0 < V < T: return round(T - V, 2)
    if re.search(r"TOTAL\s+H\.?\s*T\.?", t, re.I) and re.search(r"T\.?V\.?A\.?\s*20", t, re.I):
        nums = [nombre(x) for x in re.findall(NUM, t[re.search(r"TOTAL\s+H\.?\s*T\.?", t, re.I).end():][:400])]
        for i in range(len(nums) - 1):
            if nums[i] > 0 and abs(nums[i] * 1.2 - nums[i + 1]) < 0.06: return nums[i]
        for x in nums:
            for y in nums:
                if x > 0 and abs(x * 1.2 - y) < 0.06: return x
    return None


def num_devis(nom):
    m = re.search(r"D\d{9}", nom or "")
    return m.group(0) if m else None


def ls(prefix):
    return [{**x, "chemin": prefix + x["name"]} for x in req("POST", "/storage/v1/object/list/documents", {"prefix": prefix, "limit": 1000}) or []]


def devis_atelier(a, liens):
    """devis client de Christophe le plus récent (comme arc_atelier.py) : ATELIER/DEVIS CLIENT du serveur, sinon document « Devis client »"""
    d = a["data"]; cand = []
    c = (liens.get(d.get("chantier") or "") or {})
    dos = c.get("chemin") or c.get("dossier") or ""
    if dos:
        try:
            for x in ls(f"serveur/{dos}/ATELIER/DEVIS CLIENT/"):
                if x["name"].lower().endswith(".pdf"): cand.append((x.get("updated_at") or "", x["chemin"], x["name"]))
        except Exception: pass
    for doc in d.get("docs") or []:
        if doc.get("type") == "Devis client": cand.append((doc.get("at") or "", doc["id"], doc.get("name") or doc["id"]))
    return sorted(cand)[-1] if cand else None


def ls_tout(prefix, prof=3):
    """fichiers sous prefix, sous-dossiers compris (le stockage liste un niveau à la fois)"""
    out = []
    for x in ls(prefix):
        if x.get("id") is None and prof > 0: out += ls_tout(x["chemin"] + "/", prof - 1)
        elif x.get("id") is not None: out.append(x); TAILLE[x["chemin"]] = (x.get("metadata") or {}).get("size")
    return out


# Matière de l'atelier (Steven, 24/11/2026) : uniquement les pièces du dossier ATELIER/ÉLÉMENTS VALIDÉS… du chantier
# (commandes Technal, accessoires, Foussier, vitrages, offres validées), recopiées par l'iMac dans
# documents/serveur/<dossier>/ATELIER/ELEMENTS VALIDES…/ ; pas les plans, ni les devis (le devis de Christophe est la vente),
# ni les études ou demandes de prix. Un matériau acheté tout fait (K-Line…) est forcément de la pose.
def est_cout(chemin):
    n = chemin.rsplit("/", 1)[-1]; u = chemin.upper()
    if not n.lower().endswith(".pdf") or "PLAN" in u.split("ATELIER/", 1)[-1]: return False
    if re.search(r"^devis|demande|étude|etude|\bPV\b|résumé|resume|fiche", n, re.I): return False
    return True


def atelier(direction, essai, le):
    """Rentabilité séparée pose / atelier (Steven, 24/11/2026) : vente de l'atelier = total HT du devis client de Christophe
    (DEVIS CLIENT, sinon le « Devis … » des ÉLÉMENTS VALIDÉS) ; matière = total des pièces validées du dossier ATELIER.
    Rangé dans direction/atl_<commande> ; une saisie à la main n'est jamais écrasée."""
    try: liens = (json.loads(req("GET", "/storage/v1/object/documents/serveur/_liens.json", raw=True)) or {}).get("chantiers") or {}
    except Exception: liens = {}
    for a in req("GET", "/rest/v1/atelier?select=id,data"):
        d = a["data"]
        if not d.get("chantier"): continue
        c = liens.get(d["chantier"]) or {}; dos = c.get("chemin") or c.get("dossier") or ""
        valides = []
        if dos:
            try: valides = [x for x in ls_tout(f"serveur/{dos}/ATELIER/") if "VALID" in x["chemin"].upper()]
            except Exception: valides = []
        s = devis_atelier(a, liens)
        if not s:
            dv = sorted((x.get("updated_at") or "", x["chemin"], x["name"]) for x in valides if re.match(r"devis", x["name"], re.I) and x["name"].lower().endswith(".pdf") and "vitr" not in x["name"].lower())
            s = dv[-1] if dv else None
        v = None
        if s:
            def calc_atl(p=s[1]):
                try:
                    t = texte(p); m = re.findall(r"Total HT\s*:?\s*\n?\s*([\d\s.,]+)\s*€", t); return nombre(m[-1].strip()) if m else None
                except Exception: return None
            v = memo("atl_devis", s[1], calc_atl)
        mat, lus, illis = 0.0, [], []
        for x in valides:
            if not est_cout(x["chemin"]): continue
            def calc_cout(p=x["chemin"]):
                try: return total_arc(texte(p))
                except Exception: return None
            m = memo("atl_cout", x["chemin"], calc_cout)
            if m is None: illis.append(x["name"])
            else: mat += m; lus.append({"doc": x["name"], "ht": round(m, 2)})
        print(f"atelier {a['id']:<10} {d.get('chantier'):<14} vente {'–' if v is None else f'{v:,.2f}'} ({s[2] if s else 'pas de devis client'})"
              f" · matière {mat:,.2f} ({len(lus)} pièce(s){', illisibles : ' + ', '.join(illis) if illis else ''})")
        old = direction.get("atl_" + a["id"]) or {}
        if essai or old.get("man") or (v is None and not lus): continue
        data = {"kind": "atelier", "chantier": d["chantier"], "le": le}
        if v is not None: data.update({"ht": round(v, 2), "doc": s[2]})
        if lus or illis: data.update({"mat": round(mat, 2), "matDocs": lus, "matIllis": illis})
        req("POST", "/rest/v1/direction", {"id": "atl_" + a["id"], "data": data}, {"Prefer": "resolution=merge-duplicates"})


LIENS = {}


def offre_lisible(dos, cid):
    """dernier devis lisible des dossiers OFFRE MGDS et DEVIS SIGNÉ d'une affaire : (total HT, nom) ou (None, None).
    Ordre : version du numéro de devis (D…a < D…b < D…c), puis date de dépôt, la plus récente d'abord."""
    fichiers = []
    for x in ls(f"serveur/{dos}/"):
        n = x["name"].upper()
        if x.get("id") is None and ("OFFRE" in n or ("DEVIS" in n and "SIGN" in n)):
            try: fichiers += ls_tout(x["chemin"] + "/")
            except Exception: pass
    fichiers = [f for f in fichiers if f["name"].lower().endswith(".pdf")]
    def cle(f):
        m = re.search(cid + r"([a-z]?)", f["name"], re.I)
        return (1 if m else 0, (m.group(1) or "").lower() if m else "", f.get("updated_at") or "")
    for f in sorted(fichiers, key=cle, reverse=True):
        v = devis_ht(f["chemin"])
        if v is not None: return v, f["name"]
    return None, None


def main(essai):
    global LIENS
    try: LIENS = (json.loads(req("GET", "/storage/v1/object/documents/serveur/_liens.json", raw=True)) or {}).get("chantiers") or {}
    except Exception: LIENS = {}
    direction = {r["id"]: r["data"] for r in req("GET", "/rest/v1/direction?select=id,data")}
    le = datetime.date.today().isoformat()
    illis = []   # devis signés scannés (illisibles) : tâche pour Marine (consigne de Steven du 23/11/2026), sans aucun montant
    for r in req("GET", "/rest/v1/chantiers?select=id,data&order=id"):
        docs = r["data"].get("docs") or []
        # devis : un par numéro (la dernière version déposée), additionnés
        par_num = {}
        for d in docs:
            if d.get("type") == "Devis": par_num[num_devis(d.get("name")) or d["id"]] = d
        vente, srcs, rates, lus = 0.0, [], [], []
        for k, d in par_num.items():
            v = devis_ht(d["id"])
            if v is None: rates.append(d.get("name") or k)
            else: vente += v; srcs.append({"doc": d.get("name") or k, "ht": round(v, 2)}); lus.append(d["id"])
        c = LIENS.get(r["id"]) or {}; dos = c.get("chemin") or c.get("dossier") or ""
        # devis signé scanné (illisible) : on lit le dernier devis PDF des dossiers OFFRE MGDS / DEVIS SIGNÉ de l'affaire, recopiés
        # par l'iMac dans documents/serveur/<dossier>/… (Steven, 30/11/2026 : « autant d'alertes ») ; le plus récent qui se lit
        if rates and not srcs and dos:
            v, f = offre_lisible(dos, r["id"])
            if v is not None:
                vente += v; srcs.append({"doc": f + " (lu à la place du devis signé scanné)", "ht": round(v, 2)})
        arcs, vus = [], set()
        for d in docs:
            if d.get("type") != "ARC": continue
            arcs.append({"doc": d.get("name") or d["id"], **lire_arc(d["id"])}); vus.add((d.get("name") or "").lower())
        # ARC du dossier FOURNISSEURS/ARC du serveur (Steven, 24/11/2026 : « les achats, tu dois les retrouver sur les ARC ») :
        # recopiés par l'iMac dans documents/serveur/<dossier>/FOURNISSEURS/ARC/… ; pas les ARC atelier (sans prix, l'atelier est à part)
        if dos:
            try: fichiers = ls_tout(f"serveur/{dos}/FOURNISSEURS/ARC/")
            except Exception: fichiers = []
            for x in fichiers:
                n = x["name"]
                if not n.lower().endswith(".pdf") or n.lower() in vus or n.lower().startswith("arc atelier"): continue
                arcs.append({"doc": n, **lire_arc(x["chemin"])}); vus.add(n.lower())
        print(f"{r['id']:<22} vente {vente:>12,.2f}  ({len(srcs)} devis{', illisible : ' + ', '.join(rates) if rates else ''})"
              f"  ARC {sum(a['ht'] or 0 for a in arcs):>11,.2f} ({len(arcs)})")
        old = direction.get("vente_" + r["id"]) or {}
        if rates and not srcs and not old.get("man"):   # un devis lisible existe déjà : la copie signée scannée ne bloque pas
            illis.append({"chantier": r["id"], "client": r["data"].get("client", ""), "fichiers": rates, "partiel": bool(srcs)})
        if essai: continue
        if srcs and not old.get("man"):
            req("POST", "/rest/v1/direction", {"id": "vente_" + r["id"], "data": {"kind": "vente", "ht": round(vente, 2), "devis": srcs, "illisibles": rates, "le": le, **(recap_vente(lus, vente) if len(lus) == len(srcs) else {})}},
                {"Prefer": "resolution=merge-duplicates"})
        if arcs:
            req("POST", "/rest/v1/direction", {"id": "achat_" + r["id"], "data": {"kind": "arcs", "arcs": arcs, "le": le}},
                {"Prefer": "resolution=merge-duplicates"})


    atelier(direction, essai, le)
    print(len(illis), "chantier(s) avec un devis signé scanné")
    if not essai:
        # liste lue par l'appli (« À faire – Marine ») : reglages devis_illisibles, réécrite à chaque passage
        req("POST", "/rest/v1/reglages", {"id": "devis_illisibles", "data": {"le": datetime.datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ"), "items": illis}},
            {"Prefer": "resolution=merge-duplicates"})


def arc_valides(essai):
    """ARC validés rangés sur le serveur -> lignes ARC cochées (outil/arc_valide.py, Steven 25/11/2026), lancé à chaque passage
    avec la Direction pour que la liste de Yannick ne réclame plus des ARC déjà validés."""
    try:
        code = req("GET", "/storage/v1/object/outil/arc_valide.py", raw=True).decode()
        ns = {"__name__": "arc_valide"}; exec(compile(code, "arc_valide.py", "exec"), ns); ns["main"](essai)
    except Exception as e: print("ARC validés : échec", type(e).__name__, e)


def outil(nom, essai):
    """outil annexe rangé dans le stockage « outil », lancé au même passage (arc_valide.py, plans_exe.py)"""
    try:
        code = req("GET", "/storage/v1/object/outil/" + nom, raw=True).decode()
        ns = {"__name__": nom[:-3]}; exec(compile(code, nom, "exec"), ns); ns["main"](essai)
    except Exception as e: print(nom, ": échec", type(e).__name__, e)


if __name__ == "__main__":
    charge_cache()
    main(len(sys.argv) > 1 and sys.argv[1] == "essai")
    garde_cache()
    arc_valides(len(sys.argv) > 1 and sys.argv[1] == "essai")
    outil("plans_exe.py", len(sys.argv) > 1 and sys.argv[1] == "essai")   # plans d'exé -> conditionnement (25/11/2026)
