// ---------- Onglet « Chiffrage » (Steven et Stéphanie, 24/12/2026), étapes 1 et 2 ----------
// Une carte par affaire, du premier rendez-vous à la signature : Fiche, Prix et rentabilité, Devis envoyé, Signé.
// Maquette validée : https://claude.ai/artifact/1fBNX7f6DmCZjuHf2XtDCK (page « Dans l'application »).
// Données : table « devis » existante, aucun SQL. Champs ajoutés dans data :
//   etape   : "fiche" | "prix" | "envoye" (absent sur les anciens devis : déduit, voir chfEtape) ; signé / perdu restent dans etat
//   fiche   : relevé du rendez-vous (chiffrage-fiche.js)
//   src     : "rdv" | "plan" | "fait" ; notes : texte libre ; envoye_le : date d'envoi
//   options : [{g (gamme), achats, ha, montant}] ; opt : n° de l'option retenue
// L'option retenue est TOUJOURS recopiée dans data.achats / ha / montant : Charge, Direction, chiffrage.py et la fiche du
// chantier continuent de lire ces trois champs sans rien changer. Pour elle, ce sont eux qui font foi (chfOpts).
// Calculs : ceux de l'appli (dvMj, dvPrixMin, dvJT, rtObj), rien n'est recalculé autrement ici.
// Utilise index.html : PLN, plLoad, plW, plEur, plNf, dvVue, dvBr, dvMaj, dvSave, dvKeep, dvDep, dvChif, dvMois, dvRow, dvCalcHtml…
const CHF={open:null,sub:"prix",form:null};
const CHF_COL=[["fiche","Fiche"],["prix","Prix et rentabilité"],["envoye","Devis envoyé"],["signe","Signé"]];
const CHF_GAM=["Technal Soléal","Technal Luméal","K-Line","Internorm KF 310","Internorm KF 410","Internorm KF 510","Internorm HF 510","Keller minimal windows","Univ'R"];
const CHF_SRC={rdv:"rendez-vous",plan:"sur plan",fait:"devis repris"};
document.head.insertAdjacentHTML("beforeend",`<style>
.tabs [data-tab="chiffrage"]{--ic:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='5' y='3' width='14' height='18' rx='2'/%3E%3Cpath d='M8.5 7.5h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01'/%3E%3C/svg%3E")}
.chfh{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 14px}.chfh h2{margin:0 6px 0 0;font:700 22px var(--f-display)}.chfh .esp{flex:1 1 20px}.chfh .btn{min-height:40px}
.chfk{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;align-items:start}
.chfc{background:var(--sunk);border-radius:12px;padding:12px 10px;display:grid;gap:8px;min-width:0}.chfc h3{margin:0 4px;display:flex;justify-content:space-between;gap:8px;font:600 15px var(--f-body);color:var(--ink);text-transform:none;letter-spacing:0}.chfc h3 span{color:var(--muted);font-weight:500}
.chfa{display:grid;gap:4px;justify-items:start;text-align:left;width:100%;box-sizing:border-box;font:15px var(--f-body);color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:11px 12px;cursor:pointer;min-width:0}.chfa:hover{border-color:var(--accent)}
.chfa b{font-size:16px;overflow-wrap:anywhere}.chfa .sub{font-size:13.5px}.chfa .px{font-weight:600}
.chfp{font-size:13.5px;font-weight:600;border-radius:6px;padding:3px 8px;background:var(--sunk)}.chfp.ok{background:rgba(47,125,74,.14);color:var(--s-vert)}.chfp.o{background:rgba(224,138,82,.16);color:var(--s-orange)}.chfp.r{background:rgba(192,57,43,.12);color:var(--s-rouge)}
:root:not([data-theme="dark"]) .chfp.ok,:root:not([data-theme="dark"]) .chft.ok{color:#1f7a36}:root:not([data-theme="dark"]) .chfp.o,:root:not([data-theme="dark"]) .chft.o{color:#9a4a12}:root:not([data-theme="dark"]) .chfp.r,:root:not([data-theme="dark"]) .chft.r{color:#b3261e}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .chfp.ok,:root:not([data-theme="light"]) .chft.ok{color:#7cc895}:root:not([data-theme="light"]) .chfp.o,:root:not([data-theme="light"]) .chft.o{color:#f0b07e}:root:not([data-theme="light"]) .chfp.r,:root:not([data-theme="light"]) .chft.r{color:#f29a92}}
.chfw{display:grid;gap:12px;max-width:1080px}.chfb{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:14px 16px;display:grid;gap:12px;min-width:0;align-content:start}.chfb h3{margin:0;font:600 16px var(--f-body);text-transform:none;letter-spacing:0;color:var(--ink)}
.chfos{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:12px}.chfo{border-width:2px;align-content:start}.chfo.on{border-color:var(--accent)}
.chfot{display:flex;gap:10px;align-items:start;justify-content:space-between}.chfot label{flex:1}
#tab-chiffrage .dvfl input,#tab-chiffrage .dvfl select,#tab-chiffrage textarea{font:16px var(--f-body);padding:9px 10px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--ink);width:100%;box-sizing:border-box;min-width:0}
#tab-chiffrage .dvfl{font-size:13px!important}#tab-chiffrage .chfw .dvf{grid-template-columns:repeat(auto-fill,minmax(min(100%,190px),1fr))}#tab-chiffrage .chfo .dvf{grid-template-columns:repeat(auto-fit,minmax(130px,1fr))}#tab-chiffrage .chfw .dvmet{grid-column:span 2}#tab-chiffrage .dvmjbox b{font-size:21px}#tab-chiffrage .dvmjbox span{font-size:12.5px}
.chfbar{position:relative;height:34px;border-radius:8px;background:var(--sunk);display:flex;overflow:hidden;font:600 13px/34px var(--f-body);color:#fff}.chfbar i{font-style:normal;padding-left:8px;box-sizing:border-box;white-space:nowrap;overflow:hidden}.chfbar .a{background:#5f728c}.chfbar .ok{background:#1f7a36}.chfbar .o{background:#9a4a12}.chfbar .r{background:#b3261e}.chfbar u{position:absolute;top:0;bottom:0;width:3px;background:var(--ink)}
.chft{font-weight:600}.chfch{background:var(--pose-bg);border-radius:12px;padding:12px 16px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between}
.chfl{display:grid;grid-template-columns:minmax(150px,2fr) minmax(90px,1fr) minmax(120px,1.4fr) minmax(90px,1fr) auto auto;gap:6px 12px;align-items:center;border-top:1px solid var(--line);padding:9px 0;font-size:14.5px}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) #tab-chiffrage .dvprix.ok,:root:not([data-theme="light"]) #tab-chiffrage .dvprix.ko{color:#1d1d1f}:root:not([data-theme="light"]) #tab-chiffrage .dvprix .sub{color:#4a4a4f}}
@media (max-width:1100px){.chfk{grid-template-columns:repeat(2,minmax(0,1fr))}}@media (max-width:640px){.chfk{grid-template-columns:1fr}.chfl{grid-template-columns:1fr auto}}
.chfs summary{cursor:pointer;font-weight:600;padding:10px 4px;color:var(--accent)}.chfs[open]{display:grid;gap:8px}
</style>`);

const chfEtape=d=>d.etat==="signe"?"signe":d.etat==="perdu"?"perdu":["fiche","prix","envoye"].includes(d.etape)?d.etape:+d.montant&&d.achats!==""&&d.achats!=null?"envoye":"prix";
// options de l'affaire ; pour l'option retenue, achats / heures / montant viennent des champs du devis (capture lue par Claude, saisie)
function chfOpts(d){const L=(Array.isArray(d.options)&&d.options.length?d.options:[{g:""}]).map(o=>({...o})),k=Math.min(Math.max(0,+d.opt||0),L.length-1);
  L[k]={...L[k],achats:d.achats??"",ha:d.ha??"",montant:d.montant??""};return{L,k}}
const chfAvec=(d,o)=>({...d,achats:o.achats,ha:o.ha,montant:o.montant});
const chfEq=d=>Math.max(1,+((d.dep||{}).pers)||2)/2; // marge et objectif par jour de l'équipe réelle, comme la carte de la Charge
const chfW=()=>plW()?"":"disabled";

function chfCarte(d){const e=chfEtape(d),{L,k}=chfOpts(d),mj=dvMj(d),lieu=(d.dep||{}).lieu||"",br=DV_BR.has(d.id);
  const nf=e==="fiche"&&window.fiManque?fiManque(d):null,manque=e==="fiche"?[!lieu&&"lieu",!(+d.jp>0)&&"jours de pose",!L.some(o=>o.g)&&"gamme"].filter(Boolean):[];
  const p=nf?[nf+(nf>1?" informations":" information")+" à préciser","o"]:e==="fiche"?[manque.length?"À préciser : "+manque.join(", "):"Fiche prête",manque.length?"o":"ok"]:mj!=null?[plEur(mj*chfEq(d))+" par jour",dvCls(mj)]:["Marge à calculer","o"];
  return`<button type="button" class="chfa" data-chfopen="${esc(d.id)}"><b>${esc(d.client||"Sans nom")}</b><span class="sub">${esc([lieu,e==="fiche"?CHF_SRC[d.src]||"":L.length>1?L.length+" options":L[k].g].filter(Boolean).join(", "))}</span>${e!=="fiche"&&+d.montant?`<span class="px">${plEur(+d.montant)} HT</span>`:""}<span class="chfp ${p[1]}">${esc(p[0])}</span>${br&&e!=="fiche"?`<span class="sub">Modifications en cours</span>`:""}</button>`}

function chfListe(){const T=[...PLN.devis.keys()].map(id=>({...dvVue(id),id})),G={fiche:[],prix:[],envoye:[],signe:[],perdu:[]};T.forEach(d=>G[chfEtape(d)].push(d));
  const tri=(a,b)=>(a.periode||"9999").localeCompare(b.periode||"9999")||String(a.client||"").localeCompare(String(b.client||""));
  ["fiche","prix","envoye"].forEach(k=>G[k].sort(tri));["signe","perdu"].forEach(k=>G[k].sort((a,b)=>String(b.clos||"").localeCompare(String(a.clos||""))));
  const F=CHF.form,vil=`<datalist id="depVilles">${DEP_V.map(v=>`<option value="${esc(v[0])}">`).join("")}</datalist>`;
  const form=!F||!plW()?"":F==="fait"?`<div class="pldv" style="max-width:860px;margin-bottom:14px">${dvRow(null)}</div>`:
   `<form class="chfb" data-chfnew="${F}" style="max-width:860px;margin-bottom:14px" novalidate><h3>${F==="plan"?"Nouvelle affaire sur plan":"Nouveau rendez-vous client"}</h3><div class="dvf"><label class="dvfl w2"><span>Client, affaire</span><input id="chf-n-client" type="text" autocomplete="off"></label><label class="dvfl"><span>Ville du chantier</span><input id="chf-n-lieu" type="text" list="depVilles"></label><label class="dvfl"><span>Pose souhaitée</span><select id="chf-n-periode">${dvMois("")}</select></label></div><div><button class="btn">Créer l'affaire</button> <button type="button" class="btn ghost" data-chfform="">Annuler</button></div></form>`;
  return`${vil}<div class="chfh"><span class="sub">Une carte par affaire, du premier rendez-vous à la signature</span><span class="esp"></span>${plW()?`<button type="button" class="btn" data-chfform="rdv">Rendez-vous client</button><button type="button" class="btn ghost" data-chfform="plan">Sur plan</button><button type="button" class="btn ghost" data-chfform="fait">Devis déjà fait</button>`:""}</div>
   ${window.fiReprise?fiReprise():""}${form}<div class="chfk">${CHF_COL.map(([k,l])=>{const X=G[k],v=k==="signe"?X.slice(0,8):k==="envoye"?X.slice(0,12):X;return`<section class="chfc"><h3>${l}<span>${X.length}</span></h3>${v.map(chfCarte).join("")||`<p class="sub" style="margin:0 4px">Aucune affaire</p>`}${k==="envoye"&&X.length>v.length?`<details class="chfs"><summary>Voir les ${X.length-v.length} autres</summary>${X.slice(v.length).map(chfCarte).join("")}</details>`:X.length>v.length?`<p class="sub" style="margin:0 4px">Les ${v.length} dernières. Les autres sont dans l'onglet Chantiers.</p>`:""}</section>`}).join("")}</div>
   ${G.perdu.length?`<details class="atldet" style="margin-top:14px"><summary>Devis perdus (${G.perdu.length})</summary><div class="chfk" style="margin-top:8px">${G.perdu.slice(0,24).map(chfCarte).join("")}</div></details>`:""}
   <div class="pldv" style="max-width:860px;margin-top:14px">${dvCalcHtml()}</div>`}

function chfOption(d,o,i,k){const x=chfAvec(d,o),on=i===k,id=esc(d.id),mj=dvMj(x),P=dvPrixMin(x),cls=dvCls(mj),q=chfEq(d),ro=chfW(),m=+o.montant||0,fr0=dvFraisMarge(x),a=(+o.achats||0)+fr0,min=P?P.min:0;
  const lab={achats:"Achats réels HT (€)",ha:"Atelier (heures)",montant:"Prix de vente HT (€)"};
  const ch=f=>`<label class="dvfl ${f==="ha"?"fatl":""}"><span>${lab[f]}</span><input type="number" min="0" step="any" inputmode="decimal" id="chf-${f}-${i}-${id}" value="${esc(o[f]??"")}" ${on?`data-dv="${id}" data-k="${f}"`:`data-chfo="${i}" data-f="${f}"`} ${ro}></label>`;
  const top=Math.max(m,min,1)*1.08,w=n=>Math.max(0,Math.min(100,n/top*100)).toFixed(1)+"%",ec=m-min;
  const bar=P?`<div class="chfbar" role="img" aria-label="Achats ${plEur(a)}, prix ${plEur(m)}, prix minimum ${plEur(min)}"><i class="a" style="width:${w(a)}">Achats${fr0?" et frais":""}</i>${m>a?`<i class="${cls||"r"}" style="width:${w(m-a)}">Marge ${plEur(m-a)}</i>`:""}<u style="left:${w(min)}"></u></div><div>Prix minimum, au trait : <b>${plEur(min)} HT</b></div>`:"";
  const txt=!P?`<div class="sub">Saisissez les achats et les jours de pose : l'appli donne le prix minimum.</div>`:!m?`<div class="sub">Prix de vente à saisir.</div>`:`<div class="chft ${cls}">${ec>=-1?`Le devis passe, ${plEur(Math.max(0,ec))} au-dessus`:`Il manque ${plEur(-ec)} sur le prix`}</div>`;
  return`<section class="chfb chfo ${on?"on":""}"><div class="chfot"><label class="dvfl"><span>Option ${i+1}${on?", retenue":""} : gamme</span><input type="text" list="chfGam" id="chf-g-${i}-${id}" data-chfo="${i}" data-f="g" value="${esc(o.g||"")}" placeholder="à choisir ou à écrire" ${ro}></label>
    <div class="dvmjbox ${cls}"><b>${mj!=null?plEur(mj*q):"—"}</b><span>marge par jour, objectif ${plEur(rtObj().obj*q)}</span></div></div>
   <div class="dvf">${ch("achats")}${ch("ha")}${ch("montant")}</div>${bar}${txt}
   ${plW()?`<div style="display:flex;flex-wrap:wrap;gap:8px">${on?"":`<button type="button" class="btn ghost" data-chfret="${i}">Retenir cette option</button>`}${P&&m<min-1?`<button type="button" class="btn ghost" data-chfmin="${i}">Mettre au prix minimum</button>`:""}${on?"":`<button type="button" class="btn ghost" data-chfsup="${i}">Retirer</button>`}</div>`:""}</section>`}

// prévu et réel d'une affaire signée : mêmes chiffres que Direction (rtData), seulement pour ceux qui y ont accès
function chfReel(d){if(!d.chantier||!jobs.has(d.chantier))return"";const b=`<button type="button" class="btn ghost" data-chfjob="${esc(d.chantier)}">Ouvrir le chantier</button>`;
  if($("tabDir").hidden)return`<section class="chfb"><h3>Prévu et réel</h3><p class="sub" style="margin:0">Le temps prévu et pointé est sur la fiche du chantier.</p><div>${b}</div></section>`;
  if(!dirH.ok){if(!dirH.loading)dirHLoad().then(()=>chfMaj());return`<section class="chfb"><h3>Prévu et réel</h3><p class="sub" style="margin:0">Chargement…</p></section>`}
  const o=rtData().find(x=>x.id===d.chantier);if(!o)return"";const L=(l,p,r,bad)=>`<tr><td>${l}</td><td class="n">${p}</td><td class="n"><b class="chft ${bad==null?"":bad?"o":"ok"}">${r}</b></td></tr>`;
  return`<section class="chfb"><h3>Prévu et réel${o.fin?"":" (chantier en cours)"}</h3><div class="tbl"><table class="dvt"><thead><tr><th></th><th class="n">Prévu</th><th class="n">Réel</th></tr></thead><tbody>
    ${L("Achats HT",o.achP?plEur(o.achP):"–",o.achR?plEur(o.achR):"–",o.achP&&o.achR?o.achR>o.achP*1.02:null)}${L("Pose (journées d'équipe)",o.jPrev?plNf(o.jPrev)+" j":"–",plNf(o.poseH/PL_EQ)+" j",o.jPrev?o.poseH/PL_EQ>o.jPrev:null)}${L("Atelier",o.atlP?plNf(o.atlP)+" h":"–",plNf(o.atlH+o.posAtlH)+" h",o.atlP?o.atlH+o.posAtlH>o.atlP:null)}
    ${o.fin?L("Marge par journée",o.mjPrev!=null?plEur(o.mjPrev):"–",o.mjAct!=null?plEur(o.mjAct):"–",o.mjAct!=null?o.mjAct<rtObj().obj:null):""}</tbody></table></div><p class="sub" style="margin:0">Se met à jour tout seul avec les heures pointées, les ARC et les factures.</p><div>${b}</div></section>`}

function chfAffaire(id){const d={...dvVue(id),id},e=chfEtape(d),{L,k}=chfOpts(d),ro=chfW(),i=esc(id),br=DV_BR.has(id),fiche=CHF.sub==="fiche",q=chfEq(d),O=rtObj(),ouv=e!=="signe"&&e!=="perdu";
  const chance=`<label class="dvfl"><span>Chance</span><select id="chf-chance-${i}" data-dv="${i}" data-k="chance" ${ro}>${Object.entries(DV_CH).map(([a,[l]])=>`<option value="${a}" ${a===(d.chance||"moyenne")?"selected":""}>${l}</option>`).join("")}</select></label>`;
  const periode=`<label class="dvfl"><span>Pose souhaitée</span><select id="chf-periode-${i}" data-dv="${i}" data-k="periode" ${ro}>${dvMois(d.periode||"")}</select></label>`;
  const jp=`<label class="dvfl fpose"><span>Pose sur place (jours)</span><input type="number" min="0" step="any" inputmode="decimal" id="chf-jp-${i}" data-dv="${i}" data-k="jp" value="${esc(d.jp??"")}" ${ro}></label>`;
  const mo=`<label class="dvfl fpose"><span>Pose, main-d'œuvre HT</span><input type="number" min="0" step="any" inputmode="decimal" id="chf-mo-${i}" data-dv="${i}" data-k="mo" value="${esc(d.mo??"")}" ${ro}></label>`;
  const suite=!plW()?"":e==="fiche"?`<button type="button" class="btn" data-chfetape="prix">Passer aux prix</button>`:e==="prix"?`<button type="button" class="btn" data-chfetape="envoye">Devis envoyé</button>`:e==="envoye"?`<button type="button" class="btn ghost" data-chfetape="prix">Revenir aux prix</button>`:e==="perdu"?`<button type="button" class="btn ghost" data-chfetape="rouvrir">Remettre en cours</button>`:"";
  const fin=plW()&&ouv&&!d.chantier?`${e==="fiche"?"":`<button type="button" class="btn ghost" data-dvset="signe" data-id="${i}">Signé</button>`}<button type="button" class="btn ghost" data-dvset="perdu" data-id="${i}">Perdu</button>`:"";
  return`<datalist id="depVilles">${DEP_V.map(v=>`<option value="${esc(v[0])}">`).join("")}</datalist><datalist id="chfGam">${CHF_GAM.map(g=>`<option value="${esc(g)}">`).join("")}</datalist>
  <div class="chfh"><button type="button" class="btn ghost" data-chfopen="">Toutes les affaires</button><h2>${esc(d.client||"Sans nom")}</h2><span class="sub">${e==="perdu"?"Perdu":CHF_COL.find(x=>x[0]===e)[1]}${e==="envoye"&&d.envoye_le?" le "+fr(d.envoye_le):""}</span><span class="esp"></span>${suite}${fin}</div>
  <div class="chips chfsubs" role="tablist" style="display:flex;gap:6px;margin-bottom:12px">${[["fiche","Fiche"],["prix","Rentabilité"],["dossier","Dossier client"]].map(([a,l])=>`<button type="button" class="chip" role="tab" data-chfsub="${a}" aria-pressed="${CHF.sub===a}" aria-selected="${CHF.sub===a}">${l}</button>`).join("")}</div>
  <div class="chfw">${br&&e!=="fiche"?`<div class="dvbr"><span><b>Modifications en cours</b> : la Charge et les plannings ne changent qu'après mise à jour.</span>${plW()?`<button type="button" class="btn" data-dvmaj="${i}">Mettre à jour</button><button type="button" class="btn ghost" data-dvannul="${i}">Annuler</button>`:""}</div>`:""}${ouv&&!fiche?dvSug(d):""}
  ${fiche?fiHtml(d):CHF.sub==="dossier"&&window.dosHtml?dosHtml(d)
   :`<div class="chfos">${L.map((o,n)=>chfOption(d,o,n,k)).join("")}${e==="signe"?chfReel(d):""}</div>${plW()&&ouv&&L.length<3?`<div><button type="button" class="btn ghost" data-chfplus="1">Ajouter une option</button></div>`:""}
     <section class="chfb"><h3>Le même temps et les mêmes frais pour chaque option</h3><div class="dvf">${jp}${mo}${periode}${chance}</div>${dvDep(d)}${dvAnnexHtml(d)}</section>
     <section class="chfb"><h3>Option retenue : détail et contrôle</h3>${dvPrixHtml(d)}${dvChif(d)}</section>
     <div class="chfch"><span><b>Dans la Charge</b> : ${dvTemps(d)?plNf(dvJT(d))+" j d'équipe de pose"+(+d.ha?" et "+plNf(+d.ha)+" h d'atelier":""):"temps à saisir"}${d.periode?", en "+plMoisLab(d.periode):""}. Objectif : ${plEur(O.obj*q)} de marge par jour${q!==1?` pour ${q*2} personnes`:""}.</span><button type="button" class="btn ghost" data-chfcharge="1">Voir la Charge</button></div>`}</div>`}

function chfRender(){const el=$("tab-chiffrage");if(!el)return;
  if(!PLN.ok||PLN.devisOk==null){el.innerHTML=`<p class="sub">Chargement du chiffrage…</p>`;plLoad().then(chfRender);return}
  if(PLN.devisOk===false){el.innerHTML=`<div class="empty">Les devis n'ont pas pu être chargés. Rechargez la page.</div>`;return}
  if(CHF.open&&!PLN.devis.has(CHF.open))CHF.open=null;
  const S=plSaisies(el),c=el.querySelector("#dvcalc"),ouvert=c&&c.open;el.innerHTML=CHF.open?chfAffaire(CHF.open):chfListe();plRemet(el,S);
  const n=el.querySelector("#dvcalc");if(n)n.open=!!ouvert}
// appelé par dvKeep après chaque enregistrement : redessine seulement si l'onglet est affiché
// après la frappe : le curseur a le temps de passer à la case suivante, et un bouton touché juste après une saisie n'est pas remplacé sous le doigt
let chfDoigt=false,chfAttend=0;
const chfBientot=()=>{clearTimeout(chfAttend);chfAttend=setTimeout(()=>{if(chfDoigt){chfAttend=setTimeout(chfBientot,30);return}const el=$("tab-chiffrage");if(el&&!el.hidden)chfRender()},0)};
// une liste déroulante garde le « doigt levé » pour elle : sans ces deux règles il fallait cliquer une 2e fois pour voir le choix pris (Steven, 24/12)
let chfDoigtT=0;const chfLeve=ms=>{clearTimeout(chfDoigtT);chfDoigtT=setTimeout(()=>{chfDoigt=false},ms)};
document.addEventListener("pointerdown",e=>{const t=e.target;if(t&&t.closest&&t.closest("select,option,input[type=date],input[type=file]"))return;chfDoigt=true;chfLeve(1500)},true);["pointerup","pointercancel"].forEach(k=>document.addEventListener(k,()=>chfLeve(k==="pointerup"?250:20),true));
document.addEventListener("click",()=>chfLeve(0),true);document.addEventListener("change",e=>{if(e.target.tagName==="SELECT")chfDoigt=false},true);
function chfMaj(){if(CHF.open&&DV_BR.has(CHF.open)&&window.fiBrouillon&&chfEtape(PLN.devis.get(CHF.open)||{})==="fiche")fiBrouillon();const el=$("tab-chiffrage");if(el&&!el.hidden)chfBientot()}
function chfOuvrir(id,sub){const d=PLN.devis.get(id);if(!d)return;CHF.open=id;CHF.form=null;CHF.sub=sub||(chfEtape(d)==="fiche"?"fiche":"prix");const el=$("tab-chiffrage");if(el.hidden)showTab("chiffrage");else chfRender();window.scrollTo(0,0)}
window.chfRender=chfRender;window.chfMaj=chfMaj;window.chfOuvrir=chfOuvrir;
window.chfNouveau=id=>{const el=$("tab-chiffrage");if(el&&!el.hidden&&CHF.form)chfOuvrir(id,"prix")};
// Charge : la liste des devis en attente, en lecture seule (la saisie est dans l'onglet Chiffrage)
window.chfCharge=DV=>{const L=[...DV].sort((a,b)=>(a.periode||"9999").localeCompare(b.periode||"9999")||String(a.client||"").localeCompare(String(b.client||"")));
  return`<div class="plcard"><h3>Devis en attente</h3><p class="sub" style="margin:0">Lecture seule : tout se saisit dans l'onglet Chiffrage.</p><div>${L.map(d=>{const mj=dvMj(d);return`<div class="chfl"><b>${esc(d.client||"Sans nom")}</b><span>${+d.montant?plEur(+d.montant)+" HT":"prix à saisir"}</span><span class="sub">${plNf(dvJT(d)||0)} j de pose${+d.ha?`, ${plNf(+d.ha)} h atelier`:""}</span><span class="sub">${d.periode?plMoisLab(d.periode):"mois à préciser"}, ${esc((DV_CH[d.chance]||DV_CH.moyenne)[0].toLowerCase())}</span><span class="chfp ${dvCls(mj)}">${mj!=null?plEur(mj*chfEq(d))+" / j":"marge à calculer"}</span><button type="button" class="btn ghost" data-chfgo="${esc(d.id)}">Ouvrir le chiffrage</button></div>`}).join("")||`<p class="sub">Aucun devis en attente.</p>`}</div></div>`};

// changement d'une option non retenue ou d'une gamme : brouillon, comme les autres champs du devis
const chfPatch=(id,L,k,plus)=>{dvBr(id,{options:L,opt:k,...plus});dvKeep(planRender)};
const chfNum=v=>v===""?"":Math.max(0,+String(v).replace(",",".")||0);
document.addEventListener("change",e=>{const t=e.target;if(!t.dataset||t.dataset.chfo===undefined||!CHF.open||!plW())return;
  const{L,k}=chfOpts(dvVue(CHF.open)),i=+t.dataset.chfo,f=t.dataset.f;if(!L[i])return;L[i][f]=f==="g"?t.value.trim():chfNum(t.value);chfPatch(CHF.open,L,k)});
document.addEventListener("submit",async e=>{const f=e.target;if(!f.dataset||!f.dataset.chfnew)return;e.preventDefault();
  const client=$("chf-n-client").value.trim(),lieu=$("chf-n-lieu").value.trim(),periode=$("chf-n-periode").value;if(!client){toast("Indiquez le client ou l'affaire.");$("chf-n-client").focus();return}
  const b=f.querySelector("button");b.disabled=true;const id="DV"+Date.now().toString(36),dep={pers:2,retours:"we"};if(lieu)await depDuLieu(lieu,dep);
  const ok=await dvSave(id,{client,src:f.dataset.chfnew,etape:"fiche",etat:"attente",chance:"moyenne",periode,dep,options:[{g:""}],opt:0,cree:today(),par:me||""});b.disabled=false;
  if(ok){f.reset();chfOuvrir(id,"fiche");toast("Affaire créée.")}});
document.addEventListener("click",async e=>{const t=e.target.closest&&e.target.closest("[data-chfgo],[data-chfopen],[data-chfform],[data-chfsub],[data-chfret],[data-chfmin],[data-chfsup],[data-chfplus],[data-chfetape],[data-chfjob],[data-chfcharge]");if(!t)return;const D=t.dataset;
  if(D.chfgo){chfOuvrir(D.chfgo);return}
  if(D.chfopen!==undefined){if(D.chfopen)chfOuvrir(D.chfopen);else{CHF.open=null;chfRender();window.scrollTo(0,0)}return}
  if(D.chfform!==undefined){CHF.form=D.chfform||null;chfRender();const c=$("chf-n-client")||$("dv-client-new");if(c)c.focus();return}
  if(D.chfjob){mgdsOuvrir(D.chfjob);return}
  if(D.chfcharge){PLN.view="chg";try{localStorage.setItem("pln-view","chg")}catch(_){}showTab("planning");return}
  if(D.chfsub){CHF.sub=D.chfsub;chfRender();return}
  const id=CHF.open;if(!id||!plW())return;const d=dvVue(id),{L,k}=chfOpts(d);
  if(D.chfret){const i=+D.chfret,o=L[i];chfPatch(id,L,i,{achats:o.achats??"",ha:o.ha??"",montant:o.montant??""});return}
  if(D.chfmin){const i=+D.chfmin,P=dvPrixMin(chfAvec(d,L[i]));if(!P)return;const v=Math.ceil(P.min/10)*10;L[i].montant=v;chfPatch(id,L,k,i===k?{montant:v}:{});return}
  if(D.chfsup){const i=+D.chfsup;if(i===k||!confirm(`Retirer l'option ${i+1}${L[i].g?" ("+L[i].g+")":""} ?`))return;L.splice(i,1);chfPatch(id,L,i<k?k-1:k);return}
  if(D.chfplus){L.push({g:"",achats:"",ha:"",montant:""});chfPatch(id,L,k);return}
  if(D.chfetape){t.disabled=true;if(DV_BR.has(id))await dvMaj(id);if(DV_BR.has(id)){t.disabled=false;return} // brouillon non enregistré : on ne change pas d'étape
    const v=D.chfetape,ok=await dvSave(id,v==="rouvrir"?{etat:"attente",clos:"",etape:"prix"}:{etape:v,...(v==="envoye"?{envoye_le:today()}:{})});
    if(ok){if(v!=="envoye")CHF.sub="prix";toast(v==="envoye"?"Devis noté envoyé.":v==="rouvrir"?"Affaire remise en cours.":"Étape : prix et rentabilité.")}dvKeep(planRender)}});
