// ---------- Trésorerie : prévision 12 semaines, TVA au mois, simulation (Steven, 26/12/2026) ----------
// Tout part d'une seule liste de mouvements à venir (factures, pro forma, ARC, échéanciers clients, charges) : la TVA et la
// simulation se calculent dessus, jamais à côté. TVA collectée à l'encaissement, au taux du chantier ; TVA déductible seulement
// sur une vraie facture ; sans facture reçue, prévue 14 jours après la livraison. Crédit reporté sur le mois suivant.
// La simulation ne fait que recalculer : elle n'enregistre rien.
window.tresoPrev=(()=>{
const C=()=>window.tresoCore,T=()=>C().TR,E=v=>esc(v==null?"":String(v)),r2=n=>Math.round(n*100)/100,J=(d,n)=>C().plusJ(d,n),eur=v=>C().eur(v),H=230;
const dates=(a,b)=>Math.round((new Date(b+"T12:00")-new Date(a+"T12:00"))/864e5),med=L=>{const s=[...L].sort((a,b)=>a-b);return s[Math.floor((s.length-1)/2)]};
const REG={periode:"mois",depuis:"2027-01",confirme:false,credit:"reporte",jour_paiement:20,delai_deduction_j:14},rt=()=>({...REG,...(T().regs.get("tva")||{})});
let M0={k:"",v:new Map()};const memo=(k,f)=>{const g=(T().rev||0)+"|"+T().ech.size+"|"+jobs.size+"|"+today();if(M0.k!==g)M0={k:g,v:new Map()};if(!M0.v.has(k))M0.v.set(k,f());return M0.v.get(k)};
// ---- conditions d'un fournisseur : réglées par Marine, sinon constatées sur ses factures, sinon à la commande (pro forma) ----
const histo=()=>memo("histo",()=>{const G=new Map();for(const d of T().ech.values()){if(d.sens!=="sortie"||d.kind==="fixe"||d.nature==="Proforma"||d.statut==="annulee")continue;const n=C().tiersOf(d),k=tresoAchat.four(n);if(!k)continue;const g=G.get(k)||G.set(k,{nom:n,j:[],tva:[]}).get(k);
  if(d.date&&d.echeance&&(!d.echeance_estimee||d.manuel))g.j.push(dates(d.date,d.echeance));if(d.tva!=null&&d.ttc>0)g.tva.push(+d.tva)}return G});
function cond(nom){const k=tresoAchat.four(nom||""),s=k&&T().regs.get("four_"+k)||{},h=histo().get(k)||{j:[],tva:[]},ht=/^(KELLER|CEYSSENS)/.test(k)||k.includes("CEYSSENS")||h.tva.length>1&&h.tva.every(x=>!x);
  let c="commande",j=0,src="habituel";if(!k){c="livraison";j=45;src="fournisseur inconnu"}else if(h.j.length>1){const m=med(h.j);src="constaté";if(m>=10){c="livraison";j=m}}
  if(s.condition){c=s.condition==="commande"?"commande":"livraison";j=+s.jours||0;src="réglé"}return{c,j,src,ht:s.tva?s.tva==="HT":ht,plaf:s.plafond>0?+s.plafond:null,note:s.note||""}}
// ---- encours limité par fournisseur (Steven, 26/12/2026 ; les montants sont dans treso_reglages, jamais ici) ----
// encours = factures reçues pas encore payées + livraisons à venir pas encore échues ; ce qui dépasse le plafond est payé à la commande
const ouvertes=k=>[...T().ech.values()].filter(d=>d.sens==="sortie"&&d.kind!=="fixe"&&d.nature!=="Proforma"&&C().ouverte(d)&&d.ttc!=null&&tresoAchat.four(C().tiersOf(d)||"")===k).map(d=>({m:d.type==="avoir"?-Math.abs(d.ttc):C().montantDu(d),e:d.echeance||today()}));
function plafonds(out){const t0=today();for(const k of new Set(out.map(x=>x.k))){if(!k)continue;const L=out.filter(x=>x.k===k&&x.liv).sort((a,b)=>a.liv.localeCompare(b.liv));if(!L.length)continue;const p=cond(L[0].tiers.split(" · ")[0]).plaf;if(!p)continue;
  const O=ouvertes(k);for(const x of L){const enc=O.filter(o=>o.e>x.liv).reduce((t,o)=>t+o.m,0),place=Math.max(0,p-enc),trop=r2(x.montant-place);
    if(trop>1){let d=x.cmd?J(x.cmd,7):J(t0,7);if(d<t0)d=J(t0,7);if(d>x.liv)d=x.liv;out.push({...x,id:x.id+"_av",date:d,montant:trop,type:`ARC, à la commande : dépasse l'encours de ${eur(p)}`,tva:0,tvaD:"",trop:1});x.montant=r2(x.montant-trop)}
    if(x.montant>0)O.push({m:x.montant,e:x.date})}}
  for(let i=out.length-1;i>=0;i--)if(!(out[i].montant>0)){const y=out.find(z=>z.id===out[i].id+"_av");if(y){y.tva=out[i].tva;y.tvaD=out[i].tvaD}out.splice(i,1)}}
const encours=k=>r2(ouvertes(k).reduce((t,o)=>t+o.m,0));
// ---- ARC validés pas encore facturés ni en pro forma ----
const arcs=()=>memo("arcs",()=>{const out=[],hors=[];if(typeof rtArcs!=="function"||typeof dirDocs==="undefined")return{out,hors};const t0=today(),par=new Map();
  for(const[id,d]of T().ech){if(d.sens!=="sortie"||d.kind==="fixe"||d.statut==="annulee"||d.type==="avoir"||d.ttc==null)continue;if(d.nature==="Proforma"&&d.achat&&C().achatFacture(d))continue;if(d.nature!=="Proforma"&&tresoAchat.horsMarge(id))continue;
    if(d.nature==="Facture d'acompte"&&d.achat&&[...T().ech.values()].some(x=>x.achat===d.achat&&x.nature==="Proforma"&&x.statut!=="annulee"))continue;
    const R=(d.repartition||[]).filter(x=>x.ht!=null),h=d.tva!=null?d.ttc-d.tva:d.ttc/1.2,add=(c,v)=>{if(c)(par.get(c)||par.set(c,[]).get(c)).push([tresoAchat.four(C().tiersOf(d)||""),v])};if(R.length)R.forEach(x=>add(x.chantier,+x.ht));else add(C().chantierOf(d),h)}
  for(const[id,j]of jobs){if(done(j)||sd(j,"paye"))continue;const L=rtArcs((dirDocs.get("achat_"+id)||{}).arcs||[]).list;if(!L.length)continue;const A=arcsOf(j).filter(x=>!/^atelier/i.test(x.four||"")).map(x=>/\?/.test(x.four||"")?{...x,four:""}:x),G=new Map(),nom=court(j);
    for(const a of L){if(a.ht==null){hors.push({t:`ARC sans montant lu : ${nom}`});continue}const D=C().plainU(a.doc||""),n=D.replace(/[^A-Z0-9]/g,"");
      let x=A.find(x=>String(x.ref||"").replace(/[^A-Za-z0-9]/g,"").length>=4&&n.includes(C().plainU(x.ref).replace(/[^A-Z0-9]/g,"")))||A.find(x=>tresoAchat.four(x.four||"").length>=4&&n.includes(tresoAchat.four(x.four)));if(!x&&new Set(A.map(y=>tresoAchat.four(y.four||""))).size===1)x=A[0];
      let f=x&&x.four||"";if(!f)for(const[k,h]of histo())if(k.length>=4&&n.includes(k)){f=h.nom;break}
      const k=tresoAchat.four(f),g=G.get(k)||G.set(k,{four:f,ht:0,liv:"",livre:false}).get(k);g.ht+=+a.ht;if(x){const l=x.livre&&x.livre.d||x.prev||"";if(l>g.liv){g.liv=l;g.livre=!!(x.livre&&x.livre.d)}}}
    const reste=(par.get(id)||[]).slice();const pris=(g,k)=>{for(let i=reste.length-1;i>=0;i--)if(!k||tresoAchat.memeF(k,reste[i][0])){g.ht-=reste[i][1];reste.splice(i,1)}};
    for(const[k,g]of G)if(k)pris(g,k);if(G.has(""))pris(G.get(""),"");
    for(const[k,g]of G){g.ht=r2(g.ht);if(g.ht<20)continue;const c=cond(g.four);let liv=g.liv||sd(j,"livre")||sd(j,"livprev")||"",w="livraison";if(!liv){try{const P=posePrevue(id,j);if(P&&P.d){liv=J(P.d,-7);w="pose − 7 jours"}}catch(_){}}
      const t9=J(t0,-14);if(!g.livre&&!sd(j,"livre")&&liv&&liv<t0){let q="";try{const P=posePrevue(id,j);q=P&&P.d?J(P.d,-7):""}catch(_){}if(q>t0){liv=q;w="pose − 7 jours"}else if(liv<t9)liv="vieux"}
      const ttc=r2(g.ht*(c.ht?1:1.2)),tx=c.ht?0:r2(g.ht*.2),nm=`${g.four||"Fournisseur ?"} · ${nom}`,livre=g.livre||!!sd(j,"livre");let d="",r="";
      if(liv==="vieux"){hors.push({t:`${nm} : livraison prévue dépassée, pas cochée « livré »`,m:ttc});continue}
      if(livre&&(!liv||days(liv)>Math.max(60,c.j+15)))continue; // livré depuis plus de 60 jours : factures anciennes, pas lues
      if(c.c==="commande"&&!livre){const x=sd(j,"cmd")||sd(j,"cmdok")||sd(j,"arc");if(x&&days(x)>45)r="commandé depuis plus de 45 jours, paiement pas vu";else{d=x?J(x,7):J(t0,7);w="à la commande"}}
      else if(liv){d=J(liv,c.c==="commande"?0:c.j);w+=c.j&&c.c!=="commande"?` + ${c.j} jours`:""}else r="date de livraison inconnue";
      const dv=liv?J(liv,+rt().delai_deduction_j||14):"";if(!d){hors.push({t:`${nm} : ${r}`,m:ttc});continue}
      out.push({id:"arc_"+id+"_"+k,date:d<t0?t0:d,sens:"sortie",montant:ttc,tiers:nm,type:`ARC, ${w}${c.src==="constaté"?" (délai constaté)":""}`,estime:1,four:1,tva:tx,tvaD:dv&&dv<t0?t0:dv,k,liv:c.c==="commande"?"":liv<t0?t0:liv,cmd:sd(j,"cmd")||sd(j,"cmdok")||""})}}
  plafonds(out);
  return{out,hors}});
const court=j=>String(j.client||"").split(" - ")[0];
// ---- tous les mouvements à venir, avec ou sans hypothèses de simulation ----
const oK=o=>JSON.stringify(o||{});
const tout=o=>memo("tout"+oK(o)+T().prevCh+T().prevArc,()=>{const t0=today(),fin=J(t0,H);
  const L=C().mouvementsBase(t0,fin,o).map(x=>({...x})),A=T().prevArc?arcs().out.map(x=>({...x})):[];L.push(...A);
  if(o)for(const x of L){if(x.type==="fixe")continue;const d=T().ech.get(x.id);if(o.cl&&x.sens==="entree")x.date=J(x.date,o.cl);if(o.fo&&(x.four||d&&d.sens==="sortie"&&d.nature==="Proforma"))x.date=J(x.date,o.fo)}
  const V=tva(L);L.push(...V.pay);L.tva=V;return L.map?Object.assign(L.filter(x=>x.date<=fin),{tva:V}):L});
// ---- TVA ----
function tva(L){const R=rt(),t0=today(),M=new Map(),inc={ventes:0,achats:0,pf:0},g=ym=>M.get(ym)||M.set(ym,{ym,coll:0,ded:0,dedP:0,det:[]}).get(ym),deb="2026-10";
  const add=(k,d,v,t,p)=>{if(!d||!v||d.slice(0,7)<deb)return;const m=g(d.slice(0,7));m[k]=r2(m[k]+v);if(p&&k==="ded")m.dedP=r2(m.dedP+v);m.det.push({k,d,v:r2(v),t,p})};
  const nomCh=d=>C().tiersOf(d)||d.ref||"?";
  // collectée : ce qui est déjà encaissé, puis ce qui est prévu
  for(const d of T().ech.values()){if(d.kind==="fixe"||d.statut==="annulee"||d.ttc==null||!+d.ttc)continue;if(d.sens==="entree"){const r=d.statut==="payee"?+d.ttc:d.type==="avoir"||d.ttc<0?0:d.reste!=null?Math.max(0,d.ttc-d.reste):0;if(!r)continue;if(d.tva==null){inc.ventes++;continue}add("coll",d.statut==="payee"&&d.paye_le||d.date,r*d.tva/d.ttc,nomCh(d)+" (réglé)")}}
  for(const x of L){if(x.sens!=="entree")continue;const d=T().ech.get(x.id);if(d){if(d.tva==null){inc.ventes++;continue}add("coll",x.date,x.montant*Math.abs(d.tva/d.ttc),nomCh(d)+" (facturé)",1)}else if(x.tx!=null)add("coll",x.date,x.montant*x.tx,`${court({client:x.tiers})} (${x.type})`,1)}
  // déductible : vraies factures seulement ; la facture finale qui reprend l'acompte ne déduit que le reste
  const parA=new Map();for(const[id,d]of T().ech)if(d.achat&&d.statut!=="annulee")(parA.get(d.achat)||parA.set(d.achat,[]).get(d.achat)).push([id,d]);
  for(const[id,d]of T().ech){if(d.kind==="fixe"||d.sens!=="sortie"||d.statut==="annulee"||d.ttc==null)continue;const P=parA.get(d.achat)||[],Ac=P.filter(x=>x[1].nature==="Facture d'acompte"),Fi=P.filter(x=>x[1].nature!=="Facture d'acompte"&&x[1].nature!=="Proforma"),sA=r2(Ac.reduce((t,x)=>t+(+x[1].tva||0),0));
    if(d.nature==="Proforma"){if(Fi.length)continue;const ht=cond(C().tiersOf(d)).ht,v=r2((d.tva!=null?+d.tva:ht?0:d.ttc/6)-sA);if(v<=0)continue;const a=T().achats.get(d.achat)||{},c=C().chantierOf(d),j=jobs.get(c);let l=a.livraison||d.livraison||j&&(sd(j,"livre")||sd(j,"livprev"))||"";if(!l&&j)try{const p=posePrevue(c,j);l=p&&p.d||""}catch(_){}
      if(!l){inc.pf++;continue}const q=J(l,+R.delai_deduction_j||14);add("ded",q<t0?t0:q,v,nomCh(d)+" (pro forma, facture attendue)",1);continue}
    if(d.a_verifier)continue;if(d.tva==null){inc.achats++;continue}
    if(d.nature==="Facture d'acompte"){const x=L.find(y=>y.id===id);add("ded",d.statut==="payee"?d.paye_le||d.date:x?x.date:d.echeance||d.date,+d.tva,nomCh(d)+" (acompte)",d.statut!=="payee");continue}
    const pr=Ac.length&&tresoAchat.horsMarge(Ac[0][0]);add("ded",d.date,pr&&Fi[0][0]===id?Math.max(0,d.tva-sA):+d.tva,`${nomCh(d)} ${d.type==="avoir"?"(avoir)":""}`)}
  for(const x of L)if(x.four&&x.tva)x.tvaD?add("ded",x.tvaD,x.tva,x.tiers+" (ARC)",1):inc.pf++;
  // paiement : au trimestre jusqu'au changement, au mois ensuite ; crédit reporté
  const mens=R.periode==="mois",f=C().tvaFixe(),fj=Math.min(+((f&&f[1].jour)||24),28),jp=Math.min(Math.max(+R.jour_paiement||20,1),28),ms=[],pay=[];let y=+deb.slice(0,4),m=+deb.slice(5)-1;const nx=(ym,n)=>{const a=+ym.slice(0,4)*12+(+ym.slice(5))-1+n;return Math.floor(a/12)+"-"+String(a%12+1).padStart(2,"0")};
  for(let i=0;i<10;i++){ms.push(`${y}-${String(m+1).padStart(2,"0")}`);if(++m>11){m=0;y++}}
  const ci=R.credit_initial===""||R.credit_initial==null?null:+R.credit_initial;let cr=0,vu=0;const P=[];
  const clos=(ym,L,date,lab)=>{const inco=ym<"2027-01";if(!inco&&!vu){vu=1;cr=ci||0}const c=r2(L.reduce((t,k)=>t+g(k).coll,0)),d=r2(L.reduce((t,k)=>t+g(k).ded,0)),dp=r2(L.reduce((t,k)=>t+g(k).dedP,0)),s=r2(c-d-cr),o={ym,lab,L,coll:c,ded:d,dedP:dp,avant:cr,du:Math.max(0,s),credit:Math.max(0,-s),date,inco};
    if(R.credit==="rembourse"&&!inco&&o.credit>0){pay.push({id:"tvar_"+ym,date:J(date,30),sens:"entree",montant:o.credit,tiers:"Remboursement TVA "+lab,type:"crédit de TVA",estime:1});cr=0}else cr=o.credit;
    const px=date.slice(0,7),fx=f&&f[1]&&C().occ(f[1],px)&&C().montantMois(f[1],px)>0;o.saisi=!!fx;if(o.du>0&&!fx&&date>=t0)pay.push({id:"tva_"+ym,date,sens:"sortie",montant:o.du,tiers:"TVA "+lab,type:"estimée",estime:1});P.push(o)};
  let tr=[];for(const k of ms){const lab=new Date(k+"-15T12:00").toLocaleDateString("fr-FR",{month:"long",year:"numeric"});if(mens&&k>=R.depuis)clos(k,[k],`${nx(k,1)}-${String(jp).padStart(2,"0")}`,lab);else{tr.push(k);if((+k.slice(5))%3===0||mens&&nx(k,1)>=R.depuis){clos(k,tr,`${nx(k,1)}-${String(fj).padStart(2,"0")}`,`${Math.ceil(+k.slice(5)/3)}e trimestre ${k.slice(0,4)}`.replace("1e ","1er "));tr=[]}}}
  return{P,pay,inc,ci,M}}
// ---- ce que la prévision ne compte pas ----
function manque(){const O=[];const cs=[...T().comptes.values()].filter(c=>(c.entite||"MGDS")==="MGDS"&&c.solde==null);if(cs.length)O.push(["Solde bancaire inconnu : "+cs.map(c=>c.banque).join(", ")]);
  const fx=[...T().ech.values()].filter(d=>d.kind==="fixe"&&!/^TVA/i.test(d.libelle||"")&&!(+d.montant)&&!Object.values(d.montants||{}).some(v=>+v>0)).length;if(fx)O.push([`${fx} charges fixes sans montant`]);
  const S=[...T().ech.values()].filter(d=>d.kind!=="fixe"&&d.sens==="sortie"&&C().ouverte(d)&&d.ttc==null).length;if(S)O.push([`${S} factures fournisseurs sans montant`]);
  if(window.tresoPlan)for(const c of tresoPlan.actifs().map(tresoPlan.calc)){if(c.ttc==null)O.push([`${court(c.j)} : montant du devis inconnu`]);for(const l of c.lignes)if(l.prevu&&!l.d)O.push([`${court(c.j)}, ${l.libelle.toLowerCase()} : ${l.pourquoi}`,l.prevu,1])}
  for(const h of arcs().hors)O.push([h.t,h.m]);return O}
const bilan=W=>{const b=W.reduce((a,w)=>w.fin<a.fin?w:a,W[0]);return{n:W.filter(w=>w.fin<0).length,bas:b,fin:W[W.length-1].fin,plaf:W.filter(w=>w.dispo<0).length}};
function haut(W){const b=bilan(W),O=manque(),oE=O.filter(x=>x[2]).reduce((t,x)=>t+x[1],0),oS=O.filter(x=>x[1]&&!x[2]).reduce((t,x)=>t+x[1],0);
  return`<div class="trk"><span>Semaines sous zéro <b class="${b.n?"afr":""}">${b.n} sur ${W.length}</b></span><span>Point le plus bas <b class="${b.bas.fin<0?"afr":""}">${eur(b.bas.fin)}</b>, semaine du ${fr(b.bas.a)}</span><span>Dans 12 semaines <b>${eur(b.fin)}</b></span></div>
   ${O.length?C().depli("manque",`<b class="afr">${O.length} éléments ne sont pas comptés</b> <span class="sub">${[oE?eur(oE)+" d'encaissements":"",oS?eur(oS)+" de paiements":""].filter(Boolean).join(" et ")}</span>`,`<ul>${O.map(x=>`<li>${E(x[0])}${x[1]?` · ${eur(x[1])}`:""}</li>`).join("")}</ul>`):""}`}
// ---- écran TVA ----
function htmlTva(){const V=tout().tva,R=rt(),o=(k,L)=>`<select data-tv="tva" data-k="${k}">${L.map(([v,l])=>`<option value="${v}" ${String(R[k])===v?"selected":""}>${l}</option>`).join("")}</select>`,n=(k,w,p="")=>`<input type="number" step="any" inputmode="decimal" data-tv="tva" data-k="${k}" value="${R[k]??""}" placeholder="${p}" style="max-width:${w}px">`;
  return`<p>Prévision seulement : la déclaration reste faite par Marine et le cabinet comptable.</p>${R.confirme?"":`<p class="afr">TVA au mois à partir de ${R.depuis==="2027-01"?"janvier 2027":E(R.depuis)} : acceptation des impôts à confirmer.</p>`}
   <div class="tbl"><table class="trtab"><thead><tr><th>Période</th><th class="n">Collectée</th><th class="n">Déductible</th><th class="n">Crédit d'avant</th><th class="n">À payer</th><th>Quand</th></tr></thead><tbody>${V.P.filter(p=>p.date>=J(today(),-30)).slice(0,7).map(p=>{const D=p.L.flatMap(k=>(V.M.get(k)||{det:[]}).det).sort((a,b)=>a.d.localeCompare(b.d));
     return`<tr><td>${C().depli("t"+p.ym,`<b>${E(p.lab)}</b>`,D.map(x=>`<div class="sub">${fr(x.d)} ${x.k==="coll"?"+":"−"}${C().eur2(x.v)} · ${E(x.t)}${x.p?" · prévu":""}</div>`).join("")||`<div class="sub">rien</div>`)}</td><td class="n">${eur(p.coll)}</td><td class="n">${eur(p.ded)}${p.dedP?`<br><small class="sub">dont prévu ${eur(p.dedP)}</small>`:""}</td><td class="n">${p.avant?eur(p.avant):"0 €"}</td><td class="n">${p.saisi?"saisi dans les charges":p.du?`<b>${eur(p.du)}</b>`:p.credit?`crédit ${eur(p.credit)}`:"0 €"}</td><td>${p.du?fr(p.date):p.credit?(p.inco?"à vérifier avec la déclaration":R.credit==="rembourse"?"remboursé":"reporté"):""}</td></tr>`}).join("")}</tbody></table></div>
   ${V.inc.achats||V.inc.ventes||V.inc.pf||V.ci==null?`<p class="sub">Pas compté : ${[V.ci==null?"crédit de TVA au 1er janvier 2027 inconnu (compté 0)":"",V.inc.achats?`${V.inc.achats} factures fournisseurs sans TVA lue`:"",V.inc.ventes?`${V.inc.ventes} factures de vente sans TVA lue`:"",V.inc.pf?`${V.inc.pf} achats sans date de livraison`:"","TVA des charges fixes"].filter(Boolean).join(", ")}.</p>`:""}
   ${C().depli("rtva","Réglages",`<p>Déclaration ${o("periode",[["mois","au mois"],["trim","au trimestre"]])} <label><input type="checkbox" data-tv="tva" data-k="confirme" ${R.confirme?"checked":""}> acceptée par les impôts</label></p><p>Paiement le ${n("jour_paiement",60)} du mois suivant · crédit ${o("credit",[["reporte","reporté"],["rembourse","remboursé"]])} · crédit de TVA au 1er janvier 2027 ${n("credit_initial",110,"inconnu")} €</p><p>Facture fournisseur attendue ${n("delai_deduction_j",60)} jours après la livraison</p>`)}`}
// ---- conditions des fournisseurs (sous les pro forma) ----
function htmlFour(){const N=new Map();for(const j of jobs.values())if(!done(j))for(const a of arcsOf(j)){const k=tresoAchat.four(a.four||"");if(k&&!N.has(k))N.set(k,a.four)}for(const[k,h]of histo())if(!N.has(k)&&(h.j.length>1||T().regs.has("four_"+k)))N.set(k,h.nom);
  return C().depli("four",`Conditions des fournisseurs (${N.size})`,`<p class="sub">« Constaté » : délai lu sur ses factures. « Habituel » : payé à la commande, sur pro forma. À corriger seulement si c'est faux.</p><div class="tbl"><table class="trtab"><tbody>${[...N].sort((a,b)=>a[1].localeCompare(b[1])).map(([k,n])=>{const c=cond(n),a=`data-tv="four" data-id="four_${E(k)}" data-n="${E(n)}"`;
    return`<tr><td><b>${E(n)}</b><br><small class="sub">${c.src}${c.note?" · "+E(c.note):""}</small></td><td><select ${a} data-k="condition" aria-label="Paiement"><option value="commande" ${c.c==="commande"?"selected":""}>à la commande</option><option value="livraison" ${c.c!=="commande"?"selected":""}>après la livraison</option></select></td><td>${c.c==="commande"?"":`<input type="number" step="any" inputmode="numeric" ${a} data-k="jours" value="${c.j}" aria-label="Jours" style="max-width:70px"> jours`}</td><td><select ${a} data-k="tva" aria-label="TVA"><option value="FR" ${c.ht?"":"selected"}>avec TVA</option><option value="HT" ${c.ht?"selected":""}>payé hors taxe</option></select></td><td>${c.c==="commande"?"":`encours max <input type="number" step="any" inputmode="decimal" ${a} data-k="plafond" value="${c.plaf??""}" placeholder="sans limite" aria-label="Encours maximum TTC" style="max-width:110px"> €${c.plaf?`<br><small class="${encours(k)>c.plaf?"afr":"sub"}">en cours ${eur(encours(k))}</small>`:""}`}</td></tr>`}).join("")}</tbody></table></div>`)}
// ---- simulation ----
function htmlSim(W){const o=T().sim||{},on=Object.values(o).some(v=>v!=null&&v!==""),S=on?C().semaines(12,o):W,a=bilan(W),b=bilan(S),n=(k,l,u,p)=>`<label style="display:block;margin:8px 0">${l} <input type="number" step="any" inputmode="decimal" data-tv="sim" data-k="${k}" value="${o[k]??""}" placeholder="${p}" style="max-width:90px"> ${u}</label>`;
  const nA=window.tresoPlan?tresoPlan.actifs().map(tresoPlan.calc).filter(c=>c.lignes.some(l=>l.evenement==="commande"&&l.prevu&&!l.fact)).length:0;
  return`<p>Essayez une hypothèse et regardez l'effet sur 12 semaines. <b>Rien n'est enregistré</b>, vos vraies données ne changent pas.</p>
   ${n("ac",`Acompte à la commande (${nA} chantier${nA>1?"s":""} pas encore facturé${nA>1?"s":""})`,"%","actuel")}${n("av","Solde payé par le client avant la pose","jours avant","non")}${n("fo","Fournisseurs payés plus tard (pro forma et ARC)","jours de plus","0")}${n("cl","Clients qui paient en retard","jours de retard","0")}
   ${on?`<p><button type="button" class="btn ghost small" data-tvb="zero">Revenir à la prévision réelle</button></p>`:""}
   <div class="tbl"><table class="trtab"><thead><tr><th></th><th class="n">Prévision actuelle</th><th class="n">Simulation</th></tr></thead><tbody><tr><td>Semaines sous zéro</td><td class="n">${a.n}</td><td class="n"><b>${b.n}</b></td></tr><tr><td>Semaines au-delà du court terme</td><td class="n">${a.plaf}</td><td class="n"><b>${b.plaf}</b></td></tr><tr><td>Point le plus bas</td><td class="n">${eur(a.bas.fin)}<br><small>${fr(a.bas.a)}</small></td><td class="n"><b>${eur(b.bas.fin)}</b><br><small>${fr(b.bas.a)}</small></td></tr><tr><td>Solde dans 12 semaines</td><td class="n">${eur(a.fin)}</td><td class="n"><b>${eur(b.fin)}</b></td></tr></tbody></table></div>
   <h3>${on?"Courbe simulée":"Prévision actuelle"}</h3>${C().barres(S)}${htmlConseil()}`}
// acompte qui couvre les achats payés à la commande, pour les devis en attente
function htmlConseil(){if(typeof PLN==="undefined"||!PLN.devis)return"";const L=[...PLN.devis].filter(([,d])=>d.etat==="attente"&&!d.clos&&+d.montant>0&&+d.achats>0).map(([id,d])=>({id,d,p:Math.ceil(d.achats*1.2/(d.montant*1.1)*20)*5})).sort((a,b)=>b.p-a.p);if(!L.length)return"";
  return C().depli("conseil",`<b>Acompte conseillé par devis en attente (${L.length})</b>`,`<p class="sub">Acompte qui couvre les achats s'ils sont tous payés à la commande : achats TTC à 20 % ÷ devis TTC à 10 %. C'est un maximum : les fournisseurs payés à 30 ou 60 jours demandent moins.</p><div class="tbl"><table class="trtab"><thead><tr><th>Devis</th><th class="n">Montant HT</th><th class="n">Achats HT</th><th class="n">Acompte conseillé</th></tr></thead><tbody>${L.map(x=>`<tr><td>${E(court(x.d)||x.id)}</td><td class="n">${eur(x.d.montant)}</td><td class="n">${eur(x.d.achats)}</td><td class="n"><b class="${x.p>40?"afr":""}">${x.p>100?"plus de 100":x.p} %</b></td></tr>`).join("")}</tbody></table></div>`)}
async function reg(id,data){const{error}=await window.sbClient.from("treso_reglages").upsert({id,data,maj_le:new Date().toISOString()});if(error){toast("Non enregistré : "+error.message);return}T().regs.set(id,data)}
document.addEventListener("change",async e=>{const t=e.target,D=t.dataset;if(!D||!D.tv)return;const v=t.type==="checkbox"?t.checked:t.type==="number"?(t.value===""?"":+String(t.value).replace(",",".")):t.value;
  if(D.tv==="sim"){const o={...(T().sim||{})};if(v==="")delete o[D.k];else o[D.k]=D.k==="ac"?Math.min(100,Math.max(0,v)):Math.min(120,Math.max(0,Math.round(v)));T().sim=o}
  if(D.tv==="tva")await reg("tva",{...rt(),[D.k]:v});
  if(D.tv==="four"){const c=cond(D.n),a=T().regs.get(D.id)||{},o=D.k==="plafond"?{...a,nom:D.n}:{nom:D.n,condition:c.c,jours:c.j,tva:c.ht?"HT":"FR",...a};o[D.k]=v===""?0:v;if(D.k==="condition"&&v==="livraison"&&!o.jours)o.jours=30;await reg(D.id,o)}
  C().draw()});
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-tvb]");if(b){T().sim=null;C().draw()}});
const alertes=()=>{const R=rt(),L=[];if(!R.confirme||R.credit_initial==null||R.credit_initial==="")L.push({t:`TVA : ${[R.confirme?"":"acceptation du passage au mois",R.credit_initial==null||R.credit_initial===""?"crédit de départ":""].filter(Boolean).join(" et ")} à renseigner`,v:"tva"});
  const D=arcs().out.filter(x=>x.trop);if(D.length)L.push({t:`Encours fournisseur dépassé : ${eur(D.reduce((t,x)=>t+x.montant,0))} à payer à la commande (${[...new Set(D.map(x=>x.tiers.split(" · ")[0]))].join(", ")})`,v:"prev"});
  return L};
return{tout:(a,b,o)=>tout(o).filter(x=>x.date<=b),tva:o=>tout(o).tva,arcs,cond,manque,haut,html:(v,W)=>v==="tva"?htmlTva():htmlSim(W),htmlFour,alertes,bilan}})();
