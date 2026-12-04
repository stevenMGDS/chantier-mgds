"""Mise au propre des dictées SAV (Steven, 04/12/2026).

Yannick dicte sur place dans l'onglet SAV de l'appli (data.dictee). À chaque passage (12 h 27 / 18 h 27), Claude relit
les dictées nouvelles ou modifiées et écrit un texte propre (data.propre) : phrases complètes, orthographe, termes du
métier (dormant, ouvrant, rejingot, joint, quincaillerie…), sans rien inventer ni ajouter de montant. La dictée brute
reste telle quelle.

  python3 -I sav_propre.py liste            -> les SAV à mettre au propre (id, client, dictée), en JSON
  python3 -I sav_propre.py ecrit <id> '<texte>'   -> range le texte propre (propre, propre_le)
"""
import datetime, json, sys, urllib.parse, urllib.request

BASE = "https://azgvzgenfykvlkuwevty.supabase.co"
H = {"apikey": "x", "Authorization": "Bearer x", "Content-Type": "application/json"}


def req(m, path, body=None, extra=None):
    r = urllib.request.Request(BASE + path, method=m, headers={**H, **(extra or {})},
                               data=None if body is None else json.dumps(body).encode())
    with urllib.request.urlopen(r, timeout=60) as x:
        t = x.read()
        return json.loads(t) if t else None


def liste():
    out = []
    for r in req("GET", "/rest/v1/sav?select=id,data&order=id") or []:
        d = r["data"] or {}
        dict_ = (d.get("dictee") or "").strip()
        if not dict_: continue
        if d.get("propre") and (d.get("propre_le") or "") >= (d.get("dictee_le") or ""): continue
        out.append({"id": r["id"], "client": d.get("client", ""), "dictee": dict_})
    print(json.dumps(out, ensure_ascii=False, indent=1))
    print(len(out), "dictée(s) à mettre au propre", file=sys.stderr)


def ecrit(id_, texte):
    r = req("GET", "/rest/v1/sav?select=data&id=eq." + urllib.parse.quote(id_))
    if not r: sys.exit("SAV introuvable : " + id_)
    d = r[0]["data"] or {}
    d["propre"] = texte.strip()
    d["propre_le"] = datetime.datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ")
    req("PATCH", "/rest/v1/sav?id=eq." + urllib.parse.quote(id_), {"data": d}, {"Prefer": "return=minimal"})
    print("ok", id_)


if __name__ == "__main__":
    a = sys.argv[1:]
    if a[:1] == ["liste"]: liste()
    elif a[:1] == ["ecrit"] and len(a) == 3: ecrit(a[1], a[2])
    else: print(__doc__)
