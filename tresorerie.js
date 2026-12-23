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
const TR={etat:"att",prevCh:false,prevArc:true,ok:null,comptes:new Map(),lignes:[],ech:new Map(),edit:null,imp:null,vue:"prev"};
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
// fournisseur : corrigé par Marine (tiers_m), lu sur la facture, sinon nom du dossier serveur (Marine, 22/12/2026)
const dossierOf=d=>{const m=/Factures fournisseurs\/([^/]+)\//i.exec(d.doc||"");return m?m[1]:""};
const tiersOf=d=>{if(d.tiers_m)return d.tiers_m;if(d.tiers)return d.tiers;if(d.sens==="sortie"&&dossierOf(d))return dossierOf(d);if(d.devis){const n=d.devis.slice(0,10);for(const[id,j]of jobs)if(id.includes(n)||(j.client||"").includes(n)||(j.docs||[]).some(x=>(x.name||"").includes(n)))return j.client}return d.devis||""};
// chantier d'une facture fournisseur (Marine, 10/12/2026 : « rapprochement avec les débours de chantier si la facture a la
// référence ») : choisi par Marine (d.chantier ; "-" = aucun chantier), sinon reconnu dans les références lues par
// outil/tresorerie.py (« Réf. Cde : MANCOSU », « V/REF : BIALEX PELICAN ») ou un n° de devis cité. Plusieurs chantiers
// possibles : rien d'automatique, Marine choisit.
const plainU=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase();
const STOPW=new Set("SCI SARL SAS MGDS CONSTRUCTION CONSTRUCTIONS GLOBALE ENGINEERING IMMOBILIER VOLET VOLETS STORES STORE BUREAU VILLA LOFTS AGCR PORTE SAFETY STANDING ATELIER ATELIERS LEON GROSSE EIFFAGE SGTI HENRI BERNARD BERNADETTE FOYER LARGHI CHEZ AVEC POUR RUE DANS AUX DES LES QUI SAV CABINET".split(" "));
const motsU=s=>plainU(s).split(/[^A-Z0-9]+/).filter(w=>w.length>=4&&!/^\d+$/.test(w)&&!/^D\d{9}/.test(w)&&!STOPW.has(w));
let chTok=null,chTokN=0;
function chTokens(){if(chTok&&chTokN===jobs.size)return chTok;chTok=[];chTokN=jobs.size;for(const[id,j]of jobs)chTok.push([id,new Set(motsU(id.replace(/-/g," ")+" "+(j.client||""))),plainU(id+" "+(j.client||""))]);return chTok}
function chantierAuto(d){if(d.sens!=="sortie")return{id:"",cands:[]};const W=motsU(d.refs||"");const S=[];
  for(const[id,T,txt]of chTokens()){let sc=0;for(const w of W)for(const t of T)if(w===t||(t.length>=5&&w.length>=5&&Math.abs(w.length-t.length)<=1&&(w.startsWith(t)||t.startsWith(w)))){sc++;break}
    for(const dv of d.devis_cites||[])if(txt.includes(dv))sc+=10;if(sc)S.push([id,sc])}
  S.sort((a,b)=>b[1]-a[1]);if(S.length===1||(S.length>1&&S[0][1]>S[1][1]&&S[0][1]>=10))return{id:S[0][0],cands:S.map(x=>x[0])};return{id:"",cands:S.map(x=>x[0])}}
const chantierOf=d=>d.chantier==="-"?"":d.chantier&&jobs.has(d.chantier)?d.chantier:chantierAuto(d).id;
const htOf=d=>d.ttc==null?0:d.tva!=null?(+d.ttc)-(+d.tva):(+d.ttc)/1.2;
// achats réels HT par chantier, d'après les factures fournisseurs de Marine (pour Rentabilité et Déboursés)
window.tresoAchatsChantier=()=>{const o={};if(TR.ok!==true)return o;for(const d of TR.ech.values()){if(d.sens!=="sortie"||d.kind==="fixe"||d.statut==="annulee")continue;const c=chantierOf(d);if(c)o[c]=(o[c]||0)+htOf(d)}return o};
window.tresoFacturesChantier=id=>TR.ok!==true?[]:[...TR.ech.values()].filter(d=>d.sens==="sortie"&&d.kind!=="fixe"&&d.statut!=="annulee"&&chantierOf(d)===id);
const montantDu=d=>d.sens==="entree"?(d.reste!=null?+d.reste:+d.ttc||0):(+d.ttc||0)-(+d.paye||0);
// Marine (10/12/2026) : « certains montants varient en fonction des mois (ENERGEO, ULYS, URSSAF, CIBTP…) » et « une case
// que je note quand le prélèvement est passé ». d.montants = {"2026-12": 1234} (montant du mois, sinon le montant habituel),
// d.passes = {"2026-12": "2026-12-05"} (passé : déjà dans le solde de la banque, plus dans la prévision).
// Une charge du mois en cours dont la date est dépassée et qui n'est pas pointée « passée » compte aujourd'hui (prudence).
const ymOf=d=>d.slice(0,7);
function occ(d,ym){const pas=d.freq==="trim"?3:d.freq==="an"?12:1,mois0=d.mois?(+d.mois-1):0,m=+ym.slice(5,7)-1;
  if(pas>1&&((m-mois0)%pas+pas)%pas)return null;return ym+"-"+String(Math.min(+d.jour||1,28)).padStart(2,"0")}
const montantMois=(d,ym)=>{const v=d.montants&&d.montants[ym];return v!==undefined&&v!==""&&v!==null?+v:+d.montant||0};
function fixes(debut,fin){const out=[],t0=today(),m0=ymOf(t0)+"-01",a=debut<m0?debut:m0;
  for(const[id,d]of TR.ech){if(d.kind!=="fixe")continue;
    for(let x=new Date(a.slice(0,7)+"-01T12:00");x.toISOString().slice(0,10)<=fin;x.setMonth(x.getMonth()+1)){const ym=x.toISOString().slice(0,7),dt=occ(d,ym);if(!dt)continue;
      const mt=montantMois(d,ym);if(!(mt>0)||(d.passes&&d.passes[ym]))continue;
      if(dt<debut&&!(ymOf(dt)===ymOf(t0)&&dt<t0))continue;if(dt>fin)continue;
      out.push({id,date:dt<t0?t0:dt,sens:d.sens||"sortie",montant:mt,tiers:d.libelle,type:"fixe",mode:d.mode||"",retard:dt<t0})}}return out}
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
    // priorité au nom : facture du même fournisseur, puis charge fixe du même nom (ENERGEO, ULYS, URSSAF…, à 7 jours de sa
    // date du mois -> pointée « passée » avec le montant réel), le montant seul en dernier (un prélèvement ULYS de 176,40 €
    // n'est pas la facture d'hôtel de 176,42 €)
    hit=cand.find(([,d])=>d.tiers&&lib.includes(plain(d.tiers).split(" ")[0]))||null;
    const ym=l.jour.slice(0,7);let fx=null;
    if(!hit&&sens==="sortie")for(const[id,d]of TR.ech){if(d.kind!=="fixe"||(d.passes&&d.passes[ym]))continue;const dt=occ(d,ym);if(!dt||Math.abs(new Date(dt)-new Date(l.jour))>7*864e5)continue;
      const w=motsU(d.libelle||"")[0];if(w&&lib.includes(w)){fx=[id,d];break}}
    if(fx){const[id,d]=fx,nd={...d,passes:{...(d.passes||{}),[ym]:l.jour}};if(Math.abs(montantMois(d,ym)-m)>0.01)nd.montants={...(d.montants||{}),[ym]:m};await putEch(id,nd);
      await window.sbClient.from("treso_lignes").update({data:{...(l.data||{}),rapp:["fx:"+id]}}).eq("id",l.id);l.data={...(l.data||{}),rapp:["fx:"+id]};n++;continue}
    if(!hit&&cand.length===1)hit=cand[0];
    let lot=null;if(!hit&&sens==="sortie"){const g=new Map();ouv.filter(([,d])=>d.sens==="sortie"&&d.echeance&&Math.abs(new Date(d.echeance)-new Date(l.jour))<6*864e5).forEach(([id,d])=>{const k=d.tiers+"|"+d.echeance;if(!g.has(k))g.set(k,[]);g.get(k).push([id,d])});
      for(const G of g.values()){const s=G.reduce((t,[,d])=>t+montantDu(d),0);if(Math.abs(s-m)<0.05){lot=G;break}}}
    const H=hit?[hit]:lot;
    if(!H)continue;
    for(const[id,d]of H){await putEch(id,{...d,statut:"payee",paye_le:l.jour,ligne:l.id});const k=ouv.findIndex(x=>x[0]===id);if(k>=0)ouv.splice(k,1)}
    await window.sbClient.from("treso_lignes").update({data:{...(l.data||{}),rapp:H.map(x=>x[0])}}).eq("id",l.id);l.data={...(l.data||{}),rapp:H.map(x=>x[0])};n++;
    // facture client réglée : l'étape « Payé » du chantier se coche si c'est le solde
    for(const[,d]of H)if(d.sens==="entree"&&d.type==="facture"&&d.devis){for(const[cid,j]of jobs)if(cid.includes(d.devis.slice(0,10))&&!(j.steps||{}).paye){const v={d:l.jour,by:me||""};jobs.set(cid,{...j,steps:{...(j.steps||{}),paye:v}});save(cid,{steps:{paye:v}})}}}
  return n}

// ---- import de la liste des charges (Marine, 10/12/2026 : « j'ai une liste énorme, est-il possible de télécharger via un excel ? ») ----
// 1re feuille ; ligne d'en-tête reconnue (libellé / charge / fournisseur…, montant, jour ou date, fréquence, mode) ; colonnes de
// mois (« janv. 2027 », « févr. », « 03/2027 ») -> montant de ce mois. Sans en-tête : 1re colonne = libellé, 1er nombre = montant.
function moisCol(h){const x=plainU(h).toLowerCase().trim();let m=-1,y=null;const a=x.match(/^(\d{1,2})[\/.-](\d{4})$/);
  if(a){m=+a[1]-1;y=+a[2]}else{const k=x.match(/^(janv|fev|mars|avr|mai|juin|juil|aout|sep|oct|nov|dec)[a-z]*\.?\s*(\d{4}|\d{2})?$/);if(!k)return null;
    m=["janv","fev","mars","avr","mai","juin","juil","aout","sep","oct","nov","dec"].indexOf(k[1]);if(k[2])y=+(k[2].length===2?"20"+k[2]:k[2])}
  if(m<0||m>11)return null;const t=today(),cy=+t.slice(0,4),cm=+t.slice(5,7)-1;if(!y)y=m>=cm?cy:cy+1;return y+"-"+String(m+1).padStart(2,"0")}
const freqOf=v=>{const x=plainU(v);return/TRIM/.test(x)?"trim":/ANN|^AN$|ANNUEL/.test(x)?"an":"mois"};
async function importCharges(file){try{
  if(!window.XLSX)await new Promise((ok,ko)=>{const sc=document.createElement("script");sc.src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";sc.onload=ok;sc.onerror=()=>ko(new Error("le lecteur Excel ne s'est pas chargé (connexion ?)"));document.head.appendChild(sc)});
  const wb=XLSX.read(await file.arrayBuffer(),{type:"array",cellDates:true}),R=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:true,defval:""});
  const txt=v=>v instanceof Date?v.toISOString().slice(0,10):String(v??"").trim(),num=v=>typeof v==="number"?v:nbFr(txt(v).replace(/[^\d,.\-]/g,""));
  let h=-1;for(let i=0;i<Math.min(R.length,25);i++){const c=R[i].map(x=>plainU(txt(x)));if(c.some(x=>/LIBELL|CHARGE|FOURNISSEUR|DESIGNATION|NOM|ORGANISME|POSTE|INTITUL/.test(x))&&(c.some(x=>/MONTANT|PRIX|EUR|€|TTC|HT/.test(x))||c.some(x=>moisCol(x))))
    {h=i;break}}
  const H=h>=0?R[h].map(txt):[],ix=re=>H.findIndex(x=>re.test(plainU(x)));
  const iL=h>=0?ix(/LIBELL|CHARGE|FOURNISSEUR|DESIGNATION|NOM|ORGANISME|POSTE|INTITUL/):0,iM=h>=0?ix(/MONTANT|PRIX|EUR|€|TTC/):-1,iJ=h>=0?ix(/^JOUR|DATE|PRELEV|ECHEANCE/):-1,iF=h>=0?ix(/FREQ|PERIOD|RYTHME|RECURR/):-1,iMo=h>=0?ix(/^MODE|PAIEMENT|REGLEMENT/):-1;
  const cm=H.map((x,i)=>[i,moisCol(x)]).filter(([i,ym])=>ym&&i!==iJ);
  const L=[];for(const r of R.slice(h+1)){const lib=txt(r[iL]);if(!lib||/^total/i.test(lib))continue;let m=iM>=0?num(r[iM]):null;
    if(h<0)m=r.slice(1).map(num).find(v=>v!=null);const mo={};for(const[i,ym]of cm){const v=num(r[i]);if(v!=null&&v!==0)mo[ym]=Math.abs(v)}
    if(m==null&&!Object.keys(mo).length)continue;let j=null;if(iJ>=0){const v=r[iJ];j=v instanceof Date?v.getDate():typeof v==="number"&&v<=31?v:(+(txt(v).match(/^(\d{1,2})/)||[])[1]||null)}
    L.push({libelle:lib.slice(0,80),montant:m!=null?Math.abs(m):"",jour:j?Math.min(Math.max(1,j),31):null,freq:iF>=0?freqOf(txt(r[iF])):null,mode:iMo>=0?txt(r[iMo]).slice(0,20):null,montants:mo})}
  if(!L.length){toast("Aucune charge reconnue : utilisez le modèle (libellé, montant, jour, fréquence).");return}
  const par=new Map([...TR.ech].filter(([,d])=>d.kind==="fixe").map(([id,d])=>[plainU(d.libelle).trim(),[id,d]]));const nv=L.filter(x=>!par.has(plainU(x.libelle).trim())).length;
  if(!confirm(`${L.length} charges lues : ${nv} nouvelles, ${L.length-nv} mises à jour. Enregistrer ?`))return;
  for(const x of L){const o=par.get(plainU(x.libelle).trim()),id=o?o[0]:"fx_"+Math.random().toString(36).slice(2,10),d={...(o?o[1]:{kind:"fixe",sens:"sortie",jour:5,freq:"mois"})};
    d.libelle=x.libelle;if(x.montant!=="")d.montant=x.montant;else if(!o){const v=Object.values(x.montants);d.montant=v.length?v[v.length-1]:""}if(x.jour)d.jour=x.jour;if(x.freq)d.freq=x.freq;if(x.mode)d.mode=x.mode;
    if(Object.keys(x.montants).length)d.montants={...(d.montants||{}),...x.montants};await putEch(id,d)}
  toast(`${L.length} charges enregistrées.`);draw()}catch(err){toast("Fichier illisible : "+(err&&err.message||err))}}
// ---- affichage ----
// Steven, 11/12/2026 : graphique « peu lisible » -> dessiné à la taille réelle (le texte reste lisible), axe des montants,
// date sous chaque barre, ligne du zéro, légende, et un toucher sur une semaine affiche son détail (entrées, sorties, solde)
const kE=v=>{const a=Math.abs(v),s=v<0?"−":"";return a>=1e6?s+(a/1e6).toLocaleString("fr-FR",{maximumFractionDigits:1})+" M€":a>=1e3?s+Math.round(a/1e3)+" k€":s+Math.round(a)+" €"};
function pas(r){const p=Math.pow(10,Math.floor(Math.log10(r/4||1))),n=r/4/p;return(n<=1?1:n<=2?2:n<=5?5:10)*p}
function barres(W){
  const box=document.getElementById("trBox"),VW=Math.round(Math.max(300,Math.min(960,(box&&box.clientWidth)||640))),VH=VW<480?230:260;
  const ml=VW<480?44:56,mr=8,mt=14,mb=34,pw=VW-ml-mr,ph=VH-mt-mb,n=W.length,bw=pw/n;
  const vals=W.flatMap(w=>[w.fin,w.dispo,0]);let lo=Math.min(...vals),hi=Math.max(...vals);if(hi-lo<1)hi=lo+1;
  const st=pas(hi-lo);lo=Math.floor(lo/st)*st;hi=Math.ceil(hi/st)*st;
  const y=v=>mt+(hi-v)/(hi-lo)*ph,x=i=>ml+i*bw,fs=VW<480?10:11,lab=bw>=40;
  const grid=[];for(let v=lo;v<=hi+st/2;v+=st)grid.push(`<line x1="${ml}" x2="${VW-mr}" y1="${y(v)}" y2="${y(v)}" class="${Math.abs(v)<st/2?"tr0":"trg"}"/><text x="${ml-5}" y="${y(v)+3.5}" text-anchor="end" class="trax">${Math.abs(v)<st/2?"0 €":kE(v)}</text>`);
  const sel=TR.sem;
  const bars=W.map((w,i)=>{const cls=w.fin>=0?"trp":w.dispo>=0?"tro":"trr",y0=y(0),y1=y(w.fin),top=Math.min(y0,y1),h=Math.max(1,Math.abs(y1-y0));
    const vy=w.fin>=0?top-4:top+h+fs+1;
    return`<g data-trsem="${i}" class="trbar${sel===i?" on":""}"><rect x="${x(i)}" y="${mt}" width="${bw}" height="${ph}" class="trhit"/>
      <rect x="${x(i)+bw*.18}" y="${top}" width="${bw*.64}" height="${h}" rx="2" class="${cls}"/>
      ${lab||sel===i?`<text x="${x(i)+bw/2}" y="${vy}" text-anchor="middle" class="trval">${kE(w.fin)}</text>`:""}
      ${sel===i||(bw>=30||(i%2===0&&!(sel!=null&&Math.abs(sel-i)===1)))?`<text x="${x(i)+bw/2}" y="${VH-mb+15}" text-anchor="middle" class="trax${sel===i?" on":""}">${frc(w.a)}</text>`:""}</g>`}).join("");
  const pts=W.map((w,i)=>`${x(i)+bw/2},${y(w.dispo)}`).join(" ");
  const g=`<svg viewBox="0 0 ${VW} ${VH}" width="${VW}" height="${VH}" class="trsvg" role="img" aria-label="Solde prévu en fin de semaine, 13 semaines" style="font-size:${fs}px">
    ${grid.join("")}${bars}<polyline fill="none" class="trdispo" points="${pts}"/>${W.map((w,i)=>`<circle cx="${x(i)+bw/2}" cy="${y(w.dispo)}" r="${sel===i?4:2.5}" class="trdot"/>`).join("")}</svg>`;
  const leg=`<div class="trleg"><span><i class="trp"></i>Solde fin de semaine</span><span><i class="tro"></i>Négatif, couvert par le court terme</span><span><i class="trr"></i>Au-delà du court terme</span><span><i class="trl"></i>Disponible (solde + court terme)</span></div>`;
  const w=sel!=null&&W[sel];
  const det=w?`<div class="trdet"><b>Semaine du ${frc(w.a)} au ${frc(w.b)}</b> · début ${eur(w.deb)} · entrées <span class="pos">+${eur(w.e)}</span> · sorties <span class="neg">−${eur(w.o)}</span> · <b>solde fin ${eur(w.fin)}</b> · disponible ${eur(w.dispo)}
     ${w.X.length?`<div class="sub">${w.X.slice().sort((a,b)=>b.montant-a.montant).slice(0,8).map(m=>`${m.sens==="entree"?"+":"−"} ${esc(m.lib||m.tiers||m.libelle||"")} ${eur(m.montant)}`).join(" · ")}${w.X.length>8?" · …":""}</div>`:""}</div>`
     :`<p class="sub">Touchez une semaine pour voir son détail.</p>`;
  return leg+`<div class="trgr">${g}</div>`+det}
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
  const payees=sens=>[...TR.ech].filter(([,d])=>d.sens===sens&&d.kind!=="fixe"&&d.statut==="payee").sort((a,b)=>String(b[1].paye_le||"").localeCompare(String(a[1].paye_le||""))).slice(0,150);
  const jl=[...jobs].sort((a,b)=>String(a[1].client||a[0]).localeCompare(String(b[1].client||b[0])));
  const nomCh=id=>{const j=jobs.get(id);return j?String(j.client||id).split(" - ")[0]:id};
  const selCh=(id,d)=>{const A=chantierAuto(d),v=d.chantier||"";return`<select data-trset="${esc(id)}|chantier" aria-label="Chantier" class="trsel"><option value="">${A.id?"✓ "+esc(nomCh(A.id))+" (reconnu)":A.cands.length?"à choisir : "+esc(A.cands.slice(0,3).map(nomCh).join(" ou ")):"Chantier ?"}</option><option value="-" ${v==="-"?"selected":""}>Aucun (frais généraux)</option>${jl.map(([cid,j])=>`<option value="${esc(cid)}" ${v===cid?"selected":""}>${esc(String(j.client||cid).slice(0,40))}</option>`).join("")}</select>`};
  const MODES=["Virement","LCR","Traite","Prélèvement","Chèque","Carte"];
  const ech=(id,d)=>`<input type="date" min="2000-01-01" max="2099-12-31" data-trech="${esc(id)}|echeance" value="${esc(d.echeance||"")}" aria-label="Échéance">${d.echeance_estimee&&!d.manuel?` <small class="sub">estimée</small>`:""}${d.manuel?` <small class="sub">corrigée</small>`:""}`;
  const mt=(id,d)=>d.ttc==null?`<input type="number" step="any" inputmode="decimal" data-trech="${esc(id)}|ttc" placeholder="montant TTC" style="max-width:110px">`:eur2(d.statut==="payee"?(d.sens==="entree"?(d.reste!=null&&+d.reste>0?+d.reste:+d.ttc):+d.ttc):montantDu(d));
  const pdf=d=>`<button type="button" class="btn ghost small" data-trdoc="${esc(d.doc||"")}" ${d.doc?"":"disabled"}>PDF</button>`;
  // fournisseur : date de paiement (ou de passage en LCR) + mode, chantier (déboursés)
  const ligneA=(id,d)=>`<tr class="${d.statut!=="payee"&&d.echeance&&d.echeance<t0?"trlate":""}"><td>${ech(id,d)}</td><td>${!d.tiers||d.tiers_m?`<input type="text" class="trtiers" data-trset="${esc(id)}|tiers_m" value="${esc(tiersOf(d)||"")}" placeholder="Fournisseur ?" aria-label="Fournisseur" title="Nom du fournisseur (modifiable)">`:`<b>${esc(tiersOf(d))}</b> <button type="button" class="trmod" data-trtiers="${esc(id)}" aria-label="Modifier le fournisseur" title="Modifier le fournisseur">✎</button>`}<br><small>${esc(d.ref||"")}${d.type==="avoir"?" · avoir":""}</small>
    <br><select class="trnat ${d.nature==="Proforma"?"trurg":d.nature==="Traite"?"trtr":""}" data-trset="${esc(id)}|nature" aria-label="Nature">${["Facture","Proforma","Traite"].map(n=>`<option ${(d.nature||"Facture")===n?"selected":""}>${n}</option>`).join("")}</select>${d.refs?`<br><small class="sub" title="Références lues sur la facture">réf. ${esc(d.refs.length>38?d.refs.slice(0,36)+"…":d.refs)}</small>`:""}</td><td>${selCh(id,d)}</td><td class="n">${mt(id,d)}<br><small class="sub">${esc(d.mode||"")}</small></td>
    <td><label class="trpay">Payée le <input type="date" min="2000-01-01" max="2099-12-31" data-trpayele="${esc(id)}" value="${esc(d.statut==="payee"?d.paye_le||"":"")}"></label><select data-trset="${esc(id)}|mode_paye" aria-label="Payée par"><option value="">par…</option>${MODES.map(m=>`<option ${(d.mode_paye||"")===m?"selected":""}>${m}</option>`).join("")}</select></td><td>${pdf(d)}</td></tr>`;
  // client : case « réglée »
  const ligneV=(id,d)=>`<tr class="${d.statut!=="payee"&&d.echeance&&d.echeance<t0?"trlate":""}"><td>${ech(id,d)}</td><td><b>${esc(tiersOf(d)||"?")}</b><br><small>${esc(d.ref||"")}${d.type&&d.type!=="facture"?" · "+esc(d.type):""}</small></td><td class="n">${mt(id,d)}</td>
    <td><label class="trpay"><input type="checkbox" data-trregle="${esc(id)}" ${d.statut==="payee"?"checked":""}> Réglée</label>${d.statut==="payee"?` <input type="date" min="2000-01-01" max="2099-12-31" data-trpayele="${esc(id)}" value="${esc(d.paye_le||"")}" aria-label="Réglée le">`:""}</td><td>${pdf(d)}</td></tr>`;
  const etat=(nAtt,tAtt,nOk,lab)=>`<div class="chips trsub"><button class="chip" data-tretat="att" aria-pressed="${TR.etat==="att"}">En attente · ${nAtt} · ${eur(tAtt)}</button><button class="chip" data-tretat="ok" aria-pressed="${TR.etat==="ok"}">${lab} (${nOk})</button></div>`;
  const sem=new Map();pay.forEach(([id,d])=>{const k=d.echeance&&d.echeance>=t0?lundi(d.echeance):(d.echeance?"retard":"sans");if(!sem.has(k))sem.set(k,[]);sem.get(k).push([id,d])});
  const fx=[...TR.ech].filter(([,d])=>d.kind==="fixe");
  const nonR=TR.lignes.filter(l=>!(l.data&&l.data.rapp)&&!(l.data&&l.data.categorie)).slice(0,40);
  return`<div class="trtop">${C}</div>
   <div class="trk"><span>Solde MGDS <b>${eur(S)}</b></span><span>Court terme autorisé <b>${eur(P)}</b></span><span>Disponible aujourd'hui <b class="${S+P<0?"afr":""}">${eur(S+P)}</b></span>
     ${alerte?`<span class="trwarn">⚠ Dépassement des autorisations prévu semaine du ${fr(alerte.a)} (${eur(alerte.dispo)})</span>`:`<span class="trok">Pas de dépassement prévu sur 13 semaines</span>`}</div>
   <div class="chips">${[["prev","Prévision"],["payer","À payer ("+pay.length+")"],["encaisser","À encaisser ("+enc.length+")"],["fixes","Charges fixes"],["banque","Banque"+(nonR.length?" ("+nonR.length+" à classer)":"")]].map(([k,l])=>`<button class="chip" data-trvue="${k}" aria-pressed="${TR.vue===k}">${l}</button>`).join("")}<button type="button" class="btn ghost small" data-trxlsx="1" title="À payer, payées, à encaisser, réglées et prévision, avec filtres">📊 Télécharger pour Excel</button></div>
   ${TR.vue==="prev"?`<label class="trchk"><input type="checkbox" data-trprevarc ${TR.prevArc?"checked":""}> Anticiper les factures fournisseurs à venir (ARC des chantiers pas encore livrés, payées à la livraison + 45 j)</label>
     <label class="trchk"><input type="checkbox" data-trprevch ${TR.prevCh?"checked":""}> Ajouter les acomptes et soldes à facturer des chantiers à venir (estimés, TTC ≈ HT × 1,1 : à manier avec prudence)</label><h3>13 semaines</h3>${barres(W)}
     <div class="tbl"><table class="trtab"><thead><tr><th>Semaine du</th><th class="n">Début</th><th class="n">Encaissements</th><th class="n">Décaissements</th><th class="n">Fin</th><th class="n">Disponible</th></tr></thead><tbody>
     ${W.map((w,i)=>`<tr class="${w.dispo<0?"trlate":""}"><td><details><summary>${fr(w.a)}</summary>${w.X.sort((a,b)=>a.date.localeCompare(b.date)).map(x=>`<div class="sub">${frc(x.date)} ${x.sens==="entree"?"+":"−"}${eur(x.montant)} · ${esc(x.tiers||"")} ${esc(x.type||"")}${x.retard?" (en retard)":""}${x.estime?" (estimé)":""}</div>`).join("")||`<div class="sub">rien de prévu</div>`}</details></td><td class="n">${eur(w.deb)}</td><td class="n">${eur(w.e)}</td><td class="n">${eur(w.o)}</td><td class="n"><b>${eur(w.fin)}</b></td><td class="n">${eur(w.dispo)}</td></tr>`).join("")}</tbody></table></div>
     <h3>6 mois</h3><div class="tbl"><table class="trtab"><thead><tr><th>Mois</th><th class="n">Encaissements</th><th class="n">Décaissements</th><th class="n">Fin de mois</th><th class="n">Disponible</th></tr></thead><tbody>${Mo.map(m=>`<tr class="${m.dispo<0?"trlate":""}"><td>${m.m}</td><td class="n">${eur(m.e)}</td><td class="n">${eur(m.o)}</td><td class="n"><b>${eur(m.fin)}</b></td><td class="n">${eur(m.dispo)}</td></tr>`).join("")}</tbody></table></div>
     <p class="sub">Encaissements : factures de vente non réglées (à leur échéance ; en retard = cette semaine), acomptes à facturer (40 % des chantiers signés sans facture d'acompte) et soldes après la pose (estimés, TTC ≈ HT × 1,1). Décaissements : factures fournisseurs à leur échéance (traites, LCR, virements, prélèvements) et charges fixes.</p>`:""}
   ${TR.vue==="payer"?`${etat(pay.length,pay.reduce((t,[,d])=>t+montantDu(d),0),payees("sortie").length,"Payées")}<p class="sub">Factures du dossier « Factures fournisseurs » du serveur. Notez la date de paiement (ou de passage en LCR) : la facture sort de l'attente. Le chantier reconnu dans les références de la facture alimente ses déboursés (Rentabilité) ; corrigez-le au besoin.</p>
     ${TR.etat==="ok"?`<div class="tbl"><table class="trtab"><thead><tr><th>Échéance</th><th>Fournisseur</th><th>Chantier</th><th class="n">TTC</th><th>Paiement</th><th></th></tr></thead><tbody>${payees("sortie").map(([id,d])=>ligneA(id,d)).join("")}</tbody></table></div>`:
     [...sem].sort((a,b)=>({retard:"0",sans:"z"}[a[0]]||a[0]).localeCompare({retard:"0",sans:"z"}[b[0]]||b[0])).map(([k,L])=>`<h3>${k==="retard"?"⚠ Échéance passée, non payée":k==="sans"?"Sans échéance":"Semaine du "+fr(k)} · ${eur(L.reduce((t,[,d])=>t+montantDu(d),0))}${k!=="retard"&&k!=="sans"?` <small class="sub">dont traites / LCR ${eur(L.filter(([,d])=>/LCR|Traite/.test(d.mode||"")).reduce((t,[,d])=>t+montantDu(d),0))}</small>`:""}</h3>
     <div class="tbl"><table class="trtab"><tbody>${L.map(([id,d])=>ligneA(id,d)).join("")}</tbody></table></div>`).join("")||`<p class="sub">Rien à payer dans l'échéancier.</p>`}`:""}
   ${TR.vue==="encaisser"?`${etat(enc.length,enc.reduce((t,[,d])=>t+montantDu(d),0),payees("entree").length,"Réglées")}<p class="sub">Factures du dossier « Factures de vente prodevis » du serveur. Cochez « Réglée » quand le client a payé : la facture sort de la facturation en attente.</p>
     <div class="tbl"><table class="trtab"><thead><tr><th>Échéance</th><th>Client</th><th class="n">${TR.etat==="ok"?"Montant":"Reste dû"}</th><th></th><th></th></tr></thead><tbody>${(TR.etat==="ok"?payees("entree"):enc).map(([id,d])=>ligneV(id,d)).join("")}</tbody></table></div>
     ${enc.some(([,d])=>d.echeance&&days(d.echeance)>60)?`<p class="sub">Factures en retard de plus de 60 jours : <b>pas comptées dans la prévision</b>. Si elles sont réglées, cliquez « Encaissée » ; sinon, relance ou contentieux.</p>`:""}
     ${(()=>{const P=[...jobs].filter(([,j])=>!done(j)&&sd(j,"pose")&&!sd(j,"facture"));return P.length?`<h3>Chantiers posés, facture non cochée (${P.length})</h3><p class="sub">Pas dans la prévision tant que la facture n'est pas faite : à facturer, ou à cocher « Facturé » si c'est déjà fait.</p><ul class="trpl">${P.map(([id,j])=>`<li><button type="button" class="lnk" data-acopen="${esc(id)}">${esc(j.client||id)}</button> <span class="sub">posé le ${fr(sd(j,"pose"))}</span></li>`).join("")}</ul>`:""})()}
     ${enc.some(([,d])=>d.echeance<t0)?`<p class="sub">En rouge : échéance dépassée. Pensez à relancer.</p>`:""}`:""}
   ${TR.vue==="fixes"?`<p class="sub">Charges qui reviennent chaque mois, trimestre ou année. Les salaires en une seule ligne globale. Elles entrent dans la prévision.</p>
     ${(()=>{const Q=tvaTrimestres().slice(-3),f=tvaFixe();return Q.length?`<div class="trtva"><b>TVA estimée d'après les factures lues</b>${Q.map(q=>`<div>${q.k.replace("-"," ")} : collectée ${eur(q.coll)} − déductible ${eur(q.ded)} = <b>${eur(q.du)}</b> à payer vers le ${fr(q.date)} <small class="sub">(${q.n} factures)</small></div>`).join("")}<small class="sub">${f&&+f[1].montant?"Un montant est saisi sur la ligne « TVA » ci-dessous : c'est lui qui compte dans la prévision.":"Laissez la ligne « TVA » sans montant pour utiliser cette estimation, ou saisissez le montant de la déclaration quand vous le connaissez. Les factures antérieures au dossier COMPTABILITE manquent : l'estimation du trimestre en cours peut être basse."}</small></div>`:""})()}
     <div class="trimp"><label class="btn ghost">📥 Importer la liste (Excel ou CSV)<input type="file" accept=".xlsx,.xls,.csv" hidden data-trfximp="1"></label> <button type="button" class="btn ghost small" data-trfxmodele="1">Modèle à remplir</button>
       <small class="sub">Colonnes reconnues : libellé, montant, jour, fréquence (mensuelle, trimestrielle, annuelle), mode ; et, si les montants changent, une colonne par mois (janv., févr.…). Une charge déjà présente (même libellé) est mise à jour.</small></div>
     ${(()=>{const M=[];for(let i=0;i<6;i++){const x=new Date(t0.slice(0,7)+"-01T12:00");x.setMonth(x.getMonth()+i);M.push(x.toISOString().slice(0,7))}
       const nm=ym=>new Date(ym+"-01T12:00").toLocaleDateString("fr-FR",{month:"short"})+(ym.slice(5)==="01"?" "+ym.slice(0,4):"");
       return`<p class="sub">Montant du mois : laissez vide pour le montant habituel, saisissez-le quand il change (ENERGEO, ULYS, URSSAF, CIBTP…). Cochez « passé » quand le prélèvement est sur le compte : il sort de la prévision (il est déjà dans le solde). L'import du relevé coche tout seul ceux qu'il reconnaît.</p>
     <div class="tbl"><table class="trtab trfx"><thead><tr><th>Libellé</th><th class="n">Habituel</th><th>Jour</th><th>Fréquence</th>${M.map(ym=>`<th class="n">${nm(ym)}</th>`).join("")}<th></th></tr></thead><tbody>
     ${fx.sort((a,b)=>String(a[1].libelle||"").localeCompare(String(b[1].libelle||""))).map(([id,d])=>`<tr data-trfx="${esc(id)}"><td><input type="text" data-k="libelle" value="${esc(d.libelle||"")}"></td><td class="n"><input type="number" step="any" inputmode="decimal" data-k="montant" value="${d.montant??""}" style="max-width:96px"></td><td><input type="number" min="1" max="31" data-k="jour" value="${d.jour||5}" style="max-width:56px"></td>
       <td><select data-k="freq">${[["mois","Mensuelle"],["trim","Trimestrielle"],["an","Annuelle"]].map(([v,l])=>`<option value="${v}" ${(d.freq||"mois")===v?"selected":""}>${l}</option>`).join("")}</select>${d.freq&&d.freq!=="mois"?` <select data-k="mois" aria-label="Premier mois">${[1,2,3,4,5,6,7,8,9,10,11,12].map(m=>`<option ${+(d.mois||1)===m?"selected":""}>${m}</option>`).join("")}</select>`:""}</td>
       ${M.map(ym=>{const dt=occ(d,ym);if(!dt)return`<td class="n sub">—</td>`;const v=d.montants&&d.montants[ym],p=d.passes&&d.passes[ym],late=!p&&dt<t0&&montantMois(d,ym)>0;
         return`<td class="n ${late?"trlatec":""}"><input type="number" step="any" inputmode="decimal" data-trfxm="${esc(id)}|${ym}" value="${v??""}" placeholder="${d.montant?Math.round(+d.montant):""}" style="max-width:84px" aria-label="${esc(d.libelle||"")} ${ym}"><label class="trp" title="${p?"passé le "+fr(p):"le "+fr(dt)}"><input type="checkbox" data-trfxp="${esc(id)}|${ym}" ${p?"checked":""}> passé</label></td>`}).join("")}
       <td><button type="button" class="btn ghost small" data-trfxoff="${esc(id)}">${d.montant?"Retirer":""}</button></td></tr>`).join("")}</tbody></table></div>`})()}
     <button type="button" class="btn ghost" data-trfxadd="1">＋ Ajouter une charge</button> <button type="button" class="btn ${fx.length?"ghost":""}" data-trfxbase="1">${fx.length?"Compléter avec les lignes habituelles manquantes":"Proposer la liste habituelle"}</button>`:""}
   ${TR.vue==="banque"?`<p class="sub">Mouvements importés non rapprochés d'une facture. Les salaires sont regroupés en une ligne, sans nom.</p>${nonR.length?`<div class="tbl"><table class="trtab"><tbody>${nonR.map(l=>`<tr><td>${fr(l.jour)}</td><td><small>${esc(TR.comptes.get(l.compte)?.banque||l.compte)}</small></td><td>${esc(l.libelle)}</td><td class="n ${l.montant<0?"":"trin"}">${eur2(l.montant)}</td>
       <td><select data-trcat="${esc(l.id)}"><option value="">Classer…</option>${["Fournisseur","Client","Salaires","URSSAF / charges sociales","TVA / impôts","Loyer","Banque / agios","Emprunt","Leasing","Assurance","Carburant / véhicules","Autre"].map(c=>`<option>${c}</option>`).join("")}</select></td></tr>`).join("")}</tbody></table></div>`:`<p class="sub">Tout est rapproché ou classé.</p>`}`:""}`}
window.tresoHtml=()=>`<div id="trBox">${html()}</div>`;
let trRz=0;window.addEventListener("resize",()=>{clearTimeout(trRz);trRz=setTimeout(()=>{const b=document.getElementById("trBox");if(b&&TR.ok===true&&TR.vue==="prev")draw()},250)});

// ---- export Excel (Steven, 23/12/2026 : « un vrai Excel, avec des filtres, beaucoup plus lisible pour Marine ») ----
// Un onglet par liste (à payer, payées, à encaisser, réglées, prévision 13 semaines), chacun en tableau Excel : filtres et tri
// sur chaque colonne, ligne de total qui suit les filtres, montants en €, vraies dates, retards en rouge, en-tête figé.
// Pas les charges fixes (une ligne globale de salaires y figure). ExcelJS chargé à la demande (déjà utilisé pour les heures).
async function trExcel(){
  if(!window.ExcelJS)await new Promise((ok,ko)=>{const sc=document.createElement("script");sc.src="https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js";sc.onload=ok;sc.onerror=ko;document.head.appendChild(sc)});
  const t0=today(),D=x=>{if(!x)return null;const[y,m,d]=String(x).slice(0,10).split("-").map(Number);return y?new Date(Date.UTC(y,m-1,d)):null};
  const nomC=id=>{if(!id)return"";if(id==="-")return"Frais généraux";const j=jobs.get(id);return j?String(j.client||id).split(" - ")[0]:id};
  const chOf=d=>d.chantier?nomC(d.chantier):(()=>{const A=chantierAuto(d);return A.id?nomC(A.id):A.cands.length?"à choisir":""})();
  const ht=d=>d.ttc!=null&&d.tva!=null?+d.ttc-(+d.tva):null,num=v=>v==null||v===""||isNaN(+v)?null:Math.round(+v*100)/100;
  const retard=d=>d.statut!=="payee"&&d.echeance&&d.echeance<t0?Math.round((new Date(t0)-new Date(d.echeance))/864e5):null;
  const E=[...TR.ech.values()].filter(d=>d.kind!=="fixe"&&d.statut!=="annulee");
  const tri=(L,k,inv)=>L.sort((a,b)=>String(a[k]||"9").localeCompare(String(b[k]||"9"))*(inv?-1:1));
  const wb=new ExcelJS.Workbook();wb.creator="Chantiers MGDS";wb.created=new Date();
  const EUR='#,##0.00 "€"',DAT="dd/mm/yyyy";
  const feuille=(nom,cols,rows,opt={})=>{const ws=wb.addWorksheet(nom,{views:[{state:"frozen",ySplit:1}],properties:{defaultRowHeight:18}});
    ws.columns=cols.map(c=>({key:c.k,width:c.w||14}));
    const tot=rows.length>0&&cols.some(c=>c.sum);
    ws.addTable({name:nom.replace(/[^A-Za-z]/g,"")||"T",ref:"A1",headerRow:true,totalsRow:tot,style:{theme:"TableStyleMedium2",showRowStripes:true},
      columns:cols.map((c,i)=>({name:c.t,filterButton:true,...(tot?(c.sum?{totalsRowFunction:"sum"}:i===0?{totalsRowLabel:"Total"}:{}):{})})),
      rows:rows.length?rows.map(r=>cols.map(c=>r[c.k]??null)):[cols.map((c,i)=>i===0?"(rien)":null)]});
    cols.forEach((c,i)=>{const col=ws.getColumn(i+1);if(c.f==="eur")col.numFmt=EUR;if(c.f==="date")col.numFmt=DAT;if(c.f==="txt")col.alignment={wrapText:true,vertical:"top"}});
    if(opt.rouge)rows.forEach((r,i)=>{if(opt.rouge(r))ws.getRow(i+2).eachCell({includeEmpty:true},cell=>{cell.font={color:{argb:"FFB00020"},bold:true}})});
    ws.getRow(1).height=22;return ws};
  // À payer
  const ap=tri(E.filter(d=>d.sens==="sortie"&&ouverte(d)&&montantDu(d)>0.5),"echeance").map(d=>({ech:D(d.echeance),sem:d.echeance?"S"+isoW(d.echeance):"",ret:retard(d),four:tiersOf(d)||"",num:d.ref||"",nat:d.nature||"Facture",
    dt:D(d.date),ch:chOf(d),ht:num(ht(d)),tva:num(d.tva),ttc:num(d.ttc),du:num(montantDu(d)),mode:d.mode||"",est:d.echeance_estimee&&!d.manuel?"oui":"",refs:d.refs||""}));
  feuille("À payer",[{k:"ech",t:"Échéance",f:"date",w:12},{k:"sem",t:"Semaine",w:9},{k:"ret",t:"Retard (jours)",w:10},{k:"four",t:"Fournisseur",w:24},{k:"num",t:"N° facture",w:20},{k:"nat",t:"Nature",w:11},
    {k:"dt",t:"Date facture",f:"date",w:12},{k:"ch",t:"Chantier",w:22},{k:"ht",t:"HT",f:"eur",sum:1},{k:"tva",t:"TVA",f:"eur",sum:1},{k:"ttc",t:"TTC",f:"eur",sum:1},{k:"du",t:"Reste à payer",f:"eur",sum:1,w:15},
    {k:"mode",t:"Mode prévu",w:12},{k:"est",t:"Échéance estimée",w:10},{k:"refs",t:"Références lues",f:"txt",w:40}],ap,{rouge:r=>r.ret>0});
  // Payées
  const pp=tri(E.filter(d=>d.sens==="sortie"&&d.statut==="payee"),"paye_le",1).map(d=>({le:D(d.paye_le),par:d.mode_paye||d.paye_par||"",four:tiersOf(d)||"",num:d.ref||"",nat:d.nature||"Facture",dt:D(d.date),ech:D(d.echeance),
    ch:chOf(d),ht:num(ht(d)),tva:num(d.tva),ttc:num(d.ttc)}));
  feuille("Payées",[{k:"le",t:"Payée le",f:"date",w:12},{k:"par",t:"Payée par",w:12},{k:"four",t:"Fournisseur",w:24},{k:"num",t:"N° facture",w:20},{k:"nat",t:"Nature",w:11},{k:"dt",t:"Date facture",f:"date",w:12},
    {k:"ech",t:"Échéance",f:"date",w:12},{k:"ch",t:"Chantier",w:22},{k:"ht",t:"HT",f:"eur",sum:1},{k:"tva",t:"TVA",f:"eur",sum:1},{k:"ttc",t:"TTC",f:"eur",sum:1}],pp);
  // À encaisser
  const ae=tri(E.filter(d=>d.sens==="entree"&&ouverte(d)&&montantDu(d)>0.5),"echeance").map(d=>({ech:D(d.echeance),ret:retard(d),cl:tiersOf(d)||"",num:d.ref||"",type:d.type||"facture",dt:D(d.date),
    ht:num(ht(d)),ttc:num(d.ttc),du:num(montantDu(d))}));
  feuille("À encaisser",[{k:"ech",t:"Échéance",f:"date",w:12},{k:"ret",t:"Retard (jours)",w:10},{k:"cl",t:"Client",w:28},{k:"num",t:"N° facture",w:16},{k:"type",t:"Type",w:12},{k:"dt",t:"Date facture",f:"date",w:12},
    {k:"ht",t:"HT",f:"eur",sum:1},{k:"ttc",t:"TTC",f:"eur",sum:1},{k:"du",t:"Reste dû",f:"eur",sum:1,w:15}],ae,{rouge:r=>r.ret>0});
  // Réglées
  const re=tri(E.filter(d=>d.sens==="entree"&&d.statut==="payee"),"paye_le",1).map(d=>({le:D(d.paye_le),cl:tiersOf(d)||"",num:d.ref||"",type:d.type||"facture",dt:D(d.date),ht:num(ht(d)),ttc:num(d.ttc)}));
  feuille("Réglées",[{k:"le",t:"Réglée le",f:"date",w:12},{k:"cl",t:"Client",w:28},{k:"num",t:"N° facture",w:16},{k:"type",t:"Type",w:12},{k:"dt",t:"Date facture",f:"date",w:12},{k:"ht",t:"HT",f:"eur",sum:1},{k:"ttc",t:"TTC",f:"eur",sum:1}],re);
  // Prévision
  const W=semaines(13).map(w=>({a:D(w.a),deb:num(w.deb),e:num(w.e),o:num(w.o),fin:num(w.fin),dispo:num(w.dispo)}));
  feuille("Prévision 13 semaines",[{k:"a",t:"Semaine du",f:"date",w:13},{k:"deb",t:"Solde début",f:"eur",w:15},{k:"e",t:"Encaissements",f:"eur",sum:1,w:15},{k:"o",t:"Décaissements",f:"eur",sum:1,w:15},{k:"fin",t:"Solde fin",f:"eur",w:15},{k:"dispo",t:"Disponible",f:"eur",w:15}],W,{rouge:r=>r.dispo<0});
  const buf=await wb.xlsx.writeBuffer(),a=document.createElement("a");a.href=URL.createObjectURL(new Blob([buf],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}));
  a.download="Tresorerie MGDS au "+t0.split("-").reverse().join("-")+".xlsx";document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)}
const isoW=s=>{const d=new Date(s+"T12:00");d.setDate(d.getDate()+3-(d.getDay()+6)%7);const w1=new Date(d.getFullYear(),0,4);return 1+Math.round(((d-w1)/864e5-3+(w1.getDay()+6)%7)/7)};
document.addEventListener("click",async e=>{const b=e.target.closest&&e.target.closest("[data-trxlsx]");if(!b)return;b.disabled=true;const t0=b.textContent;b.textContent="Préparation…";
  try{await trExcel()}catch(err){if(window.toast)toast("Export Excel impossible pour le moment.")}finally{b.disabled=false;b.textContent=t0}});
document.addEventListener("click",async e=>{const t=e.target.closest&&e.target.closest("[data-trsem],[data-trvue],[data-tretat],[data-trpaye],[data-trdoc],[data-trtiers],[data-trfxadd],[data-trfxbase],[data-trfxoff],[data-trfxmodele]");if(!t||!document.getElementById("trBox")||!document.getElementById("trBox").contains(t))return;
  if(t.dataset.trsem!=null){const i=+t.dataset.trsem;TR.sem=TR.sem===i?null:i;draw();return}
  if(t.dataset.trvue){TR.vue=t.dataset.trvue;TR.etat="att";draw();return}
  if(t.dataset.tretat){TR.etat=t.dataset.tretat;draw();return}
  if(t.dataset.trfxmodele){const mo=[];for(let i=0;i<12;i++){const x=new Date(today().slice(0,7)+"-01T12:00");x.setMonth(x.getMonth()+i);mo.push(x.toLocaleDateString("fr-FR",{month:"short",year:"numeric"}))}
    const L=[["Libellé","Montant","Jour","Fréquence","Mode",...mo].join(";"),["ENERGEO","",5,"Mensuelle","Prélèvement",...mo.map(()=>"")].join(";"),["URSSAF","",15,"Mensuelle","Prélèvement",...mo.map(()=>"")].join(";"),["CIBTP","",10,"Trimestrielle","Prélèvement",...mo.map(()=>"")].join(";")];
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\ufeff"+L.join("\r\n")],{type:"text/csv;charset=utf-8"}));a.download="charges-modele.csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);return}
  if(t.dataset.trpaye){const id=t.dataset.trpaye,d=TR.ech.get(id);if(!d)return;if(!confirm(`${d.sens==="entree"?"Encaissée":"Payée"} : ${d.tiers||""} ${eur2(montantDu(d))} ?`))return;await putEch(id,{...d,statut:"payee",paye_le:today(),paye_par:me||""});draw();return}
  // fenêtre ouverte tout de suite (sinon l'iPad la bloque après l'attente du lien), puis remplie
  if(t.dataset.trdoc){const w=window.open("","_blank");const{data}=await window.sbClient.storage.from("compta").createSignedUrl(t.dataset.trdoc,600);
    if(data){if(w)w.location.href=data.signedUrl;else window.open(data.signedUrl,"_blank")}else{if(w)w.close();toast("PDF inaccessible : la règle d'accès aux factures n'est pas encore installée (outil/treso-pdf.sql).")}return}
  if(t.dataset.trtiers){const id=t.dataset.trtiers,d={...TR.ech.get(id)},v=prompt("Nom du fournisseur",tiersOf(d)||"");if(v==null)return;if(v.trim())d.tiers_m=v.trim();else delete d.tiers_m;await putEch(id,d);draw();return}
  if(t.dataset.trfxadd){await putEch("fx_"+Date.now().toString(36),{kind:"fixe",sens:"sortie",libelle:"",montant:"",jour:5,freq:"mois"});draw();return}
  if(t.dataset.trfxbase){const B=[["Salaires et charges (global)",5,"mois"],["URSSAF",15,"mois"],["Retraite / prévoyance",15,"trim",1],["Prélèvement à la source",15,"mois"],["TVA",24,"trim",1],["Loyer SCI Les Roulettes",5,"mois"],["Échéances d'emprunts",5,"mois"],["Intérêts et frais du court terme",30,"mois"],["Leasings véhicules",5,"mois"],["Carburant",10,"mois"],["Assurances",10,"mois"],["Expert-comptable",10,"mois"],["Téléphone / informatique",5,"mois"],["CFE",15,"an",12],["Acomptes d'impôt sur les sociétés",15,"trim",3],["Taxe sur les véhicules",25,"an",1]];
    const deja=new Set([...TR.ech.values()].filter(d=>d.kind==="fixe").map(d=>(d.libelle||"").toLowerCase()));
    for(const[l,j,f,m]of B)if(!deja.has(l.toLowerCase()))await putEch("fx_"+Math.random().toString(36).slice(2,10),{kind:"fixe",sens:"sortie",libelle:l,montant:"",jour:j,freq:f,mois:m});draw();return}
  if(t.dataset.trfxoff){const id=t.dataset.trfxoff,d=TR.ech.get(id);await putEch(id,{...d,montant:""});draw()}});
document.addEventListener("change",async e=>{const t=e.target;if(!t.dataset||!document.getElementById("trBox")||!document.getElementById("trBox").contains(t))return;
  if(t.dataset.trprevch!==undefined){TR.prevCh=t.checked;draw();return}
  if(t.dataset.trprevarc!==undefined){TR.prevArc=t.checked;draw();return}
  if(t.dataset.trimp){const f=t.files[0];t.value="";if(f)importer(t.dataset.trimp,f);return}
  if(t.dataset.trfximp){const f=t.files[0];t.value="";if(f)importCharges(f);return}
  if(t.dataset.trregle){const id=t.dataset.trregle,d={...TR.ech.get(id)};if(t.checked){d.statut="payee";d.paye_le=today();d.paye_par=me||""}else{d.statut="";delete d.paye_le;delete d.paye_par}await putEch(id,d);draw();return}
  if(t.dataset.trpayele){const id=t.dataset.trpayele,d={...TR.ech.get(id)};if(t.value){d.statut="payee";d.paye_le=t.value;d.paye_par=me||""}else{d.statut="";delete d.paye_le;delete d.paye_par}await putEch(id,d);draw();return}
  if(t.dataset.trset){const[id,k]=t.dataset.trset.split("|"),d={...TR.ech.get(id)};if(t.value)d[k]=t.value;else delete d[k];await putEch(id,d);draw();return}
  if(t.dataset.trfxm){const[id,ym]=t.dataset.trfxm.split("|"),d={...TR.ech.get(id)},M={...(d.montants||{})};if(t.value==="")delete M[ym];else M[ym]=+String(t.value).replace(",",".");d.montants=M;await putEch(id,d);draw();return}
  if(t.dataset.trfxp){const[id,ym]=t.dataset.trfxp.split("|"),d={...TR.ech.get(id)},P={...(d.passes||{})};if(t.checked)P[ym]=occ(d,ym)<today()?occ(d,ym):today();else delete P[ym];d.passes=P;await putEch(id,d);draw();return}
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
  else{const ymC=today().slice(0,7),pointer=fx.filter(d=>{const dt=occ(d,ymC);return dt&&dt<=plusJ(t0,-2)&&montantMois(d,ymC)>0&&!(d.passes&&d.passes[ymC])});
    if(pointer.length)A.push({t:`${pointer.length} charge${pointer.length>1?"s":""} du mois à pointer « passé » (${pointer.slice(0,4).map(d=>d.libelle).join(", ")}${pointer.length>4?"…":""}) : tant qu'elles ne le sont pas, la prévision les compte encore`,v:"fixes"});
    const vides=fx.filter(d=>!(+d.montant)&&!Object.keys(d.montants||{}).length&&!/^TVA/i.test(d.libelle||"")&&!/imp[ôo]t sur les soci|taxe sur les v/i.test(d.libelle||"")).map(d=>d.libelle).filter(Boolean);
    if(vides.length)A.push({t:`Montants à saisir dans les charges fixes : ${vides.slice(0,6).join(", ")}${vides.length>6?"…":""}`,v:"fixes"})}
  const dbl=ech.filter(d=>d.doublon&&d.statut==="annulee");
  if(dbl.length)A.push({t:`${dbl.length} fichier${dbl.length>1?"s":""} de facture de vente en double, écarté${dbl.length>1?"s":""} de la prévision : ${dbl.slice(0,3).map(d=>`« ${String(d.doc||"").split("/").pop()} » contient la facture ${d.ref} (déjà dans « ${d.doublon} »)`).join(" ; ")} — vérifier le fichier sur le serveur`,v:"encaisser"});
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
