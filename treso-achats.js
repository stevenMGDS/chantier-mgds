// ---------- Trésorerie : pro forma, achats et import (Steven, 26/12/2026) ----------
// Un achat (treso_achats) réunit ARC, pro forma, facture d'acompte et facture finale : un seul achat dans la marge, un seul
// décaissement. Une pro forma est un paiement à prévoir, jamais un achat ni de la TVA. Les liens sont proposés, Marine confirme.
// Import (fichiers préparés par le Claude de Marine) : aperçu sans rien écrire, puis validation, trace dans treso_imports et
// annulation possible. Seules les cases vides sont complétées ; « déjà payé » ne marque jamais une facture payée.
window.tresoAchat=(()=>{
const C=()=>window.tresoCore,A={plan:null,lots:null,msg:""};
const E=v=>esc(v==null?"":String(v)),r2=n=>Math.round(n*100)/100,vide=v=>v==null||v==="";
const pl=s=>C().plainU(s).trim(),four=s=>pl(s).replace(/[^A-Z0-9 ]/g," ").replace(/\b(SAS|SARL|SASU|EURL|SA|GROUPE|FRANCE)\b/g," ").replace(/\s/g,""),num=s=>pl(s).replace(/[^A-Z0-9]/g,"");
const memeF=(a,b)=>{a=four(a);b=four(b);if(!a||!b)return false;return a===b||(Math.min(a.length,b.length)>=4&&(a.startsWith(b)||b.startsWith(a)))};
const nomF=d=>C().tiersOf(d)||"";
// ---- pièces d'un achat ----
const pieces=a=>{const T=C().TR.ech,g=k=>(a[k]||[]).map(id=>[id,T.get(id)]).filter(x=>x[1]&&x[1].statut!=="annulee");const F=g("factures");return{P:g("proformas"),F:F.filter(x=>x[1].nature!=="Facture d'acompte"),Ac:F.filter(x=>x[1].nature==="Facture d'acompte")}};
const ht=d=>d.ttc==null?null:d.tva!=null?r2(d.ttc-d.tva):null,som=(L,f=d=>+d.ttc||0)=>r2(L.reduce((t,[,d])=>t+(f(d)||0),0)),paye=L=>som(L.filter(([,d])=>d.statut==="payee"));
// la facture finale reprend-elle l'acompte (total de l'achat) ou n'en est-elle que le reste ? oui / non / null = à confirmer
function repris(a,p=pieces(a)){if(!p.Ac.length||!p.F.length)return null;if(a.acompte_repris!=null)return a.acompte_repris;const T=!vide(a.ttc)?+a.ttc:p.P.length?som(p.P):null;if(T==null)return null;
  const f=som(p.F),ac=som(p.Ac);return Math.abs(f-T)<1?true:Math.abs(f+ac-T)<1?false:null}
const achatDe=id=>{for(const[k,a]of C().TR.achats)if((a.proformas||[]).includes(id)||(a.factures||[]).includes(id))return[k,a];return null};
// reste à payer d'une pièce : jamais deux fois la même somme
function du(d){const net=(+d.ttc||0)-(+d.paye||0),a=C().TR.achats.get(d.achat);if(!a)return net;const p=pieces(a),moi=x=>x[1]===d;
  if(p.P.some(moi)){if(d.statut==="payee")return net;   // déjà payée ; remplacée par la vraie facture dès qu'elle arrive
    if(p.F.length)return 0;return Math.max(0,r2(net-som(p.Ac)))}
  if(p.Ac.some(moi)){const autres=paye(p.P);let r=autres;for(const x of p.Ac){const v=+x[1].ttc||0,c=Math.min(r,v);r-=c;if(moi(x))return Math.max(0,r2(net-c))}}
  if(p.F.some(moi)){if((+d.ttc||0)<0)return net;let av=Math.max(paye(p.P),0);
    if(repris(a,p)===false)av=Math.max(0,av-som(p.Ac));else av=Math.max(av,som(p.Ac));
    for(const x of p.F){const v=Math.max(0,+x[1].ttc||0),c=Math.min(av,v);av-=c;if(moi(x))return Math.max(0,r2(net-c))}}
  return net}
const horsMarge=id=>{const x=achatDe(id);if(!x)return false;const p=pieces(x[1]);return p.Ac.some(y=>y[0]===id)&&p.F.length>0&&repris(x[1],p)!==false};
const etat=a=>{const p=pieces(a);return p.F.length?"recue":p.P.some(([,d])=>d.statut!=="payee")?"apayer":"attendue"};
const aVoir=a=>{const p=pieces(a);return !!a.a_confirmer||p.Ac.length>0&&p.F.length>0&&repris(a,p)==null};
const table=(t,L)=>window.sbClient.from(t).upsert(L);
async function putAchat(id,data){const{error}=await table("treso_achats",{id,data,maj_le:new Date().toISOString()});if(error){toast("Non enregistré : "+error.message);return false}C().TR.achats.set(id,data);return true}
const cleId=(p,f,n)=>(p+four(f)+"_"+num(n)).slice(0,120);
// pro forma sans achat -> achat créé ; factures du même fournisseur qui peuvent lui correspondre
const proformas=()=>[...C().TR.ech].filter(([,d])=>d.sens==="sortie"&&d.nature==="Proforma"&&d.statut!=="annulee");
function candidates(id,d){const x=achatDe(id),a=x&&x[1]||{},non=new Set(a.refusees||[]),dv=new Set([a.devis,...(d.devis_cites||[])].filter(Boolean));
  return[...C().TR.ech].filter(([i,f])=>i!==id&&f.sens==="sortie"&&f.kind!=="fixe"&&f.nature!=="Proforma"&&f.statut!=="annulee"&&!(+f.ttc<0)&&!achatDe(i)&&!non.has(i)&&memeF(nomF(d),nomF(f)))
   .map(([i,f])=>{const w=[];if(a.commande&&(num(f.commande)===num(a.commande)||num(a.commande).length>=5&&num(f.refs).includes(num(a.commande))))w.push("même n° de commande");if((f.devis_cites||[]).some(v=>dv.has(v)))w.push("même devis");
     if(f.ttc!=null&&d.ttc!=null&&Math.abs(f.ttc-d.ttc)<.02)w.push("même montant");return[i,f,w]}).filter(x=>x[2].length).sort((a,b)=>b[2].length-a[2].length).slice(0,3)}
async function assure(id){const x=achatDe(id);if(x)return[x[0],{...x[1]}];const d=C().TR.ech.get(id),k="ach_"+id;const a={fournisseur:nomF(d),commande:d.commande||"",devis:(d.devis_cites||[])[0]||"",ttc:d.ttc??null,tva:d.tva??null,proformas:[id],factures:[],origine:"appli"};
  if(!await putAchat(k,a))return null;await C().putEch(id,{...d,achat:k});return[k,a]}
async function lier(id,fid,nature){const x=await assure(id);if(!x)return;const[k,a]=x,f=C().TR.ech.get(fid);a.factures=[...new Set([...(a.factures||[]),fid])];a.a_confirmer=false;if(!await putAchat(k,a))return;
  await C().putEch(fid,{...f,achat:k,nature:nature||f.nature||"Facture"});toast(nature?"Facture d'acompte reliée.":"Facture reliée : un seul achat, un seul paiement.")}
const nb=()=>{const T=C()&&C().TR;if(!T||T.ok!==true)return 0;return proformas().filter(([id])=>{const x=achatDe(id);return !x||etat(x[1])!=="recue"||aVoir(x[1])}).length};
function alertes(){const L=[],P=proformas().filter(([id,d])=>d.statut==="payee").map(([id,d])=>[id,d,achatDe(id)]).filter(([,,x])=>!x||!pieces(x[1]).F.length&&!pieces(x[1]).Ac.length);
  if(P.length)L.push({t:`${P.length} pro forma payée${P.length>1?"s":""} sans facture : réclamer la facture d'acompte (${P.slice(0,4).map(([,d])=>nomF(d)||d.ref).join(", ")}${P.length>4?"…":""})`,v:"proforma"});
  const liv=[...C().TR.achats.values()].filter(a=>a.livraison&&a.livraison<today()&&(a.proformas||[]).length&&!pieces(a).F.length);
  if(liv.length)L.push({t:`${liv.length} livraison${liv.length>1?"s":""} faite${liv.length>1?"s":""}, facture finale pas reçue : ${liv.slice(0,4).map(a=>a.fournisseur).join(", ")}`,v:"proforma"});
  const v=[...C().TR.ech.values()].filter(d=>d.a_verifier&&d.statut!=="annulee");if(v.length)L.push({t:`${v.length} facture${v.length>1?"s":""} importée${v.length>1?"s":""} à vérifier (hors marge des chantiers en attendant)`,v:"import"});return L}
// ---- lecture des fichiers ----
const COL={fournisseur:/^FOURNISSEUR|^TIERS/,ref:/^(NUMERO|N|NUM|NO) ?(DE |DU )?(LA )?(FACTURE|PROFORMA|PRO FORMA|PIECE)$|^FACTURE$|^REF(ERENCE)? FACTURE/,commande:/COMMANDE/,devis:/DEVIS/,chantier:/^(CODE )?CHANTIER/,type:/^TYPE/,nature:/^NATURE/,date:/^DATE( DE LA| DE)? ?(FACTURE|PROFORMA)?$/,
  echeance:/^(DATE D )?ECHEANCE|^DATE A PAYER/,ht:/^(MONTANT |TOTAL )?HT$/,tva:/^(MONTANT |TOTAL )?TVA$/,ttc:/^(MONTANT |TOTAL )?TTC$/,mode:/^MODE/,htch:/HT CHANTIER|CHANTIER HT/,paye:/DEJA PAYE/,datepaye:/^DATE (DE )?PAIEMENT/,livraison:/LIVRAISON/,recue:/FACTURE RECUE/,pdf:/PDF|FICHIER/,verif:/VERIFIER/,question:/QUESTION|COMMENTAIRE|REMARQUE/};
const tete=h=>pl(h).replace(/[^A-Z0-9]+/g," ").trim();
const nombre=v=>{if(typeof v==="number")return r2(v);let s=String(v??"").replace(/[\s\u00a0\u202f€]/g,"");if(!s)return null;if(s.includes(","))s=s.replace(/\./g,"").replace(",",".");return/^-?\d+(\.\d+)?$/.test(s)?r2(+s):NaN};
const jour=v=>{if(v instanceof Date)return new Date(v.getTime()+432e5).toISOString().slice(0,10);const s=String(v??"").trim();if(!s)return"";let m=s.match(/^(\d{4})-(\d{2})-(\d{2})/),y;if(m)y=[+m[1],+m[2],+m[3]];else{m=s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})$/);if(!m)return null;y=[m[3].length===2?2000+ +m[3]:+m[3],+m[2],+m[1]]}
  const d=new Date(Date.UTC(y[0],y[1]-1,y[2]));return d.getUTCMonth()===y[1]-1&&d.getUTCDate()===y[2]&&y[0]>2000&&y[0]<2100?d.toISOString().slice(0,10):null};
const oui=v=>/^(OUI|O|X|VRAI|TRUE|1|YES)$/.test(pl(v));
function csv(t){t=t.replace(/^\ufeff/,"");const l1=t.split(/\r?\n/)[0],sep=[";","\t",","].sort((a,b)=>l1.split(b).length-l1.split(a).length)[0],R=[];let r=[],c="",q=false;
  for(let i=0;i<t.length;i++){const x=t[i];if(q){if(x==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=x}else if(x==='"'&&!c)q=true;else if(x===sep){r.push(c);c=""}else if(x==="\n"){r.push(c.replace(/\r$/,""));R.push(r);r=[];c=""}else c+=x}
  if(c||r.length){r.push(c.replace(/\r$/,""));R.push(r)}return R.filter(r=>r.some(x=>String(x).trim()))}
async function lignes(file){if(/\.xlsx?$/i.test(file.name)){if(!window.XLSX)await new Promise((ok,ko)=>{const s=document.createElement("script");s.src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";s.onload=ok;s.onerror=()=>ko(new Error("le lecteur Excel ne s'est pas chargé"));document.head.appendChild(s)});
    const wb=XLSX.read(await file.arrayBuffer(),{type:"array",cellDates:true});return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:true,defval:""}).filter(r=>r.some(x=>String(x).trim()))}
  const b=await file.arrayBuffer();let t=new TextDecoder("utf-8").decode(b);if(t.includes("\ufffd"))t=new TextDecoder("windows-1252").decode(b);return csv(t)}
// ---- aperçu : rien n'est écrit ----
function analyse(R,nom){let h=-1,ix={};for(let i=0;i<Math.min(R.length,15)&&h<0;i++){const H=R[i].map(tete),x={};for(const k in COL){const j=H.findIndex(c=>COL[k].test(c)&&!(k==="commande"&&/FOURNISSEUR/.test(c)));if(j>=0)x[k]=j}if(x.fournisseur!=null&&x.ref!=null){h=i;ix=x}}
  if(h<0)return{erreur:"Colonnes non reconnues : il faut au moins « fournisseur » et « numero_facture » ou « numero_proforma »."};
  const H=R[h].map(tete),pro=H.some(c=>/(NUMERO|^N) ?(DE )?PRO ?FORMA/.test(c)),T=C().TR,G=new Map(),out=[];if(pro)ix.ref=H.findIndex(c=>/PRO ?FORMA/.test(c)&&!/DATE/.test(c));
  const fi=pro?H.findIndex(c=>/^(NUMERO|N) ?FACTURE$/.test(c)):-1;
  R.slice(h+1).forEach((r,i)=>{const g=k=>ix[k]==null?"":typeof r[ix[k]]==="string"?r[ix[k]].trim():r[ix[k]]??"",n=h+2+i,L={n,four:String(g("fournisseur")),ref:String(g("ref"))},pb=[];
    if(!L.four||!L.ref){out.push({...L,res:"refusee",raison:!L.four?"fournisseur absent":"numéro absent"});return}
    for(const k of["ht","tva","ttc","htch"]){L[k]=nombre(g(k));if(Number.isNaN(L[k])){pb.push(`montant illisible (${k.toUpperCase()})`);L[k]=null}}
    for(const k of["date","echeance","datepaye","livraison"]){L[k]=jour(g(k));if(L[k]===null){pb.push("date illisible ("+k+")");L[k]=""}}
    L.nature=pro||/PRO ?FORMA/.test(pl(g("type"))+pl(g("nature")))?"Proforma":/ACOMPTE/.test(pl(g("type"))+pl(g("nature")))?"Facture d'acompte":/TRAITE/.test(pl(g("nature")))?"Traite":"";
    L.avoir=/AVOIR/.test(pl(g("type")));for(const k of["commande","devis","mode","pdf","question"])L[k]=String(g(k));L.verif=oui(g("verif"));L.paye=vide(g("paye"))?"":oui(g("paye"))?"oui":/^(NON|N|0|FAUX)$/.test(pl(g("paye")))?"non":"";
    if(pro&&L.datepaye)L.paye="oui";L.facture=fi>=0?String(r[fi]??"").trim():"";L.recue=oui(g("recue"));
    if(L.ttc==null&&L.ht!=null&&L.tva!=null)L.ttc=r2(L.ht+L.tva);if(L.tva==null&&L.ht!=null&&L.ttc!=null)L.tva=r2(L.ttc-L.ht);
    if(L.avoir)for(const k of["ht","tva","ttc","htch"])if(L[k]!=null)L[k]=L[k]?-Math.abs(L[k]):0;
    if(L.ht!=null&&L.tva!=null&&L.ttc!=null&&Math.abs(L.ht+L.tva-L.ttc)>.05)pb.push("HT + TVA ne donne pas le TTC");if(L.ttc==null)pb.push("montant TTC inconnu");
    const dv=(pl(L.devis).match(/D ?\d{9}/)||[""])[0].replace(" ",""),cc=String(g("chantier")).trim();L.dv=dv;
    let ch="";if(cc){if(jobs.has(cc)||cc==="-")ch=cc;else pb.push("chantier inconnu : "+cc)}if(!ch&&dv){const J=[...jobs].filter(([id,j])=>id.includes(dv)||String(j.client||"").includes(dv));if(J.length===1)ch=J[0][0];else pb.push("devis sans chantier : "+dv)}L.ch=ch;L.pb=pb;
    const k=L.nature==="Proforma"?"P":"F",cle=k+four(L.four)+"|"+num(L.ref);if(!num(L.ref)||!four(L.four)){out.push({...L,res:"refusee",raison:"fournisseur ou numéro illisible"});return}(G.get(cle)||G.set(cle,[]).get(cle)).push(L)});
  for(const[cle,g]of G){const L=g[0],pb=[...new Set(g.flatMap(x=>x.pb))],pf=L.nature==="Proforma";
    if(g.length>1){const dif=g.find(x=>["ht","tva","ttc","date"].some(k=>!vide(x[k])&&!vide(L[k])&&x[k]!==L[k]));const multi=g.every(x=>x.htch!=null&&x.ch)&&new Set(g.map(x=>x.ch)).size===g.length;
      if(dif||!multi){out.push({...L,res:"refusee",raison:`même fournisseur et même numéro sur les lignes ${g.map(x=>x.n).join(", ")}${dif?", montants ou dates différents":", sans répartition par chantier"}`,ns:g.map(x=>x.n)});continue}}
    const rep=g.filter(x=>x.htch!=null&&x.ch&&x.ch!=="-").map(x=>({chantier:x.ch,ht:x.htch}));if(rep.length>1&&L.ht!=null&&Math.abs(rep.reduce((t,x)=>t+x.ht,0)-L.ht)>.05)pb.push("la répartition ne fait pas le HT de la facture");
    // déjà connue ? même fournisseur + même numéro, ou même fichier PDF
    const pdf=pl(L.pdf.split(/[\\/]/).pop()),meme=[...T.ech].filter(([,d])=>d.sens==="sortie"&&d.kind!=="fixe"&&(d.nature==="Proforma")===pf);
    const parNum=meme.filter(([,d])=>num(d.ref)===num(L.ref)),parPdf=pdf?meme.filter(([,d])=>pl(String(d.doc||"").split("/").pop())===pdf):[];
    let hit=parNum.filter(([,d])=>memeF(nomF(d),L.four));if(!hit.length)hit=parPdf;if(!hit.length){const sansNom=parNum.filter(([,d])=>!nomF(d));if(sansNom.length)hit=sansNom}
    const base={...L,ns:g.map(x=>x.n)};
    if(hit.length>1){out.push({...base,res:"refusee",raison:"plusieurs factures déjà connues avec ce numéro"});continue}
    if(!hit.length&&parNum.length){out.push({...base,res:"refusee",raison:`ce numéro existe déjà chez ${nomF(parNum[0][1])||"un autre fournisseur"} : à contrôler`});continue}
    const id=hit.length?hit[0][0]:cleId(pf?"pro_":"imp_",L.four,L.ref),old=hit.length?hit[0][1]:T.ech.get(id)||null,o=old&&old.import_annule?null:old;
    const V={tiers:L.four,ref:L.ref,date:L.date,echeance:L.echeance,ttc:L.ttc,tva:L.tva,mode:L.mode,commande:L.commande,chantier:rep.length>1?"":L.ch,livraison:L.livraison};
    if(L.dv)V.devis_cites=[L.dv];if(rep.length>1)V.repartition=rep;if(L.nature)V.nature=L.nature;if(L.paye)V.deja_paye=L.paye;if(L.datepaye)V.paye_dit_le=L.datepaye;
    const set={},dif=[];for(const k in V){const v=V[k];if(vide(v))continue;const w=!o?null:k==="tiers"?nomF(o):o[k];
      if(vide(w)||Array.isArray(w)&&!w.length||k==="echeance"&&o.echeance_estimee&&!o.manuel)set[k]=v;
      else if(k==="tiers"?!memeF(w,v):k==="ref"?false:typeof v==="number"?Math.abs(v-w)>.02:Array.isArray(v)?k==="devis_cites"?!w.includes(v[0]):JSON.stringify(v)!==JSON.stringify(w):pl(v)!==pl(w))dif.push([k,w,v])}
    if(dif.length)pb.push("écart avec l'appli, non remplacé : "+dif.map(([k,w,v])=>`${LAB[k]||k} ${montre(w)} dans l'appli, ${montre(v)} dans le fichier`).join(" ; "));
    if(L.verif)pb.unshift(L.question||"signalée « à vérifier » dans le fichier");
    if(set.echeance)set.echeance_estimee=false;if(!o)Object.assign(set,{sens:"sortie",source:"import",type:L.avoir?"avoir":"facture"});
    const neuf=!o||Object.keys(set).length;if(pb.length&&!(o&&!L.verif&&!Object.keys(set).length&&!dif.length&&!L.pb.length)){set.a_verifier=true;set.question=pb.join(" ; ").slice(0,600)}
    const res=set.a_verifier?"verifier":!o?"nouvelle":neuf?"completee":"connue";out.push({...base,id,avant:old,set,res,nouv:!o,raison:pb.join(" ; "),rep})}
  return{nom,pro,L:out.sort((a,b)=>a.n-b.n)}}
const LAB={ttc:"TTC",tva:"TVA",date:"date",echeance:"échéance",tiers:"fournisseur",mode:"mode",chantier:"chantier",nature:"nature",commande:"commande",livraison:"livraison",repartition:"répartition",devis_cites:"devis",deja_paye:"déjà payé",paye_dit_le:"date de paiement"};
const montre=v=>typeof v==="number"?C().eur2(v):Array.isArray(v)?v.map(x=>x.chantier||x).join(", "):/^\d{4}-\d\d-\d\d$/.test(v)?fr(v):String(v);
const applique=(o,x)=>{const d={...(o&&!(o.import_annule)?o:{}),...x.set};d.ok=d.ttc!=null&&!!d.echeance;const K=Object.keys(x.set).filter(k=>["ttc","tva","date","echeance","tiers","ref","mode","type","devis_cites"].includes(k));if(K.length)d.importe=[...new Set([...(d.importe||[]),...K])];return d};
// ---- validation ----
async function valider(){const P=A.plan;if(!P||A.occ)return;A.occ=true;C().draw();try{const T=C().TR,lot="imp_"+new Date().toISOString().replace(/\D/g,"").slice(0,14)+"_"+Math.random().toString(36).slice(2,6),le=new Date().toISOString();
  const ids=P.L.filter(x=>x.set&&Object.keys(x.set).length).map(x=>x.id);
  if(ids.length){const{data,error}=await window.sbClient.from("treso_echeances").select("id,data").in("id",ids);if(error)throw error;const M=new Map((data||[]).map(r=>[r.id,r.data||{}]));
    for(const x of P.L)if(x.id&&ids.includes(x.id)&&JSON.stringify(tri(M.get(x.id)||null))!==JSON.stringify(tri(x.avant||null)))throw new Error("une facture a changé depuis l'aperçu, choisissez de nouveau le fichier")}
  const tr=[],ec=[],ac=[];for(const x of P.L){const ecr=x.set&&Object.keys(x.set).length;let ach=null,d=null;if(ecr){d=applique(x.avant,x);
      if(d.nature==="Proforma"&&!d.achat){d.achat="ach_"+x.id;const F=x.facture?[...T.ech].filter(([,f])=>f.sens==="sortie"&&f.nature!=="Proforma"&&f.statut!=="annulee"&&num(f.ref)===num(x.facture)&&memeF(nomF(f),x.four)&&!f.achat):[];
        ach={id:d.achat,data:{fournisseur:x.four,commande:x.commande||"",devis:x.dv||"",ttc:d.ttc??null,tva:d.tva??null,livraison:x.livraison||"",proformas:[x.id],factures:F.length===1?[F[0][0]]:[],a_confirmer:x.recue&&F.length!==1,origine:"import",lot}};
        if(F.length===1&&!ec.some(e=>e.id===F[0][0]))ach.lien=F[0][0]}
      ec.push({id:x.id,data:d,maj_le:le});if(ach){ac.push({id:ach.id,data:ach.data,maj_le:le})}}
    tr.push({id:lot+"_"+String(x.n).padStart(4,"0"),lot,data:{fichier:P.nom,ligne:x.ns||[x.n],resultat:x.res,raison:x.raison||"",fournisseur:x.four,ref:x.ref,cible:ecr?x.id:null,nouvelle:!!x.nouv,avant:ecr?x.avant||null:null,apres:ecr?d:null,achat:ach?ach.id:null,lien:ach&&ach.lien||null,par:me||""}})}
  for(const x of tr)if(x.data.lien){const e=ec.find(y=>y.id===x.data.lien);if(e)e.data.achat=x.data.achat;else ec.push({id:x.data.lien,data:{...T.ech.get(x.data.lien),achat:x.data.achat},maj_le:le})}
  // la trace d'abord : en cas de coupure, l'import reste annulable
  for(const[t,L]of[["treso_imports",tr],["treso_achats",ac],["treso_echeances",ec]])if(L.length){const{error}=await table(t,L);if(error)throw error}
  ac.forEach(x=>T.achats.set(x.id,x.data));ec.forEach(x=>T.ech.set(x.id,x.data));A.plan=null;A.lots=null;A.msg=`Import terminé : ${ec.length} ligne${ec.length>1?"s":""} enregistrée${ec.length>1?"s":""}, aucune marquée payée.`}
  catch(e){A.msg="Import non terminé : "+(e&&e.message||e)}A.occ=false;C().draw()}
const tri=o=>o&&typeof o==="object"&&!Array.isArray(o)?Object.fromEntries(Object.keys(o).sort().map(k=>[k,tri(o[k])])):Array.isArray(o)?o.map(tri):o;
const egal=(a,b)=>JSON.stringify(tri(a)??null)===JSON.stringify(tri(b)??null);
// ---- annulation : seulement ce que l'import a écrit et que personne n'a changé depuis ----
async function annuler(lot){const{data,error}=await window.sbClient.from("treso_imports").select("id,lot,data").eq("lot",lot);if(error){toast(error.message);return}
  const T=C().TR,le=new Date().toISOString();let n=0,g=0;for(const r of data||[]){const x=r.data;if(x.annule_le)continue;
    if(x.achat){const a=T.achats.get(x.achat);if(a&&a.lot===lot){for(const f of a.factures||[]){const d=T.ech.get(f);if(d&&d.achat===x.achat){const z={...d};delete z.achat;if(!await C().putEch(f,z))return}}if(!await putAchat(x.achat,{...a,proformas:[],factures:[],annule_le:le}))return}}
    if(x.cible){const d=T.ech.get(x.cible);if(d){let z;if(x.nouvelle){if(d.statut==="payee"||d.doc){g++;continue}z={...d,statut:"annulee",import_annule:true};delete z.achat}
        else{z={...d};for(const k of new Set([...Object.keys(x.apres||{}),...Object.keys(x.avant||{})])){const av=(x.avant||{})[k],ap=(x.apres||{})[k];if(egal(av,ap))continue;if(!egal(d[k],ap)){if(k!=="achat")g++;continue}if(av===undefined)delete z[k];else z[k]=av}}
        if(!await C().putEch(x.cible,z))return;n++}}
    const{error:e2}=await table("treso_imports",{id:r.id,lot,data:{...x,annule_le:le,annule_par:me||""}});if(e2){toast(e2.message);return}}
  A.lots=null;A.msg=`Import annulé : ${n} ligne${n>1?"s":""} remise${n>1?"s":""} comme avant${g?`, ${g} valeur${g>1?"s":""} modifiée${g>1?"s":""} depuis et laissée${g>1?"s":""} telle${g>1?"s":""} quelle${g>1?"s":""}`:""}.`;C().draw()}
async function lots(){A.lots=[];const{data,error}=await window.sbClient.from("treso_imports").select("lot,cree_le,data->>fichier,data->>resultat,data->>annule_le,data->>par").order("cree_le",{ascending:false}).limit(600);if(error){A.msg="Historique illisible : "+error.message}
  const M=new Map();for(const r of data||[]){const l=M.get(r.lot)||M.set(r.lot,{lot:r.lot,le:r.cree_le,f:r.fichier,par:r.par,n:0,ann:true}).get(r.lot);l.n++;if(!r.annule_le)l.ann=false}A.lots=[...M.values()].slice(0,8);C().draw()}
// ---- écrans ----
const RES={nouvelle:["Nouvelle","ok"],completee:["Complétée","ok"],connue:["Déjà connue",""],verifier:["À vérifier","ko"],refusee:["Refusée","ko"]};
function htmlImport(){const P=A.plan;if(!A.lots&&C().TR.ok===true)setTimeout(lots,0);
  const V=[...C().TR.ech].filter(([,d])=>d.a_verifier&&d.statut!=="annulee");
  return`${A.msg?`<p role="status"><b>${E(A.msg)}</b></p>`:""}<p>Choisissez un fichier préparé pour l'appli (factures ou pro forma, CSV ou Excel). Un aperçu s'affiche d'abord : <b>rien n'est enregistré avant « Enregistrer »</b>.</p>
   <label class="btn">Choisir un fichier<input type="file" accept=".csv,.xlsx,.xls,.txt" hidden data-taimp="1"></label>
   ${P?P.erreur?`<p class="afr">${E(P.erreur)}</p>`:`<h3>Aperçu de ${E(P.nom)}</h3><p>${Object.entries(RES).map(([k,[l]])=>[l,P.L.filter(x=>x.res===k).length]).filter(x=>x[1]).map(([l,n])=>`${l} : <b>${n}</b>`).join(" · ")}</p>
    <div class="tbl"><table class="trtab"><thead><tr><th>Ligne</th><th>Fournisseur</th><th>N°</th><th class="n">TTC</th><th>Chantier</th><th>Résultat</th></tr></thead><tbody>${P.L.map(x=>`<tr data-tares="${x.res}"><td>${(x.ns||[x.n]).join(", ")}</td><td>${E(x.four)}</td><td>${E(x.ref)}</td><td class="n">${x.ttc==null?"inconnu":C().eur2(x.ttc)}</td><td>${E((x.rep||[]).length>1?x.rep.map(r=>nomCh(r.chantier)).join(", "):nomCh(x.ch))}</td><td><b class="${RES[x.res][1]==="ko"?"afr":""}">${RES[x.res][0]}</b>${x.raison?`<br><small>${E(x.raison)}</small>`:""}${x.paye==="oui"?`<br><small>Dite déjà payée : à confirmer par vous, non marquée</small>`:""}</td></tr>`).join("")}</tbody></table></div>
    <p><button type="button" class="btn" data-ta="valider" ${A.occ||!P.L.some(x=>x.set&&Object.keys(x.set).length)?"disabled":""}>${A.occ?"Enregistrement…":"Enregistrer"}</button> <button type="button" class="btn ghost" data-ta="fermer" ${A.occ?"disabled":""}>Abandonner</button></p>`:""}
   ${V.length?`<h3>À vérifier (${V.length})</h3><p class="sub">Ces lignes ne comptent pas dans la marge des chantiers tant que vous ne les avez pas validées.</p><div class="tbl"><table class="trtab"><tbody>${V.map(([id,d])=>`<tr><td><b>${E(nomF(d))}</b><br><small>${E(d.ref)}</small></td><td class="n">${d.ttc==null?"inconnu":C().eur2(d.ttc)}</td><td>${E(d.question)}</td><td><button type="button" class="btn ghost small" data-ta="ok" data-id="${E(id)}">C'est bon</button></td></tr>`).join("")}</tbody></table></div>`:""}
   ${A.lots&&A.lots.length?`<h3>Derniers imports</h3><div class="tbl"><table class="trtab"><tbody>${A.lots.map(l=>`<tr><td>${fr(String(l.le).slice(0,10))}</td><td>${E(l.f)}</td><td>${l.n} ligne${l.n>1?"s":""}</td><td>${l.ann?"Annulé":`<button type="button" class="btn ghost small" data-ta="annuler" data-id="${E(l.lot)}">Annuler cet import</button>`}</td></tr>`).join("")}</tbody></table></div>`:""}`}
const nomCh=id=>{if(!id||id==="-")return id==="-"?"Aucun":"";const j=jobs.get(id);return j?String(j.client||id).split(" - ")[0]:id};
function htmlPro(){const L=proformas().map(([id,d])=>{const x=achatDe(id);return{id,d,a:x&&x[1],e:x?etat(x[1]):d.statut==="payee"?"attendue":"apayer"}}),bloc=(k,t,s)=>{const G=L.filter(x=>x.e===k);if(!G.length)return"";
    return`<h3>${t} (${G.length}) · ${C().eur2(som(G.map(x=>[x.id,x.d])))}</h3><p class="sub">${s}</p><div class="tbl"><table class="trtab"><tbody>${G.sort((a,b)=>String(a.d.echeance||"9").localeCompare(String(b.d.echeance||"9"))).map(({id,d,a})=>{const p=a?pieces(a):{F:[],Ac:[]},K=k==="recue"?[]:candidates(id,d),q=a&&p.Ac.length&&p.F.length&&repris(a,p)==null;
      return`<tr><td><b>${E(nomF(d)||"Fournisseur ?")}</b><br><small>Pro forma ${E(d.ref)}${a&&a.commande?" · commande "+E(a.commande):""}</small></td><td>${E(nomCh(d.chantier))}</td><td class="n">${d.ttc==null?"inconnu":C().eur2(d.ttc)}</td>
       <td>${d.statut==="payee"?"payée le "+fr(d.paye_le):`<label class="trpay">Payée le <input type="date" min="2000-01-01" max="2099-12-31" data-trpayele="${E(id)}"></label>${d.deja_paye==="oui"?`<br><small>dite payée${d.paye_dit_le?" le "+fr(d.paye_dit_le):""} : à confirmer</small>`:d.echeance?`<br><small>à payer le ${fr(d.echeance)}</small>`:""}`}</td>
       <td>${[...p.Ac,...p.F].map(([,f])=>`<div>${f.nature==="Facture d'acompte"?"Acompte":"Facture"} ${E(f.ref)} · ${f.ttc==null?"montant inconnu":C().eur2(f.ttc)}</div>`).join("")}${a&&a.a_confirmer?`<small class="afr">Facture dite reçue, mais introuvable dans l'appli</small>`:""}
        ${q?`<div>La facture finale comprend-elle l'acompte ?<br><button type="button" class="btn ghost small" data-ta="repris" data-id="${E(d.achat)}" data-v="1">Oui</button> <button type="button" class="btn ghost small" data-ta="repris" data-id="${E(d.achat)}" data-v="0">Non, c'est le reste</button></div>`:""}
        ${K.map(([i,f,w])=>`<div style="margin:6px 0">Facture ${E(f.ref)} · ${f.ttc==null?"?":C().eur2(f.ttc)} <small>(${w.join(", ")})</small><br><button type="button" class="btn ghost small" data-ta="lier" data-id="${E(id)}" data-f="${E(i)}">Facture finale</button> <button type="button" class="btn ghost small" data-ta="acompte" data-id="${E(id)}" data-f="${E(i)}">Facture d'acompte</button> <button type="button" class="btn ghost small" data-ta="non" data-id="${E(id)}" data-f="${E(i)}">Aucun lien</button></div>`).join("")}
        ${[...p.Ac,...p.F].length?`<button type="button" class="lnk" data-ta="delier" data-id="${E(d.achat)}">Défaire les liens</button>`:""}</td></tr>`}).join("")}</tbody></table></div>`};
  return`<p>Une pro forma est un paiement à prévoir. Elle ne compte ni dans la TVA à déduire, ni dans la marge du chantier.</p>${L.length?bloc("apayer","À payer","Elles entrent dans la prévision à leur date.")+bloc("attendue","Payées, facture attendue","TVA avancée tant que la vraie facture manque : réclamez une facture d'acompte.")+bloc("recue","Facture reçue","Un seul achat et un seul paiement sont comptés."):`<p class="sub">Aucune pro forma. Pour en déclarer une, choisissez « Proforma » dans la colonne Nature de « À payer », ou importez un fichier.</p>`}`}
document.addEventListener("change",async e=>{const t=e.target;if(!t.dataset||t.dataset.taimp==null)return;const f=t.files[0];t.value="";if(!f)return;A.msg="";try{A.plan=analyse(await lignes(f),f.name)}catch(x){A.plan={erreur:"Fichier illisible : "+(x&&x.message||x)}}C().draw()});
document.addEventListener("click",async e=>{const b=e.target.closest&&e.target.closest("[data-ta]");if(!b||b.disabled)return;const D=b.dataset,T=C().TR;
  if(D.ta==="valider")return valider();if(D.ta==="fermer"){A.plan=null;C().draw();return}
  if(D.ta==="annuler"){if(confirm("Annuler cet import ? Les lignes ajoutées sortent de la trésorerie et les cases complétées redeviennent comme avant."))await annuler(D.id);return}
  b.disabled=true;
  if(D.ta==="ok"){const d={...T.ech.get(D.id)};delete d.a_verifier;delete d.question;await C().putEch(D.id,d)}
  if(D.ta==="lier"||D.ta==="acompte")await lier(D.id,D.f,D.ta==="acompte"?"Facture d'acompte":"");
  if(D.ta==="non"){const x=await assure(D.id);if(x)await putAchat(x[0],{...x[1],refusees:[...(x[1].refusees||[]),D.f]})}
  if(D.ta==="repris"){const a=T.achats.get(D.id);await putAchat(D.id,{...a,acompte_repris:D.v==="1"})}
  if(D.ta==="delier"){const a=T.achats.get(D.id);if(await putAchat(D.id,{...a,factures:[],acompte_repris:null}))for(const f of a.factures||[]){const z={...T.ech.get(f)};delete z.achat;await C().putEch(f,z)}}
  C().draw()});
return{four,memeF,du,horsMarge,nb,alertes,html:v=>v==="import"?htmlImport():htmlPro(),analyse,csv,_:A,annuler}})();
