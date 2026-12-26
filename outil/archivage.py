"""Archivage automatique (Steven, 26/12/2026 : « pas besoin de validation pour la suppression ») : l'original reste sur le serveur,
l'appli ne garde que l'utile.
  python3 -I archivage.py essai   dit ce qui serait fait, n'écrit rien
  python3 -I archivage.py         le fait
Preuve exigée pour chaque fichier : la même empreinte (md5) dans documents/serveur/_empreintes.json, faite par l'iMac sur le serveur
depuis moins de 4 jours (empreintes.py). Sans preuve, le fichier n'est pas touché. L'empreinte côté Supabase vient de la liste du
stockage : rien n'est téléchargé pour comparer.
1. Photos de plus de 500 Ko : remplacées à la même adresse par une version de 1600 px (jamais une photo de consommables pas encore
   relevée). La toute première sert de témoin : les autres attendent que l'iMac confirme, après une synchronisation, que son
   original est toujours sur le serveur.
2. Copies de transit (vers-serveur-fait/) de plus de 14 jours : supprimées.
3. Documents de plus de 30 jours que plus rien ne cite dans l'appli (chantier passé dans Z.TERMINÉS, donc retiré) : supprimés.
   Jamais chiffrage/, atelier/, poseurs/, claude/, ni compta, ni le dossier serveur/ d'un chantier encore dans l'appli."""
import datetime, io, json, re, sys, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

BASE, H = "https://azgvzgenfykvlkuwevty.supabase.co", {"apikey": "x", "Authorization": "Bearer x"}
ESSAI = sys.argv[1:2] == ["essai"]
GROS, MAX_PHOTOS, MEM = 500_000, 60, "cache/archivage.json"
now = datetime.datetime.now(datetime.timezone.utc)
q = urllib.parse.quote


def req(method, path, body=None, ct="application/json", extra=None):
    data = body if isinstance(body, (bytes, type(None))) else json.dumps(body).encode()
    with urllib.request.urlopen(urllib.request.Request(BASE + path, data, {**H, "Content-Type": ct, **(extra or {})}, method=method), timeout=60) as r: return r.read()


def lire(bucket, chemin, defaut=None):
    try: return json.loads(req("GET", f"/storage/v1/object/{bucket}/{q(chemin)}"))
    except urllib.error.HTTPError as e:
        if e.code in (400, 404) and defaut is not None: return defaut
        raise


def liste(bucket, pre=""):
    out, off = [], 0
    while True:
        L = json.loads(req("POST", f"/storage/v1/object/list/{bucket}", {"prefix": pre, "limit": 1000, "offset": off, "sortBy": {"column": "name", "order": "asc"}}))
        for x in L:
            if x.get("id") is None: out += liste(bucket, pre + x["name"] + "/")
            else:
                m = x.get("metadata") or {}
                out.append({"p": pre + x["name"], "s": m.get("size") or 0, "e": (m.get("eTag") or "").strip('"'), "le": date(x["created_at"])})
        if len(L) < 1000: return out
        off += 1000


def date(s): return datetime.datetime.fromisoformat(re.sub(r"\.\d+", "", s).replace("Z", "+00:00"))
def age(d): return (now - d).total_seconds() / 86400


def table(t):
    out, off = [], 0
    while True:
        L = json.loads(req("GET", f"/rest/v1/{t}?select=*&limit=1000&offset={off}")); out.append(json.dumps(L, ensure_ascii=False))
        if len(L) < 1000: return "\n".join(out)
        off += 1000


def reduite(b):
    from PIL import Image, ImageOps
    im = ImageOps.exif_transpose(Image.open(io.BytesIO(b))).convert("RGB"); im.thumbnail((1600, 1600))
    for qual in (80, 70, 60):
        o = io.BytesIO(); im.save(o, "JPEG", quality=qual, optimize=True)
        if o.tell() < GROS: break
    return o.getvalue()


def main():
    emp = lire("documents", "serveur/_empreintes.json", {})
    if not emp.get("maj") or age(date(emp["maj"])) > 4: return print("Pas d'empreintes récentes du serveur (iMac éteint ?) : rien touché.")
    prouve, mem = set(emp["md5"]), lire("outil", MEM, {"photos": {}, "temoin": None})
    T = mem.get("temoin"); bilan = {"photos": 0, "docs": 0, "octets": 0}
    if T and not T.get("ok") and date(emp["maj"]) > date(T["le"]):
        if T["md5"] not in prouve: return print("ARRÊT : l'original de la photo témoin n'est plus sur le serveur après la synchronisation. Rien d'autre touché, à voir avec Claude.")
        T["ok"] = True

    def garde_mem():
        if not ESSAI: req("POST", f"/storage/v1/object/outil/{MEM}", mem, extra={"x-upsert": "true"})
    # 1. photos
    lignes = {r["chemin"]: r for r in json.loads(req("GET", "/rest/v1/photos?select=chemin,categorie,traite&limit=10000"))}
    A = [x for x in liste("photos") if x["s"] > GROS and x["p"] in lignes and x["e"] in prouve and x["p"] not in mem["photos"]
         and (lignes[x["p"]]["categorie"] in ("avant", "fin") or lignes[x["p"]]["traite"])]
    A = A[:MAX_PHOTOS] if T and T.get("ok") else [] if T else A[:1]
    for x in A:
        if ESSAI: print("photo à alléger", round(x["s"] / 1e6, 1), "Mo"); continue
        n = reduite(req("GET", f"/storage/v1/object/photos/{q(x['p'])}"))
        if len(n) < x["s"] * .8:
            if not mem.get("temoin"):
                mem["temoin"] = {"md5": x["e"], "le": now.isoformat(timespec="seconds")}; garde_mem()
            req("POST", f"/storage/v1/object/photos/{q(x['p'])}", n, "image/jpeg", {"x-upsert": "true", "cache-control": "max-age=31536000"})
            bilan["photos"] += 1; bilan["octets"] += x["s"] - len(n)
        mem["photos"][x["p"]] = x["e"]
    garde_mem()
    # 2 et 3. documents : une table illisible arrête tout (on ne supprime jamais sans savoir ce que l'appli cite)
    tables = [t for t in json.loads(req("GET", "/rest/v1/"))["definitions"]]
    if "chantiers" not in tables: return print("ARRÊT : tables illisibles.")
    with ThreadPoolExecutor(6) as ex: cite = "\n".join(ex.map(table, tables))
    liens = lire("documents", "serveur/_liens.json").get("chantiers") or {}
    if not liens: return print("ARRÊT : _liens.json vide.")
    actifs = {c.get(k) for c in liens.values() for k in ("dossier", "chemin")}

    def suppr(x):
        p, top = x["p"], x["p"].split("/")[0]
        if x["e"] not in prouve or p.startswith("serveur/_"): return False
        if top == "vers-serveur-fait": return age(x["le"]) > 14
        if age(x["le"]) <= 30 or p in cite or p.split("/")[-1] in cite: return False
        if top == "serveur": return p.count("/") > 1 and p.split("/")[1] not in actifs and p.split("/")[1] not in cite
        return top == "app" or "/" not in p
    D = [x for x in liste("documents") if suppr(x)]
    if ESSAI: print(len(D), "documents à retirer,", round(sum(x["s"] for x in D) / 1e6, 1), "Mo")
    else:
        for i in range(0, len(D), 100): req("DELETE", "/storage/v1/object/documents", {"prefixes": [x["p"] for x in D[i:i + 100]]})
        bilan["docs"] = len(D); bilan["octets"] += sum(x["s"] for x in D)
        print(f"Archivage : {bilan['photos']} photos allégées, {bilan['docs']} documents retirés, {bilan['octets'] / 1e6:.1f} Mo libérés.")


if __name__ == "__main__": main()
