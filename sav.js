// ---------- SAV et suivi de fin de chantier (Steven, 04/12/2026) ----------
// Onglet « SAV » : les SAV gérés par Yannick (ceux des poseurs passent par le planning de Marine), créés ici, liés à un
// chantier (en cours ou terminé) ou à un client hors liste. Yannick dicte sur place ; Claude met le texte au propre aux
// passages de 12 h 27 / 18 h 27 (outil/sav_propre.py). Origine : SAV interne (notre intervention) ou fournisseur à
// refacturer ; facturation : au client ou prise en charge MGDS. « Fins de chantier » : chantiers réceptionnés pas encore
// clos, avec les réserves reprises de la fiche de réception ; chaque réserve se lève ou part en SAV.
// Table « sav » (outil/sav.sql). Utilise index.html : jobs, esc, fr, today, toast, canWrite, canFill, me, shrink, assets,
// openSheet, save, done, sd.
(()=>{
const $s=id=>document.getElementById(id);
const SV={rows:new Map(),ok:null,sub:"dem",filtre:"ouverts",open:null,t:null,reco:null,urls:new Map()};
const STATUTS=[["nouveau","Nouveau"],["diagnostic","Diagnostiqué"],["piece","Pièce commandée"],["planifie","Intervention prévue"],["resolu","Résolu"],["clos","Clos"]];
const SLAB=Object.fromEntries(STATUTS);
const w=()=>canWrite||canFill;
const ouvert=d=>(d.statut||"nouveau")!=="clos";
const ageJ=d=>d.demande_le?Math.max(0,Math.round((Date.now()-new Date(d.demande_le))/864e5)):0;
async function savLoad(){const sb=window.sbClient;if(!sb)return;
  const{data,error}=await sb.from("sav").select("id,data").order("id",{ascending:false});
  if(error){SV.ok=false;return}SV.ok=true;SV.rows=new Map((data||[]).map(r=>[r.id,r.data||{}]))}
async function savPut(id,d){const{error}=await window.sbClient.from("sav").upsert({id,data:d,maj_le:new Date().toISOString()});
  if(error){toast("SAV non enregistré : "+(/relation|does not exist|schema cache/i.test(error.message||"")?"il faut d'abord passer outil/sav.sql dans la base.":error.message));return false}return true}
function savNum(){const y=new Date().getFullYear(),n=[...SV.rows.keys()].filter(k=>k.startsWith("SAV-"+y+"-")).map(k=>+k.split("-")[2]||0);return`SAV-${y}-${String((n.length?Math.max(...n):0)+1).padStart(3,"0")}`}
// enregistrement différé (saisie, dictée) : 1 s après la dernière frappe
function sched(id){clearTimeout(SV.t);SV.t=setTimeout(()=>{const d=SV.rows.get(id);if(d)savPut(id,{...d,maj:new Date().toISOString(),maj_par:me||""})},1000)}

// ---- fins de chantier : chantiers réceptionnés (ou posés) pas encore clos, réserves de la fiche de réception ----
function fins(){const L=[];for(const[id,j]of jobs){if(done(j))continue;const pose=sd(j,"pose"),rec=sd(j,"recep");if(!pose&&!rec)continue;
    const R=(j.docs||[]).filter(d=>d.recep).sort((a,b)=>String(b.recep.le||b.at||"").localeCompare(String(a.recep.le||a.at||"")))[0];
    const res=R?(R.recep.res||[]).map((r,k)=>({...r,k})):[];
    L.push({id,j,doc:R,res,ouvertes:res.filter(r=>!(r.leve&&r.leve.d)),rec,pose,pv:!!R,solde:sd(j,"facture"),paye:sd(j,"paye")})}
  return L.sort((a,b)=>b.ouvertes.length-a.ouvertes.length||String(a.rec||a.pose).localeCompare(String(b.rec||b.pose)))}
async function leverReserve(id,docId,k,date){const j=jobs.get(id);if(!j)return;
  const docs=(j.docs||[]).map(d=>{if(d.id!==docId||!d.recep)return d;const res=(d.recep.res||[]).map((r,i)=>i===k?{...r,leve:date?{d:date,by:me||""}:null}:r);return{...d,recep:{...d.recep,res}}});
  jobs.set(id,{...j,docs});await save(id,{docs});
  // toutes levées : l'étape « réserves levées » se coche (bureau)
  const R=docs.find(d=>d.id===docId),reste=((R&&R.recep.res)||[]).filter(r=>!(r.leve&&r.leve.d)).length;
  if(!reste&&canWrite&&!sd(j,"levees")){const v={d:date||today(),by:me||""};jobs.set(id,{...jobs.get(id),steps:{...(j.steps||{}),levees:v}});save(id,{steps:{levees:v}})}
  toast(date?"Réserve levée le "+fr(date)+".":"Réserve rouverte.");render()}

// ---- affichage ----
function pill(d){const s=d.statut||"nouveau";return`<span class="svp sv-${s}">${SLAB[s]||s}</span>`}
function carte(id,d){const ch=d.chantier&&jobs.get(d.chantier),txt=d.propre||d.dictee||"";
  return`<li class="svc ${SV.open===id?"on":""}"><button type="button" class="svh" data-svopen="${esc(id)}"><span class="svn">${esc(id)}</span><b>${esc(d.client||(ch&&ch.client)||"Client à préciser")}</b>${pill(d)}
    ${d.origine?`<span class="svb">${d.origine==="fournisseur"?"Fournisseur · à refacturer":"SAV interne"}</span>`:`<span class="svb warn">origine ?</span>`}
    ${d.facturation?`<span class="svb">${d.facturation==="client"?"À facturer au client":"Pris en charge MGDS"}</span>`:`<span class="svb warn">facturation ?</span>`}
    <span class="sub">${d.demande_le?"demandé le "+fr(d.demande_le)+(ouvert(d)?" · "+ageJ(d)+" j":""):""}</span>
    <span class="svt">${esc(txt.slice(0,140))}${txt.length>140?"…":""}</span></button>${SV.open===id?fiche(id,d):""}</li>`}
function fiche(id,d){const ro=w()?"":"disabled",v=k=>esc(d[k]??""),sel=(k,opts)=>`<select data-svk="${k}" ${ro}>${opts.map(([x,l])=>`<option value="${x}" ${(d[k]||"")===x?"selected":""}>${l}</option>`).join("")}</select>`;
  const chs=[...jobs].sort((a,b)=>String(a[1].client).localeCompare(String(b[1].client))).map(([k,j])=>`<option value="${esc(k)}" ${d.chantier===k?"selected":""}>${esc(j.client||k)}${done(j)?" (terminé)":""}</option>`).join("");
  const dict=!!(window.SpeechRecognition||window.webkitSpeechRecognition);
  return`<div class="svf" data-svid="${esc(id)}">
   <div class="svg"><label>Chantier<select data-svk="chantier" ${ro}><option value="">Client hors liste (ancien client)</option>${chs}</select></label>
    <label>Client<input type="text" data-svk="client" value="${v("client")}" ${ro}></label>
    <label class="w2">Adresse<input type="text" data-svk="adresse" value="${v("adresse")}" ${ro}></label>
    <label>Téléphone<input type="tel" data-svk="tel" value="${v("tel")}" ${ro}></label>
    <label>Demande reçue le<input type="date" min="2000-01-01" max="2099-12-31" data-svk="demande_le" value="${v("demande_le")}" ${ro}></label>
    <label>Statut${sel("statut",STATUTS)}</label></div>
   <h4>Constat sur place</h4>
   ${w()?`<div class="svdict">${dict?`<button type="button" class="btn svmic" data-svmic="${esc(id)}">🎤 Dicter</button><span class="sub" id="svlive"></span>`:`<span class="sub">Dictée : utilisez le micro du clavier dans la case ci-dessous.</span>`}</div>`:""}
   <label class="w2">Dictée de Yannick<textarea data-svk="dictee" rows="4" ${ro} placeholder="Ce que le client signale, ce que vous constatez, la cause, ce qu'il faut faire ou commander…">${v("dictee")}</textarea></label>
   ${d.propre?`<div class="svpropre"><b>Mis au propre par Claude</b>${d.propre_le?` <span class="sub">le ${fr(String(d.propre_le).slice(0,10))}</span>`:""}<p>${esc(d.propre).replace(/\n/g,"<br>")}</p></div>`:d.dictee?`<p class="sub">Claude met ce texte au propre au prochain passage (12 h 27 ou 18 h 27).</p>`:""}
   <div class="svph">${(d.photos||[]).map(p=>`<a href="#" class="th" data-svph="${esc(p)}"><img alt="Photo" data-svimg="${esc(p)}"></a>`).join("")}${w()?`<label class="btn ghost">📷 Photo<input type="file" accept="image/*" multiple hidden data-svfile="${esc(id)}"></label>`:""}</div>
   <h4>Origine et facturation</h4>
   <div class="svg"><fieldset class="svr"><legend>Origine du SAV</legend>${[["interne","SAV interne (notre intervention)"],["fournisseur","SAV fournisseur, à refacturer"]].map(([x,l])=>`<label><input type="radio" name="o-${esc(id)}" data-svk="origine" value="${x}" ${d.origine===x?"checked":""} ${ro}> ${l}</label>`).join("")}</fieldset>
    <fieldset class="svr"><legend>Facturation</legend>${[["client","À facturer au client"],["mgds","Prise en charge MGDS"]].map(([x,l])=>`<label><input type="radio" name="f-${esc(id)}" data-svk="facturation" value="${x}" ${d.facturation===x?"checked":""} ${ro}> ${l}</label>`).join("")}</fieldset>
    ${d.origine==="fournisseur"?`<label>Fournisseur<input type="text" data-svk="fournisseur" value="${v("fournisseur")}" ${ro}></label><label>N° de réclamation / avoir<input type="text" data-svk="reclamation" value="${v("reclamation")}" ${ro}></label>
     <label>Montant à refacturer HT<input type="number" min="0" step="any" inputmode="decimal" data-svk="refact_montant" value="${v("refact_montant")}" ${ro}></label><label>Refacturé le<input type="date" min="2000-01-01" max="2099-12-31" data-svk="refacture_le" value="${v("refacture_le")}" ${ro}></label>`:""}
    ${d.facturation==="client"?`<label>Montant à facturer HT<input type="number" min="0" step="any" inputmode="decimal" data-svk="fact_montant" value="${v("fact_montant")}" ${ro}></label><label>Facturé le<input type="date" min="2000-01-01" max="2099-12-31" data-svk="facture_le" value="${v("facture_le")}" ${ro}></label>`:""}</div>
   <h4>Intervention</h4>
   <div class="svg"><label>Intervention prévue le<input type="date" min="2000-01-01" max="2099-12-31" data-svk="intervention_le" value="${v("intervention_le")}" ${ro}></label>
    <label>Temps passé (h)<input type="number" min="0" step="any" inputmode="decimal" data-svk="temps_h" value="${v("temps_h")}" ${ro}></label>
    <label>Pièces achetées HT<input type="number" min="0" step="any" inputmode="decimal" data-svk="pieces_eur" value="${v("pieces_eur")}" ${ro}></label></div>
   <div class="svacts">${d.chantier&&jobs.has(d.chantier)?`<button type="button" class="btn ghost" data-svchan="${esc(d.chantier)}">Ouvrir le chantier</button>`:""}<button type="button" class="btn ghost" data-svopen="">Fermer</button></div></div>`}
function render(){const el=$s("tab-sav");if(!el||el.hidden)return;
  if(SV.ok===null){el.innerHTML=`<p class="sub">Chargement des SAV…</p>`;savLoad().then(render);return}
  const F=fins(),nRes=F.reduce((t,x)=>t+x.ouvertes.length,0),L=[...SV.rows].filter(([,d])=>SV.filtre==="tous"||(SV.filtre==="clos"?!ouvert(d):ouvert(d)));
  const nO=[...SV.rows.values()].filter(ouvert).length;
  let h=`<div class="shtabs" role="tablist"><button type="button" role="tab" data-svsub="dem" aria-selected="${SV.sub==="dem"}">Demandes SAV${nO?` (${nO})`:""}</button><button type="button" role="tab" data-svsub="fins" aria-selected="${SV.sub==="fins"}">Fins de chantier${nRes?` (${nRes} réserve${nRes>1?"s":""})`:""}</button>${(window.mgdsProfil||{}).role==="editeur"&&window.enVue?`<button type="button" role="tab" data-svsub="ent" aria-selected="${SV.sub==="ent"}">Contrats d'entretien</button>`:""}</div>`;
  if(SV.sub==="dem"){
    h+=SV.ok===false?`<p class="afr">La table des SAV n'est pas encore dans la base : passez outil/sav.sql (Supabase, SQL Editor).</p>`:"";
    h+=`<div class="svtools"><div class="chips">${[["ouverts","En cours"],["clos","Clos"],["tous","Tous"]].map(([k,l])=>`<button class="chip" data-svf="${k}" aria-pressed="${SV.filtre===k}">${l}</button>`).join("")}</div>${w()?`<button type="button" class="btn" data-svnew="1">＋ Nouveau SAV</button>`:""}</div>
     ${L.length?`<ul class="svl">${L.map(([id,d])=>carte(id,d)).join("")}</ul>`:`<p class="sub">Aucun SAV ${SV.filtre==="clos"?"clos":SV.filtre==="ouverts"?"en cours":""}.</p>`}`}
  else if(SV.sub==="ent")h+=window.enVue();
  else{h+=`<p class="sub">Chantiers posés ou réceptionnés pas encore clos. Les réserves viennent de la fiche de réception : « Levée » à la date du jour de l'intervention, ou « En SAV » pour la suivre comme un SAV.</p>`;
    h+=F.length?`<ul class="svl">${F.map(x=>`<li class="svc"><div class="svh fin"><button type="button" class="lnk" data-svchan="${esc(x.id)}"><b>${esc(x.j.client||x.id)}</b></button>
        <span class="sub">${x.rec?"réceptionné le "+fr(x.rec):"posé le "+fr(x.pose)+" · réception à faire"}</span>
        <span class="svb ${x.pv?"":"warn"}">${x.pv?"PV de réception ✓":"PV de réception à faire"}</span><span class="svb ${x.solde?"":"warn"}">${x.solde?"facture de solde ✓":"facture de solde à faire"}</span>${x.solde?`<span class="svb ${x.paye?"":"warn"}">${x.paye?"payé ✓":"paiement attendu"}</span>`:""}${window.enVue&&(window.mgdsProfil||{}).role==="editeur"?`<button type="button" class="btn ghost small" data-en="doe" data-id="${esc(x.id)}">${(x.j.docs||[]).some(d=>d.doe)?"Dossier de fin de travaux ✓":"Dossier de fin de travaux"}</button>`:""}</div>
       ${x.res.length?`<ul class="svres">${x.res.map(r=>`<li class="${r.leve&&r.leve.d?"ok":""}"><span>${esc(r.t)}${r.leve&&r.leve.d?` <span class="sub">· levée le ${fr(r.leve.d)}</span>`:""}</span>${w()?(r.leve&&r.leve.d?`<button type="button" class="btn ghost small" data-svlev="${esc(x.id)}|${esc(x.doc.id)}|${r.k}|">Rouvrir</button>`:`<span class="svra"><input type="date" min="2000-01-01" max="2099-12-31" value="${today()}" aria-label="Date de levée" data-svlevd="${esc(x.id)}|${r.k}"><button type="button" class="btn small" data-svlev="${esc(x.id)}|${esc(x.doc.id)}|${r.k}|1">Levée</button><button type="button" class="btn ghost small" data-svdesres="${esc(x.id)}|${r.k}">En SAV</button></span>`):""}</li>`).join("")}</ul>`:`<p class="sub" style="margin:4px 0 0">${x.doc?(x.doc.recep.avec===false?"Réception sans réserve.":"Aucune réserve notée."):"Pas de fiche de réception remplie dans l'appli."}</p>`}</li>`).join("")}</ul>`:`<p class="sub">Aucun chantier en fin de chantier.</p>`}
  el.innerHTML=h;
  // photos (liens signés)
  el.querySelectorAll("[data-svimg]").forEach(im=>{const p=im.dataset.svimg,show=u=>{im.src=u;im.parentElement.onclick=e=>{e.preventDefault();window.open(u,"_blank")}};
    if(SV.urls.has(p))show(SV.urls.get(p));else window.sbClient.storage.from("documents").createSignedUrl(p,3600).then(({data})=>{if(data){SV.urls.set(p,data.signedUrl);show(data.signedUrl)}})})}
window.savRender=render;

async function nouveau(pre={}){if(!SV.ok){toast("Il faut d'abord passer outil/sav.sql dans la base.");return}
  const id=savNum(),d={statut:"nouveau",demande_le:today(),cree_par:me||"",...pre};
  if(d.chantier&&jobs.has(d.chantier)){const j=jobs.get(d.chantier);d.client=d.client||j.clientNom||j.client;d.adresse=d.adresse||[j.adresse,j.ville].filter(Boolean).join(", ");d.tel=d.tel||j.tel||""}
  if(await savPut(id,d)){SV.rows=new Map([[id,d],...SV.rows]);SV.open=id;SV.sub="dem";SV.filtre="ouverts";render();toast(id+" créé.")}}

document.addEventListener("click",async e=>{const t=e.target.closest&&e.target.closest("[data-svsub],[data-svf],[data-svnew],[data-svopen],[data-svchan],[data-svlev],[data-svdesres],[data-svmic]");if(!t||!$s("tab-sav")||!$s("tab-sav").contains(t))return;
  if(t.dataset.svsub){SV.sub=t.dataset.svsub;render();return}
  if(t.dataset.svf){SV.filtre=t.dataset.svf;render();return}
  if(t.dataset.svnew){nouveau();return}
  if(t.dataset.svopen!==undefined){SV.open=t.dataset.svopen&&SV.open!==t.dataset.svopen?t.dataset.svopen:null;render();return}
  if(t.dataset.svchan){shTab="resume";openSheet(t.dataset.svchan);return}
  if(t.dataset.svlev){const[id,doc,k,on]=t.dataset.svlev.split("|"),inp=document.querySelector(`[data-svlevd="${CSS.escape(id+"|"+k)}"]`);leverReserve(id,doc,+k,on?(inp&&inp.value)||today():null);return}
  if(t.dataset.svdesres){const[id,k]=t.dataset.svdesres.split("|"),x=fins().find(f=>f.id===id),r=x&&x.res[+k];nouveau({chantier:id,dictee:r?"Réserve à la réception : "+r.t:"",reserve:r?{doc:x.doc.id,k:+k}:null});return}
  if(t.dataset.svmic){dicter(t.dataset.svmic,t);return}});
// saisie : enregistrée toute seule
document.addEventListener("input",e=>{const t=e.target;if(!t.dataset||!t.dataset.svk||!$s("tab-sav").contains(t))return;const f=t.closest("[data-svid]");if(!f)return;const id=f.dataset.svid,d=SV.rows.get(id);if(!d)return;
  d[t.dataset.svk]=t.type==="number"?(t.value===""?"":+String(t.value).replace(",",".")):t.value;if(t.dataset.svk==="dictee")d.dictee_le=new Date().toISOString();sched(id)});
document.addEventListener("change",async e=>{const t=e.target;if(!t.dataset||!$s("tab-sav")||!$s("tab-sav").contains(t))return;
  if(t.dataset.svfile){const id=t.dataset.svfile,d=SV.rows.get(id),fs=[...t.files];t.value="";for(const fl of fs){try{const b=await shrink(fl,3000,.88),r=await assets.upload(new File([b],id+"-photo.jpg",{type:"image/jpeg"}));(d.photos=d.photos||[]).push(r.id)}catch(_){toast("Photo non envoyée (réseau ?)")}}
    await savPut(id,d);render();return}
  if(!t.dataset.svk)return;const f=t.closest("[data-svid]"),id=f&&f.dataset.svid,d=id&&SV.rows.get(id);if(!d)return;
  d[t.dataset.svk]=t.value;
  if(t.dataset.svk==="chantier"&&t.value&&jobs.has(t.value)){const j=jobs.get(t.value);d.client=j.clientNom||j.client;d.adresse=[j.adresse,j.ville].filter(Boolean).join(", ");d.tel=j.tel||""}
  if(t.dataset.svk==="statut"&&t.value==="clos")d.clos_le=today();
  clearTimeout(SV.t);await savPut(id,{...d,maj:new Date().toISOString(),maj_par:me||""});if(["chantier","origine","facturation","statut"].includes(t.dataset.svk))render()});

// dictée : le texte s'ajoute à la case au fur et à mesure (dictée du navigateur, en français)
function dicter(id,b){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR)return;
  if(SV.reco){SV.reco.stop();return}const ta=document.querySelector(`[data-svid="${CSS.escape(id)}"] [data-svk="dictee"]`),live=$s("svlive");if(!ta)return;
  const r=new SR();r.lang="fr-FR";r.continuous=true;r.interimResults=true;SV.reco=r;b.textContent="⏹ Arrêter la dictée";b.classList.add("rec");
  r.onresult=ev=>{let tmp="",fin="";for(let i=ev.resultIndex;i<ev.results.length;i++){const x=ev.results[i];if(x.isFinal)fin+=x[0].transcript;else tmp+=x[0].transcript}
    if(live)live.textContent=tmp;if(fin){ta.value=(ta.value?ta.value.replace(/\s*$/," "):"")+fin.trim();ta.dispatchEvent(new Event("input",{bubbles:true}))}};
  r.onerror=()=>toast("Dictée interrompue : réessayez, ou utilisez le micro du clavier.");
  r.onend=()=>{SV.reco=null;b.textContent="🎤 Dicter";b.classList.remove("rec");if(live)live.textContent=""};r.start()}

// alertes pour l'Accueil
window.savAlertes=()=>{const A=[];for(const[id,d]of SV.rows){if(!ouvert(d)&&!(d.origine==="fournisseur"&&!d.refacture_le)&&!(d.facturation==="client"&&!d.facture_le))continue;const c=d.client||id;
    if((d.statut||"nouveau")==="nouveau"&&ageJ(d)>7)A.push({id,c,t:`${id} pas encore vu sur place (${ageJ(d)} j)`});
    if(d.origine==="fournisseur"&&["resolu","clos"].includes(d.statut)&&!d.refacture_le)A.push({id,c,t:`${id} : SAV fournisseur à refacturer${d.fournisseur?" ("+d.fournisseur+")":""}`});
    if(d.facturation==="client"&&["resolu","clos"].includes(d.statut)&&!d.facture_le)A.push({id,c,t:`${id} : à facturer au client`});
    if(!d.origine||!d.facturation)if(d.statut&&d.statut!=="nouveau")A.push({id,c,t:`${id} : origine ou facturation à préciser`})}
  return A};
window.savTous=()=>SV.rows;window.savOuvrir=id=>{SV.open=id;SV.sub="dem";SV.filtre="tous";if(window.showTab)showTab("sav")};
// chargement au démarrage et mise à jour en direct
(function go(n){if(!window.sbClient||typeof jobs==="undefined"||!jobs.size){if(n<40)setTimeout(()=>go(n+1),500);return}
  savLoad().then(()=>{render();if(window.acRender&&!$s("tab-accueil").hidden)acRender()});
  try{window.sbClient.channel("sav").on("postgres_changes",{event:"*",schema:"public",table:"sav"},p=>{if(p.new&&p.new.id){SV.rows.set(p.new.id,p.new.data||{});const a=document.activeElement;if(!($s("tab-sav").contains(a)&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)))render()}}).subscribe()}catch(_){}})(0);
})();
