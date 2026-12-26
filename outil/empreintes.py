"""iMac : empreintes (md5) des PDF et photos des dossiers chantiers du serveur, preuve que l'original y est (Steven, 26/12/2026).
python3 -I empreintes.py <dossier CLIENTS/3. CHANTIERS> <registre.json> <sortie.json>
Lit seulement. Un fichier déjà vu (même taille, même date) n'est pas relu. 140 s au plus, reprend au passage suivant.
La sortie ne contient que des empreintes : ni nom de client, ni chemin."""
import hashlib, json, os, sys, time
racine, reg, sortie = sys.argv[1:4]
t0 = time.time()
if not os.path.isdir(racine): sys.exit("serveur non branché")
try: vu = json.load(open(reg, encoding="utf-8"))
except (OSError, ValueError): vu = {}
L = []
for d, _, fs in os.walk(racine):
    for f in fs:
        if f.startswith(".") or not f.lower().endswith((".pdf", ".jpg", ".jpeg", ".png", ".heic")): continue
        p = os.path.join(d, f)
        try: s = os.stat(p)
        except OSError: continue
        if 0 < s.st_size < 60e6 and s.st_mtime > 1735689600: L.append((("PHOTOS APPLI" in d), s.st_mtime, s.st_size, p))
neuf, reste = {}, 0
for _, m, t, p in sorted(L, reverse=True):
    k = os.path.relpath(p, racine); o = vu.get(k)
    if o and o[0] == t and o[1] == int(m): neuf[k] = o; continue
    if time.time() - t0 > 140: reste += 1; continue
    h = hashlib.md5()
    try:
        with open(p, "rb") as x:
            for b in iter(lambda: x.read(1 << 20), b""): h.update(b)
    except OSError: continue
    neuf[k] = [t, int(m), h.hexdigest()]
json.dump(neuf, open(reg + ".tmp", "w", encoding="utf-8")); os.replace(reg + ".tmp", reg)
json.dump({"maj": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "reste": reste, "md5": sorted({v[2] for v in neuf.values()})}, open(sortie, "w"))
print(len(neuf), "fichiers connus,", reste, "à lire au prochain passage")
