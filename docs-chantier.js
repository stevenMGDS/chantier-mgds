// ---------- rapport pour l'architecte et fiche de commande (Steven, 31/12/2026) ----------
// Deux PDF tirés de ce qui est déjà saisi, sans rien ressaisir :
//  - rapport de réception des supports, depuis le contrôle support (docs[].rs) : envoyé à l'architecte, donc jamais de code
//    d'accès, de téléphone du client, de consommables, de prix ni de note interne ;
//  - fiche de commande, depuis le métré (docs[].mt) ou le contrôle support : une page par fournisseur, ce qui manque en toutes lettres.
// Rien n'est stocké ni envoyé par l'appli : le PDF est refait à la demande, la personne le partage elle-même.
(()=>{
const E=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const W=595.28,H=841.89,M=36,pl=(n,s,p)=>n+" "+(n>1?p||s+"s":s);
async function feuille(titre,sous){const{PDFDocument,StandardFonts,rgb}=PDFLib,doc=await PDFDocument.create(),N=await doc.embedFont(StandardFonts.Helvetica),B=await doc.embedFont(StandardFonts.HelveticaBold);
  const col=h=>rgb(...[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255)),K={mar:col("#10407e"),ink:col("#1d2633"),gri:col("#566070"),fil:col("#d3dae4"),fon:col("#e8eff8"),ora:col("#a34a12"),ver:col("#256b3f"),bl:rgb(1,1,1)};
  const sur=new Set(N.getCharacterSet()),pr=s=>[...String(s??"").replace(/[\u202f\u00a0\t]/g," ").replace(/→/g,"au lieu de").replace(/\r/g,"")].filter(x=>x==="\n"||sur.has(x.codePointAt(0))).join("");
  const coupe=(s,F,t,w)=>pr(s).split("\n").flatMap(l=>{const R=[];let x="";for(let m of l.split(" ")){while(F.widthOfTextAtSize(m,t)>w&&m.length>1){let n=m.length-1;while(n>1&&F.widthOfTextAtSize(m.slice(0,n),t)>w)n--;if(x){R.push(x);x=""}R.push(m.slice(0,n));m=m.slice(n)}const y=x?x+" "+m:m;if(x&&F.widthOfTextAtSize(y,t)>w){R.push(x);x=m}else x=y}R.push(x);return R});
  const f={doc,K,y:0,pg:null,pages:[]},logo=await doc.embedPng(await(await fetch("mgds-logo.png")).arrayBuffer());
  f.h=(s,w,o={})=>s?coupe(s,o.b?B:N,o.t||9.5,w).length*(o.t||9.5)*1.36:0;
  f.T=(s,x,y,o={})=>{const F=o.b?B:N,t=o.t||9.5,li=coupe(s,F,t,o.w||W-M-x);li.forEach((l,n)=>f.pg.drawText(l,{x:o.d?x-F.widthOfTextAtSize(l,t):x,y:y-t-n*t*1.36,size:t,font:F,color:o.c||K.ink}));return y-li.length*t*1.36};
  f.neuve=()=>{f.pg=doc.addPage([W,H]);f.pages.push(f.pg);f.y=H-M};f.place=h=>{if(f.y-h<58){f.neuve();return true}return false};
  f.tete=(t,s)=>{f.neuve();f.pg.drawImage(logo,{x:M,y:f.y-42,width:111,height:42});f.T(t,W-M,f.y-4,{b:1,t:17,c:K.mar,d:1,w:380});f.T(s,W-M,f.y-28,{t:9.5,c:K.gri,d:1,w:380});f.y-=58};
  // couples libellé / valeur sur deux colonnes
  f.cartouche=L=>{L=L.filter(x=>x[1]);const w=(W-2*M-30)/2,ro=[];for(let i=0;i<L.length;i+=2)ro.push(L.slice(i,i+2));const hs=ro.map(r=>Math.max(...r.map(x=>f.h(x[1],w-95)))+4),h=hs.reduce((a,b)=>a+b,0)+12;f.pg.drawRectangle({x:M,y:f.y-h,width:W-2*M,height:h,color:K.fon});let y=f.y-7;ro.forEach((r,i)=>{r.forEach((x,k)=>{const X=M+10+k*(w+10);f.T(x[0],X,y,{c:K.gri,w:92});f.T(x[1],X+95,y,{b:1,w:w-95})});y-=hs[i]});f.y-=h+12};
  f.titre=s=>{f.place(70);if(f.y<H-M)f.y-=5;f.y=f.T(s,M,f.y,{b:1,t:12.5,c:K.mar})-5};
  f.para=(s,o={})=>{for(const l of coupe(s,o.b?B:N,o.t||9.5,(o.w||W-2*M)-(o.x||0))){f.place(16);f.y=f.T(l,M+(o.x||0),f.y,{...o,w:W})}f.y-=o.ap??4};
  f.table=(cols,rows)=>{const X=[];let x=M;cols.forEach(c=>{X.push(x);x+=c[1]});const te=()=>{f.pg.drawRectangle({x:M,y:f.y-18,width:W-2*M,height:18,color:K.mar});cols.forEach((c,i)=>f.T(c[0],X[i]+5,f.y-4,{b:1,t:8.6,c:K.bl,w:c[1]-8}));f.y-=18};if(f.y<130)f.neuve();te();
    rows.forEach(r=>{const h=Math.max(...r.map((v,i)=>{const o=typeof v==="object"?v:{s:v};return f.h(o.s,cols[i][1]-9,{t:9,b:o.b})+f.h(o.s2,cols[i][1]-9,{t:9,b:o.b2})}))+8;if(f.place(h))te();r.forEach((v,i)=>{const o=typeof v==="object"?v:{s:v};if(o.s){const yy=f.T(o.s,X[i]+5,f.y-4,{t:9,b:o.b,c:o.c,w:cols[i][1]-9});if(o.s2)f.T(o.s2,X[i]+5,yy,{t:9,b:o.b2,c:o.c2,w:cols[i][1]-9})}});f.y-=h;f.pg.drawLine({start:{x:M,y:f.y},end:{x:W-M,y:f.y},thickness:.6,color:K.fil})});f.y-=12};
  f.fin=async(pied,meta)=>{f.pages.forEach((p,i)=>{f.pg=p;p.drawLine({start:{x:M,y:46},end:{x:W-M,y:46},thickness:.6,color:K.fil});f.T(pied,M,40,{t:7.6,c:K.gri,w:W-2*M-60});f.T(`${i+1} / ${f.pages.length}`,W-M,40,{t:8,c:K.gri,d:1,w:50})});doc.setTitle(meta);doc.setAuthor("MGDS Menuiserie");doc.setProducer("MGDS Menuiserie");doc.setCreator("MGDS Menuiserie");doc.setLanguage("fr-FR");return doc.save()};
  f.tete(titre,sous);return f}
// photo réduite pour le PDF, gardée en mémoire tant que l'appli est ouverte : pas retéléchargée entre deux aperçus
const PH=new Map();
async function photo(id){if(PH.has(id))return PH.get(id);const r=await fetch("/_blob/"+id);if(!r.ok)throw 0;const b=await shrink(await r.blob(),1000,.74),im=new Image(),u=URL.createObjectURL(b);im.src=u;await im.decode();const o={b:new Uint8Array(await b.arrayBuffer()),w:im.naturalWidth,h:im.naturalHeight,png:/png/.test(b.type)};URL.revokeObjectURL(u);PH.set(id,o);return o}

// ---------- rapport pour l'architecte ----------
async function rapport(rs,j){const R=rsRapport(rs),c=rs.ch||{},f=await feuille("Rapport de réception des supports",[c.date?"Visite du "+fr(c.date):"",R.prov?"document provisoire":""].filter(Boolean).join(", ")),K=f.K;
  f.cartouche([["Chantier",c.client],["Adresse",c.adresse],["Maître d'œuvre",c.moe],["Gros œuvre",c.macon],["Lot",c.lot||"Menuiseries extérieures"],["Contrôlé par",c.ctrl&&c.ctrl+", MGDS Menuiserie"],["Support",(rs.sp||{}).mat],["Pose prévue",(rs.sp||{}).pose]]);
  f.titre("Conclusion");f.para(R.conf||"Conclusion à compléter après la fin du contrôle.",{b:1,t:11.5,c:/^Conforme$/.test(R.conf)?K.ver:K.ora});
  f.para(`${pl(R.vues,"menuiserie contrôlée","menuiseries contrôlées")} sur ${R.L.length}, ${R.L.reduce((n,x)=>n+x.res.length,0)||"aucune"} réserve${R.L.reduce((n,x)=>n+x.res.length,0)>1?"s":""}.`);
  if((rs.syn||{}).rem){f.titre("À reprendre ou à prendre en compte par le gros œuvre");f.para(rs.syn.rem)}
  if((rs.syn||{}).etanch){f.titre("Étanchéité du support");f.para(rs.syn.etanch)}
  f.titre("Menuiseries contrôlées");f.para("Largeur × hauteur, en mm. Gauche et droite sont vues depuis l'intérieur.",{t:8.6,c:K.gri});
  f.table([["N°",26],["Repère",130],["Menuiserie prévue",92],["Baie relevée",80],["Allège",46],["Résultat",W-2*M-374]],R.L.map((x,i)=>[String(i+1),{s:x.r,b:1},x.cote,x.brut,x.all,{s:x.etat,b:1,c:x.etat==="Conforme"?K.ver:K.ora}]));
  const D=R.L.map((x,i)=>[x,i]).filter(([x])=>x.res.length||x.ph.length||x.info.length);if(D.length)f.titre("Détail et photos");let rate=0;
  for(const[x,i]of D){f.place(x.cr.length?110:60);f.y=f.T(`${i+1}. ${x.r}`,M,f.y,{b:1,t:11})-3;x.res.forEach(s=>f.para("- "+s,{ap:1}));if(!x.res.length)x.etat==="Conforme"&&f.para("Support conforme.",{c:K.ver,ap:1});if(x.info.length)f.para("Cote différente du projet : "+x.info.join(", ")+".",{ap:1});f.y-=4;
    if(x.cr.length){f.place(88);let X=M;for(const k of x.cr){const im=await f.doc.embedPng(await(await fetch(`croquis/${k}.png`)).arrayBuffer()),h=70,w=h*im.width/im.height;if(X+w>W-M)break;f.pg.drawImage(im,{x:X,y:f.y-h,width:w,height:h});X+=w+12}f.y-=80}
    const P=[];for(const id of x.ph){try{P.push(await photo(id))}catch(_){rate++}}
    for(let n=0;n<P.length;n+=3){const r=P.slice(n,n+3),w=(W-2*M-20)/3,hs=r.map(p=>Math.min(170,w*p.h/p.w)),h=Math.max(...hs);f.place(h+8);for(let k=0;k<r.length;k++){const p=r[k],im=await(p.png?f.doc.embedPng(p.b):f.doc.embedJpg(p.b)),pw=hs[k]*p.w/p.h;f.pg.drawImage(im,{x:M+k*(w+10),y:f.y-hs[k],width:pw,height:hs[k]})}f.y-=h+8}f.y-=8}
  const sg=[["ctrl","MGDS Menuiserie"+(c.ctrl?", "+c.ctrl:"")],["macon","Gros œuvre"+(c.macon?", "+c.macon:"")]];f.place(120);f.titre("Signatures");let i=0;
  for(const[k,l]of sg){const X=M+i++*265,s=(rs.sig||{})[k];f.pg.drawRectangle({x:X,y:f.y-86,width:255,height:86,borderColor:K.fil,borderWidth:1});f.T(l,X+8,f.y-6,{b:1,w:240});if(s&&s.img)try{const b=await(await fetch(s.img)).arrayBuffer(),im=await(/^data:image\/jpe?g/.test(s.img)?f.doc.embedJpg(b):f.doc.embedPng(b)),e=Math.min(150/im.width,42/im.height);f.pg.drawImage(im,{x:X+8,y:f.y-68,width:im.width*e,height:im.height*e});f.T("le "+fr(s.le),X+8,f.y-70,{t:8,c:K.gri})}catch(_){}else f.T("Non signé",X+8,f.y-24,{c:K.gri})}f.y-=96;
  const b=await f.fin("MGDS Menuiserie, réception des supports avant pose"+(c.client?", "+c.client:""),"Rapport de réception des supports");
  return{b,avis:[...R.avis,...(rate?[pl(rate,"photo n'a pas pu être chargée","photos n'ont pas pu être chargées")+" : réessayez avec du réseau."]:[])]}}

// ---------- fiche de commande ----------
async function commande(L,c,src){const G=new Map();L.forEach(x=>{const k=x.four||"Fournisseur à préciser";if(!G.has(k))G.set(k,[]);G.get(k).push(x)});let f=null;const avis=[];
  for(const[four,X]of G){const ti="Fiche de commande fournisseur",so=`${four}, ${fr(new Date().toISOString().slice(0,10))}`;if(!f)f=await feuille(ti,so);else f.tete(ti,so);const K=f.K;
    f.cartouche([["Chantier",c.client],["Adresse",c.adresse],["N° de devis",c.devis],["Relevé",src],["Commercial",c.commercial],["À commander",pl(X.length,"élément")]]);
    // écarts du métré en tête et sur chaque ligne (Steven, 31/12/2026) : le commercial commande d'après le métré, pas d'après le devis
    const nE=X.filter(x=>x.ec.length).length;f.para(nE?`Attention : ${pl(nE,"élément")} ${nE>1?"diffèrent":"diffère"} du devis. Commander les valeurs de cette fiche.`:"Aucun écart avec le devis.",{b:1,c:nE?K.ora:K.ver,ap:6});
    // lignes identiques réunies, seulement si tout est pareil
    const U=[];X.forEach(x=>{const k=JSON.stringify([x.d,x.cde,x.specs,x.rem,x.manq,x.ec]),u=U.find(q=>q.k===k);if(u){u.n++;u.r.push(x.r)}else U.push({...x,k,n:1,r:[x.r]})});
    f.table([["Qté",30],["Repère et désignation",150],["L × H à commander",92],["Caractéristiques",W-2*M-272]],U.map(u=>[{s:String(u.n),b:1},{s:u.r.join(", "),b:1,s2:u.d},u.cde?{s:u.cde,b:1}:{s:"à relever"+(u.cote?"\n(devis "+u.cote+")":""),c:K.ora,b:1},{s:u.specs.map(z=>z[0]+" : "+z[1]).join(" ; ")+(u.rem?"\nRemarque : "+u.rem:"")||" ",s2:u.ec.length?"Changé au métré : "+u.ec.join(" ; "):"",b2:1,c2:K.ora}]));
    const Q=U.filter(u=>u.manq.length);if(Q.length){f.titre("À préciser avant de commander");Q.forEach(u=>f.para(u.r.join(", ")+" : "+u.manq.join(", ").toLowerCase(),{c:K.ora}))}
    const n=X.filter(x=>x.manq.length).length;if(n)avis.push(`${four} : ${pl(n,"élément")} à compléter avant de commander.`);if(!X[0].four)avis.push("Fournisseur à préciser pour "+X.map(x=>x.r||x.d).join(", ")+".")}
  return{b:await f.fin("Document interne MGDS : prépare la saisie de la commande, ne vaut pas commande.","Fiche de commande"),avis}}

// ---------- à l'écran ----------
async function montre(titre,nom,fab){if(!window.PDFLib||!window.pdfjsLib){toast("Le PDF n'a pas pu être préparé : vérifiez le réseau.");return}toast("Préparation du PDF…");let r;try{r=await fab()}catch(e){console.warn(e);toast("Le PDF n'a pas pu être préparé : réessayez.");return}
  pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";await chdMontre(r.b,titre);const v=document.getElementById("chdV");if(!v)return;
  const b=document.createElement("button");b.type="button";b.className="btn";b.id="dcSave";b.textContent="Enregistrer ou partager";v.querySelector("header button").before(b);
  const fi=new File([r.b],nom.replace(/[\\/:*?"<>|]/g," ")+".pdf",{type:"application/pdf"});
  b.onclick=async()=>{if(/iPad|iPhone|Android/i.test(navigator.userAgent)||navigator.maxTouchPoints>1&&/Mac/.test(navigator.platform)){if(navigator.canShare&&navigator.canShare({files:[fi]})){try{await navigator.share({files:[fi],title:nom});return}catch(e){if(e.name==="AbortError")return}}}
    const a=document.createElement("a");a.href=URL.createObjectURL(fi);a.download=fi.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
  if(r.avis.length)v.querySelector("header").insertAdjacentHTML("afterend",`<div class="dcavis" role="status"><b>À vérifier avant de l'utiliser</b><ul>${r.avis.map(x=>`<li>${E(x)}</li>`).join("")}</ul></div>`)}
const nomC=(j,c)=>(c&&c.client||j.clientNom||j.client||"").trim();
window.dcRapport=(rs,j)=>montre("Rapport pour l'architecte","Rapport support "+nomC(j,rs.ch),()=>rapport(JSON.parse(JSON.stringify(rs)),j||{}));
window.dcCommande=(d,j)=>{const rs=d.rs&&JSON.parse(JSON.stringify(d.rs)),L=rs?rsCommande(rs):mtCommande(d.mt),q=(rs&&rs.ch)||{};if(!L.length){toast("Aucun élément à commander dans cette fiche.");return}
  const c={client:nomC(j,q),adresse:q.adresse||[j.adresse,j.ville].filter(Boolean).join(", "),devis:q.devis||(/D\d{9}\w?/.exec(j.client||"")||[])[0]||"",commercial:q.commercial||j.commercial||""};
  return montre("Fiche de commande fournisseur","Fiche de commande "+c.client,()=>commande(L,c,rs?"contrôle support"+(q.date?" du "+fr(q.date):""):"métré sur tablette"))};
document.head.insertAdjacentHTML("beforeend",`<style>#chdV header span{flex:1}.dcavis{background:#fff4e5;color:#1d2633;border-radius:12px;padding:10px 14px;margin:0 auto 12px;max-width:872px}.dcavis ul{margin:4px 0 0;padding-left:20px}@media(max-width:600px){#chdV header{flex-wrap:wrap}#chdV header span{flex:1 0 100%}}</style>`);
})();
