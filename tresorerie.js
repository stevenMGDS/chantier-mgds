// ---------- Trésorerie (Steven, 07/12/2026 : « suivi de trésorerie dont se servira Marine, le plus automatisé possible,
// avoir de l'avance en visibilité ») ----------
// Direction › Trésorerie. Sources :
// - relevés bancaires importés par Marine (export CSV ou OFX de la Caisse d'Épargne, du Crédit Mutuel, du CIC) : soldes,
//   mouvements, rapprochement automatique avec les factures ; les salaires sont regroupés en une ligne, sans nom ;
// - échéancier des factures de vente (Prodevis) et fournisseurs, lu par outil/tresorerie.py dans COMPTABILITE ;
// - prévisions : acomptes à appeler et soldes à facturer des chantiers (chiffrage, date de pose), charges fixes saisies.
// Disponible = solde + court terme autorisé (Caisse d'Épargne 180 000 €, Crédit Mutuel 40 000 €). Tables :
// treso_comptes, treso_lignes, treso_echeances (outil/tresorerie.sql), réservées à la Direction.
(()=>{
const TR={prevCh:false,prevArc:true,ok:null,comptes:new Map(),lignes:[],ech:new Map(),edit:null,imp:null,vue:"prev"};
const eur=n=>(Math.round(n||0)).toLocaleString("fr-FR")+" €",eur2=n=>(+n||0).toLocaleString("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2})+" €";
const lundi=d=>{const x=new Date(d+"T12:00");const k=(x.getDay()+6)%7;x.setDate(x.getDate()-k);return x.toISOString().slice(0,10)};
const plusJ=(d,n)=>{const x=new Date(d+"T12:00");x.setDate(x.getDate()+n);return x.toISOString().slice(0,10)};
const frc=d=>d?d.slice(8,10)+"/"+d.slice(5,7):"";
async function load(){const sb=window.sbClient;if(!sb)return;
  try{const[c,e,l]=await Promise.all([sb.from("treso_comptes").select("id,data"),sb.from("treso_echeances").select("id,data"),
      sb.from("treso_lignes").select("id,compte,jour,montant,libelle,data").gte("jour",plusJ(today(),-200)).order("jour",{ascending:false}).limit(3000)]);
    if(c.error||e.error||l.error)throw c.error||e.error||l.error;
    TR.comptes=new Map((c.data||[]).map(r=>[r.id,r.data||{}]));TR.ech=new Map((e.data||[]).map(r=>[r.id,r.data||{}]));TR.lignes=l.data||[];TR.ok=true}
  catch(err){TR.ok=false;TR.err=String(err&&err.message||err)}}
async function putEch(id,d){const{error}=await window.sbClient.from("treso_echeances").upsert({id,data:d,maj_le:new Date().toISOString()});if(error){toast("Non enregistré : "+error.message);return false}TR.ech.set(id,d);return true}
async function putCompte(id,d){const{error}=await window.sbClient.from("treso_comptes").upsert({id,data:d,maj_le:new Date().toISOString()});if(error){toast("Non enregistré : "+error.message);return false}TR.comptes.set(id,d);return true}

// ---- échéancier : factures, charges fixes, prévisions des chantiers ----
const ouverte=d=>d.statut!=="payee"&&d.statut!=="annulee";
// client d'une facture sans nom : retrouvé par son n° de devis
const tiersOf=d=>{if(d.tiers)return d.tiers;if(d.devis){const n=d.devis.slice(0,10);for(const[id,j]of jobs)if(id.includes(n)||(j.client||"").includes(n)||(j.docs||[]).some(x=>(x.name||"").includes(n)))return j.client}return d.devis||""};
const montantDu=d=>d.sens==="entree"?(d.reste!=null?+d.reste:+d.ttc||0):(+d.ttc||0)-(+d.paye||0);
function fixes(debut,fin){const out=[];for(const[id,d]of TR.ech){if(d.kind!=="fixe"||!(+d.montant))continue;
    const pas=d.freq==="trim"?3:d.freq==="an"?12:1,mois0=d.mois?(+d.mois-1):0;
    for(let x=new Date(debut.slice(0,7)+"-01T12:00");x.toISOString().slice(0,10)<=fin;x.setMonth(x.getMonth()+1)){
      if(pas>1&&((x.getMonth()-mois0)%pas+pas)%pas)continue;const j=Math.min(+d.jour||1,28),dt=x.toISOString().slice(0,8)+String(j).padStart(2,"0");
      if(dt>=debut&&dt<=fin)out.push({id,date:dt,sens:d.sens||"sortie",montant:+d.montant,tiers:d.libelle,type:"fixe",mode:d.mode||""})}}return out}
// chantiers : acompte (40 % à la commande) pas encore facturé, solde à facturer après la pose (+ 7 j)
// prudence (le dossier COMPTABILITE ne contient pas les factures anciennes) : on s'appuie sur les étapes du chantier
// acompte : chantier signé depuis moins de 60 jours, ni facture d'acompte ni acompte coché, aucune facture lue -> 40 % dans 1 semaine
// solde : seulement les chantiers à poser (pose à venir) : pose + 7 j ; un chantier déjà posé et non facturé va dans la liste
// « posés, facture à vérifier » (À encaisser), pas dans la prévision
function chantiersPrev(){const out=[];if(!TR.prevCh||typeof rtData!=="function")return out;let R=[];try{rt.tout=false;R=rtData()}catch(_){}
  const fact=new Map();for(const d of TR.ech.values())if(d.sens==="entree"&&d.devis){const k=d.devis.slice(0,10);fact.set(k,(fact.get(k)||0)+(+d.ttc||0))}
  for(const o of R){const j=o.j;if(!j||o.fin||done(j)||!o.vente||sd(j,"facture"))continue;const num=(o.id.match(/D\d{9}/)||(j.client||"").match(/D\d{9}/)||[])[0];if(!num)continue;
    const ttc=o.vente*1.1,deja=fact.get(num)||0,acpt=sd(j,"acompte")||sd(j,"facac")||deja>0;
    if(!acpt&&sd(j,"signe")&&days(sd(j,"signe"))<=60)out.push({id:"acpt_"+o.id,date:plusJ(today(),7),sens:"entree",montant:ttc*.4,tiers:j.client,type:"acompte à facturer",estime:1});
    let pose="";if(sd(j,"pose"))continue;try{const P=posePrevue(o.id,j);pose=P&&P.d||""}catch(_){}if(pose&&pose<today())continue;
    const solde=deja?ttc-deja:ttc*.6;if(pose&&solde>50)out.push({id:"solde_"+o.id,date:plusJ(pose,7),sens:"entree",montant:solde,tiers:j.client,type:"solde à facturer",estime:1})}
  return out}
// TVA trimestrielle (Steven, 07/12/2026 : « anticiper impôts, charges, TVA ») : TVA des ventes − TVA des achats, par
// trimestre de la date de facture, à payer le mois suivant le trimestre (jour de la ligne « TVA » des charges fixes, sinon le 24).
// Si Marine a saisi un montant sur la ligne « TVA » des charges fixes, c'est lui qui compte (pas de double).
const tvaFixe=()=>[...TR.ech].find(([,d])=>d.kind==="fixe"&&/^TVA/i.test(d.libelle||""));
function tvaTrimestres(){const Q=new Map();for(const d of TR.ech.values()){if(d.kind==="fixe"||d.tva==null||!d.date)continue;const y=+d.date.slice(0,4),q=Math.floor((+d.date.slice(5,7)-1)/3);const k=y+"-T"+(q+1);
    const o=Q.get(k)||{k,y,q,coll:0,ded:0,n:0};if(d.sens==="entree")o.coll+=+d.tva;else o.ded+=+d.tva;o.n++;Q.set(k,o)}
  const f=tvaFixe(),jour=Math.min(+((f&&f[1].jour)||24),28);
  return[...Q.values()].map(o=>{const m=o.q*3+3,y=m>11?o.y+1:o.y,mm=m>11?m-11:m+1;return{...o,du:Math.round((o.coll-o.ded)*100)/100,date:`${y}-${String(mm).padStart(2,"0")}-${String(jour).padStart(2,"0")}`}}).sort((a,b)=>a.k.localeCompare(b.k))}
function tvaPrev(debut,fin){const f=tvaFixe();if(f&&+f[1].montant)return[];return tvaTrimestres().filter(q=>q.du>0&&q.date>=debut&&q.date<=fin).map(q=>({id:"tva_"+q.k,date:q.date,sens:"sortie",montant:q.du,tiers:"TVA "+q.k.replace("-"," "),type:"TVA estimée (factures lues)",estime:1}))}
// factures fournisseurs à venir : ARC des chantiers pas encore livrés, TTC = HT × 1,2, payées à la livraison + 45 jours
function arcPrev(){const out=[];if(!TR.prevArc||typeof rtArcs!=="function"||typeof dirDocs==="undefined")return out;const t0=today();
  for(const[id,j]of jobs){if(done(j)||sd(j,"livre"))continue;const A=rtArcs((dirDocs.get("achat_"+id)||{}).arcs||[]);if(!(A.total>0))continue;
    let liv=sd(j,"livprev")||"";try{for(const a of arcsOf(j))if(a.prev&&!(a.livre&&a.livre.d)&&a.prev>liv)liv=a.prev}catch(_){}if(!liv||liv<t0)continue;
    out.push({id:"arc_"+id,date:plusJ(liv,45),sens:"sortie",montant:A.total*1.2,tiers:j.client,type:"factures fournisseurs à venir (ARC)",estime:1})}
  return out}
function mouvementsPrevus(debut,fin){const L=[];const t0=today();
  for(const[id,d]of TR.ech){if(d.kind==="fixe"||!ouverte(d))continue;const m=montantDu(d);if(!(m>0)&&d.type!=="avoir")continue;
    // prudence : une facture client en retard compte la semaine suivante, plus du tout au-delà de 60 jours (à vérifier) ;
    // un paiement fournisseur en retard compte tout de suite
    let dt=d.echeance||t0;const retard=dt<t0;if(retard){if(d.sens==="entree"){if(days(dt)>60)continue;dt=plusJ(t0,7)}else dt=t0}if(dt>fin)continue;
    L.push({id,date:dt,sens:d.sens,montant:d.type==="avoir"?-Math.abs(m):m,tiers:tiersOf(d),ref:d.ref,type:d.type||"facture",mode:d.mode,retard,estime:d.echeance_estimee})}
  for(const x of [...fixes(debut,fin),...chantiersPrev(),...tvaPrev(debut,fin),...arcPrev()])if(x.date<=fin)L.push({...x,date:x.date<t0?t0:x.date});
  return L}
const soldeMGDS=()=>[...TR.comptes].filter(([,c])=>(c.entite||"MGDS")==="MGDS").reduce((t,[,c])=>t+(+c.solde||0),0);
const plafondMGDS=()=>[...TR.comptes].filter(([,c])=>(c.entite||"MGDS")==="MGDS").reduce((t,[,c])=>t+(+c.plafond||0),0);
function semaines(n=13){const L0=lundi(today()),fin=plusJ(L0,7*n-1),M=mouvementsPrevus(L0,fin);let s=soldeMGDS();const P=plafondMGDS(),W=[];
  for(let i=0;i<n;i++){const a=plusJ(L0,7*i),b=plusJ(a,6),X=M.filter(x=>x.date>=a&&x.date<=b),e=X.filter(x=>x.sens==="entree").reduce((t,x)=>t+x.montant,0),o=X.filter(x=>x.sens!=="entree").reduce((t,x)=>t+x.montant,0);
    const deb=s;s=s+e-o;W.push({a,b,deb,e,o,fin:s,dispo:s+P,X})}return W}
function mois(n=6){const out=[],t0=today();let s=soldeMGDS();const P=plafondMGDS();
  for(let i=0;i<n;i++){const d=new Date(t0.slice(0,7)+"-01T12:00");d.setMonth(d.getMonth()+i);const a=i?d.toISOString().slice(0,10):t0;const f=new Date(d);f.setMonth(f.getMonth()+1);f.setDate(0);const b=f.toISOString().slice(0,10);
    const X=mouvementsPrevus(a,b).filter(x=>x.date>=a&&x.date<=b),e=X.filter(x=>x.sens==="entree").reduce((t,x)=>t+x.montant,0),o=X.filter(x=>x.sens!=="entree").reduce((t,x)=>t+x.montant,0);
    const deb=s;s+=e-o;out.push({m:d.toLocaleDateString("fr-FR",{month:"long",year:"numeric"}),deb,e,o,fin:s,dispo:s+P})}return out}

// ---- import d'un relevé (CSV ou OFX) ----
const nbFr=s=>{s=String(s||"").replace(/[\s €]/g,"");if(!s)return null;if(/,\d{1,2}$/.test(s))s=s.replace(/\./g,"").replace(",",".");const v=parseFloat(s);return isNaN(v)?null:v};
const dFr=s=>{let m=String(s).match(/(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/);if(m){const y=m[3].length===2?"20"+m[3]:m[3];return`${y}-${m[2].padStart(2,"0")}-${m[1].padStart(2,"0")}`}m=String(s).match(/(\d{4})-?(\d{2})-?(\d{2})/);return m?`${m[1]}-${m[2]}-${m[3]}`:null};
function lireOFX(t){const L=[];for(const b of t.split(/<STMTTRN>/i).slice(1)){const g=k=>((b.match(new RegExp("<"+k+">([^<\\r\\n]*)","i"))||[])[1]||"").trim();
    L.push({jour:dFr(g("DTPOSTED").slice(0,8)),montant:nbFr(g("TRNAMT").replace(".",",")),libelle:[g("NAME"),g("MEMO")].filter(Boolean).join(" ")})}
  const bal=t.match(/<LEDGERBAL>[\s\S]*?<BALAMT>([^<\r\n]+)[\s\S]*?<DTASOF>(\d{8})/i);return{L,solde:bal?{v:nbFr(bal[1].replace(".",",")),le:dFr(bal[2])}:null}}
function lireCSV(t){const rows=t.split(/\r?\n/).filter(l=>l.trim());const sep=(rows.slice(0,15).join("").match(/;/g)||[]).length>=(rows.slice(0,15).join("").match(/,/g)||[]).length/2?";":",";
  const cut=l=>l.split(sep).map(x=>x.replace(/^"|"$/g,"").trim());let h=-1,cols=null;
  for(let i=0;i<Math.min(rows.length,30);i++){const c=cut(rows[i]).map(x=>x.toLowerCase());if(c.some(x=>/^date/.test(x))&&c.some(x=>/libell|d[ée]signation|op[ée]ration|description/.test(x))){h=i;cols=c;break}}
  if(h<0)return{L:[],solde:null};const ix=re=>cols.findIndex(x=>re.test(x));
  const iD=ix(/^date( d['e] ?op|$| comptable|)/),iL=ix(/libell|d[ée]signation|description/),iDe=ix(/d[ée]bit/),iCr=ix(/cr[ée]dit/),iM=ix(/^montant/),iDet=ix(/d[ée]tail|compl[ée]ment|information/);
  const L=[];for(const r of rows.slice(h+1)){const c=cut(r),j=dFr(c[iD]||"");if(!j)continue;let m=iM>=0?nbFr(c[iM]):null;
    if(m==null){const de=nbFr(c[iDe]),cr=nbFr(c[iCr]);if(de==null&&cr==null)continue;m=(cr||0)-Math.abs(de||0)}
    L.push({jour:j,montant:m,libelle:[c[iL],iDet>=0?c[iDet]:""].filter(Boolean).join(" ")})}
  const sm=t.match(/solde[^;\n]*?(\d{1,2}\/\d{1,2}\/\d{2,4})[^;\n]*;\s*"?(-?[\d\s.,]+)/i);return{L,solde:sm?{v:nbFr(sm[2]),le:dFr(sm[1])}:null}}
async function hash(s){const b=await crypto.subtle.digest("SHA-1",new TextEncoder().encode(s));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("").slice(0,24)}
// salaires : regroupés en une ligne par jour, sans nom (règle de Steven)
async function salaireRe(){let noms=[];try{const{data}=await window.sbClient.from("profils").select("nom");noms=(data||[]).map(p=>String(p.nom||"").split(/[\s(]/)[0]).filter(x=>x.length>=4)}catch(_){}
  return new RegExp("SALAIRE|\\bPAIE\\b|REMUNERATION|R[ÉE]MUN[ÉE]RATION|ACOMPTE SUR SALAIRE"+(noms.length?"|\\b("+noms.map(n=>n.normalize("NFD").replace(/[̀-ͯ]/g,"").toUpperCase()).join("|")+")\\b":""),"i")}
async function importer(compte,file){const t=await file.text(),R=/<OFX>|<STMTTRN>/i.test(t)?lireOFX(t):lireCSV(t);
  if(!R.L.length){toast("Aucun mouvement reconnu dans ce fichier : exportez le relevé au format CSV ou OFX.");return}
  const SAL=await salaireRe(),plain=s=>s.normalize("NFD").replace(/[̀-ͯ]/g,"").toUpperCase();const rows=[],sal=new Map();
  for(const x of R.L){if(x.montant<0&&SAL.test(plain(x.libelle))){sal.set(x.jour,(sal.get(x.jour)||0)+x.montant);continue}
    rows.push({id:await hash(compte+"|"+x.jour+"|"+x.montant+"|"+x.libelle),compte,jour:x.jour,montant:x.montant,libelle:x.libelle.slice(0,300),data:{}})}
  for(const[j,m]of sal)rows.push({id:await hash(compte+"|"+j+"|salaires"),compte,jour:j,montant:Math.round(m*100)/100,libelle:"Salaires et charges (regroupés)",data:{categorie:"Salaires"}});
  const{error}=await window.sbClient.from("treso_lignes").upsert(rows,{onConflict:"id",ignoreDuplicates:true});if(error){toast("Import refusé : "+error.message);return}
  const c={...(TR.comptes.get(compte)||{})};if(R.solde&&R.solde.v!=null){c.solde=R.solde.v;c.solde_le=R.solde.le}c.import_le=today();await putCompte(compte,c);
  await load();const n=await rapprocher();
  toast(`${R.L.length} mouvements lus${sal.size?" · salaires regroupés":""}${n?" · "+n+" rapprochés":""}${R.solde?"":" · indiquez le solde du relevé"}.`);draw()}
// rapprochement : un crédit = une facture client du même montant ; un débit = une facture fournisseur, ou un lot de traites
// du même fournisseur à la même échéance
async function rapprocher(){let n=0;const libres=TR.lignes.filter(l=>!(l.data&&l.data.rapp));const ouv=[...TR.ech].filter(([,d])=>d.kind!=="fixe"&&ouverte(d));
  const plain=s=>String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toUpperCase();
  for(const l of libres){const m=Math.abs(+l.montant),sens=l.montant>0?"entree":"sortie",lib=plain(l.libelle);let hit=null;
    const cand=ouv.filter(([,d])=>d.sens===sens&&Math.abs(montantDu(d)-m)<0.02);
    hit=cand.find(([,d])=>d.tiers&&lib.includes(plain(d.tiers).split(" ")[0]))||(cand.length===1?cand[0]:null);
    let lot=null;if(!hit&&sens==="sortie"){const g=new Map();ouv.filter(([,d])=>d.sens==="sortie"&&d.echeance&&Math.abs(new Date(d.echeance)-new Date(l.jour))<6*864e5).forEach(([id,d])=>{const k=d.tiers+"|"+d.echeance;if(!g.has(k))g.set(k,[]);g.get(k).push([id,d])});
      for(const G of g.values()){const s=G.reduce((t,[,d])=>t+montantDu(d),0);if(Math.abs(s-m)<0.05){lot=G;break}}}
    const H=hit?[hit]:lot;if(!H)continue;
    for(const[id,d]of H){await putEch(id,{...d,statut:"payee",paye_le:l.jour,ligne:l.id});const k=ouv.findIndex(x=>x[0]===id);if(k>=0)ouv.splice(k,1)}
    await window.sbClient.from("treso_lignes").update({data:{...(l.data||{}),rapp:H.map(x=>x[0])}}).eq("id",l.id);l.data={...(l.data||{}),rapp:H.map(x=>x[0])};n++;
    // facture client réglée : l'étape « Payé » du chantier se coche si c'est le solde
    for(const[,d]of H)if(d.sens==="entree"&&d.type==="facture"&&d.devis){for(const[cid,j]of jobs)if(cid.includes(d.devis.slice(0,10))&&!(j.steps||{}).paye){const v={d:l.jour,by:me||""};jobs.set(cid,{...j,steps:{...(j.steps||{}),paye:v}});save(cid,{steps:{paye:v}})}}}
  return n}

// ---- affichage ----
function barres(W){const max=Math.max(1,...W.map(w=>Math.max(Math.abs(w.fin),Math.abs(w.dispo)))),H=140,y=v=>H/2-v/max*(H/2-8),bw=100/W.length;
  return`<svg viewBox="0 0 100 ${H}" preserveAspectRatio="none" class="trsvg" role="img" aria-label="Solde prévu par semaine"><line x1="0" x2="100" y1="${y(0)}" y2="${y(0)}" class="tr0"/>
   ${W.map((w,i)=>`<rect x="${i*bw+bw*.15}" width="${bw*.7}" y="${Math.min(y(0),y(w.fin))}" height="${Math.abs(y(w.fin)-y(0))}" class="${w.fin>=0?"trp":w.dispo>=0?"tro":"trr"}"><title>Semaine du ${frc(w.a)} : solde ${eur(w.fin)} · disponible ${eur(w.dispo)}</title></rect>`).join("")}
   <polyline fill="none" class="trdispo" points="${W.map((w,i)=>`${i*bw+bw/2},${y(w.dispo)}`).join(" ")}"/></svg>`}
function draw(){const el=document.getElementById("trBox");if(!el)return;el.innerHTML=html();}
function html(){
  if(TR.ok===null){load().then(draw);return`<p class="sub">Chargement de la trésorerie…</p>`}
  if(TR.ok===false)return`<p class="afr">La trésorerie n'est pas encore installée dans la base : passez outil/tresorerie.sql (Supabase, SQL Editor).</p><p class="sub">${esc(TR.err||"")}</p>`;
  const W=semaines(13),Mo=mois(6),P=plafondMGDS(),S=soldeMGDS(),alerte=W.find(w=>w.dispo<0),t0=today();
  const C=[...TR.comptes].map(([id,c])=>`<div class="trc"><b>${esc(c.banque||id)}</b><span class="sub">${esc(c.nom||"")}${c.entite&&c.entite!=="MGDS"&&c.entite!==c.nom?" · "+esc(c.entite):""}${c.entite&&c.entite!=="MGDS"?` <small>(hors prévision MGDS)</small>`:""}</span>
     <label>Solde<input type="number" step="any" inputmode="decimal" data-trsolde="${esc(id)}" value="${c.solde??""}" placeholder="à saisir"></label><span class="sub">${c.solde_le?"au "+fr(c.solde_le):"saisi à la main"}${c.import_le?" · relevé importé le "+fr(c.import_le):""}</span>
     ${+c.plafond?`<span>Court terme ${eur(c.plafond)} · <b class="${(+c.solde||0)+(+c.plafond)<0?"afr":""}">disponible ${eur((+c.solde||0)+(+c.plafond))}</b></span>`:""}
     <label class="btn ghost">📥 Importer un relevé (CSV, OFX)<input type="file" accept=".csv,.ofx,.qfx,.txt" hidden data-trimp="${esc(id)}"></label></div>`).join("");
  const enc=[...TR.ech].filter(([,d])=>d.sens==="entree"&&d.kind!=="fixe"&&ouverte(d)&&montantDu(d)>0.5).sort((a,b)=>String(a[1].echeance).localeCompare(String(b[1].echeance)));
  const pay=[...TR.ech].filter(([,d])=>d.sens==="sortie"&&d.kind!=="fixe"&&ouverte(d)&&montantDu(d)>0.5).sort((a,b)=>String(a[1].echeance||"9").localeCompare(String(b[1].echeance||"9")));
  const sem=new Map();pay.forEach(([id,d])=>{const k=d.echeance&&d.echeance>=t0?lundi(d.echeance):(d.echeance?"retard":"sans");if(!sem.has(k))sem.set(k,[]);sem.get(k).push([id,d])});
  const ligne=(id,d)=>`<tr class="${d.echeance&&d.echeance<t0?"trlate":""}"><td><input type="date" min="2000-01-01" max="2099-12-31" data-trech="${esc(id)}|echeance" value="${esc(d.echeance||"")}" aria-label="Échéance">${d.echeance_estimee&&!d.manuel?` <small class="sub">estimée</small>`:""}${d.manuel?` <small class="sub">corrigée</small>`:""}</td><td>${esc(tiersOf(d)||"?")}</td><td><small>${esc(d.ref||"")}</small></td><td>${esc(d.mode||"")}</td>
    <td class="n">${d.ttc==null?`<input type="number" step="any" inputmode="decimal" data-trech="${esc(id)}|ttc" placeholder="montant TTC" style="max-width:110px">`:eur2(montantDu(d))}</td>
    <td><button type="button" class="btn ghost small" data-trpaye="${esc(id)}">${d.sens==="entree"?"Encaissée":"Payée"}</button> <button type="button" class="btn ghost small" data-trdoc="${esc(d.doc||"")}" ${d.doc?"":"disabled"}>PDF</button></td></tr>`;
  const fx=[...TR.ech].filter(([,d])=>d.kind==="fixe");
  const nonR=TR.lignes.filter(l=>!(l.data&&l.data.rapp)&&!(l.data&&l.data.categorie)).slice(0,40);
  return`<div class="trtop">${C}</div>
   <div class="trk"><span>Solde MGDS <b>${eur(S)}</b></span><span>Court terme autorisé <b>${eur(P)}</b></span><span>Disponible aujourd'hui <b class="${S+P<0?"afr":""}">${eur(S+P)}</b></span>
     ${alerte?`<span class="trwarn">⚠ Dépassement des autorisations prévu semaine du ${fr(alerte.a)} (${eur(alerte.dispo)})</span>`:`<span class="trok">Pas de dépassement prévu sur 13 semaines</span>`}</div>
   <div class="chips">${[["prev","Prévision"],["payer","À payer ("+pay.length+")"],["encaisser","À encaisser ("+enc.length+")"],["fixes","Charges fixes"],["banque","Banque"+(nonR.length?" ("+nonR.length+" à classer)":"")]].map(([k,l])=>`<button class="chip" data-trvue="${k}" aria-pressed="${TR.vue===k}">${l}</button>`).join("")}</div>
   ${TR.vue==="prev"?`<label class="trchk"><input type="checkbox" data-trprevarc ${TR.prevArc?"checked":""}> Anticiper les factures fournisseurs à venir (ARC des chantiers pas encore livrés, payées à la livraison + 45 j)</label>
     <label class="trchk"><input type="checkbox" data-trprevch ${TR.prevCh?"checked":""}> Ajouter les acomptes et soldes à facturer des chantiers à venir (estimés, TTC ≈ HT × 1,1 : à manier avec prudence)</label><h3>13 semaines</h3>${barres(W)}<p class="sub">Barres : solde prévu en fin de semaine (bleu positif, orange dans le court terme, rouge au-delà). Trait : disponible avec le court terme.</p>
     <div class="tbl"><table class="trtab"><thead><tr><th>Semaine du</th><th class="n">Début</th><th class="n">Encaissements</th><th class="n">Décaissements</th><th class="n">Fin</th><th class="n">Disponible</th></tr></thead><tbody>
     ${W.map((w,i)=>`<tr class="${w.dispo<0?"trlate":""}"><td><details><summary>${fr(w.a)}</summary>${w.X.sort((a,b)=>a.date.localeCompare(b.date)).map(x=>`<div class="sub">${frc(x.date)} ${x.sens==="entree"?"+":"−"}${eur(x.montant)} · ${esc(x.tiers||"")} ${esc(x.type||"")}${x.retard?" (en retard)":""}${x.estime?" (estimé)":""}</div>`).join("")||`<div class="sub">rien de prévu</div>`}</details></td><td class="n">${eur(w.deb)}</td><td class="n">${eur(w.e)}</td><td class="n">${eur(w.o)}</td><td class="n"><b>${eur(w.fin)}</b></td><td class="n">${eur(w.dispo)}</td></tr>`).join("")}</tbody></table></div>
     <h3>6 mois</h3><div class="tbl"><table class="trtab"><thead><tr><th>Mois</th><th class="n">Encaissements</th><th class="n">Décaissements</th><th class="n">Fin de mois</th><th class="n">Disponible</th></tr></thead><tbody>${Mo.map(m=>`<tr class="${m.dispo<0?"trlate":""}"><td>${m.m}</td><td class="n">${eur(m.e)}</td><td class="n">${eur(m.o)}</td><td class="n"><b>${eur(m.fin)}</b></td><td class="n">${eur(m.dispo)}</td></tr>`).join("")}</tbody></table></div>
     <p class="sub">Encaissements : factures de vente non réglées (à leur échéance ; en retard = cette semaine), acomptes à facturer (40 % des chantiers signés sans facture d'acompte) et soldes après la pose (estimés, TTC ≈ HT × 1,1). Décaissements : factures fournisseurs à leur échéance (traites, LCR, virements, prélèvements) et charges fixes.</p>`:""}
   ${TR.vue==="payer"?[...sem].sort((a,b)=>({retard:"0",sans:"z"}[a[0]]||a[0]).localeCompare({retard:"0",sans:"z"}[b[0]]||b[0])).map(([k,L])=>`<h3>${k==="retard"?"⚠ Échéance passée, non payée":k==="sans"?"Sans échéance":"Semaine du "+fr(k)} · ${eur(L.reduce((t,[,d])=>t+montantDu(d),0))}${k!=="retard"&&k!=="sans"?` <small class="sub">dont traites / LCR ${eur(L.filter(([,d])=>/LCR|Traite/.test(d.mode||"")).reduce((t,[,d])=>t+montantDu(d),0))}</small>`:""}</h3>
     <div class="tbl"><table class="trtab"><tbody>${L.map(([id,d])=>ligne(id,d)).join("")}</tbody></table></div>`).join("")||`<p class="sub">Rien à payer dans l'échéancier.</p>`:""}
   ${TR.vue==="encaisser"?`<div class="tbl"><table class="trtab"><thead><tr><th>Échéance</th><th>Client</th><th>Facture</th><th></th><th class="n">Reste dû</th><th></th></tr></thead><tbody>${enc.map(([id,d])=>ligne(id,d)).join("")}</tbody></table></div>
     ${enc.some(([,d])=>d.echeance&&days(d.echeance)>60)?`<p class="sub">Factures en retard de plus de 60 jours : <b>pas comptées dans la prévision</b>. Si elles sont réglées, cliquez « Encaissée » ; sinon, relance ou contentieux.</p>`:""}
     ${(()=>{const P=[...jobs].filter(([,j])=>!done(j)&&sd(j,"pose")&&!sd(j,"facture"));return P.length?`<h3>Chantiers posés, facture non cochée (${P.length})</h3><p class="sub">Pas dans la prévision tant que la facture n'est pas faite : à facturer, ou à cocher « Facturé » si c'est déjà fait.</p><ul class="trpl">${P.map(([id,j])=>`<li><button type="button" class="lnk" data-acopen="${esc(id)}">${esc(j.client||id)}</button> <span class="sub">posé le ${fr(sd(j,"pose"))}</span></li>`).join("")}</ul>`:""})()}
     ${enc.some(([,d])=>d.echeance<t0)?`<p class="sub">En rouge : échéance dépassée. Pensez à relancer.</p>`:""}`:""}
   ${TR.vue==="fixes"?`<p class="sub">Charges qui reviennent chaque mois, trimestre ou année. Les salaires en une seule ligne globale. Elles entrent dans la prévision.</p>
     ${(()=>{const Q=tvaTrimestres().slice(-3),f=tvaFixe();return Q.length?`<div class="trtva"><b>TVA estimée d'après les factures lues</b>${Q.map(q=>`<div>${q.k.replace("-"," ")} : collectée ${eur(q.coll)} − déductible ${eur(q.ded)} = <b>${eur(q.du)}</b> à payer vers le ${fr(q.date)} <small class="sub">(${q.n} factures)</small></div>`).join("")}<small class="sub">${f&&+f[1].montant?"Un montant est saisi sur la ligne « TVA » ci-dessous : c'est lui qui compte dans la prévision.":"Laissez la ligne « TVA » sans montant pour utiliser cette estimation, ou saisissez le montant de la déclaration quand vous le connaissez. Les factures antérieures au dossier COMPTABILITE manquent : l'estimation du trimestre en cours peut être basse."}</small></div>`:""})()}
     <div class="tbl"><table class="trtab"><thead><tr><th>Libellé</th><th class="n">Montant</th><th>Jour</th><th>Fréquence</th><th></th></tr></thead><tbody>
     ${fx.map(([id,d])=>`<tr data-trfx="${esc(id)}"><td><input type="text" data-k="libelle" value="${esc(d.libelle||"")}"></td><td class="n"><input type="number" step="any" inputmode="decimal" data-k="montant" value="${d.montant??""}" style="max-width:110px"></td><td><input type="number" min="1" max="28" data-k="jour" value="${d.jour||5}" style="max-width:60px"></td>
       <td><select data-k="freq">${[["mois","Mensuelle"],["trim","Trimestrielle"],["an","Annuelle"]].map(([v,l])=>`<option value="${v}" ${(d.freq||"mois")===v?"selected":""}>${l}</option>`).join("")}</select>${d.freq&&d.freq!=="mois"?` <select data-k="mois" aria-label="Premier mois">${[1,2,3,4,5,6,7,8,9,10,11,12].map(m=>`<option ${+(d.mois||1)===m?"selected":""}>${m}</option>`).join("")}</select>`:""}</td><td><button type="button" class="btn ghost small" data-trfxoff="${esc(id)}">${d.montant?"Retirer":""}</button></td></tr>`).join("")}</tbody></table></div>
     <button type="button" class="btn ghost" data-trfxadd="1">＋ Ajouter une charge</button> <button type="button" class="btn ${fx.length?"ghost":""}" data-trfxbase="1">${fx.length?"Compléter avec les lignes habituelles manquantes":"Proposer la liste habituelle"}</button>`:""}
   ${TR.vue==="banque"?`<p class="sub">Mouvements importés non rapprochés d'une facture. Les salaires sont regroupés en une ligne, sans nom.</p>${nonR.length?`<div class="tbl"><table class="trtab"><tbody>${nonR.map(l=>`<tr><td>${fr(l.jour)}</td><td><small>${esc(TR.comptes.get(l.compte)?.banque||l.compte)}</small></td><td>${esc(l.libelle)}</td><td class="n ${l.montant<0?"":"trin"}">${eur2(l.montant)}</td>
       <td><select data-trcat="${esc(l.id)}"><option value="">Classer…</option>${["Fournisseur","Client","Salaires","URSSAF / charges sociales","TVA / impôts","Loyer","Banque / agios","Emprunt","Leasing","Assurance","Carburant / véhicules","Autre"].map(c=>`<option>${c}</option>`).join("")}</select></td></tr>`).join("")}</tbody></table></div>`:`<p class="sub">Tout est rapproché ou classé.</p>`}`:""}`}
window.tresoHtml=()=>`<div id="trBox">${html()}</div>`;

document.addEventListener("click",async e=>{const t=e.target.closest&&e.target.closest("[data-trvue],[data-trpaye],[data-trdoc],[data-trfxadd],[data-trfxbase],[data-trfxoff]");if(!t||!document.getElementById("trBox")||!document.getElementById("trBox").contains(t))return;
  if(t.dataset.trvue){TR.vue=t.dataset.trvue;draw();return}
  if(t.dataset.trpaye){const id=t.dataset.trpaye,d=TR.ech.get(id);if(!d)return;if(!confirm(`${d.sens==="entree"?"Encaissée":"Payée"} : ${d.tiers||""} ${eur2(montantDu(d))} ?`))return;await putEch(id,{...d,statut:"payee",paye_le:today(),paye_par:me||""});draw();return}
  if(t.dataset.trdoc){const{data}=await window.sbClient.storage.from("compta").createSignedUrl(t.dataset.trdoc,600);if(data)window.open(data.signedUrl,"_blank");else toast("PDF inaccessible.");return}
  if(t.dataset.trfxadd){await putEch("fx_"+Date.now().toString(36),{kind:"fixe",sens:"sortie",libelle:"",montant:"",jour:5,freq:"mois"});draw();return}
  if(t.dataset.trfxbase){const B=[["Salaires et charges (global)",5,"mois"],["URSSAF",15,"mois"],["Retraite / prévoyance",15,"trim",1],["Prélèvement à la source",15,"mois"],["TVA",24,"trim",1],["Loyer SCI Les Roulettes",5,"mois"],["Échéances d'emprunts",5,"mois"],["Intérêts et frais du court terme",30,"mois"],["Leasings véhicules",5,"mois"],["Carburant",10,"mois"],["Assurances",10,"mois"],["Expert-comptable",10,"mois"],["Téléphone / informatique",5,"mois"],["CFE",15,"an",12],["Acomptes d'impôt sur les sociétés",15,"trim",3],["Taxe sur les véhicules",25,"an",1]];
    const deja=new Set([...TR.ech.values()].filter(d=>d.kind==="fixe").map(d=>(d.libelle||"").toLowerCase()));
    for(const[l,j,f,m]of B)if(!deja.has(l.toLowerCase()))await putEch("fx_"+Math.random().toString(36).slice(2,10),{kind:"fixe",sens:"sortie",libelle:l,montant:"",jour:j,freq:f,mois:m});draw();return}
  if(t.dataset.trfxoff){const id=t.dataset.trfxoff,d=TR.ech.get(id);await putEch(id,{...d,montant:""});draw()}});
document.addEventListener("change",async e=>{const t=e.target;if(!t.dataset||!document.getElementById("trBox")||!document.getElementById("trBox").contains(t))return;
  if(t.dataset.trprevch!==undefined){TR.prevCh=t.checked;draw();return}
  if(t.dataset.trprevarc!==undefined){TR.prevArc=t.checked;draw();return}
  if(t.dataset.trimp){const f=t.files[0];t.value="";if(f)importer(t.dataset.trimp,f);return}
  if(t.dataset.trech){const[id,k]=t.dataset.trech.split("|"),d={...TR.ech.get(id)};if(!d)return;d[k]=k==="ttc"?(t.value===""?null:+String(t.value).replace(",",".")):t.value;if(k==="ttc"&&d.sens==="entree")d.reste=d[k];d.manuel=true;d.ok=d.ttc!=null&&!!d.echeance;await putEch(id,d);draw();return}
  if(t.dataset.trsolde){const id=t.dataset.trsolde,c={...(TR.comptes.get(id)||{}),solde:t.value===""?null:+String(t.value).replace(",","."),solde_le:today()};await putCompte(id,c);draw();return}
  if(t.dataset.trcat){const l=TR.lignes.find(x=>x.id===t.dataset.trcat);if(!l||!t.value)return;l.data={...(l.data||{}),categorie:t.value};await window.sbClient.from("treso_lignes").update({data:l.data}).eq("id",l.id);draw();return}
  const fx=t.closest("[data-trfx]");if(fx&&t.dataset.k){const id=fx.dataset.trfx,d={...TR.ech.get(id)};d[t.dataset.k]=t.type==="number"?(t.value===""?"":+t.value):t.value;await putEch(id,d);draw()}});
// ---- alertes de Marine sur l'Accueil (Steven, 07/12/2026 : « ajoute dans les alertes de Marine les éléments dont tu as besoin ») ----
window.tresoAlertes=()=>{if(TR.ok!==true)return[];const A=[],t0=today(),ech=[...TR.ech.values()];
  const mg=[...TR.comptes].filter(([,c])=>(c.entite||"MGDS")==="MGDS");
  const vieux=mg.filter(([,c])=>c.solde==null||!c.solde_le||days(c.solde_le)>7).map(([,c])=>c.banque);
  if(vieux.length)A.push({t:`Solde à mettre à jour (plus de 7 jours ou jamais saisi) : ${vieux.join(", ")} — importez le relevé ou saisissez le solde du jour`,v:"prev"});
  const imp=mg.filter(([,c])=>!c.import_le||days(c.import_le)>7).map(([,c])=>c.banque);
  if(imp.length&&!vieux.length)A.push({t:`Relevé à importer (export CSV ou OFX de la semaine) : ${imp.join(", ")}`,v:"banque"});
  const fx=ech.filter(d=>d.kind==="fixe");
  if(!fx.length)A.push({t:"Charges fixes à remplir (salaires en global, URSSAF, loyer, emprunts, leasings…) : sans elles la prévision est trop optimiste",v:"fixes"});
  else{const vides=fx.filter(d=>!(+d.montant)&&!/^TVA/i.test(d.libelle||"")&&!/imp[ôo]t sur les soci|taxe sur les v/i.test(d.libelle||"")).map(d=>d.libelle).filter(Boolean);
    if(vides.length)A.push({t:`Montants à saisir dans les charges fixes : ${vides.slice(0,6).join(", ")}${vides.length>6?"…":""}`,v:"fixes"})}
  const inc=ech.filter(d=>d.kind!=="fixe"&&ouverte(d)&&(d.ttc==null||!d.echeance));
  if(inc.length)A.push({t:`${inc.length} facture${inc.length>1?"s":""} illisible${inc.length>1?"s":""} ou sans échéance : montant ou date à compléter`,v:"payer"});
  const est=ech.filter(d=>d.kind!=="fixe"&&ouverte(d)&&d.echeance_estimee&&!d.manuel);
  if(est.length)A.push({t:`${est.length} échéance${est.length>1?"s":""} fournisseur estimée${est.length>1?"s":""} (30 j fin de mois) : à vérifier`,v:"payer"});
  const ech5=ech.filter(d=>d.sens==="sortie"&&d.kind!=="fixe"&&ouverte(d)&&d.echeance&&days(d.echeance)>5);
  if(ech5.length)A.push({t:`${ech5.length} facture${ech5.length>1?"s":""} fournisseur échue${ech5.length>1?"s":""} sans paiement noté (${eur(ech5.reduce((t,d)=>t+montantDu(d),0))}) : « Payée » si réglée, sinon à payer`,v:"payer"});
  const cl=ech.filter(d=>d.sens==="entree"&&ouverte(d)&&montantDu(d)>0.5&&d.echeance&&days(d.echeance)>15);
  if(cl.length)A.push({t:`${cl.length} facture${cl.length>1?"s":""} client en retard de plus de 15 jours (${eur(cl.reduce((t,d)=>t+montantDu(d),0))}) : relancer, ou « Encaissée » si réglée`,v:"encaisser"});
  const nonR=TR.lignes.filter(l=>!(l.data&&l.data.rapp)&&!(l.data&&l.data.categorie));
  if(nonR.length)A.push({t:`${nonR.length} mouvement${nonR.length>1?"s":""} de banque à classer`,v:"banque"});
  const tq=tvaTrimestres().find(q=>q.du>0&&q.date>=t0&&days(q.date)>=-30);if(tq&&!(tvaFixe()&&+tvaFixe()[1].montant))A.push({t:`TVA ${tq.k.replace("-"," ")} estimée ${eur(tq.du)} à payer vers le ${fr(tq.date)} : à confirmer avec la déclaration`,v:"fixes"});
  const W=semaines(13),al=W.find(w=>w.dispo<0);if(al)A.push({t:`⚠ Dépassement des autorisations prévu semaine du ${fr(al.a)} (${eur(al.dispo)})`,v:"prev"});
  const tr7=ech.filter(d=>d.sens==="sortie"&&ouverte(d)&&/LCR|Traite|Prélèvement/.test(d.mode||"")&&d.echeance&&d.echeance>=t0&&days(d.echeance)>=-7);
  if(tr7.length)A.push({t:`Cette semaine : ${tr7.length} traite${tr7.length>1?"s":""} / LCR / prélèvement${tr7.length>1?"s":""} pour ${eur(tr7.reduce((t,d)=>t+montantDu(d),0))} : vérifier la provision`,v:"payer"});
  return A};
window.tresoOuvrir=v=>{TR.vue=v||"prev";if(typeof dirTab!=="undefined")dirTab="tresorerie";if(window.showTab)showTab("direction")};
// chargement au démarrage pour la Direction (alertes de l'Accueil)
(function go(n){if(!window.sbClient||!window.dirDb||typeof jobs==="undefined"||!jobs.size){if(n<40)setTimeout(()=>go(n+1),700);return}if(!dirDb.ok())return;
  load().then(()=>{if(window.acRender&&!document.getElementById("tab-accueil").hidden)acRender()})})(0);
window.tresoDebug=()=>semaines(13);
window.tresoReload=()=>{TR.ok=null;draw()};
})();
