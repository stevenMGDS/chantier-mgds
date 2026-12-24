// Recherche partout (Steven, 24/12/2026 : outils « mieux connectés ») : un seul champ sur l'Accueil retrouve un client dans les
// chantiers, les devis en attente, les commandes atelier et les SAV, et ouvre la bonne fiche. Utilise seulement ce qui est déjà
// chargé dans l'appli : aucun téléchargement. Aucun montant affiché.
(()=>{
const box=document.getElementById("rch");if(!box)return;
const sa=s=>String(s??"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase(),chiffres=s=>String(s??"").replace(/\D/g,"");
const visible=id=>{const e=document.getElementById(id);return!!e&&!e.hidden};
const nomCh=id=>{const j=jobs.get(id);return j?j.client||id:""};
function trouve(q){
  const mots=sa(q).split(/\s+/).filter(Boolean),num=/^[\d\s.+]{6,}$/.test(q)?chiffres(q):"";if(!mots.length)return[];
  const ok=(...t)=>{const x=sa(t.filter(Boolean).join(" "));return mots.every(m=>x.includes(m))},R=[];
  for(const[id,j]of jobs)if(ok(j.client,j.clientNom,id,j.ville,j.adresse)||(num&&chiffres(j.tel).includes(num)))
    R.push({k:"Chantier",n:j.client||id,s:[j.ville,done(j)?"terminé":j.bloque?"bloqué : "+j.bloque:poseRef(j)?"pose le "+fr(poseRef(j)):"en cours"],go:()=>mgdsOuvrir(id),f:done(j)?1:0});
  if(visible("tabChf")&&window.chfOuvrir)for(const[id,d]of PLN.devis||[])if(ok(d.client,d.chantier,nomCh(d.chantier)))
    R.push({k:"Devis",n:d.client||id,s:[d.chantier,{attente:"en attente",signe:"signé",perdu:"perdu"}[d.etat]||d.etat],go:()=>chfOuvrir(id),f:d.etat==="attente"?0:1});
  if(visible("tabAtl")&&atl.ok)for(const[id,a]of atl.rows){const n=a.client||nomCh(a.chantier);if(ok(n,id,a.objet,a.devis,a.arcRef))
    R.push({k:"Atelier",n:n||id,s:[id,a.objet,atlDone(a)?"terminée":a.bloque?"bloquée : "+a.bloque:""],go:()=>{showTab("atelier");atlOpen(id)},f:atlDone(a)?1:0})}
  if(visible("tabSav")&&window.savTous)for(const[id,s]of savTous())if(ok(s.client,id,s.ville,nomCh(s.chantier))||(num&&chiffres(s.tel).includes(num)))
    R.push({k:"SAV",n:s.client||nomCh(s.chantier)||id,s:[id,s.ville],go:()=>savOuvrir(id),f:0});
  return R.sort((a,b)=>a.f-b.f||a.n.localeCompare(b.n,"fr"))}
box.innerHTML=`<label class="rchl" for="rchq">Rechercher un client partout</label><input type="search" id="rchq" autocomplete="off" placeholder="Nom, ville, n° de devis ou téléphone"><div id="rchr" role="status"></div>`;
const inp=document.getElementById("rchq"),out=document.getElementById("rchr");let L=[];
function dessine(){const q=inp.value.trim();if(q.length<2){out.innerHTML="";L=[];return}
  L=trouve(q);const vus=L.slice(0,20);
  out.innerHTML=vus.length?`<ul>${vus.map((r,i)=>`<li><button type="button" data-rch="${i}"><span class="rchk">${r.k}</span><span class="rchn"><b>${esc(r.n)}</b><small>${esc(r.s.filter(Boolean).join(" · "))}</small></span></button></li>`).join("")}</ul>${L.length>20?`<p class="sub">${L.length-20} autres : précisez la recherche.</p>`:""}`:`<p class="sub">Rien trouvé pour « ${esc(q)} ».</p>`}
let t=0;inp.addEventListener("input",()=>{clearTimeout(t);t=setTimeout(dessine,120)});
inp.addEventListener("keydown",e=>{if(e.key==="Enter"){clearTimeout(t);dessine();if(L.length===1)L[0].go()}});
out.addEventListener("click",e=>{const b=e.target.closest("[data-rch]");if(b)L[+b.dataset.rch].go()});
})();
