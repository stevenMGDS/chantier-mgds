// Chiffrage : volets et stores de la fiche de rendez-vous (Steven, 31/12/2026 : une seule fiche par affaire).
// Un volet ou un store vendu seul est une ligne de la fiche (m.type "Autre", m.el, choix dans m.p). Posé avec une fenêtre neuve, ses
// choix sont faits une fois pour la maison (f.vo[produit]). Les choix portent les mots du métré (metre.js, FAM.occ) : rien n'est ressaisi.
const VO_COL=["Blanc","Gris 7016","Noir","Bois","Autre"],VO_MAN=["man","Manœuvre",["Solaire","Filaire","Radio","Manuelle"],{r:1,s:1}];
// [clé, libellé, choix, {r obligatoire, s seulement pour un produit vendu seul, w condition, mt case du métré, m traduction}]
const VO={
 "Volet roulant":{four:()=>"SPPF ou Flip",ch:[
  ["vt","Type de volet",["Rénovation","Traditionnel","Bloc-baie","Coffre à enduire","Motoriser l'existant"],{r:1,mt:"Type de volet roulant",m:{"Rénovation":"Rénovation (coffre extérieur)","Traditionnel":"Traditionnel (coffre intérieur)","Bloc-baie":"Bloc-baie (sur la menuiserie)","Coffre à enduire":"Coffre à enduire (Termo, Rapido)","Motoriser l'existant":"Kit motorisation sur VR existant"}}],
  ["co","Coffre posé",["En façade","En tableau"],{w:p=>p.vt==="Rénovation",mt:"Position du coffre"}],
  ["ci","Coloris du volet",VO_COL,{r:1,w:p=>p.vt!=="Motoriser l'existant",mt:"Coloris du tablier"}],
  ["la","Lames",["Alu","PVC"],{r:1,w:p=>p.vt!=="Motoriser l'existant",mt:"Lames",m:{Alu:""}}],VO_MAN,
  ["dep","À déposer",["Rien","Ancien volet roulant","Volets battants","Persiennes"],{s:1,w:p=>p.vt!=="Motoriser l'existant"}]]},
 "Volets battants":{four:p=>p.ma==="Bois"?"GPF ou Thiebault":p.ma==="Alu"?"Thiebault":"",ch:[
  ["ma","Matière",["Alu","Bois","PVC"],{r:1,mt:"Matière"}],["nv","Vantaux",["1","2","3","4"],{r:1,s:1,mt:"Vantaux"}],
  ["mo","Modèle",["Plein (barres et écharpe)","Plein sans écharpe","Persienné","Cadre + panneau"],{r:1,mt:"Modèle"}],
  ["ci","Coloris du volet",VO_COL,{r:1,mt:"Coloris du volet (RAL)"}],["cq","Coloris des pentures et de l'espagnolette",["Comme le volet","Noir","Autre"],{mt:"Coloris quincaillerie (pentures, espagnolette)"}],
  ["go","Gonds",["Gonds existants conservés","Gonds neufs"],{r:1,mt:"Gonds",m:{"Gonds neufs":""}}],["dep","À déposer",["Rien","Volets battants","Persiennes"],{s:1}]]},
 "BSO":{four:()=>"Warema",ch:[
  ["ci","Coloris des lames et coulisses",VO_COL,{r:1,mt:"Coloris lames et coulisses"}],["la","Lames",["C80","Z90","S90"],{mt:"Lames BSO"}],["gu","Guidage",["Coulisses","Câbles"],{mt:"Guidage"}],VO_MAN,
  ["dep","À déposer",["Rien","Ancien volet roulant","Volets battants"],{s:1}]]},
 "Store zip":{four:()=>"Roma",ch:[
  ["to","Toile",["Screen","Soltis","Opaque / occultante"],{r:1,mt:"Toile"}],["ct","Coloris de la toile",["Blanc","Gris","Noir","Autre"],{r:1,mt:"Coloris de la toile"}],["ci","Coloris du coffre et des coulisses",VO_COL,{r:1,mt:"Coloris coffre et coulisses du store"}],
  ["po","Pose du store",["En tableau","En façade","Sous linteau","Au plafond"],{mt:"Pose"}],VO_MAN,["dep","À déposer",["Rien","Ancien volet roulant","Volets battants"],{s:1}]]},
 "Store de verrière":{four:()=>"Warema",ch:[
  ["pv","Pose du store",["Extérieure","Intérieure"],{r:1,mt:"Pose du store de verrière"}],["ct","Coloris de la toile",["Blanc","Gris","Noir","Autre"],{r:1,mt:"Coloris de la toile"}],
  ["ci","Coloris de l'armature",VO_COL,{r:1,mt:"Coloris de l'armature"}],VO_MAN]},
 "Store banne":{four:()=>"Warema",ch:[
  ["ty","Type de store",["Coffre intégral","Semi-coffre","Monobloc"],{r:1,mt:"Type de store"}],["su","Support",["Mur","Plafond","Chevrons","Sous-face"],{mt:"Support"}],["ct","Coloris de la toile",["Uni","Rayé","Autre"],{mt:"Coloris de la toile",m:{Uni:"",Rayé:""}}],
  ["ci","Coloris de l'armature",VO_COL,{r:1,mt:"Coloris de l'armature"}],["lb","Lambrequin",["Non","Fixe","Enroulable"],{mt:"Lambrequin"}],VO_MAN]}};
// stores posés à plat ou en pente : largeur × avancée (ou longueur dans la pente), pas de tableau
const voPlat=el=>/banne|verrière/.test(el||""),voH=el=>/verrière/.test(el||"")?"longueur dans la pente":"avancée";
const VO_N=Object.keys(VO),VO_MT={"Volets battants":"Volet battant","Store zip":"Store zip / screen"};
// occultation d'une fenêtre (page Général) -> produit
const VO_OCC={"Volet roulant":"Volet roulant","BSO":"BSO","Store zip":"Store zip","Battants":"Volets battants"};
const fiOcc=m=>!!(m&&m.type==="Autre"&&VO[m.el]);
const fiVs=m=>!!m&&m.type==="Autre"&&(!!m.vs&&!m.el||fiOcc(m));
const voCh=(el,p,seul)=>VO[el].ch.filter(c=>(seul||!(c[3]||{}).s)&&(!(c[3]||{}).w||c[3].w(p||{})));
const voMq=(el,p,seul)=>voCh(el,p,seul).filter(c=>(c[3]||{}).r&&(!(p||{})[c[0]]||(p||{})[c[0]]==="Autre")).map(c=>c[0]);
const voElec=m=>m.el!=="Volets battants"&&!!(m.p||{}).man;
// produits qui accompagnent les fenêtres de la fiche, avec les menuiseries concernées
const voMaison=f=>[...new Set([VO_OCC[f.g.occ],...f.m.filter(m=>m.type!=="Autre").map(m=>VO_OCC[fiVal(f,m,"occ")])])].filter(Boolean);
const voManq=f=>voMaison(f).flatMap(el=>voMq(el,(f.vo||{})[el]).map(k=>[el+"."+k,el.toLowerCase()+" : "+voCh(el,{}).concat(VO[el].ch).find(c=>c[0]===k)[1].toLowerCase()]));
const VO_LAB=Object.fromEntries(VO_N.flatMap(el=>VO[el].ch.map(c=>["p."+c[0],c[1].toLowerCase()])));VO_LAB["p.ci"]="coloris";VO_LAB["p.la"]="lames";VO_LAB["p.man"]="manœuvre";
// ce que le client lit (devis, dossier) et ce que l'équipe lit (liste) : une phrase par idée, sans fournisseur
function voTxt(el,p,seul,cm){p=p||{};const v=k=>p[k]&&p[k]!=="Autre"?String(p[k]):"",b=s=>s.charAt(0).toLowerCase()+s.slice(1),A=[],add=(...x)=>{const y=x.filter(Boolean).join(", ");if(y)A.push(y)},c=v("ci")&&(/^\d{4}$/.test(v("ci"))?"RAL "+v("ci"):b(v("ci"))),cx=k=>/^\d{4}$/.test(v(k))?"RAL "+v(k):b(v(k));
  if(el==="Volet roulant"){add(p.vt==="Motoriser l'existant"?"motorisation du volet roulant existant":p.vt==="Rénovation"?"pose rénovation, coffre "+(v("co")?b(v("co")):"extérieur"):p.vt==="Traditionnel"?"traditionnel, coffre intérieur":p.vt==="Bloc-baie"?"bloc-baie, coffre sur la menuiserie":p.vt==="Coffre à enduire"?"coffre à enduire":"",v("la")&&p.vt!=="Motoriser l'existant"&&"lames "+(p.la==="PVC"?"PVC":"alu"),p.vt!=="Motoriser l'existant"&&c&&"coloris "+c)}
  if(el==="Volets battants"){add(v("ma")&&(p.ma==="PVC"?"en PVC":p.ma==="Alu"?"en aluminium":"en bois"),seul&&v("nv")&&v("nv")+(p.nv>1?" vantaux":" vantail"),v("mo")&&b(v("mo")));add(c&&"coloris "+c,v("cq")&&"pentures et espagnolette "+(p.cq==="Comme le volet"?"du même coloris":"coloris "+cx("cq")));add(p.go&&b(p.go))}
  if(el==="BSO")add("brise-soleil orientable",v("la")&&"lames "+v("la"),v("gu")&&"guidage par "+b(v("gu")),c&&"coloris "+c);
  if(el==="Store zip"){add(v("to")&&"toile "+(p.to==="Opaque / occultante"?"occultante":p.to)+(v("ct")?" coloris "+cx("ct"):""),c&&"coffre et coulisses coloris "+c);add(v("po")&&"pose "+b(v("po")))}
  if(el==="Store de verrière")add(v("pv")&&"pose "+b(v("pv")),v("ct")&&"toile coloris "+cx("ct"),c&&"armature coloris "+c);
  if(el==="Store banne")add(v("ty")&&b(v("ty")),v("ct")&&"toile "+(p.ct==="Rayé"?"rayée":p.ct==="Uni"?"unie":cx("ct")),c&&"armature coloris "+c,p.lb&&p.lb!=="Non"&&"lambrequin "+b(p.lb));
  if(seul){if(el!=="Volets battants")add(v("man")&&"manœuvre "+{Solaire:"solaire",Filaire:"filaire",Radio:"radio",Manuelle:"manuelle"}[p.man]+(cm?", à "+cm.toLowerCase():""));if(p.dep&&p.dep!=="Rien")add("dépose : "+b(p.dep))}
  return A}
// valeurs pour le métré ; une valeur ambiguë n'est pas devinée, elle se lit dans « Vendu au client »
function voMt(el,p,seul,put){voCh(el,p,seul).forEach(([k,,,o])=>{let v=(p||{})[k];if(!v||v==="Autre"||!(o||{}).mt)return;if(o.m&&v in o.m)v=o.m[v];if(k==="nv")v=+v;if(k==="cq"&&v==="Comme le volet")v=p.ci&&p.ci!=="Autre"?p.ci:"";put(o.mt,v)});
  if(p&&p.dep)put("Dépose",[p.dep])}

// ----- saisie : les mêmes boutons que le reste de la fiche -----
const voHtml=(el,p,pre,seul,mq)=>`<div class="fi2">${voCh(el,p,seul).map(([k,l,o])=>{const v=(p||{})[k]||"",aut=v&&!o.includes(v)||v==="Autre";if(!seul)o=o.filter(x=>x!=="Motoriser l'existant");return`<div class="fig ${mq&&mq.includes(k)?"vomq":""}" role="group" aria-label="${esc(l)}"><b>${esc(l)}</b><div class="fich">${o.map(x=>fiPuce(pre+k,x,x==="Autre"?aut:v===x)).join("")}</div>${aut?`<input type="text" id="fi-${esc(pre+k)}" aria-label="${esc(l)}, à écrire" data-fik="${esc(pre+k)}" value="${esc(v==="Autre"?"":v)}" placeholder="Écrire le coloris (RAL, référence…)" ${chfW()}>`:""}</div>`}).join("")}</div>`;
document.head.insertAdjacentHTML("beforeend",`<style>.vomq{background:rgba(224,138,82,.16);border-radius:10px;padding:8px 10px;margin:-8px -10px}</style>`);
// page Général : volets et stores des fenêtres, choisis une fois
const voGeneral=f=>voMaison(f).map(el=>`<section class="fib"><h3>${el==="BSO"?"BSO":esc(el)} des fenêtres</h3><p class="sub">Choisi une fois, repris sur le devis, le métré et la commande.</p>${voHtml(el,(f.vo||{})[el],"vo."+el+".",false,voMq(el,(f.vo||{})[el]))}</section>`).join("");
// un deuxième volet du même produit reprend les choix du premier (coloris, modèle…), pas le côté de manœuvre
function voReprend(f,m){if(!fiOcc(m)){delete m.p;return}const s=[...f.m].reverse().find(x=>x!==m&&x.el===m.el&&x.p&&Object.keys(x.p).length),a=(s&&s.p)||(f.vo||{})[m.el]||{},p={};VO[m.el].ch.forEach(([k])=>{if(a[k])p[k]=a[k]});if(!p.man&&m.el!=="Volets battants"&&f.g.man)p.man=f.g.man;m.p=p;delete m.vs}

// ----- dictée : ce qui concerne un volet ou un store -----
const VO_RE=[["Volets battants",/\bvolets? battants?\b/],["Volet roulant",/\bvolets? roulants?\b/],["BSO",/\bbso\b|\bbrises?[- ]soleils?(?: orientables?)?\b/],["Store de verrière",/\bstores? (?:exterieurs? |interieurs? )?(?:de |pour |sur )?(?:la |une )?(?:verrieres?|toitures?)\b/],["Store banne",/\bstores? bannes?\b/],["Store zip",/\bstores? (?:zip|screen)s?\b/]];
function voLit(el,pr,q,p,N,mm,TE,tei){const c=(k,mot)=>pr(new RegExp("\\b"+mot+"(?: (?:en|coloris|couleur|de couleur|sont en))? "+TE+"\\b"),r=>{q[k]=tei(r[r.length-1])}),un={un:1,une:1,deux:2,trois:3,quatre:4};
  const man=()=>{pr(/\b(?:motorisation |moteur |commande |manoeuvre )?solaires?\b/,()=>{q.man="Solaire"})||pr(/\b(?:moteur |commande |electrique )?filaires?\b/,()=>{q.man="Filaire"})||pr(/\b(?:moteur |commande |electrique )?radio\b|\btelecommandes?\b/,()=>{q.man="Radio"})||pr(/\b(?:manuel|manuelle|a manivelle|manivelle|treuil|a sangle)\b/,()=>{q.man="Manuelle"})};
  if(el!=="Volets battants")man();
  if(el==="Volet roulant"){q.vt||pr(/\bbloc[- ]baies?\b/,()=>{q.vt="Bloc-baie"})||pr(/\b(?:coffre )?a enduire\b/,()=>{q.vt="Coffre à enduire"})||pr(/\b(?:pose |en |coffre )*(?:renovation|reno)\b/,()=>{q.vt="Rénovation"})||pr(/\btraditionnels?\b|\bcoffre (?:tunnel|interieur)\b/,()=>{q.vt="Traditionnel"});
    pr(/\b(?:coffre |pose )?en facade\b(?! (?:rue|jardin))/,()=>{q.co="En façade"})||pr(/\b(?:coffre |pose )?(?:en|dans le) tableau\b/,()=>{q.co="En tableau"});pr(/\b(?:lames?|tablier)?(?: en)? ?\b(alu(?:minium)?|pvc)\b/,r=>{q.la=r[1]==="pvc"?"PVC":"Alu"})}
  if(el==="Volets battants"){pr(/\b(?:en )?(alu(?:minium)?|pvc|(?<!ton )bois)\b/,r=>{q.ma=r[1]==="pvc"?"PVC":r[1]==="bois"?"Bois":"Alu"});pr(/\b(un|deux|trois|quatre|[1-4]) (?:vantail|vantaux|battants?)\b/,r=>{q.nv=String(un[r[1]]||r[1])});
    pr(/\bsans echarpes?\b/,()=>{q.mo="Plein sans écharpe"})||pr(/\b(?:a |avec )?(?:barres?(?: et| ,)? )?echarpes?\b/,()=>{q.mo="Plein (barres et écharpe)"})||pr(/\bpersienne?e?s?\b/,()=>{q.mo="Persienné"})||pr(/\bcadres?(?: (?:et|plus|\+) panneaux?)?\b/,()=>{q.mo="Cadre + panneau"});
    pr(/\b(?:on )?(?:garde(?:r)?|conserve(?:r)?|reutilise(?:r)?) (?:les |ses )?gonds(?: existants)?\b|\bgonds (?:existants )?(?:conserves|gardes)\b|\bgonds existants\b/,()=>{q.go="Gonds existants conservés"})||pr(/\bgonds neufs\b/,()=>{q.go="Gonds neufs"});c("cq","(?:pentures?|quincaillerie|ferrures?|espagnolettes?)(?: et (?:l')?(?:pentures?|quincaillerie|ferrures?|espagnolettes?))?")}
  if(el==="BSO"){pr(/\b(?:lames? )?([czs]) ?(80|90)\b/,r=>{const x=(r[1]+r[2]).toUpperCase();if(/C80|Z90|S90/.test(x))q.la=x;else return false});pr(/\b(?:guidage )?(?:par |sur |a )?cables?\b/,()=>{q.gu="Câbles"})||pr(/\b(?:guidage )?(?:par |sur |avec )?coulisses?\b/,()=>{q.gu="Coulisses"})}
  if(el==="Store zip"){pr(/\b(?:toile )?(screen|soltis|opaque|occultante?)\b/,r=>{q.to=r[1]==="screen"?"Screen":r[1]==="soltis"?"Soltis":"Opaque / occultante"});pr(/\b(?:pose )?en facade\b(?! (?:rue|jardin))/,()=>{q.po="En façade"})||pr(/\b(?:pose )?(?:en|dans le) tableau\b/,()=>{q.po="En tableau"})||pr(/\b(?:pose )?sous linteau\b/,()=>{q.po="Sous linteau"})||pr(/\b(?:pose )?au plafond\b/,()=>{q.po="Au plafond"})}
  if(el==="Store de verrière"){pr(/\b(?:pose )?(?:a l')?exterieure?\b/,()=>{q.pv="Extérieure"})||pr(/\b(?:pose )?(?:a l')?interieure?\b/,()=>{q.pv="Intérieure"});pr(new RegExp("\\b(?:longueur|rampant|pente)(?: dans la pente)?(?: de| a)? "+N),r=>{p.H=String(mm(r[1],r[2],r[3]))})}
  if(el==="Store banne"){pr(/\b(?:avec )?(?:semi|demi)[- ]coffre\b/,()=>{q.ty="Semi-coffre"})||pr(/\bmonobloc\b/,()=>{q.ty="Monobloc"})||pr(/\bcoffre integral\b/,()=>{q.ty="Coffre intégral"});pr(new RegExp("\\bavancee?(?: de| a)? "+N),r=>{const n=+r[1].replace(/ /g,"").replace(",",".");p.H=String(mm(r[1],r[2],r[3],!r[2]&&n>=10&&n<500))});pr(/\blambrequin (enroulable|fixe)\b/,r=>{q.lb=r[1]==="fixe"?"Fixe":"Enroulable"})||pr(/\bsans lambrequin\b/,()=>{q.lb="Non"})}
  if(/^Store/.test(el)){c("ct","toile");q.ct||pr(/\btoile(?: (?:en|coloris|couleur|de couleur))? grise?\b/,()=>{q.ct="Gris"})}
  pr(new RegExp("\\b(?:(?:coloris|couleur|teinte|laquage|armature|coffre(?: et (?:les )?coulisses)?|lames?|tablier|volets?)(?: en| de couleur| coloris)? )?"+TE+"\\b"),r=>{q.ci=tei(r[1])})}

// ----- dessins à l'échelle -----
const voSvgC=(p,k,def)=>{const c=dosCoul((p||{})[k]);return c?`rgb(${c.map(Math.round).join(",")})`:def};
function voDessin(m,mano){const p=m.p||{},el=m.el,bn=voPlat(el),L=fiNb(m.L)||(bn?4000:1200),H=fiNb(m.H)||(bn?2500:1300),k=Math.min(110/L,146/H),w=L*k,h=H*k,x=75-w/2,y=86-h/2,c=voSvgC(p,"ci","#e9edf2"),B="#10407e",r=(a,b,u,v,f,s=.8)=>`<rect x="${a.toFixed(1)}" y="${b.toFixed(1)}" width="${Math.max(0,u).toFixed(1)}" height="${Math.max(0,v).toFixed(1)}" fill="${f}" stroke="${B}" stroke-width="${s}"/>`;let s="";
  if(bn){const t=voSvgC(p,"ct","#dfe6ee"),n=8;s=r(x,y,w,h,t);if(p.ct==="Rayé")for(let i=0;i<n;i+=2)s+=`<rect x="${(x+w*i/n).toFixed(1)}" y="${y.toFixed(1)}" width="${(w/n).toFixed(1)}" height="${h.toFixed(1)}" fill="#b9c6d6"/>`;s+=r(x-1,y-1,w+2,Math.max(5,200*k),c,1.2)+r(x,y+h-4,w,4,c,1)}
  else if(el==="Volets battants"){const n=+p.nv||2,z=w/n;for(let i=0;i<n;i++){const a=x+i*z;s+=r(a,y,z,h,c,1.4);if(p.mo==="Persienné"){for(let q=1;q<14;q++)s+=`<path d="M${(a+z*.16).toFixed(1)} ${(y+h*q/14).toFixed(1)}h${(z*.68).toFixed(1)}" stroke="${B}" stroke-width=".8"/>`}else if(p.mo==="Cadre + panneau")s+=r(a+z*.18,y+z*.18,z*.64,h/2-z*.27,"none")+r(a+z*.18,y+h/2+z*.09,z*.64,h/2-z*.27,"none");
      else{for(let q=1;q<5;q++)s+=`<path d="M${(a+z*q/5).toFixed(1)} ${y.toFixed(1)}v${h.toFixed(1)}" stroke="${B}" stroke-width=".5" opacity=".6"/>`;const g=i<n/2;s+=r(a,y+h*.14,z,4,c)+r(a,y+h*.82,z,4,c);if(p.mo!=="Plein sans écharpe")s+=`<path d="M${(g?a+2:a+z-2).toFixed(1)} ${(y+h*.82).toFixed(1)}L${(g?a+z-2:a+2).toFixed(1)} ${(y+h*.14+4).toFixed(1)}" stroke="${B}" stroke-width="2.4" opacity=".75"/>`}}}
  else{const cf=el==="Volet roulant"&&p.vt!=="Traditionnel"&&p.vt!=="Coffre à enduire"||el==="Store zip"?Math.min(h*.25,150*k):0,cl=Math.max(2,45*k);if(el==="Store zip")s+=r(x,y,w,h,voSvgC(p,"ct","#d5dbe3"));else{s+=r(x,y,w,h,el==="BSO"?"#f4f7fa":c);const e=Math.max(3.2,(el==="BSO"?80:45)*k),n=Math.floor((h-cf)/e);for(let q=1;q<=n;q++)s+=`<path d="M${x.toFixed(1)} ${(y+cf+q*e).toFixed(1)}h${w.toFixed(1)}" stroke="${el==="BSO"?c==="#e9edf2"?"#8fa1b6":c:B}" stroke-width="${el==="BSO"?(e*.45).toFixed(1):.5}"/>`}
    s+=r(x,y+cf,cl,h-cf,c)+r(x+w-cl,y+cf,cl,h-cf,c);if(cf)s+=r(x,y,w,cf,c,1.2);if(el==="Store zip")s+=r(x+cl,y+h-5,w-2*cl,5,c)}
  return`<svg viewBox="0 0 150 190" role="img" aria-label="Dessin : ${esc(el)}"><rect width="150" height="190" rx="12" fill="#e8eff8"/>${s}<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="none" stroke="${B}" stroke-width="2.2"/>${mano&&m.cm&&!bn?`<circle cx="${m.cm==="Gauche"?x:x+w}" cy="${y}" r="6" fill="#c96a2c"/><path d="M${m.cm==="Gauche"?x-5:x+w+5} ${y+6}v26" stroke="#c96a2c" stroke-width="2" stroke-dasharray="4 3"/>`:""}<text x="75" y="181" text-anchor="middle" font-size="14" fill="#1d2633">${bn?"Vu de dessus":"Vue intérieure"}</text></svg>`}
// même dessin pour le devis et le dossier : couleurs réelles, relief léger, vu de dehors (store banne : vu de dessus)
function voVisuel(m,w,h){const p=m.p||{},el=m.el,[L,H]=dosDim(m),c=dosToile(w,h),t=c.getContext("2d"),kx=w/L,ky=h/H,b=dosCoul(p.ci)||[205,210,214],C=(z,o=b)=>`rgb(${dosPlat(o,z).map(Math.round).join(",")})`,R=(a,d,u,v,s)=>{if(u>0&&v>0){t.fillStyle=s;t.fillRect(a*kx,d*ky,u*kx,v*ky)}},G=(vert,a,d,u,v,o=b,Z=[[0,1.14],[.2,1.02],[.8,.95],[1,.74]])=>{const g=vert?t.createLinearGradient(0,d*ky,0,(d+v)*ky):t.createLinearGradient(a*kx,0,(a+u)*kx,0);Z.forEach(([n,z])=>g.addColorStop(n,C(z,o)));R(a,d,u,v,g)};
  if(voPlat(el)){const o=dosCoul(p.ct)||[222,214,196];R(0,0,L,H,C(1,o));if(p.ct==="Rayé"){const n=Math.max(4,Math.round(L/400)*2);for(let i=0;i<n;i+=2)R(L*i/n,0,L/n,H,C(.8,o))}G(1,0,0,L,Math.min(200,H*.12));G(1,0,H-70,L,70);R(0,Math.min(200,H*.12),L,30,"rgba(0,0,0,.18)");return c}
  if(el==="Volets battants"){const n=+p.nv||2,z=L/n;R(0,0,L,H,C(1));for(let i=0;i<n;i++){const a=i*z+(i?4:0),u=z-(i?4:0)-(i<n-1?4:0),g=i<n/2;if(p.mo==="Persienné"||p.mo==="Cadre + panneau"){const e=Math.min(90,u*.18);R(a,0,u,H,C(1.02));if(p.mo==="Persienné")for(let y=e;y<H-e;y+=55)G(1,a+e,y,u-2*e,Math.min(55,H-e-y),b,[[0,1.12],[.55,.95],[.85,.62],[1,.5]]);else[[e,H/2-e*1.5],[H/2+e/2,H/2-e*1.5]].forEach(([y,v])=>{R(a+e,y,u-2*e,v,C(.7));R(a+e+8,y+8,u-2*e-16,v-16,C(1))});R(a,0,4,H,C(1.2));R(a+u-5,0,5,H,C(.7))}
      else{const f=Math.max(2,Math.round(u/110));for(let q=0;q<f;q++)G(0,a+u*q/f,0,u/f,H,b,[[0,.72],[.07,1.04],[.93,1],[1,.8]]);const barre=y=>{R(a,y+100,u,14,"rgba(0,0,0,.22)");G(1,a,y,u,100)};if(p.mo!=="Plein sans écharpe"){t.save();t.beginPath();t.rect(a*kx,0,u*kx,h);t.clip();const y1=H*.82,y0=H*.14+100,A=g?a:a+u,Z=g?a+u:a;t.fillStyle=C(1.05);t.strokeStyle=C(.66);t.lineWidth=Math.max(1,6*kx);t.beginPath();[[A,y1],[A+(g?110:-110),y1],[Z,y0+110],[Z,y0],[Z+(g?-110:110),y0],[A,y1-110]].forEach(([e,d],j)=>t[j?"lineTo":"moveTo"](e*kx,d*ky));t.closePath();t.fill();t.stroke();t.restore()}barre(H*.14);barre(H*.82)}
      const qc=dosCoul(p.cq)||(p.cq==="Comme le volet"?b:[52,54,56]);if(p.mo==="Persienné"||p.mo==="Cadre + panneau")[.16,.84].forEach(y=>G(1,g?a:a+u*.45,H*y-18,u*.55,36,qc));else[.14,.82].forEach(y=>G(1,g?a:a+u*.35,H*y+32,u*.65,36,qc));if(i<n-1)R(a+u,0,8,H,"rgba(8,10,12,.75)")}return c}
  const cf=el==="Volet roulant"&&p.vt!=="Traditionnel"&&p.vt!=="Coffre à enduire"||el==="Store zip"?Math.min(150,H*.25):0,cl=45;
  if(el==="Store zip")R(0,0,L,H,C(1,dosCoul(p.ct)||[176,180,182]));else if(el==="BSO"){R(0,0,L,H,"#c6d7e2");for(let y=cf;y<H;y+=80)G(1,0,y,L,Math.min(46,H-y),b,[[0,1.2],[.5,1],[1,.7]])}else for(let y=cf;y<H;y+=45)G(1,0,y,L,Math.min(45,H-y),b,[[0,.7],[.14,1.12],[.6,1],[1,.86]]);
  if(!cf)R(0,0,L,40,"rgba(0,0,0,.3)");for(const a of[0,L-cl])G(0,a,cf,cl,H-cf);if(el!=="BSO")G(1,cl,H-60,L-2*cl,60);if(cf){R(cl,cf,L-2*cl,28,"rgba(0,0,0,.28)");G(1,0,0,L,cf)}return c}
