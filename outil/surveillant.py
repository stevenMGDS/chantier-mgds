"""Surveillant de l'appli Chantiers MGDS (Steven, 26/12/2026). À lancer par la tâche automatique, avec python3 -I.
  liste                       messages de l'équipe et erreurs à traiter + contrôle de santé (met à jour la ligne « santé »)
  repond <id> '<texte>'       réponse affichée à la personne dans l'appli (français simple, 5 lignes au plus, jamais de prix)
  classe <id> corrige|vu ['<texte>']   erreur corrigée ou sans suite
N'écrit que dans la table aide_messages. Ne corrige aucune donnée de chantier, de stock ou d'heures : il signale. Aucun montant.
Économe : colonnes utiles seulement ; une anomalie déjà signalée n'est pas répétée (marquée « déjà signalé »)."""
import sys, json, re, urllib.request, urllib.parse, urllib.error, datetime as dt
U = "https://azgvzgenfykvlkuwevty.supabase.co"; H = {"apikey": "x", "Authorization": "Bearer x", "Content-Type": "application/json"}
MAINT = dt.datetime.now(dt.timezone.utc); JOUR = MAINT.date()


def rq(m, p, corps=None, **h):
    r = urllib.request.urlopen(urllib.request.Request(U + p, json.dumps(corps).encode() if corps is not None else None, {**H, **h}, method=m), timeout=60)
    t = r.read(); return json.loads(t) if t else None


def tout(p):
    L, n = [], 0
    while True:
        x = rq("GET", f"{p}&limit=1000&offset={n}"); L += x; n += 1000
        if len(x) < 1000: return L


def d(v):
    if isinstance(v, dict): v = v.get("d")
    try: return dt.date.fromisoformat(str(v)[:10])
    except (ValueError, TypeError): return None


def controles():
    """[clé, phrase] : ce qui cloche, sans rien modifier. Chaque contrôle est indépendant : l'échec de l'un est dit, pas caché."""
    A = []
    noms = {}

    def sauvegarde():
        t = urllib.request.urlopen(urllib.request.Request(U + "/storage/v1/object/sauvegardes/DERNIERE-SAUVEGARDE.txt", headers=H), timeout=60).read().decode("utf8", "replace")
        m = re.match(r"\s*(\d{4}-\d\d-\d\d)\s*:\s*(\S+)", t)
        if not m: A.append(["sauv", "Dernière sauvegarde illisible"]); return
        if m[2] != "OK": A.append(["sauv", f"La sauvegarde du {fr(d(m[1]))} n'est pas complète"])
        elif (JOUR - d(m[1])).days > 15: A.append(["sauv", f"Pas de sauvegarde depuis le {fr(d(m[1]))}"])

    def chantiers():
        C = tout("/rest/v1/chantiers?select=id,client:data->>client,steps:data->steps,arch:data->>archive&order=id")
        vus = {}
        for c in C:
            n = c["client"] or c["id"]; noms[c["id"]] = n; s = c["steps"] or {}
            f = lambda k: d(s.get(k))
            if c.get("arch") in ("true", True) or f("paye"): continue
            if not c["client"]: A.append(["nom|" + c["id"], f"Chantier sans nom de client : {c['id']}"])
            if f("livprev") and not f("livre") and (JOUR - f("livprev")).days > 14: A.append(["liv|" + c["id"], f"{n} : livraison prévue le {fr(f('livprev'))}, jamais cochée « livré »"])
            if f("signe") and f("signe") > JOUR: A.append(["sig|" + c["id"], f"{n} : signature datée dans le futur ({fr(f('signe'))})"])
            k = re.sub(r"[^A-Z0-9]", "", n.upper()); vus.setdefault(k, []).append(c["id"])
        for k, L in vus.items():
            if k and len(L) > 1: A.append(["dbl|" + k, f"Client en double : {noms[L[0]]} ({len(L)} fiches)"])

    def planning():
        a, b = JOUR.isoformat(), (JOUR + dt.timedelta(days=60)).isoformat()
        for c in sorted({x["chantier"] for x in tout(f"/rest/v1/planning?select=chantier&jour=gte.{a}&jour=lte.{b}&chantier=not.is.null&order=id")}):
            if noms and c not in noms: A.append(["plan|" + c, f"Planning : chantier inconnu ({c})"])

    def heures():
        a = (JOUR - dt.timedelta(days=21)).isoformat(); T, D = {}, {}
        P = {p["id"]: p["nom"] for p in rq("GET", "/rest/v1/profils?select=id,nom")}
        for h in tout(f"/rest/v1/heures?select=poseur,jour,debut,heures&jour=gte.{a}&order=id"):
            k = (h["poseur"], h["jour"]); T[k] = T.get(k, 0) + float(h["heures"] or 0)
            if h["debut"]: D[k + (h["debut"],)] = D.get(k + (h["debut"],), 0) + 1
            if d(h["jour"]) > JOUR: A.append([f"hfut|{k}", f"Heures notées dans le futur : {P.get(k[0])}, {fr(d(k[1]))}"])
        for k, v in T.items():
            if v > 13: A.append([f"h13|{k}", f"Plus de 13 h le même jour : {P.get(k[0])}, {fr(d(k[1]))}"])
        for k, v in D.items():
            if v > 1: A.append([f"hdbl|{k}", f"Heures en double : {P.get(k[0])}, {fr(d(k[1]))}"])

    def questions():
        lim = (MAINT - dt.timedelta(days=10)).strftime("%Y-%m-%dT%H:%M:%SZ")
        n = len(rq("GET", f"/rest/v1/questions_claude?select=id&statut=eq.ouverte&cree_le=lt.{lim}"))
        if n: A.append(["quest", f"{n} question{'s' if n > 1 else ''} de stock sans réponse depuis plus de 10 jours"])

    for f in (sauvegarde, chantiers, planning, heures, questions):
        try: f()
        except Exception as e: A.append(["ctl|" + f.__name__, f"Contrôle « {f.__name__} » impossible ({type(e).__name__})"])
    return A


def fr(x): return x.strftime("%d/%m/%Y") if x else "?"


def liste():
    S = (rq("GET", "/rest/v1/aide_messages?select=id,appareil,texte&cle=eq.sante") or [None])[0]
    A = controles()
    # les clés déjà signalées sont gardées dans la ligne « santé » elle-même (champ reponse, jamais affiché pour ce type)
    dej = set()
    if S:
        x = rq("GET", f"/rest/v1/aide_messages?select=reponse&id=eq.{S['id']}")[0]["reponse"]
        try: dej = set(json.loads(x or "[]"))
        except ValueError: pass
    txt = "Tout va bien." if not A else "\n".join("• " + a[1] for a in A)
    if len(txt) > 1900: txt = txt[:1850].rsplit("\n", 1)[0] + "\n• … et d'autres"
    rq("POST", "/rest/v1/aide_messages?on_conflict=cle", [{"type": "sante", "cle": "sante", "auteur": None, "ecran": "Santé", "texte": txt, "etat": "vu",
        "reponse": json.dumps([a[0] for a in A], ensure_ascii=False), "maj_le": MAINT.isoformat()}], Prefer="resolution=merge-duplicates")
    M = rq("GET", "/rest/v1/aide_messages?select=*&etat=eq.nouveau&type=in.(bloque,idee,erreur)&order=cree_le&limit=60")
    P = {p["id"]: p for p in rq("GET", "/rest/v1/profils?select=id,nom,role")} if M else {}
    print(f"=== MESSAGES ET ERREURS À TRAITER : {len(M)}")
    for m in M:
        p = P.get(m["auteur"]) or {}
        print(f"\n#{m['id']} {m['type'].upper()} · {p.get('nom', '?')} ({p.get('role', '?')}) · {m['ecran']} · {m['appareil']} · {m['nb']} fois · {m['maj_le'][:16]}\n{m['texte']}")
    N = [a for a in A if a[0] not in dej]
    print(f"\n=== SANTÉ : {len(A)} point(s), dont {len(N)} nouveau(x)")
    for a in N: print("NOUVEAU", a[1])
    print("=== RIEN À FAIRE" if not M and not N else "=== FIN")


def ecrit(i, champs):
    r = rq("PATCH", f"/rest/v1/aide_messages?id=eq.{int(i)}&type=neq.sante", {**champs, "maj_le": MAINT.isoformat()}, Prefer="return=representation")
    print("ok" if r else "REFUSÉ : message introuvable"); return bool(r)


if __name__ == "__main__":
    a = sys.argv[1:]
    try:
        if a[:1] == ["liste"]: liste()
        elif a[:1] == ["repond"] and len(a) == 3 and a[2].strip():
            if re.search(r"\d\s*(€|euros?\b|EUR\b)", a[2]): sys.exit("REFUSÉ : jamais de montant dans une réponse")
            ecrit(a[1], {"reponse": a[2].strip()[:1500], "etat": "repondu", "lu_le": None})
        elif a[:1] == ["classe"] and len(a) in (3, 4) and a[2] in ("corrige", "vu"):
            ecrit(a[1], {"etat": a[2], **({"reponse": a[3].strip()[:1500], "lu_le": None} if len(a) == 4 else {})})
        else: print(__doc__)
    except urllib.error.HTTPError as e:
        t = e.read().decode("utf8", "replace")[:200]
        sys.exit("ARRÊT : la table aide_messages n'existe pas encore (outil/aide.sql à passer dans Supabase)" if "PGRST205" in t or "42P01" in t else f"ARRÊT : {e.code} {t}")
