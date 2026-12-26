// ---------- Trésorerie : échéancier des clients (Steven, 26/12/2026) ----------
// Chaque chantier signé a son échéancier, calculé tout seul : 40 % à la commande, 60 % à la livraison (réglage « plan »), modifiable
// par chantier (treso_plans ne garde que ce qui a été changé à la main). Les dates suivent le planning de pose. Les factures de vente
// lues remplacent les échéances dans l'ordre ; ce qui est facturé n'est plus « prévu » : jamais les deux.
// Montant : HT du devis signé × taux de TVA. Taux : saisi, sinon celui des factures du chantier, sinon 20 % (neuf) ou 10 %, « à confirmer ».
window.tresoPlan=(()=>{
const C=()=>window.tresoCore,T=()=>C().TR,E=v=>esc(v==null?"":String(v)),r2=n=>Math.round(n*100)/100,eur=v=>v==null?"inconnu":C().eur2(v);
const EV={commande:"à la commande",fournisseurs:"à la commande fournisseurs",livraison:"à la livraison (pose)",reception:"à la réception",date:"à une date"};
const DEF=[{id:"l1",libelle:"Acompte",pct:40,evenement:"commande"},{id:"l2",libelle:"Solde",pct:60,evenement:"livraison"}];
// conditions écrites sur le devis signé (lues par outil/rentabilite.py) ; « le solde à la réception » suit la règle de Steven : à la livraison
function reglDevis(id){const t=C().plainU(((typeof dirDocs!=="undefined"&&dirDocs.get("vente_"+id))||{}).regl||"").replace(/\s+/g," ");let m;
  if(m=t.match(/(\d+) ?% SIGNATURE.*?(\d+) ?% COMMANDE FOURNISSEURS.*?(\d+) ?% DEPART MARCHANDISES.*SOLDE/)){const s=100-m[1]-m[2]-m[3];return[["Signature",+m[1],"commande"],["Commande fournisseurs",+m[2],"fournisseurs"],["Départ marchandises",+m[3],"livraison"],["Solde",s,"reception"]].map(([libelle,pct,evenement],i)=>({id:"l"+(i+1),libelle,pct,evenement}))}
  if(m=t.match(/VIREMENT A (\d+) JOURS/))return[{id:"l1",libelle:"Totalité",pct:100,evenement:"livraison",delai:+m[1]}];
  if((m=t.match(/^(\d+) ?% A LA COMMANDE/))&&+m[1]!==40&&+m[1]<100)return[{id:"l1",libelle:"Acompte",pct:+m[1],evenement:"commande"},{id:"l2",libelle:"Solde",pct:100-m[1],evenement:"livraison"}];return null}
const defLignes=j=>{if(j.__id&&!j.sansAcompte){const L=reglDevis(j.__id);if(L)return L}const R=((T().regs.get("plan")||{}).lignes||[]).filter(l=>+l.pct>0&&EV[l.evenement]);const L=(R.length?R:DEF).map((l,i)=>({...l,id:l.id||"l"+(i+1),libelle:l.libelle||(l.evenement==="commande"?"Acompte":"Solde")}));
  return j.sansAcompte?[{id:"l1",libelle:"Totalité",pct:100,evenement:"livraison"}]:L};
// ---- factures de vente d'un chantier : choisi par Marine, n° de devis, sinon nom du client s'il ne correspond qu'à un chantier ----
let ix=null,ixK="";
function index(){const V=[...T().ech].filter(([,d])=>d.sens==="entree"&&d.kind!=="fixe"&&d.statut!=="annulee"),k=V.length+"|"+jobs.size+"|"+(T().rev||0);if(ix&&ixK===k)return ix;ixK=k;const M=new Map(),sans=[];
  const J=[...jobs].map(([id,j])=>[id,j,id+" "+(j.client||""),new Set(C().motsU((j.client||"")+" "+(j.clientNom||"")))]);
  for(const[fid,d]of V){let id="",sur=true;if(d.chantier){id=d.chantier==="-"?"-":jobs.has(d.chantier)?d.chantier:""}
    if(!id&&d.devis){const n=d.devis.slice(0,10),L=J.filter(x=>x[2].includes(n));if(L.length===1)id=L[0][0]}
    if(!id&&!d.devis){const W=C().motsU(d.tiers_m||d.tiers||""),L=W.length?J.filter(x=>W.every(w=>x[3].has(w))&&sd(x[1],"signe")&&d.date&&d.date>=sd(x[1],"signe")):[];if(L.length===1){id=L[0][0];sur=false}}
    if(id==="-")continue;if(!id){sans.push([fid,d]);continue}(M.get(id)||M.set(id,[]).get(id)).push([fid,d,sur])}
  return ix={M,sans}}
const regle=d=>d.statut==="payee"?+d.ttc||0:d.type==="avoir"||+d.ttc<0?0:d.reste!=null?Math.max(0,(+d.ttc||0)-(+d.reste)):0;
const tauxDe=d=>d.tva==null||!d.ttc||d.ttc===d.tva?null:d.tva/(d.ttc-d.tva);
// payé aux fournisseurs par chantier, une seule fois par achat (pro forma ou acompte puis facture finale) ; calculé une fois par changement
let px=null,pxK="";
function payes(){const k=(T().rev||0)+"|"+T().ech.size+"|"+jobs.size;if(px&&pxK===k)return px;pxK=k;px=new Map();const add=(id,v)=>id&&px.set(id,(px.get(id)||0)+v),G=new Map();
  const met=(d,v)=>{const R=(d.repartition||[]).filter(x=>x.ht!=null),S=R.reduce((t,x)=>t+(+x.ht),0);if(S)for(const x of R)add(x.chantier,v*x.ht/S);else add(C().chantierOf(d),v)};
  for(const[,d]of T().ech){if(d.sens!=="sortie"||d.kind==="fixe"||d.statut!=="payee"||d.ttc==null)continue;if(d.achat){(G.get(d.achat)||G.set(d.achat,[]).get(d.achat)).push(d);continue}met(d,+d.ttc)}
  for(const L of G.values()){const s=f=>L.filter(f).reduce((t,d)=>t+(+d.ttc),0),P=s(d=>d.nature==="Proforma"),A=s(d=>d.nature==="Facture d'acompte"),F=s(d=>d.nature!=="Proforma"&&d.nature!=="Facture d'acompte"),a=T().achats.get(L[0].achat)||{},tot=a.ttc!=null&&a.ttc!==""?+a.ttc:Math.max(P,A,F);met(L[L.length-1],a.acompte_repris===false?Math.max(P,A+F):Math.max(P,F,Math.min(A+F,tot)))}
  return px}
// ---- calcul d'un chantier ----
function calc(id){const j=jobs.get(id),s=T().plans.get(id)||{},L=(index().M.get(id)||[]),F=L.map(x=>x[1]),pq=[];
  const v=(typeof dirDocs!=="undefined"&&dirDocs.get("vente_"+id))||{},ch=typeof chifOf==="function"?chifOf(id):null,hd=+v.ht>0?+v.ht:null,hc=hd==null&&ch&&+ch.montant>0?+ch.montant:null,ht0=hd??hc;
  let bases=s.bases,oT="saisie",oH="saisi";
  if(!bases){oH=hd!=null?"devis":hc!=null?"chiffrage":"";if(hc!=null&&!s.confirme)pq.push("montant pris dans le chiffrage, devis signé non lu");
    const R=F.filter(d=>+d.ttc>0).map(tauxDe).filter(t=>t!=null);let t=null;
    const dv=hd!=null&&Array.isArray(v.tva)&&v.tva.length&&Math.abs(v.tva.reduce((a,x)=>a+x[1],0)-hd)<1.01?v.tva:null;
    if(s.sous_traitance){t=0;oT="sous-traitance"}
    else if(dv)oT="devis"
    else if(R.length&&Math.max(...R)-Math.min(...R)<.004){const m=R.reduce((a,b)=>a+b,0)/R.length,n=[0,.055,.1,.2].find(x=>Math.abs(x-m)<.002);t=n??m;oT="facture";if(n==null&&!s.confirme)pq.push(`taux moyen ${(m*100).toFixed(1).replace(".",",")} % : devis à plusieurs taux, à détailler`);if(t===0&&!s.confirme)pq.push("factures sans TVA : sous-traitance ?")}
    else{t=j.type==="neuf"?.2:.1;oT="supposé";if(!s.confirme)pq.push(R.length?"taux différents selon les factures":"taux de TVA supposé")}
    bases=ht0==null?[]:oT==="devis"?dv.map(x=>({taux:x[0],ht:x[1],tva:x[2]})):[{taux:t,ht:ht0}]}
  else if(s.sous_traitance)bases=bases.map(b=>({ht:b.ht,taux:0}));
  const ok=bases.length&&bases.every(b=>b.ht!=null&&b.ht!==""&&b.taux!=null),ht=ok?r2(bases.reduce((t,b)=>t+(+b.ht),0)):null,ttc=ok?r2(bases.reduce((t,b)=>t+(b.tva!=null?r2(+b.ht+b.tva):r2(+b.ht*(1+(+b.taux)))),0)):null;
  if(s.bases&&hd!=null&&ht!=null&&Math.abs(hd-ht)>1)pq.push(`le devis signé dit ${eur(hd)} HT, l'échéancier ${eur(ht)} HT`);
  // lignes : retenue de garantie à part, libérée un an après la réception
  const ret=ttc==null?0:r2(ttc*(+s.retenue||0)/100),net=ttc==null?null:r2(ttc-ret),src=s.lignes||defLignes({...j,__id:id});let out=src.map(l=>({...l,m:net==null?null:l.montant!=null&&l.montant!==""?+l.montant:r2(net*(+l.pct||0)/100)}));
  if(net!=null&&out.length){const S=r2(out.reduce((t,l)=>t+l.m,0));if(Math.abs(S-net)<=.05)out[out.length-1].m=r2(out[out.length-1].m+net-S);else pq.push(`les lignes font ${eur(S)} au lieu de ${eur(net)}`)}
  if(ret)out.push({id:"ret",libelle:`Retenue de garantie ${String(s.retenue).replace(".",",")} %`,evenement:"retenue",m:ret});
  // facturé et réglé : une facture finale qui reprend l'acompte ne s'ajoute pas à lui
  const som=(X,f)=>r2(X.reduce((t,d)=>t+f(d),0)),tt=d=>+d.ttc||0,Ac=F.filter(d=>d.type==="acompte"),Av=F.filter(d=>d.type==="avoir"||tt(d)<0),Fi=F.filter(d=>!Ac.includes(d)&&!Av.includes(d)),fa=som(Ac,tt),ff=som(Fi,tt),av=som(Av,d=>-Math.abs(tt(d)));
  const rep=Fi.length>0&&Ac.length>0&&ttc!=null&&fa+ff+av>ttc*1.01;let fact=r2((rep?Math.max(fa,ff):fa+ff)+av),reg=r2(rep?Math.max(som(Ac,regle),som(Fi,regle)):som(Ac,regle)+som(Fi,regle));
  if(fact<0){fact=0;pq.push("avoir sans la facture d'origine")}if(ttc!=null&&fact>ttc*1.01)pq.push(`facturé ${eur(fact)}, plus que le devis`);
  if(L.some(x=>!x[2]))pq.push("facture reliée par le nom du client");
  // les étapes cochées dans le suivi couvrent les factures anciennes que l'appli n'a pas lues
  let a=fact,b=reg;const t0=today();const vu=k=>sd(j,k),poseF=vu("pose");
  for(const l of out){if(l.m==null)continue;const f=Math.min(Math.max(a,0),l.m);a=r2(a-f);l.fact=f;const g=Math.min(Math.max(b,0),l.m);b=r2(b-g);l.reg=g;l.prevu=Math.max(0,r2(l.m-f));if(l.prevu<1)l.prevu=0;
    if(l.prevu&&l.id!=="ret"){const com=l.evenement==="commande",suivi=vu("paye")||com&&vu("acompte")?"réglé":vu("facture")||com&&vu("facac")?"facturé":"";if(suivi){l.suivi=suivi;l.prevu=0}}
    if(!l.prevu)continue;const e=l.evenement;let d="",w="";
    if(l.date){d=l.date;w="date saisie"}
    else if(e==="commande"){const x=vu("signe");if(!x)w="date de signature inconnue";else if(days(x)>60)w="signé depuis plus de 60 jours, acompte non coché : à vérifier";else{d=C().plusJ(x,7);w="signature + 7 jours"}}
    else if(e==="date")w="date à saisir";
    else if(e==="fournisseurs"){const x=vu("cmd")||vu("cmdok"),y=vu("signe");if(x){d=C().plusJ(x,7);w="commande fournisseurs + 7 jours"}else if(y){d=C().plusJ(y,37);w="commande fournisseurs estimée 30 jours après la signature"}else w="date de signature inconnue"}
    else{let p="",o="";if(j.fourniture){p=vu("livre")||vu("livprev");o="livraison"}else if(poseF){p=poseF;o="pose faite"}else{try{const P=posePrevue(id,j);p=P&&P.d||"";o=P?"pose "+P.src:""}catch(_){}}
      if(e==="retenue"){const x=vu("recep")||p;if(x){d=C().plusJ(x,365);w="un an après la réception"}else w="date de pose inconnue"}
      else if(!p)w=j.fourniture?"date de livraison inconnue":"date de pose inconnue";else if(poseF&&e!=="retenue"){w="posé : à facturer"}else{d=C().plusJ(e==="reception"&&vu("recep")||p,+l.delai||7);w=o+` + ${+l.delai||7} jours`}}
    l.base=e==="livraison"&&!l.date?(j.fourniture?vu("livre")||vu("livprev"):(()=>{try{const P=posePrevue(id,j);return P&&P.d||""}catch(_){return""}})()):"";l.d=d&&d<t0?C().plusJ(t0,7):d;l.pourquoi=w+(d&&d<t0?", dépassée : comptée la semaine prochaine":"")}
  // avancé par MGDS : réglé par le client moins payé aux fournisseurs
  const pf=payes().get(id)||0;
  const suiviR=out.some(l=>l.suivi==="réglé"),prevu=ttc==null?null:r2(out.reduce((t,l)=>t+(l.prevu||0),0));
  return{id,j,s,bases,oT,oH,ht,ttc,L,lignes:out,fact,reg,prevu,suiviR,pf:r2(pf),solde:suiviR&&!reg?null:r2(reg-pf),pq,propre:!!s.lignes}}
const actifs=()=>[...jobs].filter(([id,j])=>!done(j)&&!sd(j,"paye")).map(([id])=>id);
function prev(o){const O=[],t0=today();for(const id of actifs()){const c=calc(id),L=c.lignes.map(l=>({...l}));
  // simulation : autre acompte (chantiers dont l'acompte n'est pas facturé), solde payé avant la pose
  if(o&&o.ac!=null&&o.ac!==""&&c.ttc!=null){const a=L.find(l=>l.evenement==="commande"&&l.prevu&&!l.fact),b=[...L].reverse().find(l=>l!==a&&l.id!=="ret"&&l.prevu);if(a&&b){const n=Math.min(a.prevu+b.prevu,r2(c.ttc*o.ac/100));b.prevu=r2(b.prevu+a.prevu-n);a.prevu=n}}
  if(o&&o.av!=null&&o.av!=="")for(const l of L)if(l.base&&l.d){const x=C().plusJ(l.base,-o.av);l.d=x<t0?t0:x}
  for(const l of L)if(l.prevu>0&&l.d)O.push({id:"plan_"+id+"_"+l.id,date:l.d,sens:"entree",montant:l.prevu,tiers:c.j.client,type:l.libelle.toLowerCase()+" à facturer",estime:1,chantier:id,tx:(c.ttc-c.ht)/c.ttc})}return O}
async function put(id,data){data={...data,maj:today(),par:me||""};const{error}=await window.sbClient.from("treso_plans").upsert({id,data,maj_le:new Date().toISOString()});if(error){toast("Non enregistré : "+error.message);return false}T().plans.set(id,data);return true}
// ---- écran ----
const court=j=>String(j.client||"").split(" - ")[0],TX=[["0.055","5,5 %"],["0.1","10 %"],["0.2","20 %"],["0","0 %"]];
function fiche(c){const k=E(c.id),S=c.s,B=c.bases.length?c.bases:[{taux:c.j.type==="neuf"?.2:.1,ht:""}];
  return`<div class="tbl"><table class="trtab"><thead><tr><th>Échéance</th><th>Part</th><th>Quand</th><th class="n">Montant TTC</th><th>État</th><th></th></tr></thead><tbody>${c.lignes.map(l=>{const f=l.id==="ret",a=`data-tp="ligne" data-id="${k}" data-l="${E(l.id)}"`;
    return`<tr><td>${f?E(l.libelle):`<input type="text" ${a} data-k="libelle" value="${E(l.libelle)}" aria-label="Libellé" style="max-width:150px">`}</td><td>${f?"":l.montant!=null&&l.montant!==""?`<input type="number" step="any" inputmode="decimal" ${a} data-k="montant" value="${l.montant}" aria-label="Montant TTC" style="max-width:110px"> €`:`<input type="number" step="any" inputmode="decimal" ${a} data-k="pct" value="${l.pct??""}" aria-label="Pourcentage" style="max-width:70px"> %`}</td>
     <td>${f?"":`<select ${a} data-k="evenement" aria-label="Quand">${Object.entries(EV).map(([v,t])=>`<option value="${v}" ${l.evenement===v?"selected":""}>${t}</option>`).join("")}</select>${l.evenement==="date"?` <input type="date" min="2000-01-01" max="2099-12-31" ${a} data-k="date" value="${E(l.date)}" aria-label="Date">`:""}`}</td><td class="n">${eur(l.m)}</td>
     <td>${l.m==null?"":[l.reg>0?`réglé ${eur(l.reg)}`:"",l.fact-l.reg>.5?`facturé, à régler ${eur(l.fact-l.reg)}`:"",l.suivi?`${l.suivi} d'après le suivi, facture non lue`:"",l.prevu?`prévu ${eur(l.prevu)}${l.d?" le "+fr(l.d):""}<br><small class="${l.d?"sub":"afr"}">${E(l.pourquoi)}${l.d?"":" (hors prévision)"}</small>`:""].filter(Boolean).join("<br>")}</td><td>${f||c.lignes.length<2?"":`<button type="button" class="btn ghost small" data-tpb="oter" data-id="${k}" data-l="${E(l.id)}">Retirer</button>`}</td></tr>`}).join("")}</tbody></table></div>
   <p><button type="button" class="btn ghost small" data-tpb="pct" data-id="${k}">＋ Échéance en %</button> <button type="button" class="btn ghost small" data-tpb="mt" data-id="${k}">＋ Situation (montant)</button>${c.propre?` <button type="button" class="btn ghost small" data-tpb="defaut" data-id="${k}">Revenir à l'échéancier habituel</button>`:""}</p>
   <p>${B.map((b,i)=>`<label>HT <input type="number" step="any" inputmode="decimal" data-tp="base" data-id="${k}" data-i="${i}" data-k="ht" value="${b.ht}" placeholder="inconnu" style="max-width:120px"></label> à <select data-tp="base" data-id="${k}" data-i="${i}" data-k="taux" aria-label="Taux de TVA" style="width:auto;display:inline-block">${(TX.some(x=>+x[0]===+b.taux)?TX:[[String(b.taux),(b.taux*100).toFixed(1).replace(".",",")+" % (moyen)"],...TX]).map(([v,t])=>`<option value="${v}" ${+v===+b.taux?"selected":""}>${t}</option>`).join("")}</select>${c.s.bases&&B.length>1?` <button type="button" class="btn ghost small" data-tpb="otaux" data-id="${k}" data-i="${i}">Retirer</button>`:""}`).join("<br>")} <button type="button" class="btn ghost small" data-tpb="taux" data-id="${k}">＋ Autre taux</button></p>
   <p><label><input type="checkbox" data-tp="st" data-id="${k}" ${S.sous_traitance?"checked":""}> Sous-traitance, facturée sans TVA</label> · <label>Retenue de garantie <input type="number" step="any" inputmode="decimal" data-tp="ret" data-id="${k}" value="${S.retenue||""}" placeholder="0" style="max-width:64px"> %</label></p>
   ${c.L.length?`<p class="sub">Factures : ${c.L.map(([fid,d,sur])=>`${E(d.ref)} ${E(d.type==="facture"?"":d.type||"")} ${eur(d.ttc)}${sur?"":` (reliée par le nom) <button type="button" class="btn ghost small" data-tpb="oui" data-id="${k}" data-f="${E(fid)}">C'est ce chantier</button> <button type="button" class="btn ghost small" data-tpb="non" data-f="${E(fid)}">Non</button>`}`).join(" · ")}</p>`:""}
   ${c.pq.length?`<p class="afr">À confirmer : ${E(c.pq.join(" ; "))}.${!S.confirme&&c.ttc!=null&&/supposé|chiffrage|moyen|sans TVA|différents/.test(c.pq.join())?` <button type="button" class="btn small" data-tpb="bon" data-id="${k}">Montant et taux corrects</button>`:""}</p>`:""}`}
function html(){const L=actifs().map(calc).sort((a,b)=>String(a.j.client).localeCompare(String(b.j.client))),N=L.filter(c=>c.pq.length||c.ttc==null),V=T().planF?N:L,som=f=>V.reduce((t,c)=>t+(f(c)||0),0),inc=V.filter(c=>c.ttc==null).length,hp=V.reduce((t,c)=>t+c.lignes.filter(l=>l.prevu&&!l.d).reduce((x,l)=>x+l.prevu,0),0);
  return`<p>Chaque chantier signé a son échéancier. Les dates suivent le planning et une facture émise remplace l'échéance prévue. Cliquez sur un chantier pour le modifier.</p>
   <div class="trk"><span>À facturer <b>${C().eur(som(c=>c.prevu))}</b></span><span>Facturé, à régler <b>${C().eur(som(c=>Math.max(0,c.fact-c.reg)))}</b></span>${hp>0?`<span>dont sans date, hors prévision <b class="afr">${C().eur(hp)}</b></span>`:""}${inc?`<span class="afr">${inc} chantier${inc>1?"s":""} au montant inconnu</span>`:""}</div>
   <div class="chips"><button type="button" class="chip" data-tpb="tous" aria-pressed="${!T().planF}">Tous (${L.length})</button><button type="button" class="chip" data-tpb="conf" aria-pressed="${!!T().planF}">À confirmer (${N.length})</button></div>
   ${V.map(c=>{const n=c.lignes.filter(l=>l.prevu&&l.d).sort((a,b)=>a.d.localeCompare(b.d))[0];return C().depli("p"+c.id,`<b>${E(court(c.j))}</b> · ${c.ttc==null?`<span class="afr">montant inconnu</span>`:eur(c.ttc)+" TTC"} <span class="sub">· réglé ${eur(c.reg)}${c.suiviR?" (acompte réglé d'après le suivi)":""} · à facturer ${eur(c.prevu)}${n?` · prochaine le ${fr(n.d)}`:""}${c.pf?` · fournisseurs payés ${eur(c.pf)}`:""}</span>${c.solde!=null&&c.solde<-1?` <b class="afr">MGDS avance ${eur(-c.solde)}</b>`:""}${c.pq.length?` <small class="afr">à confirmer</small>`:""}`,T().dep.has("p"+c.id)?fiche(c):"")}).join("")||`<p class="sub">Rien à afficher.</p>`}
   ${index().sans.length?C().depli("psans",`Factures de vente sans chantier (${index().sans.length})`,`<p class="sub">Chantiers terminés, ou client pas reconnu. À relier seulement si le chantier est encore dans l'appli.</p><div class="tbl"><table class="trtab"><tbody>${index().sans.map(([fid,d])=>`<tr><td>${fr(d.date)}</td><td>${E(d.tiers_m||d.tiers||d.devis||"?")}<br><small>${E(d.ref)}</small></td><td class="n">${eur(d.ttc)}</td><td><select class="trsel" data-trset="${E(fid)}|chantier" aria-label="Chantier"><option value="">Chantier ?</option><option value="-">Aucun</option>${[...jobs].sort((a,b)=>String(a[1].client).localeCompare(String(b[1].client))).map(([id,j])=>`<option value="${E(id)}">${E(court(j))}</option>`).join("")}</select></td></tr>`).join("")}</tbody></table></div>`):""}`}
const nb=()=>T().ok===true?actifs().map(calc).filter(c=>c.pq.length||c.ttc==null).length:0;
const alertes=()=>{const n=nb();return n?[{t:`${n} échéancier${n>1?"s":""} client à confirmer (montant, taux de TVA ou facture)`,v:"plans"}]:[]};
const nv=c=>c.s.lignes?c.s.lignes.map(l=>({...l})):defLignes({...c.j,__id:c.id}).map(l=>({...l}));
const val=t=>t.value===""?"":+String(t.value).replace(",",".");
document.addEventListener("change",async e=>{const t=e.target,D=t.dataset;if(!D||!D.tp)return;const c=calc(D.id),s={...c.s};
  if(D.tp==="ligne"){s.lignes=nv(c).map(l=>{if(l.id!==D.l)return l;const x={...l};if(D.k==="pct"||D.k==="montant")x[D.k]=val(t)===""?0:val(t);else x[D.k]=t.value;if(D.k==="evenement"&&t.value!=="date")delete x.date;return x})}
  if(D.tp==="base"){const B=(c.bases.length?c.bases:[{taux:c.j.type==="neuf"?.2:.1,ht:""}]).map(({tva,...b})=>b);B[+D.i][D.k]=D.k==="ht"?val(t):+t.value;s.bases=B}
  if(D.tp==="st")s.sous_traitance=t.checked;if(D.tp==="ret")s.retenue=Math.min(100,Math.max(0,val(t)||0));
  await put(D.id,s);C().draw()});
document.addEventListener("toggle",e=>{const k=e.target.dataset&&e.target.dataset.trdep;if(k&&k[0]==="p"&&k!=="psans"&&e.target.open&&!e.target.querySelector("table"))C().draw()},true);
document.addEventListener("click",async e=>{const b=e.target.closest&&e.target.closest("[data-tpb]");if(!b||b.disabled)return;const D=b.dataset,a=D.tpb;if(a==="tous"||a==="conf"){T().planF=a==="conf";C().draw();return}b.disabled=true;
  if(a==="oui"||a==="non"){await C().putEch(D.f,{...T().ech.get(D.f),chantier:a==="oui"?D.id:"-"});C().draw();return}
  const c=calc(D.id),s={...c.s},nid="l"+Date.now().toString(36);
  if(a==="pct")s.lignes=[...nv(c),{id:nid,libelle:"Échéance",pct:0,evenement:"livraison"}];if(a==="mt")s.lignes=[...nv(c),{id:nid,libelle:"Situation",montant:0,evenement:"date",date:""}];
  if(a==="oter")s.lignes=nv(c).filter(l=>l.id!==D.l);if(a==="defaut"){if(!confirm("Remettre l'échéancier habituel pour ce chantier ?")){b.disabled=false;return}delete s.lignes}
  if(a==="taux")s.bases=[...(c.bases.length?c.bases.map(({tva,...b})=>b):[{taux:.1,ht:""}]),{taux:.055,ht:0}];if(a==="otaux")s.bases=c.bases.filter((_,i)=>i!==+D.i);if(a==="bon")s.confirme=true;
  await put(D.id,s);C().draw()});
return{actifs,calc,prev,html,nb,alertes,index}})();
