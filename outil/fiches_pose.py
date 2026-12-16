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
Devis annoté (Steven, 16/12/2026 : « modifie le devis, ne recrée pas un PDF supplémentaire ») : les traits que Yannick
dessine sur le devis depuis le métré tablette (mt.dva) sont écrits pour de bon dans le devis de l'appli (même fichier,
remplacé ; le devis d'origine dans OFFRE MGDS sur le serveur n'est pas touché). Les traits écrits sont notés dans le
devis (dvaFait) : chacun n'est écrit qu'une fois, et le devis n'est téléchargé que s'il y a de nouveaux traits.
"""
import datetime, hashlib, json, re, sys, unicodedata, urllib.parse, urllib.request

BASE = "https://azgvzgenfykvlkuwevty.supabase.co"
H = {"apikey": "x", "Authorization": "Bearer x"}  # l'hôte est authentifié par le proxy de l'environnement
ETAT = "claude/fiches-envoyees.json"
FICHES = {"Préparation", "Métré", "Support", "Réception"}


def req(method, path, body=None, extra=None, raw=False):
    data = body if isinstance(body, (bytes, type(None))) else json.dumps(body).encode()
    h = {**H, **(extra or {})}
    if body is not None and not isinstance(body, bytes): h["Content-Type"] = "application/json"
    with urllib.request.urlopen(urllib.request.Request(BASE + path, data=data, headers=h, method=method)) as r:
        b = r.read()
        return b if raw else (json.loads(b) if b else None)


def q(p): return urllib.parse.quote(p)


def ecrit(cid, f):
    """f(data) -> data modifiée ; réessaie si quelqu'un a écrit entre-temps (colonne version)."""
    for _ in range(6):
        r = req("GET", f"/rest/v1/chantiers?select=data,version&id=eq.{q(cid)}")[0]
        u = req("PATCH", f"/rest/v1/chantiers?id=eq.{q(cid)}&version=eq.{r['version']}", {"data": f(r["data"])}, {"Prefer": "return=representation"})
        if u: return
    print(f"{cid} : devis annoté déposé mais pas noté dans le chantier (conflit d'écriture)")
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


# couleur, épaisseur (pour une page de 700 de large, comme à l'écran) et opacité : les mêmes que DVC dans metre.js
STYLO = {"r": ((0.753, 0.224, 0.169), 2.5, 1), "b": ((0.122, 0.373, 0.749), 2.5, 1), "j": ((1, 0.831, 0), 16, 0.4)}


def cle(t): return t.get("k") or t.get("p", "")


def devis_annote(pdf, ann):
    """copie du devis avec les traits du métré tablette ; ann = {index de page: [{c, p: "x,y x,y ..."}]} en 0..1"""
    import pymupdf
    D = pymupdf.open(stream=pdf, filetype="pdf")
    for k, traits in ann.items():
        if not str(k).isdigit() or int(k) >= len(D): continue
        P = D[int(k)]
        R, M = P.rect, P.derotation_matrix
        for t in traits or []:
            pts = []
            for xy in str(t.get("p", "")).split():
                try: x, y = (float(v) for v in xy.split(","))
                except ValueError: continue
                pts.append(pymupdf.Point(x * R.width, y * R.height) * M)
            if len(pts) < 2: continue
            col, w, op = STYLO.get(t.get("c"), STYLO["r"])
            sh = P.new_shape()
            sh.draw_polyline(pts)
            sh.finish(color=col, width=w * R.width / 700, closePath=False, lineCap=1, lineJoin=1, stroke_opacity=op)
            sh.commit()
    return D.tobytes(garbage=3, deflate=True)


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
        docs = r["data"].get("docs") or []
        for doc in docs:
            dva = (doc.get("mt") or {}).get("dva") or {}
            for did, ann in dva.items():
                dv = next((d for d in docs if d.get("id") == did), None)
                if not dv: continue
                fait = set(dv.get("dvaFait") or [])
                neuf = {k: [t for t in (v or []) if cle(t) not in fait] for k, v in ann.items()}
                neuf = {k: v for k, v in neuf.items() if v}
                if not neuf: continue
                nb = sum(len(v) for v in neuf.values())
                print(("ESSAI " if essai else "") + f"{r['id']} : {nb} trait(s) écrit(s) dans le devis {dv.get('name')}")
                if not essai:
                    pdf = devis_annote(req("GET", "/storage/v1/object/documents/" + q(did), raw=True), neuf)
                    deposer(did, pdf, "application/pdf", ecraser=True)
                    cles = [cle(t) for v in neuf.values() for t in v]
                    def maj(d, did=did, cles=cles, t=len(pdf)):
                        for x in d.get("docs") or []:
                            if x.get("id") == did: x["size"] = t; x["dvaFait"] = list(dict.fromkeys((x.get("dvaFait") or []) + cles))
                        return d
                    ecrit(r["id"], maj)
                n += 1
        for doc in docs:
            if doc.get("type") not in FICHES or not doc.get("rempli") or not str(doc.get("id", "")).startswith("app/"): continue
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
