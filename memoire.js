// Mémoire de l'appareil (Steven, 24/12/2026 : « trouver des économies de manière à rester dans la partie gratuite de Supabase »).
// - Chantiers : gardés sur l'appareil avec leur numéro de version. À l'ouverture et à chaque retour dans l'appli, on demande
//   seulement la liste des versions (3 Ko), puis les chantiers qui ont changé. Rien n'est affiché avant cette vérification :
//   on ne travaille donc jamais sur une copie ancienne. Avant : 67 chantiers complets (615 Ko) à chaque retour.
// - Photos : une miniature (environ 20 Ko) est envoyée à côté de chaque photo ; les galeries affichent la miniature.
// - Tout est vidé à la déconnexion ou si une autre personne se connecte sur l'appareil.
window.mgdsMem=(()=>{
const NOM="mgds-memoire",MEDIA="mgds-media-v1",MINI=".m.jpg";
let dbp=null;
const base=()=>dbp||(dbp=new Promise((ok,ko)=>{const r=indexedDB.open(NOM,1);r.onupgradeneeded=()=>r.result.createObjectStore("t");r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)}));
// deux secondes au plus : sur certains iPhone la mémoire du navigateur ne répond pas ; l'appli relit alors tout, comme avant
const op=(mode,f)=>Promise.race([faire(mode,f),new Promise((_,ko)=>setTimeout(()=>ko(new Error("lent")),2000))]);
const faire=async(mode,f)=>{const d=await base();return new Promise((ok,ko)=>{const t=d.transaction("t",mode),r=f(t.objectStore("t"));t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>ko(t.error)})};
const lit=async k=>{try{return await op("readonly",s=>s.get(k))}catch(_){return null}};
const ecrit=async(k,v)=>{try{await op("readwrite",s=>s.put(v,k))}catch(_){}};
async function vide(){clearTimeout(minuteur);uid=null;try{await op("readwrite",s=>s.clear())}catch(_){}try{await caches.delete(MEDIA)}catch(_){}}
let uid=null,minuteur=0;
// à appeler une fois la personne connue
async function pour(id){const a=await lit("uid");if(a&&a!==id)await vide();uid=id;if(a!==id)await ecrit("uid",id)}

const ms=t=>Date.parse(t)||0;
// lignes d'une table à versions (id, data, version, maj_le), en mémoire : id -> {v, m, t (texte), o (objet affiché)}
function table(sb,nom){
  const L=new Map();let lue=false;
  const garde=()=>{if(!uid)return;clearTimeout(minuteur);const u=uid;minuteur=setTimeout(()=>{if(uid===u)ecrit(nom,{uid:u,rows:[...L].map(([id,x])=>[id,x.v,x.m,x.t])})},1500)};
  function pose(r){const a=L.get(r.id),m=ms(r.maj_le);if(a&&(a.m>m||(a.m===m&&a.v>r.version)))return false; // une lecture en retard ne remplace pas une plus récente
    L.set(r.id,{v:r.version,m,t:JSON.stringify(r.data??{}),o:null});return true}
  return{
    // met à jour depuis la base ; ne télécharge que ce qui a changé
    async lire(){
      if(!lue){lue=true;const c=uid&&await lit(nom);if(c&&c.uid===uid)for(const[id,v,m,t]of c.rows)if(!L.has(id))L.set(id,{v,m,t,o:null})}
      let change=false;
      if(!L.size){const{data,error}=await sb.from(nom).select("id,data,version,maj_le");if(error)throw error;data.forEach(pose);change=true}
      else{
        const{data:V,error}=await sb.from(nom).select("id,version,maj_le");if(error)throw error;
        const vus=new Set(V.map(r=>r.id));for(const id of[...L.keys()])if(!vus.has(id)){L.delete(id);change=true}
        const dem=V.filter(r=>{const a=L.get(r.id);return!a||a.v!==r.version||a.m!==ms(r.maj_le)}).map(r=>r.id);
        for(let i=0;i<dem.length;i+=40){const{data,error:e}=await sb.from(nom).select("id,data,version,maj_le").in("id",dem.slice(i,i+40));if(e)throw e;data.forEach(r=>{L.delete(r.id);pose(r)});change=true}
      }
      if(change)garde();
      return change},
    // changement reçu en direct ; renvoie false si la ligne est incomplète (trop lourde pour le direct) : il faut alors relire
    direct(p){if(p.eventType==="DELETE"){L.delete(p.old.id);garde();return true}
      if(!p.new||p.new.data===undefined||p.new.data===null)return false;pose(p.new);garde();return true},
    // neuf=true : objets relus depuis le texte (efface une modification locale restée à l'écran sans être enregistrée)
    rows(neuf){return[...L].map(([id,x])=>[id,!neuf&&x.o||(x.o=JSON.parse(x.t))])}
  }}

// ---------- photos ----------
async function reduit(b,max,q){const u=URL.createObjectURL(b);try{const im=new Image();im.src=u;await im.decode();
  const k=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement("canvas");c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);
  c.getContext("2d").drawImage(im,0,0,c.width,c.height);const o=await new Promise(r=>c.toBlob(r,"image/jpeg",q));c.width=0;return o}finally{URL.revokeObjectURL(u)}}
// envoie la photo puis sa miniature ; la miniature est facultative : si elle échoue, la galerie montre la photo entière
async function photoEnvoie(sb,chemin,b){
  const r=await sb.storage.from("photos").upload(chemin,b,{contentType:"image/jpeg",upsert:false,cacheControl:"31536000"});if(r.error)return r;
  try{const m=await reduit(b,360,.6);if(m)await sb.storage.from("photos").upload(chemin+MINI,m,{contentType:"image/jpeg",upsert:false,cacheControl:"31536000"})}catch(_){}
  return r}
const photoSuppr=(sb,chemin)=>sb.storage.from("photos").remove([chemin,chemin+MINI]);
// adresses des photos : u = photo entière, m = miniature (ou la photo entière si elle n'en a pas)
async function photoUrls(sb,chemins){const C=[...new Set((chemins||[]).filter(Boolean))],u={},m={};if(!C.length)return{u,m};
  const{data}=await sb.storage.from("photos").createSignedUrls(C.flatMap(c=>[c,c+MINI]),3600);const S=new Map((data||[]).filter(x=>x.signedUrl).map(x=>[x.path,x.signedUrl]));
  for(const c of C){if(S.has(c)){u[c]=S.get(c);m[c]=S.get(c+MINI)||S.get(c)}}return{u,m}}
// signature dessinée au doigt : 460 points et 4 niveaux de trait (au lieu de 256) : quelques Ko au lieu de 30 à 70, même rendu dans le PV
function signature(cv,max=460){const c=document.createElement("canvas"),k=Math.min(1,max/cv.width);c.width=Math.round(cv.width*k);c.height=Math.round(cv.height*k);
  const x=c.getContext("2d");x.imageSmoothingQuality="high";x.drawImage(cv,0,0,c.width,c.height);
  const I=x.getImageData(0,0,c.width,c.height),d=I.data;let m=-1,r=0,g=0,b=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>m){m=d[i+3];r=d[i];g=d[i+1];b=d[i+2]}
  for(let i=0;i<d.length;i+=4){const a=Math.round(d[i+3]/85)*85;d[i]=a?r:0;d[i+1]=a?g:0;d[i+2]=a?b:0;d[i+3]=a}
  x.putImageData(I,0,0);return c.toDataURL("image/png")}
return{pour,vide,table,photoEnvoie,photoSuppr,photoUrls,signature,_lit:lit};
})();
