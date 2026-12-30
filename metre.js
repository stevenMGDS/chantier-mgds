// ---------- Métré sur tablette (essai, Steven 20/11/2026) ----------
// Fiche « Métré » en HTML, pensée pour la tablette de Yannick : un produit par fiche, adaptée à sa famille
// (fenêtres, porte d'entrée, porte de garage, occultation, portail, véranda), habillages en lignes (plats, cornières,
// coloris), étanchéité et consommables repris du système existant, coupes de principe où les habillages se dessinent,
// croquis quadrillé, le tout annotable au doigt ou au stylet. Le coulissant minimaliste gardu contrôle support.
// Les données sont rangées dans la fiche du chantier, dans un document « Métré » (docs[].mt) : le profil terrain
// (Yannick, Stéphanie) peut l'écrire sans nouvelle règle dans la base. Le métré PDF existant reste disponible.
(()=>{
const $m=id=>document.getElementById(id);
const C=(l,o,x={})=>({l,t:"c",o,...x}),M=(l,x={})=>({l,t:"mm",...x}),T=(l,x={})=>({l,t:"t",...x}),N=(l,x={})=>({l,t:"n",...x}),MU=(l,o,x={})=>({l,t:"m",o,...x}),CMD={l:"Cote de commande",t:"cmd"};
const TRI=(l,sub,x={})=>({l,t:"tri",sub,...x});
// seuil et sol (Steven, 23/11/2026) : habillage, rejingot, sol à déduire, futur carrelage
const futur=v=>/Futur|Chape/.test(v["Sol intérieur"]||"");
const SEUIL=()=>[C("Seuil",["Standard","Extra-plat PMR","Encastré","Sur rejingot"]),C("Sol intérieur",["Fini (existant)","Futur carrelage / parquet","Chape à venir"]),
  M("Épaisseur du futur sol",{w:futur}),C("Sol à déduire de la hauteur",["Oui","Non"],{w:futur}),C("Rejingot / appui extérieur",["Existant","À créer","Aucun"]),
  C("Habillage du seuil",["Aucun","Cornière","Plat","Tôle pliée"],{opt:1}),M("Hauteur du seuil fini",{opt:1})];
const SUP=()=>C("Support (maçonnerie)",["Bon","À reprendre"],{opt:1,vu:1});
const porteF=v=>/Porte-fenêtre|Coulissant/.test(v["Type"]||"");
const tv=v=>v["Type de volet roulant"]||"",vr=v=>v["Produit"]==="Volet roulant",kit=v=>vr(v)&&/^Kit/.test(tv(v)),bat=v=>/battant|Persienne/.test(v["Produit"]||""),
  zip=v=>/zip/.test(v["Produit"]||""),bso=v=>v["Produit"]==="BSO",banne=v=>v["Produit"]==="Store banne",verr=v=>v["Produit"]==="Store de verrière",plat=v=>banne(v)||verr(v);
// gonds gardés : position de l'axe en 3D (Steven, 31/12/2026). Côtés vus de l'extérieur. X : axe au bord du tableau ; Y : axe au nu du mur ;
// Z : dessus du gond, depuis l'appui ou le seuil. Cotes de volet toujours sans jeu : le fabricant applique ses jeux de fonctionnement.
const gex=v=>bat(v)&&/existants/.test(v["Gonds"]||""),ngd=v=>+v["Gonds par côté"]||2,GX=" : X, axe du gond au bord du tableau",GY=" : Y, axe du gond au nu du mur",GZ=" : Z, dessus du ",GDIA="Diamètre du gond existant (mm)",SANSJEU="cotes tableau sans jeu, le fabricant applique ses jeux";
const GONDS=["Gauche","Droite"].flatMap(c=>[M(c+GX),M(c+GY),M(c+GZ+"gond du bas"),M(c+GZ+"2e gond",{w:v=>ngd(v)>2}),M(c+GZ+"3e gond",{w:v=>ngd(v)>3}),M(c+GZ+"gond du haut")]);
const gondsDe=(v,c)=>["gond du bas",...(ngd(v)>2?["2e gond"]:[]),...(ngd(v)>3?["3e gond"]:[]),"gond du haut"].map(k=>v[c+GZ+k]||"");
const perg=v=>v["Produit"]==="Pergola",ver=v=>!perg(v),adosse=v=>v["Implantation"]!=="Isolée",verProf=v=>+v[perg(v)?"Avancée":"Pignon gauche : profondeur"]||(perg(v)?0:+v["Pignon droit : profondeur"])||0;
// une porte de garage battante ne demande ni retombée ni écoinçons ; le refoulement ne concerne que le portail coulissant
const gnb=v=>v["Type"]!=="Battante",pcl=v=>/oulissant/.test(v["Type"]||""),sec=v=>/^Sectionnelle$/.test(v["Type"]||"");
const FAM={
 fen:{n:"Fenêtres et portes-fenêtres",g:[
  ["Produit",[C("Type",["Fenêtre","Porte-fenêtre","Coulissant","Fixe","Soufflet"]),C("Matière",["PVC","PVC/alu","Alu","Bois"]),N("Vantaux"),C("Sens (vue int.)",["TD","TG","Fixe"]),T("Coloris int. / ext.")]],
  ["Pose",[SUP(),C("Type de pose",["Neuf applique","Réno","Dépose totale","Tunnel"]),M("Épaisseur du dormant existant",{opt:1}),M("Épaisseur d'isolation (doublage)")]],
  ["Dimensions",[M("Tableau L"),M("Tableau H"),M("Hors tout L",{opt:1}),M("Hors tout H",{opt:1}),M("Hauteur d'allège",{opt:1,w:v=>!porteF(v)}),CMD]],
  ["Seuil et sol",SEUIL(),porteF],
  ["Vitrage et options",[C("Vitrage",["Double","Triple","Feuilleté","Phonique","Granité"]),C("Petits bois",["Non","Incorporés","Collés"],{opt:1}),C("Appui",["Appui existant","Appui alu","Bavette"],{opt:1,w:v=>!porteF(v)}),C("Ventilation",["Aucune","Grille"]),C("Occultation",["Aucune","Volet roulant","Store zip","BSO"],{opt:1})]],
  ["Volet roulant intégré",[C("Coffre",["Bloc-baie (sur la menuiserie)","Coffre tunnel","Coffre rénovation"]),C("Taille du coffre",["125","137","150","165","180","205"],{opt:1}),
    C("Manœuvre",["Sangle","Treuil + manivelle","Moteur filaire","Radio RTS","Radio io","Solaire"]),C("Côté de manœuvre (vue int.)",["Gauche","Droite"]),
    C("Alimentation électrique",["Présente à gauche","Présente à droite","À créer","Sans objet"],{w:v=>!/Sangle|Treuil/.test(v["Manœuvre"]||"")}),T("Coloris du tablier")],v=>v["Occultation"]==="Volet roulant"]]},
 porte:{n:"Porte d'entrée",g:[
  ["Produit",[C("Matière",["Alu","PVC","PVC/alu","Bois","Acier"]),T("Modèle",{opt:1}),T("Coloris int. / ext. (RAL)"),C("Sens d'ouverture (vue int.)",["Tirant droit","Tirant gauche","Poussant droit","Poussant gauche"],{h:"Tirant : ouvre vers l'intérieur (à la française). Poussant : vers l'extérieur (à l'anglaise)."}),C("Porte tiercée",["Non","Oui"],{opt:1}),N("Vantaux"),C("Vitrage",["Sans","Double","Triple","Feuilleté","Granité"],{opt:1})]],
  ["Pose et dimensions",[SUP(),C("Dormant",["Réno + habillages","Neuf"]),M("Épaisseur d'isolation (doublage)",{opt:1}),M("Tableau L"),M("Tableau H"),M("Hors tout L",{opt:1}),M("Hors tout H",{opt:1}),M("Épaisseur du bâti existant",{opt:1}),M("Largeur du vantail principal",{opt:1}),CMD]],
  ["Seuil et sol",SEUIL()],["Imposte",[C("Imposte / fixe latéral",["Aucun","Rectangulaire","Cintre","Plein cintre"])]],
  ["Quincaillerie",[C("Serrure",["3 points","5 points","Automatique","Connectée"]),C("Tirage",["Béquille","Barre de tirage"],{opt:1}),MU("Options",["Ferme-porte","Gâche électrique","Judas","Boîte aux lettres"],{opt:1}),T("Arrivée électrique",{opt:1})]]]},
 garage:{n:"Porte de garage",g:[
  ["Produit",[C("Type",["Sectionnelle","Sectionnelle latérale","Basculante","Enroulable","Battante"]),C("Modèle",["LPU 42","LPU 67 Thermo","LTE 42"],{w:sec}),C("Motif",["Rainures S","Rainures M","Rainures L","Rainures D","Rainures T","Cassettes"],{w:sec}),C("Surface",["Woodgrain","Silkgrain","Sandgrain","Planar","Decograin","Duragrain"],{w:sec}),T("Coloris int. / ext."),MU("Options",["Hublots","Portillon incorporé","Portillon indépendant"],{opt:1}),C("Isolation",["Isolée","Non isolée"],{opt:1,w:v=>!sec(v)})]],
  ["Cotes importantes",[M("Tableau L"),M("Tableau H"),M("Écoinçon gauche",{w:gnb}),M("Écoinçon droit",{w:gnb}),M("Hauteur du linteau",{w:gnb,h:"Du haut du tableau au premier obstacle (plafond, poutre)."}),M("Profondeur du garage",{w:gnb,h:"Du linteau au premier obstacle au plafond."}),M("Hauteur sous plafond",{opt:1}),C("Ferrure",["N","Z","L"],{opt:1,w:sec})]],
  ["Sol et électricité",[C("Sol",["De niveau","En pente","Seuil"]),C("Prise électrique à proximité",["Oui","Non"]),C("Motorisation",["Oui","Non"]),C("Modèle de motorisation",["ProMatic 4","SupraMatic E","SupraMatic P","ProMatic 2 Akku"],{opt:1,w:v=>v["Motorisation"]==="Oui"}),N("Télécommandes",{opt:1})]],["Existant à déposer",[MU("Dépose",["Rien","Ancienne porte de garage"],{opt:1})]]]},
 occ:{n:"Occultation",g:[
  ["Produit",[C("Produit",["Volet roulant","Volet battant","Persienne","Store zip / screen","BSO","Store banne","Store de verrière"]),
    C("Type de volet roulant",["Rénovation (coffre extérieur)","Traditionnel (coffre intérieur)","Bloc-baie (sur la menuiserie)","Coffre à enduire (Termo, Rapido)","Kit motorisation sur VR existant"],{w:vr}),
    C("Position du coffre",["Tableau, enroulement extérieur","Tableau, enroulement intérieur","Applique, enroulement extérieur"],{w:v=>vr(v)&&/Rénovation/.test(tv(v))}),C("Fabricant",["SPPF","Flip"],{opt:1,w:v=>vr(v)&&/Rénovation|Traditionnel/.test(tv(v))}),C("Coffre bloc-baie",["Thermobloc (intérieur)","Optibloc (demi-linteau)","Stylbloc (demi-linteau, étage)","Mezzo (extérieur)"],{w:v=>vr(v)&&/Bloc/.test(tv(v))}),
    C("Pose",["En tableau","En façade","Sous linteau","Au plafond"],{w:zip}),T("Gamme / fabricant",{opt:1})]],
  ["Dimensions",[TRI("Largeur entre tableaux",["en haut","au milieu","en bas"],{w:v=>!plat(v)&&!kit(v)}),TRI("Hauteur de tableau",["à gauche","au milieu","à droite"],{w:v=>!plat(v)&&!kit(v)}),
    M("Profondeur du tableau",{w:v=>(vr(v)&&!kit(v))||zip(v)||bat(v)}),M("Hauteur disponible au-dessus de l'ouverture",{opt:1,w:v=>(vr(v)&&!kit(v))||zip(v)||bso(v)}),M("Largeur entre tapées",{opt:1,w:v=>(vr(v)&&!kit(v))||bat(v)}),
    // volet battant : allège et hauteur d'espagnolette utiles (Yannick, 18/12/2026) ; pas pour le volet roulant
    M("Hauteur d'allège",{w:bat}),M("Hauteur d'espagnolette (depuis l'appui)",{opt:1,w:bat}),
    M("Largeur",{w:plat}),M("Longueur dans la pente",{w:verr}),M("Avancée",{w:banne}),M("Hauteur de pose",{w:banne})],v=>!kit(v)],
  ["Volet existant à motoriser",[C("Axe existant",["Octogonal 40","Octogonal 60","Rond","Autre"]),M("Largeur du tablier"),M("Hauteur du tablier"),C("Accès au coffre",["Trappe intérieure","Coffre extérieur démontable","Tunnel (par l'intérieur)"]),C("Ancienne manœuvre",["Sangle","Treuil","Moteur"])],kit],
  ["Coffre et coulisses",[C("Forme du coffre",["Pan-coupé","Quart-de-rond","Carré"],{w:v=>/Rénovation/.test(tv(v))}),C("Taille du coffre",["125","137","150","165","180","195","205","225","250"]),
    C("Coulisses",["Fixées en tableau","Fixées en façade"]),C("Appui",["Droit","Débordant (coulisses à découper)"],{opt:1})],v=>(vr(v)&&!kit(v))||zip(v)],
  ["Tablier",[C("Lames",["Alu 9 x 39 (Flip)","Alu 9 x 43 (Flip)","Alu 14 x 52 (Flip)","Alu thermique 9 x 39 (Flip)","Alu 8 x 40 (SPPF)","Alu 11 x 50 (SPPF)","PVC"]),T("Coloris du tablier"),T("Coloris coffre et coulisses"),C("Lame finale",["Standard","Avec joint"],{opt:1})],v=>vr(v)&&!kit(v)],
  ["Volet battant",[C("Matière",["Alu","PVC","Bois"]),N("Vantaux"),C("Modèle",["Barres et écharpes","Barres seules","Pentures contre-pentures","À cadre, lames persiennes","À cadre, panneaux frises","1/3 lames persiennes, 2/3 panneau","Persienne repliable"]),C("Lames persiennes",["Ajourées à l'américaine","Ajourées à la française","Jointives contrevent"],{w:v=>/persienn/i.test(v["Modèle"]||"")}),
    C("Panneau alu",["Alu isolé 27 mm","Alu extrudé 27 mm","Alu extrudé Evolution 27 mm"],{w:v=>v["Matière"]==="Alu"&&!!v["Modèle"]&&!/cadre|persienn|panneau/i.test(v["Modèle"])}),C("Essence de bois",["Sapin du Nord","Bois exotique"],{w:v=>v["Matière"]==="Bois"}),C("Fabricant",["Thiebaut","GPF"],{opt:1,w:v=>/^(Bois|PVC)$/.test(v["Matière"]||"")}),
    C("Gonds",["À scellement chimique","À vis bois","À visser en tableau","À visser en T en façade","Sur platine verticale","Gonds existants conservés"]),C("Pentures",["Penture droite","Penture droite réglable 2.0","Équerre","Équerre réglable EASY"]),C("Bout des pentures",["Festonné","Rond","Queue de carpe"],{opt:1}),C("Arrêts",["Tête bergère","Marseillais contemporain","Automatique","À bascule","À paillette","À visser","Stop box"]),
    C("Fermeture",["Espagnolette classique","Espagnolette Cubique","Espagnolette Empreinte","Espagnolette Courbe","Serrure 3 points"]),C("Repliable en tableau",["Non","Oui"],{opt:1}),
    // Yannick, 18/12/2026 (Vasquez) : pentures et espagnolette souvent d'un autre coloris que le volet
    T("Coloris du volet (RAL)"),T("Coloris quincaillerie (pentures, espagnolette)")],bat],
  ["Gonds existants (côtés vus de l'extérieur)",[C("Gonds par côté",["2","3","4"]),C(GDIA,["12","14","16","20"]),C("Gonds fixés",["En façade","Dans le tableau"]),...GONDS,C("État des gonds",["Bons","À reprendre"])],gex],
  ["Toile et lames",[C("Toile",["Screen (fibre de verre)","Soltis (polyester Précontraint)","Acrylique","Occultante"],{w:zip}),C("Caisson du store",["QUADRO (carré)","RONDO (rond)","INTEGO (encastré)","RA (bloc-baie)"],{w:zip}),T("Coloris de la toile",{w:v=>zip(v)||plat(v)}),T("Coloris de l'armature",{w:plat}),C("Lames BSO",["Ourlées 80 S","Occultantes","Zetra","Plates"],{w:bso}),C("Largeur des lamelles",["60","73","80","90","93","100"],{w:v=>bso(v)&&/Occult|Plates/.test(v["Lames BSO"]||"")}),C("Guidage",["Coulisses","Câbles"],{w:bso}),
    C("Coffre ou linteau",["Caisson invisible","Caisson visible","Linteau existant"],{w:bso}),T("Coloris coffre et coulisses du store",{w:zip}),T("Coloris lames et coulisses",{w:bso})],v=>zip(v)||bso(v)||plat(v)],
  ["Store banne",[C("Type de store",["Coffre cubique","Coffre ovale","Sans coffre"]),C("Modèle du store",["Terrea K50","Terrea K70","Terrea K60","Terrea 550","Terrea 580","Terrea G60","Terrea H60"]),C("Support",["Mur","Plafond","Chevrons","Sous-face"]),T("Inclinaison (°)",{opt:1}),C("Lambrequin",["Non","Fixe","Déroulable"])],banne],
  ["Store de verrière",[C("Pose du store de verrière",["Au-dessus du vitrage","Au-dessous du vitrage"]),C("Modèle du store",["Climara W10","Climara W20"]),T("Pente (°)"),C("Fixé sur",["Chevrons","Cadre de la verrière","Mur"]),C("Coffre",["En haut","En bas"])],verr],
  ["Manœuvre et électricité",[C("Manœuvre",["Sangle","Treuil + manivelle","Moteur filaire","Radio RTS","Radio io","Solaire"]),C("Côté de manœuvre (vue int.)",["Gauche","Droite"]),
    C("Alimentation électrique",["Présente à gauche","Présente à droite","À créer","Sans objet"],{w:v=>!/Sangle|Treuil/.test(v["Manœuvre"]||"")}),C("Point de commande",["Inter filaire","Télécommande","Domotique / box"],{w:v=>/Moteur|Radio|Solaire/.test(v["Manœuvre"]||"")}),
    C("Capteur",["Aucun","Vent","Vent et soleil"],{opt:1,w:v=>zip(v)||bso(v)||plat(v)})],v=>!bat(v)],
  ["Existant à déposer",[MU("Dépose",["Rien","Ancien volet roulant","Volets battants","Gonds et arrêts","Persiennes"])],v=>!kit(v)]]},
 portail:{n:"Portail et portillon",g:[
  ["Produit",[C("Type",["Battant","Coulissant","Double coulissant","Coulissant télescopique","Coulissant autoportant","Portillon"]),C("Matière",["Alu","PVC"]),C("Gamme du portail",["Tendance","First","Excellence","Coordonnés","Miléane"],{opt:1}),T("Modèle et teinte"),C("Remplissage",["Plein","Semi-ajouré","Ajouré"],{opt:1}),C("Forme du haut",["Droite","Biaise","Bombée","Cintrée","Chapeau de gendarme (CDG)","Chapeau de gendarme inversé (CDGI)"],{opt:1})]],
  ["Piliers et terrain",[M("Entre piliers en haut"),M("Entre piliers en bas"),M("Hauteur"),C("Piliers",["Maçonnés","Alu","À créer"]),C("Aplomb des piliers",["Bon","À reprendre"]),C("Terrain",["Plat","En pente vers la maison","En pente vers la rue"])]],
  ["Ouverture",[C("Sens (vue de la rue)",["Vers l'intérieur","Vers l'extérieur"],{w:v=>!pcl(v)}),C("Vantaux",["Égaux","Inégaux"],{opt:1,w:v=>v["Type"]==="Battant"||!v["Type"]}),T("Répartition si inégaux (mm / mm)",{opt:1}),C("Refoulement (coulissant)",["Vers la gauche","Vers la droite"],{w:v=>pcl(v)&&v["Type"]!=="Double coulissant"}),M("Longueur de refoulement disponible",{w:pcl}),C("Guidage",["Guide supérieur","Guide latéral","Poteau"],{opt:1,w:pcl})]],
  ["Motorisation",[C("Moteur",["Non","Fourni MGDS","Client"]),C("Type de moteur",["À bras","À crémaillère","Enterré","Invisible"],{opt:1,w:v=>!!v["Moteur"]&&v["Moteur"]!=="Non"}),C("Gaine électrique au pilier",["Oui","Non"],{opt:1}),MU("Accessoires",["Photocellules","Feu","Interphone","Visiophone"],{opt:1})]],["Existant à déposer",[MU("Dépose",["Rien","Ancien portail"],{opt:1})]]]},
 // pergola et véranda Technal (30/12/2026). Sans produit écrit (anciens métrés) : véranda
 veranda:{n:"Véranda et pergola",g:[
  ["Produit",[C("Produit",["Pergola","Véranda"]),C("Usage",["Pergola","Carport"],{opt:1,w:perg}),C("Type de toiture",["Toiture plate (TOURMALINE)","Chevrons en épine (TOURMALINE)","Chevrons tubulaires (JADE)"],{w:ver}),C("Implantation",["Adossée","Isolée","En angle","Entre murs"],{w:perg}),C("Implantation",["En façade","En angle","Entre murs"],{w:ver}),C("Forme",["Simple pente","Multi-pentes","Rayonnante 90°","Rayonnante 135°","Rayonnante 150°","En L","En T"],{w:ver}),T("Teinte (RAL)")]],
  ["Dimensions",[M("Façade : longueur"),M("Avancée",{w:perg}),M("Hauteur de passage",{w:perg}),M("Pignon gauche : profondeur",{w:ver}),M("Pignon droit : profondeur",{w:ver}),M("Hauteur au faîtage",{w:v=>ver(v)&&!/plate/.test(v["Type de toiture"]||"")}),M("Hauteur en façade",{w:ver}),M("Hauteur du muret",{opt:1,w:v=>ver(v)&&(!v["Bas de la véranda"]||v["Bas de la véranda"]==="Sur muret")}),M("Hauteur des soubassements",{opt:1,w:v=>ver(v)&&v["Bas de la véranda"]!=="Vitré jusqu'au sol"}),C("Côté du mur en retour (vue int.)",["Gauche","Droite"],{w:v=>v["Implantation"]==="En angle"}),M("Hauteur libre au mur sous l'obstacle (fenêtre, balcon, avant-toit)",{opt:1,w:adosse}),M("Diagonale 1 de la dalle",{opt:1}),M("Diagonale 2 de la dalle",{opt:1}),M("Faux niveau de la dalle",{opt:1})]],
  ["Support",[C("Mur porteur",["Bon état","À vérifier"],{w:adosse}),M("Isolation extérieure du mur (épaisseur)",{opt:1,w:adosse}),C("Dalle",["De niveau","Hors niveau","À créer"]),C("Appui des poteaux",["Dalle existante","Plots béton à créer"],{w:v=>perg(v)&&v["Implantation"]!=="Entre murs"})]],
  ["Toiture à lames",[C("Lames de toiture",["Lames orientables","Lames fixes"]),C("Forme des lames",["Courbes","Plates","Extra-plates"],{w:v=>v["Lames de toiture"]!=="Lames fixes"}),C("Sens des lames",["Parallèles à la façade","Perpendiculaires à la façade"]),T("Coloris des lames",{opt:1}),C("Fermetures",["Aucune","Stores zip","Coulissants","Stores zip et coulissants"],{opt:1}),C("Éclairage LED",["Non","Oui"],{opt:1}),C("Chauffage infrarouge",["Non","Oui"],{opt:1})],perg],
  ["Châssis",[T("Façade : coulissants, fixes, porte (quantités)"),T("Pignons : coulissants, fixes (quantités)",{opt:1}),C("Bas de la véranda",["Vitré jusqu'au sol","Soubassement panneau","Sur muret"]),C("Vitrage",["Standard","Contrôle solaire","Feuilleté"])],ver],
  ["Toiture et options",[C("Toiture",["Polycarbonate","Panneau isolant","Vitrage","Verre et panneaux","Panneaux translucides"]),M("Épaisseur de toiture",{opt:1}),C("Aération de toiture",["Aucune","Toiture ouvrante","Extracteur d'air"],{opt:1}),C("Occultation de la véranda",["Aucune","Volets roulants de façade","Stores intérieurs"],{opt:1}),C("Spots intégrés",["Non","Oui"],{opt:1}),C("Chéneau",["Standard","Double"]),MU("Options",["Ventilation","Volets de toiture","BSO","Éclairage","Prises"],{opt:1})],ver],
  ["Eau et électricité",[C("Descente d'eau (vue int.)",["Gauche","Droite"]),C("Arrivée électrique",["Existante","À créer","Sans objet"],{opt:1}),MU("Dépose",["Rien","Ancienne véranda","Ancienne pergola","Store banne"],{opt:1})]]]}};
// systèmes existants de l'appli (habillages des annexes du métré, consommables du stock, vis)
const HAB_POS={"Tour ext. (montants + haut)":(L,H)=>2*H+L,"Montants ext.":(L,H)=>2*H,"Haut ext.":(L,H)=>L,"Bas ext.":(L,H)=>L,"Tour int. (montants + haut)":(L,H)=>2*H+L,"Montants int.":(L,H)=>2*H,"Haut int.":(L,H)=>L,"Bas int.":(L,H)=>L};
const HAB_PROF=["Cornière C20x20","Cornière C30x30","Cornière C40x40","Cornière C50x50","Cornière C60x60","Plat P30","Plat P40","Plat P50","Plat P60","Plat P80","Plat P100","Tôle pliée sur mesure","Fourni menuiserie"];
const HAB_COLS=["Blanc RAL 9016","Noir RAL 9005","Gris anthracite RAL 7016","Gris clair RAL 7035","Alu anodisé","Autre RAL"];
const SIL=["Blanc","Gris clair","Gris alu","Gris 7016","Ton pierre","Bronze","Noir","Transparent"];
const COMP={"3x7x15":8,"3x7x20":8,"4x11":5.6,"5x14":4.3,"9x20 ISO-BLOCO":12};
const VIS={"SFS blanche":[72,92,112,132,152,182,212],"SFS noire":[72,92,112,132,152,182,212],"Vis béton":[60,80,100,120,150],"Vis bois":[30,40,50,60,70,80,100,120],"Pattes de fixation":["—"],"Autre":["—"]};
const ETF=["fen","porte"],COUL={Rouge:"#c0392b",Bleu:"#1f5fbf",Noir:"#1d2633"};
const SPOT={he:"Haut ext.",be:"Bas ext.",hi:"Haut int.",bi:"Bas int.",me:"Montants ext.",mi:"Montants int."};
const esc2=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const mlf=n=>(n/1000).toLocaleString("fr-FR",{maximumFractionDigits:1})+" ml";
const famGuess=s=>{s=(s||"").toLowerCase();return/porte d.entr|porte entr/.test(s)?"porte":/garage|sectionnel|basculant/.test(s)?"garage":/portail|portillon|cl[oô]ture/.test(s)?"portail":
  /\+\s*(vr|volet)/.test(s)?"fen":/\bvr\b|\bvb\b|volet|store|bso|zip|screen|persienne|brise.soleil|kit motor/.test(s)?"occ":/v[ée]randa|pergola/.test(s)?"veranda":"fen"};
// « CHAMBRE VR réno NEOLITE » → repère CHAMBRE, désignation « VR réno NEOLITE » ; « SO 0-4 F 2 vtx+VR » → SO 0-4 / F 2 vtx+VR
const STOP=/^(VR|VB|PS|PF|F|BSO|FEN\.?|VOLETS?\d*|STORES?|PORTE|KIT|OB|FIXE|CHASSIS|CHÂSSIS)$/i;
function coupeRep(t){const w=(t||"").trim().split(/\s+/),r=[];for(const x of w){if((x===x.toUpperCase()&&/[A-ZÀ-Ü]/.test(x)||/^[\d\-\/.]+$/.test(x)||/^[A-Za-z]{1,3}-[\d-]+$/.test(x))&&!STOP.test(x))r.push(x);else break}
  if(r.length===w.length)return{r:"",d:t.trim()};return{r:r.join(" "),d:w.slice(r.length).join(" ")}}
function preRemplir(p){const s=(p.r+" "+p.d).toLowerCase(),v=p.v,put=(k,x)=>{if(x&&(v[k]===undefined||v[k]===""))v[k]=x},n=(/(\d)\s*vtx/.exec(s)||[])[1];
  const man=/solaire/.test(s)?"Solaire":/\bio\b/.test(s)?"Radio io":/\brts\b/.test(s)?"Radio RTS":/filaire/.test(s)?"Moteur filaire":/sangle/.test(s)?"Sangle":/treuil|manivelle/.test(s)?"Treuil + manivelle":"";
  if(p.f==="occ"){const pr=/battant|\bvb\b/.test(s)?"Volet battant":/persienne/.test(s)?"Persienne":/zip|screen/.test(s)?"Store zip / screen":/bso|brise/.test(s)?"BSO":/store.*(verri|toiture)|(verri|toiture).*store/.test(s)?"Store de verrière":/banne/.test(s)?"Store banne":"Volet roulant";put("Produit",pr);
    if(pr==="Volet roulant")put("Type de volet roulant",/kit motor/.test(s)?"Kit motorisation sur VR existant":/r[ée]no/.test(s)?"Rénovation (coffre extérieur)":/tradi/.test(s)?"Traditionnel (coffre intérieur)":/termo|enduire|monobloc/.test(s)?"Coffre à enduire (Termo, Rapido)":/bloc.?baie/.test(s)?"Bloc-baie (sur la menuiserie)":"");
    put("Manœuvre",man);if(/battant|persienne/.test(s)){put("Matière",/alu/.test(s)?"Alu":/pvc/.test(s)?"PVC":/bois/.test(s)?"Bois":"");if(n)put("Vantaux",+n)}
    const gm=/(roma|neolite|reveau|bubendorff|profalux|franciaflex|somfy|kl-fp)[^,]*/i.exec(p.d);if(gm)put("Gamme / fabricant",gm[0].trim())}
  const mat=/\bkf\s?\d|\bkv\s?\d|internorm kf/.test(s)?"PVC/alu":/\bhf\s?\d/.test(s)?"Bois/alu":/\bks\s?\d|\bpvc\b/.test(s)?"PVC":/technal|k-?line|keller|reveau|schuco|sch[üu]co|\balu\b/.test(s)?"Alu":/\bbois\b/.test(s)?"Bois":"";
  if((p.f==="fen"||p.f==="porte")&&mat){put("Matière",mat);p.src=p.src||{};if(p.v["Matière"]===mat)p.src["Matière"]=mat}
  if(p.f==="fen"&&!p.v["Petits bois"]&&!/petits? bois/.test(s)){p.v["Petits bois"]="Non";p.src=p.src||{};p.src["Petits bois"]="Non"}
  if(p.f==="fen"){if(/\+\s*(vr|volet)/.test(s)){put("Occultation","Volet roulant");put("Manœuvre",man)}
    put("Type",/coulis/.test(s)?"Coulissant":/\bpf\b|porte.fen/.test(s)?"Porte-fenêtre":/\bf\b|fen/.test(s)?"Fenêtre":/fixe/.test(s)?"Fixe":"");if(n)put("Vantaux",+n)}}

const newProd=(r,d,f,cote)=>({k:Math.random().toString(36).slice(2,9),r:r||"",d:d||"",f:f||famGuess(d),cote:cote||"",v:{},hab:[],et:{comp:"",silE:"",silI:"",mem:"",mou:"",opt:[],sol:""},fix:[],ann:[],ph:[]});

// ce que dit le devis pour chaque produit, gardé à la création du métré : on compare la commande à ces valeurs
const K_DEVIS=["Type","Matière","Vantaux","Sens (vue int.)","Sens d'ouverture (vue int.)","Coloris int. / ext.","Coloris int. / ext. (RAL)","Vitrage","Occultation","Produit","Type de volet roulant","Manœuvre"];
const devisDe=(p,v)=>({f:p.f,d:p.d,cote:p.cote,v:Object.fromEntries(K_DEVIS.filter(k=>v&&v[k]!==undefined&&v[k]!=="").map(k=>[k,v[k]]))});
const nb2=t=>(String(t||"").match(/\d{3,5}/g)||[]).map(Number);
function ecarts(mt){const out=[],norm=x=>String(x??"").toLowerCase().replace(/\s+/g," ").trim();
  (mt.prod||[]).forEach(p=>{const D=p.devis,it=[];
    if(p.ajout||!D){if(p.ajout)it.push({k:"ajout",l:"Produit ajouté au métré",av:"absent du devis",ap:p.d})}
    else{if(D.f!==p.f)it.push({k:"ch",l:"Famille",av:FAM[D.f]?FAM[D.f].n:D.f,ap:FAM[p.f].n});
      if(norm(D.d)!==norm(p.d))it.push({k:"ch",l:"Désignation",av:D.d,ap:p.d});
      for(const[k,v]of Object.entries(D.v||{})){const n=p.v[k];if(n!==undefined&&n!==""&&norm(n)!==norm(v))it.push({k:"ch",l:k,av:Array.isArray(v)?v.join(", "):v,ap:Array.isArray(n)?n.join(", "):n})}
      const a=nb2(D.cote),c=nb2(p.v["Cote de commande"]);if(a.length>=2&&c.length>=2&&(a[0]!==c[0]||a[1]!==c[1]))it.push({k:"dim",l:"Dimensions",av:a[0]+" × "+a[1],ap:c[0]+" × "+c[1]+" (commande)"});
      // volet ou store repris de la fiche : cote annoncée contre tableau mesuré
      if(p.v2&&/^(occ|garage|portail|veranda)$/.test(p.f)&&a.length>=2){const b=p.f==="veranda"?[+p.v["Façade : longueur"],verProf(p.v)]:p.f==="garage"?[+p.v["Tableau L"],+p.v["Tableau H"]]:p.f==="portail"?[+p.v["Entre piliers en bas"],+p.v["Hauteur"]]:plat(p.v)?[+p.v["Largeur"],+p.v[verr(p.v)?"Longueur dans la pente":"Avancée"]]:[+p.v["Largeur entre tableaux"],+p.v["Hauteur de tableau"]];if(b[0]&&b[1]&&(b[0]!==a[0]||b[1]!==a[1]))it.push({k:"dim",l:"Dimensions",av:a[0]+" × "+a[1],ap:b[0]+" × "+b[1]+(p.f==="portail"?" (entre piliers)":p.f==="veranda"||plat(p.v)?"":" (tableau)")})}}
    if(it.length)out.push({r:p.r,d:p.d,items:it})});
  (mt.retires||[]).forEach(x=>out.push({r:x.r,d:x.d,items:[{k:"retire",l:"Produit retiré au métré",av:x.d+(x.cote?" · "+x.cote:""),ap:"supprimé"}]}));
  return out}
const nEcarts=mt=>ecarts(mt).reduce((n,x)=>n+x.items.length,0);
window.mtEcarts=mt=>mt?nEcarts(mt):0;
const ecartsHtml=(E,titre)=>E.length?`<section class="pp ecarts"><h2>${titre}</h2><table><thead><tr><th>Produit</th><th>Ce qui change</th><th>Devis</th><th>Métré / commande</th></tr></thead><tbody>${E.map(x=>x.items.map((i,n)=>`<tr class="e-${i.k}"><td>${n?"":`<b>${esc2(x.r||"")}</b> ${esc2(x.d||"")}`}</td><td>${esc2(i.l)}</td><td>${esc2(i.av)}</td><td><b>${esc2(i.ap)}</b></td></tr>`).join("")).join("")}</tbody></table></section>`:"";
let S=null,annot=false,crayon="Rouge";const urls=new Map();window.mtEtat=()=>S;
// lien d'une photo : le lien signé vaut 1 h ; gardé 50 min au plus, sinon redemandé (Robledo, 17/12/2026 : photo du contrôle
// support ouverte avec un lien expiré = message d'erreur du serveur au lieu de la photo)
const phLien=async id=>{const c=urls.get(id);if(c&&Date.now()-c.t<50*60e3)return c.u;const{data}=await sbClient.storage.from("documents").createSignedUrl(id,3600);if(!data)throw 0;urls.set(id,{u:data.signedUrl,t:Date.now()});return data.signedUrl};
const phOuvre=id=>{const c=urls.get(id);if(c&&Date.now()-c.t<50*60e3){window.open(c.u,"_blank");return}const w=window.open("","_blank");
  phLien(id).then(u=>{if(w)w.location.href=u;else window.open(u,"_blank")}).catch(()=>{if(w)w.close();toast("Photo introuvable sur le serveur : réessayez, ou prévenez Steven.")})};
const ro=()=>!(canWrite||canFill);
const grps=p=>FAM[p.f].g.filter(g=>!g[2]||g[2](p.v)).map(g=>[g[0],g[1].filter(c=>!c.w||c.w(p.v))]);
// anciens noms des deux cotes de porte de garage (avant le 30/12/2026)
const gaNoms=p=>{if(p.f==="garage"&&p.v)[["Retombée de linteau","Hauteur du linteau"],["Profondeur dégagée","Profondeur du garage"]].forEach(([a,b])=>{if(p.v[a]!==undefined){if(!p.v[b])p.v[b]=p.v[a];delete p.v[a]}});return p};
const fields=p=>grps(gaNoms(p)).flatMap(g=>g[1]);
const fait=(p,c)=>{const v=p.v[c.l];return Array.isArray(v)?v.length>0:v!==undefined&&v!==""&&v!==0};
const prog=p=>{const cs=fields(p).filter(c=>!c.opt);let a=cs.filter(c=>fait(p,c)).length,b=cs.length;if(p.v2){b++;if(p.conf)a++}
  if(ETF.includes(p.f)){b+=3;a+=(p.et.comp?1:0)+(p.et.silE?1:0)+(p.et.silI?1:0);p.hab.forEach(h=>{b++;if(h.pos&&h.p&&(h.c||h.p==="Fourni menuiserie"))a++})}
  return[a,b]};
// en rénovation Yannick relève souvent le hors tout et laisse le tableau à 0 : le hors tout sert alors aux longueurs (17/12/2026)
const dims=p=>[+p.v["Tableau L"]||+p.v["Largeur entre tableaux"]||+p.v["Hors tout L"]||0,+p.v["Tableau H"]||+p.v["Hauteur de tableau"]||+p.v["Hors tout H"]||0];
const dimsC=p=>{const[L,H]=dims(p);if(L&&H)return[L,H];const n=nb2(p.v["Cote de commande"]);if(n.length>=2)return n;const c=nb2(p.cote);return c.length>=2?c:[0,0]};

// ---------- général du chantier (Steven, 17/12/2026) ----------
// Sur un chantier, l'étanchéité, les habillages et les fixations sont presque toujours les mêmes : on les choisit une fois
// dans « Général du chantier » (mt.gen) et chaque produit est « comme le général » ; seules les particularités se remplissent
// (p.etG / p.habG / p.fixG = false). Les valeurs du général sont recopiées dans chaque produit qui en hérite (p.et, p.hab,
// p.fix), si bien que les calculs, la feuille de chargement et les autres outils lisent toujours le produit. Accès au chantier
// et protections (bâche, porte provisoire, panneaux, accessoires…) dans gen.acc : repris sur la feuille de chargement.
const ACC_PROT=["Sols","Meubles","Poussière (dépose)","Bâche / film","Porte provisoire","Panneaux (OSB / contreplaqué)"];
// levage et transport : alerte « À réserver » pour Marine au moins 2 semaines avant le chantier (index.html logiAuto, Steven 17/12/2026)
const ACC_MAT=["Échafaudage","Escabeaux","Ventouses","Monte-matériaux","Big bag / évacuation","Nacelle","Transport (camion grue, plateau)"];
const ACC_LOG=["Habité","Vide","Chantier en cours"];
const ET_K=["comp","silE","silI","mou","mem"],clone=o=>JSON.parse(JSON.stringify(o));
const genOf=mt=>{const g=mt.gen=mt.gen||{};g.acc=g.acc||{};g.acc.prot=g.acc.prot||[];g.acc.mat=g.acc.mat||[];g.et=g.et||{};g.hab=g.hab||[];g.fix=g.fix||[];return g};
const partic=p=>ETF.includes(p.f)&&(p.etG===false||p.habG===false||p.fixG===false);
function genApply(mt=S.mt){const g=genOf(mt);(mt.prod||[]).forEach(p=>{if(!ETF.includes(p.f))return;p.et=p.et||{};
  if(p.etG!==false)ET_K.forEach(k=>p.et[k]=g.et[k]||"");if(p.habG!==false)p.hab=clone(g.hab);if(p.fixG!==false)p.fix=clone(g.fix)})}
// ancien métré sans général : le général prend ce qui revient le plus souvent ; les produits différents deviennent des particularités
function genInit(mt,j){const P=(mt.prod||[]).filter(p=>ETF.includes(p.f)),plus=a=>{const m=new Map();a.forEach(x=>m.set(x,(m.get(x)||0)+1));let b=null,n=0;m.forEach((c,k)=>{if(c>n){n=c;b=k}});return b};
  const etJ=e=>JSON.stringify(ET_K.map(k=>(e||{})[k]||"")),vide=p=>ET_K.every(k=>!(p.et||{})[k]);
  const hJ=H=>JSON.stringify((H||[]).filter(h=>h.pos||h.p).map(h=>({pos:h.pos||"",p:h.p||"",c:h.c||"",r:h.r||"",pa:h.pa||""})));
  const fJ=F=>JSON.stringify((F||[]).filter(v=>v.t).map(v=>({t:v.t,l:v.l||"",q:v.q||"",...(v.ta?{ta:v.ta}:{})})));
  const g={acc:{contact:[j&&(j.clientNom||""),j&&(j.tel||"")].filter(Boolean).join(" · "),prot:[],mat:[]},et:{},hab:[],fix:[]};
  const fe=plus(P.filter(p=>!vide(p)).map(p=>etJ(p.et)));if(fe)JSON.parse(fe).forEach((v,i)=>{if(v)g.et[ET_K[i]]=v});
  const fh=plus(P.map(p=>hJ(p.hab)));if(fh)g.hab=JSON.parse(fh);const ff=plus(P.map(p=>fJ(p.fix)));if(ff)g.fix=JSON.parse(ff);
  P.forEach(p=>{if(vide(p)||etJ(p.et)===etJ(g.et))delete p.etG;else p.etG=false;
    if(!(p.hab||[]).length||hJ(p.hab)===hJ(g.hab))delete p.habG;else p.habG=false;
    if(!(p.fix||[]).length||fJ(p.fix)===fJ(g.fix))delete p.fixG;else p.fixG=false});
  mt.gen=g;genApply(mt);return g}
const etRes=e=>[e.comp&&(e.comp==="Aucune"?"sans compribande":"compribande "+e.comp),e.silE&&"silicone ext. "+e.silE,e.silI&&(e.silI==="Aucun"?"sans silicone int.":"silicone int. "+(e.silI==="Idem ext."?(e.silE||"idem ext."):e.silI)),
  e.mou&&e.mou!=="Aucune"&&"mousse PU "+e.mou.toLowerCase(),e.mem&&e.mem!=="Aucune"&&"membrane "+e.mem].filter(Boolean).join(" · ");
const habRes=H=>(H||[]).filter(h=>h.p).map(h=>(h.pos||"?")+" : "+(h.p==="Fourni menuiserie"?"fourni avec la menuiserie":habProf(h)+" "+habCol(h))).join(" · ");
const fixLab=v=>(v.t==="Autre"?(v.ta||"autre fixation"):v.t)+(v.l&&v.l!=="—"?" "+v.l+" mm":"");
const fixRes=F=>(F||[]).filter(v=>v.t).map(v=>fixLab(v)+(v.q?" × "+v.q:"")).join(" · ");

// ---------- enregistrement ----------
function docOf(){const j=jobs.get(S.jid);return j&&(j.docs||[]).find(d=>d.id===S.did)}
function sched(){if(!S||ro())return;S.dirty=true;$m("mtetat").textContent="Modifications non enregistrées…";clearTimeout(S.t);S.t=setTimeout(save,1500)}
// 26/11/2026 (Yannick : « plus de touche enregistrer, les cases s'effacent ») : une saisie faite pendant un enregistrement
// en cours n'était jamais envoyée (l'enregistrement suivant s'arrêtait) ; elle est maintenant renvoyée juste après. Chaque
// enregistrement porte l'heure (maj) : la base garde toujours le métré le plus récent, même si une autre écriture de la fiche
// part d'une copie ancienne (tablette sortie de veille). Bouton « Enregistrer » et enregistrement immédiat en quittant l'écran.
async function save(){if(!S||!S.dirty)return;if(S.saving){S.again=true;return}if(S.mt.gen)genApply();S.saving=true;S.dirty=false;S.again=false;clearTimeout(S.t);const S0=S;
  const tot=S.mt.prod.reduce((s,p)=>{const[a,b]=prog(p);return[s[0]+a,s[1]+b]},[0,0]),maj=Date.now();
  const j=jobs.get(S.jid),docs=(j.docs||[]).map(d=>d.id===S.did?{...d,mt:JSON.parse(JSON.stringify(S.mt)),maj,at:today(),rempli:{le:today(),reste:S.mt.prod.length?tot[1]-tot[0]:1,total:Math.max(1,tot[1])},traite:true}:d);
  $m("mtetat").textContent="Enregistrement…";
  try{await db.doc("chantiers/"+S0.jid).update({docs});j.docs=docs;if(S===S0&&!S.dirty){$m("mtetat").textContent="✓ Enregistré à "+new Date().toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})}}
  catch(e){S0.dirty=true;if(S===S0){$m("mtetat").textContent="⚠️ Pas enregistré (réseau ?) : nouvel essai dans 10 s";clearTimeout(S.t);S.t=setTimeout(save,10000)}}
  finally{S0.saving=false;if(S===S0&&S.dirty&&(S.again||!/⚠️/.test($m("mtetat").textContent))){clearTimeout(S.t);S.t=setTimeout(save,300)}}}
window.mtSaveNow=()=>{if(S&&!ro()){S.dirty=true;return save()}};
addEventListener("pagehide",()=>{if(S&&S.dirty)save()});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&S&&S.dirty)save()});

// ---------- création, reprise des lignes du métré PDF ----------
// lecture du métré PDF pré-rempli (et éventuellement déjà rempli) : une ligne par menuiserie, puis les cases du bloc de chaque
// menuiserie (isolation, coloris, vitrage, allège, type de pose, sens, ventilation) et le jeu de pose (Steven, 23/11/2026)
async function lignesPdf(j,d0){
  const d=d0||(j.docs||[]).find(d=>d.type==="Métré"&&!d.mt&&/\.pdf$/i.test(d.name||""));if(!d||!window.PDFLib)return{prod:[],jeu:null};
  try{const r=await fetch("/_blob/"+d.id);if(!r.ok)return{prod:[],jeu:null};const doc=await PDFLib.PDFDocument.load(await r.arrayBuffer(),{ignoreEncryption:true});
    const pages=doc.getPages(),pIx=ref=>pages.findIndex(pg=>pg.ref===ref);
    const F=doc.getForm().getFields().map(f=>{const n=f.getName(),m=/^(cellule|ligne|case|posex)_(\d+)_(\d+)$/.exec(n);if(!m)return null;let v="",on=false,y=0,top=0,pi=+m[2];
      try{if(f.getText)v=(f.getText()||"").trim();if(f.isChecked)on=f.isChecked()}catch(_){}
      try{const w=f.acroField.getWidgets()[0],R=w.getRectangle();y=R.y+R.height/2;top=R.y+R.height;const P=w.P();if(P){const k=pIx(P);if(k>=0)pi=k}}catch(_){}
      return{k:m[1],p:pi,i:+m[3],v,on,y,top}}).filter(Boolean);
    const cel=F.filter(x=>x.k==="cellule").sort((a,b)=>a.p-b.p||a.i-b.i),rows=[];
    for(let k=0;k<cel.length-1;k++){const a=cel[k],b=cel[k+1];if(a.v&&!/^\d/.test(a.v)&&/^\d+\s*[×x*]\s*\d+$/.test(b.v)){rows.push({a,k});k++}}
    const prod=rows.map(({a,k},n)=>{const m=coupeRep(a.v),p=newProd(m.r,m.d,null,cel[k+1].v.replace(/\s*[x*]\s*/," × "));p.fg=1;p.src={};
      const g=q=>(cel[k+q]&&cel[k+q].p===a.p?cel[k+q].v:""),put=(key,val)=>{if(val!==""&&val!=null){p.v[key]=val;p.src[key]=val}};
      if(/^\d+$/.test(g(2)))put("Tableau L",g(2));if(/^\d+$/.test(g(3)))put("Tableau H",g(3));if(/^\d+$/.test(g(4)))put("Hors tout L",g(4));if(/^\d+$/.test(g(5)))put("Hors tout H",g(5));
      if(g(6))put("Cote de commande",g(6).replace(/\s*[x*]\s*/," × "));
      // bloc de la menuiserie : entre sa ligne et la suivante sur la même page
      const nx=rows[n+1]&&rows[n+1].a.p===a.p?rows[n+1].a.top:-1,band=F.filter(x=>x.p===a.p&&x.y<a.top+2&&x.y>nx+2&&x.k!=="cellule");
      const L=band.filter(x=>x.k==="ligne").sort((x,y)=>x.i-y.i),Cs=band.filter(x=>x.k==="case").sort((x,y)=>x.i-y.i),tun=band.some(x=>x.k==="posex"&&x.on);
      if(L.length>=5){const V=L.map(x=>x.v),[iso,col,vit,,all]=L.length>=6?[V[0],V[2],V[3],V[4],V[5]]:V;put("Épaisseur d'isolation (doublage)",/^\d+$/.test(iso)?iso:"");
        if(col)put(p.f==="porte"?"Coloris int. / ext. (RAL)":"Coloris int. / ext.",col.replace(/^Bl\.?(?=\s*\/|$)/i,"Blanc").replace(/\s*\/\s*/," / "));
        if(vit)put("Vitrage",["Double","Triple","Feuilleté","Phonique","Granité"].find(o=>o.toLowerCase()===vit.toLowerCase())||vit);
        if(+all>0)put("Hauteur d'allège",all)}
      if(Cs.length>=8){const on=Cs.map(x=>x.on);const pose=tun?"Tunnel":on[2]?"Dépose totale":on[1]?"Réno":on[0]?"Neuf applique":"";if(pose&&p.f==="fen")put("Type de pose",pose);
        const sens=on[3]?"TD":on[4]?"TG":on[5]?"Fixe":"";if(sens){if(p.f==="porte")put("Sens d'ouverture (vue int.)",sens==="TD"?"Tirant droit":sens==="TG"?"Tirant gauche":sens);else put("Sens (vue int.)",sens)}if(on[6])put("Ventilation","Aucune");if(on[7])put("Ventilation","Grille")}
      else if(tun&&p.f==="fen")put("Type de pose","Tunnel");
      preRemplir(p);p.devis=devisDe(p,p.v);return p});
    const jl=F.filter(x=>x.k==="ligne"&&x.p===0).sort((a,b)=>a.i-b.i),jc=jl[0]&&/^\d+$/.test(jl[0].v)&&+jl[0].v<30?{c:+jl[0].v,t:+(jl[1]&&jl[1].v)||+jl[0].v}:null;
    return{prod,jeu:jc}}catch(_){return{prod:[],jeu:null}}}
// métré tablette déjà créé : on complète les cases vides avec le métré PDF (sans rien écraser), une seule fois par produit
async function completePdf(){if(!S||ro())return;const j=jobs.get(S.jid);if(!j)return;const P=S.mt.prod.filter(p=>!p.pdf);if(!P.length)return;
  const{prod}=await lignesPdf(j);if(!S||!prod.length)return;let n=0;
  S.mt.prod.forEach((p,k)=>{if(p.pdf)return;const q=prod.find(x=>x.d===p.d&&x.cote===p.cote)||prod.find(x=>x.d===p.d)||(prod.length===S.mt.prod.length?prod[k]:null);p.pdf=1;if(!q)return;
    p.src=p.src||{};for(const[k2,v]of Object.entries(q.v)){if(p.v[k2]===undefined||p.v[k2]===""){p.v[k2]=v;p.src[k2]=v;n++}}
    p.devis={...q.devis,v:{...(p.devis&&p.devis.v||{}),...(q.devis&&q.devis.v||{})}}});
  sched();draw();if(n)toast(n+" informations reprises du métré PDF (coloris, vitrage, allège…) : à vérifier")}
// ---------- la liste du rendez-vous reprise telle quelle (Steven, 31/12/2026 : une seule fiche par affaire, personne ne ressaisit) ----------
// devis.data.fiche.m → produits du métré : ce qui est vendu est rempli, le reste est demandé à Yannick. Une valeur ambiguë n'est jamais
// devinée (radio sans marque, porte qui ouvre vers l'extérieur, coloris « Autre ») : elle reste à choisir et se lit dans « Vendu au client ».
function prodFiche(jid){const d=window.PLN_OK&&typeof chifOf==="function"?chifOf(jid):null;if(!d||!d.fiche||!(d.fiche.m||[]).length)return[];
  const f=fiDe(d),{L,k}=chfOpts(d),gam=(L[k]||{}).g||"",out=[];
  // volet ou store -> produit « occultation » du métré, avec son fournisseur (Steven, 31/12/2026)
  const voProd=(m,el,p0,seul,rep)=>{const v={},put=(a,b)=>{if(b!==""&&b!=null)v[a]=b},x=p0||{},four=seul&&m.four||"",t=voTxt(el,x,seul,seul&&m.cm);fam=voFam(el);if(fam==="occ")put("Produit",VO_MT[el]||el);voMt(el,x,seul,put);const man=seul?x.man:fiVal(f,m,"man");
    const co=x.ci&&x.ci!=="Autre"?x.ci:"",acc=(...a)=>a.filter(Boolean);
    // cotes jamais reprises du devis : elles se mesurent sur place, la cote annoncée reste affichée et sert à l'écart
    if(fam==="garage"){put("Coloris int. / ext.",co&&"extérieur "+co);const o=acc(x.gh==="Oui"&&"Hublots",x.gp&&x.gp!=="Non"&&x.gt!=="Enroulable"&&"Portillon "+(x.gp==="Indépendant"?"indépendant":"incorporé"));if(o.length)put("Options",o)}
    else if(fam==="portail"){if(x.md)put("Modèle et teinte",acc(x.md,co).join(", "));if(x.pv&&x.pv!=="Aucun")put("Accessoires",[x.pv])}
    else if(fam==="occ"&&el!=="Volets battants"){put("Manœuvre",{"Solaire":"Solaire","Filaire":"Moteur filaire"}[man]||"");put("Côté de manœuvre (vue int.)",m.cm)}if(el==="Store banne"){put("Largeur",m.L);put("Avancée",m.H)}if(fam==="veranda")put("Produit",el);
    const p=newProd(rep,[el==="Volets battants"&&x.ma?el+" "+x.ma.toLowerCase():fam==="veranda"?voNom({el,p:x})+(x.im||x.iv?" "+(x.us==="Carport"?(x.im||"").replace("Isolée","Isolé").replace("Adossée","Adossé"):x.im||x.iv).toLowerCase():""):fam==="garage"&&x.gt?el+" "+x.gt.toLowerCase():fam==="portail"&&x.pt?(x.pt==="Portillon"?"Portillon":el+" "+x.pt.toLowerCase()):el,four].filter(Boolean).join(", "),fam,m.L&&m.H?m.L+" × "+m.H:"");p.fid=(m.id||"")+(seul?"":":occ");p.four=four;p.fg=1;p.pdf=1;p.v2=1;p.v=v;p.src={...v};p.devis={f:fam,d:p.d,cote:p.cote,v:Object.fromEntries(Object.entries(v).filter(([k])=>!/^(Dépose|Tableau [LH]|Entre piliers en bas|Hauteur|Largeur|Avancée|Longueur dans la pente)$/.test(k)))};
    p.vendu=[voNom({el,p:x}),four,p.cote&&p.cote+(voPlat(el)?` (largeur × ${voH(el)})`:""),...t,!seul&&el!=="Volets battants"&&man&&"manœuvre "+man.toLowerCase()+(m.cm?" à "+m.cm.toLowerCase():"")].filter(Boolean).join(", ");if((fam==="garage"||el==="Véranda")&&voGarTxt(x))p.vendu+=". Relevé au rendez-vous : "+voGarTxt(x);if(seul&&m.note)p.vnote=m.note;return p};
  f.m.forEach((m,n)=>{if(fiOcc(m)){const nq=Math.min(60,Math.max(1,+m.q||1));for(let c=1;c<=nq;c++)out.push(voProd(m,m.el,m.p,true,(m.piece||m.el)+(nq>1?` ${c}/${nq}`:"")));return}
    const T=m.type||"",aut=T==="Autre",g=q=>aut?"":fiVal(f,m,q),nq=Math.min(60,Math.max(1,+m.q||1)),el=aut?(m.el||"Élément"):T;
    for(let c=1;c<=nq;c++){const fam=aut?(/volet|store|bso|persienne/i.test(el)?"occ":/garage/i.test(el)?"garage":/portail|portillon/i.test(el)?"portail":/v[ée]randa|pergola/i.test(el)?"veranda":"fen"):T==="Porte d'entrée"?"porte":"fen";
      const p=newProd((m.piece||el)+(nq>1?` ${c}/${nq}`:""),[el,m.ob==="Oscillo-battant"?"oscillo-battant":"",m.four||gam].filter(Boolean).join(", "),fam,m.L&&m.H?m.L+" × "+m.H:""),v={},put=(a,b)=>{if(b!==""&&b!=null)v[a]=b};
      p.fid=m.id||"";p.four=m.four||(fam==="occ"?"":gam);p.fg=1;p.pdf=1;p.v2=1;
      // posé à part de la fenêtre (volets battants, BSO, store, volet roulant hors bloc-baie) : sa propre ligne, son propre fournisseur
      const occE=aut?"":VO_OCC[g("occ")]||"",occP=occE&&(f.vo||{})[occE],occS=!!occP&&(occE!=="Volet roulant"||!!occP.vt&&occP.vt!=="Bloc-baie"&&occP.vt!=="Autre");
      const col=[g("ci"),g("ce")],vant=(/(\d) vanta/.exec(T)||[])[1],matt=/internorm/i.test(gam)?"":/technal|k-?line|keller/i.test(gam)?"Alu":"";
      const colr=col[0]&&col[1]&&!col.includes("Autre")?col[0]===col[1]?col[0]:col.join(" / "):"";
      if(fam==="fen"&&!aut){put("Type",T.startsWith("Porte-fenêtre")?"Porte-fenêtre":T.startsWith("Fenêtre")?"Fenêtre":T);put("Vantaux",vant?+vant:T==="Fixe"?1:"");put("Matière",matt);put("Coloris int. / ext.",colr);
        put("Sens (vue int.)",T==="Fixe"?"Fixe":m.vers==="Extérieure"?"":{"Tirant droit":"TD","Tirant gauche":"TG"}[m.sens]||m.sens||"");put("Type de pose",{"Applique":"Neuf applique","Rénovation":"Réno"}[g("pose")]||g("pose"));
        put("Ventilation",g("vent")==="À vérifier"?"":g("vent"));put("Occultation",occS?"Aucune":g("occ")==="Battants"?"Volets battants":g("occ"));put("Petits bois",m.pb||"Non")}
      if(fam==="porte"){put("Matière",matt);put("Modèle",[m.gam,m.mod].filter(Boolean).join(", "));put("Coloris int. / ext. (RAL)",colr);put("Sens d'ouverture (vue int.)",m.vers==="Extérieure"?"":m.sens||"");put("Dormant",g("pose")==="Rénovation"?"Réno + habillages":g("pose")?"Neuf":"")}
      if(!aut){put("Vitrage",g("vitrage"));put("Hauteur d'allège",m.al);const ta=g("tapee");put("Épaisseur d'isolation (doublage)",ta==="Sans"?"0":/^\d+$/.test(ta)?ta:"");
        if(m.seuil)put("Seuil",/encastr/i.test(m.seuil)?"Encastré":/pmr|plat/i.test(m.seuil)?"Extra-plat PMR":/rejingot/i.test(m.seuil)?"Sur rejingot":/standard/i.test(m.seuil)?"Standard":m.seuil);
        if(v["Occultation"]==="Volet roulant"){const z=(f.vo||{})["Volet roulant"]||{};put("Coffre",z.vt==="Bloc-baie"?"Bloc-baie (sur la menuiserie)":"");if(z.ci&&z.ci!=="Autre")put("Coloris du tablier",z.ci);put("Manœuvre",{"Solaire":"Solaire","Filaire":"Moteur filaire"}[g("man")]||"");put("Côté de manœuvre (vue int.)",m.cm)}}
      p.v=v;p.src={...v};p.devis={f:p.f,d:p.d,cote:p.cote,v:Object.fromEntries([...K_DEVIS,"Type de pose","Dormant","Ventilation","Seuil","Petits bois","Côté de manœuvre (vue int.)"].filter(q=>v[q]!==undefined).map(q=>[q,v[q]]))};
      const occ=g("occ"),hab=[["hi","int."],["he","ext."]].filter(([q])=>g(q)&&g(q)!=="Aucun").map(([q,l])=>g(q).toLowerCase()+" "+l);
      p.vendu=[el+(m.ob?" "+m.ob.toLowerCase():""),m.four||gam,p.cote,col.some(Boolean)?col.map((x,q)=>(x==="Autre"?"coloris à préciser":(x||"coloris à préciser").toLowerCase())+(q?" dehors":" dedans")).join(", "):"",m.sens&&m.sens.toLowerCase()+(m.vers?", ouverture "+m.vers.toLowerCase():""),g("vitrage")&&"vitrage "+g("vitrage").toLowerCase(),m.seuil&&"seuil "+String(m.seuil).toLowerCase(),
        occ&&occ!=="Aucune"&&(occ==="Battants"?"volets battants":occ==="BSO"?occ:occ.toLowerCase())+(g("man")&&occ!=="Battants"?" "+g("man").toLowerCase():"")+(m.cm&&occ!=="Battants"?" à "+m.cm.toLowerCase():""),g("pose")&&g("pose").toLowerCase(),hab.length&&"habillages : "+hab.join(", ")].filter(Boolean).join(", ");
      if(m.note)p.vnote=m.note;out.push(p);if(occS)out.push(voProd(m,occE,occP,false,p.r+" · "+occE.toLowerCase().replace("bso","BSO")))}});return out}
window.mtDeFiche=prodFiche;
// ---------- ce qu'il faut commander, produit par produit (docs-chantier.js) ----------
const FOUR=[[/thi[ée]bau[lt]*t/i,"Thiebaut"],[/\bgpf\b/i,"GPF"],[/warema/i,"Warema"],[/\bsppf\b/i,"SPPF"],[/\bflip\b/i,"Flip"],[/technal/i,"Technal"],[/k-?line/i,"K-Line"],[/keller/i,"Keller"],[/internorm/i,"Internorm"],[/r[ée]veau/i,"Réveau"],[/bel'?m\b/i,"Bel'm"],[/pirnar/i,"Pirnar"],[/h[öo]rmann/i,"Hörmann"],[/atlantem/i,"Atlantem"],[/bubendorff/i,"Bubendorff"],[/profalux/i,"Profalux"],[/franciaflex/i,"Franciaflex"],[/\broma\b/i,"Roma"]];
window.mtFour=t=>(FOUR.find(x=>x[0].test(t||""))||[])[1]||"";
// relevés de chantier utiles au métré ou à la pose, pas au fabricant : ils ne partent pas sur la fiche de commande
const PASCMD=/^(Support \(maç|Épaisseur du dormant|Épaisseur du bâti|Tableau [LH]$|Hors tout|Hauteur d'allège|Sol |Épaisseur du futur|Rejingot|Mur porteur|Diagonale |Faux niveau|Hauteur libre au mur|Dalle$|Alimentation élec|Arrivée élec|Dépose$|Hauteur du seuil fini|Prise élec|Ancienne)/;
window.mtLigneCmd=p=>{const v=p.v||{},q={...p,v},cs=fields(q).filter(c=>c.t!=="cmd"&&!((p.f==="fen"||p.f==="porte"||p.f==="occ"||p.f==="garage"||p.f==="portail"||p.f==="veranda")&&PASCMD.test(c.l))),val=c=>{const x=v[c.l];return(Array.isArray(x)?x.join(", "):String(x))+(c.t==="mm"?" mm":"")+(v[c.l+" (autre)"]?" "+v[c.l+" (autre)"]:"")},nul=c=>c.t==="mm"&&+v[c.l]===0||/^(Non|Aucune?|Sans objet)$/.test(v[c.l])&&!/^Motorisation$|^Moteur$/.test(c.l);
  const cote=p.f==="fen"||p.f==="porte",cde=v["Cote de commande"]||"",gx=p.f==="occ"&&gex(v),tab=p.f==="occ"&&v["Largeur entre tableaux"]&&v["Hauteur de tableau"]?"Tableau "+v["Largeur entre tableaux"]+" × "+v["Hauteur de tableau"]+(bat(v)?"\nsans jeu":""):p.f==="garage"?(v["Tableau L"]&&v["Tableau H"]?"Tableau "+v["Tableau L"]+" × "+v["Tableau H"]:""):p.f==="veranda"?(v["Façade : longueur"]&&verProf(v)?"Longueur "+v["Façade : longueur"]+"\n"+(perg(v)?"avancée ":"profondeur ")+verProf(v):""):p.f==="portail"?(v["Entre piliers en bas"]&&v["Hauteur"]?"Entre piliers "+v["Entre piliers en bas"]+"\nhauteur "+v["Hauteur"]:""):p.f==="occ"&&plat(v)&&v["Largeur"]&&v[verr(v)?"Longueur dans la pente":"Avancée"]?"Largeur "+v["Largeur"]+(verr(v)?"\nlongueur ":"\navancée ")+v[verr(v)?"Longueur dans la pente":"Avancée"]:"",gp=p.f==="garage"||p.f==="portail",hab=habRes(p.hab),fx=!["fen","porte"].includes(p.f)&&fixRes(p.fix);
  // fournisseurs habituels des occultations (Steven, 31/12/2026) : repris quand rien d'autre n'est écrit
  const hb=p.f==="occ"&&v["Fabricant"]?v["Fabricant"]:p.f==="veranda"?"Technal":p.f==="garage"?"Hörmann":p.f==="portail"?"Atlantem":p.f!=="occ"?"":bat(v)?(/bois/i.test(v["Matière"]+" "+p.d)?"GPF ou Thiebaut":/alu/i.test(v["Matière"]+" "+p.d)?"Thiebaut":""):bso(v)||plat(v)?"Warema":zip(v)?"Roma":vr(v)&&!kit(v)?"SPPF ou Flip":"";
  return{r:p.r||"",d:p.d||FAM[p.f].n,four:mtFour((p.f==="occ"?p.d+" ":"")+(p.four||""))||(p.f==="occ"?"":p.four)||mtFour(p.d+" "+(v["Gamme / fabricant"]||"")+" "+(v["Modèle"]||""))||hb||p.four||"",cote:p.cote||"",cde:cde||(cote?"":tab||(gp||verr(v)?"":"voir détail")),
    specs:[...cs.filter(c=>fait(q,c)&&!nul(c)&&!(tab&&c.t==="tri")&&!(gx&&/^(Gauche|Droite) : /.test(c.l))).map(c=>[c.l.replace(/ \((vue int\.|doublage|RAL|si besoin)\)/,(m,x)=>x==="vue int."?" (vue de l'intérieur)":""),val(c)]),...(gx?["Gauche","Droite"].map(k=>["Gonds existants, côté "+(k==="Droite"?"droit":"gauche")+" vu de l'extérieur","dessus des gonds depuis l'appui (Z) "+gondsDe(v,k).map(z=>z||"?").join(" / ")+" mm ; axe au bord du tableau (X) "+(v[k+GX]||"?")+" mm ; axe au nu du mur (Y) "+(v[k+GY]||"?")+" mm"]):[]),...(bat(v)?[["Cotes",SANSJEU+" de fonctionnement"]]:[]),...(hab?[["Habillages",hab]]:[]),...(fx?[["Fixations",fx]]:[])],
    manq:[...(cote&&!cde?["Cote de commande"]:p.f==="garage"&&!tab?["Tableau L et H"]:[]),...cs.filter(c=>!c.opt&&!fait(q,c)&&!(c.t==="mm"&&v[c.l]!==undefined&&v[c.l]!=="")).map(c=>c.l)],rem:v.rem||"",ec:[]}};
window.mtCommande=mt0=>{const mt=JSON.parse(JSON.stringify(mt0||{prod:[]}));try{if(mt.gen)genApply(mt)}catch(_){}const X=ecarts(mt);
  return(mt.prod||[]).map(p=>{const l=mtLigneCmd(p),e=X.find(x=>x.r===p.r&&x.d===p.d);l.ec=e?e.items.map(i=>`${i.l} ${i.ap}${i.av?", au devis "+i.av:""}`):[];return l})};
// deux temps pour un produit repris de la fiche : ce qui est vendu (à confirmer), puis ce que le devis ne sait pas
const connu=(p,c)=>!!p.v2&&!!p.conf&&p.conf!=="change"&&p.devis&&p.devis.v[c.l]!==undefined;
// lignes d'un métré PDF (aussi pour le contrôle support d'un chantier passé en neuf, rs.js)
window.mtLignes=(j,d)=>lignesPdf(j,d);
window.mtNew=async jid=>{const j=jobs.get(jid);if(!j)return;
  if(typeof PLN!=="undefined"&&PLN.devisOk==null&&window.plLoad)await plLoad();
  const F=prodFiche(jid),{prod,jeu}=F.length?{prod:F,jeu:null}:await lignesPdf(j);prod.forEach(p=>p.pdf=1);
  const doc={id:"mt-"+Math.random().toString(36).slice(2,12),type:"Métré",name:"Métré tablette",at:today(),by:me||"",size:0,traite:true,mt:{jeu:jeu||{c:5,t:5},prod,cree:today()},rempli:{le:today(),reste:1,total:1}};
  try{await db.doc("chantiers/"+jid).update({docs:[...(j.docs||[]),doc]});j.docs=[...(j.docs||[]),doc];mtOpen(jid,doc.id);
    toast(prod.length?prod.length+" produit"+(prod.length>1?"s repris":" repris")+(F.length?" du rendez-vous":" du métré PDF"):"Métré créé : ajoutez les produits")}
  catch(_){toast("Création impossible : vérifiez la connexion ou vos droits.")}};

// ---------- ouverture ----------
window.mtOpen=(jid,did)=>{const j=jobs.get(jid),d=j&&(j.docs||[]).find(d=>d.id===did);if(!d)return;
  S={jid,did,mt:JSON.parse(JSON.stringify(d.mt||{jeu:{c:5,t:5},prod:[]})),cur:0,dirty:false};S.mt.prod.forEach(p=>{p.et=p.et||{opt:[]};p.et.opt=p.et.opt||[];p.hab=p.hab||[];p.fix=p.fix||[];p.ann=p.ann||[];p.ph=p.ph||[];p.v=p.v||{}});
  let rep=0;if(!ro())S.mt.prod.forEach(p=>{if(p.fg)return;const c=coupeRep(p.r+" "+p.d),f=famGuess(c.d);
    if(f!==p.f&&Object.keys(p.v).every(k=>/^(Tableau|Hors tout|Cote de commande|Type|Vantaux)/.test(k))){p.f=f;p.r=c.r;p.d=c.d;rep++}preRemplir(p);p.fg=1});
  S.mt.prod.forEach(p=>{if(!p.devis&&!p.ajout){p.devis=devisDe(p,{...(p.src||{})});S.conv=1}});
  S.mt.prod.forEach(p=>{if(p.f!=="porte")return;const o=p.v["Sens (vue int.)"];if(o&&!p.v["Sens d'ouverture (vue int.)"]){const n={TD:"Tirant droit",TG:"Tirant gauche"}[o]||o;p.v["Sens d'ouverture (vue int.)"]=n;if(p.src&&p.src["Sens (vue int.)"]){p.src["Sens d'ouverture (vue int.)"]=n}delete p.v["Sens (vue int.)"];S.conv=1}});if(S.conv&&!ro()){delete S.conv;setTimeout(sched,0)}
  // ancien champ « Coloris » du volet battant → « Coloris du volet (RAL) » (18/12/2026)
  S.mt.prod.forEach(p=>{const v=p.v||{};if(v["Coloris"]!=null){if(!v["Coloris du volet (RAL)"])v["Coloris du volet (RAL)"]=v["Coloris"];delete v["Coloris"]}});
  if(!S.mt.gen){genInit(S.mt,j);if(!ro())setTimeout(sched,0);S.cur=-4}else genApply();
  if(!S.mt.prod.length&&S.cur!==-4)S.cur=-2;
  $m("mttitre").textContent="Métré · "+(j.client||"");$m("mtsous").textContent=[j.adresse,j.ville].filter(Boolean).join(", ");
  $m("mtov").hidden=false;$m("mtov").classList.toggle("ro",ro());document.body.style.overflow="hidden";draw();mtDvOuvert();if(rep){sched();toast(rep+" produit"+(rep>1?"s reclassés":" reclassé")+" d'après le devis (volets, stores…)")}completePdf()};
window.mtClose=async()=>{if(!S)return;if(S.dirty||S.saving){for(let n=0;n<40&&S.saving;n++)await new Promise(r=>setTimeout(r,150));if(S.dirty)await save()}const jid=S.jid;S=null;
  if(!ro()&&window.chargeMaj)setTimeout(()=>{chargeMaj(jid);if(window.ficheMaj)ficheMaj(jid)},400);DV.tok++;DV.pages=[];DV.pdf=null;$m("mtdvp").innerHTML="";$m("mtov").hidden=true;document.body.style.overflow=""};

// ---------- affichage ----------
function liste(){const L=$m("mtliste");const P=S.mt.prod;
  const G=genOf(S.mt),gA=G.acc,gOk=ET_K.slice(0,3).every(k=>G.et[k]);
  L.innerHTML=(ro()?"":`<button type="button" class="ajout haut" data-k="-2">＋ Ajouter un élément oublié</button>`)
   +`<button type="button" class="it recap gen ${gOk?"":"ecart"}" data-k="-4" aria-current="${S.cur===-4}"><b>Général du chantier</b><small>${esc2([gA.acces?"accès":"",(gA.prot||[]).length?"protections":"",gOk?"étanchéité":"étanchéité à choisir",G.hab.length?"habillages":""].filter(Boolean).join(" · "))}</small></button>`
   +P.map((p,k)=>{const[a,b]=prog(p);return`<button type="button" class="it" data-k="${k}" aria-current="${k===S.cur}"><b>${esc2(p.r||"Repère à saisir")}</b><small>${esc2(FAM[p.f].n)}${p.ajout?" · ajouté":""}${partic(p)?" · ⚠ particularité":""}${(()=>{const e=ecarts({prod:[p]});return e.length&&!p.ajout?` · <b class="ecn">${e[0].items.length} écart${e[0].items.length>1?"s":""}</b>`:""})()}</small><small>${esc2(p.d)}</small><span class="jauge"><i style="width:${Math.round(100*a/Math.max(1,b))}%"></i></span><small>${a}/${b} points</small></button>`}).join("")
   +(()=>{const n=nEcarts(S.mt);return`<button type="button" class="it recap ${n?"ecart":""}" data-k="-3" aria-current="${S.cur===-3}"><b>${n?"⚠ ":""}Écarts avec le devis${n?" ("+n+")":""}</b><small>${n?"à reporter sur la commande":"aucun pour l'instant"}</small></button>`})()+`<button type="button" class="it recap" data-k="-1" aria-current="${S.cur===-1}"><b>Consommables du chantier</b><small>Totaux calculés</small></button>`+(ro()?"":`<button type="button" class="ajout" data-k="-2">+ Ajouter un produit</button>`);
  L.querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>{S.cur=+b.dataset.k;draw();dvSuivre();$m("mtfiche").scrollTop=0});
  const t=P.reduce((s,p)=>{const[a,b]=prog(p);return[s[0]+a,s[1]+b]},[0,0]);$m("mtglob").textContent=`${t[0]}/${t[1]} points relevés`}
function draw(){if(S.mt.gen)genApply();liste();const f=$m("mtfiche");f.innerHTML="";$m("mtjc").value=S.mt.jeu.c;$m("mtjt").value=S.mt.jeu.t;
  if(S.cur===-3){const E=ecarts(S.mt);f.innerHTML=`<div class="ftete"><h2>Écarts avec le devis</h2></div><p class="sub">Tout ce que le métré change par rapport au devis : à reporter sur la commande avant de valider l'ARC. Toute différence de dimension entre la cote du devis et la cote de commande est signalée, même d'un millimètre.</p>${E.length?`<div class="mtlire">${ecartsHtml(E,"")}</div>`:`<p class="sub">Aucun écart pour l'instant.</p>`}`;return}
  if(S.cur===-4){general(f);return}
  if(S.cur===-1){recap(f);return}if(S.cur===-2||!S.mt.prod[S.cur]){ajout(f);return}
  const p=S.mt.prod[S.cur],simple=!!p.v2;
  if(simple){const h=document.createElement("div");h.className="ftete simple";h.innerHTML=`<h2>${esc2(p.r||"Repère à saisir")}</h2><span class="sub">produit ${S.cur+1} sur ${S.mt.prod.length}</span>`;f.appendChild(h);
    const v=document.createElement("section");v.className="vendu"+(p.conf?"":" vide");v.innerHTML=`<b>Vendu au client</b><p>${esc2(p.vendu||p.d)}</p>${p.vnote?`<p><b>À savoir :</b> ${esc2(p.vnote)}</p>`:""}<div class="seg" role="group" aria-label="Est-ce toujours bon ?"><span>Est-ce toujours bon ?</span>${[["oui","Oui, conforme"],["change","Quelque chose change"]].map(([k,l])=>`<button type="button" data-conf="${k}" aria-pressed="${p.conf===k}">${l}</button>`).join("")}</div>`;
    v.querySelectorAll("[data-conf]").forEach(b=>b.onclick=()=>{if(ro())return;p.conf=b.dataset.conf;sched();draw()});f.appendChild(v)}
  const t=document.createElement("div");t.className="ftete";
  t.innerHTML=`<label class="ch"><span>Repère</span><input type="text" data-x="r" value="${esc2(p.r)}"></label><label class="ch"><span>Désignation</span><input type="text" data-x="d" value="${esc2(p.d)}"></label><label class="ch"><span>Famille</span><select class="sel" data-x="f">${Object.entries(FAM).map(([k,F])=>`<option value="${k}" ${k===p.f?"selected":""}>${esc2(F.n)}</option>`).join("")}</select></label><label class="ch"><span>Cote devis</span><input type="text" data-x="cote" value="${esc2(p.cote)}"></label>`;
  t.querySelectorAll("[data-x]").forEach(e=>{const k=e.dataset.x;e.oninput=e.onchange=()=>{p[k]=e.value;sched();if(k==="f")draw();else liste()}});
  if(simple){if(p.conf==="change"){const x=document.createElement("details");x.className="grp";x.innerHTML="<summary>Repère, désignation, famille</summary>";x.appendChild(t);f.appendChild(x)}}else f.appendChild(t);
  {const E=ecarts({prod:[p]});if(E.length){const b=document.createElement("div");b.className="alerte";b.innerHTML="<b>Différent du devis :</b> "+E[0].items.map(i=>esc2(i.l)+" : "+esc2(i.av)+" → <b>"+esc2(i.ap)+"</b>").join(" · ");f.appendChild(b)}}
  const bes=[];
  grps(p).forEach(([titre,cs0])=>{const cs=simple?cs0.filter(c=>{if(!p.conf&&p.devis.v[c.l]!==undefined||connu(p,c)&&JSON.stringify(p.v[c.l])===JSON.stringify(p.devis.v[c.l]))return false;if(c.opt&&!c.vu&&!fait(p,c)){bes.push(c);return false}return true}):cs0;if(!cs.length)return;const g=document.createElement("section");g.className="grp";g.innerHTML=`<h3>${esc2(titre)}</h3>`;const d=document.createElement("div");d.className="champs";cs.forEach(c=>d.appendChild(champ(p,c)));g.appendChild(d);f.appendChild(g)});
  if(bes.length){const x=document.createElement("details");x.className="grp";x.open=S.bes===p.k;x.ontoggle=()=>{S.bes=x.open?p.k:null};x.innerHTML=`<summary>Si besoin : ${esc2(bes.slice(0,4).map(c=>c.l.toLowerCase()).join(", "))}${bes.length>4?"…":""}</summary>`;const d=document.createElement("div");d.className="champs";bes.forEach(c=>d.appendChild(champ(p,c)));x.appendChild(d);f.appendChild(x)}
  if(ETF.includes(p.f)){f.appendChild(habBloc(p));f.appendChild(coupeBloc(p));f.appendChild(etBloc(p))}
  f.appendChild(fixBloc(p));if(!ETF.includes(p.f))f.appendChild(coupeBloc(p));
  f.appendChild(photoBloc(p));
  if(simple){const P=S.mt.prod,nx=P.findIndex((q,k)=>k>S.cur&&prog(q)[0]<prog(q)[1]),b=document.createElement("button");b.type="button";b.className="b1 suite";const k=nx>=0?nx:-3;b.textContent=k===-3?"Voir les écarts avec le devis":"Suivant : "+(P[k].r||P[k].d);b.onclick=()=>{S.cur=k;draw();$m("mtfiche").scrollTop=0};f.appendChild(b)}
  if(!ro()){const z=document.createElement("div");z.className="acts";z.innerHTML=`<button type="button" class="b2" data-a="dup">Dupliquer ce produit</button><button type="button" class="b2 rouge" data-a="del">Supprimer ce produit</button>`;
    z.querySelector('[data-a="dup"]').onclick=()=>{const c=JSON.parse(JSON.stringify(p));c.k=Math.random().toString(36).slice(2,9);c.ann=[];c.ph=[];c.r=p.r+" (copie)";S.mt.prod.splice(S.cur+1,0,c);S.cur++;sched();draw();$m("mtfiche").scrollTop=0};
    z.querySelector('[data-a="del"]').onclick=()=>{if(!confirm("Supprimer « "+(p.r||p.d)+" » du métré ?"))return;if(!p.ajout)(S.mt.retires=S.mt.retires||[]).push({r:p.r,d:p.d,cote:p.cote,le:today()});S.mt.prod.splice(S.cur,1);S.cur=Math.min(S.cur,S.mt.prod.length-1);if(S.cur<0)S.cur=-2;sched();draw()};f.appendChild(z)}}
function champ(p,c){const w=document.createElement("div");w.className="ch"+(c.t==="t"&&/^Accès|Façade|Pignons/.test(c.l)?" large":"")+(!c.opt&&!fait(p,c)?" vide":"");w.innerHTML=`<span>${esc2(c.l)}${c.opt&&!c.vu?' <small>(si besoin)</small>':""}</span>${c.h?`<small class="sub">${esc2(c.h)}</small>`:""}`;
  const set=v=>{p.v[c.l]=v;if(p.src)delete p.src[c.l];w.classList.remove("prop");sched();liste()};
  if(c.t==="mm"){const d=document.createElement("div");d.className="mm";const i=document.createElement("input");i.type="text";i.inputMode="numeric";i.value=p.v[c.l]||"";i.setAttribute("aria-label",c.l);
    i.oninput=()=>{set(i.value.replace(/\D/g,""));i.value=p.v[c.l];w.classList.toggle("vide",!c.opt&&!i.value)};i.onchange=()=>redraw();d.append(i,Object.assign(document.createElement("em"),{textContent:"mm"}));w.appendChild(d)}
  if(c.t==="tri"){const k=c.l+" · mesures",arr=(p.v[k]||["","",""]).slice(),d=document.createElement("div");d.className="tri";
    c.sub.forEach((sb,n)=>{const z=document.createElement("label");z.innerHTML=`<small>${esc2(sb)}</small>`;const m=document.createElement("div");m.className="mm";const i=document.createElement("input");i.type="text";i.inputMode="numeric";i.value=arr[n]||"";i.setAttribute("aria-label",c.l+" "+sb);
      i.oninput=()=>{arr[n]=i.value.replace(/\D/g,"");i.value=arr[n];p.v[k]=arr.slice();const ok=arr.filter(Boolean).map(Number);p.v[c.l]=ok.length?String(Math.min(...ok)):"";h.innerHTML=ok.length?`Retenue (la plus petite) : <b>${p.v[c.l]} mm</b>`:"3 mesures, la plus petite est retenue";w.classList.toggle("vide",!c.opt&&!ok.length);sched();liste()};
      i.onchange=()=>redraw();m.append(i,Object.assign(document.createElement("em"),{textContent:"mm"}));z.appendChild(m);d.appendChild(z)});
    const h=document.createElement("small");h.className="sub";const ok=arr.filter(Boolean);h.innerHTML=ok.length?`Retenue (la plus petite) : <b>${p.v[c.l]} mm</b>`:"3 mesures, la plus petite est retenue";w.append(d,h);w.classList.add("large")}
  if(c.t==="t"){const i=document.createElement("input");i.type="text";i.value=p.v[c.l]||"";i.setAttribute("aria-label",c.l);i.oninput=()=>{set(i.value);w.classList.toggle("vide",!c.opt&&!i.value)};w.appendChild(i)}
  if(c.t==="cmd"){const L=+p.v["Tableau L"],H=+p.v["Tableau H"],J=S.mt.jeu,prop=L&&H?`${L-2*J.c} × ${H-J.t}`:"";const i=document.createElement("input");i.type="text";i.value=p.v[c.l]||"";i.placeholder=prop||"L × H";i.setAttribute("aria-label",c.l);
    i.oninput=()=>{set(i.value);w.classList.toggle("vide",!i.value)};const h=document.createElement("small");h.className="sub";h.dataset.cmdh="1";
    h.innerHTML=prop?`Calcul : tableau − ${J.c} mm par côté, − ${J.t} mm en tête = <b>${prop}</b> `:"Saisissez le tableau pour avoir le calcul";
    if(prop&&!ro()&&p.v[c.l]!==prop){const b=document.createElement("button");b.type="button";b.className="b2 mini";b.textContent="Reprendre";b.onclick=()=>{set(prop);draw()};h.appendChild(b)}w.append(i,h)}
  if(c.t==="n"){const d=document.createElement("div");d.className="pas";const v=()=>+p.v[c.l]||0;d.innerHTML=`<button type="button" aria-label="moins">−</button><b>${v()||"–"}</b><button type="button" aria-label="plus">+</button>`;const[m,,pl]=d.children;m.onclick=()=>{set(Math.max(0,v()-1)||"");draw()};pl.onclick=()=>{set(v()+1);draw()};w.appendChild(d)}
  if(c.t==="c"||c.t==="m"){const d=document.createElement("div");d.className="seg";c.o.forEach(o=>{const b=document.createElement("button");b.type="button";b.textContent=o;const on=c.t==="m"?(p.v[c.l]||[]).includes(o):p.v[c.l]===o;b.setAttribute("aria-pressed",on);
    b.onclick=()=>{if(c.t==="m"){const a=new Set(p.v[c.l]||[]);a.has(o)?a.delete(o):a.add(o);set([...a])}else set(p.v[c.l]===o?"":o);draw()};d.appendChild(b)});w.appendChild(d);
    if(c.t==="c")autre(w,d,c.o,()=>p.v[c.l]||"",v=>set(v));else autreM(w,()=>p.v[c.l+" (autre)"]||"",v=>{p.v[c.l+" (autre)"]=v;sched()})}
  if(p.src&&p.src[c.l]!==undefined&&JSON.stringify(p.src[c.l])===JSON.stringify(p.v[c.l]))w.classList.add("prop");
  return w}
// bouton « Autre… » : une case pour écrire soi-même (RAL, référence, produit non répertorié) ; la valeur tapée remplace le choix
function autre(w,d,opts,get,set){const v=get(),perso=v&&!opts.includes(v),b=document.createElement("button");b.type="button";b.textContent=perso?"Autre : "+v:"Autre…";b.setAttribute("aria-pressed",!!perso);d.appendChild(b);
  const i=document.createElement("input");i.type="text";i.placeholder="Écrire (RAL, référence, autre choix…)";i.value=perso?v:"";i.hidden=!perso;i.className="autre";w.appendChild(i);
  b.onclick=()=>{i.hidden=false;i.focus()};i.oninput=()=>{set(i.value.trim());b.textContent=i.value.trim()?"Autre : "+i.value.trim():"Autre…";b.setAttribute("aria-pressed",!!i.value.trim());d.querySelectorAll("button").forEach(x=>{if(x!==b)x.setAttribute("aria-pressed","false")})}}
function autreM(w,get,set){const i=document.createElement("input");i.type="text";i.className="autre";i.placeholder="Autre (écrire)…";i.value=get();i.oninput=()=>set(i.value.trim());w.appendChild(i)}
function sel(opts,val,lab,on){const e=document.createElement("select");e.className="sel";e.setAttribute("aria-label",lab);e.innerHTML=`<option value="">${esc2(lab)}…</option>`+opts.map(o=>`<option ${o===val?"selected":""}>${esc2(o)}</option>`).join("");e.onchange=()=>on(e.value);return e}
function segIn(lab,opts,get,setv,multi,getA,setA,oblig){const w=document.createElement("div");w.className="ch"+(oblig&&!get()?" vide":"");w.innerHTML=`<span>${esc2(lab)}</span>`;const d=document.createElement("div");d.className="seg";
  opts.forEach(o=>{const b=document.createElement("button");b.type="button";b.textContent=o;const v=get()||(multi?[]:"");b.setAttribute("aria-pressed",multi?v.includes(o):v===o);b.onclick=()=>{if(multi){const a=new Set(get()||[]);a.has(o)?a.delete(o):a.add(o);setv([...a])}else setv(get()===o?"":o);sched();draw()};d.appendChild(b)});w.appendChild(d);
  if(!multi)autre(w,d,opts,()=>get()||"",v=>{setv(v);sched()});else if(getA)autreM(w,getA,v=>{setA(v);sched()});return w}
function herite(p,key,res){const w=document.createElement("div");w.className="herite"+(p[key]===false?" part":"");
  if(p[key]!==false){w.innerHTML=`<p>✓ <b>Comme le général du chantier</b> : ${esc2(res||"rien de choisi pour l'instant dans « Général du chantier »")}</p>`+(ro()?"":`<button type="button" class="b2">Particularité pour ce produit</button>`);
    const b=w.querySelector("button");if(b)b.onclick=()=>{p[key]=false;sched();draw()}}
  else{w.innerHTML=`<p>⚠ <b>Particularité de ce produit</b> : différent du général du chantier</p>`+(ro()?"":`<button type="button" class="b2">Revenir au général</button>`);
    const b=w.querySelector("button");if(b)b.onclick=()=>{delete p[key];genApply();sched();draw()}}
  return w}
const herit=p=>!!p.k&&ETF.includes(p.f)&&!!S.mt.gen;
function habBloc(p){const g=document.createElement("section");g.className="grp";
  if(!p.k){g.innerHTML=`<h3>Habillages habituels du chantier</h3><p class="sub">Les positions et profils posés sur la plupart des menuiseries. Chaque produit les reprend ; une menuiserie différente se règle dans sa fiche (« Particularité »).</p>`}
  else{g.innerHTML=`<h3>Habillages</h3>`;if(herit(p)){g.appendChild(herite(p,"habG",habRes(genOf(S.mt).hab)||"aucun habillage"));if(p.habG!==false)return g}
    g.insertAdjacentHTML("beforeend",`<p class="sub">Autant de lignes que nécessaire : plats et cornières de dimensions et de coloris différents. La longueur est calculée sur le tableau.</p>`)}
  const[L,H]=dims(p);
  p.hab.forEach((h,k)=>{const r=document.createElement("div");r.className="hl";const ml=L&&H&&HAB_POS[h.pos]?HAB_POS[h.pos](L,H):0;
    r.append(sel(Object.keys(HAB_POS),h.pos,"Position",v=>{h.pos=v;sched();draw()}),sel([...HAB_PROF,"Autre profil"],h.p,"Profil",v=>{h.p=v;sched();draw()}),sel(HAB_COLS,h.c,"Coloris",v=>{h.c=v;sched();draw()}));
    const m=document.createElement("span");m.className="ml";m.textContent=ml?mlf(ml):"–";const x=document.createElement("button");x.type="button";x.className="x";x.textContent="×";x.setAttribute("aria-label","Retirer cet habillage");x.onclick=()=>{p.hab.splice(k,1);sched();draw()};r.append(m,x);g.appendChild(r);
    if(h.p==="Autre profil"){const i=document.createElement("input");i.type="text";i.className="autre";i.placeholder="Profil : ex. cornière 25×45, plat 120, tôle pliée en Z…";i.value=h.pa||"";i.oninput=()=>{h.pa=i.value;sched()};g.appendChild(i)}
    if(h.c==="Autre RAL"){const i=document.createElement("input");i.type="text";i.className="autre";i.placeholder="RAL ou référence du coloris (ex. RAL 7022 sablé, HM819)";i.value=h.r||"";i.oninput=()=>{h.r=i.value;sched()};g.appendChild(i)}});
  const a=document.createElement("button");a.type="button";a.className="plus";a.textContent="+ Ajouter un habillage";a.onclick=()=>{p.hab.push({pos:"",p:"",c:"",r:""});sched();draw()};g.appendChild(a);return g}
function etBloc(p){const e=p.et,g=document.createElement("section");g.className="grp";g.innerHTML=p.k?`<h3>Étanchéité et options de pose</h3>`:`<h3>Étanchéité du chantier</h3><p class="sub">Pour toutes les menuiseries, sauf particularité notée dans la fiche du produit.</p>`;const d=document.createElement("div");d.className="champs";
  const h=herit(p);if(h)g.appendChild(herite(p,"etG",etRes(genOf(S.mt).et)));
  if(!h||p.etG===false)d.append(segIn("Compribande",[...Object.keys(COMP),"Aucune"],()=>e.comp,v=>e.comp=v,false,null,null,true),segIn("Silicone extérieur : teinte",SIL,()=>e.silE,v=>e.silE=v,false,null,null,true),segIn("Silicone intérieur",["Blanc","Idem ext.","Aucun"],()=>e.silI,v=>e.silI=v,false,null,null,true),
    segIn("Mousse PU",["Normale","Coupe-feu","Aucune"],()=>e.mou,v=>e.mou=v),segIn("Membrane",["Aucune","ME111","ME220","Techpro intérieure"],()=>e.mem,v=>e.mem=v));
  if(!p.k){g.appendChild(d);return g}
  d.append(segIn("Options",["Création de rejingot","Délignage des cochonnets","Modification du sol intérieur"],()=>e.opt,v=>e.opt=v,true,()=>e.optA||"",v=>e.optA=v));
  g.appendChild(d);
  if((e.opt||[]).includes("Modification du sol intérieur")){const w=document.createElement("div");w.className="ch";w.innerHTML="<span>Hauteur de modification du sol</span>";const m=document.createElement("div");m.className="mm";const i=document.createElement("input");i.type="text";i.inputMode="numeric";i.value=e.sol||"";i.oninput=()=>{e.sol=i.value.replace(/\D/g,"");i.value=e.sol;sched()};m.append(i,Object.assign(document.createElement("em"),{textContent:"mm"}));w.appendChild(m);g.appendChild(w)}
  return g}
function fixBloc(p){const g=document.createElement("section");g.className="grp";g.innerHTML=p.k?`<h3>Fixations</h3>`:`<h3>Fixations habituelles</h3><p class="sub">Quantité <b>par menuiserie</b> : elle est multipliée par le nombre de menuiseries pour la feuille de chargement.</p>`;
  if(herit(p)){g.appendChild(herite(p,"fixG",fixRes(genOf(S.mt).fix)&&fixRes(genOf(S.mt).fix)+" (par menuiserie)"));if(p.fixG!==false)return g}
  p.fix.forEach((v,k)=>{const r=document.createElement("div");r.className="hl";if(v.t==="Autre")setTimeout(()=>{const i=document.createElement("input");i.type="text";i.className="autre";i.placeholder="Quelle fixation ? (référence, longueur)";i.value=v.ta||"";i.oninput=()=>{v.ta=i.value;sched()};r.after(i)});const q=document.createElement("input");q.type="text";q.inputMode="numeric";q.placeholder="Qté";q.value=v.q||"";q.setAttribute("aria-label","Quantité");q.oninput=()=>{v.q=q.value.replace(/\D/g,"");q.value=v.q;sched()};
    const x=document.createElement("button");x.type="button";x.className="x";x.textContent="×";x.setAttribute("aria-label","Retirer");x.onclick=()=>{p.fix.splice(k,1);sched();draw()};
    r.append(sel(Object.keys(VIS),v.t,"Type",t=>{v.t=t;v.l=String((VIS[t]||[""])[0]);sched();draw()}),sel((VIS[v.t]||[]).map(n=>n==="—"?"—":n+" mm"),v.l==="—"?"—":v.l+" mm","Longueur",l=>{v.l=l.replace(" mm","");sched()}),q,document.createElement("span"),x);g.appendChild(r)});
  const a=document.createElement("button");a.type="button";a.className="plus";a.textContent="+ Ajouter une fixation";a.onclick=()=>{p.fix.push({t:"Vis béton",l:"80",q:""});sched();draw()};g.appendChild(a);return g}
function photoBloc(p){const g=document.createElement("section");g.className="grp";g.innerHTML=`<h3>Photos et remarques</h3>`;const ph=document.createElement("div");ph.className="photo";
  if(!ro()){const l=document.createElement("label");l.textContent="📷 Photo";const i=document.createElement("input");i.type="file";i.accept="image/*";i.multiple=true;i.hidden=true;
    const envoi=async fs=>{for(const fl of fs){try{const b=await shrink(fl,3000,.88);const r=await assets.upload(new File([b],"metre-"+(p.r||"photo")+".jpg",{type:"image/jpeg"}));p.ph.push(r.id);sched();draw()}catch(_){toast("Photo non envoyée (réseau ?)")}}};
    i.onchange=()=>{const fs=[...i.files];i.value="";envoi(fs)};l.appendChild(i);
    l.addEventListener("click",e=>{if(e.target===i||!window.appCam)return;e.preventDefault();appCam(envoi,{titre:"Photos · "+(p.r||p.d||"produit"),repli:()=>i.click()})});
    const g=document.createElement("label");g.className="sub";g.innerHTML="ou <u>choisir dans la galerie</u>";const gi=document.createElement("input");gi.type="file";gi.accept="image/*";gi.multiple=true;gi.hidden=true;gi.onchange=()=>{const fs=[...gi.files];gi.value="";envoi(fs)};g.appendChild(gi);ph.append(l,g)}
  p.ph.forEach(id=>{const a=document.createElement("a");a.href="#";a.className="th";const im=new Image();im.alt="Photo "+(p.r||"");a.appendChild(im);
    a.onclick=e=>{e.preventDefault();phOuvre(id)};if(window.sbClient)phLien(id).then(u=>{im.src=u}).catch(()=>{im.alt="Photo introuvable"});ph.appendChild(a)});
  const rq=document.createElement("textarea");rq.placeholder="Remarque pour la commande ou pour les poseurs";rq.value=p.v.rem||"";rq.oninput=()=>{p.v.rem=rq.value;sched()};g.append(ph,rq);return g}

// ---------- coupes de principe : les habillages se dessinent à leur place ----------
function couvre(pos){const s=/ext/.test(pos||"")?"e":"i";if(/^Tour/.test(pos))return["m"+s,"h"+s];if(/^Montants/.test(pos))return["m"+s];if(/^Haut/.test(pos))return["h"+s];if(/^Bas/.test(pos))return["b"+s];return[]}
const GEO={he:{c:d=>`${118-d},${117-d} ${147-d},${117-d} ${147-d},142`,pl:d=>`112,${117-d} 150,${117-d}`,lx:12,ly:150,hx:135,hy:132},
 be:{c:d=>`${118-d},${323+d} ${147-d},${323+d} ${147-d},298`,pl:d=>`112,${323+d} 150,${323+d}`,lx:12,ly:282,hx:135,hy:308},
 hi:{c:d=>`${202+d},${117-d} ${177+d},${117-d} ${177+d},142`,pl:d=>`174,${117-d} 206,${117-d}`,lx:208,ly:150,hx:190,hy:132},
 bi:{c:d=>`${202+d},${323+d} ${177+d},${323+d} ${177+d},298`,pl:d=>`174,${323+d} 206,${323+d}`,lx:208,ly:282,hx:190,hy:308},
 me:{c:d=>`${137-d},92 ${137-d},${125-d} 168,${125-d}`,pl:d=>`${137-d},88 ${137-d},128`,lx:180,ly:70,hx:122,hy:110},
 mi:{c:d=>`${137-d},206 ${137-d},${153+d} 168,${153+d}`,pl:d=>`${137-d},152 ${137-d},206`,lx:180,ly:205,hx:122,hy:178}};
const habProf=h=>h.p==="Autre profil"?(h.pa||"profil à préciser"):(h.p||"profil ?"),habCol=h=>h.c==="Autre RAL"?(h.r||"RAL ?"):(h.c||"coloris ?");
function trace(p,keys,plus){const par={};p.hab.forEach(h=>couvre(h.pos).forEach(sp=>{(par[sp]=par[sp]||[]).push(h)}));let o="";
  keys.forEach(sp=>{const G=GEO[sp],hs=par[sp]||[];
    hs.forEach((h,n)=>{const d=n*6,pts=/^Plat/.test(h.p)?G.pl(d):G.c(d),hk=p.hab.indexOf(h);
      const t=habProf(h).replace(/^Cornière |^Plat /,"")+" · "+habCol(h);
      o+=`<g class="hh"${plus?` tabindex="0" role="button" aria-label="Modifier l'habillage ${esc2(h.pos||"")}"`:""} data-hk="${hk}" data-sp="${sp}"><polyline points="${pts}" fill="none" stroke="#1f5fbf" stroke-width="4.5"/><polyline points="${pts}" fill="none" stroke="transparent" stroke-width="16"/><text x="${G.lx}" y="${G.ly+n*14}" font-size="10.5" font-weight="700" fill="#1f5fbf">${esc2(t)}</text></g>`});
    if(!hs.length&&plus)o+=`<g class="hs" tabindex="0" role="button" data-sp="${sp}" aria-label="Ajouter un habillage ${SPOT[sp]}"><circle cx="${G.hx}" cy="${G.hy}" r="11" fill="#fff" stroke="#9aa3b0" stroke-dasharray="3 2"/><text x="${G.hx}" y="${G.hy+5}" text-anchor="middle" font-size="16" fill="#566070">+</text></g>`});return o}
const HACH=id=>`<defs><pattern id="${id}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" stroke="#9aa3b0" stroke-width="1.2"/></pattern></defs>`;
function svgV(p,plus,u){const reno=/Réno/.test(p.v["Type de pose"]||p.v["Dormant"]||""),iso=+p.v["Épaisseur d'isolation (doublage)"]||0;
  if(p.f==="porte"||porteF(p.v))return svgVPorte(p,plus,u,reno,iso);
  return`<svg viewBox="0 0 320 440" role="img" aria-label="Coupe verticale">${HACH("hv"+u)}<text x="14" y="18" font-size="11" font-weight="700" fill="#566070">EXT.</text><text x="280" y="18" font-size="11" font-weight="700" fill="#566070">INT.</text>
  <rect x="40" y="26" width="130" height="90" fill="url(#hv${u})" stroke="#10407e"/>${iso?`<rect x="170" y="26" width="28" height="90" fill="#f3e6a6" stroke="#10407e"/><text x="184" y="70" font-size="9" text-anchor="middle" fill="#566070" transform="rotate(-90 184 70)">doublage ${iso}</text>`:""}
  ${reno?`<rect x="143" y="116" width="9" height="208" fill="#d9c7a5" stroke="#8a7350"/>`:""}<rect x="${reno?152:148}" y="116" width="22" height="208" fill="#7d8794"/><line x1="${reno?163:159}" y1="132" x2="${reno?163:159}" y2="308" stroke="#7fb0e0" stroke-width="3"/>
  <rect x="40" y="324" width="130" height="100" fill="url(#hv${u})" stroke="#10407e"/>${iso?`<rect x="170" y="324" width="28" height="100" fill="#f3e6a6" stroke="#10407e"/>`:""}<polygon points="10,330 40,324 40,334 10,338" fill="#c9d1dc"/>
  ${reno?`<text x="60" y="436" font-size="9" fill="#8a7350">beige : ancien dormant conservé (réno)</text>`:""}${trace(p,["he","be","hi","bi"],plus)}</svg>`}
// porte d'entrée, porte-fenêtre, coulissant : la menuiserie descend jusqu'au sol, seuil, rejingot, futur sol à déduire
function svgVPorte(p,plus,u,reno,iso){const v=p.v,fs=futur(v),ep=+v["Épaisseur du futur sol"]||0,rej=v["Rejingot / appui extérieur"],hab=v["Habillage du seuil"],seuil=v["Seuil"]||"à préciser";
  const yS=fs?312:324,x0=reno?152:148;
  return`<svg viewBox="0 0 320 440" role="img" aria-label="Coupe verticale">${HACH("hv"+u)}<text x="14" y="18" font-size="11" font-weight="700" fill="#566070">EXT.</text><text x="280" y="18" font-size="11" font-weight="700" fill="#566070">INT.</text>
  <rect x="40" y="26" width="130" height="90" fill="url(#hv${u})" stroke="#10407e"/>${iso?`<rect x="170" y="26" width="28" height="90" fill="#f3e6a6" stroke="#10407e"/><text x="184" y="70" font-size="9" text-anchor="middle" fill="#566070" transform="rotate(-90 184 70)">doublage ${iso}</text>`:""}
  ${reno?`<rect x="143" y="116" width="9" height="${yS-122}" fill="#d9c7a5" stroke="#8a7350"/>`:""}<rect x="${x0}" y="116" width="22" height="${yS-122}" fill="#7d8794"/><line x1="${x0+11}" y1="132" x2="${x0+11}" y2="${yS-16}" stroke="#7fb0e0" stroke-width="3"/>
  <rect x="${x0-4}" y="${yS-6}" width="30" height="6" fill="#566070"/>${T_(x0-6,yS-12,"seuil : "+(seuil).toLowerCase(),'text-anchor="end" font-weight="700"')}
  <rect x="10" y="330" width="300" height="94" fill="url(#hv${u})" stroke="#10407e"/>${T_(180,414,"dalle")}
  <rect x="170" y="324" width="140" height="6" fill="#c9d1dc"/>${fs?`<rect x="170" y="${324-Math.max(8,Math.min(24,ep/4))}" width="140" height="${Math.max(8,Math.min(24,ep/4))}" fill="#f6e7c8" stroke="#c96a2c" stroke-dasharray="4 3"/>${T_(200,306,"futur sol "+(ep?ep+" mm":"?")+(v["Sol à déduire de la hauteur"]==="Oui"?" · à déduire":""),'fill="#c96a2c" font-weight="700"')}`:T_(200,320,"sol fini int.")}
  <rect x="10" y="${rej==="À créer"?316:324}" width="${x0-14}" height="${rej==="À créer"?14:6}" fill="${rej==="À créer"?"#fbe3d3":"#c9d1dc"}" stroke="${rej==="À créer"?"#c96a2c":"none"}" ${rej==="À créer"?'stroke-dasharray="4 3"':""}/>${T_(14,rej==="À créer"?310:318,rej==="À créer"?"rejingot à créer":rej==="Existant"?"rejingot existant":"sol ext.")}
  ${hab&&hab!=="Aucun"?`<polyline points="${x0-18},${yS+1} ${x0-2},${yS+1} ${x0-2},${yS-14}" fill="none" stroke="#1f5fbf" stroke-width="4.5"/>${T_(16,yS+22,"habillage seuil : "+hab.toLowerCase(),'fill="#1f5fbf" font-weight="700"')}`:""}
  ${reno?`<text x="60" y="436" font-size="9" fill="#8a7350">beige : ancien dormant conservé (réno)</text>`:""}${trace(p,["he","hi"],plus)}</svg>`}
function svgH(p,plus,u){const reno=/Réno/.test(p.v["Type de pose"]||p.v["Dormant"]||""),iso=+p.v["Épaisseur d'isolation (doublage)"]||0;
  return`<svg viewBox="0 0 320 300" role="img" aria-label="Coupe horizontale">${HACH("hh"+u)}<text x="280" y="22" font-size="11" font-weight="700" fill="#566070">EXT.</text><text x="280" y="290" font-size="11" font-weight="700" fill="#566070">INT.</text>
  <rect x="20" y="40" width="120" height="${iso?110:150}" fill="url(#hh${u})" stroke="#10407e"/>${iso?`<rect x="20" y="150" width="120" height="50" fill="#f3e6a6" stroke="#10407e"/><text x="80" y="180" font-size="9" text-anchor="middle" fill="#566070">doublage ${iso}</text>`:""}
  ${reno?`<rect x="140" y="118" width="34" height="9" fill="#d9c7a5" stroke="#8a7350"/>`:""}<rect x="140" y="127" width="34" height="24" fill="#7d8794"/><line x1="174" y1="139" x2="312" y2="139" stroke="#7fb0e0" stroke-width="3"/>${trace(p,["me","mi"],plus)}</svg>`}
// les annotations sont gardées en coordonnées relatives (0 à 1) d'un cadre de proportions fixes : même dessin à l'écran et à l'impression
// ---------- croquis propres à chaque produit (volets, stores, garage, portail) ----------
const mmv=(v,k)=>v[k]?v[k]+" mm":"…";
const DEFS=u=>`<defs><pattern id="hz${u}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" stroke="#9aa3b0" stroke-width="1.2"/></pattern><pattern id="tl${u}" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r=".9" fill="#7d8794"/></pattern><marker id="fl${u}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="#10407e"/></marker></defs>`;
const coteH=(u,x1,x2,y,t)=>`<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="#10407e" marker-start="url(#fl${u})" marker-end="url(#fl${u})"/><text x="${(x1+x2)/2}" y="${y+13}" font-size="11" font-weight="700" text-anchor="middle" fill="#10407e">${esc2(t)}</text>`;
const coteV=(u,x,y1,y2,t)=>`<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="#10407e" marker-start="url(#fl${u})" marker-end="url(#fl${u})"/><text x="${x+5}" y="${(y1+y2)/2}" font-size="11" font-weight="700" fill="#10407e" transform="rotate(90 ${x+5} ${(y1+y2)/2})" text-anchor="middle">${esc2(t)}</text>`;
const T_=(x,y,t,o="")=>`<text x="${x}" y="${y}" font-size="10" fill="#566070" ${o}>${esc2(t)}</text>`;
const motor=v=>/Moteur|Radio|Solaire/.test(v["Manœuvre"]||"");
function manoeuvre(v,xg,xd,y){const c=v["Côté de manœuvre (vue int.)"],x=c==="Gauche"?xg:c==="Droite"?xd:null,a=v["Alimentation électrique"]||"";let o="";
  if(x!=null){if(motor(v))o+=`<circle cx="${x}" cy="${y}" r="9" fill="#c96a2c"/><text x="${x}" y="${y+4}" font-size="11" font-weight="700" text-anchor="middle" fill="#fff">M</text>`;
    else if(/Sangle/.test(v["Manœuvre"]||""))o+=`<line x1="${x}" y1="${y}" x2="${x}" y2="${y+110}" stroke="#c96a2c" stroke-width="3"/><rect x="${x-5}" y="${y+110}" width="10" height="16" fill="#c96a2c"/>`;
    else if(/Treuil/.test(v["Manœuvre"]||""))o+=`<line x1="${x}" y1="${y}" x2="${x}" y2="${y+120}" stroke="#c96a2c" stroke-width="2.5"/><path d="M${x} ${y+120} h10" stroke="#c96a2c" stroke-width="3"/>`;
    o+=T_(160,318,"manœuvre : "+(v["Manœuvre"]||"?").toLowerCase()+", côté "+c.toLowerCase()+" (vue int.)",'text-anchor="middle" font-weight="700" fill="#c96a2c"')}
  if(/gauche|droite/.test(a)){const xa=/gauche/.test(a)?xg:xd;o+=`<text x="${xa}" y="${y+70}" font-size="18" text-anchor="middle">⚡</text>`+T_(xa,y+86,"alim.",'text-anchor="middle" font-weight="700"')}
  return o}
function svgOccFace(p,u){const v=p.v,pr=v["Produit"]||"Volet roulant",L=mmv(v,"Largeur entre tableaux"),H=mmv(v,"Hauteur de tableau"),t=v["Taille du coffre"];
  const mur=`<rect x="16" y="14" width="288" height="22" fill="url(#hz${u})" stroke="#10407e"/><rect x="16" y="36" width="40" height="240" fill="url(#hz${u})" stroke="#10407e"/><rect x="264" y="36" width="40" height="240" fill="url(#hz${u})" stroke="#10407e"/><rect x="44" y="274" width="232" height="8" fill="#c9d1dc"/>`;
  if(bat(v)){const n=Math.max(1,+v["Vantaux"]||2),w=208/n,mod=v["Modèle"]||"";let o=mur+`<rect x="56" y="36" width="208" height="238" fill="#e6f0fa"/>`;
    for(let k=0;k<n;k++){const x=56+k*w;o+=`<rect x="${x+1}" y="38" width="${w-2}" height="234" fill="#eef1f5" stroke="#10407e"/>`;
      if(/Persienn/i.test(mod))for(let y=46;y<(/1\/3/.test(mod)?120:268);y+=8)o+=`<line x1="${x+5}" y1="${y}" x2="${x+w-5}" y2="${y}" stroke="#8a96a8"/>`;
      else{for(let xx=x+9;xx<x+w-4;xx+=10)o+=`<line x1="${xx}" y1="40" x2="${xx}" y2="270" stroke="#c9d1dc"/>`;if(!/cadre/i.test(mod)){const e=/contre/.test(mod)?3:7;o+=`<rect x="${x+4}" y="62" width="${w-8}" height="${e}" fill="#8a96a8"/><rect x="${x+4}" y="232" width="${w-8}" height="${e}" fill="#8a96a8"/>`}if(/écharpe/.test(mod)&&!/sans/.test(mod))o+=`<line x1="${k<n/2?x+6:x+w-6}" y1="232" x2="${k<n/2?x+w-6:x+6}" y2="69" stroke="#8a96a8" stroke-width="6"/>`}
      const xg=k<n/2?x+2:x+w-2,hs=(+v["Hauteur de tableau"]||0)>1600?[65,150,236]:[65,236];const gd=gex(v)&&(k===0||k===n-1)?gondsDe(v,k===0?"Gauche":"Droite"):null;if(gd){const Ht=+v["Hauteur de tableau"]||0,m=gd.length;gd.forEach((q,i)=>{const y=Ht&&+q?Math.max(40,Math.min(268,274-238*+q/Ht)):236-(171*i)/(m-1);o+=`<rect x="${xg-4}" y="${y}" width="8" height="10" fill="#c96a2c"/>`+T_(k===0?x-6:x+w+6,y+8,esc2(q||"?"),`text-anchor="${k===0?"end":"start"}" font-weight="700" stroke="#fff" stroke-width="3" paint-order="stroke"`)})}else hs.forEach(y=>o+=`<rect x="${xg-4}" y="${y-2}" width="8" height="10" fill="#1d2633"/>`)}
    o+=T_(160,30,"vue de l'extérieur · "+(gex(v)?"gonds existants en orange":"gonds en noir"),'text-anchor="middle"')+(gex(v)?T_(160,317,"Z : dessus du gond depuis l'appui, en mm",'text-anchor="middle"'):"")+(v["Arrêts"]?T_(16,10,"arrêts : "+v["Arrêts"].toLowerCase()):"")+T_(304,10,"cotes sans jeu",'text-anchor="end"');
    return`<svg viewBox="0 0 332 324" role="img" aria-label="Vue de face">${DEFS(u)}${o}${coteH(u,56,264,288,"L "+L)}${coteV(u,310,36,274,"H "+H)}</svg>`}
  let o=mur+`<rect x="56" y="36" width="208" height="238" fill="#e6f0fa"/><line x1="160" y1="70" x2="160" y2="274" stroke="#9aa3b0"/>`;
  const ap=vr(v)&&/Rénovation/.test(tv(v))&&/Applique/.test(v["Position du coffre"]||"");if(ap)o+=`<rect x="46" y="14" width="228" height="22" fill="#d6dbe3" stroke="#10407e"/><text x="160" y="29" font-size="11" font-weight="700" text-anchor="middle" fill="#10407e">coffre ${esc2(t||"?")}, au-dessus du tableau</text><rect x="46" y="36" width="10" height="238" fill="#aab4c2"/><rect x="264" y="36" width="10" height="238" fill="#aab4c2"/>`;else if(!bso(v)){o+=`<rect x="56" y="36" width="208" height="34" fill="#d6dbe3" stroke="#10407e"/><text x="160" y="57" font-size="11" font-weight="700" text-anchor="middle" fill="#10407e">coffre ${esc2(t||"?")}</text>`;
    o+=`<rect x="56" y="70" width="9" height="204" fill="#aab4c2"/><rect x="255" y="70" width="9" height="204" fill="#aab4c2"/>`}
  if(zip(v))o+=`<rect x="65" y="70" width="190" height="120" fill="url(#tl${u})" opacity=".8"/><rect x="65" y="188" width="190" height="5" fill="#566070"/>`;
  else if(bso(v)){const cab=v["Guidage"]==="Câbles";o+=`<rect x="56" y="36" width="208" height="16" fill="#d6dbe3" stroke="#10407e"/>`+(cab?`<line x1="62" y1="52" x2="62" y2="274" stroke="#566070"/><line x1="258" y1="52" x2="258" y2="274" stroke="#566070"/>`:`<rect x="56" y="52" width="9" height="222" fill="#aab4c2"/><rect x="255" y="52" width="9" height="222" fill="#aab4c2"/>`);
    for(let y=58;y<200;y+=9)o+=`<line x1="66" y1="${y}" x2="254" y2="${y+3}" stroke="#7d8794" stroke-width="4"/>`}
  else{for(let y=ap?40:72;y<170;y+=7)o+=`<line x1="65" y1="${y}" x2="255" y2="${y}" stroke="#8a96a8"/>`;o+=`<rect x="65" y="168" width="190" height="5" fill="#566070"/>`}
  o+=T_(160,10,"vue de l'intérieur",'text-anchor="middle"')+manoeuvre(v,36,284,88);
  return`<svg viewBox="0 0 332 320" role="img" aria-label="Vue de face">${DEFS(u)}${o}${coteH(u,56,264,284,"L "+L)}${coteV(u,310,36,274,"H "+H)}</svg>`}
// coupes sur les gonds existants : position de l'axe en X et Y (vu de dessus), puis en Y et Z (coupe verticale)
const gpx=(q,a,b)=>+q?Math.max(a,Math.min(b,+q*.6)):(a+b)/2;
function svgGondH(p,u){const v=p.v,tb=/tableau/.test(v["Gonds fixés"]||"");let o="";
  [["Gauche",-1,90],["Droite",1,230]].forEach(([c,s,e])=>{const X=v[c+GX],Y=v[c+GY],ax=e+(tb?-s:s)*gpx(X,12,30),ay=150-gpx(Y,12,34),m=Math.min(e,ax),yx=e-s*38;
    o+=`<rect x="${s<0?20:230}" y="150" width="70" height="80" fill="url(#hz${u})" stroke="#10407e"/><line x1="${ax}" y1="${ay}" x2="${160+s*2}" y2="${ay}" stroke="#10407e" stroke-width="5" stroke-dasharray="6 3"/><line x1="${ax}" y1="${ay}" x2="${s<0?8:312}" y2="${ay}" stroke="#10407e" stroke-width="5" opacity=".3"/>
     <polyline points="${tb?`${e+s*14},164 ${ax},164`:`${ax},170`} ${ax},${ay}" fill="none" stroke="#c96a2c" stroke-width="4"/><circle cx="${ax}" cy="${ay}" r="6" fill="#c96a2c" stroke="#fff"/><path d="M${ax} ${ay-8}V76M${e} 148V76" stroke="#566070" stroke-width=".8" stroke-dasharray="3 2"/>
     <line x1="${m}" y1="82" x2="${Math.max(e,ax)}" y2="82" stroke="#10407e" stroke-width="1.6"/><path d="M${yx} ${ay}V150" stroke="#10407e" stroke-width="1.6"/><path d="M${yx-4} ${ay}h8M${yx-4} 150h8" stroke="#10407e"/>`+T_((ax+e)/2,70,"X "+(X||"?"),'text-anchor="middle" font-weight="700"')+T_(yx-s*5,(ay+150)/2+4,"Y "+(Y||"?"),`text-anchor="${s<0?"start":"end"}" font-weight="700"`)});
  return`<svg viewBox="0 0 320 300" role="img" aria-label="Coupe horizontale sur les gonds">${DEFS(u)}${T_(160,14,"vue de dessus · gond "+(v["Gonds fixés"]||"en façade ou en tableau ?").toLowerCase(),'text-anchor="middle"')}${T_(10,40,"EXT.")}${T_(160,244,"INT.",'text-anchor="middle"')}<line x1="0" y1="150" x2="320" y2="150" stroke="#10407e" stroke-dasharray="2 3"/><rect x="90" y="206" width="140" height="10" fill="#7d8794"/>${o}
   ${coteH(u,90,230,252,"L "+mmv(v,"Largeur entre tableaux"))}${T_(160,280,"gond Ø "+(v[GDIA]==="Autre"?v[GDIA+" (autre)"]||"?":v[GDIA]||"?")+" mm",'text-anchor="middle" font-weight="700"')}${T_(160,295,"X : axe au bord du tableau · Y : axe au nu du mur",'text-anchor="middle"')}</svg>`}
function svgGondV(p,u){const v=p.v,Ht=+v["Hauteur de tableau"]||0;let o="";
  ["Gauche","Droite"].forEach((c,k)=>{const x=k*162,f=x+56,Y=v[c+GY],xg=f-gpx(Y,12,30),G=gondsDe(v,c),m=G.length;
    o+=T_(x+80,30,"côté "+(k?"droit":"gauche"),'text-anchor="middle" font-weight="700"')+`<rect x="${f}" y="50" width="98" height="200" fill="#eef1f5"/><rect x="${f}" y="36" width="98" height="16" fill="url(#hz${u})" stroke="#10407e"/><rect x="${f}" y="250" width="98" height="20" fill="url(#hz${u})" stroke="#10407e"/><line x1="${f}" y1="36" x2="${f}" y2="270" stroke="#10407e" stroke-width="1.6"/>`;
    G.forEach((z,i)=>{const y=Ht&&+z?Math.max(56,Math.min(236,250-198*+z/Ht)):226-146*i/(m-1),xc=f+86-i*13;
      o+=`<path d="M${f+10} ${y+12}H${xg}" stroke="#c96a2c" stroke-width="4"/><rect x="${xg-3}" y="${y}" width="6" height="14" fill="#c96a2c"/><path d="M${xg-6} ${y}H${xc+4}" stroke="#566070" stroke-width=".8" stroke-dasharray="3 2"/><line x1="${xc}" y1="${y}" x2="${xc}" y2="250" stroke="#10407e" marker-start="url(#fl${u})" marker-end="url(#fl${u})"/>`+T_(f+4,y-3,"Z "+(z||"?"),'font-weight="700"');
      if(i===m-1)o+=`<path d="M${xg} ${y-14}H${f}M${xg} ${y-18}v8" stroke="#10407e" stroke-width="1.4"/>`+T_(xg-4,y-11,"Y "+(Y||"?"),'text-anchor="end" font-weight="700"')})});
  return`<svg viewBox="0 0 320 300" role="img" aria-label="Coupe verticale sur les gonds">${DEFS(u)}${T_(160,14,"coupe dans l'axe des gonds · mur à droite, extérieur à gauche",'text-anchor="middle"')}${o}${T_(160,295,"Z : du dessus du gond à l'appui · Y : axe au nu du mur",'text-anchor="middle"')}</svg>`}
// profil du coffre rénovation : pan coupé et quart de rond sont EN BAS, du côté opposé aux coulisses (catalogue Flip 2025 ; Steven, 30/12/2026)
const cofP=(x,y,w,h,f,int)=>{const X=q=>int?x+w-q:x+q,b=y+h;return/Pan/.test(f)?`M${X(0)} ${y}H${X(w)}V${b}H${X(w*.34)}L${X(0)} ${y+h*.62}z`:/Quart/.test(f)?`M${X(0)} ${y}H${X(w)}V${b}H${X(w*.6)}A${w*.6} ${h*.62} 0 0 ${int?0:1} ${X(0)} ${y+h*.38}z`:`M${x} ${y}h${w}v${h}h${-w}z`};
function svgOccCoupe(p,u){const v=p.v,t=tv(v),pos=v["Position du coffre"]||"",taille=v["Taille du coffre"]||"?";
  let lin=`<rect x="70" y="20" width="130" height="70" fill="url(#hz${u})" stroke="#10407e"/>`,fen=[150,90,240],cof=null,cou=null,lab="";
  if(bat(v)){return`<svg viewBox="0 0 320 300" role="img" aria-label="Vue de dessus">${DEFS(u)}${T_(160,14,"vue de dessus",'text-anchor="middle"')}${T_(10,40,"EXT.")}${T_(285,290,"INT.")}
    <rect x="20" y="120" width="70" height="90" fill="url(#hz${u})" stroke="#10407e"/><rect x="230" y="120" width="70" height="90" fill="url(#hz${u})" stroke="#10407e"/><line x1="0" y1="120" x2="320" y2="120" stroke="#10407e" stroke-dasharray="2 3"/>
    <rect x="90" y="180" width="140" height="10" fill="#7d8794"/><line x1="92" y1="128" x2="158" y2="128" stroke="#10407e" stroke-width="5" stroke-dasharray="5 3"/><line x1="162" y1="128" x2="228" y2="128" stroke="#10407e" stroke-width="5" stroke-dasharray="5 3"/>
    <line x1="88" y1="116" x2="22" y2="116" stroke="#10407e" stroke-width="5"/><line x1="232" y1="116" x2="298" y2="116" stroke="#10407e" stroke-width="5"/><circle cx="90" cy="120" r="4" fill="#1d2633"/><circle cx="230" cy="120" r="4" fill="#1d2633"/>
    <path d="M158 128 A68 68 0 0 0 24 112" fill="none" stroke="#9aa3b0" stroke-dasharray="3 3"/><path d="M162 128 A68 68 0 0 1 296 112" fill="none" stroke="#9aa3b0" stroke-dasharray="3 3"/>
    <rect x="10" y="100" width="8" height="12" fill="#c96a2c"/><rect x="302" y="100" width="8" height="12" fill="#c96a2c"/>${T_(6,94,"arrêt")}${T_(96,145,"gond")}${T_(110,205,"fenêtre")}
    ${coteH(u,90,230,250,"L "+mmv(v,"Largeur entre tableaux"))}${coteV(u,305,128,182,"prof. "+mmv(v,"Profondeur du tableau"))}</svg>`}
  if(verr(v)){const ext=!/Int|dessous/.test(v["Pose du store de verrière"]||""),bas=v["Coffre"]==="En bas";return`<svg viewBox="0 0 320 300" role="img" aria-label="Vue de côté">${DEFS(u)}<rect x="10" y="20" width="26" height="260" fill="url(#hz${u})" stroke="#10407e"/><line x1="36" y1="80" x2="280" y2="170" stroke="#7d8794" stroke-width="7"/><rect x="272" y="168" width="10" height="112" fill="#c9d1dc"/><line x1="0" y1="280" x2="320" y2="280" stroke="#566070"/>
    <g transform="translate(0 ${ext?-16:16})"><line x1="50" y1="85" x2="276" y2="168.5" stroke="#c96a2c" stroke-width="3"/><circle cx="${bas?276:50}" cy="${bas?168.5:85}" r="9" fill="#d6dbe3" stroke="#10407e"/></g>${T_(160,30,"store "+(ext?"au-dessus":"au-dessous")+" du vitrage · pente "+(v["Pente (°)"]||"?")+"°",'text-anchor="middle"')}${T_(120,200,"verrière")}
    <g transform="rotate(20.25 160 75)">${coteH(u,38,298,62,"longueur "+mmv(v,"Longueur dans la pente"))}</g>${T_(160,296,"largeur "+mmv(v,"Largeur"),'text-anchor="middle" font-weight="700"')}</svg>`}
  if(banne(v)){return`<svg viewBox="0 0 320 300" role="img" aria-label="Vue de côté">${DEFS(u)}<rect x="10" y="10" width="26" height="280" fill="url(#hz${u})" stroke="#10407e"/><line x1="0" y1="290" x2="320" y2="290" stroke="#566070"/>
    <rect x="36" y="70" width="34" height="24" rx="6" fill="#d6dbe3" stroke="#10407e"/><line x1="56" y1="92" x2="290" y2="150" stroke="#c96a2c" stroke-width="3"/><line x1="56" y1="94" x2="250" y2="125" stroke="#566070" stroke-width="2"/>
    ${v["Lambrequin"]&&v["Lambrequin"]!=="Non"?`<rect x="286" y="150" width="8" height="26" fill="#c96a2c"/>`:""}${T_(76,66,(v["Type de store"]||"store banne")+" · "+(v["Support"]||"support ?").toLowerCase())}
    ${coteH(u,36,292,200,"avancée "+mmv(v,"Avancée"))}${coteV(u,300,92,288,"pose "+mmv(v,"Hauteur de pose"))}</svg>`}
  if(/^Kit/.test(t)||/Traditionnel/.test(t)){lin=`<rect x="70" y="20" width="80" height="70" fill="url(#hz${u})" stroke="#10407e"/>`;cof=[150,40,52,50];cou=[136,90];lab=/^Kit/.test(t)?"coffre existant (kit moteur)":"coffre intérieur";}
  else if(/Bloc/.test(t)){cof=[146,90,44,36];fen=[150,126,240];cou=[140,126];lab="coffre bloc-baie"}
  else if(/enduire/.test(t)){lin=`<rect x="70" y="20" width="130" height="30" fill="url(#hz${u})" stroke="#10407e"/>`;cof=[70,50,80,40];cou=[76,90];lab="coffre à enduire"}
  else if(/Rénovation/.test(t)&&/tableau/i.test(pos)){const i=/intérieur/.test(pos);cof=i?[78,90,42,40]:[92,90,42,40];cou=[i?78:128,130];lab="en tableau, enroulement "+(i?"intérieur":"extérieur")+", coffre"}
  else if(zip(v)&&/tableau/i.test(v["Pose"]||"")){cof=[72,90,40,38];cou=[72,128];lab="coffre en tableau"}
  else if(zip(v)&&/plafond|linteau/i.test(v["Pose"]||"")){cof=[72,90,40,38];cou=[72,128];lab="coffre sous linteau"}
  else if(bso(v)){lin=`<rect x="70" y="20" width="130" height="30" fill="url(#hz${u})" stroke="#10407e"/>`;cof=[70,50,60,40];cou=[76,90];lab=(v["Coffre ou linteau"]||"linteau BSO").toLowerCase()}
  else{cof=[28,50,42,40];cou=[64,90];lab="coffre en façade"}
  const pf=+v["Profondeur du tableau"]?mmv(v,"Profondeur du tableau"):"…";
  return`<svg viewBox="0 0 320 300" role="img" aria-label="Coupe verticale">${DEFS(u)}${T_(12,14,"EXT.",'font-weight="700"')}${T_(280,14,"INT.",'font-weight="700"')}${lin}
   <rect x="70" y="240" width="130" height="50" fill="url(#hz${u})" stroke="#10407e"/><polygon points="40,242 70,238 70,248 40,250" fill="#c9d1dc"/>
   <rect x="${fen[0]}" y="${fen[1]}" width="16" height="${fen[2]-fen[1]}" fill="#7d8794"/><line x1="${fen[0]+8}" y1="${fen[1]+12}" x2="${fen[0]+8}" y2="${fen[2]-12}" stroke="#7fb0e0" stroke-width="3"/>
   <path d="${cofP(...cof,/Rénovation/.test(t)?v["Forme du coffre"]||"":"",/enroulement intérieur/.test(pos))}" fill="#d6dbe3" stroke="#10407e" stroke-width="1.5"/>
   <circle cx="${cof[0]+cof[2]/2}" cy="${cof[1]+cof[3]/2}" r="${Math.min(cof[2],cof[3])/3}" fill="none" stroke="#566070"/>${/^Kit/.test(t)?`<text x="${cof[0]+cof[2]/2}" y="${cof[1]+cof[3]/2+4}" font-size="11" font-weight="700" text-anchor="middle" fill="#c96a2c">M</text>`:""}
   ${bso(v)&&v["Guidage"]==="Câbles"?`<line x1="${cou[0]+3}" y1="${cou[1]}" x2="${cou[0]+3}" y2="238" stroke="#566070"/>`:`<rect x="${cou[0]}" y="${cou[1]}" width="6" height="${238-cou[1]}" fill="#aab4c2"/>`}
   <line x1="${cou[0]+3}" y1="${cou[1]}" x2="${cou[0]+3}" y2="200" stroke="#c96a2c" stroke-width="2" stroke-dasharray="5 3"/>
   ${/Rénovation/.test(t)?T_(160,14,lab+" "+taille,'text-anchor="middle" style="font-weight:700"'):T_(Math.max(6,cof[0]-4),cof[1]-6,lab+(bso(v)?"":" "+taille))}${coteH(u,70,fen[0],272,"prof. tableau "+pf)}
   ${+v["Hauteur disponible au-dessus de l'ouverture"]?coteV(u,212,40,90,"dispo "+mmv(v,"Hauteur disponible au-dessus de l'ouverture")):""}</svg>`}
function svgGarage(p,u){const v=p.v,ty=v["Type"]||"Sectionnelle";let o=`<rect x="10" y="20" width="300" height="56" fill="url(#hz${u})" stroke="#10407e"/><rect x="10" y="76" width="56" height="200" fill="url(#hz${u})" stroke="#10407e"/><rect x="254" y="76" width="56" height="200" fill="url(#hz${u})" stroke="#10407e"/><line x1="0" y1="276" x2="320" y2="276" stroke="#566070" stroke-width="2"/><line x1="0" y1="14" x2="320" y2="14" stroke="#566070" stroke-dasharray="4 3"/>${T_(260,10,"plafond")}`;
  o+=`<rect x="66" y="76" width="188" height="200" fill="#eef1f5" stroke="#10407e"/>`;
  if(/latérale/.test(ty))[1,2,3].forEach(k=>o+=`<line x1="${66+47*k}" y1="76" x2="${66+47*k}" y2="276" stroke="#7d8794" stroke-width="2"/>`);else if(/Section/.test(ty))[0,1,2,3].forEach(k=>o+=`<line x1="66" y1="${76+50*k}" x2="254" y2="${76+50*k}" stroke="#7d8794" stroke-width="2"/>`);
  else if(/Enroul/.test(ty)){for(let y=80;y<276;y+=6)o+=`<line x1="66" y1="${y}" x2="254" y2="${y}" stroke="#aab4c2"/>`;o+=`<rect x="66" y="56" width="188" height="20" fill="#d6dbe3" stroke="#10407e"/>`}
  else if(/Battante/.test(ty))o+=`<line x1="160" y1="76" x2="160" y2="276" stroke="#7d8794" stroke-width="2"/>`;
  if((v["Options"]||[]).includes("Hublots"))[100,145,190].forEach(x=>o+=`<rect x="${x}" y="112" width="30" height="14" rx="4" fill="#bcd3ee"/>`);
  if((v["Options"]||[]).some(x=>/incorporé|intégré/.test(x)))o+=`<rect x="190" y="150" width="50" height="124" fill="none" stroke="#c96a2c" stroke-width="2"/>`;
  return`<svg viewBox="0 0 320 320" role="img" aria-label="Vue de face">${DEFS(u)}${o}${T_(160,32,"vue de l'intérieur · "+ty.toLowerCase(),'text-anchor="middle" font-weight="700"')}
   ${coteH(u,66,254,298,"L "+mmv(v,"Tableau L"))}${coteV(u,300,76,276,"H "+mmv(v,"Tableau H"))}${/Battante/.test(ty)?"":coteV(u,26,20,76,"")+T_(34,52,"linteau "+mmv(v,"Hauteur du linteau"),'font-weight="700" stroke="#fff" stroke-width="3" paint-order="stroke"')}
   ${coteH(u,10,66,258,"G "+mmv(v,"Écoinçon gauche"))}${coteH(u,254,310,258,"D "+mmv(v,"Écoinçon droit"))}</svg>`}
// vue de côté : linteau, profondeur et hauteur, avec ce qui ne passe pas en rouge (minimums Hörmann, voGarMini)
const gaMini=v=>typeof voGarMini==="function"?voGarMini(v["Type"],v["Tableau H"],v["Hauteur du linteau"],v["Écoinçon gauche"],v["Écoinçon droit"],v["Profondeur du garage"],v["Motorisation"]==="Oui",v["Ferrure"],v["Modèle"]):[];
// porte sectionnelle : coupe verticale selon la ferrure (Z, N, L) et coupe horizontale, comme les lit Hörmann (catalogue 2024, page 89), redessinées ici
const GRO=(t,x,y,ko,o="")=>`<text x="${x}" y="${y}" font-size="11" style="font-weight:700;fill:${ko?"#b3261e":"#10407e"};stroke:#fff;stroke-width:3;paint-order:stroke" ${o}>${esc2(t)}</text>`;
function svgGarV(p,u){const v=p.v,F=/^[NZL]$/.test(v["Ferrure"])?v["Ferrure"]:"",N=F==="N",H=+v["Tableau H"]||0,mot=v["Motorisation"]==="Oui",li=v["Hauteur du linteau"],pr=v["Profondeur du garage"],ml=N?210:115,et=F==="L"?750:510,yR=N?122:106,yT=N?yR-12:yR+8,ra=mot&&H&&typeof voGarRail==="function"?voGarRail(H,F,v["Modèle"]):0,
  mp=H?Math.max(H+et,ra):0,kl=li&&+li<ml,kp=pr&&mp&&+pr<mp,B='fill="none" stroke="#10407e"';
  return`<svg viewBox="0 0 320 320" role="img" aria-label="Coupe verticale">${DEFS(u)}<rect x="62" y="62" width="250" height="14" fill="url(#hz${u})" stroke="#10407e"/><rect x="62" y="76" width="20" height="${yR-76}" fill="url(#hz${u})" stroke="#10407e"/><rect x="302" y="76" width="10" height="186" fill="url(#hz${u})" stroke="#10407e"/><path d="M56 262H314" stroke="#566070" stroke-width="2"/>
   <path d="M89 262V${yT+30}Q89 ${yT} 119 ${yT}H${F==="L"?208:200}" ${B} stroke-width="5"/>${N?`<circle cx="90" cy="${yR-20}" r="6" fill="#eef1f5" stroke="#10407e" stroke-width="1.6"/>`:F==="L"?`<circle cx="214" cy="${yT}" r="7" fill="#eef1f5" stroke="#10407e" stroke-width="1.6"/>`:`<path d="M97 ${yR+72}l5 4l-5 4l5 4l-5 4l5 4l-5 4l5 4l-5 4l5 4" ${B} stroke-width="1.3"/>`}${mot?`<path d="M84 82H240" stroke="#566070" stroke-width="2.5"/><rect x="236" y="77" width="34" height="13" rx="3" fill="#c96a2c"/>`:""}
   <path d="M${F==="L"?228:214} 48V${yT+12}" stroke="#9aa3b0" stroke-dasharray="3 3"/>
   ${mot?coteH(u,82,270,10,"moteur "+(ra||"3200 à 4125")):""}${coteH(u,82,F==="L"?228:214,34,"rails H + "+et+(H?" = "+(H+et):""))}
   ${coteV(u,14,76,262,"sous plafond ≥ H + "+ml+(H?" = "+(H+ml):""))}${coteV(u,40,yR,262,"H "+mmv(v,"Tableau H"))}<path d="M50 76V${yR}" stroke="${kl?"#b3261e":"#10407e"}" stroke-width="2" marker-start="url(#fl${u})" marker-end="url(#fl${u})"/><path d="M52 ${yR-8}L112 148" stroke="#9aa3b0" stroke-dasharray="2 3"/>
   ${GRO("linteau "+mmv(v,"Hauteur du linteau"),114,150,kl)}${GRO(F?"mini "+ml:"mini 115 (Z, L) ou 210 (N)",114,164,kl)}
   ${coteH(u,95,302,214,"")}${GRO("profondeur "+mmv(v,"Profondeur du garage"),198,208,kp,'text-anchor="middle"')}${GRO(mp?"mini "+mp:"mini : H à renseigner",198,230,kp,'text-anchor="middle"')}
   ${gaMini(v).slice(0,3).map((t,i)=>GRO("⚠ "+t,6,280+i*14,1)).join("")||T_(6,280,(F?"Ferrure "+F:"Ferrure à choisir (N, Z ou L)")+", d'après Hörmann 2024, page 89.")+T_(6,294,"Coloris sombre au soleil : moteur 40 mm plus haut.")}</svg>`}
function svgGarH(p,u){const v=p.v,g=v["Écoinçon gauche"],d=v["Écoinçon droit"],L=v["Tableau L"],kg=g&&+g<90,kd=d&&+d<90,W=`fill="url(#hz${u})" stroke="#10407e"`;
  return`<svg viewBox="0 0 320 220" role="img" aria-label="Coupe horizontale">${DEFS(u)}${T_(160,14,"extérieur",'text-anchor="middle"')}<path d="M6 50H78V76H24V150H6zM314 50H242V76H296V150H314z" ${W}/>
   <rect x="66" y="80" width="188" height="12" fill="#dfe6ee" stroke="#10407e" stroke-width="1.6"/><path d="M58 78h8v28h-8zM254 78h8v28h-8z" fill="#c9d1dc" stroke="#10407e"/>
   ${coteH(u,78,242,28,"")}${GRO("tableau L "+mmv(v,"Tableau L"),160,44,0,'text-anchor="middle"')}${coteH(u,24,78,120,"")}${coteH(u,242,296,120,"")}
   ${GRO("gauche "+(g||"…"),28,138,kg)}${GRO("mini 90",28,152,kg)}${GRO("droit "+(d||"…"),292,138,kd,'text-anchor="end"')}${GRO("mini 90",292,152,kd,'text-anchor="end"')}
   ${T_(160,112,"INTÉRIEUR",'text-anchor="middle" style="font-weight:700"')}${coteH(u,24,296,172,"")}${GRO("largeur intérieure "+(L&&g&&d?+L+ +g+ +d+" mm":"≥ L + 180"),160,190,L&&g&&d&&(kg||kd),'text-anchor="middle"')}${T_(160,208,"Écoinçons vus de l'intérieur, mesurés du tableau au mur",'text-anchor="middle"')}</svg>`}
function svgGarageCoupe(p,u){const v=p.v,ty=v["Type"]||"Sectionnelle",tab=ty==="Enroulable"?`<circle cx="66" cy="72" r="15" fill="#eef1f5" stroke="#10407e" stroke-width="2"/><path d="M52 78V236" stroke="#10407e" stroke-width="4"/>`:ty==="Sectionnelle latérale"?`<path d="M52 86V236" stroke="#10407e" stroke-width="4"/>`:`<path d="M52 236V104Q52 72 84 72H210" fill="none" stroke="#10407e" stroke-width="4"/>${v["Motorisation"]==="Oui"?`<path d="M84 58H262" stroke="#566070" stroke-width="2.5"/><rect x="250" y="50" width="30" height="16" rx="3" fill="#c96a2c"/>`:""}`;
  return`<svg viewBox="0 0 320 320" role="img" aria-label="Vue de côté">${DEFS(u)}<rect x="10" y="20" width="300" height="16" fill="url(#hz${u})" stroke="#10407e"/><rect x="24" y="36" width="22" height="52" fill="url(#hz${u})" stroke="#10407e"/><line x1="6" y1="238" x2="314" y2="238" stroke="#566070" stroke-width="2"/><rect x="296" y="36" width="14" height="202" fill="url(#hz${u})" stroke="#10407e"/>${T_(4,13,"EXT.",'font-weight="700"')}${T_(160,13,"vue de côté · intérieur du garage",'text-anchor="middle"')}${tab}
   ${coteV(u,14,36,88,"")}${T_(100,52,"linteau "+mmv(v,"Hauteur du linteau"),'font-weight="700" stroke="#fff" stroke-width="3" paint-order="stroke"')}<path d="M18 62H96V50" fill="none" stroke="#9aa3b0" stroke-dasharray="2 3"/>${coteV(u,14,88,238,"")}${T_(60,170,"H "+mmv(v,"Tableau H"),'font-weight="700"')}${coteH(u,46,296,212,"profondeur "+mmv(v,"Profondeur du garage"))}</svg>`}
function svgPortail(p,u){const v=p.v,ty=v["Type"]||"Battant",int=(v["Sens (vue de la rue)"]||"Vers l'intérieur")==="Vers l'intérieur",yv=150,dy=int?-1:1,md=/oulissant/.test(ty)?-20:dy*-18;
  let o=`${T_(140,290,"RUE",'font-weight="700"')}${T_(120,22,"PROPRIÉTÉ",'font-weight="700"')}<rect x="40" y="140" width="24" height="24" fill="url(#hz${u})" stroke="#10407e"/><rect x="256" y="140" width="24" height="24" fill="url(#hz${u})" stroke="#10407e"/>`;
  if(/oulissant/.test(ty)){const g=v["Refoulement (coulissant)"]!=="Vers la droite";o+=`<rect x="64" y="${yv-4}" width="192" height="8" fill="#10407e"/><path d="M${g?120:200} ${yv+24} h${g?-60:60}" stroke="#c96a2c" stroke-width="3" marker-end="url(#fl${u})"/>`
      +`<rect x="${g?2:280}" y="${yv-3}" width="38" height="6" fill="none" stroke="#9aa3b0" stroke-dasharray="4 3"/>`+T_(g?10:230,yv+44,"refoulement "+mmv(v,"Longueur de refoulement disponible"))}
  else if(/Portillon/.test(ty)){o+=`<line x1="64" y1="${yv}" x2="256" y2="${yv}" stroke="#10407e" stroke-width="2" stroke-dasharray="5 3"/><line x1="64" y1="${yv}" x2="64" y2="${yv+dy*150}" stroke="#10407e" stroke-width="5"/><path d="M256 ${yv} A192 192 0 0 ${int?0:1} 64 ${yv+dy*192}" fill="none" stroke="#9aa3b0" stroke-dasharray="3 3"/>`}
  else{const r=v["Vantaux"]==="Inégaux"?.62:.5,xm=64+192*r;o+=`<line x1="64" y1="${yv}" x2="${xm}" y2="${yv}" stroke="#10407e" stroke-width="2" stroke-dasharray="5 3"/><line x1="${xm}" y1="${yv}" x2="256" y2="${yv}" stroke="#10407e" stroke-width="2" stroke-dasharray="5 3"/>`
      +`<line x1="64" y1="${yv}" x2="${64+18}" y2="${yv+dy*(xm-64-10)}" stroke="#10407e" stroke-width="5"/><line x1="256" y1="${yv}" x2="${256-18}" y2="${yv+dy*(256-xm-10)}" stroke="#10407e" stroke-width="5"/>`
      +`<path d="M${xm} ${yv} A${xm-64} ${xm-64} 0 0 ${int?0:1} ${64+18} ${yv+dy*(xm-64-10)}" fill="none" stroke="#9aa3b0" stroke-dasharray="3 3"/><path d="M${xm} ${yv} A${256-xm} ${256-xm} 0 0 ${int?1:0} ${256-18} ${yv+dy*(256-xm-10)}" fill="none" stroke="#9aa3b0" stroke-dasharray="3 3"/>`}
  if(v["Moteur"]&&v["Moteur"]!=="Non")o+=`<circle cx="76" cy="${yv+md}" r="9" fill="#c96a2c"/><text x="76" y="${yv+md+4}" font-size="11" font-weight="700" text-anchor="middle" fill="#fff">M</text>`;
  if((v["Accessoires"]||[]).includes("Photocellules"))o+=`<rect x="30" y="170" width="8" height="8" fill="#c96a2c"/><rect x="282" y="170" width="8" height="8" fill="#c96a2c"/><line x1="38" y1="174" x2="282" y2="174" stroke="#c96a2c" stroke-dasharray="2 4"/>`;
  return`<svg viewBox="0 0 320 300" role="img" aria-label="Vue de dessus">${DEFS(u)}${T_(160,40,"vue de dessus · "+ty.toLowerCase()+(/oulissant/.test(ty)?"":" · ouverture "+(int?"vers l'intérieur":"vers l'extérieur")),'text-anchor="middle"')}${o}
   ${coteH(u,64,256,250,"entre piliers "+mmv(v,"Entre piliers en bas"))}</svg>`}
// les annotations sont gardées en coordonnées relatives (0 à 1) d'un cadre de proportions fixes : même dessin à l'écran et à l'impression
// pergola et véranda : vue de dessus à l'échelle, puis coupe sur la profondeur, avec les cotes relevées (gabarit tant qu'elles manquent)
function svgVerPlan(p,u){const v=p.v,pe=perg(v),im=v["Implantation"]||"",L=+v["Façade : longueur"]||4500,G=pe?+v["Avancée"]||3000:+v["Pignon gauche : profondeur"]||3000,D=pe?G:+v["Pignon droit : profondeur"]||G,k=Math.min(210/L,150/Math.max(G,D)),w=L*k,g=D*k,d=G*k,x=160-w/2,y=62,mur=(a,b,c,e)=>`<rect x="${a}" y="${b}" width="${c}" height="${e}" fill="url(#hz${u})" stroke="#10407e"/>`,po=(a,b)=>`<rect x="${a-4.5}" y="${b-4.5}" width="9" height="9" fill="#10407e"/>`;let o="";
  if(im!=="Isolée")o+=mur(x-24,y-18,w+48,18);const ang=im==="En angle"?v["Côté du mur en retour (vue int.)"]==="Gauche"?2:1:0;if(ang===1||im==="Entre murs")o+=mur(x-18,y,18,g+10);if(ang===2||im==="Entre murs")o+=mur(x+w,y,18,d+10);
  o+=`<path d="M${x} ${y}H${x+w}V${y+d}L${x} ${y+g}Z" fill="#eef4fa" stroke="#10407e" stroke-width="2"/>`;const mp=/Multi|Rayon|En [LT]/.test(v["Forme"]||"");
  if(pe){const par=!/^Perp/.test(v["Sens des lames"]||"");for(let i=1;i<(par?g:w)/9;i++)o+=par?`<path d="M${x+5} ${y+i*9}h${w-10}" stroke="#7c98bd"/>`:`<path d="M${x+i*9} ${y+5}v${g-10}" stroke="#7c98bd"/>`;const mi=L>7000||L>4500&&G>4000,P=[];if(ang!==2)P.push([x+w,y+g]);if(ang!==1)P.push([x,y+g]);if(im==="Isolée")P.push([x,y],[x+w,y]);if(mi&&im!=="Entre murs")P.push([x+w/2,y+g]);if(mi)o+=`<path d="M${x+w/2} ${y}v${g}" stroke="#10407e" stroke-width="2.5"/>`;if(im!=="Entre murs")o+=P.map(a=>po(...a)).join("")}
  else{const n=Math.max(3,Math.round(L/850)),a=mp?Math.min(w*.3,g*.7):0;for(let i=mp?0:1;i<(mp?n+1:n);i++)o+=`<path d="M${x+a+(w-2*a)*i/n} ${y}L${x+w*i/n} ${y+g+(d-g)*i/n}" stroke="#7c98bd"/>`}
  const de=v["Descente d'eau (vue int.)"];if(de){const a=de==="Gauche"?x+w:x,b=de==="Gauche"?y+d:y+g;o+=`<circle cx="${a}" cy="${b+13}" r="5" fill="#2b7bb9"/>`+T_(a,b+30,"descente d'eau",`text-anchor="${de==="Gauche"?"end":"start"}"`)}
  const X1=v["Diagonale 1 de la dalle"],X2=v["Diagonale 2 de la dalle"];if(X1||X2)o+=T_(160,290,"diagonales "+(X1||"…")+" / "+(X2||"…"),'text-anchor="middle"');
  return`<svg viewBox="0 0 320 300" role="img" aria-label="Vue de dessus">${DEFS(u)}${T_(160,20,"vue de dessus"+(im?" · "+im.toLowerCase():"")+(v["Forme"]?" · "+v["Forme"].toLowerCase():""),'text-anchor="middle"')}${im!=="Isolée"?T_(160,36,"MAISON",'text-anchor="middle" font-weight="700"'):""}${o}${coteH(u,x,x+w,y+Math.max(g,d)+42,"façade "+mmv(v,"Façade : longueur"))}${coteV(u,x-34,y,y+g,pe?mmv(v,"Avancée"):"droit "+mmv(v,"Pignon droit : profondeur"))}${pe?"":coteV(u,x+w+28,y,y+d,"gauche "+mmv(v,"Pignon gauche : profondeur"))}${T_(160,276,"gauche et droite : vues de l'intérieur",'text-anchor="middle"')}</svg>`}
function svgVerCoupe(p,u){const v=p.v,pe=perg(v),im=v["Implantation"]||"",plate=/plate/.test(v["Type de toiture"]||""),P=verProf(v)||3000,hf=+v[pe?"Hauteur de passage":"Hauteur en façade"]||(pe?2500:2200),hr=pe?hf+220:+v["Hauteur au faîtage"]||(plate?hf:hf+P*.17),ob=+v["Hauteur libre au mur sous l'obstacle (fenêtre, balcon, avant-toit)"]||0,ko=ob&&ob<hr,k=Math.min(185/P,175/Math.max(hr,hf,2600)),x=74,w=P*k,y=250,yf=y-hf*k,yr=y-hr*k,iso=im==="Isolée";let o=iso?"":`<rect x="50" y="34" width="24" height="216" fill="url(#hz${u})" stroke="#10407e"/>`;const iso2=+v["Isolation extérieure du mur (épaisseur)"];if(iso2&&!iso)o+=`<rect x="68" y="34" width="6" height="216" fill="#f3d9a4" stroke="#c96a2c"/>`+T_(80,48,"isolant "+iso2+" mm");
  if(ob&&!iso)o+=`<path d="M40 ${y-ob*k}h60" stroke="${ko?"#b3261e":"#c96a2c"}" stroke-width="2.5"/>`+GRO("obstacle à "+ob,104,y-ob*k+(ko?-8:4),ko);
  if(pe){o+=`<rect x="${x}" y="${yr}" width="${w}" height="${220*k}" fill="#eef4fa" stroke="#10407e" stroke-width="2"/>`;for(let a=x+7;a<x+w-9;a+=11)o+=`<path d="M${a} ${yr+220*k*.7}l8 ${-220*k*.4}" stroke="#10407e" stroke-width="1.6"/>`;if(im!=="Entre murs")o+=`<rect x="${x+w-9}" y="${yf}" width="9" height="${hf*k}" fill="#10407e"/>`;if(iso)o+=`<rect x="${x}" y="${yf}" width="9" height="${hf*k}" fill="#10407e"/>`;if(v["Appui des poteaux"]==="Plots béton à créer")o+=(iso?[x+4,x+w-5]:[x+w-5]).map(a=>`<rect x="${a-13}" y="${y}" width="26" height="24" fill="url(#hz${u})" stroke="#10407e"/>`).join("")}
  else{const mu=v["Bas de la véranda"]==="Sur muret"?+v["Hauteur du muret"]||600:0,so=v["Bas de la véranda"]==="Soubassement panneau"?+v["Hauteur des soubassements"]||500:0;if(plate)o+=`<rect x="${x}" y="${yf}" width="${w}" height="${Math.max(12,328*k)}" fill="#eef4fa" stroke="#10407e" stroke-width="2"/><path d="M${x} ${yf+3}L${x+w-8} ${yf+3+w*.05}" stroke="#2b7bb9" stroke-width="2" stroke-dasharray="5 3"/>`+T_(x+w/2,yf-6,"pente 5 % cachée",'text-anchor="middle"');else o+=`<path d="M${x} ${yr}L${x+w+8} ${yf-1}V${yf+6}L${x} ${yr+8}Z" fill="#eef4fa" stroke="#10407e" stroke-width="1.6"/>`;
    o+=`<rect x="${x+w-8}" y="${yf+(plate?Math.max(12,328*k):6)}" width="8" height="${y-yf-(plate?Math.max(12,328*k):6)}" fill="#cfe0ef" stroke="#10407e"/>`;if(mu)o+=`<rect x="${x+w-12}" y="${y-mu*k}" width="16" height="${mu*k}" fill="url(#hz${u})" stroke="#10407e"/>`;if(so)o+=`<rect x="${x+w-8}" y="${y-so*k}" width="8" height="${so*k}" fill="#10407e"/>`;const H1=+v["Hauteur au faîtage"],H2=+v["Hauteur en façade"];if(!plate&&H1&&H2&&verProf(v)){const e=(H1-H2)/P*100;o+=GRO("pente "+String(Math.round(e*10)/10).replace(".",",")+" %",x+w/2,(yr+yf)/2-12,e<5,'text-anchor="middle"')}}
  return`<svg viewBox="0 0 320 300" role="img" aria-label="Coupe sur la profondeur">${DEFS(u)}${T_(160,20,"coupe sur la profondeur",'text-anchor="middle"')}<path d="M30 250H300" stroke="#10407e" stroke-width="2"/>${o}${pe||plate?"":coteV(u,32,yr,y,"faîtage "+mmv(v,"Hauteur au faîtage"))}${coteV(u,x+w+18,yf,y,(pe?"passage ":"façade ")+mmv(v,pe?"Hauteur de passage":"Hauteur en façade"))}${coteH(u,x,x+w,280,(pe?"avancée ":"profondeur ")+(verProf(v)?verProf(v)+" mm":"…"))}</svg>`}
const coupesHtml=(p,plus,u)=>{const et=ETF.includes(p.f),cro=`<div class="pan grille"><h4>Croquis</h4></div>`,pan=(t,x)=>`<div class="pan"><h4>${t}</h4>${x}</div>`;
  if(et)return`<div class="coupes">${pan("Coupe verticale (haut / bas)",svgV(p,plus,u))}${pan("Coupe horizontale (tableau)",svgH(p,plus,u))}${cro}</div>`;
  if(p.f==="occ"){const v=p.v;if(gex(v))return`<div class="coupes quatre">${pan("Vue de face",svgOccFace(p,u))}${pan("Coupe horizontale sur les gonds",svgGondH(p,u))}${pan("Coupe verticale sur les gonds",svgGondV(p,u))}${cro}</div>`;return`<div class="coupes">${plat(v)?pan("Vue de côté",svgOccCoupe(p,u)):pan(bat(v)?"Vue de face":"Vue de face",svgOccFace(p,u))+pan(bat(v)?"Vue de dessus (ouverture)":"Coupe verticale (position du coffre)",svgOccCoupe(p,u))}${plat(v)?cro.replace("Croquis","Vue de face / croquis"):cro}</div>`}
  if(p.f==="garage")return`<div class="coupes${(p.v["Type"]||"Sectionnelle")==="Sectionnelle"?` quatre">${pan("Vue de face",svgGarage(p,u))}${pan("Coupe verticale",svgGarV(p,u))}${pan("Coupe horizontale",svgGarH(p,u))}`:`">${pan("Vue de face",svgGarage(p,u))}${pan("Vue de côté",svgGarageCoupe(p,u))}`}${cro}</div>`;
  if(p.f==="portail")return`<div class="coupes deux">${pan("Vue de dessus",svgPortail(p,u))}${cro}</div>`;
  if(p.f==="veranda")return`<div class="coupes">${pan("Vue de dessus",svgVerPlan(p,u))}${pan("Coupe sur la profondeur",svgVerCoupe(p,u))}${cro}</div>`;
  return`<div class="coupes seul">${cro}</div>`};
const annSvg=p=>`<svg class="annsvg" viewBox="0 0 1000 1000" preserveAspectRatio="none">${p.ann.map(s=>`<polyline points="${s.p.split(" ").map(xy=>xy.split(",").map(n=>Math.round(n*1000)).join(",")).join(" ")}" fill="none" stroke="${COUL[s.c]||"#c0392b"}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`).join("")}</svg>`;
function coupeBloc(p){const g=document.createElement("section");g.className="grp";const et=ETF.includes(p.f);
  g.innerHTML=`<h3>${et?"Coupes de principe et croquis":p.f==="veranda"?"Plan et croquis":"Croquis du produit"}</h3><p class="sub">${et?"Les habillages choisis se dessinent à leur place ; touchez un + pour en ajouter un. ":p.f==="veranda"?"":"Le dessin suit les choix de la fiche (type, coffre, manœuvre, côtés) et affiche les cotes saisies. "}${p.f==="occ"&&bat(p.v)?"<b>Relevez les cotes du tableau sans jeu : le fabricant applique ses jeux de fonctionnement.</b> ":""}Touchez « Annoter » pour dessiner par-dessus, au doigt ou au stylet ; touchez-le à nouveau pour faire défiler la page.</p>`;
  const tb=document.createElement("div");tb.className="atb";
  if(!ro())tb.innerHTML=`<button type="button" data-a="on" aria-pressed="${annot}">✏️ Annoter</button>${Object.entries(COUL).map(([n,c])=>`<button type="button" class="pt" data-c="${n}" aria-label="Crayon ${n.toLowerCase()}" aria-pressed="${crayon===n}" style="background:${c}"></button>`).join("")}<button type="button" data-a="undo">↶ Annuler le trait</button><button type="button" data-a="clr">Tout effacer</button>`;
  const w=document.createElement("div");w.innerHTML=coupesHtml(p,!ro(),"e");const z=w.firstChild;if(annot&&!ro())z.classList.add("on");
  const cv=document.createElement("canvas");z.appendChild(cv);
  const paint=()=>{const r=z.getBoundingClientRect();if(!r.width)return;const dp=window.devicePixelRatio||1;cv.width=r.width*dp;cv.height=r.height*dp;const x=cv.getContext("2d");x.scale(dp,dp);x.lineCap="round";x.lineJoin="round";x.lineWidth=3;
    p.ann.forEach(s=>{x.strokeStyle=COUL[s.c]||"#c0392b";x.beginPath();s.p.split(" ").forEach((xy,k)=>{const[a,b]=xy.split(",").map(Number),X=a*r.width,Y=b*r.height;k?x.lineTo(X,Y):x.moveTo(X,Y)});x.stroke()})};
  let st=null;const pos=e=>{const r=z.getBoundingClientRect();return((e.clientX-r.left)/r.width).toFixed(3)+","+((e.clientY-r.top)/r.height).toFixed(3)};
  cv.onpointerdown=e=>{if(!annot||ro())return;e.preventDefault();cv.setPointerCapture(e.pointerId);st={c:crayon,p:pos(e)};p.ann.push(st)};
  cv.onpointermove=e=>{if(st){st.p+=" "+pos(e);paint()}};cv.onpointerup=cv.onpointercancel=()=>{if(st){st=null;sched()}};
  tb.querySelectorAll("button").forEach(b=>b.onclick=()=>{const a=b.dataset.a;
    if(a==="on"){annot=!annot;b.setAttribute("aria-pressed",annot);z.classList.toggle("on",annot)}
    else if(a==="undo"){p.ann.pop();paint();sched()}else if(a==="clr"){if(p.ann.length&&confirm("Effacer toutes les annotations de ce produit ?")){p.ann=[];paint();sched()}}
    else{crayon=b.dataset.c;tb.querySelectorAll(".pt").forEach(x=>x.setAttribute("aria-pressed",x===b));if(!annot){annot=true;tb.querySelector('[data-a="on"]').setAttribute("aria-pressed",true);z.classList.add("on")}}});
  lierHab(z,p);
  g.append(tb,z);requestAnimationFrame(paint);if(window.ResizeObserver)new ResizeObserver(paint).observe(z);return g}

// toucher un « + » ou un habillage dessiné ouvre une petite fenêtre : position, profil, coloris (ou case libre)
function lierHab(z,p){if(ro())return;z.querySelectorAll(".hs,.hh").forEach(g=>{const go=e=>{if(annot)return;e.preventDefault();e.stopPropagation();habPop(z,p,g,e)};g.onclick=go;g.onkeydown=e=>{if(e.key==="Enter"||e.key===" ")go(e)}})}
function habPop(z,p,g,e){z.querySelectorAll(".hpop").forEach(x=>x.remove());const hk=g.dataset.hk!=null?+g.dataset.hk:-1,h=hk>=0?{...p.hab[hk]}:{pos:SPOT[g.dataset.sp],p:"",c:"",r:"",pa:""};
  const d=document.createElement("div");d.className="hpop";d.setAttribute("role","dialog");d.setAttribute("aria-label","Habillage");
  const o=(L,v)=>L.map(x=>`<option ${x===v?"selected":""}>${esc2(x)}</option>`).join("");
  d.innerHTML=`<b>Habillage</b><label>Position<select data-k="pos">${o(Object.keys(HAB_POS),h.pos)}</select></label>
   <label>Profil<select data-k="p"><option value="">Choisir…</option>${o([...HAB_PROF,"Autre profil"],h.p)}</select></label><input type="text" data-k="pa" placeholder="Profil : ex. cornière 25×45" value="${esc2(h.pa||"")}" ${h.p==="Autre profil"?"":"hidden"}>
   <label>Coloris<select data-k="c"><option value="">Choisir…</option>${o(HAB_COLS,h.c)}</select></label><input type="text" data-k="r" placeholder="RAL ou référence (ex. RAL 7022 sablé)" value="${esc2(h.r||"")}" ${h.c==="Autre RAL"?"":"hidden"}>
   <div class="hpa">${hk>=0?`<button type="button" data-a="del" class="b2 rouge">Retirer</button>`:""}<button type="button" data-a="x" class="b2">Annuler</button><button type="button" data-a="ok" class="b1">OK</button></div>`;
  const R=z.getBoundingClientRect(),x=(e.clientX||R.left+R.width/2)-R.left,y=(e.clientY||R.top+R.height/2)-R.top;
  d.style.left=Math.max(4,Math.min(R.width-264,x-130))+"px";d.style.top=Math.max(4,Math.min(R.height-60,y+12))+"px";z.appendChild(d);
  d.querySelectorAll("[data-k]").forEach(el=>el.oninput=el.onchange=()=>{h[el.dataset.k]=el.value;d.querySelector('[data-k="pa"]').hidden=h.p!=="Autre profil";d.querySelector('[data-k="r"]').hidden=h.c!=="Autre RAL"});
  d.querySelector("[data-k=p]").focus();
  d.onclick=ev=>{ev.stopPropagation();const a=ev.target.closest("[data-a]");if(!a)return;
    if(a.dataset.a==="x"){d.remove();return}
    if(p.k&&ETF.includes(p.f))p.habG=false;
    if(a.dataset.a==="del"){p.hab.splice(hk,1)}else{if(hk>=0)p.hab[hk]=h;else p.hab.push(h)}
    d.remove();sched();draw()}}
// ---------- page « Général du chantier » ----------
// bloc accès / protections, aussi utilisé par le contrôle support (rs.js) : acc = {contact, acces, horaires, logement, prot[],
// protA, mat[], loc, accs} ; onch() après chaque changement (enregistrement), redraw() quand l'affichage doit changer
function accBloc(acc,onch,redraw,lect){const g=document.createElement("section");g.className="grp";
  g.innerHTML=`<h3>Accès au chantier et protections</h3><p class="sub">Repris sur la feuille de chargement : ce que l'équipe doit savoir et emporter avant de partir.</p>`;
  const d=document.createElement("div");d.className="champs";
  const tx=(lab,k,o={})=>{const w=document.createElement("label");w.className="ch"+(o.large?" large":"");w.innerHTML=`<span>${esc2(lab)}</span>`;const i=document.createElement(o.area?"textarea":"input");if(!o.area)i.type="text";
    if(o.ph)i.placeholder=o.ph;i.value=acc[k]||"";i.disabled=lect;i.oninput=()=>{acc[k]=i.value;onch()};w.appendChild(i);return w};
  const sg=(lab,opts,k,multi)=>{const w=document.createElement("div");w.className="ch large";w.innerHTML=`<span>${esc2(lab)}</span>`;const s2=document.createElement("div");s2.className="seg";
    opts.forEach(o=>{const b=document.createElement("button");b.type="button";b.textContent=o;b.disabled=lect;const on=multi?(acc[k]||[]).includes(o):acc[k]===o;b.setAttribute("aria-pressed",on);
      b.onclick=()=>{if(multi){const a=new Set(acc[k]||[]);a.has(o)?a.delete(o):a.add(o);acc[k]=[...a]}else acc[k]=acc[k]===o?"":o;onch();redraw()};s2.appendChild(b)});w.appendChild(s2);return w};
  d.append(tx("Contact sur place (nom, téléphone)","contact"),tx("Horaires, clés, code portail","horaires"),tx("Accès, stationnement, étage","acces",{large:1,ph:"ex. camion devant, 2e étage sans ascenseur, portail 2,50 m"}),
    sg("Logement",ACC_LOG,"logement"),sg("Protections à prévoir",ACC_PROT,"prot",1),tx("Détail des protections","protA",{large:1,ph:"ex. 2 panneaux OSB 2500 × 1250, porte provisoire pour la porte d'entrée, bâche 4 × 5"}),
    sg("Matériel spécifique",ACC_MAT,"mat",1),tx("Location à réserver","loc",{ph:"ex. nacelle 12 m, échafaudage"}),tx("Accessoires à prévoir","accs",{large:1,area:1,ph:"ex. rallonges, tréteaux, cales, aspirateur…"}));
  g.appendChild(d);return g}
window.mtAccBloc=accBloc;
function general(f){const G=genOf(S.mt),GP={et:G.et,hab:G.hab,fix:G.fix,v:{},f:"fen"};
  const P=S.mt.prod.filter(p=>ETF.includes(p.f)),pa=P.map((p,k)=>[p,S.mt.prod.indexOf(p)]).filter(([p])=>partic(p));
  f.innerHTML=`<div class="ftete"><h2>Général du chantier</h2></div><p class="sub">Ce qui vaut pour tout le chantier, rempli une seule fois. Chaque menuiserie est « comme le général » ; seules les particularités se notent dans sa fiche.</p>`;
  f.appendChild(accBloc(G.acc,sched,draw,ro()));f.appendChild(etBloc(GP));f.appendChild(habBloc(GP));f.appendChild(fixBloc(GP));
  const r=document.createElement("section");r.className="grp";
  r.innerHTML=`<h3>Particularités</h3>${P.length?`<p class="sub">${P.length-pa.length} menuiserie${P.length-pa.length>1?"s":""} sur ${P.length} comme le général.</p>`:""}${pa.length?`<ul class="parts">${pa.map(([p,k])=>`<li><button type="button" class="b2 mini" data-k="${k}">${esc2(p.r||p.d||"produit")}</button> ${esc2([p.etG===false&&"étanchéité : "+(etRes(p.et)||"à choisir"),p.habG===false&&"habillages : "+(habRes(p.hab)||"aucun"),p.fixG===false&&"fixations : "+(fixRes(p.fix)||"aucune")].filter(Boolean).join(" · "))}</li>`).join("")}</ul>`:`<p class="sub">Aucune particularité.</p>`}`;
  r.querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>{S.cur=+b.dataset.k;draw();dvSuivre();$m("mtfiche").scrollTop=0});f.appendChild(r)}
// ---------- ajout d'un produit ----------
function ajout(f){f.innerHTML=`<div class="ftete"><h2>Ajouter un produit</h2></div>${ro()?`<p class="sub">Lecture seule.</p>`:`<section class="grp"><div class="champs">
  <div class="ch large"><span>Quoi ?</span><div class="seg" id="mtaq">${[["Fenêtre","fen"],["Porte-fenêtre","fen"],["Coulissant","fen"],["Fixe","fen"],["Porte d'entrée","porte"],["Porte de garage","garage"],["Volet roulant","occ"],["Volet battant","occ"],["Store","occ"],["Portail","portail"],["Autre","fen"]].map(([l,f])=>`<button type="button" data-q="${esc2(l)}" data-f="${f}">${esc2(l)}</button>`).join("")}</div></div>
  <label class="ch"><span>Repère (pièce)</span><input type="text" id="mtar" placeholder="ex. Séjour"></label><label class="ch large"><span>Désignation</span><input type="text" id="mtad" placeholder="ex. Fenêtre 2 vantaux PVC 1200 × 1350"></label>
  <label class="ch"><span>Famille</span><select class="sel" id="mtaf">${Object.entries(FAM).map(([k,F])=>`<option value="${k}">${esc2(F.n)}</option>`).join("")}</select></label><label class="ch"><span>Cote devis</span><input type="text" id="mtac" placeholder="L × H"></label></div>
  <button type="button" class="b1" id="mtaok">Ajouter et ouvrir sa fiche</button><p class="sub">La fiche s'ouvre avec ses champs, ses coupes et le croquis à dessiner. Elle est notée « ajoutée au métré » pour le bureau (pas dans le devis).</p></section>${S.mt.prod.length?"":`<p class="sub">Aucun produit pour l'instant. Astuce : si le chantier a déjà un métré PDF pré-rempli, ses lignes sont reprises à la création.</p>`}`}`;
  if(ro())return;$m("mtad").oninput=()=>{$m("mtaf").value=famGuess($m("mtad").value)};
  $m("mtaq").querySelectorAll("button").forEach(b=>b.onclick=()=>{$m("mtaq").querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x===b));$m("mtaf").value=b.dataset.f;if(b.dataset.q!=="Autre")$m("mtad").value=b.dataset.q+" (ajouté au métré)";$m("mtar").focus()});$m("mtar").oninput=()=>{};
  $m("mtaok").onclick=()=>{const r=$m("mtar").value.trim(),d=$m("mtad").value.trim();if(!r&&!d){$m("mtar").focus();return}
    {const np=newProd(r,d,$m("mtaf").value,$m("mtac").value.trim());np.fg=1;np.ajout=1;preRemplir(np);const q=($m("mtaq").querySelector("[aria-pressed=true]")||{}).dataset;if(q&&q.q){if(np.f==="fen"&&/Fenêtre|Porte-fenêtre|Coulissant|Fixe/.test(q.q))np.v["Type"]=np.v["Type"]||q.q;if(np.f==="occ")np.v["Produit"]=np.v["Produit"]||(q.q==="Store"?"":q.q)}S.mt.prod.push(np)}S.cur=S.mt.prod.length-1;sched();draw()}}

// ---------- consommables du chantier (mêmes calculs que le métré PDF) ----------
function totaux(P=S.mt.prod){const sil={},comp={},hab={},vis={},manque=[];let mou=0;
  P.forEach(p=>{const[L,H]=dims(p),per=2*(L+H),e=p.et;if(!ETF.includes(p.f))return;if(!L||!H){manque.push((p.r||"?")+" · "+p.d);return}
    if(e.silE)sil[e.silE+" (ext.)"]=(sil[e.silE+" (ext.)"]||0)+per;
    if(e.silI&&e.silI!=="Aucun"){const c=(e.silI==="Idem ext."?(e.silE||"teinte ?"):e.silI)+" (int.)";sil[c]=(sil[c]||0)+per}
    if(COMP[e.comp])comp[e.comp]=(comp[e.comp]||0)+per;if(e.mou&&e.mou!=="Aucune")mou++;
    p.hab.forEach(h=>{if(!h.p||!HAB_POS[h.pos]||h.p==="Fourni menuiserie")return;const k=(h.p==="Autre profil"?(h.pa||"Profil à préciser"):h.p)+" · "+(h.c==="Autre RAL"?(h.r||"RAL à préciser"):h.c||"coloris à choisir");hab[k]=(hab[k]||0)+HAB_POS[h.pos](L,H)})});
  P.forEach(p=>p.fix.forEach(v=>{if(!v.t)return;const k=(v.t==="Autre"?(v.ta||"Autre fixation"):v.t)+(v.l&&v.l!=="—"?" "+v.l+" mm":"");vis[k]=(vis[k]||0)+(+v.q||0)}));
  const pl=(n,a,b)=>n+" "+(n>1?b:a);
  const rows=[...Object.entries(sil).map(([k,m])=>["Silicone "+k,pl(Math.ceil(m/1000/12),"cartouche","cartouches"),mlf(m)]),...Object.entries(comp).map(([k,m])=>["Compribande "+k,pl(Math.ceil(m/1000/COMP[k]),"rouleau","rouleaux"),mlf(m)]),
    ...(mou?[["Mousse PU","pour "+pl(mou,"produit","produits"),""]]:[]),...Object.entries(hab).map(([k,m])=>["Habillage "+k,mlf(m),""]),...Object.entries(vis).map(([k,n])=>[k,n+" u",""])];
  return{rows,manque}}
function recap(f){const{rows,manque}=totaux();
  f.innerHTML=`<div class="ftete"><h2>Consommables du chantier</h2></div><p class="sub">Périmètre du tableau ; 12 ml de joint par cartouche de silicone ; rouleaux de compribande selon la dimension (3x7 = 8 m, 4x11 = 5,6 m, 5x14 = 4,3 m, 9x20 = 12 m) ; habillages au mètre linéaire.</p>
   <section class="grp">${rows.length?`<table class="rc"><thead><tr><th>Article</th><th>Quantité</th><th>Linéaire</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc2(r[0])}</td><td class="n">${esc2(r[1])}</td><td>${esc2(r[2])}</td></tr>`).join("")}</tbody></table>`:`<p class="sub">Rien à compter pour l'instant : choisissez l'étanchéité, les habillages et les fixations dans les fiches.</p>`}</section>
   ${manque.length?`<div class="alerte">Pas encore compté (tableau à saisir) : ${manque.map(esc2).join(", ")}</div>`:""}`}

// ---------- impression / PDF ----------
function ficheDoc(mt,j){const P=mt.prod||[],{rows}=totaux(P);
  const val=v=>Array.isArray(v)?v.join(", "):v;
  const fiche=(p,k)=>{p.et=p.et||{};p.hab=p.hab||[];p.fix=p.fix||[];p.ann=p.ann||[];p.ph=p.ph||[];p.v=p.v||{};
    const ch=fields(p).filter(c=>fait(p,c)).map(c=>`<tr><th>${esc2(c.l)}</th><td>${esc2(val(p.v[c.l]))}${c.t==="mm"?" mm":""}${p.v[c.l+" (autre)"]?" · "+esc2(p.v[c.l+" (autre)"]):""}</td></tr>`).join("");
    const e=p.et,et=ETF.includes(p.f)?[["Compribande",e.comp],["Silicone ext.",e.silE],["Silicone int.",e.silI],["Mousse PU",e.mou],["Membrane",e.mem],["Options",[...(e.opt||[]),e.optA].filter(Boolean).join(", ")+(e.sol?" ("+e.sol+" mm)":"")]].filter(x=>x[1]).map(x=>`<tr><th>${x[0]}</th><td>${esc2(x[1])}</td></tr>`).join(""):"";
    const[L,H]=dims(p),hab=p.hab.filter(h=>h.p).map(h=>`<tr><th>${esc2(h.pos||"?")}</th><td><b>${esc2(habProf(h))}</b> · ${esc2(habCol(h))}${L&&H&&HAB_POS[h.pos]?" · "+mlf(HAB_POS[h.pos](L,H)):""}</td></tr>`).join("");
    const fx=p.fix.filter(v=>v.t).map(v=>`${esc2(v.t==="Autre"?(v.ta||"autre fixation"):v.t)}${v.l&&v.l!=="—"?" "+v.l+" mm":""}${v.q?" : "+v.q:""}`).join(" · ");
    return`<section class="pp"><h2>${k+1}. ${esc2(p.r)} <small>${esc2(p.d)} · ${esc2(FAM[p.f].n)}${p.cote?" · cote devis "+esc2(p.cote):""}${p.ajout?" · ajouté au métré":""}</small></h2>
     <div class="pg2"><table>${p.f==="occ"&&bat(p.v)?`<tr><th>Cotes</th><td><b>${esc2(SANSJEU)}</b></td></tr>`:""}${ch}${et}</table><div>${hab?`<table class="habt"><tr><th colspan="2">Habillages</th></tr>${hab}</table>`:""}${fx?`<p><b>Fixations :</b> ${fx}</p>`:""}${p.v.rem?`<p><b>Remarque :</b> ${esc2(p.v.rem)}</p>`:""}${p.ph.length?`<p>${p.ph.length} photo${p.ph.length>1?"s":""} dans l'appli</p>`:""}</div></div>
     <div class="cw">${coupesHtml(p,false,"p"+k).replace(/<\/div>$/,annSvg(p)+"</div>")}</div></section>`};
  return`<header><b>MGDS · Métré</b><span>${esc2(j.client||"")}<br>${esc2([j.adresse,j.ville].filter(Boolean).join(", "))}</span><span>Jeu de pose ${(mt.jeu||{}).c??5} mm / côté, ${(mt.jeu||{}).t??5} mm en tête<br>${new Date().toLocaleDateString("fr-FR")}</span></header>
    ${ecartsHtml(ecarts(mt),"⚠ Écarts avec le devis : à reporter sur la commande")}${P.map(fiche).join("")}<section class="pp"><h2>Consommables du chantier</h2><table>${rows.map(r=>`<tr><th>${esc2(r[0])}</th><td>${esc2(r[1])}</td><td>${esc2(r[2])}</td></tr>`).join("")}</table></section>`}
window.mtFicheHtml=(mt,j)=>ficheDoc(JSON.parse(JSON.stringify(mt||{prod:[]})),j||{});
// feuille de pose (Steven, 23/11/2026) : les poseurs ont tout sur la feuille de préparation : consommables, habillages par position
// et coloris, seuils et sol, options à prévoir, remarques, croquis annotés ; pas les dimensions (elles restent sur le métré)
const DIM=/^(Tableau|Hors tout|Cote de commande|Largeur|Hauteur de tableau|Hauteur au faîtage|Façade : longueur|Pignon|Entre piliers|Retombée|Hauteur du linteau|Écoinçon|Profondeur|Avancée|Hauteur$|Hauteur disponible|Hauteur du muret|Hauteur en façade|Hauteur de passage|Hauteur libre|Diagonale|Faux niveau|Hauteur des soubassements|Hauteur sous plafond|Longueur)/;
function poseDoc(mt,j){const P=(mt.prod||[]).map(p=>({et:{},hab:[],fix:[],ann:[],ph:[],v:{},...p})),{rows}=totaux(P),c=charge(clone(mt),j),A=c.acc,L=(l,v)=>v?`<tr><th>${esc2(l)}</th><td>${esc2(v)}</td></tr>`:"";
  // concise (Steven, 17/12/2026) : accès, général, consommables, une ligne par produit ; croquis seulement s'ils disent quelque chose
  const acc=A?[L("Contact sur place",A.contact),L("Accès, stationnement",A.acces),L("Horaires, clés, code",A.horaires),L("Logement",A.logement),L("Protections",[...A.prot,A.protA].filter(Boolean).join(" · ")),
    L("Matériel",[...A.mat,A.loc&&"location : "+A.loc].filter(Boolean).join(" · ")),L("Accessoires",A.accs)].join(""):"";
  const lig=c.pose.rows.map((r,k)=>{const p=P[k],pts=[...r.pts,...r.opts,r.sol&&(r.sol==="oui"?"modification du sol intérieur":"sol rehaussé de "+r.sol+" mm"),r.rem&&"Remarque : "+r.rem].filter(Boolean);
    return`<tr><th>${esc2(r.rep||"–")}</th><td>${esc2(r.des)}${r.col?`<br><small>${esc2(r.col)}</small>`:""}</td><td>${esc2(r.pose.join(" + "))}${r.sens.length?`<br><small>${esc2(r.sens.join(" "))}</small>`:""}</td><td>${pts.length?pts.map(t=>`<div${/particuli|sol/i.test(t)?' class="prev"':""}>${esc2(t)}</div>`).join(""):`<small>comme le général</small>`}</td></tr>`}).join("");
  const croq=P.map((p,k)=>[p,k]).filter(([p])=>p.ann.length||(ETF.includes(p.f)&&p.habG===false)).map(([p,k])=>`<section class="pp"><h2>${k+1}. ${esc2(p.r||"")} <small>${esc2(p.d)}</small></h2><div class="cw">${coupesHtml(p,false,"q"+k).replace(/<\/div>$/,annSvg(p)+"</div>")}</div></section>`).join("");
  return`<header><b>Feuille de chargement · résumé du métré</b><span>${esc2(j.client||"")}<br>${esc2([j.adresse,j.ville].filter(Boolean).join(", "))}</span><span>D'après le métré tablette${mt.cree?" du "+new Date(mt.cree).toLocaleDateString("fr-FR"):""}<br>Les dimensions sont sur le métré.</span></header>
   ${acc?`<section class="pp"><h2>Accès et protections</h2><table>${acc}</table></section>`:""}
   ${c.pose.gen.length?`<section class="pp"><h2>Pour tout le chantier</h2><table>${c.pose.gen.map(t=>{const i=t.indexOf(" : ");return L(t.slice(0,i),t.slice(i+3))}).join("")}</table></section>`:""}
   ${rows.length?`<section class="pp"><h2>Consommables</h2><table>${rows.map(r=>`<tr><th>${esc2(r[0])}</th><td>${esc2(r[1])}</td><td>${esc2(r[2])}</td></tr>`).join("")}</table></section>`:""}
   <section class="pp"><h2>Ce qu'on pose (${P.length})</h2><table class="lig"><thead><tr><th>Repère</th><th>Produit</th><th>Pose</th><th>Particularités</th></tr></thead><tbody>${lig}</tbody></table></section>
   ${croq?`<h2 class="cq">Croquis annotés</h2>${croq}`:""}`}
// ---------- feuille de chargement (Steven, 17/12/2026 : « la plus concise possible ») ----------
// Ce que le métré tablette envoie à la feuille de chargement (préparation PDF, index.html doJoin) : consommables au format du
// métré PDF (sum), tableau « Ce qu'on pose » (une ligne par produit, seulement les particularités), accès et protections (acc).
const hCode=t=>{let h=0;for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;return(h>>>0).toString(36)};
function charge(mt,j){const P=(mt.prod||[]).map(p=>({et:{},hab:[],fix:[],ann:[],ph:[],v:{},...p})),G=mt.gen?genOf(clone(mt)):null;
  const sil={},comp={},hab={},fix={};let mou=0,mem={},nET=0;const ml1=m=>(m/1000).toFixed(1).replace(".",",");
  const sans=[];P.forEach(p=>{if(!ETF.includes(p.f))return;nET++;const[L,H]=dimsC(p),per=L&&H?2*(L+H):0,e=p.et;if(!per)sans.push(p.r||p.d);
    if(e.silE)sil["ext. "+e.silE]=(sil["ext. "+e.silE]||0)+per;
    if(e.silI&&e.silI!=="Aucun"){const c="int. "+(e.silI==="Idem ext."?(e.silE||"?"):e.silI);sil[c]=(sil[c]||0)+per}
    if(COMP[e.comp])comp[e.comp]=(comp[e.comp]||0)+per;if(e.mou&&e.mou!=="Aucune")mou++;if(e.mem&&e.mem!=="Aucune")mem[e.mem]=(mem[e.mem]||0)+per;
    p.hab.forEach(h=>{if(!h.p||!HAB_POS[h.pos]||h.p==="Fourni menuiserie")return;
      const code=(h.p==="Autre profil"?(h.pa||"profil"):/^(Cornière|Plat) /.test(h.p)?h.p.split(" ").pop():h.p.split(" ").slice(0,2).join("-")).replace(/\s+/g,"-");
      const k=code+"\u0000"+habCol(h);hab[k]=(hab[k]||0)+(L&&H?HAB_POS[h.pos](L,H):0)})});
  P.forEach(p=>p.fix.forEach(v=>{if(!v.t)return;const k=fixLab(v);fix[k]=(fix[k]||0)+(+v.q||0)}));
  // une seule ligne par rubrique (silicone, compribande, vis…) : doJoin les range dans la liste de la préparation
  const sum=[],pl=(n,u,us)=>n+" "+(n>1?us:u),E=Object.entries,vis=E(fix).filter(([k])=>!/^Pattes/i.test(k)),pat=E(fix).filter(([k])=>/^Pattes/i.test(k));
  // silicone : cartouches regroupées par teinte (ext. + int.), métrage en remarque — la case de la feuille est petite
  if(E(sil).length){const T={},M={};E(sil).forEach(([k,m])=>{const c=k.replace(/^\w+\.\s*/,"");T[c]=(T[c]||0)+(m?Math.ceil(m/1000/12):0);M[c]=(M[c]||0)+m});
    sum.push({a:"Silicone",q:(()=>{const t=E(T).reduce((a,[c,n])=>a+n,0);return t?t+" cartouches":"à compter"})(),c:"",d:E(T).map(([c,n])=>c+" : "+(n||"?")+(M[c]?" ("+Math.round(M[c]/1000)+" ml)":"")).concat(sans.length?["cotes manquantes : "+sans.join(", ")]:[]).join(" · ")})}
  if(E(comp).length)sum.push({a:"Compribande",q:E(comp).map(([k,m])=>(m?pl(Math.ceil(m/1000/COMP[k]),"rouleau","rouleaux"):"à compter")+" "+k).join(" + "),d:E(comp).filter(([k,m])=>m).map(([k,m])=>ml1(m)+" ml "+k).join(" · ")});
  if(mou)sum.push({a:"Mousse PU",q:"pour "+pl(mou,"menuiserie","menuiseries")});
  if(E(mem).length)sum.push({a:"Membrane",q:E(mem).map(([k,m])=>(m?ml1(m)+" ml ":"à compter ")+k).join(" + ")});
  if(E(hab).length)sum.push({a:"Habillages",d:E(hab).map(([k,m])=>{const[c,col]=k.split("\u0000");return c+" "+(m?ml1(m)+" ml ":"(longueur à mesurer) ")+col}).join(" · ")});
  const fq=L=>L.map(([k,n])=>(n?n+" ":"")+k.toLowerCase()+(n?"":" (à compter)")).join(" + ");
  if(vis.length)sum.push({a:"Vis / chevilles",q:fq(vis)});if(pat.length)sum.push({a:"Pattes de fixation",q:fq(pat)});
  const A=(G&&G.acc)||{},prot=A.prot||[],mat=A.mat||[];
  if(prot.includes("Bâche / film"))sum.push({a:"Bâches / film de protection",q:"à prévoir",d:A.protA||""});
  if(prot.includes("Sols"))sum.push({a:"Cartons / protections de sol",q:"à prévoir"});
  if(mat.includes("Big bag / évacuation"))sum.push({a:"Big bag / sacs gravats",q:"à prévoir"});
  if(prot.includes("Porte provisoire"))sum.push({a:"Porte provisoire",q:"1"});
  if(prot.includes("Panneaux (OSB / contreplaqué)"))sum.push({a:"Panneaux OSB / contreplaqué",q:"à prévoir",d:A.protA||""});
  if(A.accs)sum.push({a:"Accessoires",q:"voir remarque",d:A.accs});
  const rows=P.map(p=>{const[L,H]=dimsC(p),v=p.v,e=p.et,et=ETF.includes(p.f);
    const pose=[v["Type de pose"]||v["Dormant"]||v["Type de volet roulant"]||v["Pose"]||""].filter(Boolean),sens=[v["Sens (vue int.)"]||v["Sens d'ouverture (vue int.)"]||v["Côté de manœuvre (vue int.)"]||""].filter(Boolean);
    const pts=[et&&p.etG===false&&"Étanchéité particulière : "+(etRes(e)||"à préciser"),et&&p.habG===false&&"Habillages particuliers : "+(habRes(p.hab)||"aucun"),
      et&&p.fixG===false&&"Fixations particulières : "+(fixRes(p.fix)||"aucune"),!et&&p.fix.some(x=>x.t)&&"Fixations : "+fixRes(p.fix),
      !et&&v["Manœuvre"]&&"Manœuvre : "+v["Manœuvre"]+(v["Alimentation électrique"]?" · "+v["Alimentation électrique"]:"")].filter(Boolean);
    return{rep:p.r||"",des:p.d||"",cde:v["Cote de commande"]||"",tab:L&&H?L+" × "+H:"",pose,sens,col:bat(v)?[v["Coloris du volet (RAL)"]||v["Coloris int. / ext."],v["Coloris quincaillerie (pentures, espagnolette)"]&&"quincaillerie "+v["Coloris quincaillerie (pentures, espagnolette)"]].filter(Boolean).join(" · "):v["Coloris int. / ext."]||v["Coloris int. / ext. (RAL)"]||"",
      iso:v["Épaisseur d'isolation (doublage)"]||"",v:{},ml:{},pts,opts:[...(e.opt||[]).filter(o=>o!=="Modification du sol intérieur"),e.optA].filter(Boolean),
      sol:(e.opt||[]).includes("Modification du sol intérieur")?(e.sol||"oui"):"",rem:v.rem||""}});
  const gen=G?[etRes(G.et)&&"Étanchéité : "+etRes(G.et),"Habillages : "+(habRes(G.hab)||"aucun"),fixRes(G.fix)&&"Fixations : "+fixRes(G.fix)+" par menuiserie"].filter(Boolean):[];
  const acc=G?{contact:A.contact||"",acces:A.acces||"",horaires:A.horaires||"",logement:A.logement||"",prot,protA:A.protA||"",mat,loc:A.loc||"",accs:A.accs||""}:null;
  const out={sum,pose:{rows,gen,nET},acc};out.h=hCode(JSON.stringify(out));return out}
window.mtCharge=(mt,j)=>charge(JSON.parse(JSON.stringify(mt||{prod:[]})),j||{});
window.mtTotaux=mt=>{try{return totaux(JSON.parse(JSON.stringify(mt.prod||[])).map(p=>({et:{},hab:[],fix:[],ann:[],ph:[],v:{},...p}))).rows}catch(_){return[]}};
window.mtPoseHtml=(mt,j)=>poseDoc(JSON.parse(JSON.stringify(mt||{prod:[]})),j||{});
function imprimer(){const j=jobs.get(S.jid)||{};$m("mtprint").innerHTML=ficheDoc(S.mt,j);
  document.body.classList.add("mtprinting");const fin=()=>{document.body.classList.remove("mtprinting");removeEventListener("afterprint",fin)};addEventListener("afterprint",fin);setTimeout(()=>window.print(),50)}

// redessin après une cote : attendu jusqu'à la fin du toucher en cours (sinon le bouton touché disparaît sous le doigt)
let doigt=false,aRedessiner=false;
function redraw(){if(!S)return;if(doigt){aRedessiner=true;return}majVisuels()}
addEventListener("pointerdown",e=>{const t=e.target;if(t&&t.closest&&t.closest("select,input[type=date],input[type=file]"))return;doigt=true},true);addEventListener("change",e=>{if(e.target.tagName==="SELECT")lache()},true);
const lache=()=>setTimeout(()=>{doigt=false;if(aRedessiner&&S){aRedessiner=false;majVisuels()}},0);
addEventListener("click",lache,true);addEventListener("pointercancel",lache,true);addEventListener("pointerup",()=>setTimeout(lache,350),true);
function majVisuels(){if(!S||!S.mt.prod[S.cur])return;const p=S.mt.prod[S.cur],f=$m("mtfiche");
  const z=f.querySelector(".coupes");if(z){const t=document.createElement("div");t.innerHTML=coupesHtml(p,!ro(),"e");const nv=t.querySelectorAll(".pan svg");z.querySelectorAll(".pan svg").forEach((o,k)=>{if(nv[k])o.replaceWith(nv[k])});
    lierHab(z,p)}
  f.querySelectorAll("[data-cmdh]").forEach(h=>{const L=+p.v["Tableau L"],H=+p.v["Tableau H"],J=S.mt.jeu,prop=L&&H?`${L-2*J.c} × ${H-J.t}`:"";h.innerHTML=prop?`Calcul : tableau − ${J.c} mm par côté, − ${J.t} mm en tête = <b>${prop}</b> `:"Saisissez le tableau pour avoir le calcul";
    if(prop&&!ro()&&p.v["Cote de commande"]!==prop){const b=document.createElement("button");b.type="button";b.className="b2 mini";b.textContent="Reprendre";b.onclick=()=>{p.v["Cote de commande"]=prop;sched();draw()};h.appendChild(b)}});
  const[L,H]=dims(p);f.querySelectorAll(".hl .ml").forEach((m,k)=>{const h=p.hab[k];if(h)m.textContent=L&&H&&HAB_POS[h.pos]?mlf(HAB_POS[h.pos](L,H)):"–"})}
// ---------- devis à côté de la fiche (Yannick par Steven, 16/12/2026) ----------
// Bouton « Devis » : l'écran se coupe en deux (paysage : devis à gauche, fiche à droite ; portrait : devis en haut).
// Le devis défile seul ; il suit le produit choisi dans la liste (ligne surlignée). Lecture seule : Steven (16/12/2026)
// « oublie la modification du PDF, je veux simplement qu'il soit visible » (pas d'annotation).
// Économie (Steven, 14/12/2026) : le devis est téléchargé une fois puis gardé dans la tablette (cache « mgds-devis »).
const DV={on:false,doc:null,pdf:null,pages:[],z:1,tok:0};
try{DV.on=localStorage.getItem("mgds-dvon")==="1"}catch(_){}
const devisDocs=()=>{const j=S&&jobs.get(S.jid);return((j&&j.docs)||[]).filter(d=>d.type==="Devis"&&/\.pdf$/i.test(d.name||d.id||""))};
async function dvBlob(d){const k="https://cache.mgds/devis/"+encodeURIComponent(d.id)+"/"+(d.size||d.at||"");let c=null;
  try{c=await caches.open("mgds-devis");const h=await c.match(k);if(h)return await h.arrayBuffer()}catch(_){c=null}
  const r=await fetch("/_blob/"+d.id);if(!r.ok)throw new Error("devis introuvable");const b=await r.arrayBuffer();
  try{if(c){for(const o of await c.keys())if(o.url.startsWith(k.slice(0,k.lastIndexOf("/")+1))&&o.url!==k)await c.delete(o);await c.put(k,new Response(b.slice(0)))}}catch(_){}
  return b}
function dvLayout(){const c=$m("mtov").querySelector(".corps");c.classList.toggle("split",DV.on);$m("mtdvb").setAttribute("aria-pressed",DV.on);
  let w=46;try{w=+localStorage.getItem("mgds-dvw")||46}catch(_){}c.style.setProperty("--dvw",w+"%")}
async function dvRender(){const tok=++DV.tok,box=$m("mtdvp");if(!DV.on||!S)return;const L=devisDocs(),sel=$m("mtdvsel");
  if(!L.length){box.innerHTML=`<p class="dvvide">Aucun devis PDF dans ce chantier.</p>`;sel.hidden=true;return}
  if(!DV.doc||!L.some(d=>d.id===DV.doc.id))DV.doc=L[L.length-1];
  sel.hidden=L.length<2;sel.innerHTML=L.map(d=>`<option value="${esc2(d.id)}" ${d.id===DV.doc.id?"selected":""}>${esc2(d.name||"Devis")}</option>`).join("");
  if(!DV.pdf||DV.pdf.id!==DV.doc.id){box.innerHTML=`<p class="dvvide">Ouverture du devis…</p>`;
    try{if(!window.pdfjsLib)throw new Error("lecteur PDF absent");pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
      const dc=devisDocs().find(x=>x.id===DV.doc.id)||DV.doc,doc=await pdfjsLib.getDocument({data:await dvBlob(dc)}).promise;if(tok!==DV.tok)return;DV.pdf={id:DV.doc.id,doc,txt:[]}}
    catch(e){if(tok===DV.tok)box.innerHTML=`<p class="dvvide">Le devis n'a pas pu s'ouvrir (${esc2(e.message||"réseau ?")}).</p>`;return}}
  const W=Math.max(200,box.clientWidth-16)*DV.z,dp=window.devicePixelRatio||1,top=box.scrollTop/Math.max(1,box.scrollHeight);box.innerHTML="";DV.pages=[];
  for(let i=1;i<=DV.pdf.doc.numPages;i++){const page=await DV.pdf.doc.getPage(i);if(tok!==DV.tok)return;const v1=page.getViewport({scale:1}),sc=W/v1.width,vp=page.getViewport({scale:sc*dp});
    const w=document.createElement("div");w.className="dvpg";w.style.width=W+"px";w.style.height=v1.height*sc+"px";const c=document.createElement("canvas");c.width=vp.width;c.height=vp.height;
    const h=document.createElement("div");h.className="dvhl";w.append(c,h);box.appendChild(w);
    const P={i:i-1,w,h,page,v1,sc};DV.pages.push(P);
    await page.render({canvasContext:c.getContext("2d"),viewport:vp,annotationMode:pdfjsLib.AnnotationMode.ENABLE}).promise;if(tok!==DV.tok)return;
    if(i===1)box.scrollTop=top*box.scrollHeight}
  dvSuivre()}
// le devis suit le produit choisi : repère, sinon début de la désignation, cherché dans le texte des pages
const sansAcc=s=>String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/\s+/g," ").trim();
async function dvTexte(P){const t=DV.pdf.txt;if(!t[P.i]){const c=await P.page.getTextContent();t[P.i]=c.items.map(it=>({s:sansAcc(it.str),t:it.transform,w:it.width,h:it.height||Math.abs(it.transform[3])}))}return t[P.i]}
async function dvSuivre(){if(!DV.on||!S||!DV.pages.length)return;const p=S.mt.prod[S.cur];DV.pages.forEach(P=>P.h.innerHTML="");if(!p)return;
  const termes=[p.r,(p.d||"").split(/\s+/).slice(0,3).join(" ")].map(sansAcc).filter(x=>x&&x.length>=2&&!/^repere/.test(x));
  for(const q of termes)for(const P of DV.pages){const T=await dvTexte(P),it=T.find(x=>x.s.includes(q));if(!it)continue;
    const[x0,y0,x1,y1]=P.v1.convertToViewportRectangle([it.t[4],it.t[5]-it.h*.25,it.t[4]+it.w,it.t[5]+it.h]),L=Math.min(x0,x1)*P.sc,Tp=Math.min(y0,y1)*P.sc;
    const m=document.createElement("i");m.style.cssText=`left:${L-4}px;top:${Tp-3}px;width:${Math.max(40,P.w.clientWidth-L-8)}px;height:${Math.abs(y1-y0)*P.sc+6}px`;P.h.appendChild(m);
    const box=$m("mtdvp");box.scrollTo({top:box.scrollTop+P.w.getBoundingClientRect().top-box.getBoundingClientRect().top+Tp-60,behavior:"smooth"});return}}
function dvBar(){const b=$m("mtdvbar");b.innerHTML=`<select id="mtdvsel" aria-label="Devis affiché"></select><span class="sp"></span><button type="button" data-a="zm" aria-label="Réduire">−</button><button type="button" data-a="zp" aria-label="Agrandir">+</button>`;
  b.querySelectorAll("button").forEach(x=>x.onclick=()=>{DV.z=Math.min(3,Math.max(1,DV.z+(x.dataset.a==="zp"?.25:-.25)));dvRender()});
  $m("mtdvsel").onchange=e=>{DV.doc=devisDocs().find(d=>d.id===e.target.value)||null;DV.pdf=null;dvRender()}}
function dvBascule(v){DV.on=v??!DV.on;try{localStorage.setItem("mgds-dvon",DV.on?"1":"0")}catch(_){}dvLayout();if(DV.on){dvBar();dvRender()}else{DV.tok++;$m("mtdvp").innerHTML=""}}
window.mtDvOuvert=()=>{DV.pdf=null;DV.doc=null;const n=devisDocs().length;$m("mtdvb").hidden=!n;$m("mtdvp").innerHTML="";
  if(!n){$m("mtov").querySelector(".corps").classList.remove("split");return}dvLayout();if(DV.on){dvBar();dvRender()}};
// poignée : élargir le devis ou la fiche (gardé dans la tablette)
function dvPoignee(){const h=$m("mtdvh");let go=false;h.onpointerdown=e=>{go=true;h.setPointerCapture(e.pointerId);e.preventDefault()};
  h.onpointermove=e=>{if(!go)return;const c=$m("mtov").querySelector(".corps").getBoundingClientRect(),port=matchMedia("(orientation:portrait)").matches,
    w=Math.round(Math.min(75,Math.max(25,port?(e.clientY-c.top)/c.height*100:(e.clientX-c.left)/c.width*100)));c&&$m("mtov").querySelector(".corps").style.setProperty("--dvw",w+"%");try{localStorage.setItem("mgds-dvw",w)}catch(_){}};
  h.onpointerup=h.onpointercancel=()=>{if(go){go=false;dvRender()}}}
let dvRT=0;addEventListener("resize",()=>{if(!DV.on||!S)return;clearTimeout(dvRT);dvRT=setTimeout(dvRender,300)});
// ---------- fenêtre ----------
const css=`#mtov[hidden]{display:none!important}#mtov{position:fixed;inset:0;z-index:60;background:var(--bg,#f5f5f7);color:var(--ink,#1d1d1f);display:grid;grid-template-rows:auto 1fr;font-size:16px}
#mtov .mbar{background:#10407e;color:#fff;padding:10px 16px;padding-top:max(10px,env(safe-area-inset-top));display:flex;flex-wrap:wrap;gap:6px 16px;align-items:center}
#mtov .mbar b{font-size:19px}#mtov .mbar .s{font-size:13px;opacity:.85}#mtov .mbar .sp{margin-left:auto}
#mtov .mbar label{font-size:13px;display:flex;align-items:center;gap:4px}#mtov .mbar input{width:46px;font:600 15px inherit;padding:5px;border-radius:7px;border:0;text-align:center}
#mtov .mbar button{font:600 14px inherit;border:0;border-radius:10px;padding:9px 13px;background:#fff;color:#10407e;cursor:pointer}
#mtov .mbar #mtetat{font-size:13px;opacity:.95}#mtov.ro #mtsv{display:none}
#mtov .corps{display:grid;grid-template-columns:250px minmax(0,1fr);min-height:0}
#mtov .liste{border-right:1px solid var(--line,#e3e3e8);padding:10px;display:grid;gap:8px;align-content:start;overflow:auto;background:var(--sunk,#ededf0)}
#mtov .liste .it{all:unset;box-sizing:border-box;cursor:pointer;display:grid;gap:2px;padding:9px 11px;border-radius:12px;border:1.5px solid var(--line,#e3e3e8);background:var(--surface,#fff)}
#mtov .liste .it[aria-current="true"]{border-color:#10407e;box-shadow:0 0 0 2px #10407e inset}#mtov .liste .it small{color:var(--muted,#6e6e73);font-size:12.5px}
#mtov .liste .recap{background:#e8eff8}#mtov .jauge{height:5px;border-radius:3px;background:var(--line,#e3e3e8);overflow:hidden}#mtov .jauge i{display:block;height:100%;background:#2f7d4a}
#mtov .ajout.haut{border-style:solid;border-color:#10407e;color:#10407e;background:#e8eff8}#mtov .ajout{font:600 14px inherit;border:1.5px dashed var(--muted,#6e6e73);border-radius:12px;padding:10px;background:none;color:var(--ink,#1d1d1f);cursor:pointer}
#mtov .fiche{padding:14px 18px 40px;display:grid;gap:14px;align-content:start;overflow:auto;-webkit-overflow-scrolling:touch}
#mtov .ftete{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px}#mtov .ftete h2{margin:0;font-size:22px;color:#10407e}
#mtov .vendu{background:#e8eff8;color:#1d2633;border-radius:14px;padding:13px 15px;display:grid;gap:8px;border:2px solid transparent}#mtov .vendu.vide{border-color:#c96a2c}#mtov .vendu p{margin:0;font-size:16px;overflow-wrap:anywhere}#mtov .vendu .seg{align-items:center}#mtov .ftete.simple{display:flex;justify-content:space-between;align-items:baseline;gap:12px}#mtov .suite{min-height:54px;font-size:17px;width:100%}#mtov details.grp>summary{cursor:pointer;font-weight:600;min-height:30px}
#mtov .grp{border:1px solid var(--line,#e3e3e8);border-radius:14px;padding:12px 14px;display:grid;gap:12px;background:var(--surface,#fff)}
#mtov .grp h3{font-size:15px;letter-spacing:.04em;text-transform:uppercase;color:#10407e;margin:0}#mtov .sub{font-size:13px;color:var(--muted,#6e6e73);margin:0}
#mtov .champs{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px 16px}
#mtov .ch{display:grid;gap:5px;align-content:start;min-width:0}#mtov .ch>span{font-size:14px;font-weight:600}#mtov .ch small{font-weight:400;color:var(--muted,#6e6e73)}#mtov .ch.large{grid-column:1/-1}
#mtov .tri{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}#mtov .tri label{display:grid;gap:3px}#mtov input.autre{margin-top:4px;border-style:dashed}#mtov .ch.prop .seg button[aria-pressed="true"]{background:#5b84b8;border-color:#5b84b8}#mtov .ch.prop>span::after{content:" · repris";font-weight:400;font-size:12px;color:#5b84b8}#mtov .ch.prop input{background:#eef4fb}#mtov .ch.vide{background:#fff1e0;box-shadow:0 0 0 2px #f0a35e;border-radius:10px;padding:6px 8px}#mtov .ch.vide>span::after{content:" · à remplir";font-weight:600;font-size:12px;color:#c96a2c}#mtov .ch.vide .mm,#mtov .ch.vide input[type=text],#mtov .ch.vide .seg button{border-color:#f0a35e}
#mtov .mm{display:flex;align-items:center;border:1px solid var(--line,#d3dae4);border-radius:10px;background:var(--surface,#fff);overflow:hidden}
#mtov .mm input{border:0;font:600 19px inherit;padding:8px 10px;width:100%;min-width:0;background:none;color:inherit}#mtov .mm em{font-style:normal;color:var(--muted,#6e6e73);padding:0 10px;font-size:14px}
#mtov input[type=text],#mtov textarea,#mtov .sel{font:400 16px inherit;width:100%;box-sizing:border-box;border:1px solid var(--line,#d3dae4);border-radius:10px;padding:9px 10px;background:var(--surface,#fff);color:inherit;min-width:0}
#mtov textarea{min-height:70px}
#mtov .seg{display:flex;flex-wrap:wrap;gap:6px}#mtov .seg button{font:600 14px inherit;padding:9px 12px;border-radius:10px;border:1.5px solid var(--line,#d3dae4);background:var(--surface,#fff);color:inherit;cursor:pointer}
#mtov .seg button[aria-pressed="true"]{background:#10407e;border-color:#10407e;color:#fff}
#mtov .pas{display:flex;align-items:center;gap:6px}#mtov .pas button{width:42px;height:42px;border-radius:10px;border:1.5px solid var(--line,#d3dae4);background:var(--surface,#fff);color:inherit;font:700 20px inherit;cursor:pointer}#mtov .pas b{min-width:30px;text-align:center;font-size:19px}
#mtov .hl{display:grid;grid-template-columns:minmax(150px,1.3fr) minmax(130px,1fr) minmax(150px,1.2fr) 70px 40px;gap:8px;align-items:center}
#mtov .hl .ml{font-size:14px;color:var(--muted,#6e6e73);text-align:right}#mtov .x{width:40px;height:40px;border-radius:10px;border:1px solid var(--line,#d3dae4);background:var(--surface,#fff);color:var(--muted,#6e6e73);font-size:18px;cursor:pointer}
#mtov .plus{font:600 14px inherit;border:1.5px dashed var(--muted,#6e6e73);border-radius:10px;padding:9px 12px;background:none;color:#10407e;cursor:pointer;justify-self:start}
#mtov .b1,#mtov .b2{font:600 15px inherit;border-radius:10px;padding:10px 14px;cursor:pointer;justify-self:start}#mtov .b1{background:#10407e;color:#fff;border:0}#mtov .b2{background:var(--surface,#fff);color:inherit;border:1.5px solid var(--line,#d3dae4)}
#mtov .b2.mini{padding:3px 8px;font-size:12px;margin-left:6px}#mtov .b2.rouge{color:#b83a3a}#mtov .acts{display:flex;flex-wrap:wrap;gap:10px}
#mtov .atb{display:flex;flex-wrap:wrap;gap:6px;align-items:center}#mtov .atb button{font:600 14px inherit;padding:8px 12px;border-radius:10px;border:1.5px solid var(--line,#d3dae4);background:var(--surface,#fff);color:inherit;cursor:pointer}
#mtov .atb button[aria-pressed="true"]{box-shadow:0 0 0 2px #10407e inset;border-color:#10407e}#mtov .atb .pt{width:34px;height:34px;padding:0;border-radius:50%}
.coupes{position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;aspect-ratio:3/1.5}.coupes.seul{grid-template-columns:1fr;aspect-ratio:2.2/1}.coupes.quatre{grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;aspect-ratio:1/1}.coupes.deux{grid-template-columns:1fr 1fr;aspect-ratio:2/1.05}
.coupes .pan{border:1px solid #c9d1dc;border-radius:10px;background:#fff;color:#1d2633;padding:6px;display:flex;flex-direction:column;gap:2px;min-height:0;overflow:hidden}
.coupes .pan h4{margin:0;font-size:13px;color:#10407e}.coupes .pan svg{flex:1;min-height:0;width:100%;height:100%}
.coupes .pan.grille{background-image:linear-gradient(#e4e9f0 1px,transparent 1px),linear-gradient(90deg,#e4e9f0 1px,transparent 1px);background-size:14px 14px}
.coupes canvas,.coupes .annsvg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#mtov .coupes.on canvas{pointer-events:auto;touch-action:none;outline:3px dashed #c96a2c;outline-offset:3px;border-radius:10px}#mtov .hs{cursor:pointer}
#mtov .photo{display:flex;gap:8px;align-items:center;flex-wrap:wrap}#mtov .photo label{font:600 14px inherit;padding:9px 12px;border-radius:10px;background:#e8eff8;color:#10407e;cursor:pointer}#mtov .photo img{width:70px;height:70px;object-fit:cover;border-radius:8px;display:block}
#mtov .alerte{border-left:4px solid #c96a2c;background:#fbe3d3;color:#1d2633;padding:8px 12px;border-radius:0 8px 8px 0;font-size:14px}
#mtov table.rc{width:100%;border-collapse:collapse;font-size:15px}#mtov table.rc th,#mtov table.rc td{text-align:left;padding:8px;border-bottom:1px solid var(--line,#e3e3e8)}#mtov table.rc td.n{font-weight:700;color:#10407e}
#mtov.ro .fiche input,#mtov.ro .fiche select,#mtov.ro .fiche textarea,#mtov.ro .fiche button{pointer-events:none}
@media (max-width:760px){#mtov .corps{grid-template-columns:1fr;grid-template-rows:auto 1fr}#mtov .liste{grid-auto-flow:column;grid-auto-columns:200px;overflow-x:auto;border-right:0;border-bottom:1px solid var(--line,#e3e3e8)}#mtov .hl{grid-template-columns:1fr 1fr}}
.coupes .hh{cursor:pointer}.coupes .hh:hover polyline:first-child{stroke:#0952a1}
.hpop{position:absolute;z-index:5;width:260px;background:#fff;color:#1d2633;border:1px solid #10407e;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.2);padding:10px;display:grid;gap:7px;font-size:14px}
.hpop label{display:grid;gap:3px;font-weight:600}.hpop select,.hpop input{font:15px inherit;padding:7px;border:1px solid #c9d1dc;border-radius:8px;width:100%;box-sizing:border-box}
.hpop .hpa{display:flex;gap:6px;justify-content:flex-end}.hpop button{font:600 14px inherit;padding:7px 11px;border-radius:8px;cursor:pointer;border:1px solid #c9d1dc;background:#fff}.hpop .b1{background:#10407e;color:#fff;border-color:#10407e}.hpop .rouge{color:#b83a3a}
.mtlire{color:#1d2633;background:#fff;font:14px/1.4 Helvetica,Arial,sans-serif;padding:4px}
.mtlire header{display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px;border-bottom:2px solid #10407e;padding-bottom:6px;margin-bottom:10px}.mtlire header b{font-size:18px;color:#10407e}
.mtlire .pp{margin-bottom:22px}.mtlire h2{font-size:17px;color:#10407e;margin:8px 0}.mtlire h2 small{font-weight:400;color:#566070;font-size:13px}
.mtlire .pg2{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}.mtlire table{border-collapse:collapse;width:100%}.mtlire th,.mtlire td{text-align:left;border-bottom:1px solid #e3e8ef;padding:4px 6px;vertical-align:top}.mtlire th{color:#566070;font-weight:600;width:42%}
.ecarts table{border:2px solid #c96a2c}.ecarts th{color:#c96a2c}.ecarts tr.e-ajout td,.ecarts tr.e-retire td{background:#fbe3d3}#mtov .it.ecart{background:#fbe3d3!important;border-color:#c96a2c}#mtov .ecn{color:#c96a2c}
.mtlire .lig td div{margin:2px 0}.mtlire .lig td div.prev{margin:2px 0;padding:3px 8px;font-weight:600}.mtlire .lig small{color:#566070}.mtlire h2.cq{margin-top:18px}
.mtlire .prev{border-left:4px solid #c96a2c;background:#fbe3d3;padding:6px 10px;border-radius:0 8px 8px 0;margin:4px 0;font-weight:600}
.mtlire .habt{border:2px solid #1f5fbf;border-radius:8px}.mtlire .habt th:first-child{color:#1f5fbf}.mtlire .cw{margin-top:8px;overflow-x:auto}.mtlire .cw .coupes{min-width:640px}
#mtov .corps .dv,#mtov .corps .dvpoig{display:none}
#mtov .corps.split{grid-template-columns:var(--dvw,46%) 14px 180px minmax(0,1fr)}
#mtov .corps.split .dv{display:grid;grid-template-rows:auto minmax(0,1fr);min-height:0;min-width:0;background:#525659}
#mtov .corps.split .dvpoig{display:block;background:#10407e;cursor:col-resize;touch-action:none;position:relative}
#mtov .dvpoig::after{content:"";position:absolute;left:4px;right:4px;top:50%;height:44px;margin-top:-22px;border-radius:3px;background:#fff;opacity:.75}
#mtov .dvbar{display:flex;gap:6px;align-items:center;padding:6px 8px;background:#e8eff8;flex-wrap:wrap}#mtov .dvbar .sp{margin-left:auto}
#mtov .dvbar select{font:600 14px inherit;max-width:230px;padding:7px;border-radius:8px;border:1px solid #c9d1dc}
#mtov .dvbar button{font:600 15px inherit;min-width:42px;height:42px;padding:0 10px;border-radius:10px;border:1.5px solid #c9d1dc;background:#fff;color:#10407e;cursor:pointer}
#mtov .dvpages{overflow:auto;-webkit-overflow-scrolling:touch;padding:8px;display:grid;gap:10px;justify-content:center;align-content:start;min-height:0}
#mtov .dvpg{position:relative;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.4)}#mtov .dvpg canvas{display:block;width:100%;height:100%}
#mtov .herite{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;background:#eaf6ec;border:1px solid #9fd3a8;border-radius:10px;padding:8px 12px;margin:4px 0 10px}#mtov .herite.part{background:#fff4e5;border-color:#f0b46a}#mtov .herite p{margin:0;flex:1 1 260px}
#mtov .parts{margin:0;padding:0;list-style:none;display:grid;gap:6px}#mtov .it.gen{border-left:4px solid #10407e}
#mtov .dvhl{position:absolute;inset:0;pointer-events:none}#mtov .dvhl i{position:absolute;background:rgba(255,212,0,.33);border:2px solid #e0a800;border-radius:4px}
#mtov .dvvide{color:#fff;padding:20px;text-align:center}#mtov .mbar #mtdvb[aria-pressed="true"]{background:#ffd400;color:#10407e}
#mtov .corps.split .fiche{padding:10px 12px 40px}#mtov .corps.split .champs{grid-template-columns:repeat(auto-fill,minmax(170px,1fr))}#mtov .corps.split .liste .it{padding:8px 9px}
@media (orientation:portrait){#mtov .corps.split{grid-template-columns:minmax(0,1fr);grid-template-rows:var(--dvw,46%) 14px auto minmax(0,1fr)}#mtov .corps.split .dvpoig{cursor:row-resize}
 #mtov .corps.split .dvpoig::after{left:50%;right:auto;width:44px;margin-left:-22px;top:4px;bottom:4px;height:auto;margin-top:0}
 #mtov .corps.split .liste{grid-auto-flow:column;grid-auto-columns:190px;overflow-x:auto;border-right:0;border-bottom:1px solid var(--line,#e3e3e8)}}
#mtprint{display:none}
@media print{body.mtprinting>*:not(#mtprint){display:none!important}body.mtprinting #mtprint{display:block;color:#1d2633;font:11px/1.35 Helvetica,Arial,sans-serif}
 #mtprint header{display:flex;justify-content:space-between;gap:10px;border-bottom:2px solid #10407e;padding-bottom:6px;margin-bottom:8px}#mtprint header b{font-size:18px;color:#10407e}
 #mtprint .pp{break-inside:avoid;margin-bottom:12px}#mtprint h2{font-size:14px;color:#10407e;margin:6px 0}#mtprint h2 small{font-weight:400;color:#566070}
 #mtprint .pg2{display:grid;grid-template-columns:1fr 1fr;gap:12px}#mtprint table{border-collapse:collapse;width:100%}#mtprint th,#mtprint td{text-align:left;border-bottom:1px solid #e3e8ef;padding:2px 4px;vertical-align:top}#mtprint th{color:#566070;font-weight:600;width:45%}
 #mtprint .cw{margin-top:6px;width:80%}#mtprint header b{white-space:nowrap}@page{size:A4;margin:12mm}}`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
const ov=document.createElement("div");ov.id="mtov";ov.hidden=true;ov.setAttribute("role","dialog");ov.setAttribute("aria-label","Métré sur tablette");
ov.innerHTML=`<div class="mbar"><b id="mttitre">Métré</b><span class="s" id="mtsous"></span><span class="s" id="mtglob"></span><span class="sp"></span><label>Jeu de pose<input id="mtjc" inputmode="numeric" aria-label="Jeu de pose par côté en mm"> mm / côté</label><label><input id="mtjt" inputmode="numeric" aria-label="Jeu de pose en tête en mm"> mm en tête</label><span id="mtetat"></span><button type="button" id="mtdvb" aria-pressed="false" hidden>📄 Devis</button><button type="button" id="mtsv">💾 Enregistrer</button><button type="button" id="mtcm">Fiche de commande</button><button type="button" id="mtpr">🖨️ Imprimer / PDF</button><button type="button" id="mtx">Fermer</button></div>
 <div class="corps"><div class="dv" id="mtdv"><div class="dvbar" id="mtdvbar"></div><div class="dvpages" id="mtdvp"></div></div><div class="dvpoig" id="mtdvh" role="separator" aria-label="Largeur du devis"></div><nav class="liste" id="mtliste" aria-label="Produits"></nav><div class="fiche" id="mtfiche"></div></div>`;
document.body.appendChild(ov);const pr=document.createElement("div");pr.id="mtprint";document.body.appendChild(pr);
$m("mtx").onclick=()=>mtClose();$m("mtdvb").onclick=()=>dvBascule();dvPoignee();$m("mtsv").onclick=()=>mtSaveNow();$m("mtpr").onclick=()=>{save();imprimer()};$m("mtcm").onclick=()=>{save();dcCommande({mt:S.mt},jobs.get(S.jid)||{})};
[["mtjc","c"],["mtjt","t"]].forEach(([id,k])=>{$m(id).oninput=e=>{if(ro())return;S.mt.jeu[k]=+e.target.value.replace(/\D/g,"")||0;sched()};$m(id).onchange=()=>redraw()});
addEventListener("beforeunload",e=>{if(S&&S.dirty){save();e.preventDefault();e.returnValue=""}});
})();
