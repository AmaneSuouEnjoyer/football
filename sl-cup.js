/* ===== Turkish Cup: seeded power-of-2 bracket, two-legged ties, neutral Final, fatigue & half-momentum ===== */
function seedCupBracket(P){
  let order=[0,1];
  while(order.length<P){const m=order.length*2,nxt=[];for(const s of order)nxt.push(s,m-1-s);order=nxt}
  const shuf=arr=>{for(let i=arr.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}return arr};
  const map={};let ts=2;
  while(ts<P/2){const te=Math.min(P/2,ts*2),vals=shuf([...Array(te-ts)].map((_,i)=>ts+i));vals.forEach((v,i)=>map[ts+i]=v);ts=te}
  const bot=shuf([...Array(P/2)].map((_,i)=>P/2+i));bot.forEach((v,i)=>map[P/2+i]=v);
  const mOrder=order.map(s=>map[s]===undefined?s:map[s]);
  const pairs=[];for(let i=0;i<P;i+=2)pairs.push([mOrder[i],mOrder[i+1]]);
  return pairs;
}
function cupRoundName(size){
  if(size===2)return'Final';if(size===4)return'Semi-finals';if(size===8)return'Quarter-finals';if(size===16)return'Round of 16';return`Round of ${size}`;
}
function initCup(teams,W){
  const d1=[],d2=[];
  teams.forEach((t,i)=>{if((t.div||1)===2)d2.push(i);else d1.push(i)});
  const avgXIc=t=>t.xi.reduce((s,p)=>s+p.r,0)/(t.xi.length||1);
  d1.sort((a,b)=>avgXIc(teams[b])-avgXIc(teams[a]));
  d2.sort((a,b)=>avgXIc(teams[b])-avgXIc(teams[a]));
  const hasD2=d2.length>=8&&teams.length>=36;
  const nonBreak=[];for(let w=0;w<W;w++)if(W<50||!INT_BREAKS.has(w))nonBreak.push(w);
  let P,E,ranked,rankOf={},byes,prelim=[],rounds=[];
  if(hasD2&&teams.length<=32+Math.floor(d2.length/2)){
    P=32;E=Math.max(0,teams.length-P);
    const preTeams=E>0?d2.slice(-2*E):[],remD2=E>0?d2.slice(0,-2*E):d2;
    const directSlots=Math.max(0,P-E-d1.length);
    byes=[...d1,...remD2.slice(0,directSlots)];
    ranked=[...byes,...preTeams];
    ranked.forEach((ti,idx)=>rankOf[ti]=idx);
    for(let k=0;k<preTeams.length;k+=2)prelim.push({id:'p'+prelim.length,a:preTeams[k],b:preTeams[k+1],leg1:null,leg2:null,winner:null,penSO:null});
  }else{
    const n=teams.length;P=1<<Math.floor(Math.log2(n));E=n-P;
    ranked=teams.map((t,i)=>({i,ovr:avgXIc(t),div:t.div||1,rnd:Math.random()})).sort((a,b)=>a.div-b.div||b.ovr-a.ovr||a.rnd-b.rnd).map(x=>x.i);
    ranked.forEach((ti,idx)=>rankOf[ti]=idx);
    byes=ranked.slice(0,n-2*E);const preTeams=ranked.slice(n-2*E);
    for(let k=preTeams.length-1;k>0;k-=2)prelim.push({id:'p'+prelim.length,a:preTeams[k-1],b:preTeams[k],leg1:null,leg2:null,winner:null,penSO:null});
  }
  for(let sz=P;sz>=2;sz/=2){
    const isFinal=sz===2,ties=[];
    for(let j=0;j<sz/2;j++)ties.push({id:`r${rounds.length}-${j}`,a:null,b:null,leg1:null,leg2:null,winner:null,penSO:null,neutral:isFinal});
    rounds.push({name:cupRoundName(sz),size:sz,legs:isFinal?1:2,neutral:isFinal,ties});
  }
  if(E===0)seedCupBracket(P).forEach(([sa,sb],j)=>{const t=rounds[0].ties[j];t.a=ranked[sa];t.b=ranked[sb]});
  const matchdays=[];
  if(E>0)matchdays.push({type:'prelim',leg:1,label:'Qualifying',week:0,played:false});
  rounds.forEach((rd,ri)=>{
    if(rd.legs===2){matchdays.push({type:'round',round:ri,leg:1,label:`${rd.name} · Leg 1`,week:0,played:false});matchdays.push({type:'round',round:ri,leg:2,label:`${rd.name} · Leg 2`,week:0,played:false})}
    else matchdays.push({type:'round',round:ri,leg:1,label:rd.name,week:0,played:false});
  });
  const M=matchdays.length,poolW=nonBreak.length>M+2?nonBreak.slice(2,-1):nonBreak;
  matchdays.forEach((md,i)=>{
    const idx=M===1?(poolW.length-1):Math.round(i*(poolW.length-1)/(M-1));
    md.week=poolW[Math.min(poolW.length-1,idx)];
  });
  return{P,E,ranked,rankOf,byes,prelim,rounds,matchdays,events:{},matches:{},winner:null};
}
function buildCupSnap(h,a,r,dk,mult,isFinal){
  return{derby:dk,mult,cup:true,et:r.et,penSO:r.penSO,motm:r.motm,stats:r.stats,statsBase:r.statsBase,pen:r.pen,timeline:r.timeline,ext2d:packExt2D(r.extStats),sides:[h,a].map((ti,si)=>{const T=L.teams[ti];
    const ents=(r.played&&r.played[si]&&r.played[si].entries)||[];
    const fullLu=T.xi.map((p,idx)=>({id:'f'+idx,n:p.n,r:p.r,p:p.p,at:p.at,src:{r:p.r,p:p.p,form:0},sec:sectorOf(p.at,T.form)}));
    const fullSec=sectors({...T,momentum:0,lineup:fullLu},ti===h,dk,isFinal);
    return{lineup:T.lineup.map(l=>{const pe=ents.find(e=>e.id===l.id);return{n:l.n,at:l.at,r:l.r,eff:+effOf(l).toFixed(1),oop:!l.p.includes(l.at),yth:l.n==='Youth Player',form:+(l.src.form||0).toFixed(1),fat:0,pts:pe?pe.pts:null}}),
      missing:T.missing||[],
      fullSec}})};
}
function clearFatigue(force=false){for(const t of L.teams)for(const p of t.squad){if(!force&&p.fatigueWks===2){p.fatigue=+(p.fatigue*0.5).toFixed(2);p.fatigueWks=1}else{p.fatigue=0;p.fatigueWks=0}}}

const avgXI=t=>t.xi.reduce((s,p)=>s+p.r,0)/(t.xi.length||1);
function pickCupRest(T,oppAvg,myLead){
  const gap=avgXI(T)-oppAvg;
  if(myLead<0||(gap<8&&myLead<3))return new Set();
  const veryEasy=(gap>=12&&myLead>=0)||myLead>=4,maxRest=veryEasy?(gap>=15?6:5):3;
  const minBenchR=myLead>=3?42:(veryEasy?Math.max(42,oppAvg-10):Math.max(46,oppAvg-5));
  const minTeamAvg=myLead>=3?oppAvg-1:(veryEasy?oppAvg+1.5:oppAvg+3.5);
  const bench=T.squad.filter(p=>!(p.inj>0||p.cupSus>0)&&!T.xi.some(x=>x.n===p.n)&&p.r>=minBenchR).sort((a,b)=>b.r-a.r);
  const stars=T.xi.filter(p=>!(p.inj>0||p.cupSus>0)&&(veryEasy||p.at!=='GK')).sort((a,b)=>b.r-a.r);
  const rest=new Set(),usedB=new Set();let curSum=T.xi.reduce((s,p)=>s+p.r,0);
  for(const st of stars){
    if(rest.size>=maxRest)break;
    const isGk=st.at==='GK';
    const rep=isGk?bench.find(b=>!usedB.has(b)&&b.p.includes('GK')):(bench.find(b=>!usedB.has(b)&&b.p.includes(st.at))||bench.find(b=>!usedB.has(b)&&!b.p.every(x=>x==='GK')));
    if(!rep)continue;
    const effRep=rep.p.includes(st.at)?rep.r:rep.r*0.75;
    if(effRep<minBenchR)continue;
    if((curSum-st.r+effRep)/11<minTeamAvg)continue;
    rest.add(st.n);usedB.add(rep);curSum=curSum-st.r+effRep;
  }
  return rest;
}

function _prepCupDay(md,applyFatigue){
  const cup=L.cup,ties=md.type==='prelim'?cup.prelim:cup.rounds[md.round].ties;
  const isFinal=md.type==='round'&&cup.rounds[md.round].neutral;
  const totalLegs=md.type==='prelim'?1:cup.rounds[md.round].legs;
  const jobs=[];
  for(const tie of ties){
    if(tie.a===null||tie.b===null)continue;
    /* Higher seed (tie.a) hosts Leg 2; lower seed (tie.b) hosts Leg 1 */
    const h=isFinal?tie.a:(md.leg===1?tie.b:tie.a),a=isFinal?tie.b:(md.leg===1?tie.a:tie.b);
    const dk=derbyOf(h,a),mult=dk==='big'?SIM.derbyBigMult:dk==='small'?SIM.derbySmallMult:1;
    const needW=(totalLegs===1)||(md.leg===2);
    const prior=(md.leg===2&&tie.leg1)?[tie.leg1.g[1],tie.leg1.g[0]]:[0,0];
    const hLead=md.leg===2&&tie.leg1?(tie.leg1.g[1]-tie.leg1.g[0]):0,aLead=-hLead;
    const restH=(applyFatigue&&!isFinal&&!dk&&(h!==L.me||L.restEasyCup))?pickCupRest(L.teams[h],avgXI(L.teams[a]),hLead):new Set();
    const restA=(applyFatigue&&!isFinal&&!dk&&(a!==L.me||L.restEasyCup))?pickCupRest(L.teams[a],avgXI(L.teams[h]),aLead):new Set();
    matchPrep(L.teams[h],h,'cup',{rest:restH});matchPrep(L.teams[a],a,'cup',{rest:restA});
    const h2hInfo=getH2HInfo(h,a);
    const rdSz=md.type==='round'?cup.rounds[md.round].size:32;
    const attInfo=computeAttendance(h,a,'cup',{derby:dk,neutral:isFinal,roundSize:rdSz});
    const mid=`${tie.id}-L${md.leg}`;
    jobs.push({tie,h,a,dk,mult,isFinal,needW,prior,restH,restA,h2hInfo,attInfo,mid});
  }
  return jobs;
}
function _cupSimOpts(j){
  return {comp:'cup',neutral:j.isFinal,needWinner:j.needW,prior:j.prior,curse:j.h2hInfo,crowdAdj:j.attInfo.crowdAdj,rest:[j.restH,j.restA],recordReplay:(j.h===L.me||j.a===L.me)};
}
function playCupDay(md,applyFatigue,preJobs){
  if(!L.cup||md.played)return;
  const cup=L.cup,ties=md.type==='prelim'?cup.prelim:cup.rounds[md.round].ties;
  const isFinal=md.type==='round'&&cup.rounds[md.round].neutral;
  const jobs=preJobs||_prepCupDay(md,applyFatigue);
  for(const j of jobs){
    const {tie,h,a,dk,mult,needW,prior,restH,restA,h2hInfo,attInfo,mid}=j;
    const r=j.r||runMatchSim(h,a,dk,_cupSimOpts(j));
    const mdCash=+(attInfo.att*(isFinal?0.000020:(L.teams[h].div===2?0.000013:0.000020))).toFixed(2);
    if(isFinal){L.teams[h].matchdayRev=+((L.teams[h].matchdayRev||0)+mdCash*0.5).toFixed(2);L.teams[a].matchdayRev=+((L.teams[a].matchdayRev||0)+mdCash*0.5).toFixed(2);L.teams[h].budget=+((L.teams[h].budget||0)+mdCash*0.5).toFixed(2);L.teams[a].budget=+((L.teams[a].budget||0)+mdCash*0.5).toFixed(2)}
    else{L.teams[h].matchdayRev=+((L.teams[h].matchdayRev||0)+mdCash).toFixed(2);L.teams[h].budget=+((L.teams[h].budget||0)+mdCash).toFixed(2)}
    const snap=buildCupSnap(h,a,r,dk,mult,isFinal);
    const cupWin=r.home_goals>r.away_goals?h:(r.away_goals>r.home_goals?a:(r.penSO?(r.penSO[0]>r.penSO[1]?h:a):null));
    const curseBroken=!!(h2hInfo.cursed!==null&&cupWin===h2hInfo.cursed);
    snap.h2hSeq=L.h2hSeq||0;
    snap.curse=h2hInfo.cursed!==null?{cursed:h2hInfo.cursed,streak:h2hInfo.streak,curseType:h2hInfo.curseType,broken:curseBroken}:null;
    snap.att=attInfo;
    const mRec={id:mid,tieId:tie.id,leg:md.leg,h,a,g:[r.home_goals,r.away_goals],et:r.et,penSO:r.penSO,neutral:isFinal,label:md.label,rested:[restH.size,restA.size],att:attInfo,snap};
    cup.matches[mid]=mRec;cup.events[mid]=r.events;if(r.replay)saveMemReplay(mid,r.replay);if(r.highlightReels)saveMemHighlights(mid,r.highlightReels);{const _pd=r.extStats?packP2D(r.played):null;if(_pd){saveMemP2D(mid,_pd);if(h===L.me||a===L.me)snap.p2d=_pd;}}
    if(md.leg===1)tie.leg1=mRec;else tie.leg2=mRec;
    if(needW){
      const totH=prior[0]+r.home_goals,totA=prior[1]+r.away_goals;
      if(totH>totA)tie.winner=h;else if(totA>totH)tie.winner=a;
      else{tie.penSO=r.penSO;tie.winner=r.penSO[0]>r.penSO[1]?h:a}
      const loser=tie.winner===h?a:h,winT=L.teams[tie.winner],losT=L.teams[loser];
      if(winT&&winT.coach)winT.coach.boardRel=clamp((winT.coach.boardRel||75)+2,0,100);
      if(losT&&losT.coach){
        const upset=(winT.expectedPos||9)>(losT.expectedPos||9)+2;
        const earlyBig=(losT.expectedPos||9)<=4&&md.type==='round'&&cup.rounds[md.round].size>=8;
        if(upset||earlyBig){
          losT.coach.boardRel=clamp((losT.coach.boardRel||75)-(upset?6:4),0,100);
          losT.coach.matchFireBonus=Math.max(losT.coach.matchFireBonus||0,0.20);
          losT.coach._lastTrigger=`Knocked out of Turkish Cup (${md.label}) by ${winT.name}`;
        }else losT.coach.boardRel=clamp((losT.coach.boardRel||75)-2,0,100);
      }
    }
    applyForm(h,a,r,mult);
    recordMatchCareer(h,a,r,'cup',md.label);
    applyMomentum(h,a,r,mult*0.5,dk,h2hInfo,'Cup: '+md.label);
    recordH2H(h,a,[r.home_goals,r.away_goals],'cup',md.label,r.et,r.penSO,mid);
    applyDiscipline(h,a,r,'cup');updateMatchStrain(h,a,r,true);
    if(applyFatigue)for(const side of r.played){
      for(const ent of side.entries){
        const p=ent.src;if(!p||!p.r||p.n==='Youth Player')continue;
        const effM=ent.mins<=90?ent.mins:90+(ent.mins-90)*1.2,fat=+(2.5*(effM/90)).toFixed(2);
        if(fat>0){p.fatigue=Math.max(p.fatigue||0,fat);p.fatigueWks=2}
      }
    }
  }
  md.played=true;
  if(md.type==='prelim'&&md.leg===1){
    const pw=cup.prelim.map(t=>t.winner).sort((x,y)=>cup.rankOf[x]-cup.rankOf[y]);
    const pool=[...cup.byes,...pw];
    seedCupBracket(cup.P).forEach(([sa,sb],j)=>{const t=cup.rounds[0].ties[j];t.a=pool[sa];t.b=pool[sb]});
  }else if(md.type==='round'&&md.leg===cup.rounds[md.round].legs){
    if(md.round<cup.rounds.length-1){
      const nx=cup.rounds[md.round+1];
      for(let j=0;j<nx.ties.length;j++){
        const w1=ties[2*j].winner,w2=ties[2*j+1].winner;
        const[hi,lo]=cup.rankOf[w1]<=cup.rankOf[w2]?[w1,w2]:[w2,w1];
        nx.ties[j].a=hi;nx.ties[j].b=lo;
      }
    }else cup.winner=ties[0].winner;
  }
}
function runCupForWeek(w){
  if(!L.cup)return;
  const sameW=L.cup.matchdays.filter(m=>!m.played&&m.week===w).length;
  for(const md of L.cup.matchdays){
    if(md.played||md.week>w)continue;
    playCupDay(md,md.week===w);
    if(md.week<w||sameW>1)clearFatigue(true);
  }
}
/* Parallel version of runCupForWeek: current-week cup ties are prepped on main thread,
   AI ties run in Web Workers while Your XI tie runs on main thread, then results are applied
   by playCupDay() in the exact same order/state machine as the synchronous path. */
async function runCupForWeekAsync(w){
  if(!L.cup)return;
  const sameW=L.cup.matchdays.filter(m=>!m.played&&m.week===w).length;
  for(const md of L.cup.matchdays){
    if(md.played||md.week>w)continue;
    const applyFatigue=md.week===w;
    if(!window.SLPool){
      playCupDay(md,applyFatigue);
    }else{
      const jobs=_prepCupDay(md,applyFatigue);
      const aiP=[];
      for(const j of jobs){
        if(j.h===L.me||j.a===L.me)continue;
        aiP.push(window.SLPool.simMatch(j.h,j.a,j.dk,_cupSimOpts(j)).then(r=>{j.r=r;}));
      }
      for(const j of jobs){
        if(j.h===L.me||j.a===L.me)j.r=runMatchSim(j.h,j.a,j.dk,_cupSimOpts(j));
      }
      await Promise.all(aiP);
      playCupDay(md,applyFatigue,jobs);
    }
    if(md.week<w||sameW>1)clearFatigue(true);
  }
}
function runTrainingInjuries(w,skipD1=false){
  if(!L||w<=0)return;
  L.injLog=L.injLog||[];
  for(let ti=0;ti<L.teams.length;ti++){
    const T=L.teams[ti];if(skipD1&&(T.div||1)===1)continue;
    const _pad=0,fit=T.squad.filter(p=>!(p.inj>0));
    if(fit.length<=11)continue;
    const sqMult=fit.length<=13?0.45:fit.length<=15?0.75:1.0;
    let weekHits=0;
    for(const p of fit){
      if(weekHits>=2)break;
      const st=p.strain||0,age=p.age||25,isGK=p.p&&p.p.every(x=>x==='GK');
      const ageMult=age>=33?1.30:age>=30?1.15:age<=20?0.90:1.0;
      const fatProb=0.011+Math.pow(st/100,1.35)*0.042;
      const prob=fatProb*ageMult*(isGK?0.28:1.0)*sqMult;
      if(Math.random()<prob){
        const dur=injDur(true);p.inj=dur;p.strain=Math.round(st*0.5);weekHits++;
        const c=ensureCareer(p,T.name),sc=c&&c.seasons[L.year||1];if(sc)sc.inj++;
        L.injLog.push({week:w+1,team:T.name,player:p.n,uid:p._uid||'',dur,strain:st,kind:st>=55?'fatigue':'training'});
      }
    }
  }
}
function computeLowStakesSet(w,div=1,champOut=null){
  const ls=new Set();
  const endW=div===2?(L&&L.lastD2W>=0?L.lastD2W+1:47):(L?L.fx.length:50);
  if(!L||w<Math.max(0,endW-6))return ls;
  const maxPtsLeft=(endW-w)*3,tb=standings(div),n=tb.length,relCut=n>=6?n-2:n,topCut=Math.min(div===2?6:4,n);
  tb.forEach((row,idx)=>{
    const champLocked=(idx===0&&n>1&&row.Pts>tb[1].Pts+maxPtsLeft);
    if(champLocked&&champOut)champOut.add(row.i);
    const titleAlive=(idx===0&&n>1&&row.Pts<=tb[1].Pts+maxPtsLeft)||(idx>0&&row.Pts+maxPtsLeft>=tb[0].Pts);
    const top4Safe=!titleAlive&&(idx<topCut&&(topCut>=n||row.Pts>tb[topCut].Pts+maxPtsLeft));
    const midLocked=(idx>=topCut&&idx<relCut-1&&(row.Pts+maxPtsLeft<tb[topCut-1].Pts)&&(row.Pts>tb[relCut-1].Pts+maxPtsLeft));
    const relDone=(idx>=relCut-1&&relCut>=2&&row.Pts+maxPtsLeft<tb[relCut-2].Pts);
    if(champLocked||top4Safe||midLocked||relDone)ls.add(row.i);
  });
  return ls;
}
function seedD2Playoffs(){
  if(!L||!L.hasD2||L.d2Playoffs)return;
  const tb=standings(2);if(tb.length<6)return;
  const s3=tb[2].i,s4=tb[3].i,s5=tb[4].i,s6=tb[5].i;
  L.d2Playoffs={
    sf:[
      {id:'po-sf1',a:s3,b:s6,leg1:null,leg2:null,winner:null,penSO:null},
      {id:'po-sf2',a:s4,b:s5,leg1:null,leg2:null,winner:null,penSO:null}
    ],
    fin:{id:'po-fin',a:null,b:null,leg1:null,winner:null,penSO:null},
    winner:null
  };
}
function playD2PlayoffWeek(w){
  const po=L.d2Playoffs;if(!po)return;
  const runMatch=(h,a,needW,prior,neutral,label,mid)=>{
    matchPrep(L.teams[h],h);matchPrep(L.teams[a],a);
    const dk=derbyOf(h,a),mult=dk==='big'?SIM.derbyBigMult:dk==='small'?SIM.derbySmallMult:1;
    const h2hInfo=getH2HInfo(h,a),attInfo=computeAttendance(h,a,'d2po',{week:w,derby:dk,neutral,leg:w===48?2:1});
    const r=runMatchSim(h,a,dk,{comp:'d2po',curse:h2hInfo,needWinner:needW,prior,neutral,crowdAdj:attInfo.crowdAdj,recordReplay:(h===L.me||a===L.me)});
    const mdCash=+(attInfo.att*0.000015).toFixed(2);
    if(neutral){L.teams[h].matchdayRev=+((L.teams[h].matchdayRev||0)+mdCash*0.5).toFixed(2);L.teams[a].matchdayRev=+((L.teams[a].matchdayRev||0)+mdCash*0.5).toFixed(2);L.teams[h].budget=+((L.teams[h].budget||0)+mdCash*0.5).toFixed(2);L.teams[a].budget=+((L.teams[a].budget||0)+mdCash*0.5).toFixed(2)}
    else{L.teams[h].matchdayRev=+((L.teams[h].matchdayRev||0)+mdCash).toFixed(2);L.teams[h].budget=+((L.teams[h].budget||0)+mdCash).toFixed(2)}
    const snap={derby:dk,mult,att:attInfo,motm:r.motm,stats:r.stats,statsBase:r.statsBase,pen:r.pen,timeline:r.timeline,ext2d:packExt2D(r.extStats),sides:[h,a].map((ti,si)=>{const T=L.teams[ti],ents=(r.played&&r.played[si]&&r.played[si].entries)||[];const fullLu=T.xi.map((p,idx)=>({id:'f'+idx,n:p.n,r:p.r,p:p.p,at:p.at,src:{r:p.r,p:p.p,form:0},sec:sectorOf(p.at,T.form)}));return{lineup:T.lineup.map(l=>{const pe=ents.find(e=>e.id===l.id);return{n:l.n,at:l.at,r:l.r,eff:+effOf(l).toFixed(1),pts:pe?pe.pts:null}}),missing:T.missing||[],fullSec:sectors({...T,momentum:0,lineup:fullLu},ti===h,dk,neutral)}})};
    applyForm(h,a,r,mult);recordMatchCareer(h,a,r,'d2po',label);applyMomentum(h,a,r,mult,dk,h2hInfo,label);recordH2H(h,a,[r.home_goals,r.away_goals],'d2po',label,r.et,r.penSO,mid);applyDiscipline(h,a,r);updateMatchStrain(h,a,r,false);
    if(r.replay)saveMemReplay(mid,r.replay);if(r.highlightReels)saveMemHighlights(mid,r.highlightReels);{const _pd=packP2D(r.played);if(_pd){saveMemP2D(mid,_pd);if(h===L.me||a===L.me)snap.p2d=_pd;}}return{id:mid,h,a,g:[r.home_goals,r.away_goals],et:r.et,penSO:r.penSO,label,neutral,att:attInfo,events:r.events,snap};
  };
  if(w===47){
    po.sf.forEach((tie,idx)=>{if(!tie.leg1)tie.leg1=runMatch(tie.b,tie.a,false,[0,0],false,'Playoff SF Leg 1',`po-sf${idx}-L1`)});
  }else if(w===48){
    po.sf.forEach((tie,idx)=>{
      if(!tie.leg2&&tie.leg1){
        const prior=[tie.leg1.g[1],tie.leg1.g[0]],m=runMatch(tie.a,tie.b,true,prior,false,'Playoff SF Leg 2',`po-sf${idx}-L2`);
        tie.leg2=m;
        const tA=prior[0]+m.g[0],tB=prior[1]+m.g[1];
        if(tA>tB)tie.winner=tie.a;else if(tB>tA)tie.winner=tie.b;else{tie.penSO=m.penSO;tie.winner=m.penSO[0]>m.penSO[1]?tie.a:tie.b}
      }
    });
    if(po.sf[0].winner!==null&&po.sf[1].winner!==null){po.fin.a=po.sf[0].winner;po.fin.b=po.sf[1].winner}
  }else if(w===49&&po.fin.a!==null&&po.fin.b!==null&&!po.fin.leg1){
    const m=runMatch(po.fin.a,po.fin.b,true,[0,0],true,'2nd League Playoff Final','po-fin-L1');
    po.fin.leg1=m;
    if(m.g[0]>m.g[1])po.fin.winner=po.fin.a;else if(m.g[1]>m.g[0])po.fin.winner=po.fin.b;else{po.fin.penSO=m.penSO;po.fin.winner=m.penSO[0]>m.penSO[1]?po.fin.a:po.fin.b}
    po.winner=po.fin.winner;
  }
}
function cupAlive(ti){
  if(!L||!L.cup||L.cup.winner!==null)return false;
  for(const t of(L.cup.prelim||[]))if((t.a===ti||t.b===ti)&&t.winner===null)return true;
  for(const rd of(L.cup.rounds||[]))for(const t of(rd.ties||[]))if((t.a===ti||t.b===ti)&&t.winner===null)return true;
  return false;
}
function pickLeagueRest(T,ti,isChamp,isLow){
  if(ti===L.me||(!isChamp&&!isLow)||!cupAlive(ti))return new Set();
  const maxRest=isChamp?5:3,minStrain=isChamp?30:60;
  const bench=T.squad.filter(p=>!(p.inj>0||p.sus>0)&&!T.xi.some(x=>x.n===p.n)).sort((a,b)=>b.r-a.r);
  const cands=T.xi.filter(p=>!(p.inj>0||p.sus>0)&&p.at!=='GK'&&(p.strain||0)>=minStrain).sort((a,b)=>(b.strain||0)-(a.strain||0)||b.r-a.r);
  const rest=new Set(),usedB=new Set();
  for(const st of cands){
    if(rest.size>=maxRest)break;
    const rep=bench.find(b=>!usedB.has(b)&&b.p.includes(st.at))||bench.find(b=>!usedB.has(b)&&!b.p.every(x=>x==='GK'));
    if(!rep)continue;
    rest.add(st.n);usedB.add(rep);
  }
  return rest;
}
function saveMemP2D(k,p2d){if(!p2d)return;window._matchPStats=window._matchPStats||new Map();window._matchPStats.set(k,p2d);if(window._matchPStats.size>100)window._matchPStats.delete(window._matchPStats.keys().next().value)}
function mountMatchPStats(mpd,H,A){
  const det=document.getElementById('mpstWrap'),box=document.getElementById('mpstBody');
  if(!det||!box||!mpd)return;
  let sd=0,col=7,dir=-1,built=false;
  const cols=[[0,'Player',-1,1],[1,'Pos',-1,1],[2,'Min',0],[3,'Pts',0],[4,'Sh',0],[5,'SOT',0],[6,'xG',0],[7,'Pas',0],[99,'Pas%',0],[9,'Cro',0],[10,'Drb',0],[98,'Drb%',0],[12,'Tck',0],[13,'Int',0],[14,'Aer',0],[97,'Aer%',0],[16,'Blk',0],[17,'Sv',0]];
  const valOf=(r,c)=>c===99?(r[7]?r[8]/r[7]:-1):c===98?(r[10]?r[11]/r[10]:-1):c===97?(r[14]?r[15]/r[14]:-1):r[c];
  const pct=(ok,tot)=>tot?Math.round(ok/tot*100)+'%':'-';
  const draw=()=>{
    const rows=(mpd[sd]||[]).slice().sort((a,b)=>{const va=valOf(a,col),vb=valOf(b,col);if(typeof va==='string')return va.localeCompare(vb,'tr')*dir;return(va-vb)*dir||(b[2]-a[2])});
    const tabs=`<div class="row" style="margin:6px 0;gap:6px"><button type="button" class="chip" data-mpsd="0" aria-pressed="${sd===0}">${esc(H.name)}</button><button type="button" class="chip" data-mpsd="1" aria-pressed="${sd===1}">${esc(A.name)}</button><small class="mute">Click any header to sort top-to-bottom</small></div>`;
    const th=cols.map(([c,lb,,isL])=>`<th${isL?' class="tm"':''}><button type="button" class="plk" data-mpcol="${c}">${lb}${col===c?(dir<0?' ▼':' ▲'):''}</button></th>`).join('');
    const tb=rows.map(r=>`<tr><td class="tm"><b>${esc(r[0])}</b></td><td class="tm">${esc(r[1])}</td><td>${r[2]}'</td><td><b>${r[3]?r[3].toFixed(1):'-'}</b></td><td>${r[4]}</td><td>${r[5]}</td><td>${r[6].toFixed(2)}</td><td>${r[7]}</td><td>${pct(r[8],r[7])}</td><td>${r[9]}</td><td>${r[10]}</td><td>${pct(r[11],r[10])}</td><td>${r[12]}</td><td>${r[13]}</td><td>${r[14]}</td><td>${pct(r[15],r[14])}</td><td>${r[16]}</td><td>${r[17]}</td></tr>`).join('');
    box.innerHTML=tabs+`<div class="wide"><table><thead><tr>${th}</tr></thead><tbody>${tb}</tbody></table></div>`;
  };
  box.onclick=e=>{
    const ts=e.target.closest('[data-mpsd]');if(ts){sd=+ts.dataset.mpsd;draw();return}
    const hc=e.target.closest('[data-mpcol]');if(hc){const nc=+hc.dataset.mpcol;if(col===nc)dir=-dir;else{col=nc;dir=(nc<=1?1:-1)}draw()}
  };
  det.ontoggle=()=>{if(det.open&&!built){built=true;draw()}};
}
function saveMemReplay(k,rep){if(!rep||!rep.length)return;window._replays=window._replays||new Map();window._replays.set(k,rep);if(window._replays.size>8)window._replays.delete(window._replays.keys().next().value)}
function saveMemHighlights(k,reels){if(!reels||!reels.length)return;window._matchHighlights=window._matchHighlights||new Map();window._matchHighlights.set(k,reels);if(window._matchHighlights.size>100)window._matchHighlights.delete(window._matchHighlights.keys().next().value)}
function stopRep(){if(window._repRaf){cancelAnimationFrame(window._repRaf);window._repRaf=null}window._repPlaying=false}
function mountReplayViewer(rep,H,A){
  stopRep();
  const det=document.getElementById('repWrap'),cvs=document.getElementById('repCvs'),sc=document.getElementById('repScr'),pb=document.getElementById('repPlay'),sp=document.getElementById('repSpd'),info=document.getElementById('repInfo'),log=document.getElementById('repLog');
  if(!det||!cvs||!rep||!rep.length)return;if(rep._isCMTape){if(pb){pb.textContent='▶ Watch 2D Match';pb.onclick=()=>{if(typeof openLiveCMOverlay==='function')openLiveCMOverlay(rep,H,A,window._activeMpd)}}const _b=pb&&pb.parentElement;if(_b){let _c=document.getElementById('repLiveCM');if(!_c){_c=document.createElement('button');_c.id='repLiveCM';_c.type='button';_c.className='chip';_c.style.marginLeft='3px';_b.appendChild(_c)}_c.textContent='▶ CM 2D (Exact)';_c.onclick=()=>{if(typeof openLiveCMOverlay==='function')openLiveCMOverlay(rep,H,A,window._activeMpd)}}if(sc)sc.style.display='none';if(sp)sp.style.display='none';if(info)info.textContent=`CM 2D Exact Match Tape (${rep.length} frames @ ${rep.hz||4} Hz) — click ▶ Watch 2D Match!`;const _x=cvs.getContext('2d');_x.fillStyle='#1b2a24';_x.fillRect(0,0,cvs.width,cvs.height);_x.fillStyle='#e5e7eb';_x.font='600 18px system-ui';_x.textAlign='center';_x.fillText('Click ▶ Watch 2D Match to launch CM 2D Viewer',cvs.width/2,cvs.height/2);cvs.style.cursor='pointer';cvs.onclick=()=>{if(typeof openLiveCMOverlay==='function')openLiveCMOverlay(rep,H,A,window._activeMpd)};return;}
  if(cvs.width<920){cvs.width=960;cvs.height=624;cvs.style.width='100%';cvs.style.height='auto'}
  const ctx=cvs.getContext('2d'),W=cvs.width,Hgt=cvs.height,padX=30,padY=28,pW=W-padX*2,pH=Hgt-padY*2;
  const sx=x=>padX+x/100*pW,sy=y=>padY+y/65*pH,sr=r=>r/100*pW;
  const meta=rep._meta||{},evs=Array.isArray(rep._ev)?rep._ev:[];
  const KITS={
    galatasaray:['#eab308','#b91c1c'],fenerbahce:['#0f2557','#facc15'],besiktas:['#111827','#f8fafc'],
    trabzonspor:['#7f1d1d','#38bdf8'],basaksehir:['#ea580c','#1e3a8a'],samsunspor:['#dc2626','#f8fafc'],
    goztepe:['#eab308','#dc2626'],konyaspor:['#15803d','#f8fafc'],rizespor:['#15803d','#2563eb'],
    alanyaspor:['#f97316','#16a34a'],antalyaspor:['#dc2626','#f8fafc'],kayserispor:['#eab308','#dc2626'],
    gaziantep:['#dc2626','#111827'],kasimpasa:['#1d4ed8','#f8fafc'],eyupspor:['#6b21a8','#eab308'],
    kocaelispor:['#15803d','#111827'],genclerbirligi:['#dc2626','#111827'],karagumruk:['#dc2626','#111827'],
    amed:['#15803d','#dc2626'],sakaryaspor:['#15803d','#111827'],bodrum:['#15803d','#f8fafc'],
    bandirma:['#7f1d1d','#f8fafc'],corum:['#dc2626','#111827'],erzurumspor:['#0284c7','#f8fafc'],
    igdir:['#15803d','#f8fafc'],sivasspor:['#dc2626','#f8fafc'],hatayspor:['#7f1d1d','#f8fafc'],
    adana:['#1d4ed8','#38bdf8'],van:['#dc2626','#111827'],boluspor:['#dc2626','#f8fafc'],
    pendikspor:['#dc2626','#f8fafc'],manisa:['#111827','#f8fafc'],umraniyespor:['#dc2626','#f8fafc'],
    istanbulspor:['#eab308','#111827'],sariyer:['#1d4ed8','#f8fafc'],keciorengucu:['#6b21a8','#f8fafc'],
    erokspor:['#15803d','#eab308'],serik:['#15803d','#f8fafc']
  };
  const normNm=s=>String(s||'').toLowerCase().replace(/ı/g,'i').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ş/g,'s').replace(/ö/g,'o').replace(/ç/g,'c').replace(/İ/g,'i');
  const getKit=(nm,fb)=>{const n=normNm(nm);for(const k in KITS)if(n.includes(k))return KITS[k];return fb};
  const hexRgb=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
  const colDist=(a,b)=>{const A1=hexRgb(a),B1=hexRgb(b);return Math.hypot(A1[0]-B1[0],A1[1]-B1[1],A1[2]-B1[2])};
  const kH=getKit(H.name,['#facc15','#b91c1c']).slice();
  let kA=getKit(A.name,['#0f2557','#38bdf8']).slice();
  if(colDist(kH[0],kA[0])<95&&colDist(kH[1],kA[1])<110)kA=colDist(kH[0],'#f8fafc')>140?['#f8fafc','#1e293b']:['#0f172a','#38bdf8'];
  const kits=[kH,kA];
  const luma=h=>{const c=hexRgb(h);return 0.299*c[0]+0.587*c[1]+0.114*c[2]};
  const shortN=s=>String(s||'').trim().split(/\s+/).pop().slice(0,11);
  const clampV=(v,a,b)=>Math.max(a,Math.min(b,v));
  const lerp=(a,b,t)=>a+(b-a)*t;
  const smooth=t=>t*t*(3-2*t);
  // Assign realistic shirt numbers once per match (GK=1, DEF=2..5, MID=6..8/14, ATT=9..11)
  const posRank=p=>p==='GK'?0:(p==='DR'||p==='WBR')?1:(p==='DL'||p==='WBL')?2:p==='DC'?3:p==='DM'?4:p==='MC'?5:(p==='AMC'||p==='AML'||p==='AMR')?6:7;
  const shirtMap=new Map();
  const assignTeamNums=side=>{
    const ids=Object.keys(meta).filter(id=>meta[id][0]===side).sort((a,b)=>posRank(meta[a][2])-posRank(meta[b][2]));
    const pool=[1,2,3,4,5,6,8,10,7,11,9,12,13,14,15,16,17,18,19,20,21,22,23,24];
    ids.forEach((id,idx)=>shirtMap.set(String(id),meta[id][1]===1?1:(pool[idx]||idx+1)));
  };
  assignTeamNums(0);assignTeamNums(1);
  // Build continuous timeline + scores + highlights + fallback snapshots
  const n=rep.length,starts=new Array(n),durs=new Array(n),scores=new Array(n),goalIdxs=[],hiRanges=[],psCarry=new Array(n);
  let hg=0,ag=0,lastPs=null,cumT=0,htIdx=-1;
  for(let k=0;k<n;k++){
    const f=rep[k],fn=k<n-1?rep[k+1]:null;
    if(f.ps&&f.ps.length)lastPs=f.ps;
    psCarry[k]=lastPs;
    if(htIdx<0&&f.m>=45)htIdx=k;
    const d=(f.dt&&f.dt>0.5&&f.dt<20)?f.dt:(fn&&fn.t>f.t?Math.min(16,Math.max(1.5,fn.t-f.t)):4.5);
    starts[k]=cumT;durs[k]=d;cumT+=d;
    const tx=f.txt||'';
    if(tx.includes('GOAL!')){if(f.s===0)hg++;else ag++;goalIdxs.push(k);hiRanges.push([Math.max(0,k-2),Math.min(n-1,k+1)])}
    else if(/PENALTY!|FREE KICK!|shot.*(saved|wide|blocked)|CROSS!.*(saved|wide)|CORNER!/.test(tx))hiRanges.push([Math.max(0,k-1),k]);
    scores[k]=[hg,ag];
  }
  const totalT=cumT||1;
  const evByMin=new Map();
  for(const e of evs){
    if(e&&(e.type==='red_card'||e.type==='second_yellow'||e.type==='sub')){
      const m=e.minute||1;if(!evByMin.has(m))evByMin.set(m,[]);evByMin.get(m).push(e);
    }
  }
  const homeIds=[],awayIds=[];
  if(psCarry[0])for(let k=0;k<psCarry[0].length;k+=3){const id=psCarry[0][k],m=meta[id];if(m)(m[0]===0?homeIds:awayIds).push(id)}
  // Persistent live coordinates (GUARANTEES ZERO TELEPORTING between play & scenes!)
  const livePos=new Map();
  const seedLive=(ps,half2)=>{if(!ps)return;for(let k=0;k<ps.length;k+=3){const x=ps[k+1],y=ps[k+2];livePos.set(ps[k],[half2?100-x:x,half2?65-y:y])}};
  seedLive(psCarry[0],false);
  const totalIntroT=8.5;
  let introT=0,inIntro=true,scene=null,hlMode=false,allNames=false,simTime=0,lastTs=0,speed=8,lastLogIdx=-1,curIdx=0,lastEvMin=-1,htShown=false,animClock=0;
  const seenEvs=new Set(),shotDone=new Set();
  if(sp){sp.innerHTML='<option value="1">1x (IRL)</option><option value="2">2x</option><option value="4">4x</option><option value="8" selected>8x</option><option value="16">16x</option><option value="32">32x</option>';sp.value='8'}
  if(sc){sc.min='0';sc.max=String(n-1);sc.value='0'}
  const bar=pb&&pb.parentElement;
  if(bar){
    const mk=(id,txt)=>{let b=document.getElementById(id);if(!b){b=document.createElement('button');b.id=id;b.type='button';b.className='chip';b.style.marginLeft='3px';bar.appendChild(b)}b.textContent=txt;return b};
    const mB=mk('repModeBtn',hlMode?'Mode: Highlights':'Mode: Full');
    const siB=mk('repSkipIntro','Skip Intro');
    const nmB=mk('repNamesBtn',allNames?'All Names':'Active Name');
    const pgB=mk('repPrevG','◀ Goal');
    const ngB=mk('repNextG','Goal ▶');
    const nhB=mk('repNextH','Highlight ▶');const cmB=mk('repLiveCM','▶ CM 2D (Exact)');cmB.onclick=()=>{stopRep();if(pb)pb.textContent='Play';if(typeof openLiveCMOverlay==='function')openLiveCMOverlay(rep,H,A,window._activeMpd)};
    const jumpTo=k=>{scene=null;inIntro=false;shotDone.clear();stopRep();if(pb)pb.textContent='Play';const kk=clampV(k,0,n-1);simTime=starts[kk];seedLive(psCarry[kk],rep[kk].m>=45);renderAt(simTime)};
    mB.onclick=()=>{hlMode=!hlMode;mB.textContent=hlMode?'Mode: Highlights':'Mode: Full';if(hlMode&&hiRanges.length){const nxt=hiRanges.find(r=>r[1]>curIdx);if(nxt)simTime=starts[nxt[0]]}};
    siB.onclick=()=>{inIntro=false;scene=null;introT=totalIntroT;seedLive(psCarry[curIdx],rep[curIdx].m>=45);renderAt(simTime)};
    nmB.onclick=()=>{allNames=!allNames;nmB.textContent=allNames?'All Names':'Active Name';renderAt(simTime)};
    pgB.onclick=()=>{if(!goalIdxs.length)return;let t=goalIdxs[0];for(let k=goalIdxs.length-1;k>=0;k--)if(goalIdxs[k]<curIdx){t=goalIdxs[k];break}jumpTo(Math.max(0,t-2))};
    ngB.onclick=()=>{if(!goalIdxs.length)return;let t=goalIdxs[goalIdxs.length-1];for(let k=0;k<goalIdxs.length;k++)if(goalIdxs[k]>curIdx+1){t=goalIdxs[k];break}jumpTo(Math.max(0,t-2))};
    nhB.onclick=()=>{if(!hiRanges.length)return;let t=hiRanges[0][0];for(let k=0;k<hiRanges.length;k++)if(hiRanges[k][0]>curIdx+1){t=hiRanges[k][0];break}jumpTo(t)};
  }
  const drawPitch=(half2)=>{
    // Classic CM 03/04 rich olive-green turf (no loud neon border)
    ctx.fillStyle='#243d14';ctx.fillRect(0,0,W,Hgt);
    ctx.fillStyle='#355b1b';ctx.fillRect(padX,padY,pW,pH);
    ctx.fillStyle='rgba(255,255,255,0.045)';
    for(let k=0;k<12;k+=2)ctx.fillRect(padX+k*pW/12,padY,pW/12,pH);
    ctx.strokeStyle='rgba(255,255,255,0.72)';ctx.lineWidth=1.5;
    ctx.strokeRect(padX,padY,pW,pH);
    ctx.beginPath();ctx.moveTo(sx(50),padY);ctx.lineTo(sx(50),padY+pH);ctx.stroke();
    ctx.beginPath();ctx.arc(sx(50),sy(32.5),sr(9.15),0,Math.PI*2);ctx.stroke();
    ctx.fillStyle='rgba(255,255,255,0.8)';ctx.beginPath();ctx.arc(sx(50),sy(32.5),2.4,0,Math.PI*2);ctx.fill();
    ctx.strokeRect(padX,sy(12.35),sr(16.5),pH*(40.3/65));
    ctx.strokeRect(sx(83.5),sy(12.35),sr(16.5),pH*(40.3/65));
    ctx.strokeRect(padX,sy(23.35),sr(5.5),pH*(18.3/65));
    ctx.strokeRect(sx(94.5),sy(23.35),sr(5.5),pH*(18.3/65));
    ctx.beginPath();ctx.arc(sx(11),sy(32.5),2.2,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.arc(sx(89),sy(32.5),2.2,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.arc(sx(11),sy(32.5),sr(9.15),-0.92,0.92);ctx.stroke();
    ctx.beginPath();ctx.arc(sx(89),sy(32.5),sr(9.15),Math.PI-0.92,Math.PI+0.92);ctx.stroke();
    const cr=sr(1.5);
    ctx.beginPath();ctx.arc(padX,padY,cr,0,Math.PI/2);ctx.stroke();
    ctx.beginPath();ctx.arc(padX+pW,padY,cr,Math.PI/2,Math.PI);ctx.stroke();
    ctx.beginPath();ctx.arc(padX,padY+pH,cr,-Math.PI/2,0);ctx.stroke();
    ctx.beginPath();ctx.arc(padX+pW,padY+pH,cr,Math.PI,Math.PI*1.5);ctx.stroke();
    // Goals with net
    const gTop=sy(28.8),gH=sy(36.2)-gTop,gW=Math.max(10,padX-16);
    ctx.fillStyle='rgba(255,255,255,0.18)';ctx.fillRect(padX-gW,gTop,gW,gH);ctx.fillRect(padX+pW,gTop,gW,gH);
    ctx.strokeStyle='rgba(255,255,255,0.88)';ctx.lineWidth=1.8;ctx.strokeRect(padX-gW,gTop,gW,gH);ctx.strokeRect(padX+pW,gTop,gW,gH);
    // Subtle CM-style attacking direction labels in top margin
    const hS=String(H.name||'HOM').slice(0,14),aS=String(A.name||'AWY').slice(0,14);
    ctx.font='700 11px system-ui,sans-serif';ctx.textBaseline='middle';
    ctx.textAlign='left';ctx.fillStyle=kits[half2?1:0][0];ctx.fillText(half2?`${aS} ▸`:`${hS} ▸`,padX+2,13);
    ctx.textAlign='right';ctx.fillStyle=kits[half2?0:1][0];ctx.fillText(half2?`◂ ${hS}`:`◂ ${aS}`,W-padX-2,13);
  };
  const drawCMPlayer=(cx,cy,r,side,isGK,num,label,showLbl,hasBall,cardCol)=>{
    const c1=kits[side][0],c2=kits[side][1];
    ctx.fillStyle='rgba(0,0,0,0.36)';ctx.beginPath();ctx.ellipse(cx+1.2,cy+2.8,r*0.95,r*0.56,0,0,Math.PI*2);ctx.fill();
    if(hasBall){ctx.strokeStyle='rgba(250,204,21,0.88)';ctx.lineWidth=2.2;ctx.beginPath();ctx.arc(cx,cy,r+3.5,0,Math.PI*2);ctx.stroke()}
    ctx.save();ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.clip();
    if(isGK){
      ctx.fillStyle=side===0?'#15803d':'#111827';ctx.fillRect(cx-r,cy-r,r*2,r*2);
      ctx.fillStyle=c1;ctx.fillRect(cx-r,cy+r*0.32,r*2,r*0.68);
    }else{
      ctx.fillStyle=c1;ctx.fillRect(cx-r,cy-r,r*2,r*2);
      ctx.fillStyle=c2;const sw=r*0.44;
      ctx.fillRect(cx-r+r*0.24,cy-r,sw,r*2);ctx.fillRect(cx+r*0.30,cy-r,sw,r*2);
    }
    ctx.fillStyle='rgba(255,255,255,0.16)';ctx.beginPath();ctx.ellipse(cx,cy-r*0.38,r*0.72,r*0.32,0,0,Math.PI*2);ctx.fill();
    ctx.restore();
    // Crisp CM 03/04 outer rim
    ctx.strokeStyle=isGK?c1:'#0a0f18';ctx.lineWidth=isGK?2.4:1.9;
    ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.stroke();
    // Shirt number inside circle (instant CM 03/04 readability!)
    const txt=isGK?'GK':String(num||'');
    ctx.font=`800 ${isGK?8:9.5}px system-ui,sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle='rgba(0,0,0,0.82)';ctx.fillText(txt,cx+0.7,cy+0.8);
    ctx.fillStyle=(isGK||luma(c1)<135)?'#f8fafc':'#0b1220';ctx.fillText(txt,cx,cy+0.3);
    if(cardCol){ctx.fillStyle=cardCol;ctx.strokeStyle='#000';ctx.lineWidth=1;ctx.fillRect(cx+r*0.45,cy-r*1.5,7,10);ctx.strokeRect(cx+r*0.45,cy-r*1.5,7,10)}
    // CM 03/04 style: surname only on active player(s) unless All Names toggled ON
    if(showLbl&&label){
      ctx.font='700 10.5px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='top';
      ctx.fillStyle='rgba(0,0,0,0.9)';ctx.fillText(label,cx+1,cy+r+2.8);
      ctx.fillStyle='#f8fafc';ctx.fillText(label,cx,cy+r+2);
    }
  };
  const drawOfficial=(x,y,kind)=>{
    const cx=sx(x),cy=sy(y),r=kind==='A'?7.5:9.5;
    ctx.fillStyle='rgba(0,0,0,0.32)';ctx.beginPath();ctx.ellipse(cx+1,cy+2.5,r*0.9,r*0.55,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#6b1d35';ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#f8fafc';ctx.lineWidth=1.5;ctx.stroke();
    ctx.fillStyle='#f8fafc';ctx.font='800 8px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(kind,cx,cy+0.4);
  };
  const drawBall=(bxW,byW,bz)=>{
    // Iconic CM 03/04 high-contrast yellow ball with dark rim & elevated shadow
    const bx=sx(bxW),by=sy(byW),br=Math.max(4.4,pW*0.0052)+bz*0.55;
    ctx.fillStyle=`rgba(0,0,0,${Math.max(0.16,0.52-bz*0.065).toFixed(2)})`;
    ctx.beginPath();ctx.ellipse(bx+bz*1.3,by+bz*1.8,Math.max(2.4,br*0.9-bz*0.25),Math.max(1.6,br*0.55-bz*0.15),0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#facc15';ctx.beginPath();ctx.arc(bx,by-bz*5.6,br,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#0f172a';ctx.lineWidth=1.5;ctx.stroke();
  };
  const drawClockHud=(mm,ss,hgNow,agNow,banner,isGreen)=>{
    // Classic CM 03/04 yellow corner clock
    ctx.font='700 18px monospace';ctx.textAlign='left';ctx.textBaseline='top';
    const clk=`${mm}:${ss}`;
    ctx.fillStyle='rgba(0,0,0,0.45)';ctx.fillRect(padX+6,padY+5,66,22);
    ctx.fillStyle='#facc15';ctx.fillText(clk,padX+11,padY+7);
    // Compact top-center scoreboard (classic CM minimalism)
    const sb=`${hgNow} - ${agNow}`;
    ctx.font='800 12px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle='rgba(15,23,42,0.82)';ctx.fillRect(W/2-34,4,68,18);
    ctx.fillStyle=kits[0][0];ctx.fillRect(W/2-34,4,5,18);
    ctx.fillStyle=kits[1][0];ctx.fillRect(W/2+29,4,5,18);
    ctx.fillStyle='#f8fafc';ctx.fillText(sb,W/2,13.5);
    if(banner){
      ctx.font='700 12px system-ui,sans-serif';ctx.textAlign='center';
      const lbl=banner.length>64?banner.slice(0,63)+'…':banner;
      const bw=Math.min(pW-30,ctx.measureText(lbl).width+24);
      ctx.fillStyle=isGreen?'rgba(22,163,74,0.94)':'rgba(15,23,42,0.84)';
      ctx.fillRect(W/2-bw/2,padY+32,bw,22);
      ctx.fillStyle='#fff';ctx.fillText(lbl,W/2,padY+43.5);
    }
  };
  const separate=arr=>{
    const minD=3.9;
    for(let it=0;it<2;it++){
      for(let i=0;i<arr.length;i++){
        for(let j=i+1;j<arr.length;j++){
          const dx=arr[j].x-arr[i].x,dy=arr[j].y-arr[i].y,d=Math.hypot(dx,dy);
          if(d>0.01&&d<minD){const push=(minD-d)*0.48,ux=dx/d,uy=dy/d;arr[i].x-=ux*push;arr[i].y-=uy*push;arr[j].x+=ux*push;arr[j].y+=uy*push}
        }
      }
    }
  };
  const cloneLive=()=>{const m=new Map();for(const[id,pt]of livePos)m.set(id,[pt[0],pt[1]]);return m};
  const findIdx=t=>{let lo=0,hi=n-1;while(lo<hi){const mid=(lo+hi+1)>>1;if(starts[mid]<=t)lo=mid;else hi=mid-1}return lo};
  // Precompute defender offside lines for touchline 'A' linesmen!
  const getOffLines=(nodes,half2)=>{
    const h=[],a=[];
    for(const nd of nodes)(nd.sd===0?h:a).push(nd.x);
    h.sort((u,v)=>u-v);a.sort((u,v)=>u-v);
    const hDefLine=half2?(h.length>1?h[h.length-2]:75):(h.length>1?h[1]:25);
    const aDefLine=half2?(a.length>1?a[1]:25):(a.length>1?a[a.length-2]:75);
    return[clampV(hDefLine,8,92),clampV(aDefLine,8,92)];
  };
  const renderIntro=()=>{
    drawPitch(false);
    const pR=Math.max(10,Math.min(12.2,pW*0.0132));
    const u1=smooth(clampV(introT/2.8,0,1)),u3=smooth(clampV((introT-5.6)/2.9,0,1));
    const koMap=new Map();if(psCarry[0])for(let k=0;k<psCarry[0].length;k+=3)koMap.set(psCarry[0][k],[psCarry[0][k+1],psCarry[0][k+2]]);
    const banner=introT<2.8?'Teams Entering Pitch…':introT<5.6?'National Anthem · Pre-Match':'Taking Kick-Off Positions…';
    drawOfficial(50,lerp(64,35,u1),'H');
    drawOfficial(47.2,lerp(65,35,u1),'A');
    drawOfficial(52.8,lerp(65,35,u1),'A');
    const drawLine=(ids,side)=>ids.forEach((id,idx)=>{
      const m=meta[id];if(!m)return;
      const walkX=side===0?48.3:51.7,walkY=lerp(64+idx*0.6,38+idx*2.0,u1);
      const lineX=side===0?(45.2-idx*2.8):(54.8+idx*2.8),lineY=38;
      let x=introT<2.8?walkX:lineX,y=introT<2.8?walkY:lineY;
      if(introT>=5.6){const ko=koMap.get(id)||[x,y];x=lerp(lineX,ko[0],u3);y=lerp(lineY,ko[1],u3)}
      livePos.set(id,[x,y]);
      drawCMPlayer(sx(x),sy(y),pR,side,m[1]===1,shirtMap.get(String(id)),m[3],allNames,false,null);
    });
    drawLine(homeIds.slice(0,11),0);drawLine(awayIds.slice(0,11),1);
    drawBall(50,32.5,0);
    drawClockHud('00','00',0,0,banner,false);
  };
  // Smooth ZERO-TELEPORT set-piece & celebration scenes (every player jogs from livePos!)
  const renderScene=(scn,f,hgNow,agNow)=>{
    const pR=Math.max(10,Math.min(12.2,pW*0.0132));
    const u=clampV(scn.t/scn.dur,0,1),half2=!!scn.half2;
    drawPitch(half2);
    const mm=String(f.m||0).padStart(2,'0');
    const fromOf=(id,fb)=>scn.fromPos.get(id)||fb;
    const drawSmoothNodes=(list,jogDur)=>{
      const ju=smooth(clampV(scn.t/Math.max(0.4,jogDur),0,1));
      const nodes=list.map(o=>{
        const fp=fromOf(o.id,[o.tx,o.ty]);
        const x=o.pinX!==undefined?o.pinX:lerp(fp[0],o.tx,ju);
        const y=o.pinY!==undefined?o.pinY:lerp(fp[1],o.ty,ju);
        livePos.set(o.id,[x,y]);
        return{id:o.id,x,y,sd:o.sd,isGK:o.isGK,sn:o.sn,showLbl:o.showLbl,hasBall:o.hasBall,cardCol:o.cardCol};
      });
      separate(nodes);
      for(const nd of nodes)drawCMPlayer(sx(nd.x),sy(nd.y),pR,nd.sd,nd.isGK,shirtMap.get(String(nd.id)),nd.sn,allNames||nd.showLbl,nd.hasBall,nd.cardCol);
    };
    if(scn.type==='celeb'){
      // Scorer celebrates from EXACT shot spot; teammates jog over; OPPONENTS walk back to kickoff!
      const goRight=(scn.attSide===0&&!half2)||(scn.attSide===1&&half2);
      const tgtX=scn.celeb===2?(goRight?98.0:2.0):(goRight?87:13);
      const tgtY=scn.celeb===1?(scn.by<32?10:55):(scn.celeb===2?32.5:21);
      const endKo=u>0.70?smooth((u-0.70)/0.30):0; // smooth jog back to kickoff (ZERO snap!)
      const celebU=smooth(clampV(u/0.45,0,1));
      const sFrom=fromOf(scn.scorerId,[scn.bx,scn.by]);
      const scX=lerp(lerp(sFrom[0],tgtX,celebU),scn.koMap.get(scn.scorerId)?.[0]??50,endKo);
      const scY=lerp(lerp(sFrom[1],tgtY,celebU),scn.koMap.get(scn.scorerId)?.[1]??32.5,endKo);
      if(scn.celeb===1&&u>0.18&&u<0.75){ctx.strokeStyle='rgba(80,55,35,0.5)';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(sx(lerp(sFrom[0],tgtX,0.22)),sy(lerp(sFrom[1],tgtY,0.22)));ctx.lineTo(sx(scX),sy(scY));ctx.stroke()}
      const nodes=[];
      for(const sd of[0,1])(scn.teams[sd]||[]).forEach((id,idx)=>{
        const m=meta[id];if(!m)return;
        const fp=fromOf(id,[50,32.5]),ko=scn.koMap.get(id)||[sd===0?35:65,16+idx*3.5];
        let x,y;
        if(sd===scn.attSide&&id===scn.scorerId){x=scX;y=scY}
        else if(sd===scn.attSide&&m[1]!==1){
          const ang=(idx/9)*Math.PI*2,rad=scn.celeb===0?3.4:6.0;
          x=lerp(lerp(fp[0],tgtX+Math.cos(ang)*rad,celebU),ko[0],endKo);
          y=lerp(lerp(fp[1],tgtY+Math.sin(ang)*rad,celebU),ko[1],endKo);
        }else{
          // Opponents & GKs visibly slump/walk back toward their kickoff positions!
          x=lerp(fp[0],ko[0],smooth(clampV(u*0.95,0,1)));
          y=lerp(fp[1],ko[1],smooth(clampV(u*0.95,0,1)));
        }
        livePos.set(id,[x,y]);
        nodes.push({id,x,y,sd,isGK:m[1]===1,sn:m[3],showLbl:(id===scn.scorerId),hasBall:false,cardCol:null});
      });
      separate(nodes);
      for(const nd of nodes)drawCMPlayer(sx(nd.x),sy(nd.y),pR,nd.sd,nd.isGK,shirtMap.get(String(nd.id)),nd.sn,allNames||nd.showLbl,false,null);
      drawOfficial(50,32.5,'H');
      drawBall(endKo>0.2?50:(goRight?99.2:0.8),32.5,0);
      const lbl=scn.celeb===2?`GOAL! ${scn.scorerShort} RUNS TO THE FANS!`:scn.celeb===1?`GOAL! ${scn.scorerShort} KNEE SLIDE!`:`GOAL! ${scn.scorerShort} · CELEBRATION!`;
      drawClockHud(mm,'00',hgNow,agNow,endKo>0.35?'Resetting for Kick-Off…':lbl,true);
      return;
    }
    if(scn.type==='halftime'){
      const p=smooth(u),nodes=[];
      for(const sd of[0,1])(scn.teams[sd]||[]).slice(0,11).forEach((id,k)=>{
        const m=meta[id];if(!m)return;const fp=fromOf(id,[sd===0?38:62,18+k*3]);
        nodes.push({id,tx:50,ty:64.5,sd,isGK:m[1]===1,sn:m[3],showLbl:false,hasBall:false,cardCol:null,pinX:lerp(fp[0],50,p),pinY:lerp(fp[1],64.5,p)});
      });
      drawSmoothNodes(nodes,scn.dur);
      drawClockHud('45','00',hgNow,agNow,'HALF TIME · Swapping Ends',false);
      return;
    }
    if(scn.type==='red'||scn.type==='sub'){
      const list=[];
      for(const sd of[0,1])(scn.teams[sd]||[]).slice(0,11).forEach((id,k)=>{
        const m=meta[id];if(!m)return;const fp=fromOf(id,[sd===0?32+(k%3)*8:68-(k%3)*8,14+k*4]);
        const isOut=(sd===scn.side&&shortN(scn.outName)===m[3]);
        list.push({id,tx:isOut?50:fp[0],ty:isOut?65.2:fp[1],sd,isGK:m[1]===1,sn:m[3],showLbl:isOut,hasBall:false,cardCol:(scn.type==='red'&&isOut)?'#ef4444':null});
      });
      drawSmoothNodes(list,scn.dur*0.9);
      if(scn.type==='sub'){const p=smooth(u);drawCMPlayer(sx(lerp(53,48,p)),sy(lerp(65.2,40,p)),pR,scn.side,false,14,shortN(scn.inName),true,false,null)}
      else{drawOfficial(54,35,'H');ctx.fillStyle='#ef4444';ctx.fillRect(sx(54)+6,sy(35)-15,9,12)}
      drawClockHud(mm,'00',hgNow,agNow,scn.txt,false);
      return;
    }
    if(scn.type==='penalty'){
      const goRight=(scn.attSide===0&&!half2)||(scn.attSide===1&&half2);
      const spotX=goRight?89:11,goalX=goRight?99.2:0.8,lineX=goRight?97.6:2.4,boxEdge=goRight?80.2:19.8;
      const runStart=goRight?83.0:17.0,tShot=3.4,tArr=4.0;
      const tkrX=scn.t<2.1?lerp(fromOf(scn.takerId,[runStart,32.5])[0],runStart,smooth(scn.t/2.1)):scn.t<tShot?lerp(runStart,spotX+(goRight?-0.5:0.5),smooth((scn.t-2.1)/(tShot-2.1))):spotX+(goRight?-3:3);
      const tgtY=scn.isGoal?35.4:(scn.saved?33.8:26.8);
      const gkY=scn.t<tShot?32.5+Math.sin(scn.t*5.5)*1.7:lerp(32.5,scn.saved?tgtY:(scn.isGoal?30.1:31.5),clampV((scn.t-tShot)/0.55,0,1));
      const list=[];let outIdx=0;
      for(const sd of[0,1])(scn.teams[sd]||[]).forEach(id=>{
        const m=meta[id];if(!m)return;
        if(sd===scn.defSide&&m[1]===1){list.push({id,tx:lineX,ty:gkY,pinX:lineX,pinY:gkY,sd,isGK:true,sn:m[3],showLbl:false,hasBall:false});return}
        if(id===scn.takerId){list.push({id,tx:tkrX,ty:32.5,pinX:tkrX,pinY:32.5,sd,isGK:false,sn:m[3],showLbl:true,hasBall:scn.t<tShot});return}
        const xW=boxEdge+(goRight?-2.2-(outIdx%3)*2.5:2.2+(outIdx%3)*2.5),yW=12+((outIdx*7.1)%41);outIdx++;
        list.push({id,tx:xW,ty:yW,sd,isGK:m[1]===1,sn:m[3],showLbl:false,hasBall:false});
      });
      drawSmoothNodes(list,1.9);
      drawOfficial(boxEdge+(goRight?-7:7),22,'H');
      let bX=spotX,bY=32.5,bZ=0;
      if(scn.t>=tShot){const bp=clampV((scn.t-tShot)/(tArr-tShot),0,1);bX=lerp(spotX,scn.saved?lineX:goalX,bp);bY=lerp(32.5,tgtY,bp);bZ=Math.sin(bp*Math.PI)*0.9}
      drawBall(bX,bY,bZ);
      drawClockHud(mm,'00',hgNow,agNow,scn.t<tShot?'PENALTY · Players waiting outside the box…':scn.txt,scn.isGoal&&scn.t>=tArr);
      return;
    }
    if(scn.type==='fk'){
      const goRight=(scn.attSide===0&&!half2)||(scn.attSide===1&&half2);
      const goalX=goRight?99.2:0.8,dist=Math.hypot(goalX-scn.bx,32.5-scn.by)||1;
      const ux=(goalX-scn.bx)/dist,uy=(32.5-scn.by)/dist,pxW=-uy,pyW=ux;
      const tShot=2.4,tArr=3.2;let wallCnt=0;const list=[];
      for(const sd of[0,1])(scn.teams[sd]||[]).forEach((id,idx)=>{
        const m=meta[id];if(!m)return;
        if(sd===scn.defSide&&m[1]===1){list.push({id,tx:goRight?97.6:2.4,ty:32.5,sd,isGK:true,sn:m[3],showLbl:false,hasBall:false});return}
        if(id===scn.takerId){const b=lerp(3.4,0.4,clampV((scn.t-1.4)/1.0,0,1));list.push({id,tx:scn.bx-ux*b,ty:scn.by-uy*b,sd,isGK:false,sn:m[3],showLbl:true,hasBall:scn.t<tShot});return}
        if(sd===scn.defSide&&wallCnt<4){const off=(wallCnt-1.5)*2.1;wallCnt++;list.push({id,tx:scn.bx+ux*9.2+pxW*off,ty:scn.by+uy*9.2+pyW*off,sd,isGK:false,sn:m[3],showLbl:false,hasBall:false});return}
        list.push({id,tx:(goRight?86:14)+(idx%3)*(goRight?-4:4),ty:18+((idx*8.5)%30),sd,isGK:m[1]===1,sn:m[3],showLbl:false,hasBall:false});
      });
      drawSmoothNodes(list,1.6);
      let bX=scn.bx,bY=scn.by,bZ=0;
      if(scn.t>=tShot){const bp=clampV((scn.t-tShot)/(tArr-tShot),0,1);bX=lerp(scn.bx,goalX,bp);bY=lerp(scn.by,scn.isGoal?30.2:35.0,bp)+Math.sin(bp*Math.PI)*1.8;bZ=Math.sin(bp*Math.PI)*2.4}
      drawBall(bX,bY,bZ);
      drawClockHud(mm,'00',hgNow,agNow,scn.t<tShot?'FREE KICK · Wall 9.15m':scn.txt,scn.isGoal&&scn.t>=tArr);
      return;
    }
    if(scn.type==='corner'){
      const goRight=scn.cx>50,tKick=1.9,tArr=3.2,boxX=goRight?92:8,boxY=32.5,list=[];
      for(const sd of[0,1])(scn.teams[sd]||[]).forEach((id,idx)=>{
        const m=meta[id];if(!m)return;
        if(sd===scn.defSide&&m[1]===1){list.push({id,tx:goRight?97.6:2.4,ty:32.5,sd,isGK:true,sn:m[3],showLbl:false,hasBall:false});return}
        if(id===scn.takerId){list.push({id,tx:scn.cx+(goRight?0.6:-0.6),ty:scn.cy+(scn.cy<32?-0.6:0.6),sd,isGK:false,sn:m[3],showLbl:true,hasBall:scn.t<tKick});return}
        list.push({id,tx:boxX+(goRight?-1.8:1.8)*((idx%3)+0.5),ty:20+((idx*6.8)%25),sd,isGK:m[1]===1,sn:m[3],showLbl:false,hasBall:false});
      });
      drawSmoothNodes(list,1.6);
      let bX=scn.cx,bY=scn.cy,bZ=0;
      if(scn.t>=tKick&&scn.t<tArr){const bp=(scn.t-tKick)/(tArr-tKick);bX=lerp(scn.cx,boxX,bp);bY=lerp(scn.cy,boxY,bp);bZ=Math.sin(bp*Math.PI)*3.6}
      else if(scn.t>=tArr){const bp=clampV((scn.t-tArr)/0.6,0,1);bX=lerp(boxX,goRight?99.2:0.8,bp);bY=lerp(boxY,scn.isGoal?33.2:29.5,bp);bZ=Math.sin(bp*Math.PI)*1.1}
      drawBall(bX,bY,bZ);
      drawClockHud(mm,'00',hgNow,agNow,scn.t<tKick?'CORNER · Players in the box…':scn.txt,scn.isGoal&&scn.t>=tArr+0.5);
    }
  };
  const renderAt=tNow=>{
    if(inIntro){renderIntro();return}
    const clamped=clampV(tNow,0,totalT-0.001);
    const i=findIdx(clamped);curIdx=i;
    const f=rep[i],fn=i<n-1?rep[i+1]:f;
    const dur=durs[i],el=clamped-starts[i],u=clampV(el/dur,0,1);
    const half2=(f.m>=45),fx=x=>half2?100-x:x,fy=y=>half2?65-y:y;
    const scNow=scores[i]||[0,0];
    if(scene){renderScene(scene,f,scNow[0],scNow[1]);return}
    const tx=f.txt||'',isGoal=tx.includes('GOAL!');
    const isReset=fn!==f&&Math.hypot(fn.bx-f.bx,fn.by-f.by)>35&&fn.bx===50&&fn.by===32.5;
    const ex0=(typeof f.ex==='number')?f.ex:(isReset?f.bx:fn.bx);
    const ey0=(typeof f.ey==='number')?f.ey:(isReset?f.by:fn.by);
    const bx0=fx(f.bx),by0=fy(f.by),ex=fx(ex0),ey=fy(ey0);
    const dist=Math.hypot(ex-bx0,ey-by0);
    const isShot=/shot|GOAL!|PENALTY!|FREE KICK!/i.test(tx)&&!/CORNER!/i.test(tx);
    const isDrib=/dribbled|carried ball/i.test(tx);
    const isAir=f.bm==='lofted'||f.bm==='header'||/CROSS!|CORNER!/i.test(tx);
    let fDur;
    if(isShot)fDur=clampV(dist/30,0.38,0.92);
    else if(isDrib)fDur=Math.max(0.85,dur*0.88);
    else if(isAir)fDur=clampV(dist/clampV(f.bv||16.5,12,22),0.65,Math.min(dur*0.88,2.4));
    else fDur=clampV(dist/clampV(f.bv||20,14,27),0.42,Math.min(dur*0.84,2.0));
    const pRaw=clampV(el/fDur,0,1);
    // Rhythmic CM 03/04 kick-ahead dribbling touches!
    const dribTouch=isDrib&&dist>4&&pRaw<0.95?(Math.abs(Math.sin(pRaw*Math.PI*3.0))*0.09):0;
    const pBall=(isShot||isAir)?pRaw:clampV((1-Math.pow(1-pRaw,1.32))+dribTouch,0,1);
    const bxW=bx0+(ex-bx0)*pBall,byW=by0+(ey-by0)*pBall;
    const bz=(isAir||isShot)?Math.sin(pRaw*Math.PI)*(isAir?clampV(f.bz||dist*0.095,1.8,5.0):Math.min(1.5,dist*0.05)):0;
    drawPitch(half2);
    // Crisp pass/shot vector line (subtle CM-clean style)
    if(dist>3&&dist<65&&pRaw<0.92){
      ctx.save();ctx.strokeStyle=isShot?'rgba(255,255,255,0.72)':'rgba(250,204,21,0.32)';
      ctx.lineWidth=isShot?2.2:1.5;if(isAir)ctx.setLineDash([5,5]);
      ctx.beginPath();ctx.moveTo(sx(bx0),sy(by0));ctx.lineTo(sx(bxW),sy(byW));ctx.stroke();ctx.restore();
    }
    const ps0=psCarry[i],ps1=psCarry[Math.min(n-1,i+1)],nodes=[];
    if(ps0){
      const nextMap=new Map();
      if(!isReset&&ps1){for(let k=0;k<ps1.length;k+=3)nextMap.set(ps1[k],[ps1[k+1],ps1[k+2]])}
      const cShort=shortN(f.c),pR=Math.max(10,Math.min(12.2,pW*0.0132));
      for(let k=0;k<ps0.length;k+=3){
        const pid=ps0[k],m=meta[pid];if(!m)continue;
        let px=ps0[k+1],py=ps0[k+2];
        const np=nextMap.get(pid);
        if(np&&Math.hypot(np[0]-px,np[1]-py)<34){px=lerp(px,np[0],smooth(u));py=lerp(py,np[1],smooth(u))}
        let wx=fx(px),wy=fy(py);
        // Subtle continuous off-ball athletic life (nobody freezes like a statue!)
        const isCar=(m[0]===f.s&&m[3]===cShort&&pRaw<0.75);
        if(m[1]!==1&&!isCar){
          const ph=k*0.539+animClock*1.7;
          wx=clampV(wx+Math.sin(ph)*0.42+(bxW-wx)*0.025,2,98);
          wy=clampV(wy+Math.cos(ph*0.9)*0.38+(byW-wy)*0.02,2,63);
        }
        livePos.set(pid,[wx,wy]);
        nodes.push({id:pid,x:wx,y:wy,sd:m[0],isGK:m[1]===1,sn:m[3]||'',isCar});
      }
      separate(nodes);
      // Iconic CM 03/04 touchline linesmen ('A') tracking each team's offside line!
      const [hOff,aOff]=getOffLines(nodes,half2);
      drawOfficial(hOff,-1.7,'A');
      drawOfficial(aOff,66.7,'A');
      drawOfficial(clampV(50+(bxW-50)*0.55,14,86),clampV(32.5+(byW-32.5)*0.45+9,12,53),'H');
      for(const nd of nodes)drawCMPlayer(sx(nd.x),sy(nd.y),pR,nd.sd,nd.isGK,shirtMap.get(String(nd.id)),nd.sn,allNames||nd.isCar,nd.isCar,null);
    }
    drawBall(bxW,byW,bz);
    // Smooth continuous match clock mm:ss
    const dispT=((typeof f.t==='number')?f.t:starts[i])+el;
    const mm=String(Math.floor(dispT/60)).padStart(2,'0'),ss=String(Math.floor(dispT%60)).padStart(2,'0');
    const isBan=/GOAL!|PENALTY!|FREE KICK!|CORNER!|OFFSIDE|saved|BLOCKED!|TACKLE!|FOUL|REBOUND!|DEFLECTION!|intercepted/i.test(tx);
    drawClockHud(mm,ss,scNow[0],scNow[1],isBan?tx:null,isGoal&&pRaw>=0.9);
    if(info)info.textContent=`${mm}:${ss} · ${scNow[0]}-${scNow[1]} · ${f.s===0?H.name:A.name} · ${f.c} · ${isShot?'shot':isAir?'cross/air':isDrib?'dribble':'pass'}`;
    if(sc)sc.value=String(i);
    if(log&&i!==lastLogIdx){lastLogIdx=i;const l0=Math.max(0,i-11);log.innerHTML=rep.slice(l0,i+1).reverse().map(x=>`<div style="padding:2px 0;border-bottom:1px dashed var(--line)"><b>${x.m}'</b> ${esc(x.txt||x.c)}</div>`).join('')}
  };
  const step=ts=>{
    if(!window._repPlaying)return;
    if(!lastTs)lastTs=ts;
    const dSec=Math.min(0.1,(ts-lastTs)/1000);lastTs=ts;animClock+=dSec;
    if(inIntro){introT+=dSec;if(introT>=totalIntroT){inIntro=false;renderAt(simTime)}else renderIntro();window._repRaf=requestAnimationFrame(step);return}
    if(scene){scene.t+=dSec;if(scene.t>=scene.dur){scene=null;simTime+=0.05}renderAt(simTime);window._repRaf=requestAnimationFrame(step);return}
    const i=findIdx(clampV(simTime,0,totalT-0.01)),f=rep[i],half2=(f.m>=45),tx=f.txt||'',el=simTime-starts[i];
    // Halftime walk-off & side swap
    if(htIdx>0&&!htShown&&i>=htIdx){htShown=true;scene={type:'halftime',t:0,dur:3.5,half2:false,teams:[homeIds,awayIds],fromPos:cloneLive()};renderAt(simTime);window._repRaf=requestAnimationFrame(step);return}
    // Red card / substitution scenes (smooth jog from livePos!)
    if(f.m!==lastEvMin){
      lastEvMin=f.m;const list=evByMin.get(f.m);
      if(list&&list.length){const e=list[0],ek=`ev|${e.type}|${e.minute}|${e.player||e.player_out}`;if(!seenEvs.has(ek)){seenEvs.add(ek);const side=e.team===A.name?1:0;
        if(e.type==='red_card'||e.type==='second_yellow'){scene={type:'red',t:0,dur:4.2,side,outName:e.player,txt:`RED CARD! ${e.player} walks off`,teams:[homeIds,awayIds],fromPos:cloneLive()};renderAt(simTime);window._repRaf=requestAnimationFrame(step);return}
        if(e.type==='sub'){scene={type:'sub',t:0,dur:3.6,side,outName:e.player_out,inName:e.player_in,txt:`SUB (${e.team}): ${e.player_out} → ${e.player_in}`,teams:[homeIds,awayIds],fromPos:cloneLive()};renderAt(simTime);window._repRaf=requestAnimationFrame(step);return}
      }}
    }
    // Trigger set pieces smoothly BEFORE kick, and trigger GOAL celebration ONLY AFTER ball hits net!
    const skey=i+'|'+tx.slice(0,22);
    const findId=(side,sn)=>{for(const id of(side===0?homeIds:awayIds))if(meta[id]&&meta[id][3]===sn)return id;return(side===0?homeIds:awayIds)[0]};
    const cShort=shortN(f.c);
    if(!seenEvs.has(skey)){
      if(tx.includes('PENALTY!')){seenEvs.add(skey);scene={type:'penalty',t:0,dur:tx.includes('GOAL!')?6.8:5.8,attSide:f.s,defSide:1-f.s,half2,isGoal:tx.includes('GOAL!'),saved:tx.includes('saved'),takerId:findId(f.s,cShort),txt:tx,teams:[homeIds,awayIds],fromPos:cloneLive()};renderAt(simTime);window._repRaf=requestAnimationFrame(step);return}
      if(tx.includes('FREE KICK!')&&!tx.includes('missed')){seenEvs.add(skey);scene={type:'fk',t:0,dur:tx.includes('GOAL!')?6.4:5.4,attSide:f.s,defSide:1-f.s,half2,isGoal:tx.includes('GOAL!'),saved:tx.includes('saved'),bx:half2?100-f.bx:f.bx,by:half2?65-f.by:f.by,takerId:findId(f.s,cShort),txt:tx,teams:[homeIds,awayIds],fromPos:cloneLive()};renderAt(simTime);window._repRaf=requestAnimationFrame(step);return}
      if(tx.includes('CORNER!')){seenEvs.add(skey);const fy=half2?65-f.by:f.by,fx=half2?100-f.bx:f.bx;scene={type:'corner',t:0,dur:tx.includes('GOAL!')?6.4:5.4,attSide:f.s,defSide:1-f.s,half2,isGoal:tx.includes('GOAL!'),saved:tx.includes('saved'),cx:fx>50?98:2,cy:fy<32.5?2:63,takerId:findId(f.s,cShort),txt:tx,teams:[homeIds,awayIds],fromPos:cloneLive()};renderAt(simTime);window._repRaf=requestAnimationFrame(step);return}
    }
    // Play full shot into net FIRST, THEN celebrate from livePos -> jog back to kickoff!
    if(tx.includes('GOAL!')&&!shotDone.has(i)&&el>=Math.min(durs[i]*0.9,1.2)){
      shotDone.add(i);
      const koMap=new Map(),nxtPs=psCarry[Math.min(n-1,i+1)];
      if(nxtPs)for(let k=0;k<nxtPs.length;k+=3)koMap.set(nxtPs[k],[half2?100-nxtPs[k+1]:nxtPs[k+1],half2?65-nxtPs[k+2]:nxtPs[k+2]]);
      const isBig=f.m>=80||Math.hypot((f.ex??f.bx)-f.bx,(f.ey??f.by)-f.by)>20;
      scene={type:'celeb',t:0,dur:5.4,attSide:f.s,half2,celeb:isBig?2:(i%2===0?0:1),scorerId:findId(f.s,cShort),scorerShort:cShort,bx:half2?100-f.bx:f.bx,by:half2?65-f.by:f.by,txt:tx,teams:[homeIds,awayIds],fromPos:cloneLive(),koMap};
      renderAt(simTime);window._repRaf=requestAnimationFrame(step);return;
    }
    simTime+=dSec*speed;
    if(hlMode&&hiRanges.length){const inHi=hiRanges.some(([a,b])=>i>=a&&i<=b);if(!inHi){const nxt=hiRanges.find(([a])=>a>i);if(nxt)simTime=starts[nxt[0]]}}
    if(simTime>=totalT-0.01){simTime=totalT-0.01;renderAt(simTime);stopRep();if(pb)pb.textContent='Play';return}
    renderAt(simTime);
    window._repRaf=requestAnimationFrame(step);
  };
  renderAt(0);
  if(pb)pb.onclick=()=>{if(window._repPlaying){stopRep();pb.textContent='Play'}else{if(simTime>=totalT-0.5){simTime=0;inIntro=true;introT=0;htShown=false;seenEvs.clear();shotDone.clear()}window._repPlaying=true;lastTs=0;pb.textContent='Pause';window._repRaf=requestAnimationFrame(step)}};
  if(sp)sp.onchange=()=>{speed=+sp.value||8};
  if(sc)sc.oninput=()=>{scene=null;inIntro=false;stopRep();if(pb)pb.textContent='Play';const kk=clampV(+sc.value||0,0,n-1);simTime=starts[kk];seedLive(psCarry[kk],rep[kk].m>=45);renderAt(simTime)};
  det.ontoggle=()=>{if(!det.open){stopRep();if(pb)pb.textContent='Play'}};
  const dlg=document.getElementById('mdlg');if(dlg)dlg.addEventListener('close',stopRep,{once:true});
}
function renderHeatSvg(heat,H,A,mySide){
  if(!heat||!heat.g||!heat.p)return'';
  const W=540,Hgt=351,cw=W/6,ch=Hgt/4,flip=(mySide===1);
  const grid=flip?heat.g.map((_,i)=>{const gx=5-(i%6),gy=3-Math.floor(i/6);return heat.g[gy*6+gx]}):heat.g;
  const tot=grid.reduce((a,b)=>a+b,0)||1,mx=Math.max(1,...grid);
  let cells='';
  for(let gy=0;gy<4;gy++)for(let gx=0;gx<6;gx++){
    const v=grid[gy*6+gx],op=(0.06+(v/mx)*0.58).toFixed(2),pct=Math.round(v/tot*100);
    cells+=`<rect x="${(gx*cw).toFixed(1)}" y="${(gy*ch).toFixed(1)}" width="${cw.toFixed(1)}" height="${ch.toFixed(1)}" fill="#facc15" fill-opacity="${op}" stroke="#ffffff22" data-tip="Ball time here: <b>${pct}%</b>"/>`;
  }
  const pMap=heat.p[mySide]||{},pTot=Object.values(pMap).reduce((s,a)=>s+a[0],0)||1;
  const lbls={GK:'GK',DC:'DC',FB:'FB/WB',DM:'DM',MC:'MC',AMC:'AMC',WM:'ML/R',WING:'AML/R',ST:'ST'};
  const dots=Object.entries(pMap).map(([k,a])=>{
    const cx=(a[1]/100)*W,cy=(a[2]/65)*Hgt,pct=(a[0]/pTot*100).toFixed(1),r=Math.max(11,Math.min(22,9+Math.sqrt(a[0]/pTot)*26));
    const tip=`<b>${lbls[k]||k}</b><br>Touch share: <b>${pct}%</b> (${a[0]} actions)<br>Avg pos: (${a[1]}m, ${a[2]}m)`;
    return`<g data-tip="${esc(tip)}"><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="#d0102f" fill-opacity="0.90" stroke="#fff" stroke-width="1.8"/><text x="${cx.toFixed(1)}" y="${(cy+3.5).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#fff">${lbls[k]||k}</text></g>`;
  }).join('');
  const myN=esc(mySide===1?A.name:H.name);
  return`<h3>Ball Heatmap &amp; Avg Position Touches (${myN} attacks →)</h3><svg viewBox="0 0 ${W} ${Hgt}" style="width:100%;max-width:560px;height:auto;display:block;margin:auto;background:var(--grass);border:2px solid #e6b800;border-radius:6px">${cells}<rect x="4" y="4" width="${W-8}" height="${Hgt-8}" fill="none" stroke="#ffffff66" stroke-width="1.5"/><line x1="${W/2}" y1="4" x2="${W/2}" y2="${Hgt-4}" stroke="#ffffff66" stroke-width="1.5"/><circle cx="${W/2}" cy="${Hgt/2}" r="42" fill="none" stroke="#ffffff66" stroke-width="1.5"/><rect x="4" y="${(12.4/65*Hgt).toFixed(1)}" width="${(16.5/100*W-4).toFixed(1)}" height="${(40.2/65*Hgt).toFixed(1)}" fill="none" stroke="#ffffff66" stroke-width="1.5"/><rect x="${(83.5/100*W).toFixed(1)}" y="${(12.4/65*Hgt).toFixed(1)}" width="${(16.5/100*W-4).toFixed(1)}" height="${(40.2/65*Hgt).toFixed(1)}" fill="none" stroke="#ffffff66" stroke-width="1.5"/>${dots}</svg><p class="mute" style="margin:4px 0 0;font-size:12px;text-align:center">Yellow heat = ball zone share · Red circles = ${myN} average touch spot per role (hover for exact %).</p>`;
}
function runWeekPreamble(w){
  const isBreak=L.fx.length>=50&&INT_BREAKS.has(w);
  if(isBreak){
    for(const t of L.teams){
      if((t.div||1)!==1)continue;
      const _om=+(t.momentum||0);t.momentum=_om*0.75;(t.momHist=t.momHist||[]).push({label:'W'+(w+1)+' Break',opp:'-',score:'Rest',oldM:+_om.toFixed(2),newM:+t.momentum.toFixed(2),delta:+(t.momentum-_om).toFixed(2),matchAdd:0,reason:'Intl break 25% decay'});
      for(const p of t.squad){p.form=(p.form||0)*0.75;p.inj=Math.max(0,(p.inj||0)-1);p.strain=Math.round((p.strain||0)*0.55)}
    }
  }
  runTrainingInjuries(w,isBreak);
  return isBreak;
}
function playWeek(w,opts={}){
  if(!L||w<0||w>=L.fx.length)return;
  const hw=L.halfEndW!==undefined?L.halfEndW:23;
  if(!L.winterDone&&w>hw)return;
  L.weekDone=L.weekDone||{};
  if(L.weekDone[w])return;
  const isBreak=opts.skipPreamble?(L.fx.length>=50&&INT_BREAKS.has(w)):runWeekPreamble(w);
  if(!isBreak&&!opts.cupDone)runCupForWeek(w);
  const champSet1=new Set(),lowSet=computeLowStakesSet(w,1,champSet1),curTb=standings(1),topSet=new Set(curTb.slice(0,5).map(x=>x.i)),midSet=new Set(curTb.slice(5,Math.max(5,curTb.length-4)).map(x=>x.i)),done=[];
  const ranks1=new Map(),lead1=curTb.length?curTb[0].Pts:0;curTb.forEach((r,idx)=>ranks1.set(r.i,{pos:idx+1,pts:r.Pts,leadPts:lead1}));
  for(const[h,a]of L.fx[w]){const k=`${w}-${h}-${a}`;if(L.results[k])continue;
    const _pm=(window._pfMeta&&window._pfMeta.get(k))||null;
    const restH=_pm?_pm.restH:pickLeagueRest(L.teams[h],h,champSet1.has(h),lowSet.has(h)),restA=_pm?_pm.restA:pickLeagueRest(L.teams[a],a,champSet1.has(a),lowSet.has(a));
    matchPrep(L.teams[h],h,'league',{rest:restH});matchPrep(L.teams[a],a,'league',{rest:restA});
    const dk=_pm?_pm.dk:derbyOf(h,a),mult=_pm?_pm.mult:(dk==='big'?SIM.derbyBigMult:dk==='small'?SIM.derbySmallMult:1);
    const h2hInfo=_pm?_pm.h2hInfo:getH2HInfo(h,a);
    const attInfo=_pm?_pm.attInfo:computeAttendance(h,a,'league',{week:w,derby:dk,topSet,midSet,lowSet,champLocked:champSet1,ranks:ranks1});
    L.att=L.att||{};L.att[k]=attInfo;recordLeagueAtt(h,attInfo);
    const mdCash=+(attInfo.att*(L.teams[h].div===2?0.000009:0.000020)).toFixed(2);L.teams[h].matchdayRev=+((L.teams[h].matchdayRev||0)+mdCash).toFixed(2);L.teams[h].budget=+((L.teams[h].budget||0)+mdCash).toFixed(2);
    const r=(window._pfRes&&window._pfRes.has(k))?window._pfRes.get(k):runMatchSim(h,a,dk,{comp:'league',curse:h2hInfo,lowStakes:[lowSet.has(h),lowSet.has(a)],crowdAdj:attInfo.crowdAdj,rest:[restH,restA],recordReplay:(h===L.me||a===L.me)});L.results[k]=[r.home_goals,r.away_goals];L.events[k]=r.events;if(r.replay)saveMemReplay(k,r.replay);if(r.highlightReels)saveMemHighlights(k,r.highlightReels);
    const lgWin=r.home_goals>r.away_goals?h:(r.away_goals>r.home_goals?a:null);
    const curseBroken=!!(h2hInfo.cursed!==null&&lgWin===h2hInfo.cursed);
    L.gk=L.gk||{};L.gk[k]=[L.teams[h].lineup.find(l=>l.at==='GK')?.n,L.teams[a].lineup.find(l=>l.at==='GK')?.n];
    L.snap=L.snap||{};L.snap[k]={derby:dk,mult,att:attInfo,ext2d:packExt2D(r.extStats),h2hSeq:L.h2hSeq||0,curse:h2hInfo.cursed!==null?{cursed:h2hInfo.cursed,streak:h2hInfo.streak,curseType:h2hInfo.curseType,broken:curseBroken}:null,motm:r.motm,stats:r.stats,statsBase:r.statsBase,pen:r.pen,timeline:r.timeline,sides:[h,a].map((ti,si)=>{const T=L.teams[ti];
      const ents=(r.played&&r.played[si]&&r.played[si].entries)||[];
      const fullLu=T.xi.map((p,idx)=>({id:'f'+idx,n:p.n,r:p.r,p:p.p,at:p.at,src:{r:p.r,p:p.p,form:0},sec:sectorOf(p.at,T.form)}));
      const fullSec=sectors({...T,momentum:0,lineup:fullLu},ti===h,dk);
      return{lineup:T.lineup.map(l=>{const pe=ents.find(e=>e.id===l.id);return{n:l.n,at:l.at,r:l.r,eff:+effOf(l).toFixed(1),oop:!l.p.includes(l.at),yth:l.n==='Youth Player',form:+(l.src.form||0).toFixed(1),fat:+(l.src.fatigue||0).toFixed(1),pts:pe?pe.pts:null}}),
        missing:T.missing||[],
        fullSec}})};
    {const _pd=r.extStats?packP2D(r.played):null;if(_pd){saveMemP2D(k,_pd);if(h===L.me||a===L.me)L.snap[k].p2d=_pd;}}
    applyForm(h,a,r,mult);recordMatchCareer(h,a,r,'league','W'+(w+1));applyMomentum(h,a,r,mult,dk,h2hInfo,'W'+(w+1));recordH2H(h,a,[r.home_goals,r.away_goals],'league','Week '+(w+1),false,null,k);applyDiscipline(h,a,r);updateMatchStrain(h,a,r,false);done.push([h,a,k,r.home_goals-r.away_goals,dk])}
  /* after the week's matches: each coach banks a game score, their rating becomes the running average */
  for(const[h,a,k,gd,dk]of done){
    const hs=gameScore(L.teams[h].coach,gd,dk),as=gameScore(L.teams[a].coach,-gd,dk);
    L.coachScores[k]=[hs,as];L.teams[h].coach.scores.push(hs);L.teams[a].coach.scores.push(as);
    for(const[ti,oi,mgd,isHome]of[[h,a,gd,true],[a,h,-gd,false]]){
      const T=L.teams[ti],O=L.teams[oi],c=T.coach;if(!c)continue;
      const oDiff=(O.expectedPos||9)-(T.expectedPos||9);
      let dr;
      if(mgd>0)dr=oDiff<=-4?3.0:oDiff>=6?1.3:1.8;
      else if(mgd===0)dr=oDiff<=-4?1.0:(oDiff>=5&&isHome)?-0.9:0.2;
      else dr=(oDiff<=-6&&!isHome)?-0.3:oDiff<=-4?-0.7:oDiff>=4?-2.8:-1.6;
      if(dk==='big')dr+=mgd>0?5:mgd<0?-5:0;
      else if(dk==='small')dr+=mgd>0?2.5:mgd<0?-2.5:0;
      const badLoss=(mgd<=-3&&oDiff>=-3)||(mgd<=-5&&isHome)||(mgd<0&&isHome&&oDiff>=4);
      if(badLoss){
        dr-=4.5;
        c.matchFireBonus=Math.max(c.matchFireBonus||0,mgd<=-4?0.35:0.22);
        const g=L.results[k];c._lastTrigger=`Lost ${g[0]}-${g[1]} vs ${O.name} (Week ${w+1})`;
      }
      if(ti!==L.me&&mgd<0&&hasTrait(T,'impatient')&&oDiff>=-3)dr-=1.2;
      c.boardRel=clamp((c.boardRel!==undefined?c.boardRel:75)+dr,0,100);
    }
  }
  const tbl1=standings(1),tbl2=L.hasD2?standings(2):[];
  for(let ti=0;ti<L.teams.length;ti++){
    const T=L.teams[ti],c=T.coach;if(!c)continue;
    const tbl=(T.div||1)===2?tbl2:tbl1;
    const pos=tbl.findIndex(x=>x.i===ti)+1,exp=T.expectedPos||pos,gap=pos-exp;
    const isImp=(ti!==L.me&&hasTrait(T,'impatient')),fireCut=isImp?56:50;
    if(gap>=2)c.boardRel=clamp((c.boardRel||75)-Math.min(2.5,gap*(isImp?0.45:0.35)),0,100);
    else if(gap<=0)c.boardRel=clamp((c.boardRel||75)+Math.min(1.8,0.3+Math.max(0,-gap)*0.35),0,100);
    const hasBadTrigger=(c.matchFireBonus||0)>0&&!!c._lastTrigger;
    const canFireRun=(w>=3&&gap>=2&&(c.boardRel||75)<fireCut);
    const canFireHumil=(hasBadTrigger&&(c.boardRel||75)<(gap<=0?fireCut-10:fireCut));
    if(ti!==L.me&&(canFireRun||canFireHumil)){
      const pFire=Math.min(0.88,((fireCut-c.boardRel)/fireCut)*0.25+(c.matchFireBonus||0)+(isImp?0.12:0));
      if(Math.random()<pFire){
        const why=hasBadTrigger?c._lastTrigger:`Poor league run (#${pos}, expected #${exp})`;
        c.firedBans=c.firedBans||{};c.firedBans[T.name]=L.year||1;
        c.history.push({year:L.year||1,season:L.season||leagueSeason,week:w+1,team:T.name,event:`Fired (Week ${w+1})`,detail:why});
        c.boardRel=75;c.matchFireBonus=0;c._lastTrigger='';c.scores=[];
        L.managerPool=L.managerPool||[];L.managerPool.push(c);
        const nm=hireBestAffordableMgr(ti,true);
        L.mgrEvents=L.mgrEvents||[];
        L.mgrEvents.push(`🔥 <b>Week ${w+1}</b> · <b>${esc(T.name)}</b> fired ${mBtn(c)} (${esc(why)}) → hired ${mBtn(nm)}`);
        continue;
      }
    }
    c.matchFireBonus=0;c._lastTrigger='';
    if(c.age>=65&&w<L.fx.length-2&&Math.random()<mgrRetirementProb(c,T,true)){
      c.retired=true;c.history.push({year:L.year||1,season:L.season||leagueSeason,week:w+1,team:T.name,event:`Retired (Week ${w+1})`,detail:`Stepped down at age ${c.age}`});
      L.mgrEvents=L.mgrEvents||[];
      if(ti===L.me){if(opts.auto){const nm=hireBestAffordableMgr(L.me,true);L.mgrEvents.push(`🏁 <b>Week ${w+1}</b> · ${mBtn(c)} retired from <b>${esc(T.name)}</b> → hired ${mBtn(nm)}`)}else{L._pendingMgrRetire=`${c.n} (${c.age}y) retired mid-season in Week ${w+1}!`;L.mgrEvents.push(`🏁 <b>Week ${w+1}</b> · ${mBtn(c)} retired from <b>${esc(T.name)}</b>`)}}
      else{const nm=hireBestAffordableMgr(ti,true);L.mgrEvents.push(`🏁 <b>Week ${w+1}</b> · ${mBtn(c)} retired from <b>${esc(T.name)}</b> → hired ${mBtn(nm)}`)}
    }
  }
  if(L.hasD2&&L.d2Fx&&L.d2Fx[w]&&L.d2Fx[w].length){
    L.d2Results=L.d2Results||{};L.d2Events=L.d2Events||{};L.d2Snap=L.d2Snap||{};L.d2Gk=L.d2Gk||{};L.d2Att=L.d2Att||{};L.d2CoachScores=L.d2CoachScores||{};
    const d2Tb=standings(2),champSet2=new Set(),d2Low=computeLowStakesSet(w,2,champSet2),d2Top=new Set(d2Tb.slice(0,6).map(x=>x.i)),d2Mid=new Set(d2Tb.slice(6,Math.max(6,d2Tb.length-4)).map(x=>x.i));
    const ranks2=new Map(),lead2=d2Tb.length?d2Tb[0].Pts:0;d2Tb.forEach((r,idx)=>ranks2.set(r.i,{pos:idx+1,pts:r.Pts,leadPts:lead2}));
    for(const[h,a]of L.d2Fx[w]){
      const k=`${w}-${h}-${a}`;if(L.d2Results[k])continue;
      const _pm=(window._pfMeta&&window._pfMeta.get(k))||null;
      const restH=_pm?_pm.restH:pickLeagueRest(L.teams[h],h,champSet2.has(h),d2Low.has(h)),restA=_pm?_pm.restA:pickLeagueRest(L.teams[a],a,champSet2.has(a),d2Low.has(a));
      matchPrep(L.teams[h],h,'league',{rest:restH});matchPrep(L.teams[a],a,'league',{rest:restA});
      const dk=_pm?_pm.dk:derbyOf(h,a),mult=_pm?_pm.mult:(dk==='big'?SIM.derbyBigMult:dk==='small'?SIM.derbySmallMult:1);
      const h2hInfo=_pm?_pm.h2hInfo:getH2HInfo(h,a),attInfo=_pm?_pm.attInfo:computeAttendance(h,a,'league',{week:w,derby:dk,topSet:d2Top,midSet:d2Mid,lowSet:d2Low,champLocked:champSet2,ranks:ranks2});
      L.d2Att[k]=attInfo;recordLeagueAtt(h,attInfo);
      const mdCash=+(attInfo.att*0.000009).toFixed(2);
      L.teams[h].matchdayRev=+((L.teams[h].matchdayRev||0)+mdCash).toFixed(2);L.teams[h].budget=+((L.teams[h].budget||0)+mdCash).toFixed(2);
      const r=(window._pfRes&&window._pfRes.has(k))?window._pfRes.get(k):runMatchSim(h,a,dk,{comp:'d2',curse:h2hInfo,crowdAdj:attInfo.crowdAdj,rest:[restH,restA],recordReplay:(h===L.me||a===L.me)});
      L.d2Results[k]=[r.home_goals,r.away_goals];L.d2Events[k]=r.events;if(r.replay)saveMemReplay(k,r.replay);if(r.highlightReels)saveMemHighlights(k,r.highlightReels);
      L.d2Gk[k]=[L.teams[h].lineup.find(l=>l.at==='GK')?.n,L.teams[a].lineup.find(l=>l.at==='GK')?.n];
      L.d2Snap[k]={derby:dk,mult,att:attInfo,motm:r.motm,stats:r.stats,statsBase:r.statsBase,pen:r.pen,timeline:r.timeline,ext2d:packExt2D(r.extStats),sides:[h,a].map((ti,si)=>{const T=L.teams[ti],ents=(r.played&&r.played[si]&&r.played[si].entries)||[];return{lineup:T.lineup.map(l=>{const pe=ents.find(e=>e.id===l.id);return{n:l.n,at:l.at,r:l.r,eff:+effOf(l).toFixed(1),pts:pe?pe.pts:null}}),missing:T.missing||[],fullSec:sectors(T,ti===h,dk)}})};
      {const _pd=r.extStats?packP2D(r.played):null;if(_pd){saveMemP2D(k,_pd);if(h===L.me||a===L.me)L.d2Snap[k].p2d=_pd;}}
      applyForm(h,a,r,mult);recordMatchCareer(h,a,r,'d2','W'+(w+1));applyMomentum(h,a,r,mult,dk,h2hInfo,'W'+(w+1)+' (2L)');recordH2H(h,a,[r.home_goals,r.away_goals],'d2','Week '+(w+1),false,null,k);applyDiscipline(h,a,r);updateMatchStrain(h,a,r,false);
      const gd=r.home_goals-r.away_goals;
      L.teams[h].coach.scores.push(gameScore(L.teams[h].coach,gd,dk));L.teams[a].coach.scores.push(gameScore(L.teams[a].coach,-gd,dk));
    }
  }
  if(L.hasD2&&w===L.lastD2W)seedD2Playoffs();
  if(L.hasD2&&w>=47)playD2PlayoffWeek(w);
  L.weekDone[w]=true;
  clearFatigue();
}
function renderMomChart(sn,H,A,gl,cd){
  const tl=sn&&sn.timeline;if(!tl||!tl.length)return'';
  const maxMin=tl[tl.length-1].min,W=520,Hgt=168,padL=26,padR=12,padT=24,padB=22,pw=W-padL-padR,ph=Hgt-padT-padB,midY=padT+ph/2;
  const pts=[{min:0,net:0,mm0:0,mm1:0,g0:0,g1:0},...tl.map(p=>({...p,net:+(p.mm0-p.mm1).toFixed(2)}))];
  const maxAbs=Math.max(6,...pts.map(p=>Math.abs(p.net)));
  const xOf=m=>padL+(m/maxMin)*pw,yOf=v=>midY-(v/maxAbs)*(ph/2-6);
  const line=pts.map(p=>`${xOf(p.min).toFixed(1)},${yOf(p.net).toFixed(1)}`).join(' ');
  const area=`${xOf(0).toFixed(1)},${midY.toFixed(1)} ${line} ${xOf(maxMin).toFixed(1)},${midY.toFixed(1)}`;
  const ticks=[0,15,30,45,60,75,90];if(maxMin>90)ticks.push(105,120);
  let grid=`<line x1="${padL}" y1="${midY.toFixed(1)}" x2="${padL+pw}" y2="${midY.toFixed(1)}" stroke="var(--line)" stroke-width="1"/>`;
  grid+=`<line x1="${xOf(45).toFixed(1)}" y1="${padT}" x2="${xOf(45).toFixed(1)}" y2="${padT+ph}" stroke="var(--line)" stroke-dasharray="3 3"/>`;
  if(maxMin>90)grid+=`<line x1="${xOf(90).toFixed(1)}" y1="${padT}" x2="${xOf(90).toFixed(1)}" y2="${padT+ph}" stroke="var(--line)" stroke-dasharray="3 3"/>`;
  for(const t of ticks)grid+=`<text x="${xOf(t).toFixed(1)}" y="${Hgt-6}" text-anchor="middle" font-size="10.5" fill="var(--mute)">${t}′</text>`;
  const dots=pts.slice(1).map(p=>{
    const tip=`<b>${p.min}′</b> (${p.g0}-${p.g1})<br>${esc(H.name)}: <b>${p.mm0>=0?'+':''}${p.mm0}</b><br>${esc(A.name)}: <b>${p.mm1>=0?'+':''}${p.mm1}</b>`;
    return`<circle cx="${xOf(p.min).toFixed(1)}" cy="${yOf(p.net).toFixed(1)}" r="2.6" fill="${p.net>=0?'#d0102f':'#2563eb'}"/><circle cx="${xOf(p.min).toFixed(1)}" cy="${yOf(p.net).toFixed(1)}" r="7" fill="transparent" data-tip="${esc(tip)}"/>`;
  }).join('');
  const gMarks=gl.map(e=>{const x=xOf(e.minute),y=e.team==='home'?padT+6:padT+ph-6,c=e.team==='home'?'#d0102f':'#2563eb';
    const tip=`⚽ <b>${e.minute}′ Goal:</b> ${esc(e.scorer_name)}<br>${esc(e.team==='home'?H.name:A.name)}${e.assister_name?`<br>Assist: ${esc(e.assister_name)}`:''}`;
    return`<line x1="${x.toFixed(1)}" y1="${padT}" x2="${x.toFixed(1)}" y2="${padT+ph}" stroke="${c}" stroke-opacity=".28" stroke-dasharray="2 2"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.2" fill="${c}" stroke="var(--card)" stroke-width="1.2" data-tip="${esc(tip)}"/>`}).join('');
  const rMarks=cd.filter(e=>e.type==='red_card'||e.type==='second_yellow').map(e=>{const x=xOf(e.minute),y=e.team==='home'?padT+3:padT+ph-11;
    const tip=`🟥 <b>${e.minute}′ Red Card:</b> ${esc(e.player)}<br>${esc(e.team==='home'?H.name:A.name)}`;
    return`<rect x="${(x-3).toFixed(1)}" y="${y.toFixed(1)}" width="6" height="8" rx="1" fill="#d0102f" stroke="var(--card)" stroke-width="1" data-tip="${esc(tip)}"/>`}).join('');
  return`<h3>Match momentum (5-min)</h3><svg viewBox="0 0 ${W} ${Hgt}" style="width:100%;height:auto;display:block;background:var(--soft);border:1px solid var(--line);border-radius:8px">`
    +`<defs><clipPath id="mmTop"><rect x="${padL}" y="${padT}" width="${pw}" height="${(midY-padT).toFixed(1)}"/></clipPath><clipPath id="mmBot"><rect x="${padL}" y="${midY.toFixed(1)}" width="${pw}" height="${(padT+ph-midY).toFixed(1)}"/></clipPath></defs>`
    +grid
    +`<polygon points="${area}" fill="#d0102f33" clip-path="url(#mmTop)"/><polyline points="${line}" fill="none" stroke="#d0102f" stroke-width="2" stroke-linejoin="round" clip-path="url(#mmTop)"/>`
    +`<polygon points="${area}" fill="#2563eb33" clip-path="url(#mmBot)"/><polyline points="${line}" fill="none" stroke="#2563eb" stroke-width="2" stroke-linejoin="round" clip-path="url(#mmBot)"/>`
    +gMarks+rMarks+dots
    +`<text x="${padL+2}" y="${padT-7}" font-size="11" font-weight="700" fill="#d0102f">▲ ${esc(H.name)}</text>`
    +`<text x="${padL+pw-2}" y="${padT-7}" text-anchor="end" font-size="11" font-weight="700" fill="#2563eb">▼ ${esc(A.name)}</text>`
    +`</svg><p class="mute" style="margin:4px 0 0;font-size:12px">Live 5-minute match momentum (separate from league momentum). Goals, fast comebacks, second-half starts, red cards &amp; home crowd pushes shift it.</p>`;
}
function showMatch(k,cupM,div=1){
  let w=0,h,a,sn,dk,s,g,ev,subTitle;
  if(cupM){h=cupM.h;a=cupM.a;sn=cupM.snap;dk=sn.derby;s=sn.stats;g=cupM.g;ev=cupM.po?(cupM.events||[]):((L.cup&&L.cup.events[cupM.id])||[]);subTitle=cupM.po?`2nd League Playoffs · ${cupM.label}${cupM.neutral?' · Neutral venue':''}`:`Turkish Cup · ${cupM.label}${cupM.neutral?' · Neutral venue (no home advantage)':''}`}
  else{[w,h,a]=k.split('-').map(Number);const resObj=div===2?(L.d2Results||{}):L.results,evObj=div===2?(L.d2Events||{}):L.events,snObj=div===2?(L.d2Snap||{}):L.snap;sn=snObj&&snObj[k];dk=sn?sn.derby:derbyOf(h,a);s=sn?sn.stats:matchStats(h,a,null,dk);g=resObj[k];ev=evObj[k]||[];subTitle=`${div===2?'2nd League · ':''}Week ${w+1}`}
  const H=L.teams[h],A=L.teams[a];
  const h2hLive=sn&&sn.h2hSeq!==undefined?getH2HInfo(h,a,sn.h2hSeq):getH2HInfo(h,a);
  const curseHere=sn?(sn.curse||null):(h2hLive.cursed!==null?{cursed:h2hLive.cursed,streak:h2hLive.streak,broken:false}:null);
  const h2hList=h2hLive.matches;
  let wH=0,wA=0,dr=0;
  for(const m of h2hList){if(m.winner===h)wH++;else if(m.winner===a)wA++;else dr++}
  const h2hShown=h2hList.length>15?h2hList.slice(-15):h2hList;
  const h2hRows=h2hShown.slice().reverse().map(m=>{
    const hWin=m.winner===m.h,aWin=m.winner===m.a;
    const compTag=m.comp==='cup'?'🏆 Turkish Cup':'⚽ Süper Lig';
    return`<div class="ev"><b>S${m.year} (${esc(m.season)})</b> · <small>${compTag} · ${esc(m.label)}</small><br>${hWin?`<b>${esc(L.teams[m.h].name)}</b>`:esc(L.teams[m.h].name)} <b>${m.g[0]} - ${m.g[1]}${m.et?' ET':''}${m.penSO?` (P ${m.penSO[0]}-${m.penSO[1]})`:''}</b> ${aWin?`<b>${esc(L.teams[m.a].name)}</b>`:esc(L.teams[m.a].name)}</div>`;
  }).join('');
  const h2hHtml=`<h3>Previous meetings (${h2hList.length})</h3>`+(h2hList.length?`<p class="mute" style="margin:0 0 6px">${esc(H.name)} <b>${wH}W</b> · <b>${dr}D</b> · <b>${wA}W</b> ${esc(A.name)} (all seasons, League &amp; Cup)</p><div class="list" style="max-height:190px;margin-top:0">${h2hRows}</div>`:'<p class="mute" style="margin:0 0 6px">No previous meetings between these two teams yet.</p>');
  const gl=ev.filter(e=>!e.type),sb=ev.filter(e=>e.type==='sub'),cd=ev.filter(e=>e.type==='yellow'||e.type==='second_yellow'||e.type==='red_card'||e.type==='injury');
  const _matchKey=cupM?cupM.id:k,_goalReels=(window._matchHighlights&&window._matchHighlights.get(_matchKey))||[];
  const _goalClipHtml=_goalReels.length?`<details data-cm-clips style="margin-top:8px"><summary><b>Goal Clips</b> <small class="mute">(${_goalReels.length} exact CM tapes · RAM only)</small></summary><div class="row" style="margin-top:6px;gap:6px">${_goalReels.map((r,i)=>`<button type="button" class="chip" data-cm-clip="${i}">Goal ${i+1} · ${esc(r.goalMinute||'?')}′</button>`).join('')}</div></details>`:'';
  const pc=Math.round(s.share[0]*100),f1=n=>n.toFixed(1);
  const row=(label,x,y,fx,fy)=>`<div class="st"><b>${fx}</b><div><small>${label}</small><div class="bar"><i style="width:${x/((x+y)||1)*100}%"></i></div></div><b>${fy}</b></div>`;
  const nm=e=>esc(e.team==='home'?H.name:A.name),uSd=(side,pn)=>uidFor(side?a:h,pn),uEv=(e,pn)=>uSd(e.team==='away'?1:0,pn);
  if(!g){
    const _hc=clubColorsOf(H),_ac=clubColorsOf(A),_hi=inkForHex(_hc[0]),_ai=inkForHex(_ac[0]);
    const nextUnpW=[...Array(L.fx.length).keys()].find(idx=>!(L.weekDone&&L.weekDone[idx]));
    const isNextWk=!!cupM||(w===nextUnpW);
    const shortN=nm=>{const pt=String(nm||'').trim().split(/\s+/);return pt.length>1?pt[pt.length-1]:nm};
    const mkShirt=(c1,c2)=>`<svg width="36" height="32" viewBox="0 0 38 34" aria-hidden="true"><path d="M9 3L2 10l5 4 3-2v19h18V12l3 2 5-4-7-7-5 2c-2 2-8 2-10 0z" fill="${c1}"/><rect x="15" y="6.2" width="8" height="24.8" fill="${c2}"/><path d="M9 3L2 10l5 4 3-2v19h18V12l3 2 5-4-7-7-5 2c-2 2-8 2-10 0z" fill="none" stroke="#0a1510" stroke-width="1.4" stroke-linejoin="round"/><path d="M14 5c2 2 8 2 10 0" fill="none" stroke="${c2}" stroke-width="2"/></svg>`;
    const pitchLines=`<svg class="prePitchLines" viewBox="0 0 300 420" preserveAspectRatio="none" aria-hidden="true"><rect x="0" y="0" width="300" height="42" fill="#ffffff10"/><rect x="0" y="84" width="300" height="42" fill="#ffffff10"/><rect x="0" y="168" width="300" height="42" fill="#ffffff10"/><rect x="0" y="252" width="300" height="42" fill="#ffffff10"/><rect x="0" y="336" width="300" height="42" fill="#ffffff10"/><rect x="8" y="8" width="284" height="404" fill="none" stroke="#ffffff36" stroke-width="1.5"/><line x1="8" y1="210" x2="292" y2="210" stroke="#ffffff36" stroke-width="1.5"/><circle cx="150" cy="210" r="36" fill="none" stroke="#ffffff36" stroke-width="1.5"/><circle cx="150" cy="210" r="2.5" fill="#ffffff55"/><rect x="75" y="8" width="150" height="56" fill="none" stroke="#ffffff36" stroke-width="1.5"/><rect x="112" y="8" width="76" height="22" fill="none" stroke="#ffffff36" stroke-width="1.5"/><rect x="75" y="356" width="150" height="56" fill="none" stroke="#ffffff36" stroke-width="1.5"/><rect x="112" y="390" width="76" height="22" fill="none" stroke="#ffffff36" stroke-width="1.5"/></svg>`;
    const mkPitch=(T,ti,cols,sideTag)=>{
      const lu=makeLineup(T,ti,cupM?'cup':'league'),sl=parse(T.form);
      const nodes=lu.map((p,idx)=>{const sp=sl[idx]||{l:50,t:50};const isGk=sp.pos==='GK';const j1=isGk?'#10b981':cols[0],j2=isGk?'#facc15':cols[1];const _puid=(p.src&&p.src._uid)||uidFor(ti,p.n);return`<div class="uniNode" style="left:${sp.l}%;top:${sp.t}%"${p.n!=='Youth Player'?` data-pl="${esc(p.n)}"${_puid?` data-uid="${esc(_puid)}"`:''}`:''} title="${esc(p.n)} (${sp.pos}, ${p.r})">${mkShirt(j1,j2)}<b>${esc(shortN(p.n))}</b><small>${sp.pos} · ${p.r}</small></div>`}).join('');
      const stLbl=PLAY_STYLES[styleOf(T.coach)]?PLAY_STYLES[styleOf(T.coach)].label:'Balanced';
      return`<div><div class="row" style="justify-content:space-between;margin-bottom:5px;padding:4px 8px;border-left:4px solid ${cols[0]};border-bottom:2px solid ${cols[1]};background:var(--soft);border-radius:3px"><b>${cSwatch(T)}${esc(T.name)}</b><small class="mute">${esc(T.form)} · ${stLbl}</small></div><div class="prePitch">${pitchLines}${nodes}</div></div>`;
    };
    const bodyHtml=isNextWk?`<h3>Expected Starting XI (CM 03/04 Preview)</h3><div class="preGrid">${mkPitch(H,h,_hc,'h')}${mkPitch(A,a,_ac,'a')}</div><p class="mute" style="margin-top:6px;font-size:12px">Reflects current injuries &amp; suspensions. Estimated match stats are hidden before kickoff.</p>`:`<div class="rbox" style="margin-top:10px;text-align:center"><b>Lineups Not Announced Yet</b><div class="mute">Starting XIs are only shown for the exact next matchweek${nextUnpW!==undefined?` (Week ${nextUnpW+1})`:''}.</div></div>`;
    $('mdlg').innerHTML=`<div class="dlg-body"><div class="sc mbar" style="padding:0;gap:0;overflow:hidden;border:1px solid var(--line)"><div style="background:${_hc[0]};color:${_hi};padding:10px 12px;border-left:8px solid ${_hc[1]};border-bottom:3px solid ${_hc[1]}"><b>${esc(H.name)}</b></div><span class="big" style="font-size:32px;text-align:center;padding:4px 12px;color:var(--ink);background:var(--card)">v</span><div style="background:${_ac[0]};color:${_ai};padding:10px 12px;text-align:right;border-right:8px solid ${_ac[1]};border-bottom:3px solid ${_ac[1]}"><b>${esc(A.name)}</b></div></div>`
      +`<p class="mute" style="text-align:center;margin:4px 0 0">${esc(subTitle)} - Coaches: ${mBtn(H.coach)} v ${mBtn(A.coach)}</p>`
      +(dk?`<p style="text-align:center;margin:4px 0 0"><span class="tag ${dk==='big'?'dbig':'dsmall'}">${dk==='big'?'Big derby':'Small derby'}</span></p>`:'')
      +bodyHtml+h2hHtml+`<div class="row" style="margin-top:12px"><button data-close>Close</button></div></div>`;
    $('mdlg').showModal();return;
  }
  const xiHtml=sn?'<h3>Starting XI &amp; absences</h3><div class="xi2">'+[0,1].map(side=>{
    const T=side?A:H,sd=sn.sides[side],sec=s.sec[side],fsec=sd.fullSec;
    const ythCnt=sd.lineup.filter(l=>l.yth).length;
    const miss=sd.missing.length?sd.missing.map(m=>`<div>${m.rest?'<span class="tag">RESTED</span>':`${m.inj?`<span class="tag inj">INJ (${m.inj})</span>`:''}${m.sus||(!m.inj&&!m.rest)?`<span class="tag sus">${cupM&&!cupM.po?'CUP SUS':'SUS'} (${m.sus})</span>`:''}`} ${m.at}: ${pBtn(m.n,uSd(side,m.n))} (${m.r})</div>`).join(''):'<div class="mute">Full-strength XI available</div>';
    const secDiff=['GK','DEF','MID','ATT'].map(k=>{const d=sec[k]-fsec[k];return`${k} ${d>=0?'+':''}${d.toFixed(1)}`}).join(' · ');
    const inMatch=cd.filter(e=>e.team===(side?'away':'home')&&(e.type==='red_card'||e.type==='second_yellow'||(e.type==='injury'&&!e.player_in)));
    const inNote=inMatch.length?`<div class="mute" style="margin-top:3px">In-match hit: ${inMatch.map(e=>`${e.minute}′ ${esc(e.player)} (${e.type==='injury'?'injured, no sub available — played down a man':'sent off'})`).join(', ')}</div>`:'';
    return`<div class="xibox"><h4>${esc(T.name)}${ythCnt?` <span class="tag yth">${ythCnt} Youth (35)</span>`:''}</h4>`+miss+`<div class="mute" style="margin:4px 0 6px;font-size:11.5px">vs full XI: ${secDiff}</div>`+inNote
      +sd.lineup.map(l=>`<div class="xirow"><span>${l.at}: ${pBtn(l.n,uSd(side,l.n))}${l.yth?'<span class="tag yth">Youth</span>':''}${l.oop?'<span class="tag oop">OOP -25%</span>':''}${!l.yth&&Math.abs(l.form)>=.5?`<span class="tag">Form ${l.form>0?'+':''}${l.form}</span>`:''}${!l.yth&&l.fat>=.5?`<span class="tag inj">Fatigue -${l.fat}</span>`:''}</span><b>${l.pts?`<span class="tag" title="Match rating /10">${l.pts.toFixed(1)}</span> `:''}${l.eff}${l.eff!==l.r?` <small class="mute">(${l.r})</small>`:''}</b></div>`).join('')+'</div>';
  }).join('')+'</div>':'';
  const[_hc1,_hc2]=clubColorsOf(H),[_ac1,_ac2]=clubColorsOf(A),_hInk=inkForHex(_hc1),_aInk=inkForHex(_ac1);
  $('mdlg').innerHTML=`<div class="dlg-body"><div class="sc mbar" style="padding:0;gap:0;overflow:hidden;border:1px solid var(--line)"><div style="background:${_hc1};color:${_hInk};padding:10px 12px;border-left:8px solid ${_hc2};border-bottom:3px solid ${_hc2}"><b>${esc(H.name)}</b></div><span class="big" style="font-size:36px;text-align:center;padding:4px 12px;color:var(--ink);background:var(--card)">${g?g.join(' - '):'v'}</span><div style="background:${_ac1};color:${_aInk};padding:10px 12px;text-align:right;border-right:8px solid ${_ac2};border-bottom:3px solid ${_ac2}"><b>${esc(A.name)}</b></div></div>`
   +`<p class="mute" style="text-align:center;margin:4px 0 0">${esc(subTitle)}, ${esc(H.form)} v ${esc(A.form)}${g?'':'. Not played yet, these are pre-match numbers.'}${cupM&&cupM.et?' · After Extra Time':''}${cupM&&cupM.penSO?` · Penalties ${cupM.penSO[0]}-${cupM.penSO[1]}`:''}</p>`
   +(sn&&sn.att?`<p class="mute" style="text-align:center;margin:3px 0 0">🏟️ ${esc(sn.att.stadium)} · Attendance: <b>${sn.att.att.toLocaleString()}</b> / ${sn.att.cap.toLocaleString()} (${Math.round(sn.att.att/sn.att.cap*100)}%)${sn.att.neutral?'':' · League Avg '+sn.att.avgFans.toLocaleString()+' · Home Adv <b>'+(Math.max(0,SIM.homeAdv+sn.att.crowdAdj+(dk==='big'?3:dk==='small'?1.5:0))).toFixed(1)+'%</b>'}</p>`:'')
   +`<p class="mute" style="text-align:center;margin:2px 0 0">Coaches: ${mBtn(H.coach)} v ${mBtn(A.coach)}</p>`
   +(dk?`<p style="text-align:center;margin:4px 0 0"><span class="tag ${dk==='big'?'dbig':'dsmall'}">${dk==='big'?'Big derby':'Small derby'}</span> <small class="mute">${sn&&sn.mult?sn.mult:(dk==='big'?SIM.derbyBigMult:SIM.derbySmallMult)}× form &amp; ${(sn&&sn.mult?sn.mult:(dk==='big'?SIM.derbyBigMult:SIM.derbySmallMult))*(cupM?0.5:1)}× momentum · higher card intensity</small></p>`:'')
   +(curseHere?(curseHere.broken?`<p style="text-align:center;margin:4px 0 0"><span class="tag ok">💥 Curse broken! ${esc(L.teams[curseHere.cursed].name)} ended a ${curseHere.streak}-match ${curseHere.curseType==='unbeaten'?'winless':'losing'} run (1.5× league momentum)</span></p>`:`<p style="text-align:center;margin:4px 0 0"><span class="tag sus">🔥 Curse: ${esc(L.teams[curseHere.cursed].name)} ${curseHere.curseType==='unbeaten'?`winless in ${curseHere.streak} vs`:`lost ${curseHere.streak} straight to`} ${esc(L.teams[curseHere.cursed===h?a:h].name)}</span> <small class="mute">boosted card &amp; goal momentum swings</small></p>`):'')
   +row('Possession',s.share[0],s.share[1],pc+'%',(100-pc)+'%')
   +row('Shots',s.chances[0],s.chances[1],Math.round(s.chances[0]),Math.round(s.chances[1]))
   +row('Expected goals (xG)',s.xg[0],s.xg[1],s.xg[0].toFixed(2),s.xg[1].toFixed(2))
   +(sn&&sn.ext2d?(()=>{const ex=sn.ext2d,g0=i=>ex[i]||0,g1=i=>ex[i+16]||0,pa=(ok,tot)=>tot?Math.round(ok/tot*100)+'%':'0%';return row('Shots on target',g0(1),g1(1),g0(1),g1(1))+row('Passes (Acc%)',g0(2),g1(2),`${g0(2)} (${pa(g0(3),g0(2))})`,`${g1(2)} (${pa(g1(3),g1(2))})`)+row('Crosses / Dribbles',g0(4)+g0(5),g1(4)+g1(5),`${g0(4)} / ${g0(5)}`,`${g1(4)} / ${g1(5)}`)+row('Tackles / Int',g0(6)+g0(7),g1(6)+g1(7),`${g0(6)} / ${g0(7)}`,`${g1(6)} / ${g1(7)}`)+row('Aerials won',g0(9),g1(9),`${g0(9)}/${g0(8)}`,`${g1(9)}/${g1(8)}`)+row('Corners / FKs',g0(10)+g0(11),g1(10)+g1(11),`${g0(10)} / ${g0(11)}`,`${g1(10)} / ${g1(11)}`)+row('Offsides',g0(13),g1(13),`${g0(13)}${g0(12)?` (${g0(12)}p)`:''}`,`${g1(13)}${g1(12)?` (${g1(12)}p)`:''}`)+row('Blocks / Saves',g0(14)+g0(15),g1(14)+g1(15),`${g0(14)} / ${g0(15)}`,`${g1(14)} / ${g1(15)}`)})():'')
   +(s.fouls?row('Fouls',s.fouls[0],s.fouls[1],s.fouls[0],s.fouls[1]):'')
   +(s.styles?`<p class="mute" style="text-align:center;margin:4px 0 0">Starting styles: <b>${PLAY_STYLES[s.styles[0]]?PLAY_STYLES[s.styles[0]].label:'Balanced'}</b> v <b>${PLAY_STYLES[s.styles[1]]?PLAY_STYLES[s.styles[1]].label:'Balanced'}</b></p>`:'')
   +(sn&&sn.motm?`<p style="text-align:center;margin:8px 0 0"><span class="tag" style="color:#b45309;border-color:#d9770688;background:#d9770618">⭐ Man of the Match: ${pBtn(sn.motm.name,sn.motm.uid||uSd(sn.motm.side,sn.motm.name))} (${esc(sn.motm.side?A.name:H.name)}, ${sn.motm.pts.toFixed(1)}/10)</span></p>`:'')
   +'<h3>Team comparison</h3>'+['GK','DEF','MID','ATT'].map(k=>row(k,s.sec[0][k],s.sec[1][k],f1(s.sec[0][k]),f1(s.sec[1][k]))).join('')+row('Coach',coachOvr(H.coach),coachOvr(A.coach),coachOvr(H.coach),coachOvr(A.coach))
   +'<p class="mute" style="margin:4px 0 0">Team ratings include home advantage, formation, form, momentum, absences and in-match penalties. A coach\'s rating starts the season at their starting rating and drifts with results.</p>'
   +renderMomChart(sn,H,A,gl,cd)+_goalClipHtml+((()=>{const rk=cupM?cupM.id:k,rp=window._replays&&window._replays.get(rk);return rp&&rp.length?`<details id="repWrap" style="margin-top:8px"><summary><b>2D/2.5D Replay &amp; Coordinate Log</b> <small class="mute">(${rp.length} frames · RAM only · ball height z)</small></summary><div class="row" style="margin:6px 0;gap:6px"><button type="button" id="repPlay" class="chip">Play</button><select id="repSpd" style="padding:2px 6px"><option value="1">1x</option><option value="2" selected>2x</option><option value="4">4x</option><option value="8">8x</option></select><input type="range" id="repScr" min="0" max="${rp.length-1}" value="0" style="flex:1"></div><div id="repInfo" class="mute" style="font-size:12px;margin-bottom:4px"></div><canvas id="repCvs" width="560" height="364" style="width:100%;max-width:560px;height:auto;display:block;margin:auto;border:2px solid #e6b800;border-radius:6px"></canvas><div id="repLog" style="height:150px;overflow:auto;font-size:11.5px;margin-top:6px;padding:4px 6px;background:var(--soft);border:1px solid var(--line);border-radius:4px"></div></details>`:''})())
   +(()=>{const tc=ev.filter(e=>e.type==='style'||e.type==='formation');return tc.length?'<h3>Tactical changes</h3>'+tc.map(e=>e.type==='formation'?`<div class="ev"><b>${e.minute}\u2032</b> ${nm(e)}: Formation ${esc(e.from)} \u2192 <b>${esc(e.to)}</b>${e.why?` <small>(${esc(e.why)})</small>`:''}</div>`:`<div class="ev"><b>${e.minute}\u2032</b> ${nm(e)}: ${PLAY_STYLES[e.from]?PLAY_STYLES[e.from].label:e.from} \u2192 <b>${PLAY_STYLES[e.to]?PLAY_STYLES[e.to].label:e.to}</b>${e.why?` <small>(${esc(e.why)})</small>`:''}</div>`).join(''):''})()
   +h2hHtml
   +xiHtml+((()=>{const _rk=cupM?cupM.id:k,_mp=(sn&&sn.p2d)||(window._matchPStats&&window._matchPStats.get(_rk));return _mp?`<details id="mpstWrap" style="margin-top:8px"><summary><b>Detailed Player Match Stats (Sortable)</b> <small class="mute">(Passes, Acc%, Dribbles, Tackles, Interceptions, Aerials, Blocks, Saves)</small></summary><div id="mpstBody"></div></details>`:''})())
   +(g?'<h3>Goals</h3>'+(gl.length?gl.map(e=>`<div class="ev"><b>${e.minute}′${e.et?' <small>(ET)</small>':''}</b> ${pBtn(e.scorer_name,uEv(e,e.scorer_name))} <small>${e.body==='header'?'header, ':e.body==='penalty'?'pen, ':e.body==='fk'?'free kick, ':''}${e.assister_name?'assist: '+pBtn(e.assister_name,uEv(e,e.assister_name)):'no assist'}, ${nm(e)}</small></div>`).join(''):'<div class="mute">No goals.</div>')+(sb.length?'<h3>Substitutions</h3>'+sb.map(e=>`<div class="ev"><b>${e.minute}′</b> ${pBtn(e.player_in,uEv(e,e.player_in))} <small>on for ${pBtn(e.player_out,uEv(e,e.player_out))}, ${nm(e)}</small></div>`).join(''):'')+(cd.length?'<h3>Cards &amp; injuries</h3>'+cd.map(e=>`<div class="ev"><b>${e.minute}′</b> ${pBtn(e.player||e.player_in||'',uEv(e,e.player||e.player_in||''))} <small>${e.type==='yellow'?'yellow card':e.type==='second_yellow'?'second yellow — sent off, banned next match':e.type==='red_card'?'straight red — sent off, banned next match':'injured — out for '+e.dur+' match'+(e.dur>1?'es':'')+(e.player_in?', replaced by '+pBtn(e.player_in,uEv(e,e.player_in)):'')}, ${nm(e)}</small></div>`).join(''):''):'')
   +'<div class="row" style="margin-top:12px"><button data-close>Close</button></div></div>';
  $('mdlg').showModal();{const _rk2=cupM?cupM.id:k,_mp2=(sn&&sn.p2d)||(window._matchPStats&&window._matchPStats.get(_rk2));window._activeMpd=_mp2||null;if(_mp2)mountMatchPStats(_mp2,H,A);}{const _rk=cupM?cupM.id:k,_rp=window._replays&&window._replays.get(_rk);if(_rp&&_rp.length)mountReplayViewer(_rp,H,A);}
  const _clipBox=$('mdlg').querySelector('[data-cm-clips]');if(_clipBox)_clipBox.onclick=e=>{const b=e.target.closest('[data-cm-clip]');if(!b)return;const reel=_goalReels[+b.dataset.cmClip];if(reel)openLiveCMOverlay(reel,H,A,window._activeMpd)};
}
let mdDownOut=false;
$('mdlg').onmousedown=e=>{mdDownOut=e.target===$('mdlg')};
$('mdlg').onclick=e=>{if(e.target.dataset.close!==undefined||(mdDownOut&&e.target===$('mdlg')&&!getSelection().toString()))$('mdlg').close();mdDownOut=false};
$('games').onclick=e=>{
  const pb=e.target.closest('[data-pom]');
  if(pb&&L.d2Playoffs){const po=L.d2Playoffs,all=[po.sf[0].leg1,po.sf[0].leg2,po.sf[1].leg1,po.sf[1].leg2,po.fin.leg1].filter(Boolean),m=all.find(x=>x.id===pb.dataset.pom);if(m)showMatch(m.id,{...m,cup:false,po:true});return}
  const b=e.target.closest('[data-m]');if(b){const pts=b.dataset.m.split('|');if(pts.length===2)showMatch(pts[1],null,+pts[0]);else showMatch(b.dataset.m)}
};
if($('divTabs'))$('divTabs').onclick=e=>{const b=e.target.closest('[data-divv]');if(b){L.divView=+b.dataset.divv;drawLeague()}};
$('simWeek').onclick=async()=>{if(!L||_simBusy)return;await runWeeksAsync(L.w,L.w,false,false);if(L._pendingMgrRetire){const msg=L._pendingMgrRetire;L._pendingMgrRetire=null;openHireManagerDialog(msg)}};
$('nextUnplayed').onclick=()=>{const i=[...Array(L.fx.length).keys()].find(idx=>idx>L.w&&!(L.weekDone&&L.weekDone[idx]));const j=i>=0?i:[...Array(L.fx.length).keys()].find(idx=>!(L.weekDone&&L.weekDone[idx]));if(j>=0){L.w=j;drawLeague()}};
/* Prepares all D1 + D2 league fixtures for week w on the main thread WITHOUT consuming
   suspensions/injuries (matchPrep dry) or applying results, and records attendance/crowd/rest
   metadata so playWeek() later reproduces the exact same match inputs. */
function prepWeekLeagueJobs(w){
  const jobs=[];
  const champSet1=new Set(),lowSet=computeLowStakesSet(w,1,champSet1),curTb=standings(1),topSet=new Set(curTb.slice(0,5).map(x=>x.i)),midSet=new Set(curTb.slice(5,Math.max(5,curTb.length-4)).map(x=>x.i));
  const ranks1=new Map(),lead1=curTb.length?curTb[0].Pts:0;curTb.forEach((r,idx)=>ranks1.set(r.i,{pos:idx+1,pts:r.Pts,leadPts:lead1}));
  for(const[h,a]of L.fx[w]){
    const k=`${w}-${h}-${a}`;if(L.results[k])continue;
    const restH=pickLeagueRest(L.teams[h],h,champSet1.has(h),lowSet.has(h)),restA=pickLeagueRest(L.teams[a],a,champSet1.has(a),lowSet.has(a));
    matchPrep(L.teams[h],h,'league',{rest:restH,dry:true});matchPrep(L.teams[a],a,'league',{rest:restA,dry:true});
    const dk=derbyOf(h,a),mult=dk==='big'?SIM.derbyBigMult:dk==='small'?SIM.derbySmallMult:1;
    const h2hInfo=getH2HInfo(h,a);
    const attInfo=computeAttendance(h,a,'league',{week:w,derby:dk,topSet,midSet,lowSet,champLocked:champSet1,ranks:ranks1});
    jobs.push({k,h,a,dk,meta:{restH,restA,dk,mult,h2hInfo,attInfo},
      simOpts:{comp:'league',curse:h2hInfo,lowStakes:[lowSet.has(h),lowSet.has(a)],crowdAdj:attInfo.crowdAdj,rest:[restH,restA],recordReplay:(h===L.me||a===L.me)}});
  }
  if(L.hasD2&&L.d2Fx&&L.d2Fx[w]&&L.d2Fx[w].length){
    const d2Tb=standings(2),champSet2=new Set(),d2Low=computeLowStakesSet(w,2,champSet2),d2Top=new Set(d2Tb.slice(0,6).map(x=>x.i)),d2Mid=new Set(d2Tb.slice(6,Math.max(6,d2Tb.length-4)).map(x=>x.i));
    const ranks2=new Map(),lead2=d2Tb.length?d2Tb[0].Pts:0;d2Tb.forEach((r,idx)=>ranks2.set(r.i,{pos:idx+1,pts:r.Pts,leadPts:lead2}));
    for(const[h,a]of L.d2Fx[w]){
      const k=`${w}-${h}-${a}`;if(L.d2Results[k])continue;
      const restH=pickLeagueRest(L.teams[h],h,champSet2.has(h),d2Low.has(h)),restA=pickLeagueRest(L.teams[a],a,champSet2.has(a),d2Low.has(a));
      matchPrep(L.teams[h],h,'league',{rest:restH,dry:true});matchPrep(L.teams[a],a,'league',{rest:restA,dry:true});
      const dk=derbyOf(h,a),mult=dk==='big'?SIM.derbyBigMult:dk==='small'?SIM.derbySmallMult:1;
      const h2hInfo=getH2HInfo(h,a),attInfo=computeAttendance(h,a,'league',{week:w,derby:dk,topSet:d2Top,midSet:d2Mid,lowSet:d2Low,champLocked:champSet2,ranks:ranks2});
      jobs.push({k,h,a,dk,meta:{restH,restA,dk,mult,h2hInfo,attInfo},
        simOpts:{comp:'d2',curse:h2hInfo,crowdAdj:attInfo.crowdAdj,rest:[restH,restA],recordReplay:(h===L.me||a===L.me)}});
    }
  }
  return jobs;
}
let _simBusy=false;
const uiYield=()=>new Promise(r=>setTimeout(r,0));
async function runWeeksAsync(startW,endW,openWinterAfter,auto=true){
  if(!L||_simBusy)return;
  _simBusy=true;
  const btns=['simAll','cupSimAll','simWeek','cupSimWeek','cupNextBtn'].map(id=>$(id)).filter(Boolean);
  btns.forEach(b=>b.disabled=true);
  try{
    let _t0=performance.now();
    let _poolOk=false;
    if(window.SLPool){try{_poolOk=!!(await window.SLPool.init());}catch(_){_poolOk=false;}}
    for(let w=startW;w<=endW;w++){
      if(!(L.weekDone&&L.weekDone[w])){
        if(_poolOk&&window.SLPool&&window.SLPool.ready){
          const _ps=window.SLPool.stats||{},_pLbl=`Playing W${w+1}/${endW+1} (${window.SLPool.size} workers · ${_ps.workerHits||0} hits / ${_ps.mainFallbacks||0} fallbacks)...`;
          if($('simAll'))$('simAll').textContent=_pLbl;if($('cupSimAll'))$('cupSimAll').textContent=_pLbl;
          await uiYield();
          window._pfRes=new Map();window._pfMeta=new Map();
          try{
            // 1. Break decay + training injuries (main thread, in exact sync order)
            const _isBreak=runWeekPreamble(w);
            // 2. Cup matchdays for this week (before league!), parallel inside each matchday
            if(!_isBreak)await runCupForWeekAsync(w);
            // 3. Precompute all D1 + D2 fixtures with real attendance/crowd/form inputs
            const _jobs=prepWeekLeagueJobs(w);
            for(const j of _jobs)window._pfMeta.set(j.k,j.meta);
            // 4. Launch AI matches on workers, run Your XI matches on main thread concurrently
            const _aiP=[];
            for(const j of _jobs){
              if(j.h===L.me||j.a===L.me)continue;
              _aiP.push(window.SLPool.simMatch(j.h,j.a,j.dk,j.simOpts).then(r=>{window._pfRes.set(j.k,r);}));
            }
            for(const j of _jobs){
              if(j.h===L.me||j.a===L.me)window._pfRes.set(j.k,runMatchSim(j.h,j.a,j.dk,j.simOpts));
            }
            await Promise.all(_aiP);
            // 5. Apply exact same post-match pipeline as playWeek()
            playWeek(w,{auto,skipPreamble:true,cupDone:true});
          }finally{window._pfRes=null;window._pfMeta=null;}
        }else{playWeek(w,{auto});}
        if(performance.now()-_t0>40){
          const lbl=`Playing W${w+1}/${endW+1}...`;
          if($('simAll'))$('simAll').textContent=lbl;
          if($('cupSimAll'))$('cupSimAll').textContent=lbl;
          await uiYield();
          _t0=performance.now();
        }
      }
    }
    L.w=endW;drawLeague();drawCup();
    if(openWinterAfter&&!L._pendingMgrRetire)openWinterTransferWindow();
  }finally{_simBusy=false;btns.forEach(b=>b.disabled=false);drawLeague();drawCup()}
}
$('simAll').onclick=()=>{
  if(!L||_simBusy)return;
  const hw=L.halfEndW!==undefined?L.halfEndW:23;
  if(!L.winterDone)runWeeksAsync(0,hw,true);
  else runWeeksAsync(hw+1,L.fx.length-1,false);
};
$('cupSimWeek').onclick=async()=>{if(!L||_simBusy)return;const nxt=[...Array(L.fx.length).keys()].find(idx=>!(L.weekDone&&L.weekDone[idx]));const w=L.fx[L.w].every(([h,a])=>L.results[`${L.w}-${h}-${a}`])?(nxt>=0?nxt:L.w):L.w;await runWeeksAsync(w,w,false,false);L.w=w;drawLeague();drawCup();if(L._pendingMgrRetire){const msg=L._pendingMgrRetire;L._pendingMgrRetire=null;openHireManagerDialog(msg)}};
$('cupSimAll').onclick=()=>{$('simAll').click()};
$('cupNextBtn').onclick=()=>{if(!L.cup||_simBusy)return;const md=L.cup.matchdays.find(m=>!m.played);if(!md)return;const hw=L.halfEndW!==undefined?L.halfEndW:23;if(!L.winterDone&&md.week>hw)runWeeksAsync(0,hw,true);else runWeeksAsync(0,md.week,false)};
$('cupWeekNote').onclick=e=>{if(e.target.closest('[data-gocup]')){drawCup();show('Cup')}};

function standings(div=1){
  if(L&&L._snapTables&&L._snapTables[div])return L._snapTables[div];
  const res=(div===2&&L.d2Results)?L.d2Results:L.results;
  const idxMap=new Map(),T=[];
  L.teams.forEach((t,i)=>{if((t.div||1)===div){idxMap.set(i,T.length);T.push({i,name:t.name,P:0,W:0,D:0,L:0,GF:0,GA:0,Pts:0,h2h:0,f5:[]})}});
  for(const k in res){const[,h,a]=k.split('-').map(Number),g=res[k],th=T[idxMap.get(h)],ta=T[idxMap.get(a)];if(!th||!ta)continue;
    for(const[t,f,v]of[[th,g[0],g[1]],[ta,g[1],g[0]]]){t.P++;t.GF+=f;t.GA+=v;f>v?(t.W++,t.Pts+=3):f<v?t.L++:(t.D++,t.Pts++)}}
  T.forEach(t=>{if(L.teams[t.i]&&L.teams[t.i].pointDeduction)t.Pts-=L.teams[t.i].pointDeduction});
  Object.keys(res).map(k=>[...k.split('-').map(Number),res[k]]).sort((x,y)=>x[0]-y[0])
    .forEach(([w,h,a,g])=>{const th=T[idxMap.get(h)],ta=T[idxMap.get(a)];if(!th||!ta)return;th.f5.push(g[0]>g[1]?'W':g[0]<g[1]?'L':'D');ta.f5.push(g[0]>g[1]?'L':g[0]<g[1]?'W':'D')});
  for(const t of T)t.f5=t.f5.slice(-5);
  const groups={};for(const t of T)(groups[t.Pts]=groups[t.Pts]||[]).push(t);
  for(const g of Object.values(groups)){if(g.length<2)continue;
    const inTie=new Set(g.map(t=>t.i));
    for(const k in res){const[,h,a]=k.split('-').map(Number);if(!inTie.has(h)||!inTie.has(a))continue;
      const[hg,ag]=res[k],th=T[idxMap.get(h)],ta=T[idxMap.get(a)];if(th&&ta){th.h2h+=hg-ag;ta.h2h+=ag-hg}}}
  return T.sort((a,b)=>b.Pts-a.Pts||b.h2h-a.h2h||(b.GF-b.GA)-(a.GF-a.GA)||b.GF-a.GF||a.name.localeCompare(b.name,'tr'));
}


// === Unified CM 03/04 5 Hz Int16Array Tape Viewer (100% EXACT single source of truth!) ===
function openLiveCMOverlay(rep,H,A,mpd){
  if(!rep||!rep.length||!H||!A)return;
  if(!rep._isCMTape){alert('Play a new match to record a 5 Hz CM 2D spatial tape!');return}
  const old=document.getElementById('cmLiveOvl');if(old){if(old._cleanup)old._cleanup();old.remove()}
  const KITS={
    galatasaray:['#eab308','#b91c1c'],fenerbahce:['#0f2557','#facc15'],besiktas:['#111827','#f8fafc'],
    trabzonspor:['#7f1d1d','#38bdf8'],basaksehir:['#ea580c','#1e3a8a'],samsunspor:['#dc2626','#f8fafc'],
    goztepe:['#eab308','#dc2626'],konyaspor:['#15803d','#f8fafc'],rizespor:['#15803d','#2563eb'],
    alanyaspor:['#f97316','#16a34a'],antalyaspor:['#dc2626','#f8fafc'],kayserispor:['#eab308','#dc2626'],
    gaziantep:['#dc2626','#111827'],kasimpasa:['#1d4ed8','#f8fafc'],eyupspor:['#6b21a8','#eab308'],
    kocaelispor:['#15803d','#111827'],genclerbirligi:['#dc2626','#111827'],karagumruk:['#dc2626','#111827'],
    amed:['#15803d','#dc2626'],sakaryaspor:['#15803d','#111827'],bodrum:['#15803d','#f8fafc'],
    bandirma:['#7f1d1d','#f8fafc'],corum:['#dc2626','#111827'],erzurumspor:['#0284c7','#f8fafc'],
    igdir:['#15803d','#f8fafc'],sivasspor:['#dc2626','#f8fafc'],hatayspor:['#7f1d1d','#f8fafc'],
    adana:['#1d4ed8','#38bdf8'],van:['#dc2626','#111827'],boluspor:['#dc2626','#f8fafc'],
    pendikspor:['#dc2626','#f8fafc'],manisa:['#111827','#f8fafc'],umraniyespor:['#dc2626','#f8fafc'],
    istanbulspor:['#eab308','#111827'],sariyer:['#1d4ed8','#f8fafc'],keciorengucu:['#6b21a8','#f8fafc'],
    erokspor:['#15803d','#eab308'],serik:['#15803d','#f8fafc']
  };
  const norm=s=>String(s||'').toLowerCase().replace(/ı/g,'i').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ş/g,'s').replace(/ö/g,'o').replace(/ç/g,'c').replace(/İ/g,'i');
  const hexRgb=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
  const colD=(a,b)=>{const X=hexRgb(a),Y=hexRgb(b);return Math.hypot(X[0]-Y[0],X[1]-Y[1],X[2]-Y[2])};
  const luma=h=>{const c=hexRgb(h);return 0.299*c[0]+0.587*c[1]+0.114*c[2]};
  const gKit=(nm,fb)=>{const n=norm(nm);for(const k in KITS)if(n.includes(k))return KITS[k].slice();return fb.slice()};
  const kH=gKit(H.name,['#eab308','#b91c1c']);let kA=gKit(A.name,['#0f2557','#38bdf8']);
  if(colD(kH[0],kA[0])<95&&colD(kH[1],kA[1])<110)kA=colD(kH[0],'#f8fafc')>140?['#f8fafc','#1e293b']:['#0f172a','#38bdf8'];
  const kits=[kH,kA],gkCols=['#16a34a','#f97316'];
  const frames=rep.frames,isFlat=!!rep.flat,STR=rep.stride||50,n=rep.length,evLog=rep.evLog||[],subLog=rep.subLog||[];
  const offG=rep._g||[0,0],offS=rep._s||null,offExt=rep._ext||null;
  const cl=(v,a,b)=>v<a?a:(v>b?b:v),lr=(a,b,t)=>a+(b-a)*t;
  const lerpA=(a,b,t)=>{let d=b-a;while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;return a+d*t};
  const fmt=s=>{s=Math.max(0,Math.floor(s));return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`};
  const goalFrames=evLog.filter(e=>e[3]===1).map(e=>e[0]);
  const hiFrames=evLog.filter(e=>e[3]===1||/shoots|PENALTY|CORNER|RED CARD|saves/.test(e[2])).map(e=>e[0]);
  const ovl=document.createElement('div');
  ovl.id='cmLiveOvl';
  ovl.style.cssText='position:fixed;inset:0;z-index:99999;background:#0b130f;color:#e5e7eb;display:flex;flex-direction:column;align-items:center;padding:10px;gap:8px;overflow:auto;font:600 13px system-ui,sans-serif';
  ovl.innerHTML=`
    <style>
      #cmLiveOvl button,#cmLiveOvl select{background:#1b2a24;color:#e5e7eb;border:1px solid #355245;border-radius:6px;padding:5px 10px;font:600 12px system-ui,sans-serif;cursor:pointer}
      #cmLiveOvl button.act{background:#15803d;border-color:#4ade80;color:#fff}
      #cmLiveOvl .cmtbl{width:100%;border-collapse:collapse;font:500 11px system-ui,sans-serif}
      #cmLiveOvl .cmtbl th,#cmLiveOvl .cmtbl td{padding:4px 5px;text-align:right;border-bottom:1px solid #1f332a;white-space:nowrap}
      #cmLiveOvl .cmtbl th{position:sticky;top:0;background:#182721;color:#fde047;cursor:pointer}
      #cmLiveOvl .cmtbl th.l,#cmLiveOvl .cmtbl td.l{text-align:left}
    </style>
    <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:center;width:100%;max-width:1360px">
      <button id="cmPlay">Pause</button><button id="cmSkip">Skip Intro</button>
      <select id="cmSpd"><option value="1">1x (IRL)</option><option value="2">2x</option><option value="4" selected>4x</option><option value="8">8x</option><option value="16">16x</option><option value="32">32x</option></select>
      <input type="range" id="cmScr" min="0" max="${n-1}" value="0" style="width:200px">
      <button id="cmFeet" class="act">Feet: ON</button>
      <button id="cmNames">Names: All</button>
      <button id="cmPrevG">◀ Goal</button>
      <button id="cmNextG">Goal ▶</button>
      <button id="cmNextH">Highlight ▶</button>
      <button id="cmStatsBtn">Official Stats</button>
      <button id="cmClose" style="background:#7f1d1d;border-color:#ef4444">Close (Esc)</button>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;align-items:flex-start;width:100%;max-width:1380px">
      <div style="flex:1 1 680px;max-width:980px;display:flex;flex-direction:column;gap:6px">
        <canvas id="cmCvs" width="1020" height="663" style="width:100%;height:auto;border-radius:6px;background:#213813;box-shadow:0 8px 28px rgba(0,0,0,.55)"></canvas>
        <div id="cmLog" style="background:#101a16;border:1px solid #263f35;border-radius:6px;padding:6px 10px;height:110px;overflow-y:auto;font:500 12px/1.4 system-ui,sans-serif;color:#cbd5e1"></div>
        <div style="font-size:11px;color:#4ade80;text-align:center">${rep.hz||4} Hz Exact CM 03/04 Tape (Single Engine) (${n} real slices · Final: ${offG[0]}-${offG[1]}). Single source of truth — 100% identical to Match Report &amp; League Table.</div>
      </div>
      <div id="cmPan" style="flex:0 0 460px;max-width:100%;background:#111c17;border:1px solid #2d493d;border-radius:8px;padding:8px;display:none;flex-direction:column;gap:6px;max-height:740px">
        <div style="display:flex;gap:5px;align-items:center">
          <button id="cmTabH" class="act">${esc(H.name)}</button>
          <button id="cmTabA">${esc(A.name)}</button>
          <button id="cmTabM">Match Summary</button>
          <button id="cmPanX" style="margin-left:auto">Close</button>
        </div>
        <div id="cmPBody" style="overflow:auto;max-height:660px"></div>
      </div>
    </div>`;
  document.body.appendChild(ovl);{const _sk=ovl.querySelector('#cmSkip');if(_sk)_sk.onclick=()=>{inIntro=false;introT=6.0;_sk.style.display='none'};}
  const cvs=ovl.querySelector('#cmCvs'),ctx=cvs.getContext('2d');
  const W=cvs.width,Hgt=cvs.height,PX=32,PY=30,PW=W-PX*2,PH=Hgt-PY*2,PW_M=100,PH_M=65,GY=32.5,G_TOP=28.84,G_BOT=36.16;
  const sx=x=>PX+x/PW_M*PW,sy=y=>PY+y/PH_M*PH,sr=r=>r/PW_M*PW;
  const angMem=new Float32Array(22);
  let fIdx=0,lastTs=0,speed=4,playing=true,showFeet=true,showNames=1,statsOpen=false,statsTab='H',sortCol=7,sortDir=-1,lastEvCnt=-1,alive=true,rafId=null,inIntro=true,introT=0;
  const baseMeta=rep.meta||{},mCache={};for(let k=0;k<22;k++)if(baseMeta[k])mCache[k]=baseMeta[k].slice();
  let lastSubF=-1;
  const syncMeta=f=>{
    if(!subLog.length||f===lastSubF)return mCache;
    lastSubF=f;for(let k=0;k<22;k++)if(baseMeta[k])mCache[k]=baseMeta[k].slice();
    for(const sb of subLog)if(sb[0]<=f)mCache[sb[1]]=[sb[1]>=11?1:0,0,sb[3],sb[4],sb[2]];
    return mCache;
  };
  const drawPitch=half2=>{
    ctx.fillStyle='#213813';ctx.fillRect(0,0,W,Hgt);ctx.fillStyle='#355b1b';ctx.fillRect(PX,PY,PW,PH);
    ctx.fillStyle='rgba(255,255,255,0.045)';for(let k=0;k<12;k+=2)ctx.fillRect(PX+k*PW/12,PY,PW/12,PH);
    ctx.strokeStyle='rgba(255,255,255,0.78)';ctx.lineWidth=1.6;ctx.strokeRect(PX,PY,PW,PH);
    ctx.beginPath();ctx.moveTo(sx(50),PY);ctx.lineTo(sx(50),PY+PH);ctx.stroke();
    ctx.beginPath();ctx.arc(sx(50),sy(GY),sr(9.15),0,Math.PI*2);ctx.stroke();
    ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(sx(50),sy(GY),2.3,0,Math.PI*2);ctx.fill();
    ctx.strokeRect(PX,sy(12.35),sr(16.5),PH*(40.3/65));ctx.strokeRect(sx(83.5),sy(12.35),sr(16.5),PH*(40.3/65));
    ctx.strokeRect(PX,sy(23.35),sr(5.5),PH*(18.3/65));ctx.strokeRect(sx(94.5),sy(23.35),sr(5.5),PH*(18.3/65));
    ctx.beginPath();ctx.arc(sx(11),sy(GY),2.2,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.arc(sx(89),sy(GY),2.2,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.arc(sx(11),sy(GY),sr(9.15),-0.92,0.92);ctx.stroke();ctx.beginPath();ctx.arc(sx(89),sy(GY),sr(9.15),Math.PI-0.92,Math.PI+0.92);ctx.stroke();
    const gT=sy(G_TOP),gH=sy(G_BOT)-gT;ctx.fillStyle='rgba(255,255,255,0.22)';ctx.fillRect(PX-15,gT,15,gH);ctx.fillRect(PX+PW,gT,15,gH);
    ctx.strokeStyle='#fff';ctx.lineWidth=1.8;ctx.strokeRect(PX-15,gT,15,gH);ctx.strokeRect(PX+PW,gT,15,gH);
    const lNm=half2?A.name:H.name,rNm=half2?H.name:A.name;
    ctx.font='700 11px system-ui';ctx.textBaseline='middle';
    ctx.textAlign='left';ctx.fillStyle=kits[half2?1:0][0];ctx.fillText(`${String(lNm).slice(0,16)} ▸`,PX+2,14);
    ctx.textAlign='right';ctx.fillStyle=kits[half2?0:1][0];ctx.fillText(`◂ ${String(rNm).slice(0,16)}`,W-PX-2,14);
  };
  const dOff=(x,y,l)=>{const cx=sx(x),cy=sy(y);ctx.fillStyle='#6b1d35';ctx.beginPath();ctx.arc(cx,cy,7.5,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=1.4;ctx.stroke();ctx.fillStyle='#fff';ctx.font='800 8px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(l,cx,cy+0.5)};
  const drawCeremony=ct=>{
    drawPitch(false);const walk=ct>3.8?cl((ct-3.8)/2.2,0,1):0,eW=walk*walk*(3-2*walk),mNow=syncMeta(0),pR=10.5;
    for(let k=0;k<22;k++){const o=k*2,fx=frames[o]/10,fy=frames[o+1]/10,sd=k<11?0:1,idx=k%11;
      const lx=sd===0?47.2:52.8,ly=16+idx*3.25,x=lr(lx,fx,eW),y=lr(ly,fy,eW),cx=sx(x),cy=sy(y),m=mNow[k]||[sd,0,k+1,'',''],c1=kits[sd][0],c2=kits[sd][1],isGK=m[1]===1;
      if(walk<0.1){ctx.strokeStyle=`rgba(250,204,21,${0.18+0.12*Math.sin(ct*4)})`;ctx.lineWidth=2;ctx.beginPath();ctx.arc(cx,cy,pR+3.5,0,Math.PI*2);ctx.stroke()}
      ctx.fillStyle='rgba(0,0,0,0.34)';ctx.beginPath();ctx.ellipse(cx+1.2,cy+2.6,pR*0.95,pR*0.55,0,0,Math.PI*2);ctx.fill();
      ctx.save();ctx.beginPath();ctx.arc(cx,cy,pR,0,Math.PI*2);ctx.clip();if(isGK){ctx.fillStyle=gkCols[sd];ctx.fillRect(cx-pR,cy-pR,pR*2,pR*2);ctx.fillStyle=c1;ctx.fillRect(cx-pR,cy+pR*0.32,pR*2,pR*0.68)}else{ctx.fillStyle=c1;ctx.fillRect(cx-pR,cy-pR,pR*2,pR*2);ctx.fillStyle=c2;ctx.fillRect(cx-pR+2.5,cy-pR,4.4,pR*2);ctx.fillRect(cx+3,cy-pR,4.4,pR*2)}ctx.restore();
      ctx.strokeStyle='#0b1220';ctx.lineWidth=1.7;ctx.beginPath();ctx.arc(cx,cy,pR,0,Math.PI*2);ctx.stroke();
      const lb=isGK?'GK':String(m[2]||'');ctx.font='800 9px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=(isGK||luma(c1)<135)?'#fff':'#0b1220';ctx.fillText(lb,cx,cy+0.2);}
    dOff(50,12,'R');dOff(48.8,14.2,'A');dOff(51.2,14.2,'A');
    ctx.fillStyle='rgba(15,23,42,0.88)';ctx.fillRect(W/2-210,PY+14,420,30);ctx.strokeStyle='#facc15';ctx.lineWidth=1.5;ctx.strokeRect(W/2-210,PY+14,420,30);
    ctx.fillStyle='#fde047';ctx.font='800 13px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(ct<3.8?`★ ${String(H.name).slice(0,14)} vs ${String(A.name).slice(0,14)} — Anthem Ceremony ★`:'Players taking kickoff positions…',W/2,PY+29);
  };
  const drawAt=fi=>{
    const i=cl(Math.floor(fi),0,n-1),j=Math.min(n-1,i+1),t=cl(fi-i,0,1);
    const ba=isFlat?i*STR:0,bb=isFlat?j*STR:0,a=isFlat?frames:frames[i],b=isFlat?frames:frames[j];
    const half2=(a[ba+48]&1)!==0,own=a[ba+47];
    const bax=a[ba+44]/10,bay=a[ba+45]/10,bbx=b[bb+44]/10,bby=b[bb+45]/10;
    const ballJump=Math.hypot(bbx-bax,bby-bay)>12;
    const bx=ballJump?(t<0.5?bax:bbx):lr(bax,bbx,t),by=ballJump?(t<0.5?bay:bby):lr(bay,bby,t),bz=lr(a[ba+46]/100,b[bb+46]/100,t);
    drawPitch(half2);
    const hXs=[],aXs=[],mNow=syncMeta(i);
    const pR=10.5;
    for(let k=0;k<22;k++){
      const o=k*2;if(a[ba+o]<-900)continue;
      const x0=a[ba+o]/10,y0=a[ba+o+1]/10,x1=b[bb+o]>-900?b[bb+o]/10:x0,y1=b[bb+o]>-900?b[bb+o+1]/10:y0;
      const playerJump=Math.hypot(x1-x0,y1-y0)>4;
      const x=playerJump?(t<0.5?x0:x1):lr(x0,x1,t),y=playerJump?(t<0.5?y0:y1):lr(y0,y1,t);
      if(k<11)hXs.push(x);else aXs.push(x);
      const tA=playerJump?Math.atan2(by-y,bx-x):(Math.hypot(x1-x0,y1-y0)>0.03?Math.atan2(y1-y0,x1-x0):Math.atan2(by-y,bx-x));
      angMem[k]=lerpA(angMem[k],tA,0.35);
    }
    hXs.sort((u,v)=>u-v);aXs.sort((u,v)=>u-v);
    dOff(half2?(hXs[hXs.length-2]??75):(hXs[1]??25),-1.8,'A');
    dOff(half2?(aXs[1]??25):(aXs[aXs.length-2]??75),66.8,'A');
    dOff(cl(50+(bx-50)*0.55,14,86),cl(GY+(by-GY)*0.45+9,12,53),'H');
    for(let k=0;k<22;k++){
      const o=k*2;if(a[ba+o]<-900)continue;
      const x0=a[ba+o]/10,y0=a[ba+o+1]/10,x1=b[bb+o]>-900?b[bb+o]/10:x0,y1=b[bb+o]>-900?b[bb+o+1]/10:y0;
      const playerJump=Math.hypot(x1-x0,y1-y0)>4;
      const x=playerJump?(t<0.5?x0:x1):lr(x0,x1,t),y=playerJump?(t<0.5?y0:y1):lr(y0,y1,t),m=mNow[k]||[k<11?0:1,0,k+1,'',''];
      const sd=m[0],isGK=m[1]===1,cx=sx(x),cy=sy(y),c1=kits[sd][0],c2=kits[sd][1];
      ctx.fillStyle='rgba(0,0,0,0.34)';ctx.beginPath();ctx.ellipse(cx+1.2,cy+2.6,pR*0.95,pR*0.55,0,0,Math.PI*2);ctx.fill();
      if(showFeet)for(const sg of[-0.62,0.62]){const fx=cx+Math.cos(angMem[k]+sg)*(pR+2.2),fy=cy+Math.sin(angMem[k]+sg)*(pR+2.2);ctx.fillStyle='#0f172a';ctx.beginPath();ctx.arc(fx,fy,2.8,0,Math.PI*2);ctx.fill();ctx.fillStyle='#f8fafc';ctx.beginPath();ctx.arc(fx,fy,1.5,0,Math.PI*2);ctx.fill()}
      ctx.save();ctx.beginPath();ctx.arc(cx,cy,pR,0,Math.PI*2);ctx.clip();
      if(isGK){ctx.fillStyle=gkCols[sd];ctx.fillRect(cx-pR,cy-pR,pR*2,pR*2);ctx.fillStyle=c1;ctx.fillRect(cx-pR,cy+pR*0.32,pR*2,pR*0.68)}
      else{ctx.fillStyle=c1;ctx.fillRect(cx-pR,cy-pR,pR*2,pR*2);ctx.fillStyle=c2;ctx.fillRect(cx-pR+2.5,cy-pR,4.4,pR*2);ctx.fillRect(cx+3,cy-pR,4.4,pR*2)}
      ctx.restore();
      ctx.strokeStyle=(k===own)?'#facc15':'#0b1220';ctx.lineWidth=(k===own)?2.4:1.7;ctx.beginPath();ctx.arc(cx,cy,pR,0,Math.PI*2);ctx.stroke();
      const lb=isGK?'GK':String(m[2]||'');
      ctx.font='800 9px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillStyle='rgba(0,0,0,0.85)';ctx.fillText(lb,cx+0.7,cy+0.7);
      ctx.fillStyle=(isGK||luma(c1)<135)?'#fff':'#0b1220';ctx.fillText(lb,cx,cy+0.2);
      if(showNames===1||(showNames===0&&k===own)){ctx.font='700 10px system-ui';ctx.textBaseline='top';ctx.fillStyle='rgba(0,0,0,0.9)';ctx.fillText(m[4]||'',cx+0.9,cy+pR+2.7);ctx.fillStyle='#f8fafc';ctx.fillText(m[4]||'',cx,cy+pR+2)}
    }
    const pxb=sx(bx),pyb=sy(by),br=4.8+bz*0.58;
    ctx.fillStyle=`rgba(0,0,0,${Math.max(0.16,0.52-bz*0.065)})`;ctx.beginPath();ctx.ellipse(pxb+bz*1.3,pyb+bz*1.8,Math.max(2.4,br*0.85-bz*0.25),Math.max(1.6,br*0.55-bz*0.15),0,0,Math.PI*2);ctx.fill();
    /* crisp CM 03/04 white ball (no cloud trail) */
    ctx.fillStyle='#f8fafc';ctx.strokeStyle='#0f172a';ctx.lineWidth=1.15;ctx.beginPath();ctx.arc(pxb,pyb-bz*2.1,br,0,6.2832);ctx.fill();ctx.stroke();ctx.fillStyle='rgba(15,23,42,0.22)';ctx.beginPath();ctx.arc(pxb+br*0.26,pyb-bz*2.1+br*0.28,br*0.42,0,6.2832);ctx.fill();ctx.fillStyle='rgba(255,255,255,0.95)';ctx.beginPath();ctx.arc(pxb-br*0.28,pyb-bz*2.1-br*0.28,br*0.30,0,6.2832);ctx.fill();
    if(rep.offsideLog&&rep.offsideLog.length){for(let _ok=rep.offsideLog.length-1;_ok>=0;_ok--){const _oe=rep.offsideLog[_ok];if(_oe[0]<=i&&i-_oe[0]<=16){const _ox=sx(_oe[1]),_pxo=sx(_oe[2]),_pyo=sy(_oe[3]);ctx.save();ctx.strokeStyle='#f59e0b';ctx.lineWidth=2;ctx.setLineDash([7,5]);ctx.beginPath();ctx.moveTo(_ox,sy(0));ctx.lineTo(_ox,sy(65));ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='rgba(245,158,11,0.95)';ctx.fillRect(_pxo-24,_pyo-22,48,14);ctx.fillStyle='#0f172a';ctx.font='bold 9px sans-serif';ctx.textAlign='center';ctx.fillText('OFFSIDE',_pxo,_pyo-12);ctx.restore();break}}}
    let hg=rep.baseScore?rep.baseScore[0]:0,ag=rep.baseScore?rep.baseScore[1]:0;for(const e of evLog)if(e[0]<=i&&e[3]===1){const nm=(e[2]||'').match(/(\d+)-(\d+)/);if(nm){hg=+nm[1];ag=+nm[2]}}
    ctx.fillStyle='rgba(0,0,0,0.52)';ctx.fillRect(PX+6,PY+6,68,22);ctx.font='700 17px monospace';ctx.textAlign='left';ctx.textBaseline='top';ctx.fillStyle='#facc15';ctx.fillText(fmt(a[ba+49]),PX+11,PY+8);
    ctx.fillStyle='rgba(15,23,42,0.86)';ctx.fillRect(W/2-115,4,230,20);ctx.fillStyle=kits[0][0];ctx.fillRect(W/2-115,4,6,20);ctx.fillStyle=kits[1][0];ctx.fillRect(W/2+109,4,6,20);
    ctx.fillStyle='#fff';ctx.font='800 12px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(`${String(H.name).slice(0,12)}  ${hg} - ${ag}  ${String(A.name).slice(0,12)}`,W/2,14.5);
    let lastE=null,cntE=0;for(const e of evLog){if(e[0]<=i){lastE=e;cntE++}else break}
    if(lastE&&(i-lastE[0])<18){ctx.font='700 12px system-ui';const bw=Math.min(PW-24,ctx.measureText(lastE[2]).width+22);ctx.fillStyle=lastE[3]?'rgba(22,163,74,0.94)':'rgba(15,23,42,0.84)';ctx.fillRect(W/2-bw/2,PY+8,bw,22);ctx.fillStyle='#fff';ctx.fillText(lastE[2],W/2,PY+19.5)}
    const scr=ovl.querySelector('#cmScr');if(scr)scr.value=String(i);
    if(cntE!==lastEvCnt){lastEvCnt=cntE;const rec=evLog.slice(Math.max(0,cntE-20),cntE).reverse();ovl.querySelector('#cmLog').innerHTML=rec.map(e=>`<div style="border-bottom:1px dashed #22352c;padding:2px 0;${e[3]?'color:#4ade80;font-weight:700':''}"><b style="color:#facc15;margin-right:6px">${e[1]}'</b>${esc(e[2])}</div>`).join('')}
  };
  let _lastStFrame=-1,_possFrame=-1,_possH=0,_possA=0;
  const _sLogArr=rep.statLog||null;
  const _possAt=fi=>{
    fi=cl(Math.floor(fi),0,n-1);
    if(fi<_possFrame){_possFrame=-1;_possH=0;_possA=0}
    for(let f=_possFrame+1;f<=fi;f++){
      const o=isFlat?f*STR+47:47,ov=isFlat?frames[o]:(frames[f]&&frames[f][o]);
      if(ov>=0){if(ov<11)_possH++;else _possA++}
    }
    _possFrame=fi;return[_possH,_possA];
  };
  const _calcLive=(fi)=>{
    const tm={gl:[0,0],sh:[0,0],so:[0,0],xg:[0,0],pa:[0,0],po:[0,0],cr:[0,0],dr:[0,0],tk:[0,0],in:[0,0],co:[0,0],fk:[0,0],fl:[0,0],pn:[0,0],of:[0,0],bl:[0,0],sv:[0,0]};
    const pl=[{},{}];
    if(_sLogArr){for(let k=0;k<_sLogArr.length;k++){const e=_sLogArr[k];if(e[0]>fi)break;const sd=e[1],sl=e[2],ky=e[3],vl=e[4];if(tm[ky])tm[ky][sd]+=vl;if(sl>=0){let o=pl[sd][sl];if(!o)o=pl[sd][sl]={sh:0,so:0,xg:0,pa:0,po:0,cr:0,dr:0,tk:0,in:0,bl:0,sv:0,gl:0};if(o[ky]!=null)o[ky]+=vl}}}
    return{tm,pl,poss:_possAt(fi)};
  };
  const renderStats=()=>{
    if(!statsOpen)return;const box=ovl.querySelector('#cmPBody');
    const curFi=Math.floor(fIdx),isLive=!!_sLogArr&&curFi<n-2;
    const pct=(o,t)=>t?Math.round(o/t*100)+'%':'-';
    if(statsTab==='M'){
      const row=(l,a,b)=>`<tr><td>${a}</td><td style="text-align:center;color:#cbd5e1">${l}</td><td class="l">${b}</td></tr>`;
      if(isLive){
        const {tm,poss}=_calcLive(curFi);
        const tp=poss[0]+poss[1],p0=tp?Math.round(poss[0]/tp*100):50;
        box.innerHTML=`<table class="cmtbl"><thead><tr><th>${esc(H.name)}</th><th style="text-align:center">LIVE (${Math.min(120,Math.floor(curFi/Math.max(1,rep.hz||5)/60))}')</th><th class="l">${esc(A.name)}</th></tr></thead><tbody>`
          +row('Goals',tm.gl[0],tm.gl[1])+row('xG',tm.xg[0].toFixed(2),tm.xg[1].toFixed(2))
          +row('Possession',p0+'%',(100-p0)+'%')+row('Shots',tm.sh[0],tm.sh[1])+row('On Target',tm.so[0],tm.so[1])
          +row('Passes (Acc%)',`${tm.pa[0]} (${pct(tm.po[0],tm.pa[0])})`,`${tm.pa[1]} (${pct(tm.po[1],tm.pa[1])})`)
          +row('Crosses',tm.cr[0],tm.cr[1])+row('Dribbles',tm.dr[0],tm.dr[1])+row('Tackles',tm.tk[0],tm.tk[1])+row('Interceptions',tm.in[0],tm.in[1])
          +row('Corners',tm.co[0],tm.co[1])+row('Free Kicks',tm.fk[0],tm.fk[1])+row('Penalties',tm.pn[0],tm.pn[1])+row('Offsides',tm.of[0],tm.of[1])+row('Blocks',tm.bl[0],tm.bl[1])+row('Saves',tm.sv[0],tm.sv[1])+row('Fouls',tm.fl[0],tm.fl[1])+'</tbody></table>';return;
      }
      const p0=offS?Math.round((offS.share?.[0]||0.5)*100):50;
      const ex=(k,l)=>offExt&&offExt[k]?row(l,offExt[k][0],offExt[k][1]):'';
      box.innerHTML=`<table class="cmtbl"><thead><tr><th>${esc(H.name)}</th><th style="text-align:center">Official Stat</th><th class="l">${esc(A.name)}</th></tr></thead><tbody>`
        +row('Goals',offG[0],offG[1])+(offS?row('xG',(offS.xg?.[0]||0).toFixed(2),(offS.xg?.[1]||0).toFixed(2)):'')
        +row('Possession',p0+'%',(100-p0)+'%')+ex('shots','Shots')+ex('sot','On Target')
        +(offExt&&offExt.passes?row('Passes (Acc%)',`${offExt.passes[0]} (${pct(offExt.passesOk[0],offExt.passes[0])})`,`${offExt.passes[1]} (${pct(offExt.passesOk[1],offExt.passes[1])})`):'')
        +ex('crosses','Crosses')+ex('dribbles','Dribbles')+ex('tackles','Tackles')+ex('interceptions','Interceptions')
        +ex('corners','Corners')+ex('freeKicks','Free Kicks')+ex('pens','Penalties')+ex('offsides','Offsides')+ex('blocks','Blocks')+ex('saves','Saves')
        +(offS?row('Fouls',offS.fouls?.[0]||0,offS.fouls?.[1]||0):'')+'</tbody></table>';return;
    }
    if(!mpd){box.innerHTML='<div style="padding:12px;color:#94a3b8">No official player stats available.</div>';return}
    const sd=statsTab==='H'?0:1;
    if(isLive){
      const {pl}=_calcLive(curFi),curMinV=Math.min(120,Math.floor(curFi/Math.max(1,rep.hz||5)/60)),metaNow=syncMeta(curFi),subStart=new Map();
      for(const sb of subLog)if(sb[0]<=curFi)subStart.set(sb[1],sb[0]);
      const cols=[[0,'Player',1],[1,'Pos',1],[2,'Min'],[4,'Sh'],[5,'SOT'],[6,'xG'],[7,'Pas'],[99,'%'],[9,'Cro'],[10,'Drb'],[12,'Tck'],[13,'Int'],[16,'Blk'],[17,'Sv']];
      const liveRows=[];
      for(let slot=0;slot<22;slot++){
        const m=metaNow[slot];if(!m||m[0]!==sd)continue;
        const startF=subStart.get(slot),mins=startF==null?curMinV:Math.max(0,curMinV-Math.floor(startF/Math.max(1,rep.hz||5)/60));
        const o=pl[sd][slot%11]||{sh:0,so:0,xg:0,pa:0,po:0,cr:0,dr:0,tk:0,in:0,bl:0,sv:0,gl:0};
        liveRows.push([m[4],m[3],mins,0,o.sh,o.so,o.xg,o.pa,o.po,o.cr,o.dr,0,o.tk,o.in,0,0,o.bl,o.sv]);
      }
      const vOf=(r,c)=>c===99?(r[7]?r[8]/r[7]:-1):r[c];
      liveRows.sort((a,b)=>{const va=vOf(a,sortCol),vb=vOf(b,sortCol);return typeof va==='string'?va.localeCompare(vb)*sortDir:(va-vb)*sortDir});
      box.innerHTML=`<table class="cmtbl"><thead><tr>${cols.map(([c,l,isL])=>`<th${isL?' class="l"':''} data-c="${c}">${l}${sortCol===c?(sortDir<0?'▼':'▲'):''}</th>`).join('')}</tr></thead><tbody>${liveRows.map(r=>`<tr><td class="l"><b>${esc(r[0])}</b></td><td class="l">${esc(r[1])}</td><td>${r[2]}'</td><td>${r[4]}</td><td>${r[5]}</td><td>${r[6].toFixed(2)}</td><td>${r[7]}</td><td>${pct(r[8],r[7])}</td><td>${r[9]}</td><td>${r[10]}</td><td>${r[12]}</td><td>${r[13]}</td><td>${r[16]}</td><td>${r[17]}</td></tr>`).join('')}</tbody></table>`;
      box.querySelectorAll('th[data-c]').forEach(el=>el.onclick=()=>{const c=+el.dataset.c;if(sortCol===c)sortDir=-sortDir;else{sortCol=c;sortDir=c<=1?1:-1}renderStats()});return;
    }
    const cols=[[0,'Player',1],[1,'Pos',1],[2,'Min'],[3,'Rat'],[4,'Sh'],[5,'SOT'],[6,'xG'],[7,'Pas'],[99,'%'],[9,'Cro'],[10,'Drb'],[12,'Tck'],[13,'Int'],[16,'Blk'],[17,'Sv']];
    const vOf=(r,c)=>c===99?(r[7]?r[8]/r[7]:-1):r[c];
    const rows=(mpd[sd]||[]).slice().sort((a,b)=>{const va=vOf(a,sortCol),vb=vOf(b,sortCol);return typeof va==='string'?va.localeCompare(vb)*sortDir:(va-vb)*sortDir||(b[2]-a[2])});
    box.innerHTML=`<table class="cmtbl"><thead><tr>${cols.map(([c,l,isL])=>`<th${isL?' class="l"':''} data-c="${c}">${l}${sortCol===c?(sortDir<0?'▼':'▲'):''}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr><td class="l"><b>${esc(r[0])}</b></td><td class="l">${esc(r[1])}</td><td>${r[2]}'</td><td style="color:${r[3]>=7?'#4ade80':r[3]<5.6?'#f87171':'#e5e7eb'};font-weight:700">${r[3]?r[3].toFixed(1):'-'}</td><td>${r[4]}</td><td>${r[5]}</td><td>${r[6].toFixed(2)}</td><td>${r[7]}</td><td>${pct(r[8],r[7])}</td><td>${r[9]}</td><td>${r[10]}</td><td>${r[12]}</td><td>${r[13]}</td><td>${r[16]}</td><td>${r[17]}</td></tr>`).join('')}</tbody></table>`;
    box.querySelectorAll('th[data-c]').forEach(el=>el.onclick=()=>{const c=+el.dataset.c;if(sortCol===c)sortDir=-sortDir;else{sortCol=c;sortDir=c<=1?1:-1}renderStats()});
  };
  const step=ts=>{
    if(!alive)return;if(!lastTs)lastTs=ts;const dSec=Math.min(0.1,(ts-lastTs)/1000);lastTs=ts;
    if(inIntro){if(playing){introT+=dSec;if(introT>=6.0){inIntro=false;const _sk=ovl.querySelector('#cmSkip');if(_sk)_sk.style.display='none'}}drawCeremony(introT);rafId=requestAnimationFrame(step);return;}
    if(playing){fIdx+=dSec*speed*(rep.hz||4);if(fIdx>=n-1){fIdx=n-1;drawAt(fIdx);playing=false;ovl.querySelector('#cmPlay').textContent='Play';if(statsOpen)renderStats();return}if(statsOpen&&Math.abs(Math.floor(fIdx)-_lastStFrame)>=5){_lastStFrame=Math.floor(fIdx);renderStats()}}
    drawAt(fIdx);rafId=requestAnimationFrame(step);
  };
  const cleanup=()=>{alive=false;if(rafId)cancelAnimationFrame(rafId);document.removeEventListener('keydown',onKey)};
  const onKey=e=>{if(e.key==='Escape'){cleanup();ovl.remove()}};
  ovl._cleanup=cleanup;document.addEventListener('keydown',onKey);
  ovl.querySelector('#cmClose').onclick=()=>{cleanup();ovl.remove()};
  ovl.querySelector('#cmPlay').onclick=e=>{playing=!playing;e.target.textContent=playing?'Pause':'Play';if(playing&&fIdx>=n-2)fIdx=0;lastTs=0};
  ovl.querySelector('#cmSpd').onchange=e=>{speed=+e.target.value||4};
  ovl.querySelector('#cmScr').oninput=e=>{playing=false;ovl.querySelector('#cmPlay').textContent='Play';fIdx=cl(+e.target.value||0,0,n-1);drawAt(fIdx);if(statsOpen)renderStats()};
  ovl.querySelector('#cmFeet').onclick=e=>{showFeet=!showFeet;e.target.textContent=showFeet?'Feet: ON':'Feet: OFF';e.target.classList.toggle('act',showFeet)};
  ovl.querySelector('#cmNames').onclick=e=>{showNames=(showNames+1)%2;e.target.textContent=showNames===0?'Names: Active':'Names: All'};
  ovl.querySelector('#cmPrevG').onclick=()=>{if(!goalFrames.length)return;let t=goalFrames[0];for(let k=goalFrames.length-1;k>=0;k--)if(goalFrames[k]<fIdx-25){t=goalFrames[k];break}fIdx=Math.max(0,t-45);drawAt(fIdx);if(statsOpen)renderStats()};
  ovl.querySelector('#cmNextG').onclick=()=>{if(!goalFrames.length)return;let t=goalFrames[goalFrames.length-1];for(let k=0;k<goalFrames.length;k++)if(goalFrames[k]>fIdx+10){t=goalFrames[k];break}fIdx=Math.max(0,t-45);drawAt(fIdx);if(statsOpen)renderStats()};
  ovl.querySelector('#cmNextH').onclick=()=>{if(!hiFrames.length)return;let t=hiFrames[0];for(let k=0;k<hiFrames.length;k++)if(hiFrames[k]>fIdx+15){t=hiFrames[k];break}fIdx=Math.max(0,t-35);drawAt(fIdx);if(statsOpen)renderStats()};
  const pan=ovl.querySelector('#cmPan'),bSt=ovl.querySelector('#cmStatsBtn');
  const tg=f=>{statsOpen=f!==undefined?f:!statsOpen;pan.style.display=statsOpen?'flex':'none';bSt.classList.toggle('act',statsOpen);if(statsOpen)renderStats()};
  bSt.onclick=()=>tg();ovl.querySelector('#cmPanX').onclick=()=>tg(false);
  const sTab=t=>{statsTab=t;ovl.querySelector('#cmTabH').classList.toggle('act',t==='H');ovl.querySelector('#cmTabA').classList.toggle('act',t==='A');ovl.querySelector('#cmTabM').classList.toggle('act',t==='M');renderStats()};
  ovl.querySelector('#cmTabH').onclick=()=>sTab('H');ovl.querySelector('#cmTabA').onclick=()=>sTab('A');ovl.querySelector('#cmTabM').onclick=()=>sTab('M');
  drawAt(0);rafId=requestAnimationFrame(step);
}
