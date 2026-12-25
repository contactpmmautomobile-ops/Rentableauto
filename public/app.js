{
const $=id=>document.getElementById(id);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const eur=v=>(isFinite(v)?Math.round(v).toLocaleString("fr-FR"):"–")+" €";
const pct=v=>(isFinite(v)?(v*100).toFixed(1).replace(".",","):"–")+" %";
const num=v=>{const x=parseFloat(v);return isFinite(x)?x:0};
const med=a=>{if(!a.length)return NaN;const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
const comps=s=>String(s||"").split(/[\s;,]+/).map(x=>parseFloat(x.replace(/\./g,""))).filter(x=>x>500);
const iso=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const now=()=>iso(new Date()),ago=n=>{const d=new Date();d.setDate(d.getDate()-n);return iso(d)};
const fdate=s=>String(s||"").split("-").reverse().join("/");
const vcls=v=>v==="Acheter"?"v-ok":v==="Éviter"?"v-bad":"v-warn",vtxt=v=>v==="Éviter"?"Ne pas se positionner":v;
const STAT={acheter:"À acheter",negocier:"À négocier",non:"Ne pas se positionner",achete:"Déjà acheté"};
const v2s=v=>v==="Acheter"?"acheter":v==="Éviter"?"non":"negocier";

const BLANK={lien:"",texte:"",label:"",annee:"",motorisation:"",km:"",energie:"",transmission:"",portes:"",places:"",critair:"",accidente:"",prix:"",frais:"",comps:"",compsIA:false,pvm:"",jours:40,rep:[],nett:3,ville:"",dist:"",roulant:true,plateau:false,imp:false,pays:"Allemagne",timp:"",coc:"",malus:"",cgi:"",tva:"",ht:false,cible:"",args:[],tips:[],alertes:[],ia:[],savedId:null};
const DEF={settings:{tva:"marge",taux:55,provision:10,coutKm:.3,trainKm:.12,plateauF:120,plateauKm:1.6,admin:250,ct:80,ecart:5,acc:15,tauxFin:6,marge:1200,nett1:60,nett2:50,nett3:120,nett4:250,ville:"Neuilly-Saint-Front"},
 plan:"decouverte",usage:{m:now().slice(0,7),n:3},
 draft:{...BLANK,label:"Peugeot 308 Allure (exemple)",annee:2018,motorisation:"1.2 PureTech 130",km:98000,energie:"Essence",transmission:"Manuelle",portes:5,places:5,critair:"1",accidente:"Non",prix:9200,frais:0,comps:"12490 11990 12900 11500 12300",rep:[{l:"Disques et plaquettes avant",h:1.5,p:180,src:"Essai routier"},{l:"Pneus avant",h:.5,p:190,src:"Photo"}],ville:"Reims",dist:58},
 analyses:[[1,6,"Renault Clio IV 1.5 dCi 90",6900,9310,1180,612,6380,30,"Élevée","Négocier"],[2,4,"VW Golf 7 2.0 TDI DSG",13500,17670,2950,525,12690,45,"Moyenne","Négocier"],[3,2,"Peugeot 3008 1.6 BlueHDi",14200,18620,1350,2333,15380,35,"Élevée","Acheter"],[4,1,"Citroën C3 1.2 PureTech",7400,8360,1650,-850,5570,50,"Moyenne","Éviter"]].map(([id,d,label,prix,pv,F,net,pmax,jours,conf,verdict])=>({id,date:ago(d),label,prix,pv,F,net,pmax,jours,conf,verdict,statut:v2s(verdict)})),
 stock:[{id:1,label:"Dacia Sandero 0.9 TCe",pa:5200,pvEst:7650,netEst:1142,fr:1020,da:ago(120),pv:7400,dv:ago(78)},{id:2,label:"Renault Captur 1.5 dCi",pa:8900,pvEst:12350,netEst:1575,fr:1610,da:ago(95),pv:12600,dv:ago(40)},{id:3,label:"Ford Fiesta 1.0 EcoBoost",pa:6100,pvEst:8740,netEst:1100,fr:1240,da:ago(97),pv:null,dv:""},{id:4,label:"Toyota Yaris hybride",pa:10400,pvEst:13780,netEst:2017,fr:760,da:ago(22),pv:null,dv:""}]};
const clone=o=>JSON.parse(JSON.stringify(o));
const vide=()=>({settings:clone(DEF.settings),plan:"decouverte",credits:0,usage:{m:now().slice(0,7),n:0},draft:clone(BLANK),analyses:[],stock:[],profil:{}});
let S=vide(),U=null;
const sb=supabase.createClient(RA_CONFIG.url,RA_CONFIG.key,{auth:{flowType:"pkce"}});

/* ---------- Synchronisation avec la base ---------- */
const nul=v=>v===""||v===undefined||v===null||!isFinite(Number(v))?null:Number(v),ent=v=>{const x=nul(v);return x===null?null:Math.round(x)};
const DV={Acheter:"acheter","Négocier":"negocier","Éviter":"eviter"},VD={acheter:"Acheter",negocier:"Négocier",eviter:"Éviter"};
const toA=x=>({id:x.id,user_id:U.id,label:x.label,listing_url:x.draft.lien||null,year:ent(x.draft.annee),km:ent(x.draft.km),asking_price:nul(x.prix),inputs:x.draft,results:{pv:x.pv,F:x.F,jours:x.jours,conf:x.conf,rev:x.rev,stocked:!!x.stocked},verdict:DV[x.verdict]||null,net:nul(x.net),max_price:nul(x.pmax),tva_regime:x.tva||"marge",price_ht:!!x.ht,statut:x.statut||null});
const frA=r=>({...r.results,id:r.id,date:iso(new Date(r.created_at)),label:r.label,prix:num(r.asking_price),net:num(r.net),pmax:num(r.max_price),verdict:VD[r.verdict]||"Négocier",tva:r.tva_regime,ht:r.price_ht,statut:r.statut,draft:{...clone(BLANK),...r.inputs}});
const toV=x=>({id:x.id,user_id:U.id,analysis_id:x.aid||null,label:x.label,purchase_price:num(x.pa),real_costs:nul(x.fr),est_resale:nul(x.pvEst),est_net:nul(x.netEst),purchase_date:x.da||null,sale_price:x.pv||null,sale_date:x.dv||null,is_backtest:!!x.bt,tva_regime:x.tva||"marge",price_ht:!!x.ht,year:ent(x.annee),km:ent(x.km),fuel:x.energie||null});
const frV=r=>({id:r.id,aid:r.analysis_id,label:r.label,pa:num(r.purchase_price),fr:num(r.real_costs),pvEst:num(r.est_resale),netEst:num(r.est_net),da:r.purchase_date,pv:r.sale_price===null?null:num(r.sale_price),dv:r.sale_date||"",bt:r.is_backtest,tva:r.tva_regime,ht:r.price_ht,annee:r.year,km:r.km,energie:r.fuel});
let ombre={s:"",a:new Map(),v:new Map()},tm=0,enCours=null,enAttente=false;
const cle=()=>"ra3-"+U.id;
const save=()=>{if(!U)return;try{localStorage.setItem(cle(),JSON.stringify(S.draft))}catch(e){}enAttente=true;clearTimeout(tm);tm=setTimeout(push,700)};
const erreur=t=>{$("bar").hidden=!t;$("bar").textContent=t||""};
const chk=r=>{if(r.error)throw r.error;return r.data};
async function diff(table,liste,ombreT,conv){const vus=new Set();
 for(const x of liste){vus.add(x.id);const o=conv(x),j=JSON.stringify(o);if(ombreT.get(x.id)===j)continue;
  if(ombreT.has(x.id)){const{id,user_id,...c}=o;chk(await sb.from(table).update(c).eq("id",id))}else chk(await sb.from(table).insert(o));ombreT.set(x.id,j)}
 for(const id of [...ombreT.keys()])if(!vus.has(id)){chk(await sb.from(table).delete().eq("id",id));ombreT.delete(id)}}
async function pushUn(){const j=JSON.stringify(S.settings);
 if(j!==ombre.s){chk(await sb.from("user_settings").update({data:S.settings}).eq("user_id",U.id));ombre.s=j}
 await diff("analyses",S.analyses.slice(),ombre.a,toA);await diff("vehicles",S.stock.slice(),ombre.v,toV)}
function push(){clearTimeout(tm);if(!U)return Promise.resolve(true);
 enCours=(enCours||Promise.resolve()).then(async()=>{if(!U)return true;enAttente=false;try{await pushUn();if(!enAttente)erreur("");return true}catch(e){console.error(e);enAttente=true;erreur("Enregistrement impossible. Gardez cette page ouverte : nouvel essai dans 10 secondes.");clearTimeout(tm);tm=setTimeout(push,10000);return false}});return enCours}
addEventListener("beforeunload",e=>{if(U&&enAttente)e.preventDefault()});
async function compteur(){const m=now().slice(0,7)+"-01",[a,c]=await Promise.all([sb.from("subscriptions").select("plan,status,credits").maybeSingle(),sb.from("usage_counters").select("analyses").eq("month",m).maybeSingle()]);
 const abo=chk(a)||{plan:"decouverte",credits:0},n=chk(c);S.plan=abo.status==="active"?abo.plan:"decouverte";S.credits=abo.credits;S.usage={m:m.slice(0,7),n:n?n.analyses:0};meter()}
async function tout(table){const o=[];for(let i=0;;i+=1000){const d=chk(await sb.from(table).select("*").order("created_at",{ascending:false}).order("id").range(i,i+999));o.push(...d);if(d.length<1000)return o}}
async function charger(){S=vide();
 const [reg,prof,an,ve]=await Promise.all([sb.from("user_settings").select("data").single(),sb.from("profiles").select("company,share_anonymous").single(),tout("analyses"),tout("vehicles")]);
 S.settings={...S.settings,...chk(reg).data};S.profil=chk(prof);S.analyses=an.map(frA);S.stock=ve.map(frV);
 ombre={s:JSON.stringify(chk(reg).data),a:new Map(S.analyses.map(x=>[x.id,JSON.stringify(toA(x))])),v:new Map(S.stock.map(x=>[x.id,JSON.stringify(toV(x))]))};
 try{const d=JSON.parse(localStorage.getItem(cle()));if(d)S.draft={...clone(BLANK),...d}}catch(e){}
 if(S.draft.savedId&&!ombre.a.has(S.draft.savedId))S.draft.savedId=null;
 await compteur()}

/* ---------- Calcul ---------- */
const REG={marge:"TVA sur marge",recup:"TVA récupérable",franchise:"Franchise de TVA"};
const regime=(a,s)=>s.tva==="franchise"?"franchise":(a.tva||s.tva||"marge");
// al : part de la vente conservée après TVA ; be : coût réel d'un euro de prix saisi
const coef=(g,ht)=>g==="recup"?{al:5/6,be:ht?1:5/6}:g==="franchise"?{al:1,be:ht?1.2:1}:{al:5/6,be:5/6};
const brut=(pv,pa,g,ht)=>{const k=coef(g,ht);return g==="marge"&&pv<pa?pv-pa:pv*k.al-pa*k.be};
const tvaDue=(pv,pa,g)=>g==="recup"?pv/6:g==="franchise"?0:Math.max(0,pv-pa)/6;
function calc(a,s){
 const reg=regime(a,s),ht=reg!=="marge"&&!!a.ht,K=coef(reg,ht),g=reg==="franchise"?1.2:1;
 const c=comps(a.comps),m=med(c),acc=a.accidente==="Oui"?1-num(s.acc)/100:1,pvAuto=m*(1-s.ecart/100)*acc,force=num(a.pvm)>0,pv=force?num(a.pvm):pvAuto;
 const spread=c.length?(Math.max(...c)-Math.min(...c))/m:1;
 const conf=force?"Imposée":a.compsIA?"À vérifier":c.length>=5&&spread<.12?"Élevée":c.length>=3&&spread<.2?"Moyenne":"Faible";
 const repMO=a.rep.reduce((t,l)=>t+num(l.h)*s.taux,0),repP=a.rep.reduce((t,l)=>t+num(l.p),0)*g,rep=repMO+repP,prov=rep*s.provision/100;
 const plat=!a.roulant||a.plateau,d=num(a.dist),transport=plat?(num(s.plateauF)+d*s.plateauKm)*g:d*s.coutKm+d*s.trainKm;
 const nett=num(s["nett"+a.nett])*g,ct=num(s.ct)*g,imp=a.imp?num(a.timp)*g+num(a.coc)+num(a.malus)+num(a.cgi):0,frais=num(a.frais)*g,r=s.tauxFin/100*num(a.jours)/365,PA=num(a.prix);
 const F0=rep+prov+transport+num(s.admin)+ct+nett+imp+frais,F=F0+r*PA,PAn=reg==="marge"?PA:PA*K.be,tva=tvaDue(pv,PA,reg),mb=reg==="recup"?pv/1.2-PAn:pv-PAn,net=brut(pv,PA,reg,ht)-F;
 const pmax=(pv*K.al-F0-s.marge)/(K.be+r),plancher=(PA*K.be+F+100)/K.al,pr=pv*.95,netP=brut(pr,PA,reg,ht)-F-rep*.3;
 const ok=isFinite(pv)&&PA>0;let verdict="–";
 if(ok)verdict=PA<=pmax?(conf==="Faible"||conf==="À vérifier"?"Négocier":"Acheter"):(PA<=pmax*1.08||net>0)?"Négocier":"Éviter";
 const offre=Math.max(0,Math.floor(Math.min(pmax,PA)/100)*100);
 const o=offre,netO=brut(pv,o,reg,ht)-F0-r*o;
 return{reg,ht,PAn,ct,ok,c,m,pv,pvAuto,spread,conf,repMO,repP,rep,prov,plat,transport,nett,imp,frais,immo:r*PA,F,PA,mb,tva,net,pmax,plancher,netP,netO,verdict,offre};
}
function ruler(r){const lo=Math.min(r.pmax,r.PA)*.85,hi=Math.max(r.pmax*1.08,r.PA)*1.08,X=v=>Math.max(0,Math.min(100,(v-lo)/(hi-lo)*100)),tx=p=>p<20?"transform:none":p>80?"transform:translateX(-100%)":"";
 const a=X(r.pmax),b=X(r.pmax*1.08),p=X(r.PA);
 return`<div class="ruler" role="img" aria-label="Prix demandé ${eur(r.PA)}, prix maximum ${eur(r.pmax)}"><div class="zone" style="left:0;width:${a}%;background:#6db584"></div><div class="zone" style="left:${a}%;width:${b-a}%;background:#edb35a"></div><div class="zone" style="left:${b}%;right:0;background:#dd8278"></div><div class="mk g t" style="left:${a}%"><span style="${tx(a)}">Prix max ${eur(r.pmax)}</span></div><div class="mk b" style="left:${p}%"><span style="${tx(p)}">Demandé ${eur(r.PA)}</span></div></div>`}

/* ---------- Accueil ---------- */
function hero(){const r=calc({...DEF.draft,prix:$("h-prix").value},DEF.settings);$("h-out").innerHTML=`<div class="verdict ${vcls(r.verdict)}">${vtxt(r.verdict)}</div>${ruler(r)}<div class="kpis"><div class="kpi"><b>${eur(r.net)}</b>bénéfice net</div><div class="kpi"><b>${eur(r.pv)}</b>revente estimée</div><div class="kpi"><b>${eur(r.F)}</b>frais et travaux</div></div>`}
$("h-prix").oninput=hero;

function quota(){return S.plan==="decouverte"&&S.usage.n>=5&&S.credits<1}
function meter(){$("meter").innerHTML=!U?"":S.plan==="decouverte"?`Offre Découverte : <b>${S.usage.n}/5</b> analyses ce mois${S.credits?` · ${num(S.credits)} crédit(s)`:""}`:`Offre <b>${S.plan==="pro"?"Pro":"Standard"}</b> : analyses illimitées`}

/* ---------- Recherches ---------- */
const FIELDS=["lien","texte","label","annee","motorisation","km","energie","transmission","portes","places","critair","accidente","prix","frais","comps","pvm","jours","nett","tva","ville","dist","pays","timp","coc","malus","cgi"],CHK=["roulant","plateau","imp","ht"];
const AUTO=["label","annee","motorisation","km","energie","transmission","portes","places","critair","accidente","prix","frais","ville"];
const NAMES={label:"véhicule",annee:"année",motorisation:"motorisation",km:"kilométrage",energie:"énergie",transmission:"transmission",portes:"portes",places:"places",critair:"Crit'Air",accidente:"accidenté ou non",prix:"prix",frais:"frais",ville:"ville"};
function fillForm(){const a=S.draft;FIELDS.forEach(k=>$("a-"+k).value=a[k]??"");CHK.forEach(k=>$("a-"+k).checked=!!a[k]);$("u-ville").value=S.settings.ville||"";marks();renderRep()}
function marks(){const a=S.draft;AUTO.forEach(k=>{const e=$("a-"+k);e.classList.toggle("ia",a.ia.includes(k));e.classList.toggle("miss",a.ia.length>0&&!a.ia.includes(k)&&(a[k]===""||a[k]==null))})}
function renderRep(){$("rep").innerHTML=S.draft.rep.map((l,i)=>`<tr><td><input id="rl${i}" data-i="${i}" data-k="l" value="${esc(l.l)}" aria-label="Intervention">${l.src?`<span class="hint">${esc(l.src)}</span>`:""}</td><td class="n"><input id="rh${i}" data-i="${i}" data-k="h" type="number" step="0.5" value="${esc(l.h)}" style="width:4.6em;margin-left:auto" aria-label="Heures"></td><td class="n"><input id="rp${i}" data-i="${i}" data-k="p" type="number" value="${esc(l.p)}" style="width:5.4em;margin-left:auto" aria-label="Pièces"></td><td><button class="ghost sm" data-del="${i}" aria-label="Supprimer la ligne">×</button></td></tr>`).join("")||'<tr><td colspan="4">Aucune réparation relevée.</td></tr>'}
$("rep").addEventListener("input",e=>{const t=e.target;if(t.dataset.k){S.draft.rep[+t.dataset.i][t.dataset.k]=t.value;upd()}});
$("rep").addEventListener("click",e=>{const i=e.target.dataset.del;if(i!==undefined){S.draft.rep.splice(+i,1);renderRep();upd()}});
$("add-rep").onclick=()=>{S.draft.rep.push({l:"",h:0,p:0,src:"Saisie"});renderRep();upd()};
[...FIELDS,...CHK].forEach(k=>$("a-"+k).addEventListener("input",e=>{const a=S.draft,el=e.target;a[k]=el.type==="checkbox"?el.checked:el.value;a.ia=a.ia.filter(x=>x!==k);
 if(k==="comps")a.compsIA=false;if(k==="roulant"&&!a.roulant){a.plateau=true;$("a-plateau").checked=true}
 if(k==="annee"||k==="energie"){const c=crit(a);if(c){a.critair=c;$("a-critair").value=c}}
 if(k==="ville")geoLocal();marks();upd()}));
$("u-ville").addEventListener("input",e=>{S.settings.ville=e.target.value;$("s-ville").value=e.target.value;geoLocal();upd()});
function crit(a){const y=num(a.annee),e=a.energie;if(!e)return"";if(e==="Électrique")return"0";if(e==="GPL"||e==="Hybride rechargeable")return"1";if(!y)return"";if(e==="Diesel")return y>=2011?"2":y>=2006?"3":y>=2001?"4":y>=1997?"5":"Non classé";return y>=2011?"1":y>=2006?"2":y>=1997?"3":"Non classé"}
function vigil(a){const t=(a.label+" "+a.motorisation).toLowerCase(),d=a.energie==="Diesel"||/dci|hdi|tdi|cdi|jtd|crdi/.test(t),o=[];
 if(/puretech/.test(t))o.push(["Moteur PureTech","courroie de distribution humide souvent signalée selon la génération. Demander la preuve du remplacement.",900]);
 if(/dsg|dct|edc|s.?tronic|powershift/.test(t))o.push(["Boîte double embrayage","embrayage et mécatronique souvent signalés. Essai à froid et en côte.",1500]);
 if(d&&num(a.km)>150000)o.push(["Diesel à fort kilométrage","injecteurs et turbo à contrôler.",900]);
 else if(d&&num(a.annee)>=2011)o.push(["Diesel récent","FAP, vanne EGR et AdBlue à contrôler : lire les codes défaut.",800]);
 if(/hybride|électrique/i.test(a.energie))o.push(["Batterie","demander le certificat d'état de santé (SoH).",0]);return o}

/* Villes : position approchée, distance routière ≈ vol d'oiseau × 1,25 */
const V={};"Paris,48.86,2.35;Marseille,43.3,5.37;Lyon,45.76,4.84;Toulouse,43.6,1.44;Nice,43.7,7.27;Nantes,47.22,-1.55;Montpellier,43.61,3.88;Strasbourg,48.57,7.75;Bordeaux,44.84,-.58;Lille,50.63,3.06;Rennes,48.11,-1.68;Reims,49.26,4.03;Le Havre,49.49,.11;Saint Etienne,45.44,4.39;Toulon,43.12,5.93;Grenoble,45.19,5.72;Dijon,47.32,5.04;Angers,47.47,-.55;Nimes,43.84,4.36;Clermont Ferrand,45.78,3.08;Le Mans,48.01,.2;Brest,48.39,-4.49;Tours,47.39,.69;Amiens,49.89,2.3;Limoges,45.83,1.26;Annecy,45.9,6.13;Perpignan,42.69,2.9;Metz,49.12,6.18;Besancon,47.24,6.02;Orleans,47.9,1.91;Rouen,49.44,1.1;Mulhouse,47.75,7.34;Caen,49.18,-.37;Nancy,48.69,6.18;Avignon,43.95,4.81;Poitiers,46.58,.34;La Rochelle,46.16,-1.15;Pau,43.3,-.37;Troyes,48.3,4.07;Chartres,48.45,1.49;Beauvais,49.43,2.08;Compiegne,49.42,2.83;Soissons,49.38,3.32;Laon,49.56,3.62;Saint Quentin,49.85,3.29;Chateau Thierry,49.04,3.4;Neuilly Saint Front,49.17,3.26;Meaux,48.96,2.88;Melun,48.54,2.66;Evry,48.63,2.44;Versailles,48.8,2.13;Creteil,48.79,2.46;Cergy,49.04,2.08;Senlis,49.21,2.59;Creil,49.26,2.48;Epernay,49.04,3.96;Charleville Mezieres,49.77,4.72;Valenciennes,50.36,3.52;Dunkerque,51.03,2.38;Calais,50.95,1.86;Arras,50.29,2.78;Bayonne,43.49,-1.47;Valence,44.93,4.89;Chambery,45.57,5.92;Colmar,48.08,7.36;Auxerre,47.8,3.57;Bourges,47.08,2.4;Evreux,49.02,1.15;Bruxelles,50.85,4.35;Luxembourg,49.61,6.13;Francfort,50.11,8.68;Cologne,50.94,6.96;Munich,48.14,11.58;Berlin,52.52,13.4;Hambourg,53.55,9.99;Stuttgart,48.78,9.18;Barcelone,41.39,2.17;Madrid,40.42,-3.7;Malaga,36.72,-4.42;Milan,45.46,9.19;Amsterdam,52.37,4.9".split(";").forEach(x=>{const[n,a,b]=x.split(",");V[nv(n)]=[+a,+b]});
function nv(s){return String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/\(.*?\)|\d+|cedex/g," ").replace(/[^a-z]+/g," ").replace(/\bst\b/g,"saint").trim()}
function km(a,b){const R=Math.PI/180,h=Math.sin((b[0]-a[0])*R/2)**2+Math.cos(a[0]*R)*Math.cos(b[0]*R)*Math.sin((b[1]-a[1])*R/2)**2;return Math.round(12742*Math.asin(Math.sqrt(h))*1.25)}
function geoLocal(){const a=S.draft,p=V[nv(S.settings.ville)],q=V[nv(a.ville)];a.dist=p&&q?km(p,q):"";$("a-dist").value=a.dist}
async function commune(v){const k=nv(v);if(V[k])return{p:V[k],n:v};const r=await fetch("https://data.geopf.fr/geocodage/search?type=municipality&limit=1&q="+encodeURIComponent(v.replace(/[()]/g," ").trim()));if(!r.ok)throw 0;const f=((await r.json()).features||[])[0];if(!f||num(f.properties.score)<.5)return null;const[x,y]=f.geometry.coordinates;V[k]=[y,x];return{p:V[k],n:f.properties.label+(f.properties.postcode?" ("+f.properties.postcode+")":"")}}
async function geo(){const u=S.settings.ville,d=S.draft,w=d.ville;if(!u||!w)return;$("tr-expl").textContent="Recherche de la distance…";
 try{const[a,b]=await Promise.all([commune(u),commune(w)]);if(S.draft!==d||d.ville!==w)return;if(!a||!b){upd();$("tr-expl").textContent="Ville non reconnue : saisissez la distance.";return}geoLocal();upd();$("tr-expl").textContent+=` De ${a.n} à ${b.n}.`}
 catch(e){$("tr-expl").textContent="Distance indisponible : saisissez-la."}}
$("geo").onclick=geo;["a-ville","u-ville"].forEach(i=>$(i).addEventListener("change",()=>{if(!S.draft.imp&&!S.draft.dist)geo()}));

function upd(){const a=S.draft,s=S.settings,r=calc(a,s);
 $("imp-box").hidden=!a.imp;$("a-tva").disabled=s.tva==="franchise";$("l-ht").hidden=r.reg==="marge";
 $("tva-h").textContent=r.reg==="recup"?(r.ht?"TVA récupérable, prix HT : la TVA est due sur tout le prix de vente. Pour un achat en France, prévoyez d'avancer 20 % de TVA.":"TVA récupérable, prix TTC : la TVA d'achat est déduite, celle de vente est due."):r.reg==="franchise"?"Franchise de TVA : rien à reverser, mais 20 % de TVA non récupérable sont ajoutés à vos frais HT.":"TVA sur marge : due sur la différence entre vente et achat.";$("a-plateau").disabled=!a.roulant;
 $("vig").innerHTML=vigil(a).map(([n,t,p],i)=>`<div class="alert"><b>${n}</b> : ${t}${p&&!a.rep.some(l=>l.l==="Provision : "+n)?` <button class="ghost sm" data-v="${i}">Ajouter une provision de ${eur(p)}</button>`:""}</div>`).join("");
 $("crit-h").textContent=crit(a)?`Crit'Air déduit de l'énergie et de l'année : ${crit(a)}. À confirmer sur la carte grise.`:"";
 $("pv-expl").textContent=num(a.pvm)>0?"Prix de revente imposé : les annonces comparables sont ignorées.":r.c.length?`Médiane de ${r.c.length} annonces : ${eur(r.m)}, moins ${s.ecart} % d'écart annonce/vente${a.accidente==="Oui"?`, moins ${s.acc} % de décote accident`:""} = ${eur(r.pvAuto)}.${a.compsIA?" Prix trouvés par IA : à vérifier, le verdict reste limité à « Négocier ».":""}`:"Ajoutez au moins 3 annonces comparables.";
 $("mk-ok").hidden=!a.compsIA;
 $("rep-expl").textContent=`Main-d'œuvre à ${s.taux} €/h : ${eur(r.repMO)} · pièces ${r.reg==="franchise"?"TTC ":"HT "}${eur(r.repP)} · aléas ${s.provision} % : ${eur(r.prov)}`;
 const known=V[nv(s.ville)]&&V[nv(a.ville)];$("geo").hidden=!a.ville||!s.ville||!!known;
 $("waze").innerHTML=a.ville?`<a href="https://www.waze.com/ul?q=${encodeURIComponent(a.ville)}&navigate=yes" target="_blank" rel="noopener">Itinéraire Waze</a>`:"";
 $("tr-expl").textContent=num(a.dist)||r.plat?`${r.plat?`Plateau : ${eur(num(s.plateauF))} + ${num(a.dist)} km`:`Aller en train, retour au volant : ${num(a.dist)} km`} = ${eur(r.transport)}.${known?" Distance approchée, modifiable.":""}`:"Indiquez les deux villes ou la distance.";
 $("r-sum").textContent=r.ok?`${vtxt(r.verdict)} · net ${eur(r.net)} · prix max ${eur(r.pmax)}`:!r.PA?"Il manque le prix demandé.":"Il manque le prix de revente ou des annonces comparables.";
 if(a.savedId){const x=S.analyses.find(y=>y.id===a.savedId);if(x&&r.ok)Object.assign(x,snap(r,a))}
 save()}
$("vig").addEventListener("click",e=>{const i=e.target.dataset.v;if(i===undefined)return;const v=vigil(S.draft)[+i];S.draft.rep.push({l:"Provision : "+v[0],h:0,p:v[2],src:"Point de vigilance"});renderRep();upd()});
$("mk-ok").onclick=()=>{S.draft.compsIA=false;upd()};
function setDraft(d){if(ctl)ctl.abort();S.draft=d;photos=[];thumbs();$("fill-out").innerHTML="";$("fill-msg").textContent="";$("mk-msg").textContent="";fillForm();upd()}
$("new").onclick=()=>setDraft(clone(BLANK));$("demo").onclick=()=>setDraft(clone(DEF.draft));

const snap=(r,a)=>({label:a.label||"Sans nom",prix:r.PA,pv:Math.round(r.pv),F:Math.round(r.F),net:Math.round(r.net),pmax:Math.round(r.pmax),jours:num(a.jours),conf:r.conf,verdict:r.verdict,tva:r.reg,ht:r.ht,rev:Math.round(r.PAn+r.F),draft:clone({...a,texte:""})});
let motif="",ecrit=null;
function record(){if(!ecrit)ecrit=record1().finally(()=>ecrit=null);return ecrit}
async function record1(){const a=S.draft,r=calc(a,S.settings);if(!r.ok)return null;let x=S.analyses.find(y=>y.id===a.savedId);if(x)return x;motif="";
 x={id:crypto.randomUUID(),date:now(),statut:null,...snap(r,a)};const o=toA(x),{error}=await sb.from("analyses").insert(o);
 if(error){motif=/QUOTA/.test(error.message)?"quota":"reseau";console.error(error);return null}
 ombre.a.set(x.id,JSON.stringify(o));a.savedId=x.id;x.draft.savedId=x.id;S.analyses.unshift(x);save();compteur().catch(()=>{});return x}
const RESEAU='<div class="alert bad">Enregistrement impossible. Vérifiez votre connexion et réessayez.</div>';
const QUOTA='<div class="alert"><b>Vos 5 analyses du mois sont utilisées.</b> <a href="#offres">Voir les offres</a>, elles se renouvellent le 1er du mois.</div>';
$("go").onclick=async()=>{const r=calc(S.draft,S.settings);$("quota").innerHTML="";if(!r.ok){$("r-sum").textContent=(r.PA?"Ajoutez un prix de revente ou des annonces comparables":"Ajoutez le prix demandé")+" pour lancer l'analyse.";$(r.PA?"a-comps":"a-prix").focus();return}$("go").disabled=true;const x=await record();$("go").disabled=false;if(!x){$("quota").innerHTML=motif==="quota"?QUOTA:RESEAU;return}location.hash="analyse"};

/* ---------- Lecture par IA ---------- */
let photos=[],ctl=null;
const ERR={quota:"Limite mensuelle de lectures atteinte. Saisissez les données à la main.",plafond:"La lecture automatique est suspendue pour ce mois. Saisissez les données à la main.",connexion:"Votre session a expiré : reconnectez-vous.",configuration:"La lecture automatique n'est pas encore activée.",illisible:"Réponse illisible. Réessayez avec moins de texte.",arret:"Lecture arrêtée.",photo:"Une photo est illisible : utilisez JPEG, PNG ou WebP."};
const errTxt=e=>ERR[e&&e.name==="AbortError"?"arret":e&&e.code]||"La lecture a échoué. Réessayez.";
async function lire(corps,signal){const{data}=await sb.auth.getSession();if(!data.session)throw{code:"connexion"};const r=await fetch("/api/lecture",{method:"POST",signal,headers:{"content-type":"application/json",authorization:"Bearer "+data.session.access_token},body:JSON.stringify(corps)});let j=null;try{j=await r.json()}catch(e){}if(!r.ok||!j)throw{code:j&&j.erreur};return j.resultat}
async function reduire(f){let b;try{b=await createImageBitmap(f)}catch(e){throw{code:"photo"}}const k=Math.min(1,1280/Math.max(b.width,b.height)),c=document.createElement("canvas");c.width=Math.max(1,Math.round(b.width*k));c.height=Math.max(1,Math.round(b.height*k));const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(b,0,0,c.width,c.height);b.close();return c.toDataURL("image/jpeg",.8).split(",")[1]}
function addPhotos(fs){const mx=5;const n=[...fs].filter(f=>f.type.startsWith("image/"));photos=[...photos,...n].slice(0,mx);if(n.length&&photos.length===mx)$("fill-msg").textContent=`${mx} photos maximum : choisissez celles qui montrent les défauts.`;thumbs()}
let urls=[];function thumbs(){urls.forEach(u=>URL.revokeObjectURL(u));urls=photos.map(f=>URL.createObjectURL(f));$("thumbs").innerHTML=urls.map((u,i)=>`<button data-x="${i}" aria-label="Retirer la photo ${i+1}" title="Retirer"><img src="${u}" alt="Photo ${i+1}"></button>`).join("")}
$("ph").onchange=e=>{addPhotos(e.target.files);e.target.value=""};
$("thumbs").onclick=e=>{const b=e.target.closest("[data-x]");if(b){photos.splice(+b.dataset.x,1);thumbs()}};
$("a-texte").addEventListener("paste",e=>{const f=e.clipboardData&&e.clipboardData.files;if(f&&f.length){addPhotos(f);if(!e.clipboardData.getData("text/plain"))e.preventDefault()}});
$("stop").onclick=()=>ctl&&ctl.abort();
$("fill").onclick=async()=>{const d=S.draft,txt=d.texte.trim(),out=$("fill-out"),msg=$("fill-msg");out.innerHTML="";
 if(!txt&&!photos.length){msg.textContent=d.lien.trim()?"Le lien est gardé, mais ces sites bloquent sa lecture : ajoutez le texte ou des photos.":"Collez le texte de l'annonce ou ajoutez des photos.";return}
 ctl=new AbortController();const my=ctl;$("fill").disabled=true;$("stop").hidden=false;msg.textContent="Lecture de l'annonce"+(photos.length?" et des photos":"")+" (jusqu'à 1 minute)…";
 try{const j=await lire({type:"annonce",texte:txt,photos:await Promise.all(photos.map(reduire))},my.signal);if(S.draft!==d)return;
  if(!j||typeof j!=="object"||j.trouve===false){msg.textContent="";out.innerHTML='<div class="alert"><b>Annonce non lue.</b> Aucun véhicule identifié dans ce contenu.</div>';return}
  apply(j)}
 catch(e){msg.textContent=errTxt(e)}
 finally{if(ctl===my)ctl=null;$("fill").disabled=false;$("stop").hidden=true}};
const nb=v=>{if(v===null||v===undefined||v==="")return"";const x=typeof v==="number"?v:parseFloat(String(v).replace(/[^\d.,]/g,"").replace(/[.,](?=\d{3}(\D|$))/g,"").replace(",","."));return isFinite(x)&&x>=0?x:""};
const pick=(v,id)=>{const t=nv0(v);return[...$(id).options].map(o=>o.value).find(x=>x&&nv0(x)===t)||""},nv0=s=>String(s??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
const strs=a=>Array.isArray(a)?a.filter(x=>typeof x==="string"&&x.trim()).slice(0,5).map(x=>x.slice(0,300)):[];
function apply(j){const o=S.draft,a={...clone(BLANK),lien:o.lien,texte:o.texte,jours:o.jours,nett:o.nett};S.draft=a;
 a.label=String(j.vehicule||"").slice(0,120);a.motorisation=String(j.motorisation||"").slice(0,80);a.ville=String(j.ville||"").slice(0,80);
 ["annee","km","portes","places","prix","frais"].forEach(k=>a[k]=nb(j[k]));
 a.energie=pick(j.energie,"a-energie");a.transmission=pick(j.transmission,"a-transmission");a.accidente=pick(j.accidente,"a-accidente");a.critair=pick(j.critair,"a-critair")||crit(a);
 a.tva=j.tva==="recuperable"?"recup":j.tva==="marge"?"marge":"";a.ht=a.tva==="recup"&&j.prix_ht===true;
 if(j.roulant===false){a.roulant=false;a.plateau=true}
 a.rep=(Array.isArray(j.reparations)?j.reparations:[]).filter(x=>x&&x.intervention).slice(0,20).map(x=>({l:String(x.intervention).slice(0,120),h:nb(x.heures)||0,p:nb(x.pieces)||0,src:["Essai routier","Annonce","Photo"].includes(x.origine)?x.origine:"Annonce"}));
 a.cible=String(j.cible||"").slice(0,300);a.args=strs(j.arguments);a.tips=strs(j.conseils);a.alertes=strs(j.alertes);
 a.ia=AUTO.filter(k=>a[k]!==""&&a[k]!=null);const miss=AUTO.filter(k=>!a.ia.includes(k)).map(k=>NAMES[k]);
 geoLocal();fillForm();upd();if(a.ville&&!a.dist&&!a.imp)geo();$("fill-msg").textContent="";$("mk-msg").textContent="";
 $("fill-out").innerHTML=`<div class="alert ok"><b>${a.ia.length} champs remplis, ${a.rep.length} réparation(s) relevée(s).</b> ${miss.length?`Absent de l'annonce : ${esc(miss.join(", "))}.`:""} Vérifiez les champs dorés avant de décider.</div>`+a.alertes.map(x=>`<div class="alert">${esc(x)}</div>`).join("")}
$("mk").onclick=async()=>{const d=S.draft,m=$("mk-msg");if(!d.label||!d.annee){m.textContent="Indiquez d'abord le véhicule et l'année.";return}$("mk").disabled=true;m.textContent="Recherche en cours (jusqu'à 2 minutes)…";
 try{const reel=d.km&&d.energie?await sb.rpc("market_price",{p_label:d.label.trim().split(/\s+/).slice(0,2).join(" "),p_year:ent(d.annee),p_km:ent(d.km),p_fuel:d.energie}):{data:[]},v=reel.data&&reel.data[0];
  if(S.draft!==d)return;
  if(v){d.pvm=num(v.median_price);d.jours=num(v.median_days)||d.jours;$("a-pvm").value=d.pvm;$("a-jours").value=d.jours;upd();m.textContent=`Prix médian de ${num(v.sales)} ventes réelles, délai médian ${num(v.median_days)} jours.`;return}
  const j=await lire({type:"marche",vehicule:{vehicule:d.label,motorisation:d.motorisation,annee:d.annee,km:d.km,energie:d.energie,transmission:d.transmission}});
  if(S.draft!==d)return;const p=(Array.isArray(j&&j.prix)?j.prix:[]).map(nb).filter(x=>x>500).slice(0,10);
  if(p.length<3)m.textContent="Pas assez d'annonces fiables trouvées : saisissez les prix à la main.";else{d.comps=p.join(" ");d.compsIA=true;$("a-comps").value=d.comps;m.textContent=`${p.length} prix trouvés.`;upd()}}
 catch(e){m.textContent=errTxt(e)}finally{$("mk").disabled=false}};

/* ---------- Analyse ---------- */
function cible(a){if(a.cible)return a.cible;const p=num(a.places);if(p>=7)return"Familles nombreuses et taxis/VTC.";if(/Élec|Hybride/.test(a.energie))return"Trajets urbains et périurbains, accès aux ZFE.";if(a.energie==="Diesel")return"Gros rouleurs, plus de 20 000 km par an.";if(num(a.prix)&&num(a.prix)<8000)return"Jeunes conducteurs et second véhicule.";return"Particuliers, usage mixte quotidien."}
function renderAn(){const a=S.draft,s=S.settings,r=calc(a,s),el=$("an");
 if(!r.ok){el.innerHTML='<h2>Analyse</h2><div class="card"><p>Remplissez le prix demandé et le prix de revente ou des annonces comparables.</p><a class="btn" href="#recherches">Aller aux recherches</a></div>';return}
 const age=Math.max(1,new Date().getFullYear()-num(a.annee)),kma=num(a.km)/age,vg=vigil(a),nego=[],vente=[...a.args],tips=[];
 if(r.PA>r.pmax)nego.push(`Le prix demandé dépasse votre maximum de ${eur(r.PA-r.pmax)}.`);
 if(r.rep>0)nego.push(`Travaux à prévoir : ${eur(r.rep+r.prov)} (${a.rep.filter(l=>l.l).slice(0,3).map(l=>esc(l.l)).join(", ")}).`);
 if(num(a.annee)&&num(a.km)&&kma>20000)nego.push(`Kilométrage élevé : ${Math.round(kma/100)*100} km par an.`);
 if(a.accidente==="Oui")nego.push(`Véhicule accidenté : décote de ${s.acc} % appliquée à la revente.`);
 if(r.plat)nego.push(`Transport par plateau à votre charge : ${eur(r.transport)}.`);
 vg.forEach(v=>v[2]&&nego.push(`${v[0]} : ${v[1]}`));
 if(!nego.length)nego.push("Aucun défaut relevé : la marge de négociation repose sur la rapidité du paiement et de l'enlèvement.");
 if(!a.args.length){if(a.critair==="0"||a.critair==="1")vente.push(`Crit'Air ${a.critair}.`);if(num(a.annee)&&num(a.km)&&kma<12000)vente.push(`Kilométrage faible : ${Math.round(kma/100)*100} km par an.`);if(a.transmission==="Automatique")vente.push("Boîte automatique.");if(r.rep>0)vente.push("Travaux réalisés avant la vente, factures à l'appui.");if(!vente.length)vente.push("Mettez en avant l'entretien et l'historique complet.")}
 if(r.conf==="Faible"||r.conf==="À vérifier")tips.push("Prix de revente peu sûr : vérifiez au moins 3 annonces comparables avant de vous engager.");
 if(r.netP<0)tips.push(`Dans le scénario prudent, vous perdez ${eur(-r.netP)} : négociez ou renoncez.`);
 if(!a.accidente)tips.push("Accident non précisé : posez la question par écrit au vendeur.");if(a.accidente==="Oui")tips.push("Demandez le rapport d'expertise et mentionnez l'accident à votre acheteur.");
 if(!a.roulant)tips.push("Non roulant : obtenez un diagnostic de la panne avant l'offre.");if(num(a.jours)>60)tips.push("Délai supérieur à 60 jours : trésorerie bloquée, visez un prix plus bas.");
 tips.push(...a.tips);
 const cost=[[r.reg==="recup"?"Prix d'achat HT":"Prix d'achat",r.PAn,"#16150f"],["Remise en état",r.rep+r.prov,"#8f6a1f"],["Transport",r.transport,"#8f6a1f"],["Admin. et préparation",num(s.admin)+r.ct+r.nett,"#8f6a1f"],["Frais et import",r.frais+r.imp,"#8f6a1f"],["Coût de l'argent",r.immo,"#8f6a1f"],[r.reg==="recup"?"TVA sur la vente":"TVA sur marge",r.tva,"#8f6a1f"],[r.net<0?"Perte":"Bénéfice net",r.net,r.net<0?"var(--bad)":"var(--ok)"]].filter(x=>Math.round(x[1])!==0),mx=Math.max(...cost.map(x=>Math.abs(x[1])));
 const sc=[["Prudent",r.netP],["Au prix demandé",r.net],[`Achat à ${eur(r.offre)}`,r.netO]],ms=Math.max(1,...sc.map(x=>Math.abs(x[1])));
 const bars=(L,m)=>L.map(([n,v,c])=>`<div class="hb"><span>${n}</span><i style="width:${Math.max(1,Math.abs(v)/m*100)}%;background:${c||(v<0?"var(--bad)":"var(--ok)")}"></i><b>${eur(v)}</b></div>`).join("");
 const li=L=>`<ul>${L.map(x=>`<li>${x}</li>`).join("")}</ul>`,x=S.analyses.find(y=>y.id===a.savedId),cur=x&&x.statut;
 el.innerHTML=`<div class="row sb" style="margin-bottom:10px"><h2 style="margin:0">${esc(a.label||"Véhicule sans nom")}</h2><span class="hint" style="margin:0">${[a.annee,a.motorisation,num(a.km)?num(a.km).toLocaleString("fr-FR")+" km":"",a.energie,a.transmission].filter(Boolean).map(esc).join(" · ")}</span></div>
 <div class="card"><div class="row sb"><div class="verdict ${vcls(r.verdict)}">${vtxt(r.verdict)}</div><div class="row"><span class="pill">${REG[r.reg]}</span><span class="pill">Fiabilité revente : ${r.conf}</span></div></div>
 <p style="margin:8px 0 0">${r.verdict==="Acheter"?`Le prix demandé est ${eur(r.pmax-r.PA)} sous votre maximum.`:r.pmax<=0?"Aucun prix d'achat ne permet d'atteindre votre bénéfice visé.":r.verdict==="Négocier"?(r.PA<=r.pmax?"Prix correct, mais données de marché à confirmer avant d'acheter.":`Offre conseillée : <b>${eur(r.offre)}</b>.`):`Il faudrait l'obtenir à ${eur(r.offre)} pour tenir votre bénéfice visé.`}</p>
 ${r.pmax>0?ruler(r):""}
 <div class="kpis"><div class="kpi"><b>${eur(r.pv)}</b><small>prix de vente estimé</small></div><div class="kpi"><b>${eur(r.mb)}</b><small>marge brute${r.reg==="recup"?" HT":""}</small></div><div class="kpi"><b class="${r.net<0?"v-bad":""}">${eur(r.net)}</b><small>bénéfice net avant IS</small></div><div class="kpi"><b>${pct(r.net/(r.PAn+r.F))}</b><small>marge nette sur revient</small></div><div class="kpi"><b>${eur(Math.max(0,r.pmax))}</b><small>prix d'achat cible (max)</small></div><div class="kpi"><b>${eur(r.plancher)}</b><small>prix de vente plancher</small></div></div>
 <p style="margin:0"><b>Clientèle cible :</b> ${esc(cible(a))}</p>
 <div class="row" style="margin-top:14px">${Object.entries(STAT).map(([k,n])=>`<button data-st="${k}" class="${cur===k||(!cur&&k===v2s(r.verdict))?"":"ghost"}" aria-pressed="${cur===k}">${cur===k?"✓ ":""}${n}</button>`).join("")}<span class="hint" id="an-msg" role="status" style="margin:0">${cur?"Classé dans Suivis.":"Classer dans Suivis"}</span></div></div>
 <div class="grid gap"><div class="card"><h3>Où va le prix de vente</h3>${bars(cost,mx)}</div>
 <div class="card"><h3>Bénéfice net selon le scénario</h3>${bars(sc,ms)}<p class="hint">Prudent : revente −5 %, travaux +30 %.</p><div class="f" style="margin-top:8px"><label>Bénéfice net visé (€)<input id="an-m" type="number" value="${esc(s.marge)}"></label><label>Prix de vente imposé (€)<input id="an-pv" type="number" placeholder="${Math.round(r.pv)}" value="${esc(a.pvm)}"></label></div></div>
 <div class="card"><h3>Arguments pour négocier</h3>${li(nego.map(x=>x))}<h3 style="margin-top:16px">Arguments pour revendre</h3>${li(vente.map(esc))}</div>
 <div class="card"><h3>Conseils</h3>${li([...tips.map(esc),'Contrôlez l\'historique et la non-opposition sur <a href="https://histovec.interieur.gouv.fr" target="_blank" rel="noopener">HistoVec</a>.'])}<p class="hint">${r.reg==="recup"?"TVA due = prix de vente × 20/120, TVA d'achat déduite.":r.reg==="franchise"?"Aucune TVA facturée ni déduite. Vérifiez que votre chiffre d'affaires reste sous le seuil légal.":"TVA sur marge = marge brute × 20/120."} Régime à valider avec votre comptable. Aide à la décision, pas une expertise.</p></div></div>
 <div class="row gap"><a class="btn ghost" href="#recherches">Modifier les données</a></div>`;
 $("an-m").onchange=e=>{s.marge=num(e.target.value);fillSet();upd();renderAn()};$("an-pv").onchange=e=>{a.pvm=e.target.value;$("a-pvm").value=a.pvm;upd();renderAn()}}
$("an").addEventListener("click",async e=>{const k=e.target.dataset.st;if(!k)return;const x=await record();if(!x){$("an-msg").innerHTML=motif==="quota"?'Limite de 5 analyses atteinte. <a href="#offres">Voir les offres</a>':"Enregistrement impossible, réessayez.";return}const ok=setStat(x,k);renderAn();if(!ok)$("an-msg").innerHTML=PLEIN});
const PLEIN='5 véhicules en stock au maximum avec l\'offre Découverte. <a href="#offres">Voir les offres</a>';
function setStat(x,k){if(k==="achete"&&!x.stocked&&S.plan==="decouverte"&&S.stock.filter(v=>!v.pv).length>=5)return false;x.statut=k;if(k==="achete"&&!x.stocked){x.stocked=true;const d=x.draft||{};S.stock.unshift({id:crypto.randomUUID(),aid:x.id,annee:d.annee,km:d.km,energie:d.energie,label:x.label,pa:x.prix,pvEst:x.pv,netEst:x.net,fr:x.F,da:now(),pv:null,dv:"",tva:x.tva||"marge",ht:!!x.ht})}save();return true}

/* ---------- Suivis ---------- */
let tab="tous";
function renderSuivis(){const L=S.analyses.filter(a=>STAT[a.statut]);$("t-tabs").innerHTML=[["tous","Tous"],...Object.entries(STAT)].map(([k,n])=>`<button class="${tab===k?"":"ghost"}" data-t="${k}" aria-pressed="${tab===k}">${n} (${k==="tous"?L.length:L.filter(a=>a.statut===k).length})</button>`).join("");
 $("t-rows").innerHTML=L.filter(a=>tab==="tous"||a.statut===tab).map(a=>`<tr><td data-l="Véhicule"><b>${esc(a.label)}</b></td><td class="n" data-l="Prix demandé">${eur(a.prix)}</td><td class="n" data-l="Prix max">${eur(a.pmax)}</td><td class="n ${a.net<0?"v-bad":"v-ok"}" data-l="Net estimé">${eur(a.net)}</td><td data-l="Date">${esc(fdate(a.date))}</td><td data-l="Statut"><select data-s="${esc(a.id)}" aria-label="Statut de ${esc(a.label)}" style="width:auto;margin:0">${Object.entries(STAT).map(([k,n])=>`<option value="${k}" ${a.statut===k?"selected":""}>${n}</option>`).join("")}</select></td></tr>`).join("")||'<tr><td colspan="6">Aucun véhicule dans cette liste.</td></tr>'}
$("t-tabs").onclick=e=>{const t=e.target.dataset.t;if(t){tab=t;renderSuivis()}};
$("t-rows").addEventListener("change",e=>{const x=S.analyses.find(a=>String(a.id)===e.target.dataset.s);if(x){const ok=setStat(x,e.target.value);renderSuivis();$("t-msg").innerHTML=ok?"":PLEIN}});

/* ---------- Historique ---------- */
let armId=null;
function renderHist(){const q=nv0($("q").value);$("q-rows").innerHTML=S.analyses.filter(a=>nv0(a.label).includes(q)).map(a=>`<tr><td data-l="Date">${esc(fdate(a.date))}</td><td data-l="Véhicule"><b>${esc(a.label)}</b></td><td class="n" data-l="Prix demandé">${eur(a.prix)}</td><td class="n" data-l="Revente">${eur(a.pv)}</td><td class="n" data-l="Net estimé">${eur(a.net)}</td><td data-l="Verdict"><span class="pill ${vcls(a.verdict)}">${esc(vtxt(a.verdict))}</span></td><td data-l=""><div class="row">${a.draft?`<button class="sm" data-o="${esc(a.id)}">Rouvrir</button>`:""}<button class="ghost sm" data-d="${esc(a.id)}">${armId===String(a.id)?"Confirmer":"Supprimer"}</button></div></td></tr>`).join("")||'<tr><td colspan="7">Aucune recherche trouvée.</td></tr>'}
$("q").oninput=renderHist;
$("q-rows").onclick=e=>{const o=e.target.dataset.o,d=e.target.dataset.d;if(o){const x=S.analyses.find(a=>String(a.id)===o);setDraft({...clone(BLANK),...clone(x.draft),savedId:x.id});location.hash="analyse"}if(d){if(armId!==d){armId=d;renderHist();return}S.analyses=S.analyses.filter(a=>String(a.id)!==d);S.stock.forEach(v=>{if(v.aid===d)v.aid=null});if(String(S.draft.savedId)===d)S.draft.savedId=null;armId=null;save();renderHist()}};

/* ---------- Après-vente ---------- */
const days=(a,b)=>Math.max(0,Math.round((new Date(b||now())-new Date(a))/864e5));
const plch=(x,m)=>{const k=coef(x.tva||"marge",x.ht);return(x.pa*k.be+x.fr+m)/k.al};
function st(x){const sold=x.pv>0;return{x,sold,j:days(x.da,sold?x.dv:null),netR:sold?brut(x.pv,x.pa,x.tva||"marge",x.ht)-x.fr:NaN,plancher:plch(x,0),ecart:sold?(x.pvEst-x.pv)/x.pv:NaN}}
function renderAV(){const L=S.stock.map(st),sold=L.filter(l=>l.sold),inS=L.filter(l=>!l.sold),T=sold.filter(l=>l.x.pvEst),ab=T.map(l=>Math.abs(l.ecart));
 $("s-kpis").innerHTML=[[eur(sold.reduce((t,l)=>t+l.netR,0)),"gains nets réels"],[sold.length,"ventes"],[inS.length,"en stock"],[eur(inS.reduce((t,l)=>t+l.x.pa+l.x.fr,0)),"trésorerie immobilisée"],[(sold.length?Math.round(med(sold.map(l=>l.j))):"–")+" j","délai médian de revente"],[T.length?pct(med(ab)):"–","écart médian d'estimation"]].map(([b,t])=>`<div class="kpi"><b>${b}</b><small>${t}</small></div>`).join("");
 $("s-alerts").innerHTML=inS.filter(l=>l.j>60).map(l=>`<div class="alert ${l.j>90?"bad":""}"><b>${esc(l.x.label)}</b> : ${l.j} jours en stock. Pour vendre plus vite en gardant la moitié du bénéfice visé : ${eur(plch(l.x,S.settings.marge/2))}. Plancher à net zéro : ${eur(l.plancher)}.</div>`).join("");
 $("s-rows").innerHTML=L.map((l,i)=>`<tr><td data-l="Véhicule"><b>${esc(l.x.label)}</b></td><td class="n" data-l="Achat">${eur(l.x.pa)}</td><td class="n" data-l="Frais réels">${eur(l.x.fr)}</td><td class="n" data-l="Vente">${l.sold?eur(l.x.pv):"en stock"}</td><td class="n" data-l="Jours">${l.j}</td><td class="n" data-l="Net estimé">${eur(l.x.netEst)}</td><td class="n" data-l="Net réel">${l.sold?eur(l.netR):"–"}</td><td class="n" data-l="Plancher">${l.sold?"–":eur(l.plancher)}</td><td data-l=""><button class="ghost sm" data-e="${i}">Modifier</button></td></tr>`).join("")||'<tr><td colspan="9">Aucun véhicule. Classez une analyse en « Déjà acheté ».</td></tr>';
 $("p-title").textContent=T.length?`${T.filter(l=>Math.abs(l.ecart)<=.05).length} vente(s) sur ${T.length} estimée(s) à moins de 5 % près.${T.length<10?" Échantillon trop petit pour conclure.":""}`:"Aucune vente encore.";
 $("p-rows").innerHTML=T.map(l=>{const e=Math.max(-.15,Math.min(.15,l.ecart));return`<div style="margin:12px 0"><div class="row sb" style="font-size:15px"><span>${esc(l.x.label)}</span><span>estimé ${eur(l.x.pvEst)} · réel ${eur(l.x.pv)} · ${l.ecart>0?"+":""}${pct(l.ecart)}</span></div><div class="bar"><i style="${e>=0?"left:50%":"right:50%"};width:${Math.abs(e)/.15*50}%;background:${Math.abs(l.ecart)<=.05?"var(--ok)":"var(--warn)"}"></i><span class="mid"></span></div></div>`}).join("")}
let cur=-1;
$("s-rows").addEventListener("click",e=>{const i=e.target.dataset.e;if(i===undefined)return;cur=+i;const x=S.stock[cur];$("dlg-t").textContent=x.label;$("d-f").value=x.fr;$("d-da").value=x.da;$("d-pv").value=x.pv||"";$("d-dv").value=x.dv||"";$("dlg").returnValue="";$("dlg").showModal()});
$("dlg").addEventListener("close",()=>{const v=$("dlg").returnValue,x=S.stock[cur];if(!x)return;if(v==="ok"){x.fr=num($("d-f").value);x.da=$("d-da").value||x.da;x.pv=num($("d-pv").value)||null;x.dv=x.pv?($("d-dv").value||now()):""}if(v==="del")S.stock.splice(cur,1);save();renderAV()});
const csv=()=>[["vehicule","prix_achat","frais_reels","date_achat","prix_vente","date_vente","regime_tva","prix_achat_ht","tva_sur_vente","benefice_net"],...S.stock.map(x=>{const g=x.tva||"marge";return[x.label,x.pa,x.fr,x.da,x.pv||"",x.dv||"",REG[g],x.ht?"oui":"non",x.pv?Math.round(tvaDue(x.pv,x.pa,g)):"",x.pv?Math.round(brut(x.pv,x.pa,g,x.ht)-x.fr):""]})].map(r=>r.map(c=>`"${String(c).replace(/^[=+@]/,"'$&").replace(/"/g,'""')}"`).join(";")).join("\n");
$("s-csv").onclick=()=>navigator.clipboard.writeText(csv()).then(()=>$("s-msg").textContent="Copié.",()=>$("s-msg").textContent="Copie refusée par le navigateur.");
const telecharger=(nom,contenu,type)=>{const u=URL.createObjectURL(new Blob([contenu],{type})),l=document.createElement("a");l.href=u;l.download=nom;l.click();setTimeout(()=>URL.revokeObjectURL(u),5000)};
$("s-dl").onclick=()=>telecharger("rentableauto-export.csv","\ufeff"+csv(),"text/csv");
$("b-add").onclick=()=>{const c=comps($("b-comps").value),pv=num($("b-pv").value),pa=num($("b-pa").value);if(!c.length||!pv||!pa){$("b-msg").textContent="Il faut l'achat, la vente et au moins une annonce comparable.";return}
 const pvEst=Math.round(med(c)*(1-S.settings.ecart/100)),fr=num($("b-f").value),j=num($("b-j").value)||30;S.stock.push({id:crypto.randomUUID(),label:$("b-label").value||"Vente passée",pa,pvEst,netEst:Math.round(brut(pvEst,pa,S.settings.tva,false)-fr),fr,tva:S.settings.tva,ht:false,da:ago(j),pv,dv:now(),bt:true});save();renderAV();$("b-msg").textContent="Ajoutée à la fiabilité.";["label","pa","f","pv","j","comps"].forEach(k=>$("b-"+k).value="")};

/* ---------- Comparer, Combos ---------- */
const sel=new Set();
function renderComparer(){$("c-list").innerHTML=S.analyses.map(a=>`<label class="chk"><input type="checkbox" data-c="${esc(a.id)}" ${sel.has(String(a.id))?"checked":""}><span>${esc(a.label)} <span class="pill ${vcls(a.verdict)}">${esc(vtxt(a.verdict))}</span></span></label>`).join("")||"<p>Aucune recherche enregistrée.</p>";
 const L=S.analyses.filter(a=>sel.has(String(a.id)));if(L.length<2){$("c-table").innerHTML='<p class="hint" style="margin:0">Sélectionnez au moins 2 recherches.</p>';return}
 const best=Math.max(...L.map(a=>a.net)),R=[["Prix demandé",a=>eur(a.prix)],["Revente estimée",a=>eur(a.pv)],["Frais",a=>eur(a.F)],["Bénéfice net",a=>`<b class="${a.net===best?"v-ok":""}">${eur(a.net)}</b>`],["Marge sur revient",a=>pct(a.net/(a.rev||a.prix+a.F))],["Prix max",a=>eur(a.pmax)],["Délai prévu",a=>num(a.jours)+" j"],["Net par jour",a=>eur(a.net/Math.max(1,a.jours))],["Fiabilité",a=>esc(a.conf)],["Verdict",a=>`<span class="${vcls(a.verdict)}">${esc(vtxt(a.verdict))}</span>`]];
 $("c-table").innerHTML=`<table><thead><tr><th></th>${L.map(a=>`<th class="n" style="white-space:normal">${esc(a.label)}</th>`).join("")}</tr></thead><tbody>${R.map(([n,f])=>`<tr><td>${n}</td>${L.map(a=>`<td class="n">${f(a)}</td>`).join("")}</tr>`).join("")}</tbody></table>`}
$("c-list").addEventListener("change",e=>{const id=e.target.dataset.c;if(!id)return;if(e.target.checked){if(sel.size<4)sel.add(id)}else sel.delete(id);renderComparer()});
function renderCombos(){const B=num($("k-b").value),J=num($("k-j").value),o=$("k-o").value,I=S.analyses.filter(a=>a.net>0&&a.verdict!=="Éviter"&&a.statut!=="achete"&&a.statut!=="non"&&a.jours<=J).slice(0,16);let best={v:-1};
 for(let m=1;m<(1<<I.length);m++){let c=0,v=0,n=0,d=0;for(let i=0;i<I.length;i++)if(m>>i&1){c+=I[i].prix+I[i].F;v+=I[i].net;d+=I[i].jours;n++}if(c>B)continue;const sc=o==="net"?v:v/Math.max(1,d/n);if(sc>best.v)best={v:sc,m,c,net:v}}
 if(best.v<0){$("k-res").innerHTML="<p>Aucune combinaison rentable dans ce budget.</p>";return}
 const P=I.filter((_,i)=>best.m>>i&1);$("k-res").innerHTML=`<h3>${P.length} véhicule(s) : ${eur(best.net)} de bénéfice net</h3><p class="hint">Engagé ${eur(best.c)} sur ${eur(B)}, reste ${eur(B-best.c)}. Calculé parmi ${I.length} recherche(s) éligible(s).</p><table><thead><tr><th>Véhicule</th><th class="n">Engagé</th><th class="n">Net</th><th class="n">Délai</th></tr></thead><tbody>${P.map(a=>`<tr><td>${esc(a.label)}</td><td class="n">${eur(a.prix+a.F)}</td><td class="n">${eur(a.net)}</td><td class="n">${num(a.jours)} j</td></tr>`).join("")}</tbody></table>`}
["k-b","k-j","k-o"].forEach(k=>$(k).addEventListener("input",renderCombos));

/* ---------- Réglages ---------- */
const SET=[["taux","Taux horaire atelier (€/h)"],["provision","Provision aléas travaux (%)"],["coutKm","Coût au km en conduite (€)"],["trainKm","Trajet en train (€/km)"],["plateauF","Plateau : forfait (€)"],["plateauKm","Plateau : €/km"],["admin","Frais administratifs pro (€)"],["ct","Contrôle technique (€)"],["ecart","Écart annonce / vente réelle (%)"],["acc","Décote véhicule accidenté (%)"],["tauxFin","Coût de l'argent (% par an)"],["marge","Bénéfice net visé (€)"],["nett1","Préparation intérieure (€)"],["nett2","Préparation extérieure (€)"],["nett3","Préparation complète (€)"],["nett4","Detailing (€)"]];
$("set").innerHTML='<label>Votre ville<input id="s-ville"></label>'+SET.map(([k,n])=>`<label>${n}<input type="number" step="any" id="s-${k}"></label>`).join("");
function fillSet(){SET.forEach(([k])=>$("s-"+k).value=S.settings[k]);$("s-ville").value=S.settings.ville;$("tva-"+(REG[S.settings.tva]?S.settings.tva:"marge")).checked=true;$("p-ent").value=S.profil.company||"";$("p-part").checked=!!S.profil.share_anonymous}
$("set-tva").addEventListener("change",e=>{S.settings.tva=e.target.value;upd()});
$("set").addEventListener("input",e=>{const k=e.target.id.slice(2);if(k==="ville"){S.settings.ville=e.target.value;$("u-ville").value=e.target.value;geoLocal()}else S.settings[k]=num(e.target.value);upd()});
$("fb-copy").onclick=async()=>{const t=$("fb").value.trim(),m=$("fb-msg");if(!t){m.textContent="Écrivez un message.";return}const{error}=await sb.from("feedback").insert({message:t});m.textContent=error?"Envoi impossible, réessayez.":"Message envoyé.";if(!error)$("fb").value=""};
$("p-save").onclick=async()=>{const p={company:$("p-ent").value.trim(),share_anonymous:$("p-part").checked},{error}=await sb.from("profiles").update(p).eq("id",U.id);if(!error)S.profil=p;$("p-msg").textContent=error?"Enregistrement impossible.":"Enregistré."};
$("p-exp").onclick=()=>telecharger("rentableauto-mes-donnees.json",JSON.stringify({email:U.email,profil:S.profil,reglages:S.settings,analyses:S.analyses,vehicules:S.stock},null,1),"application/json");
$("p-delb").onclick=async()=>{const m=$("p-dmsg");if($("p-del").value.trim()!=="SUPPRIMER"){m.textContent="Tapez SUPPRIMER pour confirmer.";return}$("p-delb").disabled=true;
 try{const{data}=await sb.auth.getSession(),r=await fetch("/api/compte",{method:"DELETE",headers:{authorization:"Bearer "+data.session.access_token}});if(r.status===409){m.textContent="Résiliez d'abord votre abonnement.";return}if(!r.ok)throw 0;try{localStorage.removeItem(cle())}catch(e){}await sb.auth.signOut({scope:"local"});location.hash="accueil"}
 catch(e){m.textContent="Suppression impossible, réessayez."}finally{$("p-delb").disabled=false;$("p-del").value=""}};

/* ---------- Compte ---------- */
const AUTHERR={invalid_credentials:"E-mail ou mot de passe incorrect.",email_not_confirmed:"Confirmez d'abord votre adresse avec le lien reçu par e-mail.",weak_password:"Mot de passe trop faible.",over_email_send_rate_limit:"Trop d'e-mails envoyés. Réessayez dans une heure.",email_address_not_authorized:"Les inscriptions ne sont pas encore ouvertes à cette adresse.",user_already_exists:"Un compte existe déjà avec cette adresse.",same_password:"Choisissez un mot de passe différent."};
const authTxt=e=>AUTHERR[e.code]||"Opération impossible. Réessayez.";
const envoyer=(f,m,fn)=>$(f).addEventListener("submit",async e=>{e.preventDefault();const b=e.submitter;if(b)b.disabled=true;$(m).textContent="Un instant…";try{$(m).textContent=await fn()||""}catch(x){$(m).textContent=authTxt(x)}if(b)b.disabled=false});
const retour=()=>location.origin+location.pathname;
envoyer("f-in","i-msg",async()=>{chk(await sb.auth.signInWithPassword({email:$("i-mail").value.trim(),password:$("i-pw").value}));$("i-pw").value=""});
envoyer("f-up","u-msg",async()=>{chk(await sb.auth.signUp({email:$("u-mail").value.trim(),password:$("u-pw").value,options:{emailRedirectTo:retour(),data:{company:$("u-ent").value.trim()}}}));$("u-pw").value="";return U?"":"Vérifiez votre boîte mail et cliquez sur le lien de confirmation."});
envoyer("f-pw","n-msg",async()=>{chk(await sb.auth.updateUser({password:$("n-pw").value}));$("n-pw").value="";setTimeout(()=>location.hash="recherches",1200);return"Mot de passe enregistré."});
$("i-forgot").onclick=async()=>{const m=$("i-mail").value.trim();if(!m){$("i-msg").textContent="Indiquez d'abord votre e-mail.";$("i-mail").focus();return}const{error}=await sb.auth.resetPasswordForEmail(m,{redirectTo:retour()});$("i-msg").textContent=error?authTxt(error):"Si un compte existe, un lien vient de lui être envoyé."};
$("out").onclick=async()=>{if(!await push()){return}await sb.auth.signOut({scope:"local"});location.hash="accueil"};
let recup=false;
async function session(u){if((u&&u.id)===(U&&U.id))return;clearTimeout(tm);enAttente=false;U=u?{id:u.id,email:u.email}:null;S=vide();ombre={s:"",a:new Map(),v:new Map()};erreur("");
 if(U){try{await charger();if(!S.profil.company&&u.user_metadata&&u.user_metadata.company){const c=String(u.user_metadata.company).slice(0,200);if(!(await sb.from("profiles").update({company:c}).eq("id",U.id)).error)S.profil.company=c}}
  catch(e){console.error(e);U=null;S=vide();erreur("Chargement de vos données impossible. Rechargez la page.")}}
 photos=[];thumbs();sel.clear();tab="tous";fillForm();fillSet();meter();$("in").hidden=!!U;$("out").hidden=!U;
 if(recup)location.hash="nouveau-mot-de-passe";else if(U&&location.hash==="#connexion")location.hash="recherches";route()}
let file=Promise.resolve();
sb.auth.onAuthStateChange((ev,s)=>{if(ev==="PASSWORD_RECOVERY")recup=true;setTimeout(()=>{file=file.then(()=>session(s&&s.user)).then(()=>{if(recup&&ev==="PASSWORD_RECOVERY"){recup=false;location.hash="nouveau-mot-de-passe"}})},0)});
(async()=>{for(const[p,n]of[["standard","Standard"],["pro","Pro"]]){const{data,error}=await sb.rpc("founder_slots_left",{p_plan:p});if(!error)$("fond").textContent+=`${$("fond").textContent?" · ":"Places fondateur restantes : "}${n} ${num(data)}`}})();

/* ---------- Navigation ---------- */
const VIEWS={accueil:hero,recherches:upd,analyse:renderAn,comparer:renderComparer,combos:renderCombos,suivis:renderSuivis,"apres-vente":renderAV,historique:renderHist,reglages:fillSet,connexion:()=>{},"nouveau-mot-de-passe":()=>{}},OLD={analyser:"recherches",preuve:"apres-vente",stock:"apres-vente",offres:"accueil"};
function route(){const h=location.hash.slice(1),w=VIEWS[h]?h:OLD[h]||"accueil",v=U||w==="accueil"?w:"connexion";Object.keys(VIEWS).forEach(x=>$("v-"+x).classList.toggle("on",x===v));document.querySelectorAll("nav a").forEach(a=>{const on=a.getAttribute("href")==="#"+v;a.classList.toggle("on",on);on?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current");if(on)a.parentNode.scrollLeft=a.offsetLeft-60});VIEWS[v]();if(h==="offres")$("offres").scrollIntoView();else scrollTo(0,0)}
addEventListener("hashchange",route);
fillForm();fillSet();route();
}
