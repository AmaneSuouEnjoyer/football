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

function playCupDay(md,applyFatigue){
  if(!L.cup||md.played)return;
  const cup=L.cup,ties=md.type==='prelim'?cup.prelim:cup.rounds[md.round].ties;
  const isFinal=md.type==='round'&&cup.rounds[md.round].neutral;
  const totalLegs=md.type==='prelim'?1:cup.rounds[md.round].legs;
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
    const r=runMatchSim(h,a,dk,{comp:'cup',neutral:isFinal,needWinner:needW,prior,curse:h2hInfo,crowdAdj:attInfo.crowdAdj,rest:[restH,restA],recordReplay:(h===L.me||a===L.me)});
    const mdCash=+(attInfo.att*(isFinal?0.000020:(L.teams[h].div===2?0.000013:0.000020))).toFixed(2);
    if(isFinal){L.teams[h].matchdayRev=+((L.teams[h].matchdayRev||0)+mdCash*0.5).toFixed(2);L.teams[a].matchdayRev=+((L.teams[a].matchdayRev||0)+mdCash*0.5).toFixed(2);L.teams[h].budget=+((L.teams[h].budget||0)+mdCash*0.5).toFixed(2);L.teams[a].budget=+((L.teams[a].budget||0)+mdCash*0.5).toFixed(2)}
    else{L.teams[h].matchdayRev=+((L.teams[h].matchdayRev||0)+mdCash).toFixed(2);L.teams[h].budget=+((L.teams[h].budget||0)+mdCash).toFixed(2)}
    const mid=`${tie.id}-L${md.leg}`;
    const snap=buildCupSnap(h,a,r,dk,mult,isFinal);
    const cupWin=r.home_goals>r.away_goals?h:(r.away_goals>r.home_goals?a:(r.penSO?(r.penSO[0]>r.penSO[1]?h:a):null));
    const curseBroken=!!(h2hInfo.cursed!==null&&cupWin===h2hInfo.cursed);
    snap.h2hSeq=L.h2hSeq||0;
    snap.curse=h2hInfo.cursed!==null?{cursed:h2hInfo.cursed,streak:h2hInfo.streak,curseType:h2hInfo.curseType,broken:curseBroken}:null;
    snap.att=attInfo;
    const mRec={id:mid,tieId:tie.id,leg:md.leg,h,a,g:[r.home_goals,r.away_goals],et:r.et,penSO:r.penSO,neutral:isFinal,label:md.label,rested:[restH.size,restA.size],att:attInfo,snap};
    cup.matches[mid]=mRec;cup.events[mid]=r.events;if(r.replay)saveMemReplay(mid,r.replay);{const _pd=r.extStats?packP2D(r.played):null;if(_pd){saveMemP2D(mid,_pd);if(h===L.me||a===L.me)snap.p2d=_pd;}}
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
    if(r.replay)saveMemReplay(mid,r.replay);{const _pd=packP2D(r.played);if(_pd){saveMemP2D(mid,_pd);if(h===L.me||a===L.me)snap.p2d=_pd;}}return{id:mid,h,a,g:[r.home_goals,r.away_goals],et:r.et,penSO:r.penSO,label,neutral,att:attInfo,events:r.events,snap};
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
function stopRep(){if(window._repRaf){cancelAnimationFrame(window._repRaf);window._repRaf=null}window._repPlaying=false}
function mountReplayViewer(rep,H,A){
  const det=document.getElementById('repWrap'),cvs=document.getElementById('repCvs'),sc=document.getElementById('repScr'),pb=document.getElementById('repPlay'),sp=document.getElementById('repSpd'),info=document.getElementById('repInfo'),log=document.getElementById('repLog');
  if(!det||!cvs||!rep||!rep.length)return;
  const ctx=cvs.getContext('2d'),W=cvs.width,Hgt=cvs.height,sx=x=>x/100*W,sy=y=>y/65*Hgt;
  let idx=0,acc=0,lastTs=0,speed=2;
  const drawFrame=i=>{
    const f=rep[i];if(!f)return;
    // grass & stripes
    ctx.fillStyle='#1f6b43';ctx.fillRect(0,0,W,Hgt);
    ctx.fillStyle='#ffffff0d';for(let k=0;k<10;k+=2)ctx.fillRect(k*W/10,0,W/10,Hgt);
    ctx.strokeStyle='#ffffff77';ctx.lineWidth=1.5;
    ctx.strokeRect(4,4,W-8,Hgt-8);
    ctx.beginPath();ctx.moveTo(W/2,4);ctx.lineTo(W/2,Hgt-4);ctx.stroke();
    ctx.beginPath();ctx.arc(W/2,Hgt/2,42,0,Math.PI*2);ctx.stroke();
    ctx.strokeRect(4,sy(12.4),sx(16.5)-4,sy(40.2));
    ctx.strokeRect(sx(83.5),sy(12.4),sx(16.5)-4,sy(40.2));
    ctx.fillStyle='#fff';ctx.fillRect(0,sy(28.8),4,sy(7.4));ctx.fillRect(W-4,sy(28.8),4,sy(7.4));
    // trail (last 10 frames)
    const t0=Math.max(0,i-10);
    for(let j=t0;j<i;j++){
      const a=rep[j],b=rep[j+1],al=(j-t0+1)/11;
      if(Math.hypot(b.bx-a.bx,b.by-a.by)>35&&b.bx===50&&b.by===32.5)continue;
      ctx.strokeStyle=b.s===0?`rgba(250,204,21,${al.toFixed(2)})`:`rgba(56,189,248,${al.toFixed(2)})`;
      ctx.lineWidth=1.5+al*1.5;ctx.beginPath();ctx.moveTo(sx(a.bx),sy(a.by));ctx.lineTo(sx(b.bx),sy(b.by));ctx.stroke();
    }
    // 2.5D ball: shadow stays on pitch, white ball elevates with z height
    const z=f.bz||0,bx=sx(f.bx),by=sy(f.by),br=4.6+z*0.75;
    ctx.fillStyle=`rgba(0,0,0,${Math.max(0.18,0.48-z*0.07).toFixed(2)})`;
    ctx.beginPath();ctx.ellipse(bx+z*1.1,by+z*1.6,Math.max(2.5,4.8-z*0.4),Math.max(1.8,3.2-z*0.25),0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=f.s===0?'#facc15':'#38bdf8';ctx.beginPath();ctx.arc(bx,by-z*5.2,br,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#111';ctx.lineWidth=1.2;ctx.stroke();
    if(info)info.textContent=`${f.m}' · ${f.s===0?H.name:A.name} · ${f.c} · (${f.bx}, ${f.by}, z:${z.toFixed(1)}m) · ${f.bm||'carry'}`;
    if(sc)sc.value=String(i);
    if(log){const l0=Math.max(0,i-11);log.innerHTML=rep.slice(l0,i+1).reverse().map(x=>`<div style="padding:1px 0;border-bottom:1px dashed var(--line)"><b>${x.m}'</b> <span class="mute">[${x.bx},${x.by},z:${(x.bz||0).toFixed(1)}]</span> ${esc(x.txt||x.c)}</div>`).join('')}
  };
  const step=ts=>{
    if(!window._repPlaying)return;
    if(!lastTs)lastTs=ts;
    const dSec=(ts-lastTs)/1000;lastTs=ts;
    acc+=dSec*speed*3.5;
    if(acc>=1){const mv=Math.floor(acc);acc-=mv;idx=Math.min(rep.length-1,idx+mv);drawFrame(idx);if(idx>=rep.length-1){stopRep();if(pb)pb.textContent='Play';return}}
    window._repRaf=requestAnimationFrame(step);
  };
  drawFrame(0);
  if(pb)pb.onclick=()=>{if(window._repPlaying){stopRep();pb.textContent='Play'}else{if(idx>=rep.length-1)idx=0;window._repPlaying=true;lastTs=0;pb.textContent='Pause';window._repRaf=requestAnimationFrame(step)}};
  if(sp)sp.onchange=()=>{speed=+sp.value||2};
  if(sc)sc.oninput=()=>{stopRep();if(pb)pb.textContent='Play';idx=+sc.value||0;drawFrame(idx)};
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
function playWeek(w,opts={}){
  if(!L||w<0||w>=L.fx.length)return;
  const hw=L.halfEndW!==undefined?L.halfEndW:23;
  if(!L.winterDone&&w>hw)return;
  L.weekDone=L.weekDone||{};
  if(L.weekDone[w])return;
  const isBreak=L.fx.length>=50&&INT_BREAKS.has(w);
  if(isBreak){
    for(const t of L.teams){
      if((t.div||1)!==1)continue;
      const _om=+(t.momentum||0);t.momentum=_om*0.75;(t.momHist=t.momHist||[]).push({label:'W'+(w+1)+' Break',opp:'-',score:'Rest',oldM:+_om.toFixed(2),newM:+t.momentum.toFixed(2),delta:+(t.momentum-_om).toFixed(2),matchAdd:0,reason:'Intl break 25% decay'});
      for(const p of t.squad){p.form=(p.form||0)*0.75;p.inj=Math.max(0,(p.inj||0)-1);p.strain=Math.round((p.strain||0)*0.55)}
    }
  }
  runTrainingInjuries(w,isBreak);
  if(!isBreak)runCupForWeek(w);
  const champSet1=new Set(),lowSet=computeLowStakesSet(w,1,champSet1),curTb=standings(1),topSet=new Set(curTb.slice(0,5).map(x=>x.i)),midSet=new Set(curTb.slice(5,Math.max(5,curTb.length-4)).map(x=>x.i)),done=[];
  const ranks1=new Map(),lead1=curTb.length?curTb[0].Pts:0;curTb.forEach((r,idx)=>ranks1.set(r.i,{pos:idx+1,pts:r.Pts,leadPts:lead1}));
  for(const[h,a]of L.fx[w]){const k=`${w}-${h}-${a}`;if(L.results[k])continue;
    const restH=pickLeagueRest(L.teams[h],h,champSet1.has(h),lowSet.has(h)),restA=pickLeagueRest(L.teams[a],a,champSet1.has(a),lowSet.has(a));
    matchPrep(L.teams[h],h,'league',{rest:restH});matchPrep(L.teams[a],a,'league',{rest:restA});
    const dk=derbyOf(h,a),mult=dk==='big'?SIM.derbyBigMult:dk==='small'?SIM.derbySmallMult:1;
    const h2hInfo=getH2HInfo(h,a);
    const attInfo=computeAttendance(h,a,'league',{week:w,derby:dk,topSet,midSet,lowSet,champLocked:champSet1,ranks:ranks1});
    L.att=L.att||{};L.att[k]=attInfo;recordLeagueAtt(h,attInfo);
    const mdCash=+(attInfo.att*(L.teams[h].div===2?0.000009:0.000020)).toFixed(2);L.teams[h].matchdayRev=+((L.teams[h].matchdayRev||0)+mdCash).toFixed(2);L.teams[h].budget=+((L.teams[h].budget||0)+mdCash).toFixed(2);
    const r=runMatchSim(h,a,dk,{comp:'league',curse:h2hInfo,lowStakes:[lowSet.has(h),lowSet.has(a)],crowdAdj:attInfo.crowdAdj,rest:[restH,restA],recordReplay:(h===L.me||a===L.me)});L.results[k]=[r.home_goals,r.away_goals];L.events[k]=r.events;if(r.replay)saveMemReplay(k,r.replay);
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
      const restH=pickLeagueRest(L.teams[h],h,champSet2.has(h),d2Low.has(h)),restA=pickLeagueRest(L.teams[a],a,champSet2.has(a),d2Low.has(a));
      matchPrep(L.teams[h],h,'league',{rest:restH});matchPrep(L.teams[a],a,'league',{rest:restA});
      const dk=derbyOf(h,a),mult=dk==='big'?SIM.derbyBigMult:dk==='small'?SIM.derbySmallMult:1;
      const h2hInfo=getH2HInfo(h,a),attInfo=computeAttendance(h,a,'league',{week:w,derby:dk,topSet:d2Top,midSet:d2Mid,lowSet:d2Low,champLocked:champSet2,ranks:ranks2});
      L.d2Att[k]=attInfo;recordLeagueAtt(h,attInfo);
      const mdCash=+(attInfo.att*0.000009).toFixed(2);
      L.teams[h].matchdayRev=+((L.teams[h].matchdayRev||0)+mdCash).toFixed(2);L.teams[h].budget=+((L.teams[h].budget||0)+mdCash).toFixed(2);
      const r=runMatchSim(h,a,dk,{comp:'d2',curse:h2hInfo,crowdAdj:attInfo.crowdAdj,rest:[restH,restA],recordReplay:(h===L.me||a===L.me)});
      L.d2Results[k]=[r.home_goals,r.away_goals];L.d2Events[k]=r.events;if(r.replay)saveMemReplay(k,r.replay);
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
   +renderMomChart(sn,H,A,gl,cd)+((()=>{const rk=cupM?cupM.id:k,rp=window._replays&&window._replays.get(rk);return rp&&rp.length?`<details id="repWrap" style="margin-top:8px"><summary><b>2D/2.5D Replay &amp; Coordinate Log</b> <small class="mute">(${rp.length} frames · RAM only · ball height z)</small></summary><div class="row" style="margin:6px 0;gap:6px"><button type="button" id="repPlay" class="chip">Play</button><select id="repSpd" style="padding:2px 6px"><option value="1">1x</option><option value="2" selected>2x</option><option value="4">4x</option><option value="8">8x</option></select><input type="range" id="repScr" min="0" max="${rp.length-1}" value="0" style="flex:1"></div><div id="repInfo" class="mute" style="font-size:12px;margin-bottom:4px"></div><canvas id="repCvs" width="560" height="364" style="width:100%;max-width:560px;height:auto;display:block;margin:auto;border:2px solid #e6b800;border-radius:6px"></canvas><div id="repLog" style="height:150px;overflow:auto;font-size:11.5px;margin-top:6px;padding:4px 6px;background:var(--soft);border:1px solid var(--line);border-radius:4px"></div></details>`:''})())
   +(()=>{const tc=ev.filter(e=>e.type==='style'||e.type==='formation');return tc.length?'<h3>Tactical changes</h3>'+tc.map(e=>e.type==='formation'?`<div class="ev"><b>${e.minute}\u2032</b> ${nm(e)}: Formation ${esc(e.from)} \u2192 <b>${esc(e.to)}</b>${e.why?` <small>(${esc(e.why)})</small>`:''}</div>`:`<div class="ev"><b>${e.minute}\u2032</b> ${nm(e)}: ${PLAY_STYLES[e.from]?PLAY_STYLES[e.from].label:e.from} \u2192 <b>${PLAY_STYLES[e.to]?PLAY_STYLES[e.to].label:e.to}</b>${e.why?` <small>(${esc(e.why)})</small>`:''}</div>`).join(''):''})()
   +h2hHtml
   +xiHtml+((()=>{const _rk=cupM?cupM.id:k,_mp=(sn&&sn.p2d)||(window._matchPStats&&window._matchPStats.get(_rk));return _mp?`<details id="mpstWrap" style="margin-top:8px"><summary><b>Detailed Player Match Stats (Sortable)</b> <small class="mute">(Passes, Acc%, Dribbles, Tackles, Interceptions, Aerials, Blocks, Saves)</small></summary><div id="mpstBody"></div></details>`:''})())
   +(g?'<h3>Goals</h3>'+(gl.length?gl.map(e=>`<div class="ev"><b>${e.minute}′${e.et?' <small>(ET)</small>':''}</b> ${pBtn(e.scorer_name,uEv(e,e.scorer_name))} <small>${e.body==='header'?'header, ':e.body==='penalty'?'pen, ':e.body==='fk'?'free kick, ':''}${e.assister_name?'assist: '+pBtn(e.assister_name,uEv(e,e.assister_name)):'no assist'}, ${nm(e)}</small></div>`).join(''):'<div class="mute">No goals.</div>')+(sb.length?'<h3>Substitutions</h3>'+sb.map(e=>`<div class="ev"><b>${e.minute}′</b> ${pBtn(e.player_in,uEv(e,e.player_in))} <small>on for ${pBtn(e.player_out,uEv(e,e.player_out))}, ${nm(e)}</small></div>`).join(''):'')+(cd.length?'<h3>Cards &amp; injuries</h3>'+cd.map(e=>`<div class="ev"><b>${e.minute}′</b> ${pBtn(e.player||e.player_in||'',uEv(e,e.player||e.player_in||''))} <small>${e.type==='yellow'?'yellow card':e.type==='second_yellow'?'second yellow — sent off, banned next match':e.type==='red_card'?'straight red — sent off, banned next match':'injured — out for '+e.dur+' match'+(e.dur>1?'es':'')+(e.player_in?', replaced by '+pBtn(e.player_in,uEv(e,e.player_in)):'')}, ${nm(e)}</small></div>`).join(''):''):'')
   +'<div class="row" style="margin-top:12px"><button data-close>Close</button></div></div>';
  $('mdlg').showModal();{const _rk=cupM?cupM.id:k,_rp=window._replays&&window._replays.get(_rk);if(_rp&&_rp.length)mountReplayViewer(_rp,H,A);}{const _rk2=cupM?cupM.id:k,_mp2=(sn&&sn.p2d)||(window._matchPStats&&window._matchPStats.get(_rk2));if(_mp2)mountMatchPStats(_mp2,H,A);}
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
$('simWeek').onclick=()=>{playWeek(L.w,{auto:false});drawLeague();drawCup();if(L._pendingMgrRetire){const msg=L._pendingMgrRetire;L._pendingMgrRetire=null;openHireManagerDialog(msg)}};
$('nextUnplayed').onclick=()=>{const i=[...Array(L.fx.length).keys()].find(idx=>idx>L.w&&!(L.weekDone&&L.weekDone[idx]));const j=i>=0?i:[...Array(L.fx.length).keys()].find(idx=>!(L.weekDone&&L.weekDone[idx]));if(j>=0){L.w=j;drawLeague()}};
let _simBusy=false;
const uiYield=()=>new Promise(r=>setTimeout(r,0));
async function runWeeksAsync(startW,endW,openWinterAfter){
  if(!L||_simBusy)return;
  _simBusy=true;
  const btns=['simAll','cupSimAll','simWeek','cupSimWeek','cupNextBtn'].map(id=>$(id)).filter(Boolean);
  btns.forEach(b=>b.disabled=true);
  try{
    let _t0=performance.now();
    for(let w=startW;w<=endW;w++){
      if(!(L.weekDone&&L.weekDone[w])){
        playWeek(w,{auto:true});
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
$('cupSimWeek').onclick=()=>{const nxt=[...Array(L.fx.length).keys()].find(idx=>!(L.weekDone&&L.weekDone[idx]));const w=L.fx[L.w].every(([h,a])=>L.results[`${L.w}-${h}-${a}`])?(nxt>=0?nxt:L.w):L.w;playWeek(w,{auto:false});L.w=w;drawLeague();drawCup();if(L._pendingMgrRetire){const msg=L._pendingMgrRetire;L._pendingMgrRetire=null;openHireManagerDialog(msg)}};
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
