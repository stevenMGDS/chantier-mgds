// ---------- Dossier client du chiffrage (Steven, 24/12/2026), étape 3 ----------
// Sous-onglet « Dossier client » d'une affaire : photo du rendu, plan de repérage, nomenclature et devis Prodevis dans un seul PDF.
// Rendu : photomontage fait sur l'appareil, gratuit (reflets, lumière et grain repris de la photo). On place les 4 coins de chaque ouverture sur la photo de façade ; l'appli y dessine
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
// Rendu réaliste : la menuiserie est dessinée à plat (profilés, joints, vitrage), puis posée en perspective avec la lumière et le grain de la photo.
const dosBruit=n=>{let s=n*7919+13;return()=>(s=(s*16807)%2147483647)/2147483647},dosPlat=(c,k)=>c.map(v=>Math.max(0,Math.min(255,v*k)));
const DOS_SC=new WeakMap();
// ce que le vitrage reflète (ciel de la photo, arbres, sol) et la lumière de la photo, calculés une fois par photo
function dosScene(src){let S=DOS_SC.get(src);if(S)return S;const p=dosToile(120,90),px=p.getContext("2d",{willReadFrequently:true});px.drawImage(src,0,0,120,90);const D=px.getImageData(0,0,120,90).data,moy=(a,b)=>{const o=[0,0,0];for(let i=a*120;i<b*120;i++)for(let k=0;k<3;k++)o[k]+=D[i*4+k];return o.map(v=>v/((b-a)*120))},lum=c=>.3*c[0]+.59*c[1]+.11*c[2];
  let ciel=moy(0,6);if(lum(ciel)<130||ciel[0]>ciel[2]+25)ciel=[204,214,224];if(src.beau)ciel=[196,220,244];const sol=moy(80,90),L=[];for(let i=0;i<D.length;i+=4)L.push(lum([D[i],D[i+1],D[i+2]]));L.sort((a,b)=>a-b);const force=Math.min(1.08,Math.max(.6,L[Math.floor(L.length*.85)]/205));
  const W=640,H=480,c=dosToile(W,H),x=c.getContext("2d"),im=x.createImageData(W,H),r=dosBruit(5),G=Array.from({length:4096},r),v2=(a,b)=>{const i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,s=u*u*(3-2*u),t=v*v*(3-2*v),g=(m,n)=>G[((m&63)+(n&63)*64)];return(g(i,j)*(1-s)+g(i+1,j)*s)*(1-t)+(g(i,j+1)*(1-s)+g(i+1,j+1)*s)*t},f=(a,b,o)=>{let s=0,k=.5,z=1,t=0;for(let i=0;i<o;i++){s+=k*v2(a*z+i*17,b*z+i*9);t+=k;k*=.55;z*=2.1}return s/t},hz=.5;
  for(let i=0;i<W;i++){const cime=hz-.02-.09*f(i/70,3,3)-.03*f(i/12,8,3);for(let j=0;j<H;j++){const y=j/H,k=(j*W+i)*4;let o;const n=f(i/90,j/34,4),cl=.86+.2*n;o=ciel.map(v=>v*cl);
      const a=Math.max(0,Math.min(1,(y-cime+(f(i/7+40,j/7,3)-.5)*.05)/.035));if(a>0){const b=.6+.8*f(i/12,j/10,4),e=a*(.72+.28*Math.min(1,(y-cime)/.06));o=o.map((v,q)=>v*(1-e)+(src.beau?[112,132,98]:[86,92,82])[q]*b*e)}
      if(y>hz){const s=Math.min(1,(y-hz)/.025),b=.62+.3*f(i/40,j/7,3);o=o.map((v,q)=>v*(1-s)+(sol[q]*.45+66)*b*s)}for(let q=0;q<3;q++)im.data[k+q]=o[q];im.data[k+3]=255}}
  x.putImageData(im,0,0);S={c,ciel,sol,force,lum,beau:!!src.beau};DOS_SC.set(src,S);return S}
const dosDim=m=>{const T=m.type||"";if(fiOcc(m)){if(voGrp(m.el)===3){const v=voV3(m);return[Math.round(v.W),Math.round(v.H)]}const[a,b]=voDef(m.el);return[fiNb(m.L)||a,fiNb(m.H)||b]};return[fiNb(m.L)||(T.includes("2")||T==="Coulissant"?1400:900),fiNb(m.H)||(T.startsWith("Porte")||T==="Coulissant"?2150:1250)]};
// visuel de face, à l'échelle : même dessin que sur la photo, sans perspective ; k = points par mm
let DOS_NEUTRE=null;function dosVisuel(m,f,k){const[L,H]=dosDim(m);if(fiOcc(m))return voVisuel(m,Math.round(L*k),Math.round(H*k));if(!DOS_NEUTRE){DOS_NEUTRE=dosToile(120,90);const x=DOS_NEUTRE.getContext("2d");x.fillStyle="#cdd7e0";x.fillRect(0,0,120,50);x.fillStyle="#8d8f8c";x.fillRect(0,50,120,40)}
  return dosDessine(m,f,DOS_NEUTRE,[[0,0],[1,0],[1,1],[0,1]],1,1,Math.round(L*k),Math.round(H*k),1)}
// Masses vues de DEHORS, en mm. f = frappe : s côtés et haut, b bas, d partie du dormant, c centre à 2 vantaux, j creux ou battue au milieu du centre (creux : 1 = en retrait).
// g = coulissant : s côtés, h haut, b bas, c montant central, v = montant de vantail visible (0 = ouvrant caché).
// K-Line : Cahier découverte technique, coupes 101.020 et 103.510. Technal : élévations des plans d'exécution MGDS (Dousset, Mancosu). Internorm : fiches fabricant (KF 410, Keller et Univ'R : à confirmer avec Steven).
const DOS_PROF=[[/k-?line/i,{f:{s:44,b:63,d:10,c:85,j:17,creux:1},g:{s:101,h:97,b:104,c:40,v:54}}],
  [/lum[ée]al/i,{f:{s:73,b:73,d:49,c:107,j:58},g:{s:76,h:68,b:107,c:38,v:0}}],
  [/sol[ée]al|technal/i,{f:{s:73,b:73,d:49,c:107,j:58},g:{s:104,h:104,b:128,c:34,v:57}}],
  [/kf ?310/i,{f:{s:97,b:97,d:42,c:100,j:0},g:{s:110,h:110,b:115,c:60,v:60}}],
  [/hf ?510/i,{f:{s:99,b:99,d:44,c:106,j:0},g:{s:110,h:110,b:115,c:60,v:60}}],
  [/kf ?[45]10|internorm/i,{f:{s:95,b:95,d:42,c:100,j:0},g:{s:110,h:110,b:115,c:60,v:60}}],
  [/keller|minimal/i,{f:{s:44,b:55,d:10,c:85,j:17,creux:1},g:{s:30,h:30,b:25,c:21,v:0}}]],DOS_PROF0={f:{s:70,b:75,d:45,c:105,j:50},g:{s:100,h:95,b:105,c:40,v:52}};
const dosProfil=m=>{const g=m.gam||DOS.gam||"";return(DOS_PROF.find(([re])=>re.test(g))||[0,DOS_PROF0])[1]};
function dosMenuiserie(x,q,m,f,src){const T=m.type||"";if(!T||T==="Autre")return;const CW=x.canvas.width,CH=x.canvas.height;
  const long=(a,b)=>Math.hypot(q[a][0]-q[b][0],q[a][1]-q[b][1]),pw=Math.max(long(0,1),long(3,2)),ph=Math.max(long(0,3),long(1,2));if(pw<6||ph<6)return;
  dosPose(x,dosDessine(m,f,src,q,CW,CH,Math.min(1500,Math.max(80,Math.round(pw*1.5))),Math.min(1700,Math.max(80,Math.round(ph*1.5)))),q,dosPersp(q),(m.id||"").length+dosDim(m)[0])}
function dosDessine(m,f,src,q,CW,CH,w,h,face){const T=m.type||"",[L,H]=dosDim(m),S=dosScene(src),c=dosToile(w,h),t=c.getContext("2d",{willReadFrequently:true}),kx=w/L,ky=h/H,M=dosPersp(q);
  const base=(dosCoul(fiVal(f,m,"ce"))||[120,122,124]).map((v,i)=>(v*.93+9+S.ciel[i]*.035)*S.force),col=(k,a=1)=>`rgba(${dosPlat(base,k).map(Math.round).join(",")},${a})`,noir=a=>`rgba(8,10,12,${a})`,blanc=a=>`rgba(255,255,255,${a})`;
  const R=(a,b,u,v,s)=>{if(u>0&&v>0){t.fillStyle=s;t.fillRect(a*kx,b*ky,u*kx,v*ky)}},deg=(a,b,u,v,Z)=>{const g=t.createLinearGradient(a*kx,b*ky,u*kx,v*ky);Z.forEach(([o,s])=>g.addColorStop(o,s));return g},
    trait=(a,b,u,v,s,e)=>{t.strokeStyle=s;t.lineWidth=Math.max(.5,e*kx);t.beginPath();t.moveTo(a*kx,b*ky);t.lineTo(u*kx,v*ky);t.stroke()};
  // un cadre : quatre profilés d'onglet, chanfreins éclairés du haut, coupes visibles dans les angles
  const cadre=(a,b,u,v,e,eb=e,k=1)=>{const F=[[[a,b],[a+u,b],[a+u-e,b+e],[a+e,b+e],.97],[[a+u,b],[a+u,b+v],[a+u-e,b+v-eb],[a+u-e,b+e],.93],[[a+u,b+v],[a,b+v],[a+e,b+v-eb],[a+u-e,b+v-eb],1.09],[[a,b+v],[a,b],[a+e,b+e],[a+e,b+v-eb],1.03]];
    for(const[A,B,C,D,z]of F){t.beginPath();[A,B,C,D].forEach((o,i)=>t[i?"lineTo":"moveTo"](o[0]*kx,o[1]*ky));t.closePath();const vert=A[0]===B[0],g=vert?deg(A[0],0,D[0],0,[[0,col(k*z*1.1)],[.14,col(k*z)],[.82,col(k*z*.95)],[1,col(k*z*.7)]]):deg(0,A[1],0,D[1],[[0,col(k*z*(z>1?.8:1.16))],[.14,col(k*z)],[.8,col(k*z*.97)],[1,col(k*z*(z>1?1.3:.62))]]);t.fillStyle=g;t.fill()}
    [[a,b,a+e,b+e],[a+u,b,a+u-e,b+e],[a,b+v,a+e,b+v-eb],[a+u,b+v,a+u-e,b+v-eb]].forEach(z=>trait(...z,noir(.2),1.6));trait(a,b+1,a+u,b+1,blanc(.12),2.5)};
  const jeu=(a,b,u,v,e=5)=>{t.strokeStyle=noir(.72);t.lineWidth=Math.max(.7,e*kx);t.strokeRect(a*kx,b*ky,u*kx,v*ky)};
  // un vitrage : pièce sombre derrière, reflet de la scène un peu décalé d'une vitre à l'autre, joints, intercalaire, ombre du cadre
  let nv=0;const verre=(a,b,u,v,o={})=>{if(u<=0||v<=0)return;const n=nv++;R(a-7,b-7,u+14,v+14,"#0d0f10");t.save();t.beginPath();t.rect(a*kx,b*ky,u*kx,v*ky);t.clip();
    R(a,b,u,v,deg(a,b,a,b+v,[[0,"#17191a"],[.55,"#25272a"],[1,"#2e2d2b"]]));
    if(face){R(a,b,u,v,deg(a,b,a+u*.7,b+v,[[0,"#e6eff5"],[.5,"#c6d7e2"],[1,"#a5bccb"]]));t.fillStyle=blanc(.3);t.beginPath();[[.52,0],[.86,0],[.4,1],[.06,1]].forEach(([z,e],i)=>t[i?"lineTo":"moveTo"]((a+u*z)*kx,(b+v*e)*ky));t.closePath();t.fill();if(o.nu)R(a,b,u,v,blanc(.4));R(a,b,u,26,deg(0,b,0,b+26,[[0,noir(.28)],[1,noir(0)]]));R(a,b,18,v,deg(a,0,a+18,0,[[0,noir(.2)],[1,noir(0)]]));t.restore();return}
    const A=M(a/L,b/H),B=M((a+u)/L,(b+v)/H),sw=S.c.width,sh=S.c.height,dx=(((n*37)%5)-2)*.006,dy=(((n*23)%5)-2)*.004;t.globalAlpha=o.nu?.3:S.beau?.74:.5;t.imageSmoothingQuality="high";
    const X0=Math.max(0,Math.min(.98,A[0]/CW+dx)),Y0=Math.max(0,Math.min(.98,A[1]/CH+dy)),XW=Math.max(.01,Math.min(1-X0,(B[0]-A[0])/CW)),YW=Math.max(.01,Math.min(1-Y0,(B[1]-A[1])/CH));t.drawImage(S.c,X0*sw,Y0*sh,XW*sw,YW*sh,a*kx,b*ky,u*kx,v*ky);t.globalAlpha=1;
    R(a,b,u,v,deg(a,b,a+u,b+v,[[0,blanc(.07)],[.4,blanc(.015)],[1,noir(.12)]]));t.strokeStyle="rgba(150,156,160,.32)";t.lineWidth=Math.max(.5,4*kx);t.strokeRect((a+7)*kx,(b+7)*ky,(u-14)*kx,(v-14)*ky);
    R(a,b,u,52,deg(0,b,0,b+52,[[0,noir(.62)],[1,noir(0)]]));R(a,b,30,v,deg(a,0,a+30,0,[[0,noir(.42)],[1,noir(0)]]));R(a+u-20,b,20,v,deg(a+u,0,a+u-20,0,[[0,noir(.26)],[1,noir(0)]]));t.restore();
    trait(a-7,b+v+7,a+u+7,b+v+7,col(1.5,.8),2.5);trait(a+u+7,b-7,a+u+7,b+v+7,col(1.3,.5),2)};
  R(0,0,L,H,col(.75));let y=0,X=0,W=L;const occ=fiVal(f,m,"occ"),porte=T.startsWith("Porte")||T==="Coulissant",vr=occ==="Volet roulant"||occ==="BSO"||occ==="Store zip",reno=vr&&occ==="Volet roulant"&&fiVal(f,m,"pose")==="Rénovation",PR=dosProfil(m);
  if(reno){y=150;R(0,0,L,y,deg(0,0,0,y,[[0,col(1.12)],[.12,col(1.04)],[.72,col(.98)],[.76,col(.82)],[1,col(.72)]]));trait(0,y*.74,L,y*.74,noir(.3),2)}
  const y0=y,seuil=porte?20:0,F=PR.f,G=PR.g,[pbH,pbV]=typeof fiPb==="function"?fiPb(m.pb):[0,0],im=T==="Porte d'entrée"?0:Math.min((H-y)*.45,+m.imp||0);
  const pbois=(a,b,u,v)=>{const e=26,g=(x0,z0,w0,h0,vert)=>{R(x0+(vert?0:-1),z0,w0,h0,vert?deg(x0,0,x0+w0,0,[[0,col(1.15)],[.5,col(1)],[1,col(.78)]]):deg(0,z0,0,z0+h0,[[0,col(1.2)],[.5,col(1)],[1,col(.76)]]))};for(let i=1;i<=pbH;i++)g(a,b+v*i/(pbH+1)-e/2,u,e,0);for(let i=1;i<=pbV;i++)g(a+u*i/(pbV+1)-e/2,b,e,v,1)};
  // une feuille d'ouvrant caché : bande d'alu fine, en léger relief, puis la vitre bord à bord
  const feuille=(a,b,u,v,g,h2,d2,b2)=>{R(a,b,u,v,col(1));R(a,b,u,h2,deg(0,b,0,b+h2,[[0,col(1.18)],[.15,col(1.02)],[1,col(.86)]]));R(a,b+v-b2,u,b2,deg(0,b+v-b2,0,b+v,[[0,col(1.32)],[.12,col(1.12)],[1,col(1)]]));R(a,b+h2,g,v-h2-b2,deg(a,0,a+g,0,[[0,col(1.1)],[.2,col(1)],[1,col(.92)]]));R(a+u-d2,b+h2,d2,v-h2-b2,deg(a+u-d2,0,a+u,0,[[0,col(1.08)],[.2,col(.98)],[1,col(.9)]]));[[a,b,a+g,b+h2],[a+u,b,a+u-d2,b+h2],[a,b+v,a+g,b+v-b2],[a+u,b+v,a+u-d2,b+v-b2]].forEach(z=>trait(...z,noir(.16),1.2))};
  const base2=()=>{if(seuil)R(0,H-seuil,L,seuil,deg(0,H-seuil,0,H,[[0,"#c3c6c7"],[.3,"#9da1a3"],[.36,"#5c6062"],[.5,"#a9adaf"],[1,"#6c7072"]].map(([o,z])=>[o,`rgb(${dosHex(z).map(v=>Math.min(255,Math.round(v*S.force))).join(",")})`])));else R(0,H-14,L,14,deg(0,H-14,0,H,[[0,col(1.45)],[.35,col(1.15)],[1,col(.62)]]))};
  // imposte fixe au-dessus, comprise dans la hauteur totale ; meneau central éventuel
  if(im>80){const e=F.s,eb=Math.max(18,F.s*.45),q=m.men==="Central"?2:1,mn=F.creux?60:70;cadre(0,y,L,im,e,eb);const z=(L-2*e-(q-1)*mn)/q;for(let j=0;j<q;j++)verre(e+j*(z+mn)+4,y+e+4,z-8,im-e-eb-8);if(q===2)R(e+z,y+e-5,mn,im-e-eb+10,deg(e+z,0,e+z+mn,0,[[0,col(1.2)],[.15,col(1.02)],[.85,col(.96)],[1,col(.72)]]));y+=im;trait(0,y,L,y,noir(.35),2)}
  const Hh=H-y;
  if(T==="Coulissant"){const dn=G.s-G.v,hb=G.h-G.v,bb=Math.max(24,G.b-G.v);cadre(0,y,L,Hh,dn,bb);
    if(!G.v){const g=(L-2*G.s-G.c)/2;for(const z of[0,1]){const a=G.s+z*(g+G.c);verre(a+4,y+G.h+4,g-8,Hh-G.h-G.b-8);pbois(a+4,y+G.h+4,g-8,Hh-G.h-G.b-8);R(a,y+Hh-G.b,g,G.b*.62,deg(0,y+Hh-G.b,0,y+Hh-G.b*.38,[[0,col(1.25)],[.2,col(1.04)],[1,col(.94)]]))}
      const a=G.s+g;R(a,y+G.h-6,G.c,Hh-G.h-G.b*.38+6,deg(a,0,a+G.c,0,[[0,col(1.22)],[.18,col(1.03)],[.82,col(.95)],[1,col(.6)]]));R(a+G.c,y+G.h,16,Hh-G.h-G.b,deg(a+G.c,0,a+G.c+16,0,[[0,noir(.4)],[1,noir(0)]]))}
    else{const ix=dn,iy=y+hb,iw=L-2*dn,ih=Hh-hb-bb,w2=iw/2+G.c/2,dr=m.sens==="Vers la gauche";[dr?1:0,dr?0:1].forEach((j,i)=>{const a=ix+(j?iw-w2:0);feuille(a,iy,w2,ih,j?G.c:G.v,G.v,j?G.v:G.c,G.v);verre(a+(j?G.c:G.v)+4,iy+G.v+4,w2-G.v-G.c-8,ih-2*G.v-8);pbois(a+(j?G.c:G.v)+4,iy+G.v+4,w2-G.v-G.c-8,ih-2*G.v-8);
        if(!i)R(a,iy,w2,ih,noir(.1));else{R(j?a-26:a+w2,iy,26,ih,j?deg(a-26,0,a,0,[[0,noir(0)],[1,noir(.55)]]):deg(a+w2,0,a+w2+26,0,[[0,noir(.55)],[1,noir(0)]]))}});R(ix,iy+ih-6,iw,6,noir(.5))}
    base2()}
  else if(T==="Porte d'entrée"){const d=62,ix=d,iy=y+d,iw=L-2*d,ih=Hh-d-seuil;cadre(0,y,L,Hh,d,seuil);R(ix,iy,iw,ih,deg(ix,iy,ix+iw,iy+ih,[[0,col(1.1)],[.5,col(1)],[1,col(.92)]]));jeu(ix,iy,iw,ih,5);const g=iw*.46,gh=ih*.125,gx=ix+(iw-g)/2;for(let i=0;i<4;i++){const gy=iy+ih*.1+i*ih*.205;R(gx-10,gy-10,g+20,gh+20,deg(0,gy-10,0,gy+gh+10,[[0,"#7d8183"],[.5,"#b6babb"],[1,"#dadddd"]]));verre(gx,gy,g,gh,{nu:1});if(!face)R(gx,gy,g,gh,"rgba(214,220,222,.22)")}
    const px=m.sens==="Tirant droit"?ix+iw-74:ix+44,py=iy+ih*.36,pv=ih*.3;R(px+9,py+8,30,pv,noir(.3));[.1,.9].forEach(z=>R(px-2,py+pv*z,34,14,"#7f8385"));R(px,py,30,pv,deg(px,0,px+30,0,[[0,"#6f7375"],[.3,"#eceeee"],[.55,"#b9bdbe"],[1,"#5e6264"]]));base2()}
  else{const n=T.includes("2")?2:1,o=F.s-F.d,jx=n===2?F.c-2*o:0,bas=F.b-(porte?0:14),bo=Math.max(o,bas-F.d),ix=F.d,iy=y+F.d,iw=L-2*F.d,ih=Hh-F.d-F.d-(bas-F.s)-(porte?seuil:14)+(bas-F.s>0?0:bas-F.s),sb=m.soub&&m.soub!=="Non"?Math.min(parseFloat(m.soub)||400,ih*.5):0,w2=(iw-jx)/n;
    // dormant et ouvrants : aucune paumelle dehors, l'ouverture est vers l'intérieur
    cadre(0,y,L,Hh,F.d,Math.max(8,Hh-F.d-ih));if(n===2&&jx>0){const a=ix+w2;R(a,iy,jx,ih,F.creux?deg(a,0,a+jx,0,[[0,noir(.75)],[.3,col(.42)],[.75,col(.6)],[1,col(.45)]]):deg(a,0,a+jx,0,[[0,col(1.2)],[.12,col(1.03)],[.88,col(.97)],[1,col(.72)]]))}
    for(let j=0;j<n;j++){const a=ix+j*(w2+jx),cl=n===2&&!jx?F.c/2:o,g=j===1?cl:o,d2=n===2&&j===0?cl:o;feuille(a,iy,w2,ih,g,o,d2,o);if(!F.creux)jeu(a,iy,w2,ih,3.5);else{R(a,iy,w2,3,blanc(.1));trait(a,iy,a,iy+ih,noir(.35),2);trait(a+w2,iy,a+w2,iy+ih,noir(.35),2)}
      verre(a+g+3,iy+o+3,w2-g-d2-6,ih-2*o-6-sb);pbois(a+g+3,iy+o+3,w2-g-d2-6,ih-2*o-6-sb);if(sb){const z=iy+ih-o-sb;R(a+g,z,w2-g-d2,50,deg(0,z,0,z+50,[[0,col(1.2)],[.15,col(1.02)],[1,col(.84)]]));R(a+g,z+50,w2-g-d2,sb-50,deg(0,z+50,0,z+sb,[[0,col(.7)],[.05,col(.99)],[1,col(.93)]]))}}
    // traverses haute et basse d'un seul tenant : la rainure centrale s'arrête entre les deux
    if(n===2&&F.creux){const h=o-5,u=iw-2*o,z=iy+ih-h;R(ix+o,iy,u,h,deg(0,iy,0,iy+o,[[0,col(1.18)],[.15,col(1.02)],[1,col(.86)]]));R(ix+o,z,u,h,deg(0,iy+ih-o,0,iy+ih,[[0,col(1.32)],[.12,col(1.12)],[1,col(1)]]))}
    base2()}
  // volet : coulisses posées devant le dormant, lame finale remontée sous le linteau
  if(vr){const k=reno?42:34;for(const a of[0,L-k])R(a,y0,k,H-y0-seuil,deg(a,0,a+k,0,[[0,col(a?.8:1.12)],[.12,col(1.03)],[.4,col(.97)],[.43,col(.34)],[.57,col(.38)],[.6,col(1.03)],[.88,col(.95)],[1,col(a?1.06:.68)]]));if(!reno){R(k-6,0,L-2*k+12,30,deg(0,0,0,30,[[0,col(.62)],[.3,col(.95)],[.36,col(.55)],[.42,col(.98)],[1,col(1.06)]]));R(k-6,30,L-2*k+12,16,deg(0,30,0,46,[[0,noir(.5)],[1,noir(0)]]))}}
  // ombre du mur : douce tout autour, plus forte en haut
  if(!face){R(0,0,L,120,deg(0,0,0,120,[[0,noir(.5)],[.35,noir(.22)],[1,noir(0)]]));R(0,0,60,H,deg(0,0,60,0,[[0,noir(.36)],[1,noir(0)]]));R(L-60,0,60,H,deg(L,0,L-60,0,[[0,noir(.28)],[1,noir(0)]]))}
  return c}
// pose le dessin à plat dans la photo : perspective lissée, lumière du mur voisin, grain de la photo
function dosPose(x,c,q,M,n){const W=x.canvas.width,H=x.canvas.height,xs=q.map(p=>p[0]),ys=q.map(p=>p[1]),mg=8,x0=Math.max(0,Math.floor(Math.min(...xs))-mg),y0=Math.max(0,Math.floor(Math.min(...ys))-mg),x1=Math.min(W,Math.ceil(Math.max(...xs))+mg),y1=Math.min(H,Math.ceil(Math.max(...ys))+mg),w=x1-x0,h=y1-y0;if(w<8||h<8)return;
  const im=x.getImageData(x0,y0,w,h),D=im.data,s=new Uint8ClampedArray(D),t=c.getContext("2d").getImageData(0,0,c.width,c.height),Z=t.data,cw=c.width,ch=c.height,lm=(a,b)=>{a=Math.min(w-1,Math.max(0,Math.round(a-x0)));b=Math.min(h-1,Math.max(0,Math.round(b-y0)));const k=(b*w+a)*4;return .3*s[k]+.59*s[k+1]+.11*s[k+2]};
  const cote=u=>{let r=[];for(let i=1;i<20;i++){const[a,b]=M(u,i/20);r.push(lm(a+(u?mg-2:2-mg),b))}r.sort((a,b)=>a-b);return r[10]},lg=cote(0),ld=cote(1),mo=(lg+ld)/2||1,pente=Math.max(-.12,Math.min(.12,(ld-lg)/mo/2));
  let g=0,ng=0;for(let i=2;i<200;i++){const b=(i*13)%h,a=(i%2?1:w-4);if(a+2<w){const k=(b*w+a)*4;const e=Math.abs(s[k+1]-(s[k-3]+s[k+5])/2);if(e<18){g+=e;ng++}}}const grain=Math.min(5,Math.max(1.2,ng?g/ng*1.1:2)),rnd=dosBruit(n|0);
  // inverse de la perspective
  const K=dosInv(M),N=[[.25,.25],[.75,.25],[.25,.75],[.75,.75]];
  for(let b=0;b<h;b++)for(let a=0;a<w;a++){let r=0,v=0,bl=0,al=0,du=0;for(const[i,j]of N){const X=a+x0+i,Y=b+y0+j,d=K[6]*X+K[7]*Y+K[8],u=(K[0]*X+K[1]*Y+K[2])/d,e=(K[3]*X+K[4]*Y+K[5])/d;if(!(u>=0&&u<1&&e>=0&&e<1))continue;
      const fx=Math.max(0,u*cw-.5),fy=Math.max(0,e*ch-.5),ix=Math.min(cw-1,fx|0),iy=Math.min(ch-1,fy|0),jx=Math.min(cw-1,ix+1),jy=Math.min(ch-1,iy+1),p=fx-ix,o=fy-iy,k1=(iy*cw+ix)*4,k2=(iy*cw+jx)*4,k3=(jy*cw+ix)*4,k4=(jy*cw+jx)*4,A=(1-p)*(1-o),B=p*(1-o),C=(1-p)*o,E=p*o;r+=Z[k1]*A+Z[k2]*B+Z[k3]*C+Z[k4]*E;v+=Z[k1+1]*A+Z[k2+1]*B+Z[k3+1]*C+Z[k4+1]*E;bl+=Z[k1+2]*A+Z[k2+2]*B+Z[k3+2]*C+Z[k4+2]*E;al++;du+=u}
    if(!al)continue;const k=(b*w+a)*4,o=al/4,z=(1+pente*(2*du/al-1)),gr=(rnd()+rnd()+rnd()-1.5)*2*grain;D[k]=D[k]*(1-o)+(r/al*z+gr)*o;D[k+1]=D[k+1]*(1-o)+(v/al*z+gr)*o;D[k+2]=D[k+2]*(1-o)+(bl/al*z+gr)*o}
  x.putImageData(im,x0,y0);
  // joint de finition entre le cadre et le mur
  x.save();x.beginPath();q.forEach((p,i)=>x[i?"lineTo":"moveTo"](...p));x.closePath();x.strokeStyle="rgba(20,18,16,.28)";x.lineWidth=Math.max(1,W/1300);x.stroke();x.restore()}
function dosInv(M){const P=(u,v)=>M(u,v),[x0,y0]=P(0,0),[x1,y1]=P(1,0),[x2,y2]=P(1,1),[x3,y3]=P(0,1),sx=x0-x1+x2-x3,sy=y0-y1+y2-y3,dx1=x1-x2,dy1=y1-y2,dx2=x3-x2,dy2=y3-y2,z=dx1*dy2-dx2*dy1||1e-9,g=(sx*dy2-dx2*sy)/z,h=(dx1*sy-sx*dy1)/z,a=x1-x0+g*x1,b=x3-x0+h*x3,c=x0,d=y1-y0+g*y1,e=y3-y0+h*y3,f=y0;return[e-f*h,c*h-b,b*f-c*e,f*g-d,a-c*g,c*d-a*f,d*h-e*g,b*g-a*h,a*e-b*d]}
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
// Mise en beauté de la photo : ciel dégagé, mur propre, pelouse fraîche, lumière chaude. Elle ne touche ni aux formes ni aux dimensions.
const DOS_BEAU=new WeakMap();function dosBeau(src,Q){const cle=JSON.stringify(Q);let B=DOS_BEAU.get(src);if(B&&B.cle===cle)return B.c;const W=src.width,H=src.height,c=dosToile(W,H),x=c.getContext("2d",{willReadFrequently:true});x.drawImage(src,0,0);const im=x.getImageData(0,0,W,H),D=im.data,lu=(r,g,b)=>.3*r+.59*g+.11*b,r5=dosBruit(9);
  const e=4,w=Math.ceil(W/e),h=Math.ceil(H/e),flou=(A,R)=>{const T=new Float32Array(A.length),O=new Float32Array(A.length);for(let j=0;j<h;j++){let t=0;for(let i=-R;i<w;i++){if(i+R<w)t+=A[j*w+i+R];if(i-R-1>=0)t-=A[j*w+i-R-1];if(i>=0)T[j*w+i]=t}}for(let i=0;i<w;i++){let t=0;for(let j=-R;j<h;j++){if(j+R<h)t+=T[(j+R)*w+i];if(j-R-1>=0)t-=T[(j-R-1)*w+i];if(j>=0)O[j*w+i]=t}}return O},P=(i,j)=>(Math.min(H-1,j*e+2)*W+Math.min(W-1,i*e+2))*4;
  // le mur : couleur relevée autour des ouvertures, puis zone de même teinte qui les touche
  const tri=q=>{const Y=q.slice().sort((a,b)=>a[1]-b[1]);return{h:Y.slice(0,2).sort((a,b)=>a[0]-b[0]),b:Y.slice(2).sort((a,b)=>a[0]-b[0])}},PI=Q.filter(o=>o.sol),PB=(PI.length?PI:Q).map(o=>{const{h:a,b}=tri(o.q),y0=(b[0][1]+b[1][1])/2*H,x0=(b[0][0]+b[1][0])/2*W,ha=y0-(a[0][1]+a[1][1])/2*H;return{x0,y:y0+(o.sol?ha*.012:ha*950/(o.h||1200)),p:(b[1][1]-b[0][1])*H/Math.max(1,(b[1][0]-b[0][0])*W)}}),pied=X=>PB.length?Math.max(...PB.map(o=>o.y+(X-o.x0)*o.p)):H;
  const AP=Q.filter(o=>!o.sol).map(o=>{const{h:a,b}=tri(o.q),l=(b[1][0]-b[0][0])*W,ha=((b[0][1]+b[1][1])-(a[0][1]+a[1][1]))/2*H,p=(b[1][1]-b[0][1])*H/Math.max(1,l);return{a:b[0][0]*W-l*.12,b:b[1][0]*W+l*.12,y:X=>b[0][1]*H+(X-b[0][0]*W)*p,h:ha*.115}});
  const E=[];for(const{q}of Q){const cx=q.reduce((a,p)=>a+p[0],0)/4*W,cy=q.reduce((a,p)=>a+p[1],0)/4*H;for(const[a,b]of[[0,3],[1,2],[0,1]])for(let t=.1;t<1;t+=.1){const X=(q[a][0]*(1-t)+q[b][0]*t)*W,Y=(q[a][1]*(1-t)+q[b][1]*t)*H,l=Math.hypot(X-cx,Y-cy)||1,i=Math.round((X+(X-cx)/l*W*.022)/e),j=Math.round((Y+(Y-cy)/l*W*.022)/e);if(i>=0&&j>=0&&i<w&&j<h)E.push([i,j])}}
  if(E.length>8){const V=E.map(([i,j])=>{const k=P(i,j);return[D[k],D[k+1],D[k+2]]}),md=k=>V.map(v=>v[k]).sort((a,b)=>a-b)[V.length>>1],m=[md(0),md(1),md(2)],ml=lu(...m),M=new Float32Array(w*h),st=[];
    const bon=(i,j)=>{if(j*e>pied(i*e))return false;const k=P(i,j),l=lu(D[k],D[k+1],D[k+2]);if(l<ml*.42||l>ml*1.35)return false;const f=ml/l;return Math.abs(D[k]*f-m[0])<26&&Math.abs(D[k+1]*f-m[1])<17&&Math.abs(D[k+2]*f-m[2])<30};
    E.forEach(([i,j])=>{if(bon(i,j)&&!M[j*w+i]){M[j*w+i]=1;st.push(j*w+i)}});while(st.length){const p=st.pop(),i=p%w,j=(p-i)/w;for(const[a,b]of[[i+1,j],[i-1,j],[i,j+1],[i,j-1]])if(a>=0&&b>=0&&a<w&&b<h&&!M[b*w+a]&&bon(a,b)){M[b*w+a]=1;st.push(b*w+a)}}
    let nb=0;for(const v of M)nb+=v;if(nb>w*h*.03){
      // petites taches enfermées dans le mur : reprises aussi ; les grandes surfaces (ouvertures, sol, toit) restent
      const R=5,DL=flou(M,R).map(v=>v>0?1:0),AI=(2*R+1)**2,FE=flou(DL,R).map(v=>v>=AI-.5?1:0);for(let i=0;i<FE.length;i++)if(M[i])FE[i]=1;
      const ch=[0,1,2].map(k=>{const A=new Float32Array(w*h);for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(M[j*w+i])A[j*w+i]=D[P(i,j)+k];return A}),n1=flou(M,3),n2=flou(M,40),L1=ch.map(a=>flou(a,3)),L2=ch.map(a=>flou(a,40)),bord=flou(FE,1),val=[...Array(w*h).keys()].filter(i=>M[i]).map(i=>lu(ch[0][i],ch[1][i],ch[2][i])).sort((a,b)=>a-b),haut=val[Math.floor(val.length*.7)],gain=Math.min(1.16,Math.max(1.04,214/haut)),cib=(k,p)=>{const g=n2[p]?L2[k][p]/n2[p]:m[k],gl=n2[p]?lu(L2[0][p],L2[1][p],L2[2][p])/n2[p]:ml;return(m[k]/ml*.75+g/gl*.25)*(haut*.8+gl*.2)};
      for(let y=0;y<H;y++)for(let X=0;X<W;X++){const fi=X/e-.5,fj=y/e-.5,i=Math.max(0,Math.min(w-2,fi|0)),j=Math.max(0,Math.min(h-2,fj|0)),u=Math.max(0,Math.min(1,fi-i)),v=Math.max(0,Math.min(1,fj-j)),bl=A=>(A[j*w+i]*(1-u)+A[j*w+i+1]*u)*(1-v)+(A[(j+1)*w+i]*(1-u)+A[(j+1)*w+i+1]*u)*v,a0=bl(bord)/9;if(a0<.45)continue;let a=Math.min(1,(a0-.45)/.4);const pd=pied(X)-y;if(pd<0)continue;let ap=0;for(const o of AP)if(X>o.a&&X<o.b){const d=y-o.y(X);if(d>-2&&d<o.h)ap=Math.max(ap,Math.min(1,(o.h-d)/(o.h*.3),(X-o.a)/9,(o.b-X)/9))}const p=j*w+i,k=(y*W+X)*4,ok=n1[p]>6,l0=lu(D[k],D[k+1],D[k+2]);
        for(let z=0;z<3;z++){const c0=cib(z,p),loc=ok?bl(L1[z])/Math.max(1,bl(n1)):D[k+z],dt=D[k+z]-loc,da=n2[p]?D[k+z]-L2[z][p]/n2[p]:dt,nv=c0*gain+da*ap*.95+(1-ap)*(Math.abs(dt)<5?dt:Math.sign(dt)*(5+Math.min(2,(Math.abs(dt)-5)*.1)))*.8;D[k+z]=D[k+z]*(1-a)+(l0<ml*.3&&!ok?D[k+z]:nv)*a}}}}
  // le ciel : ce qui touche le haut de la photo, clair et peu coloré
  const C=new Float32Array(w*h),s2=[],ci=(i,j)=>{const k=P(i,j),a=D[k],b=D[k+1],z=D[k+2],l=lu(a,b,z);return l>165&&Math.max(a,b,z)-Math.min(a,b,z)<34&&z>=a-8};for(let i=0;i<w;i++)if(ci(i,0)){C[i]=1;s2.push(i)}while(s2.length){const p=s2.pop(),i=p%w,j=(p-i)/w;for(const[a,b]of[[i+1,j],[i-1,j],[i,j+1]])if(a>=0&&a<w&&b<h&&!C[b*w+a]&&ci(a,b)){C[b*w+a]=1;s2.push(b*w+a)}}
  const G=Array.from({length:4096},r5),vn=(a,b)=>{const i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,s=u*u*(3-2*u),t=v*v*(3-2*v),g=(p,q)=>G[(p&63)+(q&63)*64];return(g(i,j)*(1-s)+g(i+1,j)*s)*(1-t)+(g(i,j+1)*(1-s)+g(i+1,j+1)*s)*t},fb=(a,b)=>{let s=0,k=.5;for(let i=0;i<5;i++){s+=k*vn(a+i*7,b+i*3);a*=2;b*=2;k*=.5}return s},CB=flou(C,1);let bas=0;for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(C[j*w+i])bas=Math.max(bas,j*e);
  for(let y=0;y<Math.min(H,bas+8);y++)for(let X=0;X<W;X++){const k=(y*W+X)*4,l=lu(D[k],D[k+1],D[k+2]),v=CB[Math.min(h-1,(y/e)|0)*w+Math.min(w-1,(X/e)|0)]/9;if(!v)continue;const a=Math.min(1,v*1.6)*Math.max(0,Math.min(1,(l-140)/50));if(!a)continue;const t=Math.min(1,y/Math.max(H*.3,bas)),n=Math.max(0,Math.min(1,(fb(X/W*4.6,y/W*8)-.44)*4.2))*.8,B=[92+96*t,146+66*t,206+30*t];for(let z=0;z<3;z++)D[k+z]=D[k+z]*(1-a)+(B[z]*(1-n)+[246,248,250][z]*n)*a}
  // verdure fraîche, puis lumière un peu plus chaude et contrastée partout
  for(let k=0;k<D.length;k+=4){let a=D[k],b=D[k+1],z=D[k+2];const v=Math.min(1,Math.max(0,(b-Math.max(a*1.02,z*1.12))/22));if(v){const l=lu(a,b,z);a=a*(1-v)+(l*.84+4)*v;b=b*(1-v)+(l*1.17+9)*v;z=z*(1-v)+(l*.5+2)*v}
    const f=q=>{q/=255;q=q+.10*q*(1-q)*(1+1.2*(q-.35));return q*255};D[k]=Math.min(255,f(a)*1.022);D[k+1]=Math.min(255,f(b)*1.008);D[k+2]=Math.min(255,f(z)*.985)}
  x.putImageData(im,0,0);c.beau=true;DOS_BEAU.set(src,{cle,c});return c}
const dosPx=(q,c)=>q.map(([a,b])=>[a*c.width,b*c.height]);
// photo seule, projet posé dessus, ou numéros
function dosCompose(src,f,p,quoi){const c=dosToile(src.width,src.height),x=c.getContext("2d",{willReadFrequently:true}),V=dosDe(f).v[p]||{};if(quoi==="projet"&&dosDe(f).beau!==false&&f.m.length)src=dosBeau(src,f.m.filter(m=>V.q&&V.q[m.id]&&V.q[m.id].length===4).map(m=>({q:V.q[m.id],h:dosDim(m)[1],sol:/Porte|Coulissant/.test(m.type)})));x.drawImage(src,0,0);
  if(quoi!=="photo"&&quoi!=="reperes-photo"){(V.e||[]).forEach(q=>dosEfface(x,dosPx(q,c),c.width,c.height));f.m.forEach(m=>{const q=(V.q||{})[m.id];if(q&&q.length===4)dosMenuiserie(x,dosPx(q,c),m,f,src)})}
  if(quoi==="reperes"||quoi==="reperes-photo"){const r=Math.max(18,c.width*.021);f.m.forEach((m,i)=>{const q=(V.q||{})[m.id];if(!q)return;const P=dosPx(q,c),a=P.reduce((s,z)=>s+z[0],0)/P.length,b=P.reduce((s,z)=>s+z[1],0)/P.length;if(q.length===4){x.beginPath();P.forEach((z,k)=>x[k?"lineTo":"moveTo"](...z));x.closePath();x.lineWidth=Math.max(3,r*.16);x.strokeStyle="#10407e";x.stroke()}
    x.beginPath();x.arc(a,b,r,0,7);x.fillStyle="#10407e";x.fill();x.lineWidth=r*.14;x.strokeStyle="#fff";x.stroke();x.fillStyle="#fff";x.font=`700 ${r*1.15}px Arial`;x.textAlign="center";x.textBaseline="middle";x.fillText(String(i+1),a,b+r*.06)})}
  return c}

// ----- écran -----
const dosNomVue=(p,L)=>{const n=dosPlan(p)?"Plan":p.k.slice(2),M=L.filter(z=>z.k===p.k);return M.length>1?n+" "+(M.findIndex(z=>z.p===p.p)+1):n};
const dosVue=(f,id)=>{const L=dosVues(f,id);return L.find(p=>p.p===dosDe(f).vue)||L.find(p=>!dosPlan(p))||L[0]||null};
const dosTxt=f=>dosDe(f).txt??((f.bes||[]).length?"Lors de notre visite, vous nous avez parlé de : "+f.bes.map(b=>b.toLowerCase()).join(" ; ")+".":"");
window.dosHtml=(d,seul)=>{const f=fiDe(d),O=dosDe(f),L=dosVues(f,d.id),p=dosVue(f,d.id),W=plW(),V=p&&O.v[p.p]||{},plan=p&&dosPlan(p),n=f.m.length,partout=new Set(L.flatMap(z=>Object.keys((O.v[z.p]||{}).q||{}))),reste=f.m.filter(m=>!partout.has(m.id)).length,dv=DOS.devis.get(d.id),rendu=fiPh(f,d.id).find(z=>z.k==="rendu");
  if(DOS.id!==d.id){DOS.id=d.id;DOS.sel=null}const fac=(f.m.find(m=>m.fac)||{}).fac||"Façade rue",inc=[...new Set(f.m.map(m=>m.type!=="Autre"&&fiVal(f,m,"ce")).filter(c=>c&&!dosCoul(c)))],mq=fiManque(d)||0;
  const ajoute=W?`<label class="btn ghost" style="position:relative">Ajouter une façade<input type="file" accept="image/*" data-fif="f:${esc(fac)}" style="position:absolute;inset:0;opacity:0"></label><label class="btn ghost" style="position:relative">Ajouter un plan<input type="file" accept="image/*,application/pdf" data-fif="plan" style="position:absolute;inset:0;opacity:0"></label>`:"";
  setTimeout(()=>dosPeint(),0);
  const outil=!p?`<p>Il faut au moins une photo de façade. Celles de la fiche de rendez-vous arrivent ici toutes seules.</p>`:`<div class="fich">${L.length>1?L.map(z=>`<button type="button" class="fic" data-dosvue="${esc(z.p)}" aria-pressed="${z.p===p.p}">${esc(dosNomVue(z,L))}</button>`).join(""):""}${plan?"":[["photo","Aujourd'hui"],["projet","Avec le projet"]].map(([k,l])=>`<button type="button" class="fic" data-dosmode="${k}" aria-pressed="${DOS.mode===k}">${l}</button>`).join("")}</div>
   <div class="dosz" id="dosz"><canvas aria-label="${plan?"Plan":"Photo de la façade"} avec les repères"></canvas></div>
   ${W?`<div class="fig"><b>${plan?"Touchez un repère, puis son emplacement sur le plan":"Touchez un repère, puis l'ouverture sur la photo. Ajustez ensuite les 4 coins."}</b><div class="fich">${f.m.map((m,i)=>`<button type="button" class="fic" data-dossel="${esc(m.id)}" aria-pressed="${DOS.sel===m.id}">${i+1} ${esc(fiNom(m,i))}${(V.q||{})[m.id]?" ✓":""}</button>`).join("")||`<span class="sub">Ajoutez d'abord les menuiseries dans la fiche.</span>`}</div>
    <div class="fich">${plan?"":`<button type="button" class="btn ghost" data-dosa="gomme">Effacer un ancien volet</button>`}${DOS.sel&&(DOS.sel.startsWith("e:")?(V.e||[])[+DOS.sel.slice(2)]:(V.q||{})[DOS.sel])?`<button type="button" class="btn ghost" data-dosa="retire">Retirer ${DOS.sel.startsWith("e:")?"cette zone":"ce repère de l'image"}</button>`:""}</div></div>`:""}`;
  if(seul)return`<div class="fi"><section class="fib">${outil}<div class="fich">${ajoute}</div></section></div>`;
  const li=(ok,t)=>`<li class="chft ${ok?"ok":"o"}">${ok?"✓":"•"} ${t}</li>`;
  return`<div class="fi"><div class="dosg"><section class="fib"><h3>Le rendu et le repérage</h3>${outil}<div class="fich">${ajoute}</div></section>
   <section class="fib"><h3>Le dossier</h3><ul style="list-style:none;margin:0;padding:0;display:grid;gap:6px">${li(!!L.find(z=>!dosPlan(z)),"Photo de façade")}${li(n>0&&!reste,n?reste?`${reste} repère${reste>1?"s":""} sur ${n} à placer`:"Tous les repères sont placés":"Aucune menuiserie dans la fiche")}${li(n>0&&!mq,mq?`Nomenclature : ${mq} information${mq>1?"s":""} à préciser dans la fiche`:"Nomenclature complète")}${li(!!dv,dv?"Devis Prodevis : "+esc(dv.nom):"Devis Prodevis à joindre")}</ul>
    ${inc.length?`<p class="fior">Coloris pas reconnu pour le rendu : ${esc(inc.join(", "))}. Écrivez son numéro RAL dans la fiche ; il est dessiné en gris.</p>`:""}
    ${W?`<label class="btn ${dv?"ghost":""}" style="position:relative;text-align:center">${dv?"Changer le devis Prodevis":"Joindre le devis Prodevis (PDF)"}<input type="file" accept="application/pdf" data-dosdev="1" aria-label="Devis Prodevis" style="position:absolute;inset:0;opacity:0"></label>
    <label class="fil">N° de devis<input type="text" id="dos-num" data-dosk="num" value="${esc(O.num||"")}" placeholder="D27…"></label>
    <label class="fil">Ce que le client nous a confié<textarea id="dos-txt" data-dosk="txt" rows="4" maxlength="600">${esc(dosTxt(f))}</textarea></label>
    <label style="display:flex;gap:10px;align-items:center;min-height:44px"><input type="checkbox" id="dos-beau" ${O.beau===false?"":"checked"}> Mettre la photo en beauté (ciel, mur propre, pelouse)</label>
    <label style="display:flex;gap:10px;align-items:center;min-height:44px"><input type="checkbox" id="dos-note" ${O.note?"checked":""}> Imprimer aussi les « Cas particuliers » de la fiche</label>
    ${rendu?`<div class="fipi"><span><b>Rendu fait ailleurs</b> : il remplace le photomontage.</span><button type="button" class="btn ghost" data-fipx="${esc(rendu.p)}">Retirer</button></div>`:`<label class="btn ghost" style="position:relative;text-align:center">Utiliser un rendu fait ailleurs<input type="file" accept="image/*" data-fif="rendu" style="position:absolute;inset:0;opacity:0"></label>`}`:""}
    <button type="button" class="btn" data-dosa="pdf" ${n?"":"disabled"}>Télécharger le dossier</button><p class="sub">${dv?"":"Sans devis joint, le dossier sort sans les prix. "}Relisez le dossier avant de l'envoyer au client.</p></section></div><p class="sub" id="fiEtat" role="status" style="text-align:right">${FI_LOC.has(d.id)||FI.file.length?"Enregistrement…":"Enregistré"}</p></div>`};

const dosGam=d=>{const{L,k}=chfOpts(d);DOS.gam=(L[k]||{}).g||""};
async function dosPeint(){const z=$("dosz");if(!z||!CHF.open)return;const d={...dvVue(CHF.open),id:CHF.open},f=(dosGam(d),fiDe(d)),p=dosVue(f,d.id);if(!p)return;let src;try{src=await dosImage(p.p)}catch(_){z.innerHTML=`<p style="padding:20px">Photo non chargée : vérifiez le réseau, puis rouvrez cette page.</p>`;return}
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
    const dim=dosDim,E=f.m.map(a=>{const q=V.q[a.id];return q&&q.length===4?(q[1][0]-q[0][0]+q[2][0]-q[3][0])/2/dim(a)[0]:0}).filter(v=>v>0),ech=E.length?E.reduce((s,v)=>s+v,0)/E.length:.13/1200,[L,H]=dim(m),w=L*ech/2,h=H*ech/2*c.width/c.height;V.q[k]=[[x-w,y-h],[x+w,y-h],[x+w,y+h],[x-w,y+h]].map(a=>a.map(dosBorne))});chfRender()});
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
document.addEventListener("change",async e=>{const t=e.target;if(t.id==="dos-beau"){fiMod(f=>{dosDe(f).beau=t.checked});DOS.mode="projet";chfRender();return}if(t.id==="dos-note"){fiMod(f=>{dosDe(f).note=t.checked});return}if(!t.dataset.dosdev)return;const x=t.files[0],id=CHF.open;if(!x||!id)return;
  try{const b=new Uint8Array(await x.arrayBuffer()),pdf=await PDFLib.PDFDocument.load(b,{ignoreEncryption:true});DOS.devis.set(id,{nom:x.name,b,n:pdf.getPageCount()});
    const num=(x.name.match(/D\d{8,}[a-z]?/i)||[])[0];if(num)fiMod(f=>{const O=dosDe(f);if(!O.num)O.num=num})}catch(_){toast("Ce fichier n'est pas un PDF lisible.")}chfRender()});
document.addEventListener("click",async e=>{const t=e.target.closest&&e.target.closest("[data-dosvue],[data-dosmode],[data-dossel],[data-dosa]");if(!t)return;const D=t.dataset,id=CHF.open;if(!id)return;
  if(D.dosmode){DOS.mode=D.dosmode;chfRender();return}
  if(D.dosa==="pdf"){t.disabled=true;t.textContent="Préparation du dossier…";const d={...dvVue(id),id};try{const b=await dosPdf(d,fiDe(d));await downloads.save({filename:("Dossier "+(d.client||"client")).replace(/[\\/:*?"<>|]+/g," ").trim()+".pdf",data:new Blob([b],{type:"application/pdf"})});toast("Dossier prêt : "+(b.length/1e6).toFixed(1).replace(".",",")+" Mo.")}catch(err){console.error(err);toast("Le dossier n'a pas pu être fait : vérifiez le réseau et réessayez.")}t.disabled=false;t.textContent="Télécharger le dossier";return}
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
  if(!aut){const g=m.gam||gam;if(g||m.mod)A.push([g,m.mod&&"modèle "+m.mod].filter(Boolean).join(", "));const ci=v("ci"),ce=v("ce");if(ci||ce)A.push(ci&&ce&&ci===ce?"Coloris "+ci.toLowerCase():[ce&&"extérieur "+ce.toLowerCase(),ci&&"intérieur "+ci.toLowerCase()].filter(Boolean).join(", "));
    const o=[m.sens&&(m.type==="Coulissant"?"s'ouvre v"+m.sens.slice(1):m.sens.toLowerCase()),m.ob&&m.ob.toLowerCase(),m.vers&&"ouverture "+m.vers.toLowerCase(),m.soub&&m.soub!=="Non"&&"soubassement "+(m.soub==="Autre"?"":m.soub),+m.imp>0&&"imposte "+m.imp+" mm"+(m.men==="Central"?" avec meneau central":""),m.pb&&m.pb!=="Aucun"&&"petits bois : "+m.pb.toLowerCase(),m.seuil&&"seuil "+(m.seuil==="PMR"?"PMR":m.seuil.toLowerCase()),m.ferm&&m.ferm.toLowerCase()].filter(Boolean);if(o.length)A.push(o.join(", "));
    const x=[v("vitrage")&&"vitrage "+v("vitrage").toLowerCase(),v("vent")==="Grille"&&"grille de ventilation",v("occ")&&v("occ")!=="Aucune"&&(v("occ")==="Battants"?"volets battants":v("occ")==="BSO"?"BSO":v("occ").toLowerCase())+(v("man")&&v("occ")!=="Battants"?" "+v("man").toLowerCase():"")+(m.cm&&v("occ")!=="Battants"?", manœuvre à "+m.cm.toLowerCase():"")].filter(Boolean);if(x.length)A.push(x.join(", "));
    const oc=VO_OCC[v("occ")],ot=oc&&f.vo&&f.vo[oc]?voTxt(oc,f.vo[oc]).join(", "):"";if(ot)A.push(oc+" : "+ot);
    const p=[v("pose")&&"pose en "+v("pose").toLowerCase(),v("hi")&&v("hi")!=="Aucun"&&"habillage intérieur : "+v("hi").toLowerCase(),v("he")&&v("he")!=="Aucun"&&"habillage extérieur : "+v("he").toLowerCase()].filter(Boolean);if(p.length)A.push(p.join(", ").replace("pose en dépose totale","dépose totale"))}
  if(fiOcc(m)){A.push(...voTxt(m.el,m.p,true,m.cm));if(m.el==="Portail")A.unshift("largeur prise entre piliers");if(voGrp(m.el)===3)A.unshift(`${m.L||"à préciser"} mm le long de la façade, ${m.el==="Pergola"?"avancée":"profondeur"} ${m.H||"à préciser"} mm`);if(voPlat(m.el))A.unshift(`largeur ${m.L||"à préciser"} mm, ${voH(m.el)} ${m.H||"à préciser"} mm`)}
  if(note&&m.note)A.push(m.note);return{t:fiNom(m,i),fac:m.fac||"",type:fiOcc(m)?voNom(m):aut?"Élément particulier":m.type||"Type à préciser",dim,q:fiNb(m.q)||1,A:A.map(s=>s.charAt(0).toUpperCase()+s.slice(1))}}
async function dosPdf(d,f){const{PDFDocument,StandardFonts,rgb}=PDFLib,doc=await PDFDocument.create(),N=await doc.embedFont(StandardFonts.Helvetica),B=await doc.embedFont(StandardFonts.HelveticaBold),A4=[595.28,841.89],W=A4[0],M=42,coul=h=>{const c=dosHex(h);return rgb(c[0]/255,c[1]/255,c[2]/255)},MAR=coul("#10407e"),INK=coul("#1d2633"),GRI=coul("#566070"),FIL=coul("#d3dae4"),FON=coul("#e8eff8");
  const O=dosDe(f),{L:OP,k}=chfOpts(d),gam=(dosGam(d),OP[k].g||""),lieu=(d.dep||{}).lieu||"",vues=dosVues(f,d.id),dv=window.chdJoint&&await chdJoint(d.id)||DOS.devis.get(d.id),num=dv&&dv.num||O.num||"";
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
  const txt=dosTxt(f),dedans=!!(dv&&dv.num); // le devis de l'appli porte déjà l'avant-après et le repérage
  // 1 · couverture
  let pg=doc.addPage(A4);{const h=430;let im;if(apres||avant)im=await cadre(apres||avant,W,h);else im=await doc.embedJpg(await(await fetch("mgds-showroom.jpg")).arrayBuffer());pg.drawImage(im,{x:0,y:A4[1]-h,width:W,height:h});
    let y=T(pg,"Vos nouvelles menuiseries",M,A4[1]-h-42,{b:1,t:36,c:MAR,w:W-2*M,i:40});y=T(pg,"Un projet étudié pour "+(d.client||"vous")+(lieu?", à "+lieu:""),M,y-14,{t:16,w:W-2*M,i:22});if(gam)y=T(pg,gam,M,y-8,{t:13,c:GRI,w:W-2*M,max:2});if(txt&&(dedans||!(apres&&avant)))T(pg,txt,M,y-14,{t:12,w:W-2*M,i:17,max:Math.min(7,Math.max(1,Math.floor((y-128)/17)))});
    const par=(window.mgdsProfil||{}).nom||"";T(pg,[par&&"Dossier préparé par "+par,[num&&"Devis "+num,fr(today())].filter(Boolean).join(" · ")].filter(Boolean).join("\n"),M,86,{t:11.5,c:GRI,w:300,i:17});pg.drawImage(logo,{x:W-M-154,y:44,width:154,height:58})}
  // 2 · le projet, avant et après
  if(apres&&avant&&!dedans){let y;[pg,y]=page("Votre maison, avant et après");if(txt)y=T(pg,txt,M,y,{t:12,w:W-2*M,i:17,max:7})-8;const h=Math.min(262,(y-58-96)/2),w=Math.min(W-2*M,h*avant.width/avant.height);
    for(const[t,s,c]of[["Aujourd'hui",f.accord||fr1?"Photo de votre façade":"",avant],["Avec votre projet",gam,apres]]){T(pg,t,M,y,{b:1,t:14,c:MAR});T(pg,s,M+B.widthOfTextAtSize(pr(t),14)+10,y-2.5,{t:11,c:GRI,max:1});y-=22;const im=await cadre(c,w,h);pg.drawImage(im,{x:(W-w)/2,y:y-h,width:w,height:h});y-=h+12}
    T(pg,"Visuel d'illustration réalisé à partir de la photo. Il aide à se projeter et ne remplace ni les plans ni le métré définitif."+(!rp&&O.beau!==false?" Le rafraîchissement de la façade et des abords est une mise en scène : seules les menuiseries font partie du projet.":""),M,y,{t:9.5,c:GRI,w:W-2*M})}
  // 3 · plan de repérage : une page par vue où des repères sont placés
  const vuesR=vues.filter(z=>place(O.v[z.p]));for(const z of dedans?[]:vuesR){let y;[pg,y]=page("Plan de repérage"+(vues.length>1||!dosPlan(z)?" : "+dosNomVue(z,vues).replace(/^F/,"f").replace(/^P/,"p"):""));const c=dosCompose(await dosImage(z.p),f,z.p,dosPlan(z)?"reperes":"reperes-photo"),ici=f.m.map((m,i)=>({m,i})).filter(a=>(O.v[z.p].q||{})[a.m.id]);
    const hl=Math.min(300,Math.ceil(ici.length/2)*36),h=Math.min(y-58-40-hl,(W-2*M)*c.height/c.width),w=h*c.width/c.height,im=await doc.embedJpg(await dosJpg(c,1400));pg.drawImage(im,{x:(W-w)/2,y:y-h,width:w,height:h});y-=h+18;const cw=(W-2*M-20)/2;
    ici.forEach((a,j)=>{const x=M+(j%2)*(cw+20),yy=y-Math.floor(j/2)*36;if(yy<84)return;const l=dosLigne(f,a.m,a.i,gam);pg.drawCircle({x:x+12,y:yy-13,size:12,color:MAR});const n=String(a.i+1);pg.drawText(n,{x:x+12-B.widthOfTextAtSize(n,11)/2,y:yy-17,size:11,font:B,color:rgb(1,1,1)});T(pg,l.t,x+32,yy,{b:1,t:11.5,w:cw-32,max:1});T(pg,l.type+", "+l.dim,x+32,yy-15,{t:10,c:GRI,w:cw-32,max:1})})}
  // 4 · nomenclature : visuels à la même échelle, vus de dehors (coloris) et de dedans (ouverture), avec les cotes
  {let y=0;const D=f.m.filter(m=>m.type&&(m.type!=="Autre"||fiOcc(m))).map(dosDim),ech=Math.max(.02,Math.min(80/Math.max(1,...D.map(z=>z[0])),96/Math.max(1,...D.map(z=>z[1])))),juste=D.every(([a,b])=>a*ech<=80.5&&b*ech<=96.5);
    const tete=()=>{[pg,y]=page("Nomenclature des menuiseries");y=T(pg,`Visuels ${juste?"à la même échelle":"aux bonnes proportions"}, cotes en mm relevées au rendez-vous. Le métré définitif est fait avant toute commande.`,M,y,{t:10,c:GRI,w:W-2*M})-10};tete();
    for(let i=0;i<f.m.length;i++){const m=f.m[i],l=dosLigne(f,m,i,gam,O.note),vis=m.type&&(m.type!=="Autre"||fiOcc(m)),x=M+212,w=W-M-x,li=l.A.reduce((s,a)=>s+coupe(a,N,10,w).length,0),[mL,mH]=dosDim(m),e=Math.min(ech,80/mL,96/mH),vw=mL*e,vh=mH*e,h=Math.max(vis?vh+44:104,48+li*13.8+coupe(`${i+1} · ${l.t}`,B,14,w-72).length*19);if(y-h<70)tete();
      if(vis){const yb=y-22-vh,x1=M+16,x2=M+16+vw+(80-vw)/2+18,xi=Math.max(x1+vw+16,x2);pg.drawImage(await doc.embedJpg(await dosJpg(dosVisuel(m,f,Math.min(.45,900/Math.max(mL,mH))),1000,.9)),{x:x1,y:yb,width:vw,height:vh});
        const k=Math.min(110/mL,146/mH),ww=mL*k,hh=mH*k,sv=fiDessin({...m,L:String(mL),H:String(mH)}).replace(/<text[\s\S]*?<\/text>/,"").replace('viewBox="0 0 150 190"',`viewBox="${75-ww/2-1.5} ${86-hh/2-1.5} ${ww+3} ${hh+3}"`).replace("rx=\"12\"","");pg.drawImage(await doc.embedPng(await dosPng(sv,Math.round(vw*5),Math.round(vh*5))),{x:xi,y:yb,width:vw,height:vh});
        const tr=(a,b,c,d)=>pg.drawLine({start:{x:a,y:b},end:{x:c,y:d},thickness:.6,color:GRI}),ce=(s,cx,yy)=>pg.drawText(s,{x:cx-N.widthOfTextAtSize(s,7.5)/2,y:yy,size:7.5,font:N,color:GRI});
        ce("Vue de dehors",x1+vw/2,y-14);ce("Vue de dedans",xi+vw/2,y-14);for(const a of[x1,xi]){tr(a,yb-6,a+vw,yb-6);tr(a,yb-9,a,yb-3);tr(a+vw,yb-9,a+vw,yb-3);ce(fiNb(m.L)?String(mL):"à préciser",a+vw/2,yb-16)}
        tr(M+10,yb,M+10,yb+vh);tr(M+7,yb,M+13,yb);tr(M+7,yb+vh,M+13,yb+vh);const s=fiNb(m.H)?String(mH):"à préciser";pg.drawText(s,{x:M+7,y:yb+vh/2-N.widthOfTextAtSize(s,7.5)/2,size:7.5,font:N,color:GRI,rotate:PDFLib.degrees(90)})}
      else pg.drawRectangle({x:M,y:y-96,width:84,height:92,color:FON});
      let yy=T(pg,`${i+1} · ${l.t}`,x,y-3,{b:1,t:14,c:MAR,w:w-72,max:2});T(pg,"Quantité : "+l.q,W-M,y-4,{b:1,t:10.5,d:1,w:80,max:1});yy=T(pg,l.type+(l.fac?" · "+l.fac.toLowerCase():""),x,yy-1,{b:1,t:10.5,w,max:2});yy=T(pg,l.dim,x,yy,{b:1,t:10.5,w,max:1})-3;for(const a of l.A)yy=T(pg,a,x,yy,{t:10,w,i:13.8});
      y=Math.min(y-h,yy-4)-6;pg.drawLine({start:{x:M,y:y+2},end:{x:W-M,y:y+2},thickness:.7,color:FIL});y-=2}
    const nb=f.m.reduce((s,m)=>s+(fiNb(m.q)||1),0);if(y>95)T(pg,`${nb} élément${nb>1?"s":""} au total`,W-M,y-4,{b:1,t:11.5,c:MAR,d:1,w:250})}
  // 5 · le chantier
  {let y;[pg,y]=page("Votre chantier, du métré à la réception");y-=6;[["Le métré définitif","Notre conducteur de travaux reprend toutes les cotes avant la commande."],["La fabrication","Nous contrôlons la confirmation du fabricant, ligne par ligne, avant de lancer."],["La protection de votre maison","Sols, meubles et passages sont protégés avant de commencer."],["La pose","Nos poseurs avancent une ouverture après l'autre."],["L'étanchéité et les finitions","Joints entre le cadre et le mur, habillages, réglages et essais."],["La réception","Nous faisons le tour avec vous et vérifions chaque menuiserie."]].forEach(([a,b],i)=>{pg.drawCircle({x:M+17,y:y-20,size:17,color:MAR});const n=String(i+1);pg.drawText(n,{x:M+17-B.widthOfTextAtSize(n,15)/2,y:y-25,size:15,font:B,color:rgb(1,1,1)});T(pg,a,M+50,y-2,{b:1,t:14.5});T(pg,b,M+50,y-22,{t:12,w:W-2*M-50});y-=60;pg.drawLine({start:{x:M,y:y+6},end:{x:W-M,y:y+6},thickness:.7,color:FIL})});
    y-=16;pg.drawRectangle({x:M,y:y-92,width:W-2*M,height:92,color:FON});T(pg,"Une question ?",M+18,y-12,{b:1,t:15,c:MAR});T(pg,[((window.mgdsProfil||{}).nom||"")+", votre interlocuteur chez MGDS Menuiserie","02 38 56 24 82 · contact@mgds.fr","Showroom : rue des Balletières, P.A. Les Montées, 45100 Orléans"].join("\n").replace(/^, v/,"V"),M+18,y-34,{t:11.5,w:W-2*M-36,i:17})}
  // 6 · devis validé dans l'appli, sinon devis Prodevis joint, tel quel
  if(dv){const s=await PDFDocument.load(dv.b,{ignoreEncryption:true});(await doc.copyPages(s,s.getPageIndices())).forEach(z=>doc.addPage(z))}
  // le devis de l'appli porte déjà ses fiches produits ; un devis Prodevis, non
  if(!(dv&&dv.num))await chpAjoute(doc,f.m.filter(chpSuite).map(m=>({m,g:m.gam||gam||"",r:String(f.m.indexOf(m)+1)})),f.g);
  doc.setTitle("Dossier "+pr(d.client||""));doc.setAuthor("MGDS Menuiserie");doc.setLanguage("fr-FR");return doc.save()}
window.dosPdf=dosPdf;
