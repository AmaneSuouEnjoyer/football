/* game */
const F={'4-3-3':'GK:50:91 DL:12:72 DC:36:76 DC:64:76 DR:88:72 DM:50:58 MC:27:44 MC:73:44 AML:15:20 ST:50:11 AMR:85:20',
'4-2-3-1':'GK:50:91 DL:12:72 DC:36:76 DC:64:76 DR:88:72 DM:33:55 DM:67:55 AML:15:30 AMC:50:33 AMR:85:30 ST:50:10',
'4-4-2':'GK:50:91 DL:12:70 DC:36:74 DC:64:74 DR:88:70 ML:12:43 MC:36:47 MC:64:47 MR:88:43 ST:34:15 ST:66:15',
'4-1-4-1':'GK:50:91 DL:12:72 DC:36:76 DC:64:76 DR:88:72 DM:50:59 ML:12:36 MC:36:40 MC:64:40 MR:88:36 ST:50:12',
'4-4-2 diamond':'GK:50:91 DL:12:70 DC:36:76 DC:64:76 DR:88:70 DM:50:59 MC:22:45 MC:78:45 AMC:50:31 ST:30:13 ST:70:13',
'4-2-4':'GK:50:91 DL:12:70 DC:36:74 DC:64:74 DR:88:70 MC:34:48 MC:66:48 AML:12:23 ST:37:12 ST:63:12 AMR:88:23',
'3-5-2':'GK:50:91 DC:22:73 DC:50:76 DC:78:73 WBL:12:50 DM:50:58 WBR:88:50 MC:30:39 MC:70:39 ST:34:14 ST:66:14',
'3-4-3':'GK:50:91 DC:22:73 DC:50:76 DC:78:73 ML:12:48 MC:36:51 MC:64:51 MR:88:48 AML:18:22 ST:50:11 AMR:82:22',
'5-3-2':'GK:50:91 WBL:10:63 DC:30:75 DC:50:78 DC:70:75 WBR:90:63 MC:22:45 MC:50:49 MC:78:45 ST:34:15 ST:66:15'};
const ORDER=['GK','DL','WBL','DC','DR','WBR','DM','ML','MC','MR','AML','AMC','AMR','ST'];
const parse=f=>F[f].split(' ').map(x=>{const[pos,l,t]=x.split(':');return{pos,l,t,pl:null}});
let slots,draftSubs=[],pendSub=null,spun=null,sel=null,pend=null,busy=false,run=0,form,L=null,selTeamIdx=null,posShowAll=false,posPin=new Set();
const open=p=>slots.map((s,i)=>!s.pl&&p.p.includes(s.pos)?i:-1).filter(i=>i>=0);
const xiFilled=()=>slots.filter(s=>s.pl).length===11;
const free=p=>!slots.some(s=>s.pl&&s.pl.n===p.n)&&!draftSubs.some(x=>x.n===p.n)&&(xiFilled()?draftSubs.length<5:open(p).length>0);
const key=p=>p.t+'|'+p.s;
const eligibleKeys=()=>{const c={};for(const p of db.players)c[key(p)]=(c[key(p)]||0)+1;return new Set(Object.keys(c).filter(k=>c[k]>=10))};
const any=a=>a[Math.floor(Math.random()*a.length)];
const avg=a=>a.length?(a.reduce((x,p)=>x+p.r,0)/a.length).toFixed(1):'0';
/* coaches: starting rating 1-99. Club coaches start at their club, the rest are free agents you can spin */
const COACHES=[
{n:'Okan Buruk',r:88,t:'Galatasaray',age:52},{n:'Domenico Tedesco',r:84,t:'Fenerbahçe',age:40},{n:'Sergen Yalçın',r:83,t:'Beşiktaş',age:53},
{n:'Fatih Tekke',r:80,t:'Trabzonspor',age:48},{n:'Thomas Reis',r:78,t:'Samsunspor',age:52},{n:'Stanimir Stoilov',r:77,t:'Göztepe',age:58},
{n:'Nuri Şahin',r:76,t:'Başakşehir FK',age:37},{n:'Recep Uçar',r:73,t:'Konyaspor',age:50},{n:'İlhan Palut',r:72,t:'Kocaelispor',age:49},
{n:'Selçuk İnan',r:71,t:'Alanyaspor',age:40},{n:'Erwin Koeman',r:70,t:'Gaziantep FK',age:64},{n:'Kemal Kılıç',r:69,t:'Rizespor',age:69},
{n:'Şenol Can',r:68,t:'Kasımpaşa',age:42},{n:'Selçuk Şahin',r:67,t:'Eyüpspor',age:44},{n:'Hakan Keleş',r:66,t:'Çorum FK',age:53},
{n:'Volkan Demirel',r:65,t:'Erzurumspor FK',age:44},{n:'Serkan Özbalta',r:62,t:'Amed Sportif',age:46},{n:'Hüseyin Eroğlu',r:61,t:'Gençlerbirliği',age:53},
{n:'Pep Guardiola',r:95,age:55},{n:'Carlo Ancelotti',r:93,age:66},{n:'José Mourinho',r:90,age:63},{n:'Fatih Terim',r:87,age:72},{n:'Ralf Rangnick',r:86,age:67},
{n:'Şenol Güneş',r:85,age:73},{n:'Abdullah Avcı',r:82,age:62},{n:'Slaven Bilić',r:79,age:57},{n:'Mustafa Denizli',r:78,age:76},{n:'Rıza Çalımbay',r:75,age:62}];
const COACH_AGE_MAP={'Okan Buruk':52,'İsmail Kartal':64,'Viscenso Italiano':48,'Vincenzo Italiano':48,'Fatih Tekke':48,'Usman Aga':50,'Stanimir Stoilov':58,'Nuri Şahin':37,'Recep Uçar':50,'İlhan Palut':49,'Selçuk İnan':40,'Erwin Koeman':64,'Kemal Kılıç':69,'Şenol Can':42,'Selçuk Şahin':44,'Hakan Keleş':53,'Volkan Demirel':44,'Serkan Özbalta':46,'Hüseyin Eroğlu':53,'Thomas Reis':52,'Domenico Tedesco':40,'Sergen Yalçın':53,'Pep Guardiola':55,'Carlo Ancelotti':66,'José Mourinho':63,'Fatih Terim':72,'Ralf Rangnick':67,'Şenol Güneş':73,'Abdullah Avcı':62,'Slaven Bilić':57,'Mustafa Denizli':76,'Rıza Çalımbay':62};
/* sim settings: live CM controls are editable in Test Lab; legacy fields remain for saved-settings compatibility */
const SIM_DEF={chances:24,dynamicShots:1,midExp:1.65,xgFactor:0.095,xgExp:1.55,defFloor:10,defGkBlend:0.65,assistChance:68,homeAdv:7,coachScale:400,coachWin:4,coachLoss:4,coachMargin:1,coachCap:2,derbySmallMult:2.5,derbyBigMult:4,leagueMomScale:0.005,matchMomScale:0.008,formUnderdogMul:1.15,scorerOvrExp:2.4,freshSubBoost:1.15,outfieldPtsOvr:0.020,gkPtsOvr:0.035,swST:11.0,swWing:4.2,swAMC:3.9,swWideMid:2.8,swMC:2.9,swDM:1.9,swWB:1.7,swFB:1.3,swDC:1.8,awST:3.5,awWing:14.5,awAMC:14.5,awWideMid:11.5,awMC:10.8,awDM:6.5,awWB:7.5,awFB:6.2,awDC:1.6,startBudgetOverride:0,crowdHomeScale:3.0,foulBase:24.5,foulYellowRate:16.5,foulRedRate:0.18,cmShotVolume:1,cmFinish:1,cmGK:1,cmPass:1,cmDribble:1,cmCross:1,cmCorner:1,cmPenalty:1,cmOffside:1,cmStamina:1,cmLate:1,cmStar:1,cmGoalShare:0,cmAssist:1,cmRoleST:1.45,cmRoleWing:1.55,cmRoleAMC:1.55,cmRoleWM:1.20,cmRoleMID:1.15,cmRoleDM:0.50,cmRoleFB:0.28,cmRoleDC:0.20,matchEngine:'cm2d'};
let SIM={...SIM_DEF,...(emb&&emb.sim?emb.sim:{}),matchEngine:'cm2d'};
if(!hasServer)try{const s=JSON.parse(localStorage.getItem('sl380sim'));if(s){
  /* old saved defaults (win 8, loss 8, margin 3, cap 2) inflated good coaches to 99 - if untouched, move to the new defaults */
  if(s.coachWin===8&&s.coachLoss===8&&s.coachMargin===3&&s.coachCap===2){delete s.coachWin;delete s.coachLoss;delete s.coachMargin;delete s.coachCap}
  /* old engine defaults (midExp 3.5, xgFactor 0.11, xgExp 3) made big favorites score absurdly - if untouched, move to the rebalanced ones */
  if(s.midExp===3.5&&s.xgFactor===0.11&&s.xgExp===3){delete s.midExp;delete s.xgFactor;delete s.xgExp}
  if(s.midExp===1.5&&s.xgFactor===0.105&&s.xgExp===1.5){delete s.midExp;delete s.xgFactor;delete s.xgExp}
  if(s.midExp===2.5&&s.xgFactor===0.102&&s.xgExp===2.1){delete s.midExp;delete s.xgFactor;delete s.xgExp}
  if(s.midExp===2.1&&s.xgFactor===0.086&&s.xgExp===1.75)delete s.midExp
  if(s.midExp===1.4&&s.xgFactor===0.086&&s.xgExp===1.75)delete s.midExp
  if(s.xgFactor===0.095)delete s.xgFactor
  if(s.derbySmallMult===2&&s.derbyBigMult===3&&s.leagueMomScale===0.007){delete s.derbySmallMult;delete s.derbyBigMult;delete s.leagueMomScale}
  if(s.assistChance===75)delete s.assistChance
  if(s.homeAdv===4)delete s.homeAdv
  if(s.leagueMomScale===0.009)delete s.leagueMomScale
  if(s.coachScale===500)delete s.coachScale;if(s.midExp===1.7&&s.xgFactor===0.086&&s.xgExp===1.75){delete s.midExp;delete s.xgFactor;delete s.xgExp}
  SIM={...SIM,...s}}}catch(e){}
SIM.matchEngine='cm2d';
if(SIM.midExp===2.2&&SIM.xgFactor===0.083&&SIM.xgExp===2.15&&SIM.leagueMomScale===0.007){SIM={...SIM,midExp:SIM_DEF.midExp,xgFactor:SIM_DEF.xgFactor,xgExp:SIM_DEF.xgExp,leagueMomScale:SIM_DEF.leagueMomScale}}
if(SIM.foulBase===26.5&&SIM.foulYellowRate===17.5){SIM.foulBase=24.5;SIM.foulYellowRate=16.5}
if(SIM.e2Volume===2.05||SIM.e2Volume===3.55||SIM.e2Volume===4.15){SIM.e2Volume=3.85;SIM.e2Conv=1.36;SIM.e2Gap=0.14}
if(SIM.xgFactor===0.085||SIM.xgFactor===0.104){SIM.xgFactor=0.095}
const saveSim=()=>{if(!hasServer)try{localStorage.setItem('sl380sim',JSON.stringify(SIM))}catch(e){}db.sim={...SIM};save()};
const DEFAULT_DERBIES={
  '2026/27':[['Galatasaray','Fenerbahçe','big'],['Galatasaray','Beşiktaş','big'],['Fenerbahçe','Beşiktaş','big'],['Fenerbahçe','Trabzonspor','small'],['Galatasaray','Trabzonspor','small'],['Beşiktaş','Trabzonspor','small'],['Trabzonspor','Rizespor','small'],['Trabzonspor','Samsunspor','small'],['Başakşehir FK','Kasımpaşa','small'],['Kasımpaşa','Eyüpspor','small']],
  '2025/26':[['Galatasaray','Fenerbahçe','big'],['Galatasaray','Beşiktaş','big'],['Fenerbahçe','Beşiktaş','big'],['Fenerbahçe','Trabzonspor','small'],['Galatasaray','Trabzonspor','small'],['Beşiktaş','Trabzonspor','small'],['Trabzonspor','Çaykur Rizespor','small'],['Trabzonspor','Samsunspor','small'],['Alanyaspor','Antalyaspor','small'],['Kasımpaşa','Eyüpspor','small'],['Kasımpaşa','Fatih Karagümrük','small']],
  '2020/21':[['Galatasaray','Fenerbahçe A.Ş.','big'],['Galatasaray','Beşiktaş A.Ş.','big'],['Fenerbahçe A.Ş.','Beşiktaş A.Ş.','big'],['Fenerbahçe A.Ş.','Trabzonspor A.Ş.','small'],['Galatasaray','Trabzonspor A.Ş.','small'],['Beşiktaş A.Ş.','Trabzonspor A.Ş.','small']],
  '2013/14':[['Galatasaray','Fenerbahçe','big'],['Galatasaray','Beşiktaş','big'],['Fenerbahçe','Beşiktaş','big'],['Fenerbahçe','Trabzonspor','small'],['Galatasaray','Trabzonspor','small'],['Beşiktaş','Trabzonspor','small']],
  '2014/15':[['Galatasaray','Fenerbahçe','big']]
};
const normDerbiesObj=raw=>{const o={};if(raw&&typeof raw==='object')for(const k of Object.keys(raw)){const nk=k==='*'?k:cleanSeason(k);o[nk]=Array.isArray(raw[k])?raw[k].map(x=>[...x]):[]}return o};
let DERBIES=normDerbiesObj((emb&&emb.derbies)||DEFAULT_DERBIES);
if(!hasServer)try{const sd=JSON.parse(localStorage.getItem('sl380derbies'));if(sd&&typeof sd==='object')DERBIES=normDerbiesObj(sd)}catch(e){}
const saveDerbies=()=>{if(!hasServer)try{localStorage.setItem('sl380derbies',JSON.stringify(DERBIES))}catch(e){}db.derbies=DERBIES;save()};

const DEFAULT_REPS={
  '2026/27':{'Galatasaray':8,'Fenerbahçe':8,'Beşiktaş':7,'Trabzonspor':6,'Başakşehir FK':5,'Samsunspor':5,'Göztepe':5,'Konyaspor':4,'Rizespor':4,'Alanyaspor':4,'Kasımpaşa':4,'Gaziantep FK':4,'Eyüpspor':4,'Kocaelispor':4,'Gençlerbirliği':3,'Çorum FK':3,'Erzurumspor FK':3,'Amed Sportif':3},
  '2025/26':{'Galatasaray':8,'Fenerbahçe':8,'Beşiktaş':7,'Trabzonspor':6,'İstanbul Başakşehir':5,'Samsunspor':5,'Göztepe':5,'Konyaspor':4,'Çaykur Rizespor':4,'Alanyaspor':4,'Antalyaspor':4,'Kasımpaşa':4,'Gaziantep':4,'Eyüpspor':4,'Kayserispor':4,'Kocaelispor':4,'Gençlerbirliği':3,'Fatih Karagümrük':3},
  '2023/24':{'Galatasaray':8,'Fenerbahçe':8,'Beşiktaş':7,'Trabzonspor':6,'İstanbul Başakşehir':5,'Adana D.S.':5,'Samsunspor':4,'Konyaspor':4,'Alanyaspor':4,'Antalyaspor':4,'Kasımpaşa':4,'Çaykur Rizespor':4,'Sivasspor':4,'Gaziantep':4,'Kayserispor':4,'Ankaragücü':4,'Fatih Karagümrük':3,'Hatayspor':3,'Pendikspor':3},
  '2021/22':{'Trabzonspor':7,'Fenerbahçe':8,'Beşiktaş':7,'Galatasaray':8,'Başakşehir FK':6,'Adana D.S.':5,'Alanyaspor':5,'Konyaspor':5,'Sivasspor':4,'Antalyaspor':4,'F. Karagümrük':4,'Hatayspor':4,'Gaziantep FK':4,'Kasımpaşa':4,'Kayserispor':4,'Göztepe':4,'Rizespor':3,'Altay':3,'Giresunspor':3,'Yeni Malatyaspor':3},
  '2020/21':{'Beşiktaş A.Ş.':7,'Galatasaray':8,'Fenerbahçe A.Ş.':8,'Trabzonspor A.Ş.':6,'Başakşehir Futbol Kulübü':6},
  '2013/14':{'Fenerbahçe':8,'Galatasaray':8,'Beşiktaş':7,'Trabzonspor':6},
  '2014/15':{'Galatasaray':8,'Fenerbahçe':8}
};
const fallbackRep=name=>{
  const n=String(name||'');
  if(/Galatasaray|Fenerbahçe/i.test(n))return 8;
  if(/Beşiktaş/i.test(n))return 7;
  if(/Trabzonspor/i.test(n))return 6;
  if(/Başakşehir|Samsunspor|Göztepe/i.test(n))return 5;
  if(/Konyaspor|Rizespor|Alanyaspor|Antalyaspor|Kasımpaşa|Gaziantep|Kayserispor|Sivasspor/i.test(n))return 4;
  return 3;
};
let REPS=JSON.parse(JSON.stringify((emb&&emb.reputations)||{})),REP_FLOOR=(emb&&emb.repFloor)?clamp(+emb.repFloor,1,10):3;
if(!hasServer)try{const sr=JSON.parse(localStorage.getItem('sl380reps'));if(sr&&typeof sr==='object')REPS=sr}catch(e){}
if(!hasServer)try{const sf=localStorage.getItem('sl380repFloor');if(sf!==null&&+sf>=1&&+sf<=10)REP_FLOOR=Math.round(+sf)}catch(e){}
const saveReps=()=>{if(!hasServer)try{localStorage.setItem('sl380reps',JSON.stringify(REPS));localStorage.setItem('sl380repFloor',String(REP_FLOOR))}catch(e){}db.reputations=REPS;db.repFloor=REP_FLOOR;save()};
const getRep=(s,name,divHint)=>{
  if(REPS[s]&&REPS[s][name]>=1&&REPS[s][name]<=10)return Math.round(REPS[s][name]);
  const isD2=divHint===2||(divHint===undefined&&typeof seasonTeamDivMap==='function'&&seasonTeamDivMap(s).get(name)===2);
  if(isD2)return 2;
  if(DEFAULT_REPS[s]&&DEFAULT_REPS[s][name])return DEFAULT_REPS[s][name];
  return fallbackRep(name);
};
const REP_WAGE_M=[1.85,1.85,1.64,1.45,1.28,1.12,0.98,0.87,0.78,0.70,0.62];
const repWageMult=rep=>REP_WAGE_M[clamp(Math.round(rep||5),1,10)];
const clubSponsorRev=(rep,div=1)=>+((Math.pow(clamp(Math.round(rep||5),1,10),2.2)*0.40)*(div===2?0.32:1)).toFixed(1);
const d2BaseOvr=()=>{
  if(typeof L!=='undefined'&&L&&L.teams){
    const d2=L.teams.filter(t=>(t.div||1)===2);
    if(d2.length){let sm=0,cnt=0;for(const t of d2)for(const p of(t.xi||[])){sm+=p.r;cnt++}if(cnt)return sm/cnt}
  }
  return 56;
};
const d2WageMalus=(r,div=1,clubAvg=0)=>{
  if(div!==2)return 1;
  const base=d2BaseOvr(),ref=clubAvg>0?Math.min(base,clubAvg):base,excess=r-(ref+4);
  if(excess<=0)return 1;
  return+(1+Math.min(1.60,excess*0.07+Math.pow(Math.max(0,excess-4),1.3)*0.035)).toFixed(3);
};
const formBoundsOf=p=>{
  const s=clamp(p&&p.sat!==undefined?+p.sat:50,1,99);
  if(s>=50){const t=(s-50)/49;return{min:+(-5+t*2).toFixed(1),max:+(5+t*2).toFixed(1)}}
  const t=(50-s)/49;return{min:+(-5-t*3).toFixed(1),max:+(5-t*3).toFixed(1)};
};
const classicWage=(p,rep,div=1,clubAvg=0)=>Math.max(0.1,+(Math.pow(playerPrice(p.r,p.age,p.p,p),1.08)*0.11*repWageMult(rep)*d2WageMalus(p.r,div,clubAvg)).toFixed(2));
const playerWage=(p,rep,div=1,clubAvg=0)=>Math.max(0.1,+(Math.max(classicWage(p,rep,div,clubAvg),+(p.wageBase||0))).toFixed(2));
const superLigAvgOvr=()=>{
  if(typeof L!=='undefined'&&L&&L.teams){
    const d1=L.teams.filter(t=>(t.div||1)===1);
    if(d1.length){let sm=0,cnt=0;for(const t of d1)for(const q of(t.xi||[])){sm+=q.r;cnt++}if(cnt)return sm/cnt}
  }
  return 65;
};
const abroadGainChance=(p,isOutside=false)=>{
  const avgSL=superLigAvgOvr(),r=p.r||60,ag=p.age||25;
  const cut=isOutside?avgSL+2:avgSL+7,slope=isOutside?0.045:0.042;
  const ovrSc=(r-cut)*slope;
  if(ovrSc<=0)return 0;
  const ageMod=ag<=23?0.24:ag<=26?(0.24-(ag-23)*0.04):ag<=28?(0.10-(ag-26)*0.06):-(ag-28)*0.09;
  return clamp(ovrSc+ageMod+(isOutside?0.20:0),0,0.95);
};
const abroadLoseChance=p=>{
  const avgSL=superLigAvgOvr(),r=p.r||60,ag=p.age||25;
  if(ag<30&&r>avgSL+8)return 0;
  return clamp((ag>=30?0.12+(ag-30)*0.08:0)+(r<=avgSL+8?0.08+Math.max(0,(avgSL+8-r))*0.03:0),0,0.70);
};
const playerTraitTags=(p,curClub='')=>{
  const out=[];
  if(!p)return out;
  if(p.targetClub)out.push(`<span class="tag${curClub&&p.targetClub===curClub?' ok':''}" title="Wants to play for ${esc(p.targetClub)}">❤️ ${esc(p.targetClub)}</span>`);
  if(p.targetLeague)out.push(`<span class="tag" style="color:#b45309;border-color:#d9770688">🏆 Target: Süper Lig</span>`);
  if(p.targetAbroad)out.push(`<span class="tag" style="color:#0284c7;border-color:#0284c788" title="75% chance to reject Turkish clubs">Wants Abroad</span>`);
  if(p.targetCup)out.push(`<span class="tag" style="color:#2563eb;border-color:#2563eb66">🏆 Target: Turkish Cup</span>`);
  return out;
};
function bestXIAvgByDiv(){
  if(!L||!L.teams)return{bestAllName:'',bestD1:72,bestD2:58};
  let bestAll=-1,bestAllName='',bestD1=0,bestD2=0;
  for(const t of L.teams){
    const ax=t.xi&&t.xi.length?t.xi.reduce((s,q)=>s+q.r,0)/t.xi.length:55;
    if(ax>bestAll){bestAll=ax;bestAllName=t.name}
    if((t.div||1)===1&&ax>bestD1)bestD1=ax;
    if((t.div||1)===2&&ax>bestD2)bestD2=ax;
  }
  return{bestAllName,bestD1:bestD1||72,bestD2:bestD2||58};
}
function nudgeSat(p,delta){
  const oldS=p.sat===undefined?50:p.sat;
  p.sat=clamp(Math.round(oldS+delta),1,99);
  return p.sat-oldS;
}
function assignInitialTraitsAndSat(teams){
  const bx=bestXIAvgByDiv();
  for(const t of teams){
    const dv=t.div||1;
    for(const p of t.squad){
      if(p.sat===undefined)p.sat=50;
      if(!p.clubTenure)p.clubTenure=1;
      const isAc=!!(p.academy||p.isAcademy);
      if(isAc&&!p._acadTraitChecked){p._acadTraitChecked=true;if(!p.targetClub&&Math.random()<0.20)p.targetClub=t.name}
      else if(!isAc&&!p.targetClub&&bx.bestAllName&&t.name!==bx.bestAllName&&Math.random()<0.015)p.targetClub=bx.bestAllName;
      if(!p.targetAbroad&&Math.random()<abroadGainChance(p)){p.targetAbroad=true;delete p.targetClub}
      if(!p.targetLeague&&p.r>bx.bestD1&&Math.random()<0.10)p.targetLeague=true;
      if(dv===2&&!p.targetCup&&p.r>bx.bestD2&&Math.random()<0.10)p.targetCup=true;
    }
  }
}
const clubWageBill=t=>{const ax=t.xi&&t.xi.length?t.xi.reduce((s,p)=>s+p.r,0)/t.xi.length:0;return+(t.squad.reduce((s,p)=>s+playerWage(p,t.rep||5,t.div||1,ax),0)).toFixed(1)};
const isLowerClub=t=>!!t&&((t.div||1)===2||(t.rep||5)<=4);
const isDerbyPair=(a,b)=>a!==b&&a>=0&&b>=0&&typeof derbyOf==='function'&&!!derbyOf(a,b);
const clubSquadValue=t=>+(t.squad.reduce((s,p)=>s+playerPrice(p.r,p.age,p.p,p),0)).toFixed(1);

const startingBudget=rep=>+(1.5+Math.pow(clamp(Math.round(rep||5),1,10),1.48)*1.25).toFixed(1);
let START_BUDGETS=JSON.parse(JSON.stringify((emb&&emb.startBudgets)||{}));
if(!hasServer)try{const sb=JSON.parse(localStorage.getItem('sl380budgets'));if(sb&&typeof sb==='object')START_BUDGETS=sb}catch(e){}
const saveBudgets=()=>{if(!hasServer)try{localStorage.setItem('sl380budgets',JSON.stringify(START_BUDGETS))}catch(e){}db.startBudgets=START_BUDGETS;save()};
const PRES_TRAITS={
  impatient:{label:'⏳ Impatient',desc:'More likely to fire coaches on poor runs; prefers higher-OVR replacements.'},
  big_spender:{label:'💵 Big Spender',desc:'+10% off-season revenue every season.'},
  oil_money:{label:'🛢️ Oil Money',desc:'+50% off-season revenue every season (rare).'},
  academy_focused:{label:'🌱 Academy Focused',desc:'Invests heavily in academy, recruits & loans youth in/out, sells developed talents for profit.'},
  star_struck:{label:'⭐ Star-Struck',desc:'Chases top 2–3 highest-OVR stars; ignores or sells average-OVR players.'}
};
let PRESIDENTS=JSON.parse(JSON.stringify((emb&&emb.presidents)||{}));
const clubMatchKey=s=>String(s||'').toLocaleLowerCase('tr').replace(/\b(a\.ş\.|fk|sk|f\.k\.|s\.k\.|fc|futbol kulübü|sportif|belediyespor)\b/gi,'').replace(/[^a-zçğıöşü0-9]/g,'').trim();
const DEFAULT_STADIUMS={
  'galatasaray':{n:'RAMS Park',cap:53978,basePct:80},'fenerbahce':{n:'Ülker Stadyumu',cap:47430,basePct:78},
  'besiktas':{n:'Tüpraş Stadyumu',cap:42445,basePct:70},'trabzonspor':{n:'Papara Park',cap:40980,basePct:58},
  'samsunspor':{n:'19 Mayıs Stadyumu',cap:33303,basePct:42},'konyaspor':{n:'MEDAŞ Konya BŞB',cap:41600,basePct:30},
  'kocaelispor':{n:'Kocaeli Stadyumu',cap:34829,basePct:60},'gaziantep':{n:'Kalyon Stadyumu',cap:30320,basePct:30},
  'goztepe':{n:'Gürsel Aksel Stadyumu',cap:20756,basePct:82},'kayserispor':{n:'RHG Enertürk Enerji',cap:32864,basePct:30},
  'antalyaspor':{n:'Corendon Airlines Park',cap:29307,basePct:28},'basaksehir':{n:'Başakşehir Fatih Terim',cap:17067,basePct:22},
  'istanbulbasaksehir':{n:'Başakşehir Fatih Terim',cap:17067,basePct:22},'rizespor':{n:'Çaykur Didi Stadyumu',cap:14850,basePct:42},
  'caykurrizespor':{n:'Çaykur Didi Stadyumu',cap:14850,basePct:42},'sivasspor':{n:'BG Grup 4 Eylül',cap:27734,basePct:26},
  'genclerbirligi':{n:'Eryaman Stadyumu',cap:20000,basePct:52},'ankaragucu':{n:'Eryaman Stadyumu',cap:20000,basePct:45},
  'amed':{n:'Diyarbakır Stadyumu',cap:33000,basePct:48},'erzurumspor':{n:'Kazım Karabekir',cap:21374,basePct:44},
  'kasimpasa':{n:'Recep Tayyip Erdoğan',cap:13797,basePct:18},'eyupspor':{n:'Recep Tayyip Erdoğan',cap:13797,basePct:25},
  'alanyaspor':{n:'GAİN Park',cap:9789,basePct:44},'corum':{n:'Çorum Şehir Stadyumu',cap:15000,basePct:34},
  'fatihkaragumruk':{n:'Atatürk Olimpiyat',cap:77563,basePct:5},'adanads':{n:'Yeni Adana Stadyumu',cap:30960,basePct:28}
};
const NEUTRAL_FINALS=[{n:'Atatürk Olympic Stadium',cap:74753},{n:'Yeni Adana Stadyumu',cap:33543},{n:'MEDAŞ Konya BŞB',cap:42000},{n:'Eskişehir Yeni Stadyumu',cap:32500},{n:'Antalya Corendon Park',cap:32537}];
let STADIUMS=JSON.parse(JSON.stringify((emb&&emb.stadiums)||{}));
if(!hasServer)try{const ss=JSON.parse(localStorage.getItem('sl380stadiums'));if(ss&&typeof ss==='object')STADIUMS=ss}catch(e){}
const parseCap=v=>{const s=String(v||'').replace(/[^\d]/g,'');return clamp(s?parseInt(s,10):20000,1000,120000)};
const parsePct=v=>{const n=parseFloat(String(v===undefined||v===''?70:v).replace(',','.'));return clamp(isNaN(n)?70:+n.toFixed(2),3,100)};
const saveStadiums=()=>{if(!hasServer)try{localStorage.setItem('sl380stadiums',JSON.stringify(STADIUMS))}catch(e){}db.stadiums=STADIUMS;save()};
const DEFAULT_CLUB_COLORS={
  'galatasaray':['#a90432','#fdb912'],'fenerbahce':['#002d72','#ffed00'],'besiktas':['#181818','#e5e7eb'],
  'trabzonspor':['#7a1e3a','#62b5e5'],'samsunspor':['#c8102e','#f8fafc'],'goztepe':['#e30613','#ffd200'],
  'basaksehir':['#f36f21','#1b2a4a'],'istanbulbasaksehir':['#f36f21','#1b2a4a'],'konyaspor':['#007a3d','#ffffff'],
  'rizespor':['#006738','#0057b8'],'caykurrizespor':['#006738','#0057b8'],'alanyaspor':['#f26522','#007a3d'],
  'antalyaspor':['#d71920','#ffffff'],'kasimpasa':['#0b2559','#ffffff'],'gaziantep':['#b80d22','#111111'],
  'eyupspor':['#4b1d70','#f4c430'],'kocaelispor':['#007a33','#111111'],'genclerbirligi':['#c8102e','#111111'],
  'corum':['#c8102e','#111111'],'erzurumspor':['#0057b8','#f8fafc'],'amed':['#006f3c','#c8102e'],
  'kayserispor':['#e30613','#ffdd00'],'sivasspor':['#c8102e','#ffffff'],'fatihkaragumruk':['#c8102e','#111111'],
  'adanads':['#003882','#52b2e8'],'ankaragucu':['#00205b','#fdb912'],'hatayspor':['#6b1d2e','#f8fafc'],
  'pendikspor':['#c8102e','#ffffff'],'sakaryaspor':['#006a38','#111111'],'bursaspor':['#00843d','#ffffff'],
  'eskisehirspor':['#c8102e','#111111'],'altay':['#111111','#ffffff'],'adanaspor':['#f36f21','#ffffff'],
  'boluspor':['#c8102e','#ffffff'],'bandirmaspor':['#6d1a36','#ffffff'],'manisa':['#111111','#ffffff'],
  'keciorengucu':['#4b2e83','#ffffff'],'umraniyespor':['#c8102e','#ffffff'],'bodrum':['#007a3d','#ffffff'],
  'tuzlaspor':['#0057b8','#ffffff'],'altinordu':['#c8102e','#1b2a4a'],'denizlispor':['#007a3d','#111111'],
  'yenimalatyaspor':['#f7c600','#111111'],'malatyaspor':['#f7c600','#111111'],'giresunspor':['#007a3d','#ffffff'],
  'yourxi':['#d0102f','#14213d']
};
let CLUB_COLORS=JSON.parse(JSON.stringify((emb&&emb.clubColors)||{}));
if(!hasServer)try{const sc=JSON.parse(localStorage.getItem('sl380colors'));if(sc&&typeof sc==='object')CLUB_COLORS=sc}catch(e){}
const saveColors=()=>{if(!hasServer)try{localStorage.setItem('sl380colors',JSON.stringify(CLUB_COLORS))}catch(e){}db.clubColors=CLUB_COLORS;save()};
function clubColorsOf(nameOrTeam){
  const rawN=(nameOrTeam&&typeof nameOrTeam==='object')?(nameOrTeam.name==='Your XI'?(nameOrTeam.repName||nameOrTeam.name):nameOrTeam.name):String(nameOrTeam||'');
  if(CLUB_COLORS&&CLUB_COLORS[rawN]&&CLUB_COLORS[rawN].length===2)return CLUB_COLORS[rawN];
  const k=clubMatchKey(rawN);
  if(CLUB_COLORS&&CLUB_COLORS[k]&&CLUB_COLORS[k].length===2)return CLUB_COLORS[k];
  for(const dk in DEFAULT_CLUB_COLORS)if(k===dk||k.includes(dk)||dk.includes(k))return DEFAULT_CLUB_COLORS[dk];
  let h=0;for(let i=0;i<k.length;i++)h=(h*31+k.charCodeAt(i))|0;
  const hue=Math.abs(h)%360;
  const hsl2hex=(hh,ss,ll)=>{const a=ss*Math.min(ll,1-ll);const f=n=>{const kk=(n+hh/30)%12;const c=ll-a*Math.max(-1,Math.min(kk-3,9-kk,1));return Math.round(255*c).toString(16).padStart(2,'0')};return'#'+f(0)+f(8)+f(4)};
  return[hsl2hex(hue,0.58,0.34),'#e5e7eb'];
}
function inkForHex(hex){
  const m=String(hex||'#14213d').replace('#','');
  const full=m.length===3?m.split('').map(c=>c+c).join(''):m.padEnd(6,'0');
  const r=parseInt(full.slice(0,2),16)||20,g=parseInt(full.slice(2,4),16)||33,b=parseInt(full.slice(4,6),16)||61;
  return(r*0.299+g*0.587+b*0.114)>150?'#111827':'#f8fafc';
}
const cSwatch=t=>{const[c1,c2]=clubColorsOf(t);return`<span class="csw"><i style="background:${c1}"></i><i style="background:${c2}"></i></span>`};
const allClubNamesAllSeasons=()=>{const m=new Set();for(const p of db.players)if(p.t)m.add(p.t);for(const t of(db.teams||[]))if(t)m.add(t);for(const s of Object.keys(db.league3||{}))for(const nm of(db.league3[s]||[]))if(nm)m.add(nm);return[...m].sort((a,b)=>a.localeCompare(b,'tr'))};
function applyColorToMatching(baseName,c1,c2){
  const mk=clubMatchKey(baseName);
  CLUB_COLORS[baseName]=[c1,c2];
  if(mk)CLUB_COLORS[mk]=[c1,c2];
  for(const nm of allClubNamesAllSeasons())if(clubMatchKey(nm)===mk)CLUB_COLORS[nm]=[c1,c2];
  for(const k of Object.keys(CLUB_COLORS))if(clubMatchKey(k)===mk)CLUB_COLORS[k]=[c1,c2];
}
function openMultiColorModal(clubName,c1Init,c2Init){
  const mk=clubMatchKey(clubName),allNm=allClubNamesAllSeasons();
  const matches=allNm.filter(nm=>clubMatchKey(nm)===mk);
  const list=matches.length?matches:[clubName];
  const d=$('dlg');if(d.open)d.close();
  const rows=allNm.map(nm=>`<label style="display:flex;align-items:center;gap:6px;padding:3px 6px;border-bottom:1px dashed var(--line)"><input type="checkbox" data-mcol="${esc(nm)}"${list.includes(nm)?' checked':''}> ${cSwatch(nm)}<span>${esc(nm)}</span></label>`).join('');
  d.innerHTML=`<h3 style="margin:0 0 6px;font-family:'Barlow Condensed',Impact,sans-serif;font-size:21px">Apply Club Colors: ${esc(clubName)}</h3>`
    +`<p class="mute" style="margin:0 0 8px">Select all club names / season variants to share these colors:</p>`
    +`<div class="row" style="margin-bottom:8px"><label>Primary <input type="color" id="mc1" value="${c1Init}" style="width:44px;height:28px;padding:1px"></label><label>Secondary <input type="color" id="mc2" value="${c2Init}" style="width:44px;height:28px;padding:1px"></label><button type="button" class="chip" data-mcrelat="1">Matching names only</button></div>`
    +`<div class="rbox" style="max-height:240px;overflow:auto;margin-bottom:10px">${rows}</div>`
    +`<div class="row"><button type="button" data-v="Save" class="go">Save colors</button><button type="button" data-v="Cancel">Cancel</button></div>`;
  d.oncancel=e=>e.preventDefault();
  d.onclick=e=>{
    if(e.target.closest('[data-mcrelat]')){d.querySelectorAll('[data-mcol]').forEach(c=>c.checked=(clubMatchKey(c.dataset.mcol)===mk));return}
    const v=e.target.dataset.v;if(!v)return;if(v==='Cancel'){d.close();return}
    const c1=d.querySelector('#mc1').value,c2=d.querySelector('#mc2').value;
    let cnt=0;
    d.querySelectorAll('[data-mcol]:checked').forEach(c=>{const nm=c.dataset.mcol;CLUB_COLORS[nm]=[c1,c2];if(clubMatchKey(nm)===mk)CLUB_COLORS[mk]=[c1,c2];cnt++});
    d.close();saveColors();renderColorEditor();$('colMsg').textContent=`Applied colors to ${cnt} club name(s).`;if(L)drawLeague();
  };
  d.showModal();
}
function renderColorEditor(){
  const cs=$('colSeason');if(!cs)return;
  const ss=[...new Set([...allSeasons(),...Object.keys(db.league3||{})])].sort((a,b)=>a===LEAGUE_SEASON?-1:b===LEAGUE_SEASON?1:b.localeCompare(a)),prev=cs.value;
  cs.innerHTML='<option value="__all__">All clubs (all seasons)</option>'+ss.map(s=>`<option value="${esc(s)}">${esc(s)}</option>`).join('');
  cs.value=(prev==='__all__'||ss.includes(prev))?prev:(ss.includes(leagueSeason)?leagueSeason:(ss[0]||'__all__'));
  const s=cs.value,isAll=(s==='__all__'),dm=isAll?null:seasonTeamDivMap(s),ts=isAll?allClubNamesAllSeasons():seasonAllTeams(s,true);
  $('colList').innerHTML=ts.length?ts.map(t=>{
    const[c1,c2]=clubColorsOf(t),tg=isAll?'':divTagOf(s,t,dm);
    return`<div class="p" style="padding:6px 10px"><span>${cSwatch(t)}<b>${esc(t)}</b>${tg?` <span class="tag">${tg}</span>`:''}</span><span class="row" style="gap:6px"><label style="font-size:12px">Primary <input type="color" data-c1="${esc(t)}" value="${c1}" style="width:36px;height:26px;padding:1px"></label><label style="font-size:12px">Secondary <input type="color" data-c2="${esc(t)}" value="${c2}" style="width:36px;height:26px;padding:1px"></label><button type="button" class="chip" data-colmulti="${esc(t)}">Names / Seasons…</button></span></div>`;
  }).join(''):'<p class="mute">No clubs in this selection.</p>';
}
function recordLeagueAtt(ti,attInfo){
  if(!L||!attInfo||attInfo.neutral||!L.teams[ti])return;
  const yr=L.year||1,ss=L.season||leagueSeason,T=L.teams[ti];
  L.attHist=L.attHist||{};
  const bucket=L.attHist[yr]||(L.attHist[yr]={year:yr,season:ss,clubs:{}});
  const cr=bucket.clubs[T.name]||(bucket.clubs[T.name]={div:T.div||1,stadium:attInfo.stadium,cap:attInfo.cap,games:0,attSum:0,peak:0});
  cr.div=T.div||1;cr.stadium=attInfo.stadium;cr.cap=attInfo.cap;cr.games++;cr.attSum+=attInfo.att;if(attInfo.att>cr.peak)cr.peak=attInfo.att;
}
let attMode='single',attYearSel=0,attDivFlt=0;
function drawAttendanceTable(){
  const el=$('attCard');if(!el||!L)return;
  const yrs=Object.keys(L.attHist||{}).map(Number).sort((a,b)=>b-a);
  if(!yrs.length){el.innerHTML='<h2>Average League Attendance</h2><p class="mute">Play league matches to see average attendance per club (league matches only, saved per season for comparison).</p>';return}
  if(!attYearSel||!yrs.includes(attYearSel))attYearSel=yrs[0];
  const fltHtml=`<button type="button" class="chip" data-attm="single" aria-pressed="${attMode==='single'}">Single season</button><button type="button" class="chip" data-attm="cmp" aria-pressed="${attMode==='cmp'}">Compare years</button>`
    +`<select id="attYrPick" style="padding:3px 8px;font-size:13px"${attMode==='cmp'?' hidden':''}>${yrs.map(y=>`<option value="${y}"${y===attYearSel?' selected':''}>S${y} (${esc(L.attHist[y].season)})</option>`).join('')}</select>`
    +`<button type="button" class="chip" data-attd="0" aria-pressed="${attDivFlt===0}">All</button><button type="button" class="chip" data-attd="1" aria-pressed="${attDivFlt===1}">1st League</button>${L.hasD2?`<button type="button" class="chip" data-attd="2" aria-pressed="${attDivFlt===2}">2nd League</button>`:''}`;
  if(attMode==='cmp'){
    const ascY=yrs.slice().sort((a,b)=>a-b);
    const clubSet=new Set();for(const y of ascY)for(const nm in L.attHist[y].clubs)if(!attDivFlt||L.attHist[y].clubs[nm].div===attDivFlt)clubSet.add(nm);
    const rows=[...clubSet].map(nm=>{
      const vals=ascY.map(y=>{const c=L.attHist[y].clubs[nm];return c&&c.games?Math.round(c.attSum/c.games):null});
      const latest=[...vals].reverse().find(v=>v!==null)||0;
      const nonN=vals.filter(v=>v!==null);
      const dlt=nonN.length>=2?nonN[nonN.length-1]-nonN[nonN.length-2]:null;
      return{nm,vals,latest,dlt};
    }).sort((a,b)=>b.latest-a.latest);
    const ths=ascY.map(y=>`<th>S${y}</th>`).join('');
    const trs=rows.map((r,i)=>`<tr><td>${i+1}</td><td class="tm">${cSwatch(r.nm)}<b>${esc(r.nm)}</b></td>${r.vals.map(v=>`<td>${v!==null?v.toLocaleString():'-'}</td>`).join('')}<td>${r.dlt===null?'-':`<b class="${r.dlt>0?'dlt-up':r.dlt<0?'dlt-dn':'dlt-eq'}">${r.dlt>0?'+':''}${r.dlt.toLocaleString()}</b>`}</td></tr>`).join('');
    el.innerHTML=`<div class="row" style="justify-content:space-between;margin-bottom:8px"><h2 style="margin:0">Average League Attendance (Compare Years)</h2><div class="row">${fltHtml}</div></div><div class="tblScroll"><table><thead><tr><th>#</th><th class="tm">Club</th>${ths}<th>Last Δ</th></tr></thead><tbody>${trs}</tbody></table></div>`;
    return;
  }
  const bk=L.attHist[attYearSel];
  const rows=Object.entries(bk.clubs).filter(([,c])=>!attDivFlt||c.div===attDivFlt).map(([nm,c])=>{
    const avgA=c.games?Math.round(c.attSum/c.games):0,pct=c.cap?Math.round(avgA/c.cap*100):0;
    return{nm,div:c.div,stadium:c.stadium,cap:c.cap,games:c.games,avgA,pct,peak:c.peak};
  }).sort((a,b)=>b.avgA-a.avgA);
  const trs=rows.map((r,i)=>`<tr><td>${i+1}</td><td class="tm">${cSwatch(r.nm)}<b>${esc(r.nm)}</b></td><td><small>${r.div===2?'L2':'L1'}</small></td><td class="tm"><small>${esc(r.stadium)}</small></td><td>${r.games}</td><td><b>${r.avgA.toLocaleString()}</b></td><td>${r.pct}%</td><td>${r.peak.toLocaleString()}</td><td>${r.cap.toLocaleString()}</td></tr>`).join('');
  el.innerHTML=`<div class="row" style="justify-content:space-between;margin-bottom:8px"><h2 style="margin:0">Average League Attendance — S${attYearSel} (${esc(bk.season)})</h2><div class="row">${fltHtml}</div></div><div class="tblScroll"><table><thead><tr><th>#</th><th class="tm">Club</th><th>Div</th><th class="tm">Stadium</th><th>G</th><th>Avg Crowd</th><th>Fill %</th><th>Peak</th><th>Cap</th></tr></thead><tbody>${trs}</tbody></table></div>`;
}
function defaultStadiumFor(clubName,rep){
  const k=clubMatchKey(clubName);
  for(const dk in DEFAULT_STADIUMS)if(k===dk||k.includes(dk)||dk.includes(k))return{...DEFAULT_STADIUMS[dk]};
  const rp=clamp(Math.round(rep||5),1,10);
  return{n:`${clubName} Arena`,cap:8000+rp*3200,basePct:52+rp*3};
}
function getStadium(s,clubName){
  const sv=STADIUMS&&STADIUMS[s]&&STADIUMS[s][clubName];
  if(sv&&sv.cap>=1000)return{n:sv.n||`${clubName} Arena`,cap:Math.round(+sv.cap),basePct:parsePct(sv.basePct),custom:true};
  return{...defaultStadiumFor(clubName,getRep(s,clubName)),custom:false};
}
if(!hasServer)try{const sp=JSON.parse(localStorage.getItem('sl380pres'));if(sp&&typeof sp==='object')PRESIDENTS=sp}catch(e){}
const savePresidents=()=>{if(!hasServer)try{localStorage.setItem('sl380pres',JSON.stringify(PRESIDENTS))}catch(e){}db.presidents=PRESIDENTS;save()};
const hasTrait=(t,tr)=>!!(t&&t.president&&Array.isArray(t.president.traits)&&t.president.traits.includes(tr));
const presRevenueMult=pr=>{
  if(!pr||!Array.isArray(pr.traits))return 1;
  let m=1;
  if(pr.traits.includes('big_spender'))m+=0.10;
  if(pr.traits.includes('oil_money'))m+=0.50;
  return +m.toFixed(2);
};
const presTraitBadges=pr=>{
  if(!pr||!pr.traits||!pr.traits.length)return'<span class="tag">⚖️ Balanced</span>';
  return pr.traits.map(k=>{const td=PRES_TRAITS[k];return td?`<span class="tag" title="${esc(td.desc)}">${td.label}</span>`:''}).join(' ');
};
const presBtn=(pr,ti=-1)=>!pr?'—':`<button type="button" class="plk" data-pres="${esc(pr.id||'')}" data-pti="${ti}" data-prn="${esc(pr.n)}">${esc(pr.n)}</button>`;
function showPresidentModal(id,tiHint=-1,nameFallback=''){
  if(!L)return;
  let pr=null,curTeam='',foundTi=-1,isPast=false,exitReason='';
  const matchPr=p=>p&&((id&&p.id===id)||(!id&&nameFallback&&p.n===nameFallback));
  if(tiHint>=0&&L.teams[tiHint]){
    const tm=L.teams[tiHint];
    if(matchPr(tm.president)){pr=tm.president;curTeam=tm.name;foundTi=tiHint}
    else if(tm.pastPresidents){const f=tm.pastPresidents.find(matchPr);if(f){pr=f;curTeam=tm.name;foundTi=tiHint;isPast=true;exitReason=f.exitReason||''}}
  }
  if(!pr){
    L.teams.forEach((tm,ti)=>{
      if(pr)return;
      if(matchPr(tm.president)){pr=tm.president;curTeam=tm.name;foundTi=ti}
      else if(tm.pastPresidents){const f=tm.pastPresidents.find(matchPr);if(f){pr=f;curTeam=tm.name;foundTi=ti;isPast=true;exitReason=f.exitReason||''}}
    });
  }
  if(!pr&&nameFallback){
    L.teams.forEach((tm,ti)=>{
      if(pr)return;
      if(tm.president&&tm.president.n===nameFallback){pr=tm.president;curTeam=tm.name;foundTi=ti}
      else if(tm.pastPresidents){const f=tm.pastPresidents.find(x=>x.n===nameFallback);if(f){pr=f;curTeam=tm.name;foundTi=ti;isPast=true;exitReason=f.exitReason||''}}
    });
  }
  if(!pr)return;
  const app=pr.approval!==undefined?Math.round(pr.approval):70;
  const appCol=app>=65?'#1a9e5c':app>=50?'#d97706':'#e0455a';
  const tr=pr.trophies||{sl:0,cup:0,list:[]};
  const trHtml=(tr.sl?`<span class="tag ok">🏆 ${tr.sl}× Süper Lig</span> `:'')+(tr.cup?`<span class="tag ok">🏆 ${tr.cup}× Turkish Cup</span>`:'');
  const traitDesc=(pr.traits&&pr.traits.length)?pr.traits.map(k=>{const td=PRES_TRAITS[k];return td?`<div class="ev"><b>${td.label}</b> — <small>${esc(td.desc)}</small></div>`:''}).join(''):'<div class="ev"><b>⚖️ Balanced</b> — <small>Standard board expectations and budgets.</small></div>';
  const sLogs=pr.seasonLogs||[];
  const fmtTr=sl=>{
    if(sl.trDelta===undefined)return sl.wonTrophy?'🏆 Trophy':'—';
    const parts=[];
    if(sl.wonSL)parts.push('SL');
    if(sl.wonCup)parts.push('Cup');
    const lbl=parts.length?parts.join('+'):(sl.topExpect?'0 trophies (Top-4)':'None');
    const cls=sl.trDelta>0?'ok':sl.trDelta<0?'sus':'';
    return`<span class="tag ${cls}">${sl.trDelta>0?'+':''}${sl.trDelta} (${lbl})</span>`;
  };
  const winRows=sLogs.slice().reverse().map(sl=>{
    const wt=sl.isFirstYear?3:1,contrib=+(sl.rawDelta*0.45*wt).toFixed(1);
    const pD=sl.posDelta!==undefined?sl.posDelta:+((sl.expPos-sl.pos)*2.2).toFixed(1);
    const oD=sl.ovrDelta!==undefined?sl.ovrDelta:+(sl.ovrChange*3.5).toFixed(1);
    return`<tr><td>S${sl.year} (${esc(sl.season)})</td><td>#${sl.pos} <small>/ #${sl.expPos}</small> <small>(${pD>=0?'+':''}${pD})</small></td><td>${sl.ovrChange>=0?'+':''}${sl.ovrChange} <small>(${oD>=0?'+':''}${oD})</small></td><td>${fmtTr(sl)}</td><td>${wt}×</td><td><b>${sl.rawDelta>=0?'+':''}${sl.rawDelta}</b></td><td><b>${contrib>=0?'+':''}${contrib}</b></td></tr>`;
  }).join('');
  const histRows=(pr.history||[]).slice().reverse().map(h=>{
    const trStr=h.wonSL||h.wonCup?[h.wonSL?'🏆 Süper Lig':'',h.wonCup?'🏆 Turkish Cup':''].filter(Boolean).join(' + '):(h.topExpect?'No trophy (-8)':'—');
    return`<div class="ev"><b>S${h.year} (${esc(h.season)})</b> · ${esc(h.team||curTeam)} — #${h.pos} vs exp #${h.expPos} · OVR ${h.ovrChange>=0?'+':''}${h.ovrChange} · <b>${trStr}</b> · Approval <b>${h.oldApp} → ${h.newApp}/100</b>${h.presBonus?` · <small>+${fmtM(h.presBonus)} trait boost</small>`:''}</div>`;
  }).join('');
  const clubBtn=foundTi>=0?`<button type="button" class="plk" data-tinfo="${foundTi}">${esc(curTeam)}</button>`:esc(curTeam);
  $('prdlg').innerHTML=`<div class="dlg-body"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><h2 style="margin:0">${esc(pr.n)}${isPast?' <span class="tag sus">Former</span>':''}</h2><div class="mute">${clubBtn} · Age ${pr.age} · Term: ${pr.tenure||0} yr${(pr.tenure||0)===1?'':'s'}${isPast&&exitReason?` · ${esc(exitReason)}`:''}</div><div style="margin-top:4px">${presTraitBadges(pr)} ${trHtml}</div></div><button type="button" data-prclose>Close</button></div>`
    +`<h3>Board Approval (${app}/100)</h3><div class="bar" style="height:10px;margin:4px 0"><i style="width:${app}%;background:${appCol}"></i></div>`
    +`<p class="mute" style="margin:4px 0 8px;font-size:12.5px">Starts at <b>70</b> + active 3-year window (<b>0.45×</b> each season score; <b>3×</b> weight in 1st year). Below 50 triggers a 50% removal chance at season end.${app<50?' <span class="tag sus">50% removal risk</span>':''}</p>`
    +`<h3>Traits &amp; Financial Impact</h3><div class="rbox" style="margin-bottom:8px">${traitDesc}</div>`
    +`<h3>Active 3-Year Approval Breakdown</h3>`
    +(winRows?`<div class="wide"><table><tr><th>Season</th><th>Pos/Exp</th><th>OVR Rk</th><th>Trophy Effect</th><th>Wt</th><th>Raw</th><th>Net</th></tr>${winRows}</table></div>`:'<p class="mute">No completed seasons yet — approval starts at 70/100.</p>')
    +`<h3>Presidency History</h3><div class="list" style="max-height:190px">${histRows||'<p class="mute">No completed seasons recorded yet.</p>'}</div></div>`;
  $('prdlg').showModal();
}
function genPresident(clubName,rep,usedNames){
  const isTr=Math.random()<0.88;
  const name=isTr?genTurkishName(usedNames):genForeignName(usedNames);
  const age=40+Math.floor(Math.random()*28);
  const traits=[];
  const oilC=rep>=7?0.07:rep>=5?0.06:0.04;
  if(Math.random()<oilC)traits.push('oil_money');
  const bigC=rep>=7?0.26:rep>=5?0.18:0.10;
  if(Math.random()<bigC)traits.push('big_spender');
  const impC=rep>=6?0.28:0.18;
  if(Math.random()<impC&&traits.length<2)traits.push('impatient');
  const acC=rep<=5?0.32:rep===6?0.22:0.14;
  if(Math.random()<acC&&traits.length<2)traits.push('academy_focused');
  const stC=rep>=7?0.34:rep>=5?0.14:0.05;
  if(Math.random()<stC&&traits.length<2)traits.push('star_struck');
  if(!traits.length&&Math.random()<0.65){
    const pool=rep>=7?['star_struck','impatient','big_spender']:rep>=5?['academy_focused','impatient','big_spender']:['academy_focused','impatient'];
    traits.push(pool[Math.floor(Math.random()*pool.length)]);
  }
  return mkPresObj({n:name,age,traits});
}
function mkPresObj(p){
  const id='pr_'+(L?(L._presSeq=(L._presSeq||0)+1):Math.random().toString(36).slice(2,7));
  return{
    id,n:String(p.n||'Club President').trim()||'Club President',
    age:clamp(Math.round(+p.age||54),35,90),
    traits:[...new Set((p.traits||[]).map(k=>String(k||'').trim().toLowerCase().replace(/[\s\-]+/g,'_')).filter(k=>PRES_TRAITS[k]))],
    approval:p.approval!==undefined?clamp(Math.round(+p.approval),0,100):70,
    tenure:p.tenure||0,
    trophies:p.trophies?{...p.trophies,list:[...(p.trophies.list||[])]}:{sl:0,cup:0,list:[]},
    seasonLogs:p.seasonLogs?[...p.seasonLogs]:[],
    prevOvrRank:p.prevOvrRank||null,
    history:p.history?[...p.history]:[]
  };
}
function computeClubOvrRanks(){
  if(!L)return[];
  const arr=L.teams.map((t,i)=>{
    const avgO=t.xi&&t.xi.length?t.xi.reduce((s,p)=>s+p.r,0)/t.xi.length:55;
    const sqV=clubSquadValue(t);
    return{i,sc:avgO*100+sqV};
  }).sort((a,b)=>b.sc-a.sc||a.i-b.i);
  const rk={};arr.forEach((x,idx)=>rk[x.i]=idx+1);
  return rk;
}
function presRetireProb(pr,wonTrophy){
  if(!pr||pr.age<65)return 0;
  let ann=0.04+(pr.age-65)*0.008;
  if(!wonTrophy)ann*=1.45;else ann*=0.40;
  if(pr.age>=85)ann*=5.0;
  else if(pr.age>=80)ann*=2.0;
  return Math.max(0,Math.min(0.98,ann));
}
const seasonStartYear=s=>{const m=String(s||'').match(/^(\d{4})/);return m?+m[1]:2026};
function renderSavedPresChips(){
  const box=$('presSavedList');if(!box)return;
  const byName=new Map();
  for(const s of Object.keys(PRESIDENTS||{})){
    for(const cl of Object.keys(PRESIDENTS[s]||{})){
      const p=PRESIDENTS[s][cl];if(!p||!p.n)continue;
      if(!byName.has(p.n))byName.set(p.n,{n:p.n,entries:[]});
      byName.get(p.n).entries.push({s,cl,age:p.age,traits:p.traits||[]});
    }
  }
  if(!byName.size){box.innerHTML='';return}
  box.innerHTML='<small class="mute" style="width:100%">Saved custom presidents (click to edit across seasons/clubs):</small>'+[...byName.values()].sort((a,b)=>a.n.localeCompare(b.n,'tr')).map(x=>{
    const desc=x.entries.map(e=>`${e.cl} ${e.s}`).join(', ');
    return`<button type="button" class="chip" data-peditn="${esc(x.n)}" title="${esc(desc)}">✏️ ${esc(x.n)} <small>(${x.entries.length}s)</small></button>`;
  }).join('');
}
function renderPresEditor(){
  const ps=$('presSeason');if(!ps)return;
  const ss=allSeasons(),prev=ps.value;
  ps.innerHTML=ss.map(s=>`<option value="${esc(s)}">${esc(s)}</option>`).join('');
  ps.value=ss.includes(prev)?prev:(ss.includes(leagueSeason)?leagueSeason:(ss[0]||LEAGUE_SEASON));
  const s=ps.value,dm=seasonTeamDivMap(s),ts=seasonTeams(s),saved=PRESIDENTS[s]||{};
  renderSavedPresChips();
  $('presList').innerHTML=ts.length?ts.map(t=>{
    const cur=saved[t];
    const tBoxes=Object.entries(PRES_TRAITS).map(([k,td])=>`<label style="font-size:12px;display:inline-flex;align-items:center;gap:3px"><input type="checkbox" data-ptr="${esc(t)}|${k}"${cur&&cur.traits&&cur.traits.includes(k)?' checked':''}> ${td.label}</label>`).join(' ');
    return`<div class="p" style="display:block;padding:8px 10px"><div class="row" style="justify-content:space-between;margin-bottom:4px"><span><b>${esc(t)}</b>${dm.get(t)===2?' <span class="tag">L2</span>':''}</span> <span class="row" style="gap:6px"><input placeholder="Auto random name" data-pn="${esc(t)}" value="${cur?esc(cur.n):''}" style="width:150px;padding:3px 7px"><input type="number" min="35" max="90" placeholder="Age" data-pa="${esc(t)}" value="${cur?cur.age:''}" style="width:64px;padding:3px 6px"><button type="button" class="chip" data-pseasons="${esc(t)}">Edit / Seasons…</button></span></div><div class="row" style="gap:8px">${tBoxes}</div></div>`;
  }).join(''):'<p class="mute">No teams in this season.</p>';
}
function openMultiPresModal(clubInit='',baseSeasonInit='',editName=''){
  const ss=allSeasons();if(!ss.length)return;
  let bs=ss.includes(baseSeasonInit)?baseSeasonInit:($('presSeason')?.value||ss[0]);
  let curName=editName||'',curAge=54,curTraits=[],assigned={};
  if(editName){
    for(const s of ss)for(const cl of Object.keys(PRESIDENTS[s]||{})){
      const p=PRESIDENTS[s][cl];
      if(p&&p.n===editName){assigned[s]=cl;if(!curTraits.length&&p.traits)curTraits=[...p.traits];if(s===bs||Object.keys(assigned).length===1){bs=s;curAge=p.age||54}}
    }
  }else if(clubInit){
    const rowN=($('presList')?.querySelector(`[data-pn="${CSS.escape(clubInit)}"]`)?.value||'').trim();
    const rowA=+($('presList')?.querySelector(`[data-pa="${CSS.escape(clubInit)}"]`)?.value||0);
    const rowT=[...($('presList')?.querySelectorAll(`input[type="checkbox"][data-ptr^="${CSS.escape(clubInit)}|"]:checked`)||[])].map(c=>c.dataset.ptr.split('|')[1]);
    const sv=PRESIDENTS[bs]&&PRESIDENTS[bs][clubInit];
    curName=rowN||(sv?sv.n:'');curAge=(rowA>=35&&rowA<=90)?rowA:(sv?sv.age:54);curTraits=rowT.length?rowT:(sv?sv.traits:[]);
    assigned[bs]=clubInit;
  }
  const refClub=clubInit||assigned[bs]||seasonTeams(bs)[0]||'';
  const refKey=clubMatchKey(refClub);
  const d=$('dlg');if(d.open)d.close();
  const sOpts=ss.map(s=>`<option value="${esc(s)}"${s===bs?' selected':''}>${esc(s)}</option>`).join('');
  const tBoxes=Object.entries(PRES_TRAITS).map(([k,td])=>`<label style="font-size:12.5px;display:inline-flex;align-items:center;gap:4px"><input type="checkbox" data-mptr="${k}"${curTraits.includes(k)?' checked':''}> ${td.label}</label>`).join(' ');
  const sRows=ss.map(s=>{
    const dm=seasonTeamDivMap(s),st=seasonTeams(s);
    const matched=assigned[s]||st.find(c=>c===refClub)||st.find(c=>clubMatchKey(c)===refKey)||(st[0]||'');
    const chk=editName?(!!assigned[s]):(s===bs||(curName&&PRESIDENTS[s]&&PRESIDENTS[s][matched]&&PRESIDENTS[s][matched].n===curName));
    const opts=st.map(c=>`<option value="${esc(c)}"${c===matched?' selected':''}>${esc(c)}${dm.get(c)===2?' (L2)':''}</option>`).join('');
    return`<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;padding:4px 6px;border-bottom:1px dashed var(--line)"><label class="row" style="gap:5px"><input type="checkbox" data-mps="${esc(s)}"${chk?' checked':''}> <b>${esc(s)}</b></label><select data-mpclub="${esc(s)}" style="max-width:155px;padding:2px 5px">${opts}</select><small class="mute" data-mpage="${esc(s)}"></small></div>`;
  }).join('');
  d.innerHTML=`<h3 style="margin:0 0 8px;font-family:'Barlow Condensed',Impact,sans-serif;font-size:22px">${editName?`Edit President: ${esc(editName)}`:'Custom President Across Seasons'}</h3>`
    +`<p class="mute" style="margin:0 0 8px;font-size:12.5px">Pick any club name per season (handles name changes like Beşiktaş / Beşiktaş A.Ş.). Age adjusts +1/year automatically.</p>`
    +`<div class="row" style="margin-bottom:8px"><label>Name <input id="mpName" value="${esc(curName)}" placeholder="President name" style="width:160px"></label><label>Ref Season <select id="mpRef">${sOpts}</select></label><label>Age <input id="mpAge" type="number" min="35" max="90" value="${curAge}" style="width:64px"></label></div>`
    +`<div class="row" style="gap:8px;margin-bottom:10px">${tBoxes}</div>`
    +`<div class="rbox" style="max-height:220px;overflow:auto;margin-bottom:8px">${sRows}</div>`
    +`<div class="row"><button type="button" data-v="Save" class="go">Save changes</button>${editName?'<button type="button" data-v="Delete">Delete from all</button>':''}<button type="button" data-v="Cancel">Cancel</button></div>`;
  const refreshAges=()=>{
    const refY=seasonStartYear(d.querySelector('#mpRef').value),baseA=clamp(Math.round(+d.querySelector('#mpAge').value||54),35,90);
    for(const s of ss){const lbl=d.querySelector(`[data-mpage="${CSS.escape(s)}"]`);if(lbl)lbl.textContent=`Age ${clamp(baseA+(seasonStartYear(s)-refY),35,95)}`}
  };
  d.querySelector('#mpRef').onchange=refreshAges;d.querySelector('#mpAge').oninput=refreshAges;refreshAges();
  d.oncancel=e=>e.preventDefault();
  d.onclick=e=>{
    const v=e.target.dataset.v;if(!v)return;
    if(v==='Cancel'){d.close();return}
    if(v==='Delete'){
      for(const s of ss)for(const cl of Object.keys(PRESIDENTS[s]||{}))if(PRESIDENTS[s][cl].n===editName)delete PRESIDENTS[s][cl];
      d.close();savePresidents();renderPresEditor();$('presMsg').textContent=`Removed ${editName}.`;return;
    }
    const nm=d.querySelector('#mpName').value.trim(),refS=d.querySelector('#mpRef').value;
    if(!nm){$('presMsg').textContent='Enter a president name.';return}
    const refY=seasonStartYear(refS),baseA=clamp(Math.round(+d.querySelector('#mpAge').value||54),35,90);
    const tr=[...d.querySelectorAll('[data-mptr]:checked')].map(c=>c.dataset.mptr);
    const oldNm=editName||nm;
    let cnt=0;
    for(const s of ss){
      PRESIDENTS[s]=PRESIDENTS[s]||{};
      for(const cl of Object.keys(PRESIDENTS[s]))if(PRESIDENTS[s][cl].n===oldNm)delete PRESIDENTS[s][cl];
      if(d.querySelector(`[data-mps="${CSS.escape(s)}"]`)?.checked){
        const cl=d.querySelector(`[data-mpclub="${CSS.escape(s)}"]`)?.value;
        if(cl){PRESIDENTS[s][cl]={n:nm,age:clamp(baseA+(seasonStartYear(s)-refY),35,95),traits:[...tr]};cnt++}
      }
    }
    d.close();savePresidents();renderPresEditor();$('presMsg').textContent=`Saved ${nm} across ${cnt} season(s).`;
  };
  d.showModal();
}
function renderStadEditor(){
  const ssEl=$('stadSeason');if(!ssEl)return;
  const ss=[...new Set([...allSeasons(),...Object.keys(db.league3||{})])].sort((a,b)=>a===LEAGUE_SEASON?-1:b===LEAGUE_SEASON?1:b.localeCompare(a)),prev=ssEl.value;
  ssEl.innerHTML=ss.map(s=>`<option value="${esc(s)}">${esc(s)}</option>`).join('');
  ssEl.value=ss.includes(prev)?prev:(ss.includes(leagueSeason)?leagueSeason:(ss[0]||LEAGUE_SEASON));
  const s=ssEl.value,dm=seasonTeamDivMap(s),flt=$('stadDivFilter')?$('stadDivFilter').value:'';
  const ts=seasonAllTeams(s,true).filter(t=>!flt||divTagOf(s,t,dm)===flt);
  const sb=$('stadSavedList');
  if(sb){
    const byN=new Map();
    for(const sn of Object.keys(STADIUMS||{}))for(const cl of Object.keys(STADIUMS[sn]||{})){
      const st=STADIUMS[sn][cl];if(!st||!st.n)continue;
      if(!byN.has(st.n))byN.set(st.n,{n:st.n,cnt:0});
      byN.get(st.n).cnt++;
    }
    sb.innerHTML=byN.size?'<small class="mute" style="width:100%">Custom stadiums:</small>'+[...byN.values()].map(x=>`<button type="button" class="chip" data-seditn="${esc(x.n)}">🏟️ ${esc(x.n)} (${x.cnt}s)</button>`).join(''):'';
  }
  $('stadList').innerHTML=ts.length?ts.map(t=>{
    const cur=getStadium(s,t),tg=divTagOf(s,t,dm);
    return`<div class="p" style="display:block;padding:8px 10px"><div class="row" style="justify-content:space-between"><b>${esc(t)}${tg?` <span class="tag">${tg}</span>`:''} ${cur.custom?'<span class="tag ok">Custom</span>':''}</b><span class="row" style="gap:6px"><input placeholder="Stadium name" data-sn="${esc(t)}" data-sold="${esc(cur.n)}" value="${esc(cur.n)}" style="width:150px;padding:3px 7px"><input type="text" inputmode="numeric" data-scap="${esc(t)}" value="${cur.cap}" style="width:82px;padding:3px 6px" title="Capacity (e.g. 43962 or 43.962)"><input type="text" inputmode="decimal" data-spct="${esc(t)}" value="${cur.basePct}" style="width:60px;padding:3px 6px" title="Base % (decimals allowed, e.g. 61.2)">% <button type="button" class="chip" data-sseasons="${esc(t)}">Seasons…</button></span></div></div>`;
  }).join(''):'<p class="mute">No teams in this selection.</p>';
}
function openMultiStadModal(clubInit='',baseSeasonInit='',editName=''){
  const ss=[...new Set([...allSeasons(),...Object.keys(db.league3||{})])].sort((a,b)=>a===LEAGUE_SEASON?-1:b===LEAGUE_SEASON?1:b.localeCompare(a));if(!ss.length)return;
  let bs=ss.includes(baseSeasonInit)?baseSeasonInit:($('stadSeason')?.value||ss[0]);
  let curN=editName||'',curCap=30000,curPct=75,sharers={};
  for(const s of ss)sharers[s]=[];
  if(editName){
    for(const s of ss)for(const cl of Object.keys(STADIUMS[s]||{})){const st=STADIUMS[s][cl];if(st&&st.n===editName){sharers[s].push(cl);curCap=st.cap;curPct=st.basePct}}
  }else if(clubInit){
    const cur=getStadium(bs,clubInit);
    curN=($('stadList')?.querySelector(`[data-sn="${CSS.escape(clubInit)}"]`)?.value||'').trim()||cur.n;
    curCap=parseCap($('stadList')?.querySelector(`[data-scap="${CSS.escape(clubInit)}"]`)?.value||cur.cap);
    curPct=parsePct($('stadList')?.querySelector(`[data-spct="${CSS.escape(clubInit)}"]`)?.value||cur.basePct);
    const rk=clubMatchKey(clubInit);
    for(const s of ss){
      const st=seasonAllTeams(s,true),match=st.find(c=>c===clubInit)||st.find(c=>clubMatchKey(c)===rk);
      if(match)sharers[s].push(match);
    }
  }
  const d=$('dlg');if(d.open)d.close();d.innerHTML='';
  const drawM=()=>{
    const sRows=ss.map(s=>{
      const dm=seasonTeamDivMap(s),st=[...new Set([...seasonAllTeams(s,true),...Object.keys(STADIUMS[s]||{})])].sort((a,b)=>a.localeCompare(b,'tr'));
      const curList=sharers[s]||[];
      const chips=curList.map(c=>{const tg=divTagOf(s,c,dm);return`<button type="button" class="chip" data-msrm="${esc(s)}|${esc(c)}" title="Remove">${esc(c)}${tg?` (${tg})`:''} x</button>`}).join(' ');
      const avail=st.filter(c=>!curList.includes(c));
      const opts=avail.map(c=>{const tg=divTagOf(s,c,dm);return`<option value="${esc(c)}">${esc(c)}${tg?` (${tg})`:''}</option>`}).join('');
      return`<div style="padding:6px;border-bottom:1px dashed var(--line)"><div class="row" style="justify-content:space-between;margin-bottom:4px"><b>${esc(s)}</b>${avail.length?`<span class="row" style="gap:4px"><select data-msaddsel="${esc(s)}" style="max-width:170px;padding:2px 5px">${opts}</select><button type="button" class="chip" data-msadd="${esc(s)}">+ Share</button></span>`:''}</div><div class="row" style="gap:4px">${chips||'<small class="mute">Not assigned in this season</small>'}</div></div>`;
    }).join('');
    const cn=d.querySelector('#msN')?d.querySelector('#msN').value:curN;
    const cc=d.querySelector('#msCap')?d.querySelector('#msCap').value:curCap;
    const cp=d.querySelector('#msPct')?d.querySelector('#msPct').value:curPct;
    d.innerHTML=`<h3 style="margin:0 0 8px;font-family:'Barlow Condensed',Impact,sans-serif;font-size:22px">Assign / Share Stadium Across Seasons</h3>`
      +`<p class="mute" style="margin:0 0 8px;font-size:12.5px">Multiple clubs can share the same stadium in the same season using <b>+ Share</b>.</p>`
      +`<div class="row" style="margin-bottom:8px"><label>Stadium <input id="msN" value="${esc(cn)}" style="width:175px"></label><label>Cap <input id="msCap" type="text" inputmode="numeric" value="${cc}" style="width:82px" title="Capacity (e.g. 43962 or 43.962)"></label><label>Base % <input id="msPct" type="text" inputmode="decimal" value="${cp}" style="width:62px" title="Base % (decimals allowed, e.g. 61.2)"></label></div>`
      +`<div class="rbox" style="max-height:260px;overflow:auto;margin-bottom:10px">${sRows}</div>`
      +`<div class="row"><button type="button" data-v="Save" class="go">Save to all listed clubs</button>${editName?'<button type="button" data-v="Delete">Delete custom</button>':''}<button type="button" data-v="Cancel">Cancel</button></div>`;
  };
  drawM();
  d.oncancel=e=>e.preventDefault();
  d.onclick=e=>{
    const addB=e.target.closest('[data-msadd]');
    if(addB){const s=addB.dataset.msadd,sel=d.querySelector(`[data-msaddsel="${CSS.escape(s)}"]`);if(sel&&sel.value&&!sharers[s].includes(sel.value)){sharers[s].push(sel.value);drawM()}return}
    const rmB=e.target.closest('[data-msrm]');
    if(rmB){const[s,cl]=rmB.dataset.msrm.split('|');sharers[s]=sharers[s].filter(x=>x!==cl);drawM();return}
    const v=e.target.dataset.v;if(!v)return;
    if(v==='Cancel'){d.close();return}
    if(v==='Delete'){for(const s of ss)for(const cl of Object.keys(STADIUMS[s]||{}))if(STADIUMS[s][cl].n===editName)delete STADIUMS[s][cl];d.close();saveStadiums();renderStadEditor();return}
    const nm=d.querySelector('#msN').value.trim(),cap=parseCap(d.querySelector('#msCap').value),pct=parsePct(d.querySelector('#msPct').value);
    if(!nm)return;
    let cnt=0;
    for(const s of ss){
      STADIUMS[s]=STADIUMS[s]||{};
      if(editName)for(const cl of Object.keys(STADIUMS[s]))if(STADIUMS[s][cl].n===editName&&!sharers[s].includes(cl))delete STADIUMS[s][cl];
      for(const cl of sharers[s]){STADIUMS[s][cl]={n:nm,cap,basePct:pct};cnt++}
    }
    d.close();saveStadiums();renderStadEditor();$('stadMsg').textContent=`Saved ${nm} for ${cnt} club-season assignment(s).`;
  };
  d.showModal();
}
const getStartBudget=(s,name)=>{
  if(START_BUDGETS[s]&&START_BUDGETS[s][name]!==undefined&&+START_BUDGETS[s][name]>=0)return +Number(START_BUDGETS[s][name]).toFixed(1);
  if(SIM.startBudgetOverride>0)return +Number(SIM.startBudgetOverride).toFixed(1);
  return startingBudget(getRep(s,name));
};
function renderBudgetEditor(){
  const bs=$('budgetSeason');if(!bs)return;
  const ss=allSeasons(),prev=bs.value;
  bs.innerHTML=ss.map(s=>`<option value="${esc(s)}">${esc(s)}</option>`).join('');
  bs.value=ss.includes(prev)?prev:(ss.includes(leagueSeason)?leagueSeason:(ss[0]||LEAGUE_SEASON));
  const s=bs.value,dm=seasonTeamDivMap(s),ts=seasonTeams(s);
  $('budgetList').innerHTML=ts.length?ts.map(t=>{
    const def=startingBudget(getRep(s,t)),cur=getStartBudget(s,t);
    return`<div class="p"><span><b>${esc(t)}</b>${dm.get(t)===2?' <span class="tag">L2</span>':''} <small class="mute">(⭐${getRep(s,t)} default: €${def.toFixed(1)}M)</small></span><span>€<input type="number" min="0" max="999" step="0.5" data-bud-t="${esc(t)}" value="${cur}" style="width:86px;padding:4px 8px">M</span></div>`;
  }).join(''):'<p class="mute">No teams in this season.</p>';
}
const acadMaintCost=lvl=>{if(lvl<=25)return 0.4;const base=0.75+Math.max(0,lvl-35)*0.10,mid=lvl>50?Math.pow(lvl-50,1.62)*0.18:0,hi=lvl>58?Math.pow(lvl-58,2.25)*0.32:0;return+(base+mid+hi).toFixed(1)};
const acadUpgradeCost=lvl=>{const base=1.5+Math.max(0,lvl-35)*0.16,mid=lvl>=50?Math.pow(lvl-49,1.68)*0.34:0,hi=lvl>=58?Math.pow(lvl-57,2.30)*0.65:0;return+(base+mid+hi).toFixed(1)};
const acadStepCost=(lvl,steps)=>{let tot=0;for(let k=0;k<steps;k++)if(lvl+k<92)tot+=acadUpgradeCost(lvl+k);return+tot.toFixed(1)};
const acadIntakeBase=t=>{const h=(t&&t.acadHist)||[50];return h[Math.max(0,h.length-5)]||50};
function runAIAcademy(includeMe=false){
  if(!TWIN||TWIN.aiAcadDone)return;
  TWIN.aiAcadDone=true;
  const ids=L.teams.map((_,i)=>i).filter(i=>includeMe||i!==L.me).sort((a,b)=>(L.teams[b].rep||5)-(L.teams[a].rep||5)||availBudget(b)-availBudget(a));
  for(const i of ids){
    const t=L.teams[i];t.acadLevel=t.acadLevel||50;
    const mc=acadMaintCost(t.acadLevel),lowSkip=isLowerClub(t)&&((t.debt||0)>maxDebtOf(t.rep||5)*0.40||availBudget(i)<mc+2.0);
    if(!t._acadMaintPaid&&!lowSkip&&availBudget(i)>=mc){t.budget=+(t.budget-mc).toFixed(1);t._acadMaintPaid=true}
    if(t._acadMaintPaid){
      const rep=t.rep||5,mxD=maxDebtOf(rep);
      if((t.debt||0)>mxD*0.50)continue;
      const acFoc=hasTrait(t,'academy_focused'),oil=hasTrait(t,'oil_money'),bigS=hasTrait(t,'big_spender');
      const estRev=estClubRev(t),baseOut=clubWageBill(t)+managerWage(t.coach)+(t.debt||0)*debtInterest(rep);
      const reserve=acFoc?7.0:oil?9.0:bigS?12.0:(rep>=7?16.0:18.0);
      const maxUp=acFoc?(availBudget(i)>45?2:1):1;
      let up=0;
      while(t.acadLevel<92&&up<maxUp){
        const uc=acadUpgradeCost(t.acadLevel),nextM=acadMaintCost(t.acadLevel+1);
        if(availBudget(i)<uc+nextM+reserve)break;
        if(estRev-(baseOut+nextM)<(acFoc?-1:2))break;
        t.budget=+(t.budget-uc).toFixed(1);t.acadLevel++;t._acadUpgrades=(t._acadUpgrades||0)+1;up++;
      }
      if(up>0)(TWIN.logs=TWIN.logs||{transfers:[],rising:[],falling:[],retired:[],academy:[]}).academy.push({n:`Academy Lv.${t.acadLevel}`,uid:'',t:t.name,pos:'UPG',age:up,r:t.acadLevel,upg:true});
    }
  }
}


function renderRepEditor(){
  const rs=$('repSeason'),rf=$('repFloor');if(!rs||!rf)return;
  const ss=allSeasons(),prev=rs.value;
  rs.innerHTML=ss.map(s=>`<option value="${esc(s)}">${esc(s)}</option>`).join('');
  rs.value=ss.includes(prev)?prev:(ss.includes(leagueSeason)?leagueSeason:(ss[0]||LEAGUE_SEASON));
  rf.value=REP_FLOOR;
  const s=rs.value,dm=seasonTeamDivMap(s),ts=seasonTeams(s);
  $('repList').innerHTML=ts.length?ts.map(t=>`<div class="p"><span><b>${esc(t)}</b>${dm.get(t)===2?' <span class="tag">L2</span>':''} <small class="mute">(wage mult ${repWageMult(getRep(s,t)).toFixed(2)}×)</small></span><span><input type="number" min="1" max="10" data-rep-t="${esc(t)}" value="${getRep(s,t)}" style="width:72px;padding:4px 8px"></span></div>`).join(''):'<p class="mute">No teams in this season.</p>';
}
function showTeamModal(ti){
  if(!L||!L.teams[ti])return;
  const t=L.teams[ti],rep=t.rep||5,pr=t.repProg||{slWins:0,cupWins:0,dryStreak:0,lowHalf:0};
  const wb=clubWageBill(t),sv=clubSquadValue(t),mult=repWageMult(rep),disc=Math.round((1-mult)*100);
  const rank=[...L.teams].map((x,idx)=>({idx,rep:x.rep||5,av:availBudget(idx)})).sort((a,b)=>b.rep-a.rep||b.av-a.av).findIndex(x=>x.idx===ti)+1;
  const histRows=(t.repHistory||[]).slice().reverse().map(h=>{
    const dvLbl=h.div===3?'3rd League':h.div===2?'2nd League':'1st League';
    const posStr=h.nTeams?`<b>#${h.pos}</b>/${h.nTeams}`:'—';
    const recStr=h.nTeams?`${h.W||0}-${h.D||0}-${h.L||0}`:'—';
    const gfStr=h.nTeams?`${h.GF||0}:${h.GA||0}`:'—';
    const ptsStr=h.nTeams?`<b>${h.Pts||0}</b>`:'—';
    const outParts=[];
    if(h.outcome)outParts.push(`<b>${esc(h.outcome)}</b>`);
    if(h.notes&&h.notes.length)outParts.push(h.notes.map(esc).join(', '));
    return`<tr><td>S${h.year} (${esc(h.season)})</td><td class="tm"><small>${dvLbl}</small></td><td>${posStr}</td><td>${recStr}</td><td>${gfStr}</td><td>${ptsStr}</td><td class="tm">${esc(h.cupStage||'—')}</td><td>⭐${h.rep}</td><td class="tm"><small>${outParts.length?outParts.join(' · '):'—'}</small></td></tr>`;
  }).join('');
  const hist=histRows?`<div class="wide"><table><tr><th>Season</th><th class="tm">League</th><th>Pos</th><th>W-D-L</th><th>GF:GA</th><th>Pts</th><th class="tm">Turkish Cup</th><th>Rep</th><th class="tm">Outcome &amp; Rep</th></tr>${histRows}</table></div>`:'<p class="mute">No season history recorded yet.</p>';
  const fin=TWIN&&TWIN.prizes&&TWIN.prizes[ti]?TWIN.prizes[ti]:null;
  const finHtml=fin?`<div class="rbox" style="margin-top:8px"><b>Off-season finances:</b> League ${fmtM(fin.lg)}${fin.bonus?` + Top-5 Bonus <b>${fmtM(fin.bonus)}</b>`:''}${fin.repInc?` + Rep Income (⭐${rep}) <b>${fmtM(fin.repInc)}</b>`:''}${fin.sp?` + Sponsor <b>${fmtM(fin.sp)}</b>`:''}${fin.cp?` + Cup ${fmtM(fin.cp)}`:''}${fin.md?` + Matchday <b>${fmtM(fin.md)}</b>`:''}${fin.presBonus?` + President Bonus (${fin.presMult}×) <b>${fmtM(fin.presBonus)}</b>`:''}${fin.debtInt?` − Debt Int <b>${fmtM(fin.debtInt)}</b>`:''} − Wages <b>${fmtM(fin.wageBill)}</b>${fin.mgrWage?` <small>(incl. ${fmtM(fin.mgrWage)} mgr)</small>`:''}${fin.forcedSales?` · <span class="tag sus">Sold ${fin.forcedSales} player(s) (${fmtM(fin.forcedCash)}) for wages</span>`:''}</div>`:'';
  const prd=ti!==L.me&&t.president?t.president:null;
  const presCol=prd?(prd.approval>=65?'#1a9e5c':prd.approval>=50?'#d97706':'#e0455a'):'';
  const presTr=prd&&prd.trophies?(prd.trophies.sl+prd.trophies.cup):0;
  const presHist=(t.pastPresidents||[]).slice().reverse().map(pp=>`<div class="ev">${presBtn(pp,ti)} (${pp.age}y, ${pp.tenure}y) · ${presTraitBadges(pp)} <small>— ${esc(pp.exitReason||'')}</small></div>`).join('');
  const presHtml=prd?`<h3>Club President</h3><div class="rbox"><div class="row" style="justify-content:space-between"><span>${presBtn(prd,ti)} (${prd.age}y · Term: ${prd.tenure} yr${prd.tenure===1?'':'s'}${presTr?` · 🏆${presTr}`:''})</span><span>${presTraitBadges(prd)}</span></div><div class="mute" style="font-size:12px;margin-top:4px">Board Approval: <b>${prd.approval}/100</b>${prd.approval<50?' · <span class="tag sus">50% removal risk at season end</span>':''}</div><div class="bar" style="height:8px;margin:4px 0"><i style="width:${prd.approval}%;background:${presCol}"></i></div>${(prd.seasonLogs||[]).length?`<div class="mute" style="font-size:11.5px;margin-top:4px">3-yr record: ${prd.seasonLogs.map(sl=>`S${sl.year}${sl.isFirstYear?'(3×)':''}: #${sl.pos}/exp#${sl.expPos} (OVR ${sl.ovrChange>=0?'+':''}${sl.ovrChange}${sl.trDelta!==undefined?`, Trophy ${sl.trDelta>0?'+':''}${sl.trDelta}`:(sl.wonTrophy?', 🏆':'')})`).join(' · ')}</div>`:''}${presHist?`<div style="margin-top:6px"><small class="mute"><b>Past presidents:</b></small>${presHist}</div>`:''}</div>`:'';
  const[_mc1,_mc2]=clubColorsOf(t),_mInk=inkForHex(_mc1);
  const attYears=Object.keys(L.attHist||{}).map(Number).sort((a,b)=>a-b).map(y=>{const c=L.attHist[y].clubs[t.name];return c&&c.games?`S${y}: <b>${Math.round(c.attSum/c.games).toLocaleString()}</b> (${Math.round(c.attSum/c.games/Math.max(1,c.cap)*100)}%)`:null}).filter(Boolean);
  $('tdlg').innerHTML=`<div class="dlg-body" style="border-top:5px solid ${_mc1};border-left:5px solid ${_mc2}">`
    +`<div class="cbar" style="background:${_mc1};color:${_mInk};border-left:8px solid ${_mc2};border-bottom:4px solid ${_mc2}"><div><h2 style="margin:0;color:${_mInk}">${esc(t.name)}${L.hasD2?` <span class="badge" style="background:#ffffff22;color:${_mInk};border-color:${_mc2}">${(t.div||1)===2?'2nd League':'1st League'}</span>`:''}</h2><div class="mute">${t.promotedFromD3?`<span class="tag ok">🆕 Promoted from 3rd League (S${t.promotedFromD3.year})</span> · `:''}Reputation: <b>${rep}/10</b> · Transfer Priority: <b>#${rank}</b> · Budget: <b>${fmtM(t.budget)}</b></div></div><button type="button" data-tclose>Close</button></div>`
    +(attYears.length?`<div class="rbox" style="margin-top:8px"><b>Avg League Attendance:</b> ${attYears.join(' - ')}</div>`:'')
    +`<div class="secgrid" style="margin-top:10px"><div class="secbox"><small>Reputation</small><b>⭐ ${rep}/10</b></div><div class="secbox"><small>Wage Mult</small><b>${mult.toFixed(2)}× (${disc>=0?'-'+disc:'+'+Math.abs(disc)}%)</b></div><div class="secbox"><small>Wage Bill</small><b>${fmtM(wb)}/yr</b></div><div class="secbox"><small>Squad Value</small><b>${fmtM(sv)}</b></div></div>`
    +`<div class="rbox" style="margin-top:8px"><b>Academy:</b> Level <b>${t.acadLevel||50}/92</b> (Maint ${fmtM(acadMaintCost(t.acadLevel||50))}/yr) · 5-year intake quality: <b>~${acadIntakeBase(t)} ovr</b></div>`
    +(()=>{const curW=(t.wageCutHist||[]).filter(w=>w.year===(L.year||1)),oldW=(t.wageCutHist||[]).filter(w=>w.year!==(L.year||1));return(curW.length?`<div class="rbox" style="margin-top:8px;border-color:#d0102f66"><b>Active Wage Cut (This Season):</b> ${curW.map(w=>`S${w.year}: <b>-${w.pct}%</b> (saved ${fmtM(w.saved)})`).join(' · ')}</div>`:'')+(oldW.length?`<div class="mute" style="margin-top:4px;font-size:12px">Past wage cuts: ${oldW.slice().reverse().map(w=>`S${w.year} (${esc(w.season)}): -${w.pct}%`).join(' · ')}</div>`:'')})()
    +finHtml
    +presHtml
    +`<h3>Reputation progress</h3>`
    +`<div class="secgrid"><div class="secbox"><small>Süper Lig (+1 at 3)</small><b>${pr.slWins} / 3</b></div><div class="secbox"><small>Turkish Cup (+1 at 3)</small><b>${pr.cupWins} / 3</b></div><div class="secbox"><small>Trophyless (-1 at 3, min 5)</small><b>${pr.dryStreak} / 3</b></div><div class="secbox"><small>Lower Half (-1 at 2, floor ${REP_FLOOR})</small><b>${pr.lowHalf} / 2</b></div></div>`
    +`<h3>Season Momentum History (${(t.momHist||[]).length} events · Now ${(t.momentum||0)>=0?'+':''}${(t.momentum||0).toFixed(2)})</h3>`
    +((t.momHist&&t.momHist.length)?`<div class="tblScroll" style="max-height:210px"><table><thead><tr><th>When</th><th class="tm">Opponent</th><th>Res</th><th>Match +/-</th><th>Total Δ</th><th>Momentum</th><th class="tm">Reasons</th></tr></thead><tbody>${t.momHist.slice().reverse().map(m=>`<tr><td>${esc(m.label)}</td><td class="tm">${esc(m.opp)}</td><td>${esc(m.score)}</td><td>${m.matchAdd>=0?'+':''}${m.matchAdd}</td><td><b>${m.delta>=0?'+':''}${m.delta}</b></td><td>${m.oldM} → <b>${m.newM}</b></td><td class="tm"><small>${esc(m.reason)}</small></td></tr>`).join('')}</tbody></table></div>`:'<p class="mute">No momentum changes recorded yet this season.</p>')
    +`<h3>Season-by-Season History (League, Cup &amp; Reputation)</h3><div style="max-height:220px;overflow:auto">${hist}</div>`
    +`</div>`;
  $('tdlg').showModal();
}
