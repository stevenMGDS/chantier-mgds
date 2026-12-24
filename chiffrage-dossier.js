// ---------- Dossier client du chiffrage (Steven, 24/12/2026), étape 3 ----------
// Sous-onglet « Dossier client » d'une affaire : photo du rendu, plan de repérage, nomenclature et devis Prodevis dans un seul PDF.
// Rendu : photomontage fait sur l'appareil, gratuit. On place les 4 coins de chaque ouverture sur la photo de façade ; l'appli y dessine
// la menuiserie de la fiche (type, coloris extérieur, volet) en perspective. Les mêmes positions donnent les numéros du plan de repérage.
// Un rendu fait ailleurs peut remplacer le photomontage (photo k = "rendu").
// Données : data.fiche.dos {vue, v:{<chemin de la photo>:{q:{<id menuiserie>:[4 coins] ou [1 point] sur un plan}, e:[zones à effacer]}}, txt, note, num}
// (coordonnées de 0 à 1). Le PDF et le devis Prodevis ne sont PAS gardés sur le serveur (économie) : le dossier se refait à la demande.
// Utilise chiffrage.js et chiffrage-fiche.js : CHF, FI, fiDe, fiMod, fiPh, fiVal, fiNb, fiNom, fiManq, fiDessin, chfOpts.
const DOS={sel:null,mode:"projet",img:new Map(),devis:new Map(),bouge:null};
document.head.insertAdjacentHTML("beforeend",`<style>
.dosg{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(280px,1fr);gap:16px;align-items:start}
.dosz{position:relative;border-radius:12px;overflow:hidden;background:var(--sunk);min-height:120px;user-select:none;-webkit-user-select:none}.dosz canvas{display:block;width:100%;height:auto}
.dosz button{position:absolute;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;touch-action:none;cursor:grab;padding:0;font:700 16px var(--f-body)}
.dosz .c{border:0;background:radial-gradient(circle,#fff 0 7px,#10407e 7px 10px,transparent 11px)}.dosz .n{border:3px solid #fff;background:#10407e;color:#fff;width:40px;height:40px;margin:-20px 0 0 -20px}.dosz .n.e{background:#9a4a12}.dosz .n[aria-pressed="false"]{opacity:.85;width:34px;height:34px;margin:-17px 0 0 -17px;font-size:14px}
@media (max-width:900px){.dosg{grid-template-columns:1fr}}
</style>`);

// ----- photos -----
const dosDe=f=>{const o=f.dos=f.dos||{};o.v=o.v||{};return o};
const dosVues=(f,id)=>fiPh(f,id).filter(p=>/^f:|^plan$/.test(p.k));
const dosPlan=p=>p.k==="plan";
async function dosOctets(p){const l=FI.file.find(x=>x.p===p);if(l)return l.b;const{data,error}=await window.sbClient.storage.from("documents").download(p);if(error||!data)throw error||new Error("photo");return data}
const dosToile=(w,h)=>{const c=document.createElement("canvas");c.width=Math.round(w);c.height=Math.round(h);return c};
// photo ou première page d'un plan PDF -> toile de 1600 points au plus
function dosImage(p){if(!DOS.img.has(p))DOS.img.set(p,(async()=>{const b=await dosOctets(p);
    if(/\.pdf$/i.test(p)){const pdf=await pdfjsLib.getDocument({data:await b.arrayBuffer()}).promise,pg=await pdf.getPage(1),v0=pg.getViewport({scale:1}),v=pg.getViewport({scale:1600/Math.max(v0.width,v0.height)}),c=dosToile(v.width,v.height);await pg.render({canvasContext:c.getContext("2d"),viewport:v}).promise;pdf.destroy();return c}
    const u=URL.createObjectURL(b);try{const im=new Image();im.src=u;await im.decode();const k=Math.min(1,1600/Math.max(im.naturalWidth,im.naturalHeight)),c=dosToile(im.naturalWidth*k,im.naturalHeight*k);c.getContext("2d").drawImage(im,0,0,c.width,c.height);return c}finally{URL.revokeObjectURL(u)}})().catch(e=>{DOS.img.delete(p);throw e}));return DOS.img.get(p)}

// ----- photomontage -----
const DOS_RAL={9016:"#f1f2ee",9010:"#f1ede1",9005:"#17181a",9006:"#a1a4a5",9007:"#8b8a87",7016:"#383e42",7015:"#4f5358",7022:"#4b4a45",7035:"#c5c9c7",7039:"#6b685d",7012:"#575d5e",1013:"#e3d9c7",1015:"#e6d2b5",8014:"#4a3526",8019:"#3d3635",6005:"#0f4336",6021:"#89a57c",5003:"#1f3855",3004:"#6b1c23",2100:"#1d1e20",2900:"#47474a"};
const dosHex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
// coloris de la fiche -> couleur à l'écran ; null si le coloris écrit n'est pas connu
function dosCoul(t){const s=String(t||""),r=(s.match(/\b\d{4}\b/)||[])[0];if(r&&DOS_RAL[r])return dosHex(DOS_RAL[r]);if(/blanc/i.test(s))return dosHex(DOS_RAL[9016]);if(/anthracite/i.test(s))return dosHex(DOS_RAL[7016]);if(/noir/i.test(s))return dosHex(DOS_RAL[9005]);if(/bois|ch[êe]ne|golden/i.test(s))return[139,94,60];if(/gris/i.test(s))return dosHex(DOS_RAL[7039]);if(/ivoire|beige/i.test(s))return dosHex(DOS_RAL[1015]);return null}
const dosTeinte=(c,k,a=1)=>`rgba(${c.map(v=>Math.max(0,Math.min(255,Math.round(k<0?v*(1+k):v+(255-v)*k)))).join(",")},${a})`;
// repère de la menuiserie (0 à 1) -> point de la photo, en perspective
function dosPersp(q){const[[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=q,sx=x0-x1+x2-x3,sy=y0-y1+y2-y3,dx1=x1-x2,dy1=y1-y2,dx2=x3-x2,dy2=y3-y2,z=dx1*dy2-dx2*dy1||1e-9,g=(sx*dy2-dx2*sy)/z,h=(dx1*sy-sx*dy1)/z,a=x1-x0+g*x1,b=x3-x0+h*x3,d=y1-y0+g*y1,e=y3-y0+h*y3;
  return(u,v)=>{const w=g*u+h*v+1;return[(a*u+b*v+x0)/w,(d*u+e*v+y0)/w]}}
function dosMenuiserie(x,q,m,f){const T=m.type||"";if(!T||T==="Autre")return;const L=fiNb(m.L)||1200,H=fiNb(m.H)||(T.startsWith("Porte")||T==="Coulissant"?2150:1250),P0=dosPersp(q),P=(a,b)=>P0(a/L,b/H),c=dosCoul(fiVal(f,m,"ce"))||[120,122,124];
  const chemin=(a,b,w,h)=>{x.beginPath();[[a,b],[a+w,b],[a+w,b+h],[a,b+h]].forEach((z,i)=>x[i?"lineTo":"moveTo"](...P(...z)));x.closePath()},R=(a,b,w,h,s)=>{if(w<=0||h<=0)return;chemin(a,b,w,h);x.fillStyle=s;x.fill()};
  const deg=(A,B,S)=>{const g=x.createLinearGradient(...P(...A),...P(...B));S.forEach(([o,s])=>g.addColorStop(o,s));return g};
  // cadre avec une arête éclairée en haut à gauche et une ombre en bas à droite
  const cadre=(a,b,w,h,k)=>{R(a,b,w,h,dosTeinte(c,-.38));R(a+5,b+5,w-10,h-10,dosTeinte(c,.16));R(a+11,b+11,w-17,h-17,dosTeinte(c,k))};
  const verre=(a,b,w,h)=>{if(w<=0||h<=0)return;R(a-9,b-9,w+18,h+18,dosTeinte(c,-.55));R(a,b,w,h,deg([a,b],[a+w*.25,b+h],[[0,"#aebcc5"],[.32,"#74858f"],[.7,"#47545c"],[1,"#39434a"]]));
    x.save();chemin(a,b,w,h);x.clip();const tr=(u,l,al)=>{x.beginPath();[[a+w*u,b],[a+w*(u+l),b],[a+w*(u+l)-h*.3,b+h],[a+w*u-h*.3,b+h]].forEach((z,i)=>x[i?"lineTo":"moveTo"](...P(...z)));x.closePath();x.fillStyle=`rgba(255,255,255,${al})`;x.fill()};tr(.3,.22,.09);tr(.62,.1,.07);x.restore();
    R(a,b,w,Math.min(70,h*.2),deg([a,b],[a,b+Math.min(70,h*.2)],[[0,"rgba(0,0,0,.42)"],[1,"rgba(0,0,0,0)"]]));R(a,b,Math.min(34,w*.2),h,deg([a,b],[a+Math.min(34,w*.2),b],[[0,"rgba(0,0,0,.28)"],[1,"rgba(0,0,0,0)"]]))};
  x.save();chemin(0,0,L,H);x.clip();let y=0,bx=0;R(0,0,L,H,dosTeinte(c,-.1));
  const occ=fiVal(f,m,"occ");
  if(occ==="Volet roulant"||occ==="BSO"||occ==="Store zip"){const reno=occ==="Volet roulant"&&fiVal(f,m,"pose")==="Rénovation";y=reno?150:42;bx=42;R(0,0,L,y,deg([0,0],[0,y],[[0,dosTeinte(c,.12)],[1,dosTeinte(c,-.2)]]));R(0,y-7,L,7,dosTeinte(c,-.6));R(0,y,bx,H-y,dosTeinte(c,.05));R(bx-7,y,7,H-y,dosTeinte(c,-.45));R(L-bx,y,bx,H-y,dosTeinte(c,-.06));R(L-bx,y,6,H-y,dosTeinte(c,-.45))}
  const X=bx,W=L-2*bx,Hh=H-y,d=T==="Coulissant"?42:38;cadre(X,y,W,Hh,0);
  const ix=X+d,iy=y+d,iw=W-2*d,ih=Hh-2*d;
  if(T==="Fixe")verre(ix+8,iy+8,iw-16,ih-16);
  else if(T==="Porte d'entrée"){cadre(ix,iy,iw,ih,.03);const g=iw*.5,gh=ih*.13;for(let i=0;i<4;i++)verre(ix+(iw-g)/2,iy+ih*.09+i*ih*.215,g,gh);const px=m.sens==="Tirant droit"?ix+iw-58:ix+34;R(px,iy+ih*.4,22,ih*.24,"#c9cccd");R(px+15,iy+ih*.4,7,ih*.24,"#8d9193")}
  else if(T==="Coulissant"){const r=48,w=iw/2+r/2,dr=m.sens==="Vers la gauche"; // vu de dehors, le vantail qui glisse est de l'autre côté
    [dr?1:0,dr?0:1].forEach((j,i)=>{const a=ix+(j?iw-w:0);cadre(a,iy,w,ih,i?.04:-.06);verre(a+r,iy+r+8,w-2*r,ih-2*r-14);if(i)R(j?a-16:a+w,iy,16,ih,"rgba(0,0,0,.3)")})}
  else{const n=T.includes("2")?2:1,w=iw/n,r=58,sb=m.soub&&m.soub!=="Non"?Math.min(400,ih*.4):0;for(let j=0;j<n;j++){const a=ix+j*w;cadre(a,iy,w,ih,.02);verre(a+r,iy+r,w-2*r,ih-2*r-sb);if(sb){R(a+r,iy+ih-r-sb+34,w-2*r,sb-34,dosTeinte(c,-.3));R(a+r+8,iy+ih-r-sb+42,w-2*r-16,sb-50,dosTeinte(c,.07))}}}
  // ombre du mur sur la menuiserie
  R(0,0,L,95,deg([0,0],[0,95],[[0,"rgba(0,0,0,.5)"],[1,"rgba(0,0,0,0)"]]));R(0,0,46,H,deg([0,0],[46,0],[[0,"rgba(0,0,0,.32)"],[1,"rgba(0,0,0,0)"]]));x.restore()}
// efface une zone (ancien volet battant, coffre…) : le mur est prolongé depuis les bords ; un bord posé sur autre chose que le mur est ignoré
function dosEfface(x,q,W,H){const xs=q.map(p=>p[0]),ys=q.map(p=>p[1]),m=7,x0=Math.max(0,Math.floor(Math.min(...xs))-m),y0=Math.max(0,Math.floor(Math.min(...ys))-m),x1=Math.min(W,Math.ceil(Math.max(...xs))+m),y1=Math.min(H,Math.ceil(Math.max(...ys))+m),w=x1-x0,h=y1-y0;if(w<8||h<8)return;
  const im=x.getImageData(x0,y0,w,h),s=new Uint8ClampedArray(im.data),N=64,cx=q.reduce((a,p)=>a+p[0],0)/4,cy=q.reduce((a,p)=>a+p[1],0)/4;
  const lit=(px,py)=>{const o=[0,0,0];let n=0;for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){const a=Math.min(w-1,Math.max(0,Math.round(px)-x0+i)),b=Math.min(h-1,Math.max(0,Math.round(py)-y0+j)),k=(b*w+a)*4;o[0]+=s[k];o[1]+=s[k+1];o[2]+=s[k+2];n++}return o.map(v=>v/n)};
  const bord=(A,B)=>Array.from({length:N+1},(_,i)=>{const px=A[0]+(B[0]-A[0])*i/N,py=A[1]+(B[1]-A[1])*i/N,l=Math.hypot(px-cx,py-cy)||1;return lit(px+(px-cx)/l*5,py+(py-cy)/l*5)});
  const S=[bord(q[0],q[1]),bord(q[3],q[2]),bord(q[0],q[3]),bord(q[1],q[2])],moy=S.map(b=>[0,1,2].map(k=>b.reduce((a,v)=>a+v[k],0)/b.length)),ec=S.map((b,i)=>b.reduce((a,v)=>a+Math.hypot(...v.map((z,k)=>z-moy[i][k])),0)/b.length);
  const ref=moy[ec.indexOf(Math.min(...ec))],bon=moy.map((v,i)=>Math.hypot(...v.map((z,k)=>z-ref[k]))<45&&ec[i]<30);
  const M=dosPersp(q),inv=(px,py)=>{let u=.5,v=.5;for(let i=0;i<8;i++){const[a,b]=M(u,v),[a1,b1]=M(u+.001,v),[a2,b2]=M(u,v+.001),j11=(a1-a)*1e3,j21=(b1-b)*1e3,j12=(a2-a)*1e3,j22=(b2-b)*1e3,dt=j11*j22-j12*j21||1e-9,ex=px-a,ey=py-b;u+=(ex*j22-ey*j12)/dt;v+=(ey*j11-ex*j21)/dt}return[u,v]};
  for(let b=0;b<h;b++)for(let a=0;a<w;a++){const[u,v]=inv(a+x0,b+y0);if(!(u>=0&&u<=1&&v>=0&&v<=1))continue;const iu=Math.round(u*N),iv=Math.round(v*N),C=[S[0][iu],S[1][iu],S[2][iv],S[3][iv]],D=[v,1-v,u,1-u];let t=0,o=[0,0,0];for(let i=0;i<4;i++){if(!bon[i])continue;const z=1/(D[i]+.03);t+=z;for(let k=0;k<3;k++)o[k]+=C[i][k]*z}
    const g=(Math.random()+Math.random()-1)*7,k=(b*w+a)*4;for(let i=0;i<3;i++)im.data[k+i]=o[i]/t+g}
  x.putImageData(im,x0,y0)}
const dosPx=(q,c)=>q.map(([a,b])=>[a*c.width,b*c.height]);
// photo seule, projet posé dessus, ou numéros
function dosCompose(src,f,p,quoi){const c=dosToile(src.width,src.height),x=c.getContext("2d",{willReadFrequently:true}),V=dosDe(f).v[p]||{};x.drawImage(src,0,0);
  if(quoi!=="photo"&&quoi!=="reperes-photo"){(V.e||[]).forEach(q=>dosEfface(x,dosPx(q,c),c.width,c.height));f.m.forEach(m=>{const q=(V.q||{})[m.id];if(q&&q.length===4)dosMenuiserie(x,dosPx(q,c),m,f)})}
  if(quoi==="reperes"||quoi==="reperes-photo"){const r=Math.max(18,c.width*.021);f.m.forEach((m,i)=>{const q=(V.q||{})[m.id];if(!q)return;const P=dosPx(q,c),a=P.reduce((s,z)=>s+z[0],0)/P.length,b=P.reduce((s,z)=>s+z[1],0)/P.length;if(q.length===4){x.beginPath();P.forEach((z,k)=>x[k?"lineTo":"moveTo"](...z));x.closePath();x.lineWidth=Math.max(3,r*.16);x.strokeStyle="#10407e";x.stroke()}
    x.beginPath();x.arc(a,b,r,0,7);x.fillStyle="#10407e";x.fill();x.lineWidth=r*.14;x.strokeStyle="#fff";x.stroke();x.fillStyle="#fff";x.font=`700 ${r*1.15}px Arial`;x.textAlign="center";x.textBaseline="middle";x.fillText(String(i+1),a,b+r*.06)})}
  return c}

// ----- écran -----
const dosNomVue=(p,L)=>{const n=dosPlan(p)?"Plan":p.k.slice(2),M=L.filter(z=>z.k===p.k);return M.length>1?n+" "+(M.findIndex(z=>z.p===p.p)+1):n};
const dosVue=(f,id)=>{const L=dosVues(f,id);return L.find(p=>p.p===dosDe(f).vue)||L.find(p=>!dosPlan(p))||L[0]||null};
const dosTxt=f=>dosDe(f).txt??((f.bes||[]).length?"Lors de notre visite, vous nous avez parlé de : "+f.bes.map(b=>b.toLowerCase()).join(" ; ")+".":"");
window.dosHtml=d=>{const f=fiDe(d),O=dosDe(f),L=dosVues(f,d.id),p=dosVue(f,d.id),W=plW(),V=p&&O.v[p.p]||{},plan=p&&dosPlan(p),n=f.m.length,partout=new Set(L.flatMap(z=>Object.keys((O.v[z.p]||{}).q||{}))),reste=f.m.filter(m=>!partout.has(m.id)).length,dv=DOS.devis.get(d.id),rendu=fiPh(f,d.id).find(z=>z.k==="rendu");
  if(DOS.id!==d.id){DOS.id=d.id;DOS.sel=null}const fac=(f.m.find(m=>m.fac)||{}).fac||"Façade rue",inc=[...new Set(f.m.map(m=>m.type!=="Autre"&&fiVal(f,m,"ce")).filter(c=>c&&!dosCoul(c)))],mq=fiManque(d)||0;
  const ajoute=W?`<label class="btn ghost" style="position:relative">Ajouter une façade<input type="file" accept="image/*" data-fif="f:${esc(fac)}" style="position:absolute;inset:0;opacity:0"></label><label class="btn ghost" style="position:relative">Ajouter un plan<input type="file" accept="image/*,application/pdf" data-fif="plan" style="position:absolute;inset:0;opacity:0"></label>`:"";
  setTimeout(()=>dosPeint(),0);
  const outil=!p?`<p>Il faut au moins une photo de façade. Celles de la fiche de rendez-vous arrivent ici toutes seules.</p>`:`<div class="fich">${L.length>1?L.map(z=>`<button type="button" class="fic" data-dosvue="${esc(z.p)}" aria-pressed="${z.p===p.p}">${esc(dosNomVue(z,L))}</button>`).join(""):""}${plan?"":[["photo","Aujourd'hui"],["projet","Avec le projet"]].map(([k,l])=>`<button type="button" class="fic" data-dosmode="${k}" aria-pressed="${DOS.mode===k}">${l}</button>`).join("")}</div>
   <div class="dosz" id="dosz"><canvas aria-label="${plan?"Plan":"Photo de la façade"} avec les repères"></canvas></div>
   ${W?`<div class="fig"><b>${plan?"Touchez un repère, puis son emplacement sur le plan":"Touchez un repère, puis l'ouverture sur la photo. Ajustez ensuite les 4 coins."}</b><div class="fich">${f.m.map((m,i)=>`<button type="button" class="fic" data-dossel="${esc(m.id)}" aria-pressed="${DOS.sel===m.id}">${i+1} ${esc(fiNom(m,i))}${(V.q||{})[m.id]?" ✓":""}</button>`).join("")||`<span class="sub">Ajoutez d'abord les menuiseries dans la fiche.</span>`}</div>
    <div class="fich">${plan?"":`<button type="button" class="btn ghost" data-dosa="gomme">Effacer un ancien volet</button>`}${DOS.sel&&(DOS.sel.startsWith("e:")?(V.e||[])[+DOS.sel.slice(2)]:(V.q||{})[DOS.sel])?`<button type="button" class="btn ghost" data-dosa="retire">Retirer ${DOS.sel.startsWith("e:")?"cette zone":"ce repère de l'image"}</button>`:""}</div></div>`:""}`;
  const li=(ok,t)=>`<li class="chft ${ok?"ok":"o"}">${ok?"✓":"•"} ${t}</li>`;
  return`<div class="fi"><div class="dosg"><section class="fib"><h3>Le rendu et le repérage</h3>${outil}<div class="fich">${ajoute}</div></section>
   <section class="fib"><h3>Le dossier</h3><ul style="list-style:none;margin:0;padding:0;display:grid;gap:6px">${li(!!L.find(z=>!dosPlan(z)),"Photo de façade")}${li(n>0&&!reste,n?reste?`${reste} repère${reste>1?"s":""} sur ${n} à placer`:"Tous les repères sont placés":"Aucune menuiserie dans la fiche")}${li(n>0&&!mq,mq?`Nomenclature : ${mq} information${mq>1?"s":""} à préciser dans la fiche`:"Nomenclature complète")}${li(!!dv,dv?"Devis Prodevis : "+esc(dv.nom):"Devis Prodevis à joindre")}</ul>
    ${inc.length?`<p class="fior">Coloris pas reconnu pour le rendu : ${esc(inc.join(", "))}. Écrivez son numéro RAL dans la fiche ; il est dessiné en gris.</p>`:""}
    ${W?`<label class="btn ${dv?"ghost":""}" style="position:relative;text-align:center">${dv?"Changer le devis Prodevis":"Joindre le devis Prodevis (PDF)"}<input type="file" accept="application/pdf" data-dosdev="1" aria-label="Devis Prodevis" style="position:absolute;inset:0;opacity:0"></label>
    <label class="fil">N° de devis<input type="text" id="dos-num" data-dosk="num" value="${esc(O.num||"")}" placeholder="D27…"></label>
    <label class="fil">Ce que le client nous a confié<textarea id="dos-txt" data-dosk="txt" rows="4" maxlength="600">${esc(dosTxt(f))}</textarea></label>
    <label style="display:flex;gap:10px;align-items:center;min-height:44px"><input type="checkbox" id="dos-note" ${O.note?"checked":""}> Imprimer aussi les « Cas particuliers » de la fiche</label>
    ${rendu?`<div class="fipi"><span><b>Rendu fait ailleurs</b> : il remplace le photomontage.</span><button type="button" class="btn ghost" data-fipx="${esc(rendu.p)}">Retirer</button></div>`:`<label class="btn ghost" style="position:relative;text-align:center">Utiliser un rendu fait ailleurs<input type="file" accept="image/*" data-fif="rendu" style="position:absolute;inset:0;opacity:0"></label>`}`:""}
    <button type="button" class="btn" data-dosa="pdf" ${n?"":"disabled"}>Générer le dossier PDF</button><p class="sub">${dv?"":"Sans devis joint, le dossier sort sans les prix. "}Relisez le dossier avant de l'envoyer au client.</p></section></div><p class="sub" id="fiEtat" role="status" style="text-align:right">${FI_LOC.has(d.id)||FI.file.length?"Enregistrement…":"Enregistré"}</p></div>`};

async function dosPeint(){const z=$("dosz");if(!z||!CHF.open)return;const d={...dvVue(CHF.open),id:CHF.open},f=fiDe(d),p=dosVue(f,d.id);if(!p)return;let src;try{src=await dosImage(p.p)}catch(_){z.innerHTML=`<p style="padding:20px">Photo non chargée : vérifiez le réseau, puis rouvrez cette page.</p>`;return}
  const ici=$("dosz");if(!ici||CHF.open!==d.id)return;const c=ici.querySelector("canvas"),k=dosCompose(src,f,p.p,dosPlan(p)||DOS.mode==="photo"?"photo":"projet");c.width=k.width;c.height=k.height;c.getContext("2d").drawImage(k,0,0);dosPoignees(ici,f,p)}
function dosPoignees(z,f,p){z.querySelectorAll("button").forEach(b=>b.remove());if(!plW())return;const V=dosDe(f).v[p.p]||{},mk=(cl,x,y,t,at,lab)=>{const b=document.createElement("button");b.type="button";b.className=cl;b.style.left=x*100+"%";b.style.top=y*100+"%";b.textContent=t;b.setAttribute("aria-label",lab);Object.assign(b.dataset,at);z.appendChild(b);return b};
  const un=(k,q,t,lab)=>{const on=DOS.sel===k,cx=q.reduce((s,a)=>s+a[0],0)/q.length,cy=q.reduce((s,a)=>s+a[1],0)/q.length,b=mk("n"+(k.startsWith("e:")?" e":""),cx,cy,t,{dosh:k,dosc:"-1"},lab);b.setAttribute("aria-pressed",on);if(on&&q.length===4)q.forEach((a,i)=>mk("c",a[0],a[1],"",{dosh:k,dosc:String(i)},"Coin "+(i+1)+", "+lab))};
  f.m.forEach((m,i)=>{const q=(V.q||{})[m.id];if(q)un(m.id,q,String(i+1),"Repère "+(i+1))});(V.e||[]).forEach((q,i)=>un("e:"+i,q,"×","Zone effacée "+(i+1)))}
const dosPrend=(V,k)=>k.startsWith("e:")?(V.e||[])[+k.slice(2)]:(V.q||{})[k];
const dosMod=fn=>fiMod(f=>{const p=dosVue(f,CHF.open),O=dosDe(f);if(!p)return;const V=O.v[p.p]=O.v[p.p]||{};V.q=V.q||{};V.e=V.e||[];fn(V,f,p,O)});
const dosBorne=v=>Math.round(Math.min(1,Math.max(0,v))*1e4)/1e4;
// un repère qu'on touche : posé à la bonne proportion, à l'échelle des repères déjà placés
document.addEventListener("click",e=>{const z=e.target.closest&&e.target.closest("#dosz");if(!z||e.target.closest("button")||!plW()||!DOS.sel)return;const c=z.querySelector("canvas"),b=c.getBoundingClientRect(),x=(e.clientX-b.left)/b.width,y=(e.clientY-b.top)/b.height,k=DOS.sel;
  dosMod((V,f,p)=>{const m=f.m.find(a=>a.id===k);if(!m)return;if(dosPlan(p)){V.q[k]=[[dosBorne(x),dosBorne(y)]];return}if(V.q[k])return;
    const dim=a=>[fiNb(a.L)||1200,fiNb(a.H)||1250],E=f.m.map(a=>{const q=V.q[a.id];return q&&q.length===4?(q[1][0]-q[0][0]+q[2][0]-q[3][0])/2/dim(a)[0]:0}).filter(v=>v>0),ech=E.length?E.reduce((s,v)=>s+v,0)/E.length:.13/1200,[L,H]=dim(m),w=L*ech/2,h=H*ech/2*c.width/c.height;V.q[k]=[[x-w,y-h],[x+w,y-h],[x+w,y+h],[x-w,y+h]].map(a=>a.map(dosBorne))});chfRender()});
document.addEventListener("pointerdown",e=>{const b=e.target.closest&&e.target.closest("[data-dosh]");if(!b||!plW())return;e.preventDefault();const z=b.closest("#dosz"),r=z.querySelector("canvas").getBoundingClientRect(),f=fiDe({...PLN.devis.get(CHF.open),id:CHF.open}),p=dosVue(f,CHF.open),q=dosPrend(dosDe(f).v[p.p]||{},b.dataset.dosh);if(!q)return;
  DOS.bouge={k:b.dataset.dosh,i:+b.dataset.dosc,x:e.clientX,y:e.clientY,r,q:q.map(a=>[...a]),q0:q,b,f,p,z,fait:false};try{b.setPointerCapture(e.pointerId)}catch(_){}});
document.addEventListener("pointermove",e=>{const M=DOS.bouge;if(!M)return;const dx=(e.clientX-M.x)/M.r.width,dy=(e.clientY-M.y)/M.r.height;if(!M.fait&&Math.hypot(e.clientX-M.x,e.clientY-M.y)<4)return;M.fait=true;M.q=M.q0.map((a,i)=>M.i<0||i===M.i?[dosBorne(a[0]+dx),dosBorne(a[1]+dy)]:a);
  if(M.i<0){const X=M.q.reduce((s,a)=>s+a[0],0)/M.q.length,Y=M.q.reduce((s,a)=>s+a[1],0)/M.q.length;M.b.style.left=X*100+"%";M.b.style.top=Y*100+"%"}else{M.b.style.left=M.q[M.i][0]*100+"%";M.b.style.top=M.q[M.i][1]*100+"%"}
  if(!M.t)M.t=requestAnimationFrame(async()=>{M.t=0;const V=dosDe(M.f).v[M.p.p],g=JSON.parse(JSON.stringify(M.f)),G=g.dos.v[M.p.p];if(M.k.startsWith("e:"))G.e[+M.k.slice(2)]=M.q;else G.q[M.k]=M.q;const src=await dosImage(M.p.p),c=M.z.querySelector("canvas"),x=c.getContext("2d");
    // pendant le geste : la photo et le contour ; le montage complet est refait au lâcher
    x.drawImage(dosPlan(M.p)?src:dosCompose(src,DOS.mode==="photo"||M.k.startsWith("e:")?{m:[],dos:{v:{}}}:{...g,dos:{v:{[M.p.p]:{q:{[M.k]:M.q}}}}},M.p.p,"projet"),0,0);if(M.q.length===4){x.beginPath();dosPx(M.q,c).forEach((a,i)=>x[i?"lineTo":"moveTo"](...a));x.closePath();x.lineWidth=3;x.strokeStyle="#ffb000";x.stroke()}})});
["pointerup","pointercancel"].forEach(t=>document.addEventListener(t,()=>{const M=DOS.bouge;if(!M)return;DOS.bouge=null;DOS.sel=M.k;if(M.fait)dosMod(V=>{if(M.k.startsWith("e:"))V.e[+M.k.slice(2)]=M.q;else V.q[M.k]=M.q});setTimeout(chfRender,0)}));
document.addEventListener("keydown",e=>{const b=e.target.dataset&&e.target.dataset.dosh?e.target:null,D={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!b||!D||!plW())return;e.preventDefault();const k=b.dataset.dosh,i=+b.dataset.dosc;DOS.sel=k;dosMod(V=>{const q=dosPrend(V,k);if(q)q.forEach((a,j)=>{if(i<0||j===i){a[0]=dosBorne(a[0]+D[0]*.003);a[1]=dosBorne(a[1]+D[1]*.003)}})});dosPeint().then(()=>{const n=document.querySelector(`[data-dosh="${CSS.escape(k)}"][data-dosc="${i}"]`);if(n)n.focus()})});
document.addEventListener("input",e=>{const t=e.target,k=t.dataset&&t.dataset.dosk;if(k)fiMod(f=>{dosDe(f)[k]=t.value})});
document.addEventListener("change",async e=>{const t=e.target;if(t.id==="dos-note"){fiMod(f=>{dosDe(f).note=t.checked});return}if(!t.dataset.dosdev)return;const x=t.files[0],id=CHF.open;if(!x||!id)return;
  try{const b=new Uint8Array(await x.arrayBuffer()),pdf=await PDFLib.PDFDocument.load(b,{ignoreEncryption:true});DOS.devis.set(id,{nom:x.name,b,n:pdf.getPageCount()});
    const num=(x.name.match(/D\d{8,}[a-z]?/i)||[])[0];if(num)fiMod(f=>{const O=dosDe(f);if(!O.num)O.num=num})}catch(_){toast("Ce fichier n'est pas un PDF lisible.")}chfRender()});
document.addEventListener("click",async e=>{const t=e.target.closest&&e.target.closest("[data-dosvue],[data-dosmode],[data-dossel],[data-dosa]");if(!t)return;const D=t.dataset,id=CHF.open;if(!id)return;
  if(D.dosmode){DOS.mode=D.dosmode;chfRender();return}
  if(D.dosa==="pdf"){t.disabled=true;t.textContent="Préparation du dossier…";const d={...dvVue(id),id};try{const b=await dosPdf(d,fiDe(d));await downloads.save({filename:("Dossier "+(d.client||"client")).replace(/[\\/:*?"<>|]+/g," ").trim()+".pdf",data:new Blob([b],{type:"application/pdf"})});toast("Dossier prêt : "+(b.length/1e6).toFixed(1).replace(".",",")+" Mo.")}catch(err){console.error(err);toast("Le dossier n'a pas pu être fait : vérifiez le réseau et réessayez.")}t.disabled=false;t.textContent="Générer le dossier PDF";return}
  if(D.dosvue){DOS.sel=null;if(plW())fiMod(f=>{dosDe(f).vue=D.dosvue});chfRender();return}
  if(!plW())return;
  if(D.dossel){DOS.sel=DOS.sel===D.dossel?null:D.dossel;chfRender();return}
  if(D.dosa==="gomme"){let n=0;dosMod(V=>{n=V.e.push([[.42,.4],[.5,.4],[.5,.6],[.42,.6]])});DOS.sel="e:"+(n-1);DOS.mode="projet";chfRender();toast("Placez le cadre orange sur l'élément à effacer.");return}
  if(D.dosa==="retire"&&DOS.sel){const k=DOS.sel;dosMod(V=>{if(k.startsWith("e:"))V.e.splice(+k.slice(2),1);else delete V.q[k]});DOS.sel=null;chfRender()}});

// ----- PDF -----
const dosJpg=(c,max,q=.84)=>new Promise(ok=>{let k=c;if(c.width>max){k=dosToile(max,c.height*max/c.width);const x=k.getContext("2d");x.imageSmoothingQuality="high";x.drawImage(c,0,0,k.width,k.height)}k.toBlob(async b=>ok(new Uint8Array(await b.arrayBuffer())),"image/jpeg",q)});
async function dosPng(svg,w,h){const u=URL.createObjectURL(new Blob([svg.replace("<svg ",`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" `)],{type:"image/svg+xml"}));try{const im=new Image();im.src=u;await im.decode();const c=dosToile(w,h);c.getContext("2d").drawImage(im,0,0,w,h);return new Uint8Array(await(await new Promise(r=>c.toBlob(r,"image/png"))).arrayBuffer())}finally{URL.revokeObjectURL(u)}}
// une ligne de nomenclature, telle que le client la lit
function dosLigne(f,m,i,gam,note){const v=k=>fiVal(f,m,k),aut=m.type==="Autre",dim=fiNb(m.L)&&fiNb(m.H)?`${fiNb(m.L)} × ${fiNb(m.H)} mm`:"Dimensions à préciser",A=[];
  if(!aut){const g=m.gam||gam;if(g)A.push(g);const ci=v("ci"),ce=v("ce");if(ci||ce)A.push(ci&&ce&&ci===ce?"Coloris "+ci.toLowerCase():[ce&&"extérieur "+ce.toLowerCase(),ci&&"intérieur "+ci.toLowerCase()].filter(Boolean).join(", "));
    const o=[m.sens&&(m.type==="Coulissant"?"s'ouvre v"+m.sens.slice(1):m.sens.toLowerCase()),m.ob&&m.ob.toLowerCase(),m.vers&&"ouverture "+m.vers.toLowerCase(),m.soub&&m.soub!=="Non"&&"soubassement "+(m.soub==="Autre"?"":m.soub),m.seuil&&"seuil "+(m.seuil==="PMR"?"PMR":m.seuil.toLowerCase()),m.ferm&&m.ferm.toLowerCase()].filter(Boolean);if(o.length)A.push(o.join(", "));
    const x=[v("vitrage")&&"vitrage "+v("vitrage").toLowerCase(),v("vent")==="Grille"&&"grille de ventilation",v("occ")&&v("occ")!=="Aucune"&&v("occ").toLowerCase()+(v("man")?" "+v("man").toLowerCase():"")].filter(Boolean);if(x.length)A.push(x.join(", "));
    const p=[v("pose")&&"pose en "+v("pose").toLowerCase(),v("hi")&&v("hi")!=="Aucun"&&"habillage intérieur : "+v("hi").toLowerCase(),v("he")&&v("he")!=="Aucun"&&"habillage extérieur : "+v("he").toLowerCase()].filter(Boolean);if(p.length)A.push(p.join(", ").replace("pose en dépose totale","dépose totale"))}
  if(note&&m.note)A.push(m.note);return{t:fiNom(m,i),fac:m.fac||"",type:aut?"Élément particulier":m.type||"Type à préciser",dim,q:fiNb(m.q)||1,A:A.map(s=>s.charAt(0).toUpperCase()+s.slice(1))}}
async function dosPdf(d,f){const{PDFDocument,StandardFonts,rgb}=PDFLib,doc=await PDFDocument.create(),N=await doc.embedFont(StandardFonts.Helvetica),B=await doc.embedFont(StandardFonts.HelveticaBold),A4=[595.28,841.89],W=A4[0],M=42,coul=h=>{const c=dosHex(h);return rgb(c[0]/255,c[1]/255,c[2]/255)},MAR=coul("#10407e"),INK=coul("#1d2633"),GRI=coul("#566070"),FIL=coul("#d3dae4"),FON=coul("#e8eff8");
  const O=dosDe(f),{L:OP,k}=chfOpts(d),gam=OP[k].g||"",lieu=(d.dep||{}).lieu||"",vues=dosVues(f,d.id),dv=DOS.devis.get(d.id),num=O.num||"";
  const sur=new Set(N.getCharacterSet()),pr=s=>[...String(s??"").replace(/[\u202f\u00a0\t]/g," ").replace(/\r/g,"")].filter(c=>c==="\n"||sur.has(c.codePointAt(0))).join("");
  const coupe=(s,F,t,w)=>pr(s).split("\n").flatMap(l=>{const R=[];let c="";for(let m of l.split(" ")){while(F.widthOfTextAtSize(m,t)>w){let n=m.length-1;while(n>1&&F.widthOfTextAtSize(m.slice(0,n),t)>w)n--;if(c){R.push(c);c=""}R.push(m.slice(0,n));m=m.slice(n)}const x=c?c+" "+m:m;if(F.widthOfTextAtSize(x,t)>w){R.push(c);c=m}else c=x}R.push(c);return R});
  const T=(pg,s,x,y,o={})=>{const F=o.b?B:N,t=o.t||11,li=coupe(s,F,t,o.w||W-M-x).slice(0,o.max||99);li.forEach((l,i)=>pg.drawText(l,{x:o.d?x-F.widthOfTextAtSize(l,t):x,y:y-t-i*(o.i||t*1.38),size:t,font:F,color:o.c||INK}));return y-li.length*(o.i||t*1.38)};
  const logo=await doc.embedPng(await(await fetch("mgds-logo.png")).arrayBuffer());let nump=0;
  const pied=pg=>{nump++;pg.drawLine({start:{x:M,y:58},end:{x:W-M,y:58},thickness:.8,color:FIL});pg.drawImage(logo,{x:M,y:20,width:80,height:30});T(pg,[d.client,num&&"Devis "+num,"page "+(nump+1)].filter(Boolean).join(" · "),W-M,42,{t:9,c:GRI,d:1,w:380,max:1})};
  const page=titre=>{const pg=doc.addPage(A4);const y=T(pg,titre,M,800,{b:1,t:25,c:MAR,w:W-2*M});pied(pg);return[pg,y-10]};
  // image recadrée au centre du cadre demandé
  const cadre=async(c,w,h)=>{const r=w/h,rc=c.width/c.height,sw=rc>r?c.height*r:c.width,sh=rc>r?c.height:c.width/r,k=dosToile(sw,sh);k.getContext("2d").drawImage(c,(c.width-sw)/2,(c.height-sh)/2,sw,sh,0,0,sw,sh);return doc.embedJpg(await dosJpg(k,1400))};
  const place=(V)=>Object.values(V&&V.q||{}).some(q=>q),fr1=vues.find(z=>!dosPlan(z)&&z.p===O.vue&&place(O.v[z.p]))||vues.find(z=>!dosPlan(z)&&place(O.v[z.p]))||vues.find(z=>!dosPlan(z)),rp=fiPh(f,d.id).find(z=>z.k==="rendu");
  const avant=fr1?await dosImage(fr1.p):null,apres=rp?await dosImage(rp.p):avant&&place(O.v[fr1.p])?dosCompose(avant,f,fr1.p,"projet"):null;
  const txt=dosTxt(f);
  // 1 · couverture
  let pg=doc.addPage(A4);{const h=430;let im;if(apres||avant)im=await cadre(apres||avant,W,h);else im=await doc.embedJpg(await(await fetch("mgds-showroom.jpg")).arrayBuffer());pg.drawImage(im,{x:0,y:A4[1]-h,width:W,height:h});
    let y=T(pg,"Vos nouvelles menuiseries",M,A4[1]-h-42,{b:1,t:36,c:MAR,w:W-2*M,i:40});y=T(pg,"Un projet étudié pour "+(d.client||"vous")+(lieu?", à "+lieu:""),M,y-14,{t:16,w:W-2*M,i:22});if(gam)y=T(pg,gam,M,y-8,{t:13,c:GRI,w:W-2*M,max:2});if(txt&&!(apres&&avant))T(pg,txt,M,y-14,{t:12,w:W-2*M,i:17,max:7});
    const par=(window.mgdsProfil||{}).nom||"";T(pg,[par&&"Dossier préparé par "+par,[num&&"Devis "+num,fr(today())].filter(Boolean).join(" · ")].filter(Boolean).join("\n"),M,86,{t:11.5,c:GRI,w:300,i:17});pg.drawImage(logo,{x:W-M-154,y:44,width:154,height:58})}
  // 2 · le projet, avant et après
  if(apres&&avant){let y;[pg,y]=page("Votre maison, avant et après");if(txt)y=T(pg,txt,M,y,{t:12,w:W-2*M,i:17,max:7})-8;const h=Math.min(262,(y-58-96)/2),w=Math.min(W-2*M,h*avant.width/avant.height);
    for(const[t,s,c]of[["Aujourd'hui",f.accord||fr1?"Photo de votre façade":"",avant],["Avec votre projet",gam,apres]]){T(pg,t,M,y,{b:1,t:14,c:MAR});T(pg,s,M+B.widthOfTextAtSize(pr(t),14)+10,y-2.5,{t:11,c:GRI,max:1});y-=22;const im=await cadre(c,w,h);pg.drawImage(im,{x:(W-w)/2,y:y-h,width:w,height:h});y-=h+12}
    T(pg,"Visuel d'illustration réalisé à partir de la photo. Il aide à se projeter et ne remplace ni les plans ni le métré définitif.",M,y,{t:9.5,c:GRI,w:W-2*M})}
  // 3 · plan de repérage : une page par vue où des repères sont placés
  const vuesR=vues.filter(z=>place(O.v[z.p]));for(const z of vuesR){let y;[pg,y]=page("Plan de repérage"+(vues.length>1||!dosPlan(z)?" : "+dosNomVue(z,vues).replace(/^F/,"f").replace(/^P/,"p"):""));const c=dosCompose(await dosImage(z.p),f,z.p,dosPlan(z)?"reperes":"reperes-photo"),ici=f.m.map((m,i)=>({m,i})).filter(a=>(O.v[z.p].q||{})[a.m.id]);
    const hl=Math.min(300,Math.ceil(ici.length/2)*36),h=Math.min(y-58-40-hl,(W-2*M)*c.height/c.width),w=h*c.width/c.height,im=await doc.embedJpg(await dosJpg(c,1400));pg.drawImage(im,{x:(W-w)/2,y:y-h,width:w,height:h});y-=h+18;const cw=(W-2*M-20)/2;
    ici.forEach((a,j)=>{const x=M+(j%2)*(cw+20),yy=y-Math.floor(j/2)*36;if(yy<84)return;const l=dosLigne(f,a.m,a.i,gam);pg.drawCircle({x:x+12,y:yy-13,size:12,color:MAR});const n=String(a.i+1);pg.drawText(n,{x:x+12-B.widthOfTextAtSize(n,11)/2,y:yy-17,size:11,font:B,color:rgb(1,1,1)});T(pg,l.t,x+32,yy,{b:1,t:11.5,w:cw-32,max:1});T(pg,l.type+", "+l.dim,x+32,yy-15,{t:10,c:GRI,w:cw-32,max:1})})}
  // 4 · nomenclature
  {let y=0;const tete=()=>{[pg,y]=page("Nomenclature des menuiseries");y=T(pg,"Cotes relevées au rendez-vous, dessins vus de l'intérieur. Le métré définitif est fait avant toute commande.",M,y,{t:10.5,c:GRI,w:W-2*M})-8};tete();
    for(let i=0;i<f.m.length;i++){const m=f.m[i],l=dosLigne(f,m,i,gam,O.note),x=M+104,w=W-M-x,li=l.A.reduce((s,a)=>s+coupe(a,N,10.5,w).length,0),h=Math.max(104,48+li*14.5);if(y-h<70)tete();
      pg.drawRectangle({x:M,y:y-100,width:84,height:96,color:FON});const im=await doc.embedPng(await dosPng(fiDessin(m).replace(/<text[\s\S]*?<\/text>/,""),300,380));pg.drawImage(im,{x:M+5,y:y-98,width:73,height:92.5});
      const t=`${i+1} · ${l.t}`;T(pg,t,x,y-3,{b:1,t:14,c:MAR,w:w-60,max:1});T(pg,"Quantité : "+l.q,W-M,y-4,{b:1,t:11,d:1,w:80,max:1});let yy=T(pg,[l.type,l.dim].join(", ")+(l.fac?" · "+l.fac.toLowerCase():""),x,y-23,{b:1,t:10.5,w,max:1})-3;for(const a of l.A)yy=T(pg,a,x,yy,{t:10.5,w,i:14.5});
      y-=h+6;pg.drawLine({start:{x:M,y:y+2},end:{x:W-M,y:y+2},thickness:.7,color:FIL});y-=2}
    const nb=f.m.reduce((s,m)=>s+(fiNb(m.q)||1),0);if(y>95)T(pg,`${nb} élément${nb>1?"s":""} au total`,W-M,y-4,{b:1,t:11.5,c:MAR,d:1,w:250})}
  // 5 · le chantier
  {let y;[pg,y]=page("Votre chantier, du métré à la réception");y-=6;[["Le métré définitif","Notre conducteur de travaux reprend toutes les cotes avant la commande."],["La fabrication","Nous contrôlons la confirmation du fabricant, ligne par ligne, avant de lancer."],["La protection de votre maison","Sols, meubles et passages sont protégés avant de commencer."],["La pose","Nos poseurs avancent une ouverture après l'autre."],["L'étanchéité et les finitions","Joints entre le cadre et le mur, habillages, réglages et essais."],["La réception","Nous faisons le tour avec vous et vérifions chaque menuiserie."]].forEach(([a,b],i)=>{pg.drawCircle({x:M+17,y:y-20,size:17,color:MAR});const n=String(i+1);pg.drawText(n,{x:M+17-B.widthOfTextAtSize(n,15)/2,y:y-25,size:15,font:B,color:rgb(1,1,1)});T(pg,a,M+50,y-2,{b:1,t:14.5});T(pg,b,M+50,y-22,{t:12,w:W-2*M-50});y-=60;pg.drawLine({start:{x:M,y:y+6},end:{x:W-M,y:y+6},thickness:.7,color:FIL})});
    y-=16;pg.drawRectangle({x:M,y:y-92,width:W-2*M,height:92,color:FON});T(pg,"Une question ?",M+18,y-12,{b:1,t:15,c:MAR});T(pg,[((window.mgdsProfil||{}).nom||"")+", votre interlocuteur chez MGDS Menuiserie","02 38 56 24 82 · contact@mgds.fr","Showroom : rue des Balletières, P.A. Les Montées, 45100 Orléans"].join("\n").replace(/^, v/,"V"),M+18,y-34,{t:11.5,w:W-2*M-36,i:17})}
  // 6 · devis Prodevis, tel quel
  if(dv){const s=await PDFDocument.load(dv.b,{ignoreEncryption:true});(await doc.copyPages(s,s.getPageIndices())).forEach(z=>doc.addPage(z))}
  doc.setTitle("Dossier "+pr(d.client||""));doc.setAuthor("MGDS Menuiserie");doc.setLanguage("fr-FR");return doc.save()}
window.dosPdf=dosPdf;
