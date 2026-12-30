// ---------- Bouton « Aide » et journal des erreurs (Steven, 26/12/2026) ----------
// Chargé en premier, dans les deux pages (index.html, poseurs.html). Table aide_messages (outil/aide.sql) ; Claude lit et répond avec
// outil/surveillant.py. Une panne ici ne doit jamais gêner l'appli : tout est protégé, et sans la table le bouton explique quand même l'écran.
(()=>{
const EMB=document.documentElement.classList.contains("embed")||/[?&]embed=1/.test(location.search),POS=/poseurs\.html/.test(location.pathname);
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),Q=(s,r=document)=>r.querySelector(s),vis=e=>e&&!e.hidden;
const sb=()=>window.sbClient||null;let moi=null,prof=null;
async function qui(){if(moi)return moi;const c=sb();if(!c)return null;try{const{data}=await c.auth.getSession();moi=data&&data.session&&data.session.user.id||null}catch(_){}return moi}
async function profil(){if(window.mgdsProfil)return mgdsProfil;if(prof)return prof;const m=await qui();if(!m)return{};try{const{data}=await sb().from("profils").select("nom,role,identifiant").eq("id",m).maybeSingle();prof=data}catch(_){}return prof||{}}
const appareil=()=>{const u=navigator.userAgent,o=/iPhone/.test(u)?"iPhone":/iPad/.test(u)||/Macintosh/.test(u)&&navigator.maxTouchPoints>1?"iPad":/Android/.test(u)?"Android":/Windows/.test(u)?"Windows":/Mac/.test(u)?"Mac":"autre",n=/Edg\//.test(u)?"Edge":/Firefox/.test(u)?"Firefox":/CriOS|Chrome/.test(u)?"Chrome":"Safari";return`${o} · ${n} · ${innerWidth}×${innerHeight}`};

// ---- écran affiché ----
const LAB={accueil:"Accueil",chantiers:"Chantiers",sav:"SAV",chiffrage:"Chiffrage",planning:"Planning",stock:"Stock",atelier:"Atelier",heures:"Mes heures",direction:"Direction",reglages:"Réglages",stockphoto:"Stock",gplanning:"Planning",gheures:"Heures",gphotos:"Photos",fiche:"Fiche du chantier",document:"Document ouvert"};
function ecran(){if(vis(Q("#viewer")))return"document";const s=Q("#sheet");if(vis(s)&&s.innerHTML)return"fiche";const b=Q(POS?'#tabs [aria-pressed="true"]':'#tabs [aria-selected="true"]');return b&&b.dataset.tab||(POS?"planning":"accueil")}
function detail(){const o=[],p=(s)=>{const b=Q(s);if(b&&b.offsetParent)o.push(b.textContent.trim().slice(0,40))};const e=ecran();
  if(e==="document"){const n=Q("#vname");if(n)o.push(n.textContent.trim().slice(0,50))}else if(e==="fiche")p('[data-shtab][aria-selected="true"]');else if(e==="stock")p('[data-stksub][aria-selected="true"]');else if(e==="direction"){p(".dtop .on,.dtop [aria-pressed=true]");const v=Q("[data-trvue].on,[data-trvue][aria-pressed=true]");if(v)o.push(v.textContent.trim().slice(0,30))}return[LAB[e]||e,...o].join(" › ")}

// ---- explications, écran par écran ; [rôles] = seulement pour eux ----
const AIDE={
 accueil:["Ce qui vous attend aujourd'hui.",["Les tâches à faire sont en haut. Elles disparaissent quand c'est fait.","Le champ « Rechercher un client partout » trouve un client dans les chantiers, les devis, l'atelier et le SAV."]],
 chantiers:["Tous les chantiers en cours.",["Cherchez un client ou un n° de devis, puis touchez le chantier pour ouvrir sa fiche.","Vert : fait. Orange : en retard. Rouge : bloqué. Case encadrée : étape en cours.","Le menu « Trier » met en premier la pose la plus proche, ou les retards."]],
 fiche:["Tout ce qui concerne ce chantier.",POS?["L'adresse, les documents et les photos du chantier sont ici.","Touchez une fiche pour l'ouvrir et la remplir.","Le bouton « Retour » revient au planning."]:["Les onglets du haut : Résumé, Suivi (étapes et dates), Fiches, Documents, Planning et heures, Chiffrage.","Une étape cochée garde la date et le nom de la personne.","Un document s'ouvre en le touchant."]],
 document:["Lire ou remplir un document.",["Touchez « Remplir », écrivez dans les cases, puis « Enregistrer ».","« Case vide suivante » vous emmène à la prochaine case à remplir.","Sans « Enregistrer », rien n'est gardé."]],
 sav:["Les dépannages après chantier.",["Décrivez le problème en écrivant ou en dictant : le texte est remis au propre par Claude au passage suivant.","Les fins de chantier notées à la réception arrivent ici aussi.","Fins de chantier : le bouton « Dossier de fin de travaux » prépare le PDF à remettre avec la facture (ouvrages posés, entretien, garanties). Vérifiez la liste, puis rangez-le dans le chantier.","Contrats d'entretien (bureau) : ajoutez un client, cochez ceux à visiter ensemble, l'appli partage les frais de route et prépare le contrat."]],
 chiffrage:["Préparer un devis.",["La fiche de rendez-vous garde ce que le client a dit : on peut écrire ou dicter.","Le dossier client est un PDF à ouvrir et relire avant de l'envoyer."]],
 planning:["Qui travaille où, et quand.",["Les flèches changent de semaine.",["editeur","Marine valide le planning avec le bouton « Valider le planning » : il est repris dans l'appli le vendredi."]]],
 stock:["Les consommables de pose et le stock de l'atelier.",["Choisissez d'abord le stock en haut : pose ou atelier.","« Articles » : ce qu'il reste. « Entrées / sorties » : noter ce qui entre ou sort, à la main ou en photo. « Mouvements » : l'historique.","Une photo est lue par Claude au passage suivant. S'il hésite, il pose une question.",["atelier","Seul Christophe valide les réservations du stock atelier."]]],
 atelier:["Les commandes à fabriquer.",["Touchez une commande pour voir ses fiches et son avancement.","La date de besoin suit la pose prévue du chantier."]],
 heures:["Noter vos heures.",["Choisissez le jour, le chantier, l'heure de début et de fin, et la pause.","Tant que Marine n'a pas validé, vous pouvez corriger. Après, demandez-lui."]],
 direction:["Les chiffres de l'entreprise. Seule la Direction les voit.",["Rentabilité : le résultat de chaque chantier. Trésorerie : l'argent qui entre et qui sort.","Dans Trésorerie, « Prévision » montre aussi ce qui n'est pas encore compté.","Une facture n'est jamais marquée payée toute seule : l'appli propose, Marine confirme."]],
 reglages:["Les chiffres utilisés dans les calculs.",["Un changement ici modifie les calculs de toute l'appli."]],
 stockphoto:["Dire ce que vous prenez au stock.",["1. Choisissez le chantier. 2. Touchez « Sortie du stock » quand vous emportez, « Retour au stock » quand vous rapportez. 3. Prenez la photo.","Montrez bien l'étiquette et la quantité.","Vous pouvez aussi écrire ce que vous prenez : « 4 silicones blanc, 2 mousses »."]],
 gphotos:["Les photos prises par les équipes.",["Touchez une photo pour l'agrandir."]],gheures:["Les heures des équipes.",["Une ligne validée ne peut plus être changée par la personne."]]};
AIDE.gplanning=AIDE.planning;if(POS)AIDE.planning=["Vos chantiers de la semaine.",["Les flèches changent de semaine.","Touchez un chantier pour voir l'adresse, les fiches et les photos."]];

// ---- journal des erreurs : une même erreur n'est envoyée qu'une fois par ouverture, 10 au plus ----
const vues=new Set(),file=[];let occupe=false;
const BRUIT=/ResizeObserver|^Script error|Failed to fetch|Load failed|NetworkError|network error|AbortError|aborted|Lock .*(stolen|broken)|chrome-extension|moz-extension|safari-(web-)?extension|play\(\) request/i;
function noter(genre,msg,pile){try{msg=String(msg||"").slice(0,400);if(!msg||navigator.onLine===false||BRUIT.test(msg)||BRUIT.test(pile||"")||vues.size>=10)return;const ou=detail().split(" › ")[0],cle=(genre+"|"+ou+"|"+msg.replace(/\d+/g,"#")).slice(0,200);if(vues.has(cle))return;vues.add(cle);
  file.push([cle,detail(),appareil(),genre+" : "+msg+(pile?"\n"+String(pile).split("\n").slice(0,4).join("\n").slice(0,900):"")]);vider()}catch(_){}}
async function vider(){if(occupe||!file.length)return;occupe=true;try{if(await qui())while(file.length){const f=file.shift();await sb().rpc("aide_erreur",{p_cle:f[0],p_ecran:f[1],p_appareil:f[2],p_texte:f[3]})}}catch(_){}occupe=false}
window.addEventListener("error",e=>{if(e.target&&e.target.tagName==="SCRIPT"){const s=e.target.src||"";if(s.startsWith(location.origin))noter("fichier absent",s.split("/").pop());return}if(e.message)noter("erreur",e.message,e.error&&e.error.stack||`${e.filename||""}:${e.lineno||0}`)},true);
window.addEventListener("unhandledrejection",e=>{const r=e.reason;noter("erreur",r&&(r.message||r.details)||r,r&&r.stack)});
window.aideErreur=(m,p)=>noter("fiche indisponible",m,p);

// ---- gros texte : gardé sur l'appareil ; jamais sur les documents, les signatures ni le tableur (les positions seraient fausses) ----
const GROS="mgds.gros",gros=()=>{try{return localStorage.getItem(GROS)==="1"}catch(_){return false}},appGros=()=>document.documentElement.classList.toggle("gros",gros());
appGros();window.addEventListener("storage",e=>{if(e.key===GROS)appGros()});
const css=document.createElement("style");css.textContent=`
.aidb{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:35;min-width:48px;height:48px;padding:0 16px;border-radius:24px;border:0;background:var(--accent,#1F5F8B);color:var(--accent-ink,#fff);font:700 16px var(--f-body,Arial),sans-serif;box-shadow:0 3px 12px rgba(0,0,0,.28);cursor:pointer}
.aidb.pos{z-index:45}@media(max-width:760px){.aidb{left:auto;right:10px;bottom:calc(82px + env(safe-area-inset-bottom,0px));min-width:0;width:48px;padding:0;font-size:14px}}.aidb i{position:absolute;right:-2px;top:-2px;width:16px;height:16px;border-radius:50%;background:var(--s-rouge,#CC4141);border:2px solid #fff}
.aidp{position:fixed;inset:0;z-index:210;background:rgba(15,20,25,.45);display:flex;align-items:flex-end;justify-content:center}
.aidp>div{background:var(--surface,#fff);color:var(--ink,#2E3438);width:min(560px,100%);max-height:88vh;max-height:88dvh;overflow:auto;border-radius:18px 18px 0 0;padding:18px 18px calc(22px + env(safe-area-inset-bottom,0px));font:17px/1.5 var(--f-body,Arial),sans-serif;box-sizing:border-box}
@media(min-width:760px){.aidp{align-items:center}.aidp>div{border-radius:18px}}
.aidp h2{margin:0;font-size:22px}.aidp h3{margin:20px 0 6px;font-size:17px}.aidp ul{margin:8px 0;padding-left:20px}.aidp li{margin:6px 0}.aidh{display:flex;justify-content:space-between;align-items:center;gap:10px}
.aidp button{font:600 17px inherit;font-family:inherit;min-height:50px;border-radius:12px;border:1px solid var(--line,#D3D8DC);background:var(--surface,#fff);color:inherit;padding:10px 16px;cursor:pointer}.aidp button.p{background:var(--accent,#1F5F8B);color:var(--accent-ink,#fff);border-color:transparent}.aidp button:disabled{opacity:.5}
.aidr{display:flex;gap:10px;flex-wrap:wrap}.aidr button{flex:1 1 150px}.aidp textarea{width:100%;box-sizing:border-box;min-height:120px;font:17px/1.45 inherit;font-family:inherit;padding:12px;border-radius:12px;border:1px solid var(--line,#D3D8DC);background:var(--bg,#fff);color:inherit;margin:8px 0}
.aidm{border-top:1px solid var(--line,#D3D8DC);padding:10px 0}.aidm small,.aidp .s{color:var(--muted,#5F6A73);font-size:15px}.aidm .rep{background:var(--sunk,#E3E6E8);border-radius:10px;padding:8px 12px;margin-top:6px;white-space:pre-wrap;overflow-wrap:anywhere}.aidm p{margin:2px 0;white-space:pre-wrap;overflow-wrap:anywhere}
.aidsw{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:16px;padding-top:12px;border-top:1px solid var(--line,#D3D8DC)}
html.gros .wrap>:not(.tabs):not(#tab-direction):not(#tab-planning):not(#tab-heures),html.gros #sheet>*{zoom:1.18}html.gros .btn,html.gros .chip,html.gros .tabs button{min-height:48px}html.gros .aidp>div{font-size:20px}
@media print{.aidb,.aidp{display:none!important}}`;document.head.appendChild(css);
if(EMB)return;

// ---- bouton et panneau ----
let B=null,P=null,mode="",non=0,rec=null;
function bouton(){if(B||!document.body)return;B=document.createElement("button");B.type="button";B.className="aidb"+(POS?" pos":"");B.setAttribute("aria-label","Aide et mon compte");B.innerHTML="Aide";B.onclick=()=>ouvrir();document.body.appendChild(B)}
const pastille=()=>{if(B)B.innerHTML="Aide"+(non?'<i title="Réponse reçue"></i>':"")};
function fermer(){if(rec)try{rec.stop()}catch(_){}rec=null;if(P)P.remove();P=null;mode="";if(B)B.focus()}
async function ouvrir(){fermer();const e=ecran(),d=detail(),pr=await profil(),a=AIDE[e]||["",[]],L=a[1].filter(x=>typeof x==="string"||x[0]===pr.role).map(x=>typeof x==="string"?x:x[1]);
  P=document.createElement("div");P.className="aidp";P.setAttribute("role","dialog");P.setAttribute("aria-label","Aide");P.dataset.ecran=d;
  P.innerHTML=`<div><div class="aidh"><h2>${E(LAB[e]||"Aide")}</h2><button type="button" data-aid="x">Fermer</button></div><p>${E(a[0])}</p><ul>${L.map(x=>`<li>${E(x)}</li>`).join("")}</ul>
   <div class="aidr"><button type="button" class="p" data-aid="bloque">Je suis bloqué</button><button type="button" data-aid="idee">J'ai une idée</button></div><div id="aidf"></div>
   <div class="aidsw"><span>Texte et boutons plus gros</span><button type="button" data-aid="gros" aria-pressed="${gros()}">${gros()?"Activé":"Désactivé"}</button></div>${window.mgdsCompte?`<div class="aidsw"><span>Connecté : <b>${E(mgdsCompte.nom)}</b></span></div><div class="aidr" style="margin-top:8px"><button type="button" data-aid="mdp">Changer mon mot de passe</button><button type="button" data-aid="sortir">Se déconnecter</button></div>`:""}<div id="aidl"></div></div>`;
  document.body.appendChild(P);Q('[data-aid="x"]',P).focus();liste(pr)}
function form(t){mode=t;const SR=window.SpeechRecognition||window.webkitSpeechRecognition;Q("#aidf",P).innerHTML=`<h3>${t==="bloque"?"Qu'est-ce qui bloque ?":"Quelle est votre idée ?"}</h3><p class="s">L'écran « ${E(P.dataset.ecran)} » est joint tout seul.</p><textarea id="aidt" maxlength="1800" placeholder="${t==="bloque"?"Ex. : je touche Enregistrer et rien ne se passe":"Ex. : il faudrait voir le téléphone du client ici"}"></textarea><div class="aidr">${SR?'<button type="button" data-aid="mic">🎤 Dicter</button>':""}<button type="button" class="p" data-aid="envoi">Envoyer</button></div><p id="aide" class="s" role="status"></p>`;Q("#aidt",P).focus()}
const dit=t=>{const e=P&&Q("#aide",P);if(e)e.textContent=t};
function micro(b){if(rec){rec.stop();return}const SR=window.SpeechRecognition||window.webkitSpeechRecognition,T=Q("#aidt",P);rec=new SR();rec.lang="fr-FR";rec.continuous=true;rec.interimResults=false;b.textContent="⏹ Arrêter";
  rec.onresult=e=>{for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)T.value=(T.value.trim()+" "+e.results[i][0].transcript.trim()).trim()};rec.onerror=e=>{if(e.error!=="no-speech"&&e.error!=="aborted")dit("Le micro ne répond pas : écrivez votre message.")};rec.onend=()=>{rec=null;b.textContent="🎤 Dicter"};try{rec.start()}catch(_){rec=null;b.textContent="🎤 Dicter"}}
async function envoyer(b){const T=Q("#aidt",P),t=T.value.trim();if(!t){dit("Écrivez ou dictez votre message.");return}b.disabled=true;dit("Envoi…");let ko="";try{if(!await qui())ko="connexion";else{const{error}=await sb().from("aide_messages").insert({type:mode,ecran:P.dataset.ecran.slice(0,120),appareil:appareil(),texte:t.slice(0,1900)});if(error)ko=error.message}}catch(_){ko="réseau"}
  if(!P)return;if(ko){b.disabled=false;dit("Pas envoyé. Votre texte est gardé ici : réessayez dans un instant.");return}Q("#aidf",P).innerHTML='<p role="status"><b>Bien reçu, merci.</b> La réponse arrivera ici, avec un point rouge sur le bouton Aide.</p>';liste(await profil())}
const jh=d=>new Date(d).toLocaleString("fr-FR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}),ETAT={nouveau:"reçu, réponse à venir",repondu:"répondu",corrige:"corrigé",vu:"vu"};
async function liste(pr){if(!P||!await qui())return;const st=pr.identifiant==="steven";let L=[],noms={};try{const{data,error}=await sb().from("aide_messages").select("id,type,auteur,ecran,texte,reponse,etat,nb,cree_le,maj_le,lu_le").order("maj_le",{ascending:false}).limit(st?60:15);if(error)return;L=data||[];if(st){const{data:N}=await sb().from("profils").select("id,nom");(N||[]).forEach(n=>noms[n.id]=n.nom)}}catch(_){return}
  if(!P)return;const m=x=>`<div class="aidm"><small>${jh(x.cree_le)} · ${E(x.ecran||"")}${st&&x.auteur!==moi?" · "+E(noms[x.auteur]||"?"):""}${x.nb>1?` · ${x.nb} fois`:""} · <b>${ETAT[x.etat]||""}</b></small><p>${E(x.type==="erreur"?x.texte.split("\n")[0]:x.texte)}</p>${x.reponse?`<div class="rep">${E(x.reponse)}</div>`:""}</div>`;
  const M=L.filter(x=>x.type==="bloque"||x.type==="idee"),R=L.filter(x=>x.type==="erreur"),S=L.find(x=>x.type==="sante");
  Q("#aidl",P).innerHTML=(M.length?`<h3>${st?"Messages de l'équipe":"Mes messages"}</h3>${M.map(m).join("")}`:"")+(st?`${S?`<h3>Santé de l'appli</h3><p class="s">Contrôle du ${jh(S.maj_le)}</p><p style="white-space:pre-wrap">${E(S.texte)}</p>`:""}<details><summary>Erreurs relevées (${R.length})</summary>${R.map(m).join("")||'<p class="s">Aucune.</p>'}</details>`:"");
  const N=M.filter(x=>x.auteur===moi&&x.reponse&&!x.lu_le);for(const x of N)try{await sb().rpc("aide_lu",{p_id:x.id})}catch(_){}non=0;pastille()}
document.addEventListener("click",e=>{if(!P)return;if(e.target===P){const t=Q("#aidt",P);if(!t||!t.value.trim())fermer();return}const b=e.target.closest("[data-aid]");if(!b||!P.contains(b))return;const a=b.dataset.aid;e.stopPropagation();
  if(a==="x")fermer();if(a==="bloque"||a==="idee")form(a);if(a==="mic")micro(b);if(a==="envoi")envoyer(b);if(a==="mdp"){fermer();mgdsCompte.mdp()}if(a==="sortir")mgdsCompte.sortir();if(a==="gros"){try{localStorage.setItem(GROS,gros()?"0":"1")}catch(_){}appGros();b.textContent=gros()?"Activé":"Désactivé";b.setAttribute("aria-pressed",gros())}},true);
document.addEventListener("keydown",e=>{if(P&&e.key==="Escape"){const t=Q("#aidt",P);if(!t||!t.value.trim())fermer()}});
// messages « Enregistrement impossible » : l'équipe les voit passer, le surveillant doit les voir aussi
function guet(){const t=Q("#toast");if(t)new MutationObserver(()=>{const x=t.textContent;if(!t.hidden&&/non enregistr|impossible|échou|droits à installer/i.test(x)&&!/hors ligne|réseau|connexion/i.test(x))noter("refus",x)}).observe(t,{childList:true,characterData:true,subtree:true})}
async function depart(n=0){if(!await qui()){if(n<200)setTimeout(()=>depart(n+1),n<20?1500:6000);return}bouton();vider();try{const{data}=await sb().from("aide_messages").select("id").eq("auteur",moi).not("reponse","is",null).is("lu_le",null).limit(5);non=(data||[]).length;pastille()}catch(_){}}
const pret=()=>{guet();depart()};document.readyState==="loading"?document.addEventListener("DOMContentLoaded",pret):pret();
window.mgdsAide={ecran,detail,ouvrir,noter,AIDE,LAB};
})();
