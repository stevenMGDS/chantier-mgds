"""Fiches remplies dans l'appli -> dossier POSE du chantier sur le serveur (règles de Steven du 13/11/2026).

  python3 -I fiches_pose.py           envoie ce qui a changé
  python3 -I fiches_pose.py essai     montre ce qui serait envoyé, sans rien déposer

Règles :
- une fiche n'est envoyée que remplie dans l'appli (jamais de modèle vierge) ;
- chaque modification remplace le PDF précédent sur le serveur (canal vers-serveur-remplacer/, l'iMac garde l'ancien
  dans _PROCESS CLAUDE/archives-fiches/<date>/) ;
- sauf la fiche de réception de chantier : chaque modification devient un nouveau PDF daté (canal vers-serveur/, sans
  écraser), pour garder la trace des levées de réserves.
Le dossier du chantier vient de serveur/_liens.json, déposé par l'iMac à chaque synchronisation.
Ce qui a déjà été envoyé est noté dans documents/claude/fiches-envoyees.json (empreinte du PDF).
"""
import datetime, gzip, hashlib, json, os, re, sys, tempfile, unicodedata, urllib.parse, urllib.request

BASE = "https://azgvzgenfykvlkuwevty.supabase.co"
H = {"apikey": "x", "Authorization": "Bearer x"}  # l'hôte est authentifié par le proxy de l'environnement
ETAT = "claude/fiches-envoyees.json"
FICHES = {"Préparation", "Métré", "Support", "Réception"}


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
    data = body if isinstance(body, (bytes, type(None))) else json.dumps(body).encode()
    h = {**H, **(extra or {})}
    if body is not None and not isinstance(body, bytes): h["Content-Type"] = "application/json"
    b = _http(method, path, data, h)
    return b if raw else (json.loads(b) if b else None)


def q(p): return urllib.parse.quote(p)
def sans_accents(s): return unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()


def lire(path, defaut):
    try: return json.loads(req("GET", "/storage/v1/object/documents/" + q(path), raw=True))
    except Exception: return defaut


def deposer(path, octets, ctype, ecraser):
    req("POST", "/storage/v1/object/documents/" + q(path), octets, {"Content-Type": ctype, **({"x-upsert": "true"} if ecraser else {})})


def nom_fiche(doc):
    n = re.sub(r"\s*\((remplissable|remplie?)\)\s*", " ", doc.get("name") or doc["type"])
    n = re.sub(r"\.pdf$", "", n, flags=re.I).replace("_", " ")
    return re.sub(r"\s+", " ", sans_accents(n)).strip()


TAILLES = {}


def taille(chemin):
    """taille d'un fichier de documents (son dossier est listé une fois par passage)"""
    d = chemin.rsplit("/", 1)[0] + "/"
    if d not in TAILLES:
        TAILLES[d] = {}
        off = 0
        while True:
            L = req("POST", "/storage/v1/object/list/documents", {"prefix": d, "limit": 1000, "offset": off}) or []
            for x in L:
                if x.get("id") is not None: TAILLES[d][d + x["name"]] = (x.get("metadata") or {}).get("size")
            if len(L) < 1000: break
            off += 1000
    return TAILLES[d].get(chemin)


def main(essai):
    n_maj = [0]
    liens = (lire("serveur/_liens.json", {}) or {}).get("chantiers") or {}
    etat = lire(ETAT, {})
    if not liens: print("serveur/_liens.json introuvable : rien envoyé (la synchronisation de l'iMac le dépose)"); return
    maintenant = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=1)))
    n = 0
    for r in req("GET", "/rest/v1/chantiers?select=id,data&order=id"):
        L = liens.get(r["id"])
        if not L or L.get("termine"): continue
        chemin = sans_accents(L.get("chemin") or L.get("dossier") or "")
        if not chemin: continue
        for doc in r["data"].get("docs") or []:
            if doc.get("type") not in FICHES or not doc.get("rempli") or not str(doc.get("id", "")).startswith(("app/", "poseurs/")): continue  # poseurs/ : PV signés sur téléphone, oubliés jusqu au 31/12/2026
            E = etat.get(doc["id"]) or {}
            # 14/12/2026 (Supabase au-delà de la partie gratuite) : on ne retélécharge plus chaque fiche à chaque passage pour
            # la comparer ; si sa taille n'a pas changé depuis l'envoi et que le dossier est le même, rien à faire
            t = taille(doc["id"])
            if t is not None and E.get("taille") == t and f"/{chemin}/POSE/" in E.get("cible", ""): continue
            pdf = req("GET", "/storage/v1/object/documents/" + q(doc["id"]), raw=True)
            sha = hashlib.sha256(pdf).hexdigest()
            if E.get("sha") == sha and not E.get("taille") and t is not None and not essai: E["taille"] = t; etat[doc["id"]] = E; n_maj[0] += 1
            # déjà envoyé, sauf si le dossier du chantier a changé de nom sur le serveur depuis
            if E.get("sha") == sha and f"/{chemin}/POSE/" in E.get("cible", ""): continue
            base = nom_fiche(doc)
            if doc["type"] == "Réception":   # réception de chantier : une version par modification
                cible = f"vers-serveur/{chemin}/POSE/{base} - {maintenant:%Y-%m-%d %Hh%M}.pdf"
            else:
                cible = f"vers-serveur-remplacer/{chemin}/POSE/{base}.pdf"
            print(("ESSAI " if essai else "") + f"{r['id']} : {doc['type']} -> {cible}")
            if not essai:
                deposer(cible, pdf, "application/pdf", ecraser=cible.startswith("vers-serveur-remplacer/"))
                etat[doc["id"]] = {"sha": sha, "taille": t, "cible": cible, "le": maintenant.isoformat(timespec="minutes"), "chantier": r["id"]}
            n += 1
    if (n or n_maj[0]) and not essai: deposer(ETAT, json.dumps(etat, ensure_ascii=False, indent=1).encode(), "application/json", ecraser=True)
    print(f"{n} fiche(s) {'à envoyer' if essai else 'déposée(s) pour le serveur (copiées au prochain passage de l iMac)'}")


if __name__ == "__main__":
    main(len(sys.argv) > 1 and sys.argv[1] == "essai")
