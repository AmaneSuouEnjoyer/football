function openWinterTransferWindow(){
  if(!L)return;
  if(TWIN&&TWIN.isWinter&&TWIN.fromYear===(L.year||1)){$('tTransfer').hidden=false;$('tTransfer').disabled=false;renderTransferWindow();show('Transfer');return}
  const ss=L.season||leagueSeason;
  const usedNames=new Set();
  for(const tm of L.teams)for(const p of tm.squad){usedNames.add(p.n);usedNames.add(p.n.toLocaleLowerCase('tr'))}
  for(const p of(L.carryPool||[])){usedNames.add(p.n);usedNames.add(p.n.toLocaleLowerCase('tr'))}
  for(const p of(L.foreignPool||[])){usedNames.add(p.n);usedNames.add(p.n.toLocaleLowerCase('tr'))}
  L.teams.forEach(t=>{t.buys=0;t.sells=0;t._targetedSold=0;t._ver=(t._ver||0)+1;t._ev=null});
  const pool=(L.carryPool||[]).map((p,idx)=>({pid:p.pid||('wp-'+idx+'-'+Date.now()),n:p.n,_uid:p._uid||nextUid(),p:[...p.p],r:p.r,age:p.age||25,s:ss,price:playerPrice(p.r,p.age,p.p,p),from:p.from||'Transfer Pool',...(p.academy||p.isAcademy?{academy:true,isAcademy:true}:{}),...(p.wonderkid?{wonderkid:true}:{}),...(p.attrMode?{attrMode:p.attrMode}:{}),...(p.w?{w:{...p.w}}:{}),...(p.attrs?{attrs:{...p.attrs}}:{})}));
  const foreignPool=(L.foreignPool||[]).map(p=>({...p}));
  TWIN={isWinter:true,fromYear:L.year||1,nextSeason:ss,prizes:null,pool,foreignPool,sponsors:[],crises:[],soldBy:{},deals:[],bids:{},loanRequests:[],loansDone:[],raiseAlerts:[],turn:0,maxTurns:5,aiDone:false,aiAcadDone:true,endAcadDone:true,logs:{transfers:[],rising:[],falling:[],retired:[],academy:[],managers:[],presidents:[]},logTab:'transfers',marketClub:'',marketSearch:'',marketPos:'',usedNames};
  $('tTransfer').hidden=false;$('tTransfer').disabled=false;
  renderTransferWindow();show('Transfer');
}
async function finishWinterWindow(){
  if(!TWIN||!TWIN.isWinter)return;
  if(!TWIN.aiDone){
    const rem=TWIN.maxTurns-TWIN.turn;
    const a=await ask(`<p>Winter Transfer Window is at turn <b>${TWIN.turn}/${TWIN.maxTurns}</b> (${rem} AI turn(s) remaining).</p>`,['Auto AI - All & Resume','Resume as-is','Cancel']);
    if(a.v==='Cancel')return;
    if(a.v==='Auto AI - All & Resume')runAITransfers(true);
    else{
      const a2=await ask(`<p><b>Are you sure?</b> Skipping the remaining <b>${rem}</b> AI turn(s) means AI clubs will NOT finish their Winter transfers or loans before the second half starts.</p>`,['Yes, resume without AI turns','Cancel']);
      if(a2.v!=='Yes, resume without AI turns')return;
    }
  }
  for(const k of Object.keys(TWIN.bids||{})){const b=TWIN.bids[k];if(b.kind==='club'&&b.sellerIdx===L.me&&!b.p._transferListed)delete TWIN.bids[k]}
  settleAllBids();
  syncYourXI();
  L.teams.forEach((t,i)=>{
    for(const p of t.squad){delete p._boughtThisWin;delete p._manual;delete p._transferListed;delete p._targetedSell;delete p._loanListed;delete p._listDiscount;delete p._listTurn}
    if(i!==L.me)applyClubBest(i);else syncYourXI();
    t.lineup=makeLineup(t,i);
  });
  L.carryPool=TWIN.pool.map(p=>({n:p.n,_uid:p._uid||nextUid(),p:[...p.p],r:p.r,age:p.age||25,s:L.season||leagueSeason,from:p.from,...(p.academy||p.isAcademy?{academy:true,isAcademy:true}:{}),...(p.wonderkid?{wonderkid:true}:{}),...(p.attrMode?{attrMode:p.attrMode}:{}),...(p.w?{w:{...p.w}}:{}),...(p.attrs?{attrs:{...p.attrs}}:{})}));
  L.foreignPool=(TWIN.foreignPool||[]).map(p=>({...p}));
  computeExpectedPositions();
  L.winterDone=true;
  const hw=L.halfEndW!==undefined?L.halfEndW:23;
  L.w=Math.min(L.fx.length-1,hw+1);
  TWIN=null;$('tTransfer').disabled=true;$('tTransfer').hidden=true;
  selTeamIdx=null;$('team').innerHTML='';
  drawLeague();drawCup();show('League');
}
function openTransferWindow(){
  if(!L)return;
  recordHonours();
  if(TWIN&&!TWIN.isWinter&&TWIN.fromYear===(L.year||1)){$('tTransfer').hidden=false;$('tTransfer').disabled=false;renderTransferWindow();show('Transfer');return}
  const tbl=standings(1),tb2=L.hasD2?standings(2):[],n=tbl.length,n2=tb2.length,cupW=L.cup?L.cup.winner:null;
  let cupRunner=null;
  if(L.cup&&L.cup.rounds.length){const fn=L.cup.rounds[L.cup.rounds.length-1].ties[0];if(fn&&fn.winner!==null)cupRunner=fn.winner===fn.a?fn.b:fn.a}
  const nextS=nextSeasonStr(L.season||leagueSeason);
  const logs={transfers:[],rising:[],falling:[],retired:[],academy:[],managers:[],traits:[]},usedNames=new Set();
  for(const tm of L.teams)for(const p of tm.squad){usedNames.add(p.n);usedNames.add(p.n.toLocaleLowerCase('tr'))}
  for(const p of (L.carryPool||[])){usedNames.add(p.n);usedNames.add(p.n.toLocaleLowerCase('tr'))}
  for(const p of (L.foreignPool||[])){usedNames.add(p.n);usedNames.add(p.n.toLocaleLowerCase('tr'))}
  for(const p of (db.transferPool||[])){usedNames.add(p.n);usedNames.add(p.n.toLocaleLowerCase('tr'))}
  if(L.career)for(const k in L.career)if(L.career[k].name){usedNames.add(L.career[k].name);usedNames.add(L.career[k].name.toLocaleLowerCase('tr'))}
  L.teams.forEach(t=>{if(t.coach)usedNames.add(t.coach.n)});
  /* 1. Return all 1-year loaned players to parent clubs BEFORE promotion/relegation/aging/wages */
  L.teams.forEach((t,ti)=>{
    const stay=[];
    for(const p of t.squad){
      if(p.loan&&L.teams[p.loan.parentIdx]){
        const pi=p.loan.parentIdx,P=L.teams[pi],fromNm=t.name;
        delete p.loan;delete p.at;delete p._manual;
        if(!P.squad.some(q=>(p._uid&&q._uid===p._uid)||q.n===p.n))P.squad.push(p);
        recTx(p,fromNm,P.name,0,'loan-return',L.year||1,L.season||leagueSeason,0);
        logs.transfers.push({turn:0,kind:'loan-return',buyer:P.name,seller:fromNm,n:p.n,uid:p._uid||'',pos:p.p.join('/'),r:p.r,age:p.age||25,price:0});
      }else stay.push(p);
    }
    t.squad=stay;t.xi=t.xi.filter(x=>t.squad.includes(x));t._ver=(t._ver||0)+1;t._ev=null;
  });
  const usedPresN=new Set(L.teams.map(t=>t.president&&t.president.n).filter(Boolean));
  const prevSeasonMeta=L.teams.map(t=>{
    const dv=t.div||1,arr=dv===2?tb2:tbl,ti=L.teams.indexOf(t);
    const pos=arr.findIndex(x=>x.i===ti)+1;
    return{div:dv,pos:pos||1,nInDiv:arr.length||1};
  });
  L._snapTables={1:tbl.map(x=>({...x})),2:tb2.map(x=>({...x}))};
  L._snapDivs=L.teams.map(t=>t.div||1);
  L._snapNames=L.teams.map(t=>t.name);
  const justPromotedD3=new Set();
  if(L.hasD2&&n>=6&&n2>=6){
    const relD1=tbl.slice(-3).map(x=>x.i);
    const poWin=(L.d2Playoffs&&L.d2Playoffs.winner!==null)?L.d2Playoffs.winner:(tb2[2]?tb2[2].i:null);
    const promD2=[...new Set([tb2[0].i,tb2[1].i,poWin].filter(x=>x!==null&&x!==undefined))];
    const relD2=tb2.filter(x=>x.i!==L.me).slice(-3).map(x=>x.i);
    const d2Teams=L.teams.filter(t=>(t.div||1)===2);
    const d2AvgXI=d2Teams.reduce((s,t)=>s+(t.xi.reduce((a,p)=>a+p.r,0)/(t.xi.length||1)),0)/(d2Teams.length||1);
    const d2AvgCoach=d2Teams.reduce((s,t)=>s+(t.coach?t.coach.r:60),0)/(d2Teams.length||1);
    for(const ti of relD1){
      const t=L.teams[ti];t.div=2;t.rep=Math.max(1,(t.rep||5)-2);t.squad.forEach(p=>nudgeSat(p,-20));logs.traits.push(`📉 <b>${esc(t.name)}</b> relegated to 2nd League — squad satisfaction <b>-20</b>`);
      logs.managers.push(`⬇️ <b>${esc(t.name)}</b> relegated to 2nd League (-2 rep → ⭐${t.rep})`);
    }
    for(const ti of promD2){
      const t=L.teams[ti];t.div=1;t.squad.forEach(p=>nudgeSat(p,6));logs.traits.push(`⬆️ <b>${esc(t.name)}</b> promoted to 1st League — squad satisfaction <b>+6</b>`);
      logs.managers.push(`⬆️ <b>${esc(t.name)}</b> promoted to 1st League!`);
    }
    if(tb2.slice(-3).some(x=>x.i===L.me)){L.teams[L.me].rep=Math.max(1,(L.teams[L.me].rep||5)-2);L.teams[L.me].squad.forEach(p=>nudgeSat(p,-20));logs.traits.push(`📉 <b>Your XI</b> finished bottom-3 in 2nd League — squad satisfaction <b>-20</b>`);logs.managers.push(`⚠️ <b>Your XI</b> finished bottom-3 in 2nd League (-2 rep → ⭐${L.teams[L.me].rep})`)}
    L.l3Pool=L.l3Pool||[];
    const fallbacks=['Sakaryaspor','Bursaspor','Eskişehirspor','Altay','Adanaspor','Boluspor','Bandırmaspor','Manisa FK','Keçiörengücü','Ümraniyespor','Bodrum FK','Tuzlaspor'];
    const relNames=relD2.map(ti=>L.teams[ti].name);
    for(const ti of relD2){
      const oldT=L.teams[ti];
      L.carryPool=L.carryPool||[];
      for(const p of oldT.squad)if(p.r>=56)L.carryPool.push({n:p.n,_uid:p._uid,p:[...p.p],r:p.r,age:p.age||25,s:nextS,from:oldT.name});
      let poolAvail=L.l3Pool.filter(nm=>!L.teams.some(x=>clubMatchKey(x.name)===clubMatchKey(nm))&&!relNames.includes(nm));
      if(!poolAvail.length)poolAvail=fallbacks.filter(nm=>!L.teams.some(x=>clubMatchKey(x.name)===clubMatchKey(nm)));
      const newNm=poolAvail.length?poolAvail[Math.floor(Math.random()*poolAvail.length)]:`Anadolu ${Math.floor(100+Math.random()*900)} SK`;
      L.l3Pool=L.l3Pool.filter(x=>x!==newNm);
      L.l3Archive=L.l3Archive||{};
      L.l3Archive[clubMatchKey(oldT.name)]={name:oldT.name,yrsInL3:0,president:oldT.president||null,coach:oldT.coach||null,repHistory:[...(oldT.repHistory||[])],pastPresidents:[...(oldT.pastPresidents||[])],wageCutHist:[...(oldT.wageCutHist||[])],repProg:{...(oldT.repProg||{slWins:0,cupWins:0,dryStreak:0,lowHalf:0})},d2RepProg:{...(oldT.d2RepProg||{playoffs:0,top2:0})}};
      const newClub=genD3PromotedClub(newNm,nextS,d2AvgXI,d2AvgCoach,usedNames,usedPresN);
      L.teams[ti]=newClub;justPromotedD3.add(ti);
      L.h2h=(L.h2h||[]).filter(m=>m.h!==ti&&m.a!==ti);L._h2hIdx=null;L._h2hIdxLen=-1;
      prevSeasonMeta[ti]={div:2,pos:1,nInDiv:n2,justD3:true};
      logs.managers.push(`⬇️ <b>${esc(oldT.name)}</b> relegated to 3rd League · 🆕 <b>${esc(newNm)}</b> promoted to 2nd League (Acad Lv.40, avg ~${Math.round(d2AvgXI-4)})`);
    }
    for(const rn of relNames)if(rn!=='Your XI'&&!L.l3Pool.includes(rn))L.l3Pool.push(rn);
  }
  const top5Bonus=[19,14,10,6.5,3.5];
  const ovrRkNow=computeClubOvrRanks();
  const prizes=L.teams.map((t,i)=>{
    const meta=prevSeasonMeta[i],pos=meta.pos,nDiv=meta.nInDiv,wasD2=meta.div===2;
    if(meta.justD3){return{pos:1,lg:0,bonus:0,repInc:0,sp:0,cp:0,md:0,debtInt:0,presMult:1,presBonus:0,tot:0,wageBill:0,forcedSales:0,forcedCash:0}}
    const lg=wasD2?+(0.5+2.1*Math.pow((nDiv-pos)/Math.max(1,nDiv-1),1.5)).toFixed(1):+(3.0+24.0*Math.pow((nDiv-pos)/Math.max(1,nDiv-1),1.65)).toFixed(1);
    const bonus=wasD2?0:(top5Bonus[pos-1]||0);
    const repInc=+((Math.pow(clamp(Math.round(t.rep||5),1,10),1.55)*0.25)*(wasD2?0.35:1)).toFixed(1);
    const sp=clubSponsorRev(t.rep||5,wasD2?2:1);
    const cp=i===cupW?11:(i===cupRunner?4.5:0);
    const md=+(t.matchdayRev||0).toFixed(1);
    const baseTot=+(lg+bonus+repInc+sp+cp).toFixed(1);
    const pm=(i!==L.me&&t.president)?presRevenueMult(t.president):1;
    const presBonus=+((baseTot+md)*(pm-1)).toFixed(1),tot=+(baseTot+presBonus).toFixed(1);
    const prevDebt=+(t.debt||0).toFixed(1);
    const debtInt=prevDebt>0?+(prevDebt*debtInterest(t.rep||5)).toFixed(1):0;
    t.debt=+(prevDebt+debtInt).toFixed(1);t.matchdayRev=0;t.pointDeduction=0;
    return{pos,lg,bonus,repInc,sp,cp,md,debtInt,presMult:pm,presBonus,tot,wageBill:0,forcedSales:0,forcedCash:0};
  });
  const presLogs=[];
  L.teams.forEach((t,i)=>{
    if(i===L.me||!t.president||t._justPromotedD3)return;
    const pr=t.president,pos=prizes[i].pos,exp=t.expectedPos||pos,curOvrRk=ovrRkNow[i]||exp;
    const prevRk=pr.prevOvrRank||curOvrRk,ovrChange=prevRk-curOvrRk;
    const wonSL=(i===tbl[0].i),wonCup=(i===cupW),wonTrophy=wonSL||wonCup;
    const topExpect=(prevSeasonMeta[i]?prevSeasonMeta[i].div:(t.div||1))===1&&(curOvrRk<=4||exp<=4);
    let trDelta=0;
    if(topExpect){trDelta=(wonSL?14:0)+(wonCup?8:0);if(!wonTrophy)trDelta=-8}
    else{trDelta=(wonSL?18:0)+(wonCup?12:0)}
    const posDelta=+((exp-pos)*2.2).toFixed(1),ovrDelta=+(ovrChange*3.5).toFixed(1);
    const rawDelta=clamp(posDelta+ovrDelta+trDelta,-24,24);
    const isFirst=(pr.tenure===0);
    pr.trophies=pr.trophies||{sl:0,cup:0,list:[]};
    if(wonSL){pr.trophies.sl++;pr.trophies.list.push({year:L.year||1,season:L.season||leagueSeason,comp:'Süper Lig',team:t.name})}
    if(wonCup){pr.trophies.cup++;pr.trophies.list.push({year:L.year||1,season:L.season||leagueSeason,comp:'Turkish Cup',team:t.name})}
    pr.seasonLogs=pr.seasonLogs||[];
    pr.seasonLogs.push({year:L.year||1,season:L.season||leagueSeason,pos,expPos:exp,ovrRank:curOvrRk,ovrChange,posDelta,ovrDelta,trDelta,topExpect,wonSL,wonCup,wonTrophy,rawDelta:+rawDelta.toFixed(1),oldApp:pr.approval,newApp:0,isFirstYear:isFirst});
    if(pr.seasonLogs.length>3)pr.seasonLogs.shift();
    let wSum=0;for(const sl of pr.seasonLogs)wSum+=sl.rawDelta*0.45*(sl.isFirstYear?3:1);
    const oldApp=pr.approval;
    pr.approval=clamp(Math.round(70+wSum),0,100);
    pr.seasonLogs[pr.seasonLogs.length-1].newApp=pr.approval;
    pr.history=pr.history||[];
    pr.history.push({year:L.year||1,season:L.season||leagueSeason,team:t.name,pos,expPos:exp,ovrRank:curOvrRk,ovrChange,posDelta,ovrDelta,trDelta,topExpect,wonSL,wonCup,wonTrophy,rawDelta:+rawDelta.toFixed(1),oldApp,newApp:pr.approval,isFirstYear:isFirst,presBonus:prizes[i].presBonus||0});
    pr.tenure++;pr.age++;pr.prevOvrRank=curOvrRk;
    const trNote=trDelta!==0?`, trophy ${trDelta>0?'+':''}${trDelta}`:'';
    if(prizes[i].presBonus>0)presLogs.push(`💰 <b>${esc(t.name)}</b>: President ${presBtn(pr,i)} (${presTraitBadges(pr)}) boosted off-season revenue by <b>+${Math.round((prizes[i].presMult-1)*100)}%</b> (+${fmtM(prizes[i].presBonus)})`);
    presLogs.push(`🏛️ <b>${esc(t.name)}</b>: President ${presBtn(pr,i)} (${pr.age}y) approval <b>${oldApp} → ${pr.approval}/100</b> <small>(#${pos} vs exp #${exp}, OVR rank ${ovrChange>=0?'+':''}${ovrChange}${trNote}${isFirst?', 1st yr 3×':''})</small>`);
    if(pr.approval<50&&Math.random()<0.50){
      t.pastPresidents=t.pastPresidents||[];
      t.pastPresidents.push({...pr,exitReason:`Kicked out after S${L.year||1} (approval ${pr.approval}/100)`});
      const np=genPresident(t.name,t.rep||5,usedPresN);usedPresN.add(np.n);np.prevOvrRank=curOvrRk;
      t.president=np;
      presLogs.push(`🚫 <b>${esc(t.name)}</b> kicked out President ${presBtn(pr,i)} (approval ${pr.approval}/100) → appointed ${presBtn(np,i)} (${np.age}y, ${presTraitBadges(np)})`);
    }else if(pr.age>=65&&Math.random()<presRetireProb(pr,wonTrophy)){
      t.pastPresidents=t.pastPresidents||[];
      t.pastPresidents.push({...pr,exitReason:`Retired at age ${pr.age}`});
      const np=genPresident(t.name,t.rep||5,usedPresN);usedPresN.add(np.n);np.prevOvrRank=curOvrRk;
      t.president=np;
      presLogs.push(`🏁 <b>${esc(t.name)}</b> President ${presBtn(pr,i)} retired at age ${pr.age} → appointed ${presBtn(np,i)} (${np.age}y, ${presTraitBadges(np)})`);
    }
  });
  const bx=bestXIAvgByDiv(),yrCur=L.year||1,runawayPool=[];
  L.teams.forEach((t,i)=>{
    if(t._justPromotedD3){delete t._justPromotedD3;t._ver=1;t._ev=null;t.buys=0;t.sells=0;t.squad.forEach(p=>{if(p.sat===undefined)p.sat=50;p.clubTenure=1});return}
    t.momentum=0;t._newMgrFirstMatch=false;delete t._wageCutThisWin;t.pendingMomPenalty=0;
    t.budget=+((t.budget||0)+prizes[i].tot).toFixed(1);
    t.acadLevel=t.acadLevel||50;t.acadHist=t.acadHist||[t.acadLevel];t._acadMaintPaid=false;t._acadUpgrades=0;
    t._crisisCut=0;t.buys=0;t.sells=0;t._targetedSold=0;t._ver=(t._ver||0)+1;t._ev=null;
    const wonSL=(i===tbl[0].i),wonCup=(i===cupW),meta=prevSeasonMeta[i],expPos=t.expectedPos||meta.pos;
    const avgXIc=t.xi&&t.xi.length?t.xi.reduce((s,x)=>s+x.r,0)/t.xi.length:58;
    const kept=[],pendingRaises=[];
    for(const p of t.squad){
      const q={...p,yc:0,sus:0,cupYc:0,cupSus:0,inj:0,fatigue:0,strain:0,sat:p.sat===undefined?50:p.sat,clubTenure:(p.clubTenure||1)+1};
      delete q._boughtThisWin;delete q._manual;delete q._demandedRaise;delete q._raisePending;delete q._raiseRefused;delete q._cycleResetNoTrophy;delete q._transferListed;delete q._loanListed;delete q._listDiscount;delete q._listTurn;delete q._listedSatHit;
      const stP=L.career&&L.career[q._uid||q.n]&&L.career[q._uid||q.n].seasons[yrCur];
      const appsP=stP?(stP.lgApps+stP.d2Apps):0;
      if(appsP>=18)nudgeSat(q,3);
      else if(appsP<6&&q.r>=avgXIc-4)nudgeSat(q,-4);
      if(wonSL)nudgeSat(q,8);
      if(wonCup)nudgeSat(q,5);
      if(expPos-meta.pos>=3)nudgeSat(q,3);
      else if(meta.pos-expPos>=4)nudgeSat(q,-3);
      if(q.targetClub){
        if(q.targetClub===t.name)nudgeSat(q,4);
        else nudgeSat(q,-5);
      }
      if(q.targetLeague){
        if(wonSL){nudgeSat(q,18);delete q.targetLeague;logs.traits.push(`🏆 ${pBtn(q.n,q._uid)} (${esc(t.name)}) fulfilled <b>Win Süper Lig</b> target (+18 Sat, cleared!)`)}
        else nudgeSat(q,-5);
      }
      if(q.targetCup){
        if(wonCup){nudgeSat(q,22);delete q.targetCup;logs.traits.push(`🏆 ${pBtn(q.n,q._uid)} (${esc(t.name)}) fulfilled <b>Win Turkish Cup</b> target (+22 Sat, cleared!)`)}
        else nudgeSat(q,-3);
      }
      const res=agePlayerOneYear(q),isAc=!!(q.academy||q.isAcademy);
      q._lastDelta=res.delta;
      if(res.retired){const cr=ensureCareer(q,t.name);if(cr){cr.retired={year:L.year||1,season:L.season||leagueSeason,team:t.name,age:q.age,r:res.newR,pos:[...q.p]};recTx(q,t.name,'Retired',0,'retire',L.year||1,L.season||leagueSeason,0);maybePlayerToManager(q,cr,t.name,logs)}logs.retired.push({n:q.n,uid:q._uid||'',t:t.name,pos:q.p.join('/'),age:q.age,r:res.newR,acad:isAc});continue}
      q.raiseTimer=(q.raiseTimer||0)+1;
      if(q._cycleStartYear===undefined)q._cycleStartYear=1;
      if(q.raiseTimer>=2){
        const rInfo=cycleTrophyRaisePct(q,L.year||1);
        q.raiseTimer=0;q._cycleStartYear=(L.year||1)+1;
        const avgXt=t.xi&&t.xi.length?t.xi.reduce((s,x)=>s+x.r,0)/t.xi.length:0;
        const oldW=playerWage(q,t.rep||5,t.div||1,avgXt);
        if(rInfo.pct>0){
          const newW=+(oldW*(1+rInfo.pct)).toFixed(2);
          pendingRaises.push({q,oldW,newW,diff:+(newW-oldW).toFixed(2),pct:Math.round(rInfo.pct*100),why:rInfo.reasons.join(', ')});
        }else q._cycleResetNoTrophy=true;
      }
      if(res.delta>0)logs.rising.push({n:q.n,uid:q._uid||'',t:t.name,pos:q.p.join('/'),age:q.age,oldR:res.oldR,newR:res.newR,delta:res.delta,acad:isAc,wk:!!q.wonderkid});
      else if(res.delta<0)logs.falling.push({n:q.n,uid:q._uid||'',t:t.name,pos:q.p.join('/'),age:q.age,oldR:res.oldR,newR:res.newR,delta:res.delta,acad:isAc,wk:!!q.wonderkid});
      if(q.targetAbroad){if(Math.random()<abroadLoseChance(q)){delete q.targetAbroad;logs.traits.push(`${pBtn(q.n,q._uid)} (${esc(t.name)}) lost <b>Wants Abroad</b> trait`)}}
      else if(Math.random()<abroadGainChance(q,false)*0.18){q.targetAbroad=true;delete q.targetClub;logs.traits.push(`${pBtn(q.n,q._uid)} (${esc(t.name)}, ${q.r}, ${q.age}y) gained <b>Wants to play outside Turkey</b>`)}
      if(!q.targetAbroad&&!q.targetClub&&q.clubTenure>3&&Math.random()<0.10){q.targetClub=t.name;logs.traits.push(`❤️ ${pBtn(q.n,q._uid)} (${esc(t.name)}, ${q.clubTenure} yrs) gained <b>Wants to play for ${esc(t.name)}</b>`)}
      else if(!isAc&&!q.targetAbroad&&!q.targetClub&&bx.bestAllName&&t.name!==bx.bestAllName&&Math.random()<0.015){q.targetClub=bx.bestAllName;logs.traits.push(`⭐ ${pBtn(q.n,q._uid)} (${esc(t.name)}) gained <b>Wants to play for ${esc(bx.bestAllName)}</b>`)}
      if(!q.targetLeague&&q.r>bx.bestD1&&Math.random()<0.10){q.targetLeague=true;logs.traits.push(`🏆 ${pBtn(q.n,q._uid)} (${esc(t.name)}, ${q.r}) gained <b>Wants to win Süper Lig</b>`)}
      if((t.div||1)===2&&!q.targetCup&&q.r>bx.bestD2&&Math.random()<0.10){q.targetCup=true;logs.traits.push(`🏆 ${pBtn(q.n,q._uid)} (${esc(t.name)}, ${q.r}) gained <b>Wants to win Turkish Cup</b>`)}
      if(q.sat<50){
        const runPct=(50-q.sat)*2+Math.max(0,q.r-avgXIc);
        if(Math.random()*100<runPct){
          runawayPool.push({pid:'rw-'+runawayPool.length+'-'+Date.now(),n:q.n,_uid:q._uid||nextUid(),p:[...q.p],r:q.r,age:q.age||25,s:nextS,sat:50,price:0,freeAgent:true,refusedClub:t.name,demandedWageStart:playerWage(q,t.rep||5,t.div||1,avgXIc),wageDecayStep:0,from:t.name+' (Walked out)',...(q.targetAbroad?{targetAbroad:true}:{}),...(!q.targetAbroad&&q.targetClub?{targetClub:q.targetClub}:{}),...(q.targetLeague?{targetLeague:true}:{}),...(q.targetCup?{targetCup:true}:{}),...(q.academy||q.isAcademy?{academy:true,isAcademy:true}:{}),...(q.wonderkid?{wonderkid:true}:{})});
          recTx(q,t.name,'Free Agent (Walked out)',0,'free-leave',L.year||1,L.season||leagueSeason,0);
          logs.traits.push(`🏃 ${pBtn(q.n,q._uid)} left <b>${esc(t.name)}</b> as a Free Agent! (Sat ${q.sat}, runaway chance ${runPct.toFixed(0)}%)`);
          logs.transfers.push({turn:0,kind:'free_leave',club:t.name,n:q.n,uid:q._uid||'',pos:q.p.join('/'),r:q.r,age:q.age||25,newW:playerWage(q,t.rep||5,t.div||1,avgXIc)});
          continue;
        }
      }
      kept.push(q);
    }
    const slAc=parse(t.form),needAc={},baseAcQ=acadIntakeBase(t);
    for(const s of slAc)needAc[s.pos]=(needAc[s.pos]||0)+1;
    const pickNeedPos=()=>{const ps=Object.keys(needAc).map(pos=>({pos,have:kept.filter(q=>q.p.includes(pos)).length,need:needAc[pos]})).sort((a,b)=>(a.have===0?0:a.have<a.need?1:a.have<a.need+1?2:3)-(b.have===0?0:b.have<b.need?1:b.have<b.need+1?2:3)||a.have-b.have);return ps.length&&ps[0].have<ps[0].need+1?ps[0].pos:null};
    let wkSpawned=false;
    const addAcad=(pos)=>{
      const yName=genTurkishName(usedNames);
      let yR=clamp(baseAcQ+Math.floor(Math.random()*7)-3,30,90),yAge=17+Math.floor(Math.random()*3),isWk=false;
      const wkMult=(i!==L.me&&hasTrait(t,'academy_focused'))?1.35:1;
      if(!wkSpawned&&Math.random()<wonderkidChance(baseAcQ)*wkMult){wkSpawned=true;isWk=true;yR=clamp(baseAcQ+4+Math.floor(Math.random()*5),40,92);yAge=16+Math.floor(Math.random()*2)}
      const np={n:yName,_uid:nextUid(),p:[pos],r:yR,age:yAge,s:nextS,form:0,yc:0,sus:0,cupYc:0,cupSus:0,inj:0,fatigue:0,sat:50,clubTenure:1,_lastDelta:0,academy:true,isAcademy:true,wonderkid:isWk,raiseTimer:0,_cycleStartYear:(L.year||1)+1,wageBase:0};
      np._acadTraitChecked=true;if(Math.random()<0.20){np.targetClub=t.name;logs.traits.push(`🌱 ${pBtn(yName,np._uid)} (${esc(t.name)}) promoted with <b>Wants to play for ${esc(t.name)}</b>`)}
      kept.push(np);recTx(np,'Academy',t.name,0,'academy',(L.year||1)+1,nextS,0);logs.academy.push({n:yName,uid:np._uid,t:t.name,pos,age:yAge,r:yR,wk:isWk});
    };
    while(kept.length<(i===L.me?11:12)){addAcad(pickNeedPos()||slAc[(kept.length+Math.floor(Math.random()*11))%11].pos)}
    if(kept.filter(q=>q.p.includes('GK')).length===0)addAcad('GK');
    let acAdded=0,acCap=(i!==L.me&&hasTrait(t,'academy_focused'))?2:1,sqCap=i===L.me?18:(hasTrait(t,'academy_focused')?19:17);
    while(acAdded<acCap&&kept.length<sqCap){const npPos=pickNeedPos();if(!npPos)break;addAcad(npPos);acAdded++}
    t.squad=kept;t._ev=null;
    t.xi=t.xi.map(p=>{const c=t.squad.find(q=>q.n===p.n);if(c)c.at=p.at;return c}).filter(Boolean);
    if(i!==L.me)applyClubBest(i);else syncYourXI();
    const mw=managerWage(t.coach),wb=+(clubWageBill(t)+mw).toFixed(1);
    prizes[i].wageBill=wb;prizes[i].mgrWage=mw;
    t.budget=+(t.budget-wb).toFixed(1);
    for(const prItem of pendingRaises){
      const{q,oldW,newW,diff,pct,why}=prItem;
      if(i===L.me){q._raisePending={oldW,newW,diff,pct,why}}
      else if(aiDecideRaise(i,t,q,oldW,newW)){
        q.wageBase=newW;nudgeSat(q,6);t.budget=+(t.budget-diff).toFixed(1);prizes[i].wageBill=+(prizes[i].wageBill+diff).toFixed(1);
        q._demandedRaise={oldW,newW,pct,why,accepted:true};
        logs.transfers.push({turn:0,kind:'raise',club:t.name,n:q.n,uid:q._uid||'',pos:q.p.join('/'),r:q.r,age:q.age||25,oldW,newW,pct,why});
      }else{
        nudgeSat(q,-12);q._raiseRefused={oldW,newW,pct,why};q._transferListed=true;q._listDiscount=1.0;q._listTurn=0;
        logs.transfers.push({turn:0,kind:'raise_refused',club:t.name,n:q.n,uid:q._uid||'',pos:q.p.join('/'),r:q.r,age:q.age||25,oldW,newW,pct,why});
      }
    }
    const repT=t.rep||5,avgXt=t.xi&&t.xi.length?t.xi.reduce((s,x)=>s+x.r,0)/t.xi.length:0;
    const estR=estClubRev(t),curBill=clubWageBill(t)+managerWage(t.coach),dInt=(t.debt||0)*debtInterest(repT),acM=acadMaintCost(t.acadLevel||50);
    const lowC=isLowerClub(t),totalOut=curBill+dInt+acM,nearBroke=(t.debt||0)>maxDebtOf(repT)*(lowC?0.45:0.65)||(t.budget<0&&(t.debt||0)+(-t.budget)>maxDebtOf(repT)*(lowC?0.50:0.70));
    if(t.budget<0||(i!==L.me&&(totalOut>estR*(lowC?0.74:0.84)||nearBroke))){
      const listCands=t.squad.filter(p=>!p._transferListed&&canClubSellPlayer(t,p,true)).sort((a,b)=>(b._raiseRefused?1000:0)-(a._raiseRefused?1000:0)+(playerWage(b,repT,t.div||1,avgXt)-playerWage(a,repT,t.div||1,avgXt)));
      let needCov=Math.max(0,-t.budget)+(nearBroke?Math.max(0,(t.debt||0)-maxDebtOf(repT)*(lowC?0.35:0.55)):0),wageExcess=Math.max(0,totalOut-estR*(lowC?0.68:0.78));
      for(const dp of listCands){
        if(needCov<=0&&wageExcess<=0)break;
        dp._transferListed=true;dp._listDiscount=nearBroke?(lowC?0.85:0.90):1.0;dp._listTurn=0;
        needCov-=playerPrice(dp.r,dp.age,dp.p,dp);
        wageExcess-=playerWage(dp,repT,t.div||1,avgXt);
        if(i!==L.me)logs.transfers.push({turn:0,kind:'list',club:t.name,n:dp.n,uid:dp._uid||'',pos:dp.p.join('/'),r:dp.r,age:dp.age||25,price:playerPrice(dp.r,dp.age,dp.p,dp)});
      }
    }
  });
  const clubNames=new Set();for(const t of L.teams)for(const p of t.squad)clubNames.add(p.n.toLocaleLowerCase('tr'));
  const pool=[...runawayPool],foreignPool=[],poolNames=new Set(runawayPool.map(x=>x.n.toLocaleLowerCase('tr')));
  for(const fp of (L.foreignPool||[])){
    const q={...fp,s:nextS},lk=q.n.toLocaleLowerCase('tr');
    const res=agePlayerOneYear(q,1100),isAc=!!(q.academy||q.isAcademy);
    if(res.retired){
      const cr=ensureCareer(q,'Foreign Team');
      if(cr){cr.retired={year:L.year||1,season:L.season||leagueSeason,team:'Foreign Team',age:q.age,r:res.newR,pos:[...q.p]};recTx(q,'Foreign Team','Retired',0,'retire',L.year||1,L.season||leagueSeason,0)}
      if(!clubNames.has(lk))logs.retired.push({n:q.n,uid:q._uid||'',t:'Foreign Team',pos:q.p.join('/'),age:q.age,r:res.newR,acad:isAc});
      continue;
    }
    if(res.delta>0)logs.rising.push({n:q.n,uid:q._uid||'',t:'Foreign Team',pos:q.p.join('/'),age:q.age,oldR:res.oldR,newR:res.newR,delta:res.delta,acad:isAc,wk:!!q.wonderkid});
    else if(res.delta<0)logs.falling.push({n:q.n,uid:q._uid||'',t:'Foreign Team',pos:q.p.join('/'),age:q.age,oldR:res.oldR,newR:res.newR,delta:res.delta,acad:isAc,wk:!!q.wonderkid});
    if(clubNames.has(lk)||poolNames.has(lk))continue;
    if(q.targetAbroad&&Math.random()<abroadLoseChance(q))delete q.targetAbroad;
    const yrsLeft=(q.foreignYrsLeft||2)-1,slAvg=superLigAvgOvr();
    const stayP=yrsLeft<=0&&q.r>slAvg?clamp(0.10+(q.r-slAvg)*0.032+(q.targetAbroad?0.25:0),0.10,0.80):0;
    poolNames.add(lk);
    if(yrsLeft<=0&&Math.random()>=stayP){
      pool.push({pid:q.pid||('fr-'+pool.length+'-'+Date.now()),n:q.n,_uid:q._uid||nextUid(),p:[...q.p],r:q.r,age:q.age,s:nextS,price:playerPrice(q.r,q.age,q.p,q),from:'Foreign Team (Returned)',...(q.targetAbroad?{targetAbroad:true}:{}),...(!q.targetAbroad&&q.targetClub?{targetClub:q.targetClub}:{}),...(q.targetLeague?{targetLeague:true}:{}),...(q.targetCup?{targetCup:true}:{}),...(isAc?{academy:true,isAcademy:true}:{}),...(q.wonderkid?{wonderkid:true}:{})});
      recTx(q,'Foreign Team','Transfer Pool',0,'foreign-return',(L.year||1)+1,nextS,0);
      logs.transfers.push({turn:0,kind:'foreign-return',n:q.n,uid:q._uid||'',pos:q.p.join('/'),r:q.r,age:q.age});
    }else{
      foreignPool.push({pid:q.pid||('ft-'+foreignPool.length+'-'+Date.now()),n:q.n,_uid:q._uid||nextUid(),p:[...q.p],r:q.r,age:q.age,s:nextS,price:playerPrice(q.r,q.age,q.p,q),from:q.from||'Foreign Team',foreignYrsLeft:Math.max(1,yrsLeft),...(q.targetAbroad?{targetAbroad:true}:{}),...(q.targetAbroad?{targetAbroad:true}:{}),...(!q.targetAbroad&&q.targetClub?{targetClub:q.targetClub}:{}),...(q.targetLeague?{targetLeague:true}:{}),...(q.targetCup?{targetCup:true}:{}),...(isAc?{academy:true,isAcademy:true}:{}),...(q.wonderkid?{wonderkid:true}:{})});
    }
  }
  for(const p of (L.carryPool||[])){
    const q={...p,s:nextS},lk=q.n.toLocaleLowerCase('tr');
    const res=agePlayerOneYear(q,450),isAc=!!(q.academy||q.isAcademy);
    if(res.retired){if(!clubNames.has(lk))logs.retired.push({n:q.n,uid:q._uid||'',t:'Free Agent',pos:q.p.join('/'),age:q.age,r:res.newR,acad:isAc});continue}
    if(res.delta>0)logs.rising.push({n:q.n,uid:q._uid||'',t:'Free Agent',pos:q.p.join('/'),age:q.age,oldR:res.oldR,newR:res.newR,delta:res.delta,acad:isAc});
    else if(res.delta<0)logs.falling.push({n:q.n,uid:q._uid||'',t:'Free Agent',pos:q.p.join('/'),age:q.age,oldR:res.oldR,newR:res.newR,delta:res.delta,acad:isAc});
    if(clubNames.has(lk)||poolNames.has(lk))continue;
    poolNames.add(lk);
    pool.push({pid:'cp-'+pool.length+'-'+Date.now(),n:q.n,_uid:q._uid||nextUid(),p:[...q.p],r:q.r,age:q.age,s:nextS,price:playerPrice(q.r,q.age,q.p,q),from:q.from||'Free Agent',...(q.targetClub?{targetClub:q.targetClub}:{}),...(q.targetLeague?{targetLeague:true}:{}),...(q.targetCup?{targetCup:true}:{}),...(q.academy||q.isAcademy?{academy:true,isAcademy:true}:{})});
  }
  for(const p of (db.transferPool||[])){
    const lk=p.n.toLocaleLowerCase('tr');
    const fromYear1=(L.year||1)===1&&p.s===L.season;
    if((p.s!==nextS&&!fromYear1)||clubNames.has(lk)||poolNames.has(lk))continue;
    const q={...p,s:nextS,age:p.age||25};
    if(fromYear1){
      const res=agePlayerOneYear(q);
      if(res.retired){logs.retired.push({n:q.n,uid:'',t:'Free Agent',pos:q.p.join('/'),age:q.age,r:res.newR,acad:false});continue}
      if(res.delta>0)logs.rising.push({n:q.n,uid:'',t:'Free Agent',pos:q.p.join('/'),age:q.age,oldR:res.oldR,newR:res.newR,delta:res.delta,acad:false});
      else if(res.delta<0)logs.falling.push({n:q.n,uid:'',t:'Free Agent',pos:q.p.join('/'),age:q.age,oldR:res.oldR,newR:res.newR,delta:res.delta,acad:false});
    }
    poolNames.add(lk);
    pool.push({pid:'tp-'+pool.length+'-'+Date.now(),n:q.n,_uid:nextUid(),p:[...q.p],r:q.r,age:q.age,s:nextS,price:playerPrice(q.r,q.age,q.p),from:'Transfer Pool',...(Math.random()<abroadGainChance(q,true)?{targetAbroad:true}:{})});
  }
  logs.rising.sort((a,b)=>b.delta-a.delta||b.newR-a.newR||a.n.localeCompare(b.n,'tr'));
  logs.falling.sort((a,b)=>a.delta-b.delta||b.oldR-a.oldR||a.n.localeCompare(b.n,'tr'));
  logs.retired.sort((a,b)=>b.r-a.r||b.age-a.age||a.n.localeCompare(b.n,'tr'));
  logs.academy.sort((a,b)=>b.r-a.r||a.t.localeCompare(b.t,'tr'));
  const minPool=Math.max(40,L.teams.length*3);
  const targetPool=Math.max(minPool,pool.length+Math.max(4,Math.min(12,Math.round(logs.retired.length*0.5))));
  while(pool.length<targetPool){
    const rnd=Math.random(),grp=rnd<0.10?'GK':rnd<0.42?'DEF':rnd<0.74?'MID':'ATT';
    const templates=FOREIGN_POS[grp],pos=[...templates[Math.floor(Math.random()*templates.length)]];
    const fn=genForeignName(usedNames);
    const rr=Math.random(),r=rr<0.04?74+Math.floor(Math.random()*7):rr<0.22?66+Math.floor(Math.random()*8):rr<0.70?58+Math.floor(Math.random()*8):53+Math.floor(Math.random()*5);
    const ar=Math.random(),age=ar<0.30?19+Math.floor(Math.random()*5):ar<0.75?24+Math.floor(Math.random()*5):29+Math.floor(Math.random()*5);
    poolNames.add(fn.toLocaleLowerCase('tr'));
    pool.push({pid:'fg-'+pool.length+'-'+Date.now(),n:fn,_uid:nextUid(),p:pos,r,age,s:nextS,price:playerPrice(r,age,pos),from:'Foreign Agent',...(Math.random()<abroadGainChance({r,age},true)?{targetAbroad:true}:{})});
  }
  const mgrLogs=ageAllManagersOffseason(tbl,tb2,cupW,usedNames,justPromotedD3);
  logs.managers=[...(L.mgrEvents||[]).slice().reverse(),...mgrLogs,...(logs.managers||[])];
  logs.presidents=presLogs;
  const raiseAlerts=[];
  L.teams[L.me].squad.forEach(q=>{
    if(q._raisePending)raiseAlerts.push({n:q.n,uid:q._uid||'',...q._raisePending,pending:true});
    else if(q._demandedRaise)raiseAlerts.push({n:q.n,uid:q._uid||'',...q._demandedRaise,accepted:true});
    else if(q._cycleResetNoTrophy)raiseAlerts.push({n:q.n,uid:q._uid||'',noTrophy:true,w:playerWage(q,L.teams[L.me].rep||5)});
  });
  TWIN={fromYear:L.year||1,nextSeason:nextS,prizes,pool,foreignPool,sponsors:[],crises:[],soldBy:{},deals:[],bids:{},loanRequests:[],loansDone:[],raiseAlerts,turn:0,maxTurns:10,aiDone:false,aiAcadDone:false,endAcadDone:false,logs,logTab:'all',marketClub:'',marketSearch:'',marketPos:'',usedNames};
  $('tTransfer').hidden=false;$('tTransfer').disabled=false;
  renderTransferWindow();show('Transfer');
}
function maybePlayerToManager(q,cr,retTeam,logs){
  if(!L)return;
  const p0=(q.p&&q.p[0])||'MC';
  const ch=['MC','DM','AMC'].includes(p0)?0.20:['ML','MR','AML','AMR','WBL','WBR'].includes(p0)?0.16:['DC','DL','DR'].includes(p0)?0.14:p0==='ST'?0.11:0.08;
  if(Math.random()>=ch)return;
  const posB=['MC','DM','AMC'].includes(p0)?4:['ML','MR','AML','AMR','WBL','WBR'].includes(p0)?2:['DC','DL','DR'].includes(p0)?1:0;
  const r=clamp(Math.round(52+Math.random()*16+posB+((q.r||60)-65)*0.25),48,80);
  const age=Math.max(34,q.age||36);
  const played=[],allTeams=[];
  if(retTeam)played.push(retTeam);
  const sVals=cr&&cr.seasons?Object.values(cr.seasons).sort((a,b)=>a.year-b.year):[];
  let apps=0,mins=0,g=0,a=0,cs=0,motm=0,peakR=q.r||60;
  for(const s of sVals){
    apps+=s.apps||0;mins+=s.mins||0;g+=s.g||0;a+=s.a||0;cs+=s.cs||0;motm+=s.motm||0;
    peakR=Math.max(peakR,s.rStart||0,s.rEnd||0);
    for(const tm of (s.teams||[]))if(!allTeams.includes(tm))allTeams.push(tm);
  }
  for(const s of [...sVals].reverse())for(const tm of (s.teams||[]))if(!played.includes(tm))played.push(tm);
  L.managerPool=L.managerPool||[];
  if(L.managerPool.some(m=>m.n===q.n)||L.teams.some(t=>t.coach&&t.coach.n===q.n))return;
  const ps={lastTeam:retTeam,teams:allTeams,pos:[...(q.p||[p0])],peakR,apps,mins,g,a,cs,motm,trophies:cr&&cr.trophies?{...cr.trophies}:null,awards:cr&&cr.awards?[...cr.awards]:[]};
  const m=mkMgrObj({n:q.n,r,age,playedAt:played,retiredFromPlayer:true,playerUid:q._uid||(cr&&cr.uid)||'',playerSummary:ps,history:[{year:(L.year||1)+1,season:nextSeasonStr(L.season||leagueSeason),team:'Manager Pool',event:'Entered coaching',detail:`Retired ${p0} (${q.r} OVR, ${apps} apps, ${g}G ${a}A) from ${retTeam}`}]});
  L.managerPool.push(m);
  if(logs&&logs.managers)logs.managers.push(`⚽→🎓 <b>${esc(q.n)}</b> (${age}y, retired from <b>${esc(retTeam)}</b> · ${apps} apps, ${g}G ${a}A) became a manager (OVR <b>${r}</b>)`);
}
function ageAllManagersOffseason(tbl,tb2,cupW,usedNames,skipSet){
  const mLogs=[],yr=L.year||1,ss=L.season||leagueSeason;
  const evolve=(c,pos,expPos,wonSL,wonCup,T)=>{
    c.age=(c.age||48)+1;c.scores=[];c.matchFireBonus=0;c._lastTrigger='';
    const oldR=c.r,hasTrophy=wonSL||wonCup,why=[];
    let d=0;
    if(pos&&expPos){
      const beat=expPos-pos;
      if(beat>=5){d+=2;why.push(`overperformed #${pos} vs exp #${expPos}`)}
      else if(beat>=2){d+=1;why.push(`beat exp #${pos} vs #${expPos}`)}
      else if(beat<=-6){d-=2;why.push(`underperformed #${pos} vs exp #${expPos}`)}
      else if(beat<=-3){d-=1;why.push(`missed exp #${pos} vs #${expPos}`)}
    }
    if(wonSL&&wonCup){d+=2;why.push('won Double')}
    else if(wonSL){d+=1;why.push('won Süper Lig')}
    else if(wonCup){d+=1;why.push('won Turkish Cup')}
    if(oldR>=82&&!hasTrophy&&d>0){d=0;why.length=0}
    else if(oldR>=76&&!hasTrophy&&d>0&&Math.random()<0.5){d=0;why.length=0}
    if(d>0){
      if(oldR>=90){d=(Math.random()<(wonSL&&wonCup?0.45:0.20))?1:0}
      else if(oldR>=85){d=(Math.random()<(wonSL&&wonCup?0.75:0.45))?1:0}
      else if(oldR>=80){d=Math.min(d,(wonSL&&wonCup&&Math.random()<0.25)?2:(Math.random()<0.70?1:0))}
      if(d===0)why.push('high-OVR plateau');
    }
    if(c.age>=80){const dec=2+Math.floor(Math.random()*3);d-=dec;why.push(`age ${c.age} steep decline`)}
    else if(c.age>=75){const dec=1+(Math.random()<0.6?1:0);d-=dec;why.push(`age ${c.age} decline`)}
    else if(c.age>=65&&Math.random()<0.35){d-=1;why.push(`age ${c.age} decline`)}
    c.r=clamp(oldR+d,35,96);c.startR=c.r;c.lastOvrDelta=c.r-oldR;
    if(c.r!==oldR){
      const ic=c.r>oldR?'📈':'📉',tag=c.r>oldR?`+${c.r-oldR}`:`${c.r-oldR}`;
      mLogs.push(`${ic} ${mBtn(c)} (${T?esc(T.name):'Pool'}, ${c.age}y) OVR <b>${oldR} → ${c.r}</b> (${tag}${why.length?': '+esc(why.join(', ')):''})`);
    }
    return mgrRetirementProb(c,T,false);
  };
  L.foreignManagers=L.foreignManagers||[];
  const mgrForeignCh=(r,m)=>{const sl=(m&&m.trophies&&m.trophies.sl)||0,cp=(m&&m.trophies&&m.trophies.cup)||0,er=r+Math.min(10,sl*2.5+cp*1.2);return clamp(er<58?0.04:er<68?0.08+(er-58)*0.012:er<80?0.20+(er-68)*0.022:0.46+(er-80)*0.03,0.04,0.82)};
  const keepFM=[];
  for(const fm of L.foreignManagers){
    if(fm.retired)continue;
    const rp=evolve(fm,null,null,false,false,null);
    if(Math.random()<rp){fm.retired=true;fm.history.push({year:yr,season:ss,team:'Foreign Team',event:'Retired',detail:`Retired abroad at age ${fm.age}`});mLogs.push(`Manager ${mBtn(fm)} (${fm.age}y, OVR ${fm.r}) retired abroad`);continue}
    fm.foreignYrsLeft=(fm.foreignYrsLeft||2)-1;
    if(fm.foreignYrsLeft<=0){
      if(Math.random()<0.25){fm.foreignYrsLeft=1;keepFM.push(fm);continue}
      delete fm.foreignYrsLeft;
      fm.history.push({year:yr,season:ss,team:'Manager Pool',event:'Returned from abroad',detail:'Available to hire again'});
      L.managerPool=L.managerPool||[];L.managerPool.push(fm);
      mLogs.push(`Manager ${mBtn(fm)} (${fm.age}y, OVR ${fm.r}) returned from <b>Foreign Team</b> to Manager Pool`);
    }else keepFM.push(fm);
  }
  L.foreignManagers=keepFM;
  if(L.l3Archive)for(const ak of Object.keys(L.l3Archive)){
    const ar=L.l3Archive[ak];ar.yrsInL3=(ar.yrsInL3||0)+1;
    if(ar.president){ar.president.age=(ar.president.age||54)+1;ar.president.tenure=(ar.president.tenure||0)+1;if(ar.president.age>=65&&Math.random()<presRetireProb(ar.president,false)){(ar.pastPresidents=ar.pastPresidents||[]).push({...ar.president,exitReason:`Retired in 3rd League at age ${ar.president.age}`});ar.president=genPresident(ar.name,2,new Set())}}
    if(ar.coach){ar.coach.age=(ar.coach.age||48)+1;if(Math.random()<mgrRetirementProb(ar.coach,null,false)){ar.coach.retired=true;ar.coach.history.push({year:yr,season:ss,team:ar.name,event:'Retired (3rd League)',detail:`Retired at age ${ar.coach.age}`});ar.coach=null}else if(ar.yrsInL3>=2&&Math.random()<clamp((ar.coach.r-45)*0.028,0.15,0.90)){ar.coach.history.push({year:yr,season:ss,team:ar.name,event:'Left 3rd League club',detail:'Moved to Manager Pool'});L.managerPool=L.managerPool||[];L.managerPool.push(ar.coach);mLogs.push(`Manager ${mBtn(ar.coach)} (${ar.coach.r}) left 3rd League <b>${esc(ar.name)}</b>`);ar.coach=null}}
  }
  for(const m of (L.managerPool||[])){
    if(m.retired)continue;
    const rp=evolve(m,null,null,false,false,null);
    if(Math.random()<rp){m.retired=true;m.history.push({year:yr,season:ss,team:'Manager Pool',event:'Retired',detail:`Retired at age ${m.age}`});mLogs.push(`🏁 Manager ${mBtn(m)} (${m.age}y, OVR ${m.r}) retired from pool`)}
  }
  const _stayM=[];for(const m of(L.managerPool||[])){if(m.retired)continue;if(Math.random()<mgrForeignCh(m.r,m)){m.foreignYrsLeft=2;m.history.push({year:yr,season:ss,team:'Foreign Team',event:'Moved abroad',detail:'Coaching a foreign team (min 2 yrs)'});L.foreignManagers.push(m);mLogs.push(`Manager ${mBtn(m)} (${m.age}y, OVR ${m.r}) left to coach a <b>Foreign Team</b> (min 2 yrs)`)}else _stayM.push(m)}L.managerPool=_stayM;
  L.teams.forEach((t,i)=>{
    if(skipSet&&skipSet.has(i))return;
    const in1=tbl.findIndex(x=>x.i===i),in2=tb2?tb2.findIndex(x=>x.i===i):-1;
    const pos=in1>=0?in1+1:(in2>=0?in2+1:0),c=t.coach;if(!c)return;
    const rp=evolve(c,pos,t.expectedPos||pos,i===tbl[0].i,i===cupW,t);
    if(Math.random()<rp){
      c.retired=true;c.history.push({year:yr,season:ss,team:t.name,event:'Retired',detail:`Retired at age ${c.age}`});
      mLogs.push(`🏁 ${mBtn(c)} (${c.age}y, OVR ${c.r}) retired from <b>${esc(t.name)}</b>`);
      t.coach=null;
    }else if(i!==L.me&&((pos>(t.expectedPos||pos)&&(c.boardRel||75)<(hasTrait(t,'impatient')?58:52))||(pos-(t.expectedPos||pos))>=(hasTrait(t,'impatient')?3:4)||(c.boardRel||75)<35)){
      c.history.push({year:yr,season:ss,team:t.name,event:'Parted ways',detail:`Finished #${pos} (expected #${t.expectedPos||pos})`});
      c.firedBans=c.firedBans||{};c.firedBans[t.name]=yr;c.boardRel=75;L.managerPool.push(c);
      mLogs.push(`💼 <b>${esc(t.name)}</b> parted ways with ${mBtn(c)} (#${pos} vs exp #${t.expectedPos||pos})`);
      t.coach=null;
    }else if(pos<=(t.expectedPos||pos)){
      c.boardRel=clamp(Math.round((c.boardRel||75)*0.65+75*0.35),55,100);
    }
  });
  topUpManagerPool(10);
  L.teams.forEach((t,i)=>{if(!t.coach&&i!==L.me){const nm=hireBestAffordableMgr(i,false);if(nm)mLogs.push(`🤝 <b>${esc(t.name)}</b> hired ${mBtn(nm)} (${nm.age}y, OVR ${nm.r})`)}});
  if(!L.teams[L.me].coach){L.teams[L.me]._needHire=true}
  return mLogs;
}
function finishTransferWindowAcademy(onlyMe=false){
  if(!TWIN||!L)return;
  const used=TWIN.usedNames||new Set();
  L.teams.forEach((t,i)=>{
    if(onlyMe?i!==L.me:i===L.me)return;
    if(t._endAcadDone)return;
    t._endAcadDone=true;
    const slAc=parse(t.form),needAc={},baseAcQ=acadIntakeBase(t);
    for(const s of slAc)needAc[s.pos]=(needAc[s.pos]||0)+1;
    let added=0;
    while(added<3&&t.squad.length<22){
      const ps=Object.keys(needAc).map(pos=>({pos,have:t.squad.filter(q=>q.p.includes(pos)).length,need:needAc[pos]})).filter(x=>x.have<x.need+1).sort((a,b)=>(a.have===0?0:1)-(b.have===0?0:1)||a.have-b.have);
      if(!ps.length)break;
      const pos=ps[0].pos,yName=genTurkishName(used);
      let yR=clamp(baseAcQ+Math.floor(Math.random()*7)-5,30,82),yAge=17+Math.floor(Math.random()*3),isWk=false;
      if(!t._endWkDone&&Math.random()<wonderkidChance(baseAcQ)*0.45){t._endWkDone=true;isWk=true;yR=clamp(baseAcQ+4+Math.floor(Math.random()*5),40,92);yAge=16+Math.floor(Math.random()*2)}
      const np={n:yName,_uid:nextUid(),p:[pos],r:yR,age:yAge,s:TWIN.nextSeason,form:0,yc:0,sus:0,cupYc:0,cupSus:0,inj:0,fatigue:0,sat:50,clubTenure:1,_lastDelta:0,academy:true,isAcademy:true,wonderkid:isWk,raiseTimer:0,_cycleStartYear:(L.year||1)+1,wageBase:0};
      np._acadTraitChecked=true;if(Math.random()<0.20){np.targetClub=t.name;((TWIN.logs=TWIN.logs||{}).traits=TWIN.logs.traits||[]).push(`🌱 ${pBtn(yName,np._uid)} (${esc(t.name)}) promoted with <b>Wants to play for ${esc(t.name)}</b>`)}
      t.squad.push(np);t._ver=(t._ver||0)+1;t._ev=null;
      recTx(np,'Academy',t.name,0,'academy',(L.year||1)+1,TWIN.nextSeason,TWIN.turn||0);
      (TWIN.logs=TWIN.logs||{transfers:[],rising:[],falling:[],retired:[],academy:[],managers:[]}).academy.push({n:yName,uid:np._uid,t:t.name,pos,age:yAge,r:yR,wk:isWk});
      added++;
    }
    if(added>0&&i!==L.me)applyClubBest(i);
  });
}
function teamNeeds(t,formOverride){
  const ev=getClubEval(t),f=formOverride||ev.b.form,sl=formOverride?parse(f):ev.sl;
  const need={},have={};
  for(const x of sl)need[x.pos]=(need[x.pos]||0)+1;
  for(const pos of Object.keys(need))have[pos]=t.squad.filter(p=>p.p.includes(pos)).length;
  const empty=new Set(),thin=new Set();
  for(const pos of Object.keys(need)){if(have[pos]===0)empty.add(pos);else if(have[pos]<=1||have[pos]<=need[pos])thin.add(pos)}
  const curXI=formOverride?(t.xi||[]):ev.b.xi;
  const avgXI=curXI.length?curXI.reduce((s,p)=>s+p.r,0)/curXI.length:60;
  const minAt={};
  for(const x of curXI)if(minAt[x.at]===undefined||x.r<minAt[x.at])minAt[x.at]=x.r;
  return{b:ev.b,sl,need,have,empty,thin,curXI,avgXI,minAt};
}

const FOREIGN_BIDDER=-2;
const winMaxTx=()=>(TWIN&&TWIN.isWinter)?4:15;
const winWageFrac=()=>(TWIN&&TWIN.isWinter)?0.5:1.0;
function winterTeamNeedScore(ti,t,nd){
  if(!TWIN||!TWIN.isWinter)return 1;
  const tb=standings(t.div||1),pos=tb.findIndex(x=>x.i===ti)+1,exp=t.expectedPos||pos,underperf=pos-exp,n=tb.length;
  const fitCnt=t.squad.filter(p=>!(p.inj>0)).length;
  if(nd.empty.size>0||fitCnt<13)return 3;
  if(underperf>=4||(n>=6&&pos>=n-3))return 3;
  if(underperf>=2||(t.momentum||0)<=-2.0)return 2;
  if(nd.thin.size>0)return 1;
  return 0;
}
const bidderName=idx=>idx===FOREIGN_BIDDER?'Foreign Team':(L.teams[idx]?L.teams[idx].name:'Club');
const borrowRoom=ti=>{const t=L.teams[ti];return t?Math.max(0,+(maxDebtOf(t.rep||5)-(t.debt||0)).toFixed(1)):0};
const availBudget=ti=>{const t=L.teams[ti];if(!t)return 0;let res=0;if(TWIN&&TWIN.bids)for(const k in TWIN.bids)if(TWIN.bids[k].highBidder===ti)res+=TWIN.bids[k].highBid;return Math.max(0,+(t.budget-res).toFixed(1))};
const aiSpendLimit=(ti,allowDebt=false)=>{
  const av=availBudget(ti),t=L.teams[ti];if(!t)return av;
  const rep=t.rep||5,mx=maxDebtOf(rep);
  if(isLowerClub(t)){
    if(t.budget<0||(t.debt||0)>mx*0.40)return 0;
    return Math.max(0,+(av-((t.div||1)===2?0.3:0.8)).toFixed(1));
  }
  if(t.budget<0||(t.debt||0)>mx*0.65)return 0;
  if(!allowDebt)return av;
  const room=Math.max(0,+(mx*0.72-(t.debt||0)).toFixed(1));if(room<=0)return av;
  const amb=(rep>=6||hasTrait(t,'star_struck')||hasTrait(t,'big_spender')||hasTrait(t,'oil_money'));
  return amb?+(av+Math.min(room,mx*0.35)).toFixed(1):av;
};
const pendingBuys=ti=>{let c=0;if(TWIN&&TWIN.bids)for(const k in TWIN.bids)if(TWIN.bids[k].highBidder===ti)c++;return c};
const hasOpenBid=(kind,clubOrPid,pname)=>{if(!TWIN||!TWIN.bids)return null;if(kind==='pool')return TWIN.bids['pool:'+clubOrPid]||null;const ci=typeof clubOrPid==='number'?clubOrPid:L.teams.indexOf(clubOrPid);return TWIN.bids['club:'+ci+'|'+pname]||null};
const freeAgentWageFor=(p,rep,div=1,clubAvg=0)=>{const des=classicWage(p,rep,div,clubAvg);if(!p||!p.freeAgent)return des;const top=Math.max(des,p.demandedWageStart||des);return +(top-(top-des)*(p.wageDecayStep||0)).toFixed(2)};
const expectedAnnualWage=(p,rep,div=1,clubAvg=0)=>(p&&p.freeAgent)?freeAgentWageFor(p,rep,div,clubAvg):classicWage(p,rep,div,clubAvg);
const reservedWages=ti=>{const t=L.teams[ti];if(!t||!TWIN||!TWIN.bids)return 0;const ax=t.xi&&t.xi.length?t.xi.reduce((s,p)=>s+p.r,0)/t.xi.length:0;let w=0;for(const k in TWIN.bids)if(TWIN.bids[k].highBidder===ti)w+=expectedAnnualWage(TWIN.bids[k].p,t.rep||5,t.div||1,ax);return +w.toFixed(2)};
const clubAskPrice=(ti,p)=>{const mv=playerPrice(p.r,p.age,p.p,p);if(p._transferListed)return Math.max(0.5,+(mv*(p._listDiscount??1.0)).toFixed(1));return +(mv*1.25).toFixed(1)};
function aiMaxOvr(ti,t,p){
  const rep=t.rep||5,vet=(p.age||25)>=32?2:0,oil=hasTrait(t,'oil_money')?2:0;
  if(rep>=8)return 99;if(rep===7)return 78+vet+oil;if(rep===6)return 73+vet+oil;
  if(rep===5)return 69+vet+oil;if(rep===4)return 66+vet+oil;if(rep===3)return 63+vet+oil;
  return Math.round(55+rep*2.5+vet+oil);
}
function aiCanAffordWage(ti,p,nd,feeCost=0,ctx=null){
  const t=L.teams[ti],rep=t.rep||5,div=t.div||1,avgX=nd?nd.avgXI:0,w=expectedAnnualWage(p,rep,div,avgX);
  const halfW=+(w*winWageFrac()).toFixed(2),cashNeed=feeCost+(TWIN&&TWIN.isWinter?halfW:0);
  const extraDebt=Math.max(0,cashNeed-Math.max(0,t.budget)),newDebt=(t.debt||0)+extraDebt,mxD=maxDebtOf(rep),lowC=isLowerClub(t);
  if(newDebt>mxD*(lowC?0.45:(hasTrait(t,'oil_money')?0.85:0.75)))return false;
  const estInt=newDebt*debtInterest(rep),acM=acadMaintCost(t.acadLevel||50);
  const estRev=ctx?ctx.estRev:estClubRev(t),curBill=ctx?ctx.curBill:(clubWageBill(t)+managerWage(t.coach)+reservedWages(ti));
  const newBill=curBill+w,projNet=(t.budget-cashNeed)+estRev-newBill-estInt-acM;
  const richNoDebt=!lowC&&(t.budget-cashNeed)>=25&&newDebt===0;
  const starPush=!lowC&&hasTrait(t,'star_struck')&&starStruckNeedsStar(ti,t)&&p.r>=76;
  const isFill=nd&&(p.p.some(pos=>nd.empty.has(pos)||nd.thin.has(pos))||t.squad.length<16);
  const floor=lowC?(t.squad.length<13?0.2:(isFill&&feeCost<=1.0?0.4:0.8)):(richNoDebt?-12:(starPush?-6:(hasTrait(t,'oil_money')?0.5:hasTrait(t,'big_spender')?1.5:3.0)));
  if(projNet<floor)return false;
  const lowCap=isFill&&feeCost<=1.0?0.92:0.86;
  if(lowC&&newBill+acM>estRev*lowCap&&t.squad.length>=13)return false;
  const maxOneShare=richNoDebt?0.45:(starPush?0.35:(hasTrait(t,'oil_money')?0.28:hasTrait(t,'star_struck')?0.24:0.18));
  if(w>estRev*maxOneShare&&!(richNoDebt||p.r>=78&&projNet>=2))return false;
  if(p.freeAgent&&w>classicWage(p,rep,div,avgX)*1.15){
    const bigUp=nd&&(p.p.some(pos=>nd.empty.has(pos))||p.r>=nd.avgXI+3);
    if(projNet<6&&!bigUp)return false;
  }
  return true;
}
function starStruckNeedsStar(ti,t){
  let pendStars=0;
  if(TWIN&&TWIN.bids)for(const k in TWIN.bids){const b=TWIN.bids[k];if(b.highBidder===ti&&b.p.r>=76)pendStars++}
  const starsBought=t.squad.filter(x=>x._boughtThisWin&&x.r>=76).length+pendStars;
  const starCount=t.squad.filter(x=>x.r>=76).length;
  return starsBought<2&&starCount<4;
}
function aiMaxBid(ti,p,nd,isPool,isListed=false,ctx=null){
  const t=L.teams[ti],av=ctx?ctx.av:availBudget(ti);
  if(p.r>aiMaxOvr(ti,t,p))return 0;
  const mv=playerPrice(p.r,p.age,p.p,p);
  const base=p.freeAgent?+(mv*0.65).toFixed(1):isPool?mv:isListed?+(mv*(p._listDiscount??1.0)).toFixed(1):+(mv*1.2).toFixed(1);
  let maxGain=0;for(const pos of p.p)if(nd.minAt[pos]!==undefined)maxGain=Math.max(maxGain,p.r-nd.minAt[pos]);
  let mult=1.05,capFrac=0.45;
  if(p.p.some(pos=>nd.empty.has(pos))){mult=1.45;capFrac=0.90}
  else if(p.r>=74&&maxGain>=2){mult=1.25+Math.min(0.20,maxGain*0.02);capFrac=0.88}
  else if(p.p.some(pos=>nd.thin.has(pos))){mult=1.30;capFrac=0.65}
  else if(maxGain>=1){mult=1.15+Math.min(0.25,maxGain*0.03);capFrac=0.70}
  else if(t.squad.length<21&&p.r>=nd.avgXI-4){mult=1.12;capFrac=0.45}
  else if(t.squad.length<19&&(p.age||25)<=23&&p.r>=nd.avgXI-7){mult=1.05;capFrac=0.30}
  else if(TWIN&&(TWIN.turn||0)>=5&&isPool&&t.squad.length<22&&p.r>=nd.avgXI-6){mult=1.05;capFrac=0.35}
  else return 0;
  if(hasTrait(t,'oil_money')){mult*=1.18;capFrac=Math.max(capFrac,0.90)}
  else if(hasTrait(t,'big_spender')){mult*=1.10;capFrac=Math.min(0.90,capFrac+0.12)}
  if(hasTrait(t,'star_struck')){
    if(starStruckNeedsStar(ti,t)){
      if(p.r>=76){mult*=1.18;capFrac=Math.max(capFrac,0.92)}
      else if(p.r<=64&&!p.p.some(pos=>nd.empty.has(pos)))return 0;
    }else{
      if(p.r>=76){mult*=0.80;capFrac=Math.min(capFrac,0.40)}
      else if(p.r>=62&&p.r<=73){mult*=1.05;capFrac=Math.max(capFrac,0.55)}
    }
  }
  if(hasTrait(t,'academy_focused')&&(p.age||25)<=22&&p.r>=nd.avgXI-5){mult*=1.12;capFrac=Math.max(capFrac,0.75)}
  if(isListed)mult*=1.08;
  const allowD=p.r>=73||(p.p.some(pos=>nd.empty.has(pos)));
  const debtCap=ctx?(allowD?ctx.slT:ctx.slF):aiSpendLimit(ti,allowD);
  const maxB=Math.min(debtCap,+(debtCap*capFrac).toFixed(1),+(base*mult).toFixed(1));
  if(!aiCanAffordWage(ti,p,nd,Math.min(maxB,base),ctx))return 0;
  return maxB;
}
function scoreCandidate(ti,p,nd,cost,isPool,isListed,ctx=null){
  const t=L.teams[ti],av=ctx?ctx.av:availBudget(ti);
  if(p.r>aiMaxOvr(ti,t,p))return -1;
  const ageBonus=(posGroup(p.p).peak-(p.age||25))*6;let sc=-1,maxGain=0;
  for(const pos of p.p)if(nd.minAt[pos]!==undefined)maxGain=Math.max(maxGain,p.r-nd.minAt[pos]);
  if(p.p.some(pos=>nd.empty.has(pos)))sc=10000+p.r*15+ageBonus-cost;
  else if(p.r>=74&&maxGain>=2)sc=7500+maxGain*60+p.r*12+ageBonus-cost*0.3;
  else if(p.p.some(pos=>nd.thin.has(pos)))sc=5000+(av>=15&&!isLowerClub(t)?1800:0)+p.r*12+ageBonus-cost;
  else if(maxGain>=1)sc=1800+maxGain*45+p.r*6+ageBonus-cost*0.5;
  else if(t.squad.length<(av>=15&&!isLowerClub(t)?25:21)&&p.r>=nd.avgXI-(av>=25&&!isLowerClub(t)&&t.squad.length<20?((p.age||25)<=24?9:7):(av>=15&&!isLowerClub(t)&&nd.thin.size?12:4)))sc=700+p.r*6+ageBonus-cost;
  else if(t.squad.length<19&&(p.age||25)<=23&&p.r>=nd.avgXI-7)sc=250+p.r*3+ageBonus-cost;
  else if((TWIN.turn||0)>=5&&isPool&&t.squad.length<22&&p.r>=nd.avgXI-6)sc=150+p.r*4+ageBonus-cost;
  if(sc<=0)return -1;
  const maxB=aiMaxBid(ti,p,nd,isPool,isListed,ctx);
  if(cost>maxB||!aiCanAffordWage(ti,p,nd,cost,ctx))return -1;
  if(isListed){
    const goodFit=p.p.some(pos=>nd.empty.has(pos))||maxGain>=1||(p.p.some(pos=>nd.thin.has(pos))&&p.r>=nd.avgXI-4)||(t.squad.length<20&&p.r>=nd.avgXI-3);
    if(goodFit)sc+=1500+Math.round((1-(p._listDiscount??1))*600);
  }
  if(p.freeAgent&&cost===0)sc+=400;
  if(hasTrait(t,'star_struck')){
    if(starStruckNeedsStar(ti,t)){
      if(p.r>=76)sc+=4200+p.r*25;
      else if(p.r<=64&&!p.p.some(pos=>nd.empty.has(pos)))sc-=1800;
    }else{
      if(p.r>=62&&p.r<=73)sc+=1500;
      else if(p.r>=76)sc-=1800;
    }
  }
  if(hasTrait(t,'academy_focused')){if((p.age||25)<=22&&p.r>=58)sc+=1100;else if((p.age||25)>=30&&!p.p.some(pos=>nd.empty.has(pos)))sc-=900}
  if(hasTrait(t,'impatient')){if(maxGain>=2&&(p.age||25)>=22&&(p.age||25)<=30)sc+=1100;else if((p.age||25)<=19&&p.r<nd.avgXI)sc-=700}
  if((hasTrait(t,'oil_money')||hasTrait(t,'big_spender'))&&p.r>=72)sc+=700;
  return sc;
}
function settleBid(bid){
  if(!TWIN||!TWIN.bids||!TWIN.bids[bid.key])return false;
  const p=bid.p,isW=!!TWIN.isWinter,mxTx=winMaxTx();
  if(bid.highBidder===FOREIGN_BIDDER){
    delete TWIN.bids[bid.key];
    TWIN.foreignPool=TWIN.foreignPool||[];
    if(bid.kind==='pool'){
      const idx=TWIN.pool.indexOf(p);if(idx<0)return false;
      TWIN.pool.splice(idx,1);
      const _ta1=!!p.targetAbroad||Math.random()<abroadGainChance(p);const fp={pid:p.pid||('ft-'+TWIN.foreignPool.length+'-'+Date.now()),n:p.n,_uid:p._uid||nextUid(),p:[...p.p],r:p.r,age:p.age||25,s:TWIN.nextSeason,price:playerPrice(p.r,p.age,p.p,p),from:p.from||'Transfer Pool',foreignYrsLeft:2,...(_ta1?{targetAbroad:true}:{}),...(p.targetAbroad?{targetAbroad:true}:{}),...(!p.targetAbroad&&p.targetClub?{targetClub:p.targetClub}:{}),...(p.targetLeague?{targetLeague:true}:{}),...(p.targetCup?{targetCup:true}:{}),...(p.academy||p.isAcademy?{academy:true,isAcademy:true}:{}),...(p.wonderkid?{wonderkid:true}:{}),...(p.attrMode?{attrMode:p.attrMode}:{}),...(p.w?{w:{...p.w}}:{}),...(p.attrs?{attrs:{...p.attrs}}:{})};
      TWIN.foreignPool.push(fp);
      recordDeal('Foreign Team',p.from||'Transfer Pool',fp,bid.highBid);
      return true;
    }
    const S=L.teams[bid.sellerIdx];
    if(!S||p.loan||S.sells>=mxTx||S.squad.length<=11)return false;
    if(!p._transferListed&&bid.sellerIdx!==L.me&&!canClubSellPlayer(S,p,false)&&!(bid.highBid>=playerPrice(p.r,p.age,p.p,p)*1.20&&S.squad.length>13))return false;
    const sIdx=S.squad.indexOf(p);if(sIdx<0)return false;
    const axS=S.xi&&S.xi.length?S.xi.reduce((s,q)=>s+q.r,0)/S.xi.length:0;
    const sRef=isW?+(playerWage(p,S.rep||5,S.div||1,axS)*0.5).toFixed(2):0;
    S.squad.splice(sIdx,1);S.budget=+(S.budget+bid.highBid+sRef).toFixed(1);S.sells++;S._ver=(S._ver||0)+1;S._ev=null;
    if(bid.sellerIdx===L.me)S.xi=S.xi.filter(x=>x!==p);
    const _ta2=!!p.targetAbroad||Math.random()<abroadGainChance(p);const fp={pid:'ft-'+TWIN.foreignPool.length+'-'+Date.now(),n:p.n,_uid:p._uid||nextUid(),p:[...p.p],r:p.r,age:p.age||25,s:TWIN.nextSeason,price:playerPrice(p.r,p.age,p.p,p),from:S.name,foreignYrsLeft:2,...(_ta2?{targetAbroad:true}:{}),...(p.targetAbroad?{targetAbroad:true}:{}),...(!p.targetAbroad&&p.targetClub?{targetClub:p.targetClub}:{}),...(p.targetLeague?{targetLeague:true}:{}),...(p.targetCup?{targetCup:true}:{}),...(p.academy||p.isAcademy?{academy:true,isAcademy:true}:{}),...(p.wonderkid?{wonderkid:true}:{}),...(p.attrMode?{attrMode:p.attrMode}:{}),...(p.w?{w:{...p.w}}:{}),...(p.attrs?{attrs:{...p.attrs}}:{})};
    TWIN.foreignPool.push(fp);
    recordDeal('Foreign Team',S.name,fp,bid.highBid);
    return true;
  }
  delete TWIN.bids[bid.key];
  const B=L.teams[bid.highBidder];
  if(!B||B.buys>=mxTx||B.squad.some(q=>q.n.toLocaleLowerCase('tr')===p.n.toLocaleLowerCase('tr')))return false;
  const rep=B.rep||5,div=B.div||1,avgXB=B.xi&&B.xi.length?B.xi.reduce((s,q)=>s+q.r,0)/B.xi.length:0;
  const faW=p.freeAgent?freeAgentWageFor(p,rep,div,avgXB):0;
  const newWageBase=p.freeAgent&&faW>classicWage(p,rep,div,avgXB)?faW:0;
  const bHalfW=isW?+(Math.max(classicWage(p,rep,div,avgXB),newWageBase)*0.5).toFixed(2):0;
  const totBuyCost=+(bid.highBid+bHalfW).toFixed(2);
  if(B.budget<totBuyCost){
    const need=+(totBuyCost-Math.max(0,B.budget)).toFixed(1);
    if((B.debt||0)+need>maxDebtOf(rep))return false;
    B.debt=+((B.debt||0)+need).toFixed(1);B.budget=+(B.budget+need).toFixed(1);
    (TWIN.logs=TWIN.logs||{transfers:[]}).transfers.unshift({turn:TWIN.turn||1,kind:'debt_take',club:B.name,n:p.n,amt:need,debt:B.debt});
  }
  const nextYr=(L.year||1)+(isW?0:1),keepTimer=isW?(p.raiseTimer||0):0,keepCycle=isW?(p._cycleStartYear||1):nextYr;
  if(bid.kind==='pool'){
    const idx=TWIN.pool.indexOf(p);if(idx<0)return false;
    TWIN.pool.splice(idx,1);
    B.budget=+(B.budget-totBuyCost).toFixed(1);B.buys++;B._ver=(B._ver||0)+1;B._ev=null;
    const newSat=p.targetClub?(p.targetClub===B.name?62:45):50;
    const bought={n:p.n,_uid:p._uid||nextUid(),p:[...p.p],r:p.r,age:p.age||25,s:TWIN.nextSeason,form:0,yc:0,sus:0,cupYc:0,cupSus:0,fatigue:0,inj:0,sat:newSat,clubTenure:1,raiseTimer:keepTimer,_cycleStartYear:keepCycle,wageBase:newWageBase,_boughtThisWin:true,...(p.targetAbroad?{targetAbroad:true}:{}),...(!p.targetAbroad&&p.targetClub?{targetClub:p.targetClub}:{}),...(p.targetLeague?{targetLeague:true}:{}),...(p.targetCup?{targetCup:true}:{}),...(p.academy||p.isAcademy?{academy:true,isAcademy:true}:{}),...(p.wonderkid?{wonderkid:true}:{}),...(p.attrMode?{attrMode:p.attrMode}:{}),...(p.w?{w:{...p.w}}:{}),...(p.attrs?{attrs:{...p.attrs}}:{})};
    B.squad.push(bought);
    recordDeal(B.name,p.from||'Transfer Pool',bought,bid.highBid);
    return true;
  }
  const S=L.teams[bid.sellerIdx];
  if(!S||p.loan||S.sells>=mxTx||S.squad.length<=11)return false;
  const sIdx=S.squad.indexOf(p);if(sIdx<0)return false;
  const axS=S.xi&&S.xi.length?S.xi.reduce((s,q)=>s+q.r,0)/S.xi.length:0;
  const sRef=isW?+(playerWage(p,S.rep||5,S.div||1,axS)*0.5).toFixed(2):0;
  S.squad.splice(sIdx,1);S.budget=+(S.budget+bid.highBid+sRef).toFixed(1);S.sells++;S._ver=(S._ver||0)+1;S._ev=null;
  if(bid.sellerIdx===L.me)S.xi=S.xi.filter(x=>x!==p);
  B.budget=+(B.budget-totBuyCost).toFixed(1);B.buys++;B._ver=(B._ver||0)+1;B._ev=null;
  const newSat=p.targetClub?(p.targetClub===B.name?62:45):50;
  const bought={n:p.n,_uid:p._uid||nextUid(),p:[...p.p],r:p.r,age:p.age||25,s:TWIN.nextSeason,form:p.form||0,yc:isW?(p.yc||0):0,sus:isW?(p.sus||0):0,cupYc:isW?(p.cupYc||0):0,cupSus:isW?(p.cupSus||0):0,fatigue:0,inj:isW?(p.inj||0):0,sat:newSat,clubTenure:1,raiseTimer:keepTimer,_cycleStartYear:keepCycle,wageBase:isW?(p.wageBase||0):0,_boughtThisWin:true,...(p.targetAbroad?{targetAbroad:true}:{}),...(!p.targetAbroad&&p.targetClub?{targetClub:p.targetClub}:{}),...(p.targetLeague?{targetLeague:true}:{}),...(p.targetCup?{targetCup:true}:{}),...(p.academy||p.isAcademy?{academy:true,isAcademy:true}:{}),...(p.wonderkid?{wonderkid:true}:{}),...(p.attrMode?{attrMode:p.attrMode}:{}),...(p.w?{w:{...p.w}}:{}),...(p.attrs?{attrs:{...p.attrs}}:{})};
  B.squad.push(bought);
  recordDeal(B.name,S.name,bought,bid.highBid);
  return true;
}
function settleAllBids(onlyOlderThanTurn){
  if(!TWIN||!TWIN.bids)return false;
  let moved=false;
  for(const k of Object.keys(TWIN.bids)){
    const b=TWIN.bids[k];
    if(onlyOlderThanTurn!==undefined&&b.lastBidTurn>=onlyOlderThanTurn)continue;
    if(onlyOlderThanTurn!==undefined&&b.kind==='club'&&b.sellerIdx===L.me&&!b.p._transferListed)continue;
    const prevS=b.sellerIdx;
    if(settleBid(b)){
      if(b.highBidder!==L.me&&b.highBidder!==FOREIGN_BIDDER)applyClubBest(b.highBidder);
      if(b.kind==='club'&&prevS!==null&&prevS!==undefined){if(prevS!==L.me)applyClubBest(prevS);else syncYourXI()}
      moved=true;
    }
  }
  return moved;
}

function releaseFeeOf(ti,p){
  const t=L.teams[ti];if(!t||!p)return 0;
  const ax=t.xi&&t.xi.length?t.xi.reduce((s,q)=>s+q.r,0)/t.xi.length:0;
  return +(playerWage(p,t.rep||5,t.div||1,ax)*2).toFixed(2);
}
function canReleasePlayer(ti,p){
  const t=L.teams[ti];if(!t||!p||p.loan||p._boughtThisWin||t.squad.length<=11||hasOpenBid('club',ti,p.n))return false;
  if(p.p.every(x=>x==='GK')&&t.squad.filter(q=>q!==p&&q.p.includes('GK')).length===0)return false;
  return availBudget(ti)>=releaseFeeOf(ti,p);
}
function executeRelease(ti,p,turnNum){
  if(!canReleasePlayer(ti,p))return false;
  const t=L.teams[ti],idx=t.squad.indexOf(p);if(idx<0)return false;
  const fee=releaseFeeOf(ti,p),axT=t.xi&&t.xi.length?t.xi.reduce((s,q)=>s+q.r,0)/t.xi.length:0;
  const wDem=classicWage(p,t.rep||5,t.div||1,axT);
  t.squad.splice(idx,1);if(ti===L.me)t.xi=t.xi.filter(x=>x!==p);
  t.budget=+(t.budget-fee).toFixed(1);t._ver=(t._ver||0)+1;t._ev=null;
  delete p._transferListed;delete p._targetedSell;delete p._loanListed;delete p._listDiscount;delete p._listTurn;delete p._targetedSell;delete p.at;delete p._manual;
  TWIN.pool.push({pid:'rel-'+Date.now()+'-'+Math.random().toString(36).slice(2,6),n:p.n,_uid:p._uid||nextUid(),p:[...p.p],r:p.r,age:p.age||25,s:TWIN.nextSeason,price:0,freeAgent:true,refusedClub:t.name,demandedWageStart:wDem,wageDecayStep:0,from:t.name+' (Released)',...(p.targetAbroad?{targetAbroad:true}:{}),...(!p.targetAbroad&&p.targetClub?{targetClub:p.targetClub}:{}),...(p.targetLeague?{targetLeague:true}:{}),...(p.targetCup?{targetCup:true}:{}),...(p.academy||p.isAcademy?{academy:true,isAcademy:true}:{}),...(p.wonderkid?{wonderkid:true}:{}),...(p.attrMode?{attrMode:p.attrMode}:{}),...(p.w?{w:{...p.w}}:{}),...(p.attrs?{attrs:{...p.attrs}}:{})});
  if(ti!==L.me)applyClubBest(ti);else syncYourXI();
  const tn=turnNum!==undefined?turnNum:(TWIN?TWIN.turn:0);
  (TWIN.logs=TWIN.logs||{transfers:[]}).transfers.unshift({turn:tn,kind:'release',club:t.name,n:p.n,uid:p._uid||'',pos:p.p.join('/'),r:p.r,age:p.age||25,price:fee});
  recTx(p,t.name,'Free Agent (Released)',fee,'release',(L.year||1)+(TWIN&&TWIN.isWinter?0:1),TWIN?TWIN.nextSeason:L.season,tn);
  return true;
}
function canClubSellPlayer(club,p,wageStress=false){
  if(p.loan||p._boughtThisWin||club.sells>=winMaxTx()||club.squad.length<=11)return false;
  if(p._transferListed)return true;
  const ev=getClubEval(club);
  if(ev.xiNames.has(p.n)){
    if(wageStress||(club.budget||0)<6||p._raiseRefused){
      if(p.p.every(x=>x==='GK')&&(ev.have['GK']||0)<=1)return false;
      if(wageStress&&club.squad.length>12)return true;
      for(const pos of p.p)if(ev.need[pos]&&ev.have[pos]<ev.need[pos]+1)return false;
      return true;
    }
    return false;
  }
  const richKeep=!wageStress&&!p._transferListed&&(club.budget||0)>=15&&!isLowerClub(club);
  for(const pos of p.p){
    if(ev.need[pos]&&ev.have[pos]-1<ev.need[pos])return false;
    if(richKeep&&ev.need[pos]&&ev.have[pos]<=ev.need[pos]+1)return false;
  }
  return true;
}
function hasSubCoverWithout(club,p){
  const ev=getClubEval(club);
  if(club.squad.length<=12)return false;
  for(const pos of p.p)if(ev.need[pos]&&ev.have[pos]-1<ev.need[pos]+1)return false;
  return true;
}
function canClubLoanOut(club,p){
  if(!p||p.loan||p._boughtThisWin||p._transferListed||p._raiseRefused||club.squad.length<=12)return false;
  if(p._loanListed)return hasSubCoverWithout(club,p)||club.squad.length>12;
  const ev=getClubEval(club);
  if(ev.xiNames.has(p.n))return false;
  return hasSubCoverWithout(club,p);
}
function loanHalfWage(p,parentClub){
  const ax=parentClub&&parentClub.xi&&parentClub.xi.length?parentClub.xi.reduce((s,q)=>s+q.r,0)/parentClub.xi.length:0;
  const mult=(typeof TWIN!=='undefined'&&TWIN&&TWIN.isWinter)?0.25:0.5;
  return Math.max(0.1,+(playerWage(p,(parentClub&&parentClub.rep)||5,(parentClub&&parentClub.div)||1,ax)*mult).toFixed(2));
}
function playerAcceptsMove(p,targetIdx,isLoan=false){
  const isFromClub=!!(L&&L.teams&&L.teams.some(tm=>tm.squad.includes(p)));
  const isFor=targetIdx===FOREIGN_BIDDER;
  if(isFromClub&&(p.clubTenure||1)<=1&&!p._transferListed){
    const isW=!!(typeof TWIN!=='undefined'&&TWIN&&TWIN.isWinter);
    const baseR=(isW?0.60:0.30)*(isFor?0.5:1.0);
    const satOff=Math.max(0,50-(p.sat===undefined?50:p.sat))*(isW?0.025:0.015)*(isFor?0.5:1.0);
    const stayRej=clamp(baseR-satOff,0,0.75);
    if(stayRej>0&&Math.random()<stayRej)return{ok:false,why:`${p.n} wants to stay (${isW?'just joined this season':'only 1 season at club'})`};
  }
  if(isFor)return{ok:true};
  const T=L&&L.teams&&L.teams[targetIdx];
  if(!T)return{ok:false,why:'Invalid club'};
  if(p.targetAbroad&&Math.random()<0.75)return{ok:false,why:`${p.n} rejected ${T.name} (wants to play outside Turkey)`};
  const curYr=L.year||1;
  const recentCuts=(T.wageCutHist||[]).filter(w=>w.year>=curYr-1).map(w=>w.pct);
  if(T._wageCutThisWin)recentCuts.push(T._wageCutThisWin);
  if(recentCuts.length){
    const mxC=Math.max(...recentCuts),rejP=Math.min(0.95,(mxC/100)*0.75);
    if(Math.random()<rejP)return{ok:false,why:`${p.n} rejected ${T.name} (recent -${mxC}% wage cut)`};
  }
  if(p.targetLeague){
    const rkAll=L.teams.map((x,i)=>({i,ovr:x.xi&&x.xi.length?x.xi.reduce((s,q)=>s+q.r,0)/x.xi.length:0})).sort((a,b)=>b.ovr-a.ovr);
    const ovrPos=rkAll.findIndex(x=>x.i===targetIdx)+1;
    const lastH=T.repHistory&&T.repHistory.length?T.repHistory[T.repHistory.length-1]:null;
    const d1Upper=lastH?(lastH.div===1&&lastH.nTeams&&lastH.pos<=Math.ceil(lastH.nTeams/2)):((T.div||1)===1&&(T.expectedPos||9)<=Math.ceil(L.teams.filter(x=>(x.div||1)===1).length/2));
    if(ovrPos>6&&!d1Upper)return{ok:false,why:`${p.n} rejected ${T.name} (wants Süper Lig title contender)`};
  }
  if(p.targetCup){
    const rkAll=L.teams.map((x,i)=>({i,ovr:x.xi&&x.xi.length?x.xi.reduce((s,q)=>s+q.r,0)/x.xi.length:0})).sort((a,b)=>b.ovr-a.ovr);
    const ovrPos=rkAll.findIndex(x=>x.i===targetIdx)+1;
    const lastH=T.repHistory&&T.repHistory.length?T.repHistory[T.repHistory.length-1]:null;
    const cupSt=(lastH&&lastH.cupStage)||teamCupResult(targetIdx)||'';
    const reachedQF=/Quarter|Semi|Final|Winners/i.test(cupSt);
    if(ovrPos>16&&!reachedQF)return{ok:false,why:`${p.n} rejected ${T.name} (wants Turkish Cup contender)`};
  }
  return{ok:true};
}
function noteMoveReject(p,targetIdx,why,isMe=false){
  if(!TWIN)return;
  if(isMe){TWIN.msg=why;return}
  TWIN._rejSeen=TWIN._rejSeen||{};
  const k=(p._uid||p.n)+'|'+targetIdx;
  if(TWIN._rejSeen[k])return;
  TWIN._rejSeen[k]=true;
  ((TWIN.logs=TWIN.logs||{}).traits=TWIN.logs.traits||[]).unshift(`🚫 ${esc(why)}`);
}
function executeLoan(parentIdx,borrowerIdx,p,turnNum){
  const P=L.teams[parentIdx],B=L.teams[borrowerIdx];
  if(!P||!B||parentIdx===borrowerIdx||isDerbyPair(parentIdx,borrowerIdx)||!p||p.loan)return false;
  const acc=playerAcceptsMove(p,borrowerIdx,true);
  if(!acc.ok){noteMoveReject(p,borrowerIdx,acc.why,borrowerIdx===L.me||parentIdx===L.me);return false}
  const pIdx=P.squad.indexOf(p);if(pIdx<0||P.squad.length<=11)return false;
  if(B.squad.some(q=>(p._uid&&q._uid===p._uid)||q.n.toLocaleLowerCase('tr')===p.n.toLocaleLowerCase('tr')))return false;
  const fee=loanHalfWage(p,P);
  if(availBudget(borrowerIdx)<fee)return false;
  P.squad.splice(pIdx,1);
  if(parentIdx===L.me)P.xi=P.xi.filter(x=>x!==p);
  P.budget=+(P.budget+fee).toFixed(1);P._ver=(P._ver||0)+1;P._ev=null;
  B.budget=+(B.budget-fee).toFixed(1);B._ver=(B._ver||0)+1;B._ev=null;
  delete p._loanListed;delete p._transferListed;delete p._targetedSell;delete p._listDiscount;delete p._listTurn;delete p.at;delete p._manual;
  const isW=!!(typeof TWIN!=='undefined'&&TWIN&&TWIN.isWinter);
  p.loan={parentIdx,parentName:P.name,fee,year:(L.year||1)+(isW?0:1),winter:isW};
  B.squad.push(p);
  if(parentIdx!==L.me)applyClubBest(parentIdx);else syncYourXI();
  if(borrowerIdx!==L.me)applyClubBest(borrowerIdx);else syncYourXI();
  const tn=turnNum!==undefined?turnNum:(TWIN?TWIN.turn:0);
  if(TWIN){
    TWIN.loansDone=TWIN.loansDone||[];
    TWIN.loansDone.push({turn:tn,player:p.n,uid:p._uid||'',from:P.name,to:B.name,fee,r:p.r,age:p.age||25});
    (TWIN.logs=TWIN.logs||{transfers:[],rising:[],falling:[],retired:[],academy:[]}).transfers.unshift({turn:tn,kind:'loan',buyer:B.name,seller:P.name,n:p.n,uid:p._uid||'',pos:p.p.join('/'),r:p.r,age:p.age||25,price:fee});
  }
  recTx(p,P.name,B.name,fee,'loan',(L.year||1)+(TWIN&&TWIN.isWinter?0:1),TWIN?TWIN.nextSeason:L.season,tn);
  return true;
}
function loanFitGain(B,bi,p,ndB){
  const avgB=ndB.avgXI||60,maxLoanOvr=aiMaxOvr(bi,B,p);
  if(p.r>maxLoanOvr||p.r<avgB-5)return 0;
  let gain=0;
  for(const pos of p.p){
    if(ndB.empty.has(pos))gain=Math.max(gain,25);
    else if(ndB.minAt[pos]!==undefined&&p.r>=ndB.minAt[pos])gain=Math.max(gain,p.r-ndB.minAt[pos]+3);
    else if(ndB.thin.has(pos)&&p.r>=avgB-5)gain=Math.max(gain,4);
  }
  if(p._loanListed&&gain>=3)gain+=8;
  if(gain>=3&&p.r>=avgB-4)gain+=(B.rep||5)*0.4;
  return gain;
}
function runAILoanStep(ti,includeMe=false){
  const P=L.teams[ti];
  if(!P||P.squad.length<=13)return false;
  const cands=P.squad.filter(p=>canClubLoanOut(P,p)).sort((a,b)=>{
    const lA=(a._loanListed?60:0)+(a.academy||a.wonderkid?25:0)+Math.max(0,25-(a.age||25))*4-(a._lastDelta||0);
    const lB=(b._loanListed?60:0)+(b.academy||b.wonderkid?25:0)+Math.max(0,25-(b.age||25))*4-(b._lastDelta||0);
    return lB-lA||a.r-b.r;
  });
  if(!cands.length)return false;
  TWIN.loanRequests=TWIN.loanRequests||[];
  const meOffers=TWIN.loanRequests.filter(r=>r.type==='offer'&&r.borrowerIdx===L.me);
  for(const p of cands.slice(0,6)){
    if(TWIN.loanRequests.some(r=>r.p===p))continue;
    const fee=loanHalfWage(p,P);
    let bestB=-1,bestGain=0;
    for(let bi=0;bi<L.teams.length;bi++){
      if(bi===ti||isDerbyPair(ti,bi))continue;
      const B=L.teams[bi];
      if(availBudget(bi)<fee||B.squad.length>=26||B.squad.some(q=>q.n.toLocaleLowerCase('tr')===p.n.toLocaleLowerCase('tr')))continue;
      if(bi===L.me&&!includeMe&&(meOffers.length>=2||meOffers.some(r=>r.p.p.some(x=>p.p.includes(x)))))continue;
      const ndB=teamNeeds(B,(bi===L.me&&!includeMe)?B.form:null);
      const gain=loanFitGain(B,bi,p,ndB);
      if(gain>bestGain){bestGain=gain;bestB=bi}
    }
    if(bestB>=0&&bestGain>=3){
      if(bestB===L.me&&!includeMe){TWIN.loanRequests.push({id:'lr-'+Date.now()+'-'+Math.random(),type:'offer',parentIdx:ti,borrowerIdx:L.me,p,fee,turn:TWIN.turn||1});return true}
      else if(executeLoan(ti,bestB,p,TWIN.turn||1))return true;
    }
  }
  return false;
}
function runAILoanBorrow(bi,includeMe=false){
  const B=L.teams[bi];
  if(!B||B.squad.length>=25)return false;
  const ndB=teamNeeds(B,(bi===L.me&&!includeMe)?B.form:null);
  const cands=[];
  for(let pi=0;pi<L.teams.length;pi++){
    if(pi===bi||isDerbyPair(pi,bi))continue;
    const P=L.teams[pi];
    for(const p of P.squad){
      if(!p._loanListed||!canClubLoanOut(P,p))continue;
      const fee=loanHalfWage(p,P);
      if(availBudget(bi)<fee||B.squad.some(q=>q.n.toLocaleLowerCase('tr')===p.n.toLocaleLowerCase('tr')))continue;
      const gain=loanFitGain(B,bi,p,ndB);
      if(gain>=3)cands.push({pi,p,fee,gain});
    }
  }
  if(!cands.length)return false;
  cands.sort((a,b)=>b.gain-a.gain||b.p.r-a.p.r);
  const pk=cands[0];
  if(pk.pi===L.me&&!includeMe){
    TWIN.loanRequests=TWIN.loanRequests||[];
    if(!TWIN.loanRequests.some(r=>r.p===pk.p)){TWIN.loanRequests.push({id:'lr-'+Date.now()+'-'+Math.random(),type:'incoming',parentIdx:L.me,borrowerIdx:bi,p:pk.p,fee:pk.fee,turn:TWIN.turn||1});return true}
    return false;
  }
  return executeLoan(pk.pi,bi,pk.p,TWIN.turn||1);
}
function runYourXILoanRequests(){
  const me=L.teams[L.me];
  if(!me||me.squad.length<=12||!TWIN)return false;
  TWIN.loanRequests=TWIN.loanRequests||[];
  const xiSet=new Set(me.xi);
  const cands=me.squad.filter(p=>!p.loan&&!p._transferListed&&!p._raiseRefused&&!xiSet.has(p)&&((p.age||25)<=24||p._loanListed)).sort((a,b)=>(b._loanListed?100:0)-(a._loanListed?100:0)+(a.age||25)-(b.age||25));
  for(const p of cands.slice(0,2)){
    if(TWIN.loanRequests.some(r=>r.p===p))continue;
    const fee=loanHalfWage(p,me);
    for(let bi=0;bi<L.teams.length;bi++){
      if(bi===L.me||isDerbyPair(L.me,bi))continue;
      const B=L.teams[bi];if(availBudget(bi)<fee||B.squad.length>=26||B.squad.some(q=>q.n===p.n))continue;
      const ndB=teamNeeds(B),acB=hasTrait(B,'academy_focused');
      const wants=p.p.some(pos=>ndB.empty.has(pos)||(ndB.minAt[pos]!==undefined&&p.r>=ndB.minAt[pos]+(acB?0:1))||(ndB.thin.has(pos)&&p.r>=ndB.avgXI-(acB?7:4)))||(acB&&(p.age||25)<=21&&p.r>=ndB.avgXI-8);
      if(wants){TWIN.loanRequests.push({id:'lr-'+Date.now()+'-'+Math.random(),type:'incoming',parentIdx:L.me,borrowerIdx:bi,p,fee,turn:TWIN.turn||1});return true}
    }
  }
  return false;
}
function aiEvaluateYourXILoanReq(req){
  const P=L.teams[req.parentIdx],B=L.teams[req.borrowerIdx],me=L.teams[L.me],p=req.p;
  if(!P||!B||isDerbyPair(req.parentIdx,req.borrowerIdx)||!p||p.loan||!P.squad.includes(p)||P.squad.length<=11||B.squad.length>=26)return false;
  if(B.squad.some(q=>q.n.toLocaleLowerCase('tr')===p.n.toLocaleLowerCase('tr')))return false;
  if(availBudget(req.borrowerIdx)<req.fee)return false;
  if(req.type==='offer')return loanFitGain(me,L.me,p,teamNeeds(me))>=3;
  const evMe=getClubEval(me);
  return canClubLoanOut(me,p)||(me.budget<0&&!evMe.xiNames.has(p.n)&&me.squad.length>11);
}
function processYourXILoanRequests(onlyOne=false){
  if(!TWIN||!TWIN.loanRequests||!TWIN.loanRequests.length)return false;
  let acted=false;const keep=[];
  for(const req of TWIN.loanRequests){
    if(onlyOne&&acted){keep.push(req);continue}
    if(aiEvaluateYourXILoanReq(req)){if(executeLoan(req.parentIdx,req.borrowerIdx,req.p,TWIN.turn||1))acted=true}
  }
  TWIN.loanRequests=keep;
  return acted;
}
function recordDeal(buyer,seller,p,price){
  TWIN.deals.push({turn:TWIN.turn||1,buyer,seller,player:p.n,uid:p._uid||'',pos:p.p.join('/'),r:p.r,age:p.age||25,price});
  (TWIN.logs=TWIN.logs||{transfers:[],rising:[],falling:[],retired:[],academy:[]}).transfers.unshift({turn:TWIN.turn||1,kind:'buy',buyer,seller,n:p.n,uid:p._uid||'',pos:p.p.join('/'),r:p.r,age:p.age||25,price});recTx(p,seller,buyer,price,'buy',(L.year||1)+1,TWIN.nextSeason,TWIN.turn||1);
}
function evaluateOpenBidsFor(ti){
  if(!TWIN||!TWIN.bids)return false;
  let pb=pendingBuys(ti);const t=L.teams[ti],nd=teamNeeds(t),av=availBudget(ti);
  const ctx={av,slT:aiSpendLimit(ti,true),slF:aiSpendLimit(ti,false),estRev:estClubRev(t),curBill:clubWageBill(t)+managerWage(t.coach)+reservedWages(ti)};
  const nameSet=new Set(t.squad.map(q=>q.n.toLocaleLowerCase('tr')));
  for(const k in TWIN.bids)if(TWIN.bids[k].highBidder===ti)nameSet.add(TWIN.bids[k].p.n.toLocaleLowerCase('tr'));
  let acted=false,newEntries=0;
  for(const k of Object.keys(TWIN.bids)){
    const b=TWIN.bids[k];
    if(b.highBidder===ti||b.dropped.includes(ti)||(b.kind==='club'&&b.sellerIdx===ti)||b.p.refusedClub===t.name)continue;
    const alreadyIn=b.bidders.includes(ti);
    if(!alreadyIn&&newEntries>=2)continue;
    if(nameSet.has(b.p.n.toLocaleLowerCase('tr'))&&!alreadyIn)continue;
    const nextAmt=+(b.highBid+0.5).toFixed(1),isPool=b.kind==='pool',isListed=b.kind==='club'&&!!b.p._transferListed;
    const sc=scoreCandidate(ti,b.p,nd,nextAmt,isPool,isListed,ctx);
    if(t.buys+pb<winMaxTx()&&t.squad.length+pb<26&&nextAmt<=(sc>=5000?ctx.slT:ctx.slF)&&sc>0&&(alreadyIn||sc>=(isListed?1500:1800))){
      const acc=playerAcceptsMove(b.p,ti,false);
      if(!acc.ok){b.dropped.push(ti);noteMoveReject(b.p,ti,acc.why,false);continue}
      b.highBidder=ti;b.highBid=nextAmt;b.lastBidTurn=TWIN.turn||1;
      ctx.av=availBudget(ti);ctx.slT=aiSpendLimit(ti,true);ctx.slF=aiSpendLimit(ti,false);ctx.curBill=clubWageBill(t)+managerWage(t.coach)+reservedWages(ti);
      pb++;
      if(!alreadyIn){b.bidders.push(ti);newEntries++;nameSet.add(b.p.n.toLocaleLowerCase('tr'))}
      (TWIN.logs=TWIN.logs||{transfers:[]}).transfers.unshift({turn:TWIN.turn||1,kind:'bid',buyer:t.name,seller:b.sellerName,n:b.p.n,uid:b.p._uid||'',pos:b.p.p.join('/'),r:b.p.r,age:b.p.age||25,price:nextAmt});
      acted=true;
    }else if(alreadyIn){
      b.dropped.push(ti);
      (TWIN.logs=TWIN.logs||{transfers:[]}).transfers.unshift({turn:TWIN.turn||1,kind:'drop',buyer:t.name,seller:b.sellerName,n:b.p.n,uid:b.p._uid||'',pos:b.p.p.join('/'),r:b.p.r,age:b.p.age||25,price:b.highBid});
    }
  }
  return acted;
}
function oneSmartMove(ti){
  const t=L.teams[ti],av=availBudget(ti),pb=pendingBuys(ti);
  if(t.buys+pb>=winMaxTx()||t.squad.length+pb>=26)return false;
  const ctx={av,slT:aiSpendLimit(ti,true),slF:aiSpendLimit(ti,false),estRev:estClubRev(t),curBill:clubWageBill(t)+managerWage(t.coach)+reservedWages(ti)};
  const nd=teamNeeds(t);
  if(TWIN&&TWIN.isWinter){
    const wNeed=winterTeamNeedScore(ti,t,nd);
    const pProb=wNeed>=3?0.92:wNeed===2?0.58:wNeed===1?0.30:0.12;
    if(Math.random()>=pProb)return false;
  }
  const nameSet=new Set(t.squad.map(q=>q.n.toLocaleLowerCase('tr')));
  if(TWIN.bids)for(const k in TWIN.bids)if(TWIN.bids[k].highBidder===ti)nameSet.add(TWIN.bids[k].p.n.toLocaleLowerCase('tr'));
  const cands=[];
  for(const c of TWIN.pool){
    if(nameSet.has(c.n.toLocaleLowerCase('tr'))||c.refusedClub===t.name)continue;
    if(TWIN.soldBy[c.n]&&TWIN.soldBy[c.n].has(t.name))continue;
    const b=hasOpenBid('pool',c.pid);if(b&&(b.highBidder===ti||b.dropped.includes(ti)))continue;
    const cost=b?+(b.highBid+0.5).toFixed(1):c.price;
    if(cost<=ctx.slT)cands.push({kind:'pool',p:c,cost,seller:null,bid:b,key:'pool:'+c.pid,listed:false});
  }
  for(let oi=0;oi<L.teams.length;oi++){
    if(oi===ti)continue;
    const O=L.teams[oi];if(O.sells>=10||O.squad.length<=11)continue;
    for(const op of O.squad){
      if(op.loan||op._boughtThisWin||op.r>aiMaxOvr(ti,t,op)||nameSet.has(op.n.toLocaleLowerCase('tr'))||!canClubSellPlayer(O,op))continue;
      const b=hasOpenBid('club',oi,op.n);if(b&&(b.highBidder===ti||b.dropped.includes(ti)))continue;
      const cost=b?+(b.highBid+0.5).toFixed(1):clubAskPrice(oi,op);
      if(cost<=ctx.slT)cands.push({kind:'club',p:op,cost,seller:O,sellerIdx:oi,bid:b,key:'club:'+oi+'|'+op.n,listed:!!op._transferListed});
    }
  }
  const scored=[];
  for(const c of cands){const raw=scoreCandidate(ti,c.p,nd,c.cost,c.kind==='pool',c.listed,ctx);if(raw<=0)continue;scored.push({c,sc:raw+(c.kind==='pool'?25:0)})}
  if(!scored.length)return false;
  scored.sort((a,b)=>b.sc-a.sc);
  let bestC=null;
  for(let k=0;k<scored.length&&k<24;k++){
    const cand=scored[k].c,acc=playerAcceptsMove(cand.p,ti,false);
    if(acc.ok){bestC=cand;break}
    noteMoveReject(cand.p,ti,acc.why,false);
  }
  if(!bestC)return false;
  const p=bestC.p;
  TWIN.bids=TWIN.bids||{};
  if(bestC.bid){
    bestC.bid.highBidder=ti;bestC.bid.highBid=bestC.cost;bestC.bid.lastBidTurn=TWIN.turn||1;
    if(!bestC.bid.bidders.includes(ti))bestC.bid.bidders.push(ti);
    (TWIN.logs=TWIN.logs||{transfers:[]}).transfers.unshift({turn:TWIN.turn||1,kind:'bid',buyer:t.name,seller:bestC.bid.sellerName,n:p.n,uid:p._uid||'',pos:p.p.join('/'),r:p.r,age:p.age||25,price:bestC.cost});
  }else{
    const sName=bestC.kind==='pool'?(p.from||'Transfer Pool'):bestC.seller.name;
    TWIN.bids[bestC.key]={key:bestC.key,kind:bestC.kind,p,sellerIdx:bestC.kind==='club'?bestC.sellerIdx:null,sellerName:sName,askPrice:bestC.cost,highBidder:ti,highBid:bestC.cost,bidders:[ti],dropped:[],startedTurn:TWIN.turn||1,lastBidTurn:TWIN.turn||1};
    (TWIN.logs=TWIN.logs||{transfers:[]}).transfers.unshift({turn:TWIN.turn||1,kind:'bid',buyer:t.name,seller:sName,n:p.n,uid:p._uid||'',pos:p.p.join('/'),r:p.r,age:p.age||25,price:bestC.cost});
  }
  return true;
}
function tryListSurplus(ti){
  const t=L.teams[ti];
  if(!t||t.sells>=winMaxTx()||t.squad.length<=11)return false;
  const nd=teamNeeds(t),ev=getClubEval(t),rep=t.rep||5,excessSq=t.squad.length>=19;
  const isStar=hasTrait(t,'star_struck'),isAcad=hasTrait(t,'academy_focused'),isImp=hasTrait(t,'impatient');
  if(t.squad.length>13){
    const lCands=t.squad.filter(p=>!p._loanListed&&!p._transferListed&&!p._raiseRefused&&!p.loan&&!ev.xiNames.has(p.n)&&((p.age||25)<=22||(t.squad.length>=18&&(p.age||25)<=24)||(isAcad&&(p.age||25)<=24))&&hasSubCoverWithout(t,p)).sort((a,b)=>b.r-a.r);
    lCands.slice(0,excessSq?5:3).forEach(lc=>{lc._loanListed=true});
  }
  const avgXt=nd.avgXI||60,estRev=estClubRev(t),curBill=clubWageBill(t)+managerWage(t.coach),dInt=(t.debt||0)*debtInterest(rep),acM=acadMaintCost(t.acadLevel||50),lowC=isLowerClub(t);
  const totalOut=curBill+dInt+acM,dangerDebt=(t.debt||0)>maxDebtOf(rep)*(lowC?0.40:0.65)||(t.budget<0&&(t.debt||0)+(-t.budget)>maxDebtOf(rep)*(lowC?0.45:0.70));
  const wageStress=(t.budget<0)||(t.budget+estRev-totalOut<(lowC?0.8:2.0))||(totalOut>estRev*(lowC?0.86:0.84))||dangerDebt;
  const lastH=t.repHistory&&t.repHistory.length?t.repHistory[t.repHistory.length-1]:null;
  let dissat=false;
  if(TWIN&&TWIN.isWinter){const tb=standings(t.div||1),pos=tb.findIndex(x=>x.i===ti)+1;dissat=(pos>(t.expectedPos||pos)+1)||((t.momentum||0)<=-2.0)}
  else if(lastH){dissat=(lastH.pos>(t.expectedPos||lastH.pos)+1)||(rep>=6&&lastH.pos>5)}
  const maxList=dangerDebt?4:(t.squad.length>=24?4:(wageStress||excessSq?3:1));
  const maxOvrT=aiMaxOvr(ti,t,{age:28});
  const upgPool=(dissat||lowC)?TWIN.pool.filter(c=>c.r<=maxOvrT&&c.refusedClub!==t.name&&!t.squad.some(q=>q.n===c.n)&&playerAcceptsMove(c,ti,false).ok).sort((a,b)=>b.r-a.r).slice(0,20):[];
  const hasTargetedUpg=(p,val)=>{
    if(!upgPool.length||(t._targetedSold||0)>=2)return false;
    const avB=availBudget(ti)+val*0.92;
    return upgPool.some(c=>c.r>=p.r+3&&c.price<=avB&&c.p.some(pos=>p.p.includes(pos)));
  };
  let listedAny=false,listedCnt=t.squad.filter(x=>x._transferListed).length;
  for(let k=0;k<maxList;k++){
    const surplus=t.squad.filter(p=>!p._transferListed&&!hasOpenBid('club',ti,p.n)&&(canClubSellPlayer(t,p,wageStress)||(dissat&&!p.loan&&!p._boughtThisWin&&t.squad.length>15&&!p.p.every(x=>x==='GK')&&p.r<=avgXt+1&&hasTargetedUpg(p,playerPrice(p.r,p.age,p.p,p))))).sort((a,b)=>{
      if(wageStress){
        const wDiff=playerWage(b,rep,t.div||1,avgXt)-playerWage(a,rep,t.div||1,avgXt);
        if(Math.abs(wDiff)>=0.3)return wDiff;
      }
      if(isAcad){const aP=(a.academy||a.wonderkid||(a.age||25)<=24)&&playerPrice(a.r,a.age,a.p,a)>=4?1:0,bP=(b.academy||b.wonderkid||(b.age||25)<=24)&&playerPrice(b.r,b.age,b.p,b)>=4?1:0;if(aP!==bP)return bP-aP}
      if(isImp){const aD=(a._lastDelta||0)<0?1:0,bD=(b._lastDelta||0)<0?1:0;if(aD!==bD)return bD-aD}
      return a.r-b.r;
    });
    if(!surplus.length)break;
    const p=surplus[0],val=playerPrice(p.r,p.age,p.p,p),isXI=ev.xiNames.has(p.n);
    const needCash=wageStress||((nd.empty.size>0||nd.thin.size>0)&&TWIN.pool.some(c=>c.price>availBudget(ti)&&c.price<=availBudget(ti)+val&&c.refusedClub!==t.name));
    const starDump=isStar&&p.r<=67&&t.squad.length>15&&!isXI;
    const acadProfit=isAcad&&(p.academy||p.wonderkid||(p.age||25)<=24)&&(p._lastDelta>0||val>=4.5)&&t.squad.length>15&&!isXI;
    const impDump=isImp&&(p._lastDelta||0)<0&&!isXI&&t.squad.length>14;
    const excessDump=t.squad.length-listedCnt>=17&&!isXI&&(t.squad.length>=21||p.r<avgXt-2||((p.age||25)>=29&&p.r<avgXt));
    const targetUpg=(dissat||lowC)&&!p.p.every(x=>x==='GK')&&hasTargetedUpg(p,val);
    if(TWIN&&TWIN.isWinter&&!wageStress&&!needCash&&!excessDump&&!targetUpg&&winterTeamNeedScore(ti,t,nd)<2&&Math.random()<0.75)break;
    if(!starDump&&!acadProfit&&!impDump&&!excessDump&&!targetUpg&&t.squad.length<=18&&!needCash&&p.r>=nd.avgXI-5)break;
    if(!p._listedSatHit&&!p._raiseRefused){nudgeSat(p,-5);p._listedSatHit=true}
    p._transferListed=true;p._listDiscount=dangerDebt?(lowC?0.85:0.90):(targetUpg?0.92:1.0);p._listTurn=TWIN.turn||1;delete p._loanListed;
    if(targetUpg){p._targetedSell=true;t._targetedSold=(t._targetedSold||0)+1}
    (TWIN.logs=TWIN.logs||{transfers:[]}).transfers.unshift({turn:TWIN.turn||1,kind:'list',club:t.name,n:p.n,uid:p._uid||'',pos:p.p.join('/'),r:p.r,age:p.age||25,price:val});
    listedAny=true;listedCnt++;
    if(wageStress){
      const listedW=t.squad.filter(x=>x._transferListed).reduce((s,x)=>s+playerWage(x,rep,t.div||1,avgXt),0);
      if(!dangerDebt&&totalOut-listedW<=estRev*0.76&&t.budget+listedW*5>=2)break;
    }
  }
  if((TWIN.turn||0)>=2&&t.squad.length>=18){
    let relDone=0;
    const relCands=t.squad.filter(p=>canReleasePlayer(ti,p)&&!ev.xiNames.has(p.n)&&!p.wonderkid&&p.r<avgXt-9&&playerPrice(p.r,p.age,p.p,p)<=3.5&&(((p._listTurn??99)<=(TWIN.turn||0)-2)||(p.r<=avgXt-15&&playerPrice(p.r,p.age,p.p,p)<=2.0))).sort((a,b)=>a.r-b.r);
    for(const rp of relCands){
      if(relDone>=2||t.squad.length<=17)break;
      const evNow=getClubEval(t);
      const keepCover=rp.p.every(pos=>!evNow.need[pos]||(evNow.have[pos]-1>=evNow.need[pos]));
      if(!keepCover)continue;
      const fee=releaseFeeOf(ti,rp),avNow=availBudget(ti);
      if(fee>3.0||fee>avNow*(fee<=1.0?0.45:0.25))continue;
      if(executeRelease(ti,rp,TWIN.turn||1)){relDone++;listedAny=true}
    }
  }
  return listedAny;
}
function applyClubBest(ti){
  const t=L.teams[ti];t._ev=null;const b=getClubEval(t).b,sl=parse(b.form);
  t.form=b.form;
  for(const q of t.squad)delete q._manual;
  const picked=bestForForm(t.squad,b.form,false,null);
  const xi=[];
  for(let i=0;i<11;i++){const p=picked[i];if(p){p.at=sl[i].pos;xi.push(p)}}
  t.xi=xi;
}
function rebuildRaiseAlerts(){
  const me=L.teams[L.me];if(!TWIN||!me)return;
  TWIN.raiseAlerts=me.squad.filter(q=>q._raisePending||q._demandedRaise||q._raiseRefused||q._cycleResetNoTrophy).map(q=>q._raisePending?{n:q.n,uid:q._uid||'',...q._raisePending,pending:true}:q._demandedRaise?{n:q.n,uid:q._uid||'',...q._demandedRaise,accepted:true}:q._raiseRefused?{n:q.n,uid:q._uid||'',...q._raiseRefused,refused:true,listed:!!q._transferListed}:{n:q.n,uid:q._uid||'',noTrophy:true,w:playerWage(q,me.rep||5)});
}
function resolvePendingRaisesForMe(mode='ai'){
  const me=L.teams[L.me];if(!me||!TWIN)return;
  for(const q of me.squad){
    if(!q._raisePending)continue;
    const rp=q._raisePending;delete q._raisePending;
    const acc=mode==='accept'?true:mode==='refuse'?false:aiDecideRaise(L.me,me,q,rp.oldW,rp.newW);
    if(acc){
      q.wageBase=rp.newW;nudgeSat(q,6);me.budget=+(me.budget-rp.diff).toFixed(1);TWIN.prizes[L.me].wageBill=+(TWIN.prizes[L.me].wageBill+rp.diff).toFixed(1);
      q._demandedRaise={oldW:rp.oldW,newW:rp.newW,pct:rp.pct,why:rp.why,accepted:true};
      (TWIN.logs=TWIN.logs||{transfers:[]}).transfers.unshift({turn:TWIN.turn||0,kind:'raise',club:me.name,n:q.n,uid:q._uid||'',pos:q.p.join('/'),r:q.r,age:q.age||25,oldW:rp.oldW,newW:rp.newW,pct:rp.pct,why:rp.why});
    }else{
      nudgeSat(q,-12);q._raiseRefused={oldW:rp.oldW,newW:rp.newW,pct:rp.pct,why:rp.why};
      q._transferListed=true;q._listDiscount=1.0;q._listTurn=TWIN.turn||0;
      (TWIN.logs=TWIN.logs||{transfers:[]}).transfers.unshift({turn:TWIN.turn||0,kind:'raise_refused',club:me.name,n:q.n,uid:q._uid||'',pos:q.p.join('/'),r:q.r,age:q.age||25,oldW:rp.oldW,newW:rp.newW,pct:rp.pct,why:rp.why});
    }
  }
  rebuildRaiseAlerts();
}
function runTurnFreeAgentsAndDecay(){
  if(!TWIN||TWIN.turn<8)return;
  L.teams.forEach((t,ti)=>{
    const stay=[];
    for(const p of t.squad){
      if(p._raiseRefused&&!p.loan&&!hasOpenBid('club',ti,p.n)){
        if(ti===L.me)t.xi=t.xi.filter(x=>x!==p);
        delete p._transferListed;delete p._targetedSell;delete p._loanListed;delete p._listDiscount;delete p._listTurn;delete p.at;delete p._manual;
        const fa={pid:'fa-'+Date.now()+'-'+Math.random(),n:p.n,_uid:p._uid||nextUid(),p:[...p.p],r:p.r,age:p.age||25,s:TWIN.nextSeason,price:0,freeAgent:true,refusedClub:t.name,demandedWageStart:p._raiseRefused.newW,wageDecayStep:0,from:t.name+' (Free Agent)',...(p.targetAbroad?{targetAbroad:true}:{}),...(!p.targetAbroad&&p.targetClub?{targetClub:p.targetClub}:{}),...(p.targetLeague?{targetLeague:true}:{}),...(p.targetCup?{targetCup:true}:{}),...(p.academy||p.isAcademy?{academy:true,isAcademy:true}:{}),...(p.wonderkid?{wonderkid:true}:{}),...(p.attrMode?{attrMode:p.attrMode}:{}),...(p.w?{w:{...p.w}}:{}),...(p.attrs?{attrs:{...p.attrs}}:{})};
        TWIN.pool.push(fa);
        (TWIN.logs=TWIN.logs||{transfers:[]}).transfers.unshift({turn:TWIN.turn,kind:'free_leave',club:t.name,n:p.n,uid:p._uid||'',pos:p.p.join('/'),r:p.r,age:p.age||25,newW:p._raiseRefused.newW});
        recTx(p,t.name,'Free Agent (Pool)',0,'free-leave',(L.year||1)+1,TWIN.nextSeason,TWIN.turn);
      }else stay.push(p);
    }
    if(stay.length!==t.squad.length){t.squad=stay;t._ver=(t._ver||0)+1;t._ev=null;if(ti!==L.me)applyClubBest(ti);else syncYourXI()}
  });
}
function applyEndOfTurnDecay(){
  if(!TWIN)return;
  L.teams.forEach((t,ti)=>{
    for(const p of t.squad)if(p._transferListed&&!hasOpenBid('club',ti,p.n)&&(p._listTurn??0)<=TWIN.turn)p._listDiscount=Math.max(0.50,+((p._listDiscount??1.0)*0.95).toFixed(4));
  });
  for(const fp of TWIN.pool)if(fp.freeAgent&&!hasOpenBid('pool',fp.pid))fp.wageDecayStep=Math.min(1,+((fp.wageDecayStep||0)+0.5).toFixed(2));
}
function runForeignTeamBids(includeMe=false){
  if(!TWIN||TWIN.turn>=TWIN.maxTurns)return false;
  TWIN.bids=TWIN.bids||{};
  let acted=false;
  const foreignCap=(TWIN.isWinter?4:13),foreignSigned=TWIN.deals.filter(d=>d.buyer==='Foreign Team').length;
  const foreignPending=Object.values(TWIN.bids).filter(b=>b.highBidder===FOREIGN_BIDDER).length;
  for(const k of Object.keys(TWIN.bids)){
    const b=TWIN.bids[k];
    if(b.highBidder===FOREIGN_BIDDER||b.dropped.includes(FOREIGN_BIDDER))continue;
    const p=b.p,mv=playerPrice(p.r,p.age,p.p,p);
    const maxCap=+(mv*(b.kind==='pool'?(p.r>=65?1.08:0.94):(p._transferListed?0.96:1.12))).toFixed(1);
    const nextAmt=+(b.highBid+0.5).toFixed(1);
    const want=(p.r>=64||(p.age||25)<=23&&p.r>=59||b.kind==='club'&&p._transferListed&&p.r>=56)&&nextAmt<=maxCap;
    if(want&&foreignSigned+foreignPending<foreignCap&&Math.random()<0.78){
      b.highBidder=FOREIGN_BIDDER;b.highBid=nextAmt;b.lastBidTurn=TWIN.turn||1;
      if(!b.bidders.includes(FOREIGN_BIDDER))b.bidders.push(FOREIGN_BIDDER);
      (TWIN.logs=TWIN.logs||{transfers:[]}).transfers.unshift({turn:TWIN.turn||1,kind:'bid',buyer:'Foreign Team',seller:b.sellerName,n:p.n,uid:p._uid||'',pos:p.p.join('/'),r:p.r,age:p.age||25,price:nextAmt});
      acted=true;
    }else if(b.bidders.includes(FOREIGN_BIDDER)){
      b.dropped.push(FOREIGN_BIDDER);
      (TWIN.logs=TWIN.logs||{transfers:[]}).transfers.unshift({turn:TWIN.turn||1,kind:'drop',buyer:'Foreign Team',seller:b.sellerName,n:p.n,uid:p._uid||'',pos:p.p.join('/'),r:p.r,age:p.age||25,price:b.highBid});
    }
  }
  if(foreignSigned+foreignPending>=foreignCap)return acted;
  const cands=[];
  for(const p of TWIN.pool){
    if(p.r<56&&!((p.age||25)<=22&&p.r>=53))continue;
    const ob=hasOpenBid('pool',p.pid);if(ob)continue;
    const sc=(p.r*4)+((p.age||25)<=23?18:0)+(p.freeAgent?6:0)+Math.random()*25;
    cands.push({kind:'pool',p,key:'pool:'+p.pid,sellerIdx:null,sellerName:p.from||'Transfer Pool',ask:p.price,sc});
  }
  L.teams.forEach((t,ti)=>{
    if(t.sells>=winMaxTx()||t.squad.length<=13)return;
    const gkCnt=t.squad.filter(q=>q.p.includes('GK')).length;
    for(const p of t.squad){
      if(p.loan||p._boughtThisWin||hasOpenBid('club',ti,p.n))continue;
      if(p.p.every(x=>x==='GK')&&gkCnt<=1)continue;
      const mv=playerPrice(p.r,p.age,p.p,p);
      const isStandout=(p.r>=68)||((p.age||25)<=23&&p.r>=63)||(p._transferListed&&p.r>=56);
      if(!isStandout)continue;
      if(ti===L.me&&!p._transferListed&&Math.random()>0.35)continue;
      const offer=p._transferListed?Math.max(0.5,+(clubAskPrice(ti,p)*0.85).toFixed(1)):Math.max(0.5,+(mv*(0.82+Math.random()*0.23)).toFixed(1));
      const sc=(p._transferListed?80:0)+p.r*4+((p.age||25)<=23?22:0)+Math.random()*30;
      cands.push({kind:'club',p,key:'club:'+ti+'|'+p.n,sellerIdx:ti,sellerName:t.name,ask:offer,sc});
    }
  });
  cands.sort((a,b)=>b.sc-a.sc);
  const picks=TWIN.isWinter?(Math.random()<0.75?1:(Math.random()<0.30?2:0)):(Math.random()<0.55?2:1);
  for(let k=0;k<picks&&k<cands.length;k++){
    const c=cands[k],p=c.p;
    if(c.kind==='club'){const acc=playerAcceptsMove(p,FOREIGN_BIDDER,false);if(!acc.ok){noteMoveReject(p,FOREIGN_BIDDER,acc.why,false);continue}}
    TWIN.bids[c.key]={key:c.key,kind:c.kind,p,sellerIdx:c.sellerIdx,sellerName:c.sellerName,askPrice:c.ask,highBidder:FOREIGN_BIDDER,highBid:c.ask,bidders:[FOREIGN_BIDDER],dropped:[],startedTurn:TWIN.turn||1,lastBidTurn:TWIN.turn||1};
    (TWIN.logs=TWIN.logs||{transfers:[]}).transfers.unshift({turn:TWIN.turn||1,kind:'bid',buyer:'Foreign Team',seller:c.sellerName,n:p.n,uid:p._uid||'',pos:p.p.join('/'),r:p.r,age:p.age||25,price:c.ask});
    acted=true;
  }
  return acted;
}
function applyEmergencyWageCut(ti,pct){
  if(!TWIN||TWIN.isWinter||!L||!L.teams[ti])return 0;
  const t=L.teams[ti],pz=TWIN.prizes&&TWIN.prizes[ti];
  if(t._wageCutThisWin||!pz||!(pz.wageBill>0))return 0;
  const cutPct=clamp(Math.round(+pct||0),1,100);
  const saved=+(pz.wageBill*(cutPct/100)).toFixed(1);
  t.budget=+(t.budget+saved).toFixed(1);
  t._wageCutThisWin=cutPct;
  t.pendingMomPenalty=+(Math.max(-15,-(cutPct/100)*15)).toFixed(1);
  t.lastWageCut={year:(L.year||1)+1,season:TWIN.nextSeason,pct:cutPct,saved};
  t.wageCutHist=t.wageCutHist||[];t.wageCutHist.push({...t.lastWageCut});
  const satDrop=Math.max(1,Math.round(cutPct*0.45));
  for(const p of t.squad){
    nudgeSat(p,-satDrop);
    const cr=ensureCareer(p,t.name);
    if(cr){cr.wageCuts=cr.wageCuts||[];cr.wageCuts.push({year:(L.year||1)+1,season:TWIN.nextSeason,pct:cutPct,club:t.name})}
  }
  TWIN.logs=TWIN.logs||{transfers:[],traits:[]};
  TWIN.logs.traits=TWIN.logs.traits||[];
  TWIN.logs.traits.unshift(`💸 <b>${esc(t.name)}</b> applied an Emergency Wage Cut of <b>-${cutPct}%</b> (saved <b>${fmtM(saved)}</b>, all players <b>-${satDrop} Sat</b>, next-season momentum <b>${t.pendingMomPenalty}</b>)`);
  if(t.coach&&t.coach.lastWageCutYear!==(L.year||1)+1){
    t.coach.lastWageCutYear=(L.year||1)+1;
    const mgrRunP=Math.min(0.90,(cutPct/100)*0.65);
    if(Math.random()<mgrRunP){
      const oldC=t.coach;
      oldC.history.push({year:(L.year||1)+1,season:TWIN.nextSeason,team:t.name,event:'Walked out (Wage Cut)',detail:`Left after -${cutPct}% wage cut`});
      oldC.boardRel=75;oldC.scores=[];
      L.managerPool=L.managerPool||[];L.managerPool.push(oldC);
      t.coach=null;
      if(ti===L.me)t._needHire=true;else hireBestAffordableMgr(ti,false);
      (TWIN.logs.managers=TWIN.logs.managers||[]).unshift(`Manager ${mBtn(oldC)} walked out of <b>${esc(t.name)}</b> after <b>-${cutPct}%</b> wage cut!`);
      TWIN.logs.traits.unshift(`Manager ${mBtn(oldC)} walked out of <b>${esc(t.name)}</b> (-${cutPct}% wage cut)`);
    }
  }
  TWIN.logs.transfers.unshift({turn:TWIN.turn||0,kind:'wage_cut',club:t.name,pct:cutPct,saved,satDrop});
  return saved;
}
function runAITurn(silent,includeMe=false){
  if(!TWIN||TWIN.aiDone)return false;
  TWIN.turn++;
  if(includeMe){
    resolvePendingRaisesForMe('ai');
    if(!L.teams[L.me].coach||L.teams[L.me]._needHire){hireBestAffordableMgr(L.me,true);L.teams[L.me]._needHire=false}
  }else if(TWIN.turn>=8)resolvePendingRaisesForMe('refuse');
  runTurnFreeAgentsAndDecay();
  if(TWIN.loanRequests&&TWIN.loanRequests.length)TWIN.loanRequests=TWIN.loanRequests.filter(r=>(TWIN.turn-(r.turn||1))<2&&r.p&&!r.p.loan&&L.teams[r.parentIdx]&&L.teams[r.parentIdx].squad.includes(r.p));
  if(includeMe)processYourXILoanRequests(false);
  const ids=L.teams.map((_,i)=>i).filter(i=>includeMe||i!==L.me).sort((a,b)=>(L.teams[b].rep||5)-(L.teams[a].rep||5)||availBudget(b)-availBudget(a)||L.teams[b].budget-L.teams[a].budget);
  let moved=false;
  for(const ti of ids)if(evaluateOpenBidsFor(ti))moved=true;
  for(const ti of ids){
    if(tryListSurplus(ti))moved=true;
    if(oneSmartMove(ti))moved=true;
    const wLn=TWIN.isWinter?0.45:1.0;
    if(Math.random()<(hasTrait(L.teams[ti],'academy_focused')?0.95:0.70)*wLn&&runAILoanBorrow(ti,includeMe))moved=true;
    if(Math.random()<(hasTrait(L.teams[ti],'academy_focused')?0.95:0.65)*wLn&&runAILoanStep(ti,includeMe))moved=true;
  }
  if(runForeignTeamBids(includeMe))moved=true;
  if(!includeMe&&Math.random()<(TWIN.isWinter?0.40:0.75))runYourXILoanRequests();
  if(includeMe)processYourXILoanRequests(false);
  if(settleAllBids(TWIN.turn))moved=true;
  applyEndOfTurnDecay();
  if(TWIN.turn>=TWIN.maxTurns){
    for(const k of Object.keys(TWIN.bids||{})){const b=TWIN.bids[k];if(b.kind==='club'&&b.sellerIdx===L.me&&!b.p._transferListed)delete TWIN.bids[k]}
    settleAllBids();
    if(TWIN.isWinter){TWIN.aiDone=true;if(!silent)renderTransferWindow();return moved}
    L.teams.forEach((t,i)=>{
      if(i===L.me&&!includeMe)return;
      if(t.debt>0&&t.budget>0){
        const mx=maxDebtOf(t.rep||5),lowC=isLowerClub(t),buf=t.debt>mx*(lowC?0.45:0.70)?0:(lowC?1.0:2.0);
        const pay=t.debt>mx?Math.min(t.budget,+(t.debt-mx+1.0).toFixed(1)):(t.budget>buf?Math.min(t.debt,+(t.budget-buf).toFixed(1)):0);
        if(pay>0){t.budget=+(t.budget-pay).toFixed(1);t.debt=+(t.debt-pay).toFixed(1);(TWIN.logs=TWIN.logs||{transfers:[]}).transfers.unshift({turn:TWIN.turn,kind:'debt_repay',club:t.name,amt:pay,debt:t.debt})}
      }
      const projD=(t.debt||0)+Math.max(0,-t.budget),mx=maxDebtOf(t.rep||5),pz=TWIN.prizes&&TWIN.prizes[i];
      if(projD>mx&&!t._wageCutThisWin&&pz&&pz.wageBill>0){
        const needPct=clamp(Math.ceil(((projD-mx+0.5)/pz.wageBill)*100),10,100);
        applyEmergencyWageCut(i,needPct);
      }
    });
    TWIN.aiDone=true;
    runAIAcademy(includeMe);
    finishTransferWindowAcademy(false);
    if(includeMe){finishTransferWindowAcademy(true);applyClubBest(L.me)}
    L.teams.forEach((t,i)=>{
      if((i===L.me&&!includeMe)||!t.coach)return;
      const av=availBudget(i),imp=hasTrait(t,'impatient'),estR=estClubRev(t),sqW=clubWageBill(t),dInt=(t.debt||0)*debtInterest(t.rep||5),acM=acadMaintCost(t.acadLevel||50);
      if((t.debt||0)>maxDebtOf(t.rep||5)*(isLowerClub(t)?0.05:0.40))return;
      const bestM=L.managerPool.filter(m=>{
        if(isMgrBannedFromClub(m,t.name)||m.r<t.coach.r+(imp?4:6))return false;
        const mw=managerWage(m);
        return (mw<=av-4)&&(estR-(sqW+mw+dInt+acM)>=3.5)&&(mw<=estR*0.32);
      }).sort((a,b)=>b.r-a.r)[0];
      if(bestM&&Math.random()<(imp?0.70:0.45))hireSpecificMgr(i,bestM.id,true);
    });
  }
  if(!silent)renderTransferWindow();
  return moved;
}
function runAITransfers(includeMe=true){
  if(!TWIN||TWIN.aiDone)return;
  while(!TWIN.aiDone)runAITurn(true,includeMe);
  settleAllBids();runAIAcademy(includeMe);renderTransferWindow();
}
function syncYourXI(){
  const me=L.teams[L.me],sl=parse(me.form);
  const locked=sl.map(x=>{
    const c=me.squad.find(q=>q._manual&&q.at===x.pos);
    return c||null;
  });
  const picked=bestForForm(me.squad,me.form,false,locked);
  const xi=[];
  for(let i=0;i<11;i++){const p=picked[i];if(p){p.at=sl[i].pos;xi.push(p)}}
  me.xi=xi;
}
async function startNextSeason(){
  if(!TWIN)return;
  const me0=L.teams[L.me];
  if(me0.squad.some(q=>q._raisePending)){
    const a=await ask(`<p>You have undecided 2-year wage raise request(s) for Your XI.</p>`,['Accept all','Refuse all','Cancel']);
    if(a.v==='Cancel')return;
    resolvePendingRaisesForMe(a.v==='Accept all'?'accept':'refuse');
  }
  if(!TWIN.aiDone){
    const rem=TWIN.maxTurns-TWIN.turn;
    const a=await ask(`<p>Transfer window is at turn <b>${TWIN.turn}/${TWIN.maxTurns}</b> (${rem} AI turn(s) remaining).</p>`,['Auto AI - All & Start','Start as-is','Cancel']);
    if(a.v==='Cancel')return;
    if(a.v==='Auto AI - All & Start')runAITransfers(true);
    else{
      const a2=await ask(`<p><b>Are you sure?</b> Skipping the remaining <b>${rem}</b> AI turn(s) means AI clubs will NOT finish their transfers, debt repayments, or academy upgrades before the new season starts.</p>`,['Yes, start without AI turns','Cancel']);
      if(a2.v!=='Yes, start without AI turns')return;
    }
  }
  if(!L.teams[L.me].coach||L.teams[L.me]._needHire){openHireManagerDialog('Your previous manager retired. Hire a manager before starting the season.');return}
  for(const k of Object.keys(TWIN.bids||{})){const b=TWIN.bids[k];if(b.kind==='club'&&b.sellerIdx===L.me&&!b.p._transferListed)delete TWIN.bids[k]}
  settleAllBids();runAIAcademy(false);finishTransferWindowAcademy(false);finishTransferWindowAcademy(true);
  for(const t of L.teams){t.acadLevel=t.acadLevel||50;if(!t._acadMaintPaid&&t.acadLevel>25)t.acadLevel--;t.acadHist=t.acadHist||[];t.acadHist.push(t.acadLevel);t._acadMaintPaid=false;t._acadUpgrades=0}
  syncYourXI();
  L.pointDeductions=[];
  L.teams.forEach((t,i)=>{
    if(t.budget<0){
      const neg=+(-t.budget).toFixed(1);
      t.debt=+((t.debt||0)+neg).toFixed(1);
      t.budget=0;
    }
    const ded=calcBankruptcyDeduction(t.debt||0,t.rep||5);
    t.pointDeduction=ded;
    if(ded>0)L.pointDeductions.push({ti:i,name:t.name,debt:t.debt,maxDebt:maxDebtOf(t.rep||5),pts:ded});
  });
  L.mgrEvents=[];
  L.teams.forEach((t,i)=>{
    t.momentum=t.pendingMomPenalty||0;t.momHist=t.momentum?[{label:'Pre-season',opp:'-',score:'Wage Cut',oldM:0,newM:t.momentum,delta:t.momentum,matchAdd:t.momentum,reason:`Emergency wage cut -${t._wageCutThisWin||0}%`}]:[];delete t.pendingMomPenalty;delete t._wageCutThisWin;
    for(const p of t.squad){delete p._boughtThisWin;delete p._lastDelta;delete p.academy;delete p._manual;delete p._demandedRaise;delete p._raisePending;delete p._raiseRefused;delete p._cycleResetNoTrophy;delete p._transferListed;delete p._targetedSell;delete p._loanListed;delete p._listDiscount;delete p._listTurn;delete p._listedSatHit}
    if(i!==L.me)applyClubBest(i);else syncYourXI();
    t.lineup=makeLineup(t,i);
  });
  L.carryPool=[];
  const fNext=(TWIN.foreignPool||[]).map(p=>({...p}));
  for(const p of TWIN.pool){
    if(Math.random()<0.5){
      const _ta3=!!p.targetAbroad||Math.random()<abroadGainChance(p);const fp={pid:p.pid||('ft-'+fNext.length+'-'+Date.now()),n:p.n,_uid:p._uid||nextUid(),p:[...p.p],r:p.r,age:p.age||25,s:TWIN.nextSeason,price:playerPrice(p.r,p.age,p.p,p),from:p.from||'Transfer Pool',foreignYrsLeft:2,...(_ta3?{targetAbroad:true}:{}),...(p.targetClub?{targetClub:p.targetClub}:{}),...(p.targetLeague?{targetLeague:true}:{}),...(p.targetCup?{targetCup:true}:{}),...(p.academy||p.isAcademy?{academy:true,isAcademy:true}:{}),...(p.wonderkid?{wonderkid:true}:{}),...(p.attrMode?{attrMode:p.attrMode}:{}),...(p.w?{w:{...p.w}}:{}),...(p.attrs?{attrs:{...p.attrs}}:{})};
      fNext.push(fp);
      recTx(p,p.from||'Transfer Pool','Foreign Team',0,'foreign',(L.year||1)+1,TWIN.nextSeason,TWIN.turn||0);
    }else{
      L.carryPool.push({n:p.n,_uid:p._uid||nextUid(),p:[...p.p],r:p.r,age:p.age||25,s:TWIN.nextSeason,from:p.from,...(p.targetClub?{targetClub:p.targetClub}:{}),...(p.targetLeague?{targetLeague:true}:{}),...(p.targetCup?{targetCup:true}:{}),...(p.academy||p.isAcademy?{academy:true,isAcademy:true}:{}),...(p.wonderkid?{wonderkid:true}:{}),...(p.attrMode?{attrMode:p.attrMode}:{}),...(p.w?{w:{...p.w}}:{}),...(p.attrs?{attrs:{...p.attrs}}:{})});
    }
  }
  L.foreignPool=fNext;
  const prevLastW=(L.fx||[]).reduce((m,wk,idx)=>wk.length?idx:m,-1);
  const prevLastSet=new Set((prevLastW>=0?L.fx[prevLastW]:[]).map(([h,a])=>Math.min(h,a)+'-'+Math.max(h,a)));
  let sched=buildSeasonSchedule(L.teams);
  for(let tries=0;tries<4;tries++){
    const lw=sched.fx.reduce((m,wk,idx)=>wk.length?idx:m,-1);
    const sameBig=lw>=0&&sched.fx[lw].some(([h,a])=>prevLastSet.has(Math.min(h,a)+'-'+Math.max(h,a))&&((L.teams[h].rep||5)>=7||(L.teams[a].rep||5)>=7||derbyOf(h,a)));
    if(!sameBig)break;
    sched=buildSeasonSchedule(L.teams);
  }
  const fx=sched.fx;
  L.year=(L.year||1)+1;L.season=TWIN.nextSeason;
  L.teams.forEach(t=>{const _sn=t.repName||t.name;if(STADIUMS[L.season]&&STADIUMS[L.season][_sn])t.stadium=getStadium(L.season,_sn);else if(!t.stadium)t.stadium=getStadium(L.season,_sn)});
  if(L.career)for(const k in L.career)L.career[k].formHist=[];
  L.teams.forEach(t=>t.squad.forEach(p=>ensureCareer(p,t.name)));
  L._lgRecorded=false;
  for(const t of L.teams){delete t._endAcadDone;delete t._needHire}
  computeExpectedPositions();
  {const rk=computeClubOvrRanks();L.teams.forEach((t,i)=>{if(i!==L.me&&t.president&&!t.president.prevOvrRank)t.president.prevOvrRank=rk[i]});}
  L._snapTables=null;L._snapDivs=null;L._snapNames=null;
  L.hasD2=sched.hasD2;L.fx=fx;L.d2Fx=sched.d2Fx;L.wMap1=sched.wMap1;L.wMap2=sched.wMap2;L.lastD2W=sched.lastD2W;L.halfEndW=sched.halfEndW;L.winterDone=false;
  L.d2Playoffs=null;L.weekDone={};L.d2Results={};L.d2Events={};L.d2CoachScores={};L.d2Gk={};L.d2Snap={};L.d2Att={};
  L.divView=L.teams[L.me].div||1;
  L.cup=initCup(L.teams,50);
  L.results={};L.events={};L.coachScores={};L.gk={};L.snap={};L.att={};L.w=0;
  TWIN=null;$('tTransfer').disabled=true;$('tTransfer').hidden=true;
  selTeamIdx=null;posPin.clear();$('team').innerHTML='';
  drawLeague();drawCup();show('League');
}
function renderTransferWindow(){
  if(!TWIN)return;
  const me=L.teams[L.me],sl=parse(me.form),spLocked=TWIN.turn>0||TWIN.aiDone,isW=!!TWIN.isWinter,mxTx=winMaxTx();
  syncYourXI();topUpManagerPool(10);rebuildRaiseAlerts();
  const myMgr=me.coach,myAvM=availBudget(L.me);
  const mgrPoolHtml=L.managerPool.slice().sort((a,b)=>b.r-a.r).map(m=>{
    const w=managerWage(m),banned=isMgrBannedFromClub(m,me.name),ok=!banned&&w<=myAvM&&(!myMgr||m.id!==myMgr.id);
    const aff=m.playedAt&&m.playedAt.length?` · Prefers ${esc(m.playedAt[0])}`:'';
    return`<div class="p"><span>${mBtn(m)} <small>${m.age}y · Wage ${fmtM(w)}/y${aff}</small></span><span><b>${m.r}</b> <button type="button" data-hirem="${esc(m.id)}" ${ok?'':'disabled'}>${banned?'Fired this yr':w<=myAvM?'Hire':'Too costly'}</button></span></div>`;
  }).join('');
  const myMgrHtml=`<section class="card" style="margin-bottom:16px"><div class="cols"><div><h2>Your Manager</h2>${myMgr?`<p><b>${mBtn(myMgr)}</b> (${myMgr.age}y) · Base OVR <b>${myMgr.r}</b> · Wage <b>${fmtM(managerWage(myMgr))}/yr</b> (paid in off-season) · Board Rel <b>${Math.round(myMgr.boardRel||75)}/100</b></p>`:'<p><span class="tag sus">No manager! You must hire a manager before starting the next season.</span></p>'}</div><div><h2>Free-Agent Manager Pool (${L.managerPool.length})</h2><div class="list" style="max-height:170px">${mgrPoolHtml}</div>${(L.foreignManagers&&L.foreignManagers.length)?`<h3 style="margin:8px 0 4px">Managers Abroad (${L.foreignManagers.length})</h3><div class="list" style="max-height:120px">${L.foreignManagers.slice().sort((a,b)=>b.r-a.r).map(m=>`<div class="p"><span>${mBtn(m)} <small>${m.age}y</small></span><span><b>${m.r}</b> <span class="tag">${m.foreignYrsLeft||1}y abroad</span></span></div>`).join('')}</div>`:''}</div></div></section>`;
  const sChips=L.teams.map((t,i)=>i===L.me?'':`<button type="button" class="chip" data-sp="${i}" aria-pressed="${TWIN.sponsors.includes(i)}" ${(spLocked||(!TWIN.sponsors.includes(i)&&TWIN.sponsors.length>=3))?'disabled':''}>${esc(t.name)} (${fmtM(t.budget)}) ${TWIN.sponsors.includes(i)?'✓ +€16M':''}</button>`).join('');
  const cChips=L.teams.map((t,i)=>i===L.me?'':`<button type="button" class="chip" data-cr="${i}" aria-pressed="${TWIN.crises.includes(i)}" ${(spLocked||(!TWIN.crises.includes(i)&&TWIN.crises.length>=3))?'disabled':''}>${esc(t.name)} (${fmtM(t.budget)}) ${TWIN.crises.includes(i)?'⚠ -40%':''}</button>`).join('');
  const myAv=availBudget(L.me),myPb=pendingBuys(L.me),fSearch=(TWIN.marketSearch||'').toLocaleLowerCase('tr'),fPos=TWIN.marketPos||'';
  const listedItems=[];
  L.teams.forEach((t,ti)=>{for(const p of t.squad)if((p._transferListed||p._loanListed)&&(!fPos||p.p.includes(fPos))&&p.n.toLocaleLowerCase('tr').includes(fSearch))listedItems.push({ti,t,p})});
  listedItems.sort((a,b)=>(b.p._transferListed?1:0)-(a.p._transferListed?1:0)||b.p.r-a.p.r);
  const listedRows=listedItems.map(({ti,t,p})=>{
    const isMine=ti===L.me,has=me.squad.some(q=>q.n===p.n),ob=hasOpenBid('club',ti,p.n);
    const ask=clubAskPrice(ti,p),discPct=p._transferListed?Math.round((1-(p._listDiscount??1))*100):0;
    const leadMe=ob&&ob.highBidder===L.me,needAmt=ob?+(ob.highBid+0.5).toFixed(1):ask;
    const canBuy=p._transferListed&&!isMine&&!leadMe&&!has&&me.buys+myPb<mxTx&&myAv>=needAmt;
    const buyBtn=p._transferListed?(isMine?'<span class="tag">Your Listed</span>':`<button type="button" data-buyc="${ti}|${esc(p.n)}" ${canBuy?'':'disabled'}>${has?'Owned':leadMe?`Leading ${fmtM(ob.highBid)}`:TWIN.aiDone?`Buy ${fmtM(needAmt)}`:`Bid ${fmtM(needAmt)}`}</button>`):'';
    const derbyR=isDerbyPair(ti,L.me),lFee=loanHalfWage(p,t),canLoan=!derbyR&&p._loanListed&&!isMine&&canClubLoanOut(t,p)&&!has&&myAv>=lFee;
    const loanBtn=p._loanListed?(isMine?'<span class="tag">Loan Listed</span>':`<button type="button" data-loanin="${ti}|${esc(p.n)}" ${canLoan?'':'disabled'}>${derbyR?'Derby Rival':`Loan ${fmtM(lFee)}`}</button>`):'';
    return`<div class="p ${isMine?'me':''}"><span>${pBtn(p.n,p._uid)}${wgtTag(p)} <small>${p.p.join('/')} · ${p.age||25}y · ${esc(t.name)}${discPct>0?` · <b>-${discPct}%</b>`:''}${ob?` · <b>Bid: ${esc(bidderName(ob.highBidder))} ${fmtM(ob.highBid)}</b>`:''}</small></span><span class="row" style="gap:4px"><b>${p.r}</b> ${p._transferListed?`<small>${fmtM(ask)}</small>`:''} ${buyBtn} ${loanBtn}</span></div>`;
  }).join('')||'<p class="mute">No players on Transfer or Loan Lists right now.</p>';
  const poolRows=TWIN.pool.filter(p=>(!fPos||p.p.includes(fPos))&&p.n.toLocaleLowerCase('tr').includes(fSearch)).sort((a,b)=>b.r-a.r).map(p=>{
    const has=me.squad.some(q=>q.n===p.n),soldUs=TWIN.soldBy[p.n]&&TWIN.soldBy[p.n].has(me.name),ob=hasOpenBid('pool',p.pid);
    const leadMe=ob&&ob.highBidder===L.me,needAmt=ob?+(ob.highBid+0.5).toFixed(1):p.price;
    const dis=leadMe||me.buys+myPb>=mxTx||myAv<needAmt||has||soldUs||p.refusedClub===me.name;
    const axMe=me.xi&&me.xi.length?me.xi.reduce((s,q)=>s+q.r,0)/me.xi.length:0;const wTag=p.freeAgent?` · Wage ${fmtM(freeAgentWageFor(p,me.rep||5,me.div||1,axMe))}/y${(p.wageDecayStep||0)>0&&p.demandedWageStart>freeAgentWageFor(p,me.rep||5,me.div||1,axMe)?` (was ${fmtM(p.demandedWageStart)})`:''}`:'';
    const lbl=has?'Owned':p.refusedClub===me.name?'Refused':soldUs?'Sold':leadMe?`Leading ${fmtM(ob.highBid)}`:TWIN.aiDone?(p.freeAgent&&needAmt===0?'Sign Free':`Buy ${fmtM(needAmt)}`):ob?`Bid ${fmtM(needAmt)}`:(p.freeAgent?'Bid Free':`Bid ${fmtM(p.price)}`);
    return`<div class="p"><span>${pBtn(p.n,p._uid)}${wgtTag(p)}${p.freeAgent?' <span class="tag ok">FREE</span>':''} <small>${p.p.join('/')} · ${p.age||25}y · ${esc(p.from)}${wTag}${ob?` · <b>Bid: ${esc(bidderName(ob.highBidder))} ${fmtM(ob.highBid)}</b>`:''}</small></span><span><b>${p.r}</b> <small>${p.freeAgent?'Free':fmtM(p.price)}</small> <button type="button" data-buyp="${esc(p.pid)}" ${dis?'disabled':''}>${lbl}</button></span></div>`;
  }).join('')||'<p class="mute">No players in this Transfer Pool right now.</p>';
  const clubOpts=L.teams.map((t,i)=>i===L.me?'':`<option value="${i}"${String(TWIN.marketClub)===String(i)?' selected':''}>${esc(t.name)} (${L.hasD2?((t.div||1)===2?'L2 · ':'L1 · '):''}${t.squad.length} players, ${fmtM(t.budget)})</option>`).join('');
  const ci=TWIN.marketClub!==''?+TWIN.marketClub:null;
  const clubRows=(ci!==null&&L.teams[ci])?L.teams[ci].squad.slice().sort((a,b)=>b.r-a.r).map(p=>{
    const ask=clubAskPrice(ci,p),can=canClubSellPlayer(L.teams[ci],p),has=me.squad.some(q=>q.n===p.n),ob=hasOpenBid('club',ci,p.n);
    const leadMe=ob&&ob.highBidder===L.me,needAmt=ob?+(ob.highBid+0.5).toFixed(1):ask;
    const dis=!can||leadMe||me.buys+myPb>=mxTx||myAv<needAmt||has;
    const lbl=has?'Owned':p.loan?'On Loan':p._boughtThisWin?'New':!can?'Protected':leadMe?`Leading ${fmtM(ob.highBid)}`:TWIN.aiDone?`Buy ${fmtM(needAmt)}`:`Bid ${fmtM(needAmt)}`;
    const derbyR=isDerbyPair(ci,L.me),lFee=loanHalfWage(p,L.teams[ci]),canLoan=!derbyR&&canClubLoanOut(L.teams[ci],p)&&!has&&myAv>=lFee;
    return`<div class="p"><span>${pBtn(p.n,p._uid)}${wgtTag(p)} <small>${p.p.join('/')} · ${p.age||25}y${p.wonderkid?' · 🌟':''}${p._transferListed?' · 🏷️Listed':''}${p._loanListed?' · 🤝LoanList':''}${p.loan?` · 🤝 from ${esc(p.loan.parentName)}`:''}${ob?` · <b>Bid: ${esc(bidderName(ob.highBidder))} ${fmtM(ob.highBid)}</b>`:''}</small></span><span class="row" style="gap:4px"><b>${p.r}</b> <small>${fmtM(ask)}</small> <button type="button" data-buyc="${ci}|${esc(p.n)}" ${dis?'disabled':''}>${lbl}</button> <button type="button" data-loanin="${ci}|${esc(p.n)}" ${canLoan?'':'disabled'}>${derbyR?'Derby Rival':p.loan?'Loaned':canLoan?`Loan ${fmtM(lFee)}`:'No Loan'}</button></span></div>`;
  }).join(''):'<p class="mute">Select a club above to browse their squad.</p>';
  const xiSet=new Set(me.xi);
  const xiRows=sl.map((s,idx)=>{
    const cur=me.xi[idx];
    const opts=me.squad.slice().sort((a,b)=>(b.p.includes(s.pos)?100:0)+b.r-((a.p.includes(s.pos)?100:0)+a.r)).map(p=>`<option value="${esc(p.n)}"${cur&&cur.n===p.n?' selected':''}>${esc(p.n)} (${p.r}, ${p.age||25}y, ${p.p.join('/')})${!p.p.includes(s.pos)?' (OOP -25%)':''}</option>`).join('');
    return`<div class="xirow"><span><b>${s.pos}</b></span><select data-txslot="${idx}" style="max-width:78%">${opts}</select></div>`;
  }).join('');
  const axMeSq=me.xi&&me.xi.length?me.xi.reduce((s,q)=>s+q.r,0)/me.xi.length:0;
  const sqRows=me.squad.slice().sort((a,b)=>b.r-a.r).map(p=>{
    const val=playerPrice(p.r,p.age,p.p,p),ask=clubAskPrice(L.me,p),wg=playerWage(p,me.rep||5,me.div||1,axMeSq),ob=hasOpenBid('club',L.me,p.n);
    const disList=!!p.loan||p._boughtThisWin||me.sells>=mxTx||me.squad.length<=11||!!ob;
    const dlt=p._lastDelta?` (${p._lastDelta>0?'+':''}${p._lastDelta})`:'';
    const discPct=p._transferListed?Math.round((1-(p._listDiscount??1))*100):0;
    const listLbl=p.loan?'On Loan':p._boughtThisWin?'Bought':ob?`Bid ${fmtM(ob.highBid)}`:p._transferListed?`Listed ${fmtM(ask)}${discPct?` (-${discPct}%)`:''}`:`List ${fmtM(val)}`;
    const raiseTag=p._raisePending?` · <span class="tag warn">Raise Pending</span>`:p._raiseRefused?` · <span class="tag sus">Refused (Leaves T8)</span>`:p._demandedRaise?` · <span class="tag">💰 +${p._demandedRaise.pct}%</span>`:'';
    return`<div class="p"><span>${pBtn(p.n,p._uid)}${wgtTag(p)} <small>${p.p.join('/')} · ${p.age||25}y${dlt}${p.wonderkid?' · 🌟WK':''}${p.academy||p.isAcademy?' · Acad':''}${xiSet.has(p)?' · XI':''}${p.loan?` · 🤝 Loaned (${fmtM(p.loan.fee)}/y)`:''} · ⏱️${p.raiseTimer||0}/2${raiseTag} · Sat <b>${p.sat===undefined?50:p.sat}</b> (Form ${formBoundsOf(p).min}..+${formBoundsOf(p).max}) ${playerTraitTags(p,me.name).join(' ')} · Wage ${fmtM(wg)}/y</small></span><span class="row" style="gap:4px"><b>${p.r}</b> <small>${fmtM(val)}</small> <button type="button" data-loanout="${esc(p.n)}" ${(!!p.loan||me.squad.length<=11)?'disabled':''}>${p.loan?'Loaned':p._loanListed?'Loan Listed':'Loan Out'}</button> <button type="button" data-list="${esc(p.n)}" ${disList?'disabled':''}>${listLbl}</button> <button type="button" data-rel="${esc(p.n)}" ${canReleasePlayer(L.me,p)?'':'disabled'} title="Release as Free Agent for 2× yearly wage (${fmtM(releaseFeeOf(L.me,p))})">Free ${fmtM(releaseFeeOf(L.me,p))}</button></span></div>`;
  }).join('');
  const _wTb1=isW?standings(1):null,_wTb2=isW&&L.hasD2?standings(2):null;
  const clubTable=L.teams.map((t,i)=>{
    const mod=TWIN.sponsors.includes(i)?'<span class="tag" style="color:#1a9e5c;border-color:#1a9e5c55">+€12M</span>':TWIN.crises.includes(i)?'<span class="tag sus">-40%</span>':'';
    const pz=isW?null:TWIN.prizes[i],pTag=(i!==L.me&&t.president)?` <button type="button" class="plk" style="text-decoration:none" data-pres="${esc(t.president.id||'')}" data-pti="${i}" data-prn="${esc(t.president.n)}" title="President ${esc(t.president.n)} (${t.president.age}y)">${t.president.traits.map(k=>PRES_TRAITS[k]?PRES_TRAITS[k].label.split(' ')[0]:'').join('')||'🏛️'}</button>`:'';
    if(isW){
      const wTb=(t.div||1)===2&&_wTb2?_wTb2:_wTb1,wPos=wTb.findIndex(x=>x.i===i)+1;
      return`<tr class="${i===L.me?'me':''}"><td>${wPos||'—'}</td><td><button type="button" class="plk" data-tinfo="${i}">${esc(t.name)}</button>${L.hasD2?` <span class="tag">${(t.div||1)===2?'L2':'L1'}</span>`:""}${pTag}</td><td>⭐${t.rep||5}</td><td>${t.squad.length}</td><td>${t.buys}/${mxTx}</td><td>${t.sells}/${mxTx}</td><td><small>${fmtM(clubWageBill(t))}/y</small></td><td><small>${t.debt?fmtM(t.debt):'—'}${t.debt>maxDebtOf(t.rep||5)?' ⚠️':''}</small></td><td><b>${fmtM(t.budget)}</b></td></tr>`;
    }
    return`<tr class="${i===L.me?'me':''}"><td>${pz.pos}</td><td><button type="button" class="plk" data-tinfo="${i}">${esc(t.name)}</button>${L.hasD2?` <span class="tag">${(t.div||1)===2?'L2':'L1'}</span>`:""}${pTag}${mod}</td><td>⭐${t.rep||5}</td><td>Lv${t.acadLevel||50}</td><td>${t.squad.length}</td><td>${t.buys}/${mxTx}</td><td>${t.sells}/${mxTx}</td><td><small>${fmtM(pz.lg)}${pz.bonus?` +${fmtM(pz.bonus)}`:''}${pz.cp?` +${fmtM(pz.cp)}C`:''}</small></td><td><small>${fmtM(pz.sp||0)}</small></td><td><small>${fmtM(pz.repInc||0)}</small></td><td><small>-${fmtM(pz.wageBill)}</small></td><td><small>+${fmtM(pz.md||0)}</small></td><td><small>${pz.debtInt?('-'+fmtM(pz.debtInt)):'—'}</small></td><td><small>${t.debt?fmtM(t.debt):'—'}${t.debt>maxDebtOf(t.rep||5)?' ⚠️':''}</small></td><td><b>${fmtM(t.budget)}</b></td></tr>`;
  }).join('');
  const costliest=TWIN.deals.slice().sort((a,b)=>b.price-a.price||b.r-a.r).slice(0,20);
  const costHtml=costliest.length?`<table><tr><th>#</th><th>Player</th><th>From → To</th><th>Fee</th></tr>`+costliest.map((d,i)=>`<tr><td>${i+1}</td><td>${pBtn(d.player,d.uid)} <small>${esc(d.pos)} (${d.r}, ${d.age||25}y)</small></td><td><small>${esc(d.seller)} → ${esc(d.buyer)}</small></td><td><b>${fmtM(d.price)}</b></td></tr>`).join('')+'</table>':'<p class="mute">No signings completed yet.</p>';
  const raHtml=(()=>{const ra=TWIN.raiseAlerts||[];if(!ra.length)return'';return`<section class="card" style="margin-bottom:16px"><h2>2-Year Contract &amp; Wage Raise Check (${ra.length})</h2><div class="list" style="max-height:190px">`+ra.map(x=>x.pending?`<div class="ev row" style="justify-content:space-between"><span>⏳ ${pBtn(x.n,x.uid)} demands <b>+${x.pct}%</b> (${esc(x.why)}): <b>${fmtM(x.oldW)} → ${fmtM(x.newW)}/y</b> <small>(+€${x.diff.toFixed(2)}M/y)</small></span><span class="row" style="gap:4px"><button type="button" class="go" data-racc="${esc(x.n)}">Accept</button><button type="button" data-rref="${esc(x.n)}">Refuse &amp; List (Free T8)</button></span></div>`:x.refused?`<div class="ev">🚫 Refused ${pBtn(x.n,x.uid)} raise (${fmtM(x.oldW)} vs ${fmtM(x.newW)}/y) — ${x.listed?'on Transfer List · ':''}leaves free to Pool at Turn 8</div>`:x.noTrophy?`<div class="ev">⏱️ ${pBtn(x.n,x.uid)} finished 2-year cycle with <b>0 trophies</b> — stays at <b>${fmtM(x.w)}/y</b></div>`:`<div class="ev">💰 Accepted ${pBtn(x.n,x.uid)} <b>+${x.pct}%</b> raise (${esc(x.why)}): <b>${fmtM(x.oldW)} → ${fmtM(x.newW)}/y</b></div>`).join('')+'</div></section>'})();
  const bidsHtml=(()=>{const bList=Object.values(TWIN.bids||{});if(!bList.length)return'';return`<h3>Active Bids (${bList.length})</h3><div class="list" style="max-height:170px;margin-bottom:10px">`+bList.map(b=>{const leadNm=bidderName(b.highBidder),isMe=b.highBidder===L.me,isMineSeller=b.kind==='club'&&b.sellerIdx===L.me,outbid=b.bidders.includes(L.me)&&!isMe&&!b.dropped.includes(L.me),minNext=+(b.highBid+0.5).toFixed(1),canRaise=!isMe&&!isMineSeller&&myAv>=minNext&&me.buys+myPb<mxTx&&!me.squad.some(q=>q.n===b.p.n)&&b.p.refusedClub!==me.name;return`<div class="p ${isMe?'me':''}"><span>${pBtn(b.p.n,b.p._uid)} <small>(${b.p.p.join('/')}, ${b.p.r}) · ${esc(b.sellerName)} · Leading: <b>${esc(leadNm)}</b> ${fmtM(b.highBid)}</small></span><span class="row" style="gap:4px">${isMineSeller?`<button type="button" class="go" data-bidacc="${esc(b.key)}">Accept ${fmtM(b.highBid)}</button>${!b.p._transferListed?`<button type="button" data-bidrej="${esc(b.key)}">Reject</button>`:''}`:isMe?'<span class="tag ok">Leading</span>':`<button type="button" data-bidraise="${esc(b.key)}|0.5" ${canRaise?'':'disabled'}>+€0.5M (${fmtM(minNext)})</button><button type="button" data-bidraise="${esc(b.key)}|1.0" ${!isMe&&myAv>=b.highBid+1&&me.buys+myPb<mxTx&&!me.squad.some(q=>q.n===b.p.n)&&b.p.refusedClub!==me.name?'':'disabled'}>+€1M</button>${outbid?`<button type="button" data-biddrop="${esc(b.key)}">Let go</button>`:''}`}</span></div>`}).join('')+'</div>'})();
  const wSubH=isW?`❄️ Winter Window — ${esc(L.season||leagueSeason)} (Mid-Season)`:`Transfer Window → ${esc(TWIN.nextSeason)} (Season ${(L.year||1)+1})`;
  const wWageH=isW?`Half-season: signings pay 50% wage, sales refund 50% wage, loans cost 25% (return in Summer)`:`Wages Paid: <b>-${fmtM(TWIN.prizes[L.me].wageBill)}</b> (Est. Next: <b>${fmtM(clubWageBill(me))}/y</b>)`;
  const startLbl=isW?`Resume Season (Week ${(L.halfEndW!==undefined?L.halfEndW:23)+2}) →`:`Start ${esc(TWIN.nextSeason)} →`;
  $('transfer').innerHTML=
    `<section class="card" style="margin-bottom:16px"><div class="row" style="justify-content:space-between"><div><h2>${wSubH}</h2><div class="mute">Your XI Rep: <b>⭐${me.rep||5}/10</b> · Budget: <b>${fmtM(me.budget)}</b> (Avail: <b>${fmtM(myAv)}</b>) · ${wWageH}${me.budget<0?' · <span class="tag warn">Negative budget carries over</span>':''} · Buys: <b>${me.buys}/${mxTx}</b>${myPb?` (+${myPb} pending)`:''} · Sells: <b>${me.sells}/${mxTx}</b> · Squad: <b>${me.squad.length}</b> · Turn: <b>${TWIN.turn}/${TWIN.maxTurns}</b></div></div><div class="row"><button type="button" id="txTurnBtn" ${TWIN.aiDone?'disabled':''}>${TWIN.aiDone?'Turns Done ✓':`Next AI Turn (${TWIN.turn+1}/${TWIN.maxTurns})`}</button><button type="button" id="txAiBtn" ${TWIN.aiDone?'disabled':''}>Auto AI - All</button><button type="button" id="txStartBtn" class="go">${startLbl}</button></div></div></section>`
    +(TWIN.msg?`<div class="card rbox" style="margin-bottom:12px;border-color:#d0102f88"><b>${esc(TWIN.msg)}</b></div>`:'')
    +(isW?'':myMgrHtml+raHtml+`<div class="cols" style="margin-bottom:16px"><section class="card"><h2>Money Aid (${TWIN.sponsors.length}/3 · +€16.0M)</h2><p class="mute" style="margin:0 0 8px">Give up to 3 other clubs free sponsor cash before AI turns start.</p><div class="row">${sChips}</div></section><section class="card"><h2>Financial Crisis (${TWIN.crises.length}/3 · -40%)</h2><p class="mute" style="margin:0 0 8px">Put up to 3 other clubs into financial crisis before AI turns start (cuts their budget by 40%).</p><div class="row">${cChips}</div></section></div>`)
    +`<div class="cols txGrid"><section class="card"><h2>Your XI Squad &amp; Starting Lineup</h2><div class="row" style="margin-bottom:8px"><label>Formation <select id="txForm">${Object.keys(F).map(f=>`<option${f===me.form?' selected':''}>${f}</option>`).join('')}</select></label><button type="button" id="txBestBtn">Auto-pick Best XI</button></div>${isW?'':(()=>{const mxD=maxDebtOf(me.rep||5),dNow=+(me.debt||0).toFixed(1),intR=Math.round(debtInterest(me.rep||5)*1000)/10,room=borrowRoom(L.me),projD=+(dNow+Math.max(0,-me.budget)).toFixed(1),projDed=calcBankruptcyDeduction(projD,me.rep||5);return`<div class="xibox" style="margin-bottom:8px"><h4>Club Debt: ${fmtM(dNow)} / Max ${fmtM(mxD)} <small class="mute">(${intR}% interest/yr · Room ${fmtM(room)})</small></h4>${projDed?`<div class="mute" style="margin-bottom:4px"><span class="tag sus">⚠️ Bankruptcy risk: -${projDed} pts next season if Debt (${fmtM(projD)}) &gt; Max!</span></div>`:''}<div class="row" style="gap:5px"><button type="button" data-borrow="2" ${room>=2?'':'disabled'}>Borrow €2M</button><button type="button" data-borrow="5" ${room>=5?'':'disabled'}>Borrow €5M</button><button type="button" data-borrow="10" ${room>=10?'':'disabled'}>Borrow €10M</button><button type="button" data-repay="2" ${(dNow>0&&myAv>0)?'':'disabled'}>Repay ${fmtM(Math.min(2,dNow,myAv))}</button><button type="button" data-repay="all" ${(dNow>0&&myAv>0)?'':'disabled'}>Repay Max (${fmtM(Math.min(dNow,myAv))})</button></div>${projDed&&!me._wageCutThisWin?`<div style="margin-top:8px;padding-top:8px;border-top:1px dashed var(--line)"><div class="mute" style="font-size:12px;margin-bottom:4px"><b>💸 Last-Resort Emergency Wage Cut</b> (Saves up to ${fmtM(TWIN.prizes[L.me].wageBill)}, drops all player Sat &amp; gives up to -15 Momentum next season):</div><div class="row" style="gap:6px"><label>Cut % <input id="wageCutPct" type="number" min="1" max="100" value="${clamp(Math.ceil(((projD-mxD+0.5)/Math.max(0.1,TWIN.prizes[L.me].wageBill))*100),10,100)}" style="width:66px;padding:3px 6px"></label><button type="button" id="applyWageCutBtn" class="go">Apply Wage Cut</button></div></div>`:(me._wageCutThisWin?`<div class="mute" style="margin-top:6px"><span class="tag sus">💸 Emergency Wage Cut applied: -${me._wageCutThisWin}% (Momentum ${me.pendingMomPenalty})</span></div>`:'')}</div>`})()}${isW?'':(()=>{const lv=me.acadLevel||50,mC=acadMaintCost(lv),needM=!me._acadMaintPaid,mAdd=needM?mC:0,c1=+(mAdd+acadStepCost(lv,1)).toFixed(1),c3=+(mAdd+acadStepCost(lv,3)).toFixed(1),c5=+(mAdd+acadStepCost(lv,5)).toFixed(1),inQ=acadIntakeBase(me),histStr=(me.acadHist||[50]).slice(-6).join(' → ');return`<div class="xibox" style="margin-bottom:8px"><h4>Academy Level ${lv}/92 <small class="mute">(5-yr intake: ~${inQ} ovr)</small></h4><div class="mute" style="font-size:12px;margin-bottom:6px">History: ${histStr} · ${needM?`<span class="tag sus">Maint unpaid (${fmtM(mC)}) → drops to ${Math.max(25,lv-1)}</span>`:'<span class="tag ok">Maintained ✓</span>'}</div><div class="row" style="gap:6px">${needM?`<button type="button" data-acadmaint="1" ${myAv>=mC?'':'disabled'}>Maintain (${fmtM(mC)})</button>`:''}<button type="button" data-acadupg="1" ${lv<92&&myAv>=c1?'':'disabled'}>+1 (${fmtM(c1)})</button><button type="button" data-acadupg="3" ${lv+2<92&&myAv>=c3?'':'disabled'}>+3 (${fmtM(c3)})</button><button type="button" data-acadupg="5" ${lv+4<92&&myAv>=c5?'':'disabled'}>+5 (${fmtM(c5)})</button></div></div>`})()}<div class="xibox" style="margin-bottom:8px"><h4>Starting XI (${me.form})</h4>${xiRows}</div><div class="list" style="max-height:300px">${sqRows}</div></section>`
    +`<section class="card"><h2>Transfer Market (${esc(TWIN.nextSeason)})</h2><div class="row" style="margin-bottom:8px"><input id="txSearch" placeholder="Search player" value="${esc(TWIN.marketSearch||'')}"><select id="txPos"><option value="">All positions</option>${ORDER.map(p=>`<option${TWIN.marketPos===p?' selected':''}>${p}</option>`).join('')}</select></div>${bidsHtml}<h3>Transfer &amp; Loan Listed (${listedItems.length})</h3><div class="list" style="max-height:175px;margin-bottom:12px">${listedRows}</div><h3>${esc(TWIN.nextSeason)} Transfer Pool (${TWIN.pool.length})</h3><div class="list" style="max-height:200px;margin-bottom:12px">${poolRows}</div><h3>Foreign Teams — Abroad (${(TWIN.foreignPool||[]).length})</h3><div class="list" style="max-height:150px;margin-bottom:12px">${(TWIN.foreignPool||[]).filter(p=>(!fPos||p.p.includes(fPos))&&p.n.toLocaleLowerCase('tr').includes(fSearch)).sort((a,b)=>b.r-a.r).map(p=>`<div class="p"><span>${pBtn(p.n,p._uid)} <small>${p.p.join('/')} · ${p.age||25}y · from ${esc(p.from||'Pool')}</small></span><span class="row" style="gap:4px"><b>${p.r}</b> <span class="tag">🔒 ${p.foreignYrsLeft||1}y abroad</span></span></div>`).join('')||'<p class="mute">No players abroad right now.</p>'}</div>${(()=>{const lr=(TWIN.loanRequests||[]).filter(r=>L.teams[r.parentIdx]&&L.teams[r.parentIdx].squad.includes(r.p)&&!r.p.loan);if(!lr.length)return'';return`<h3>Loan Requests &amp; Offers (${lr.length})</h3><div class="list" style="max-height:140px;margin-bottom:10px">`+lr.map(r=>{const P=L.teams[r.parentIdx],B=L.teams[r.borrowerIdx];const desc=r.type==='incoming'?`<b>${esc(B.name)}</b> wants to loan ${pBtn(r.p.n,r.p._uid)} (${r.p.p.join('/')}, ${r.p.r}, ${r.p.age||25}y) · pays you <b>${fmtM(r.fee)}</b>`:`<b>${esc(P.name)}</b> offers ${pBtn(r.p.n,r.p._uid)} (${r.p.p.join('/')}, ${r.p.r}, ${r.p.age||25}y) · 50% wage <b>${fmtM(r.fee)}</b>`;return`<div class="p"><span>🤝 ${desc}</span><span class="row" style="gap:4px"><button type="button" class="go" data-lracc="${esc(r.id)}">Accept</button><button type="button" data-lrdec="${esc(r.id)}">Decline</button></span></div>`}).join('')+'</div>'})()}<h3>Browse Club Squads</h3><div class="row" style="margin-bottom:6px"><select id="txClub"><option value="">Choose a club...</option>${clubOpts}</select></div><div class="list" style="max-height:190px">${clubRows}</div></section></div>`
    +`<section class="card" style="margin-top:16px"><h2>Club Budgets, Reputations &amp; Wages</h2><div class="tblScroll"><table>${isW?'<thead><tr><th>#</th><th>Team</th><th>Rep</th><th>Sq</th><th>Buy</th><th>Sell</th><th>Wages/y</th><th>Debt</th><th>Budget</th></tr></thead>':'<thead><tr><th>#</th><th>Team</th><th>Rep</th><th>Acad</th><th>Sq</th><th>Buy</th><th>Sell</th><th>Prize+Top5</th><th>Sponsor</th><th>RepInc</th><th>Wages</th><th>Matchday</th><th>DebtInt</th><th>Debt</th><th>Budget</th></tr></thead>'}<tbody>${clubTable}</tbody></table></div></section><section class="card" style="margin-top:16px"><h2>Costliest Transfers</h2><div class="tblScroll" style="max-height:360px">${costHtml}</div></section>`
    +(()=>{const lg=TWIN.logs||{transfers:[],rising:[],falling:[],retired:[],academy:[],managers:[],presidents:[]},lt=TWIN.logTab||'all',fT=x=>x.kind==='buy'?`💸 [T${x.turn}] <b>${esc(x.buyer)}</b> signed ${pBtn(x.n,x.uid)} <small>(${esc(x.pos)}, ${x.r}, ${x.age}y)</small> from <b>${esc(x.seller)}</b> for <b>${fmtM(x.price)}</b>`:x.kind==='bid'?`🔨 [T${x.turn}] <b>${esc(x.buyer)}</b> bid <b>${fmtM(x.price)}</b> for ${pBtn(x.n,x.uid)} <small>(${esc(x.pos)}, ${x.r}, from ${esc(x.seller)})</small>`:x.kind==='drop'?`🏳️ [T${x.turn}] <b>${esc(x.buyer)}</b> let ${pBtn(x.n,x.uid)} go <small>(at ${fmtM(x.price)})</small>`:x.kind==='loan'?`🤝 [T${x.turn}] <b>${esc(x.buyer)}</b> loaned ${pBtn(x.n,x.uid)} <small>(${esc(x.pos)}, ${x.r}, ${x.age}y)</small> from <b>${esc(x.seller)}</b> (50% wage <b>${fmtM(x.price)}</b>)`:x.kind==='loan-return'?`↩️ ${pBtn(x.n,x.uid)} returned to <b>${esc(x.buyer)}</b> from <b>${esc(x.seller)}</b> loan`:x.kind==='raise'?`💰 <b>${esc(x.club)}</b> accepted ${pBtn(x.n,x.uid)} <b>+${x.pct}%</b> raise <b>${fmtM(x.oldW)} → ${fmtM(x.newW)}/y</b> (${esc(x.why)})`:x.kind==='raise_refused'?`🚫 <b>${esc(x.club)}</b> refused ${pBtn(x.n,x.uid)} raise (${fmtM(x.oldW)} vs ${fmtM(x.newW)}/y) → listed`:x.kind==='free_leave'?`🆓 [T${x.turn}] ${pBtn(x.n,x.uid)} left <b>${esc(x.club)}</b> for free (demanding <b>${fmtM(x.newW)}/y</b>)`:x.kind==='debt_take'?`🏦 [T${x.turn}] <b>${esc(x.club)}</b> borrowed <b>${fmtM(x.amt)}</b> for ${esc(x.n)} (Debt: ${fmtM(x.debt)})`:x.kind==='wage_cut'?`💸 <b>${esc(x.club)}</b> cut wages <b>-${x.pct}%</b> (saved ${fmtM(x.saved)}, -${x.satDrop} Sat)`:x.kind==='debt_repay'?`💳 [T${x.turn}] <b>${esc(x.club)}</b> repaid <b>${fmtM(x.amt)}</b> debt (Left: ${fmtM(x.debt)})`:x.kind==='release'?`✂️ [T${x.turn}] <b>${esc(x.club)}</b> freed ${pBtn(x.n,x.uid)} <small>(${esc(x.pos)}, ${x.r}, ${x.age}y)</small> for <b>${fmtM(x.price)}</b> (2× wage)`:x.kind==='foreign-return'?`🛬 ${pBtn(x.n,x.uid)} <small>(${esc(x.pos)}, ${x.r}, ${x.age}y)</small> returned from <b>Foreign Team</b> to Transfer Pool`:`🏷️ [T${x.turn}] <b>${esc(x.club)}</b> transfer-listed ${pBtn(x.n,x.uid)} <small>(${esc(x.pos)}, ${x.r}, ${x.age}y)</small> at <b>${fmtM(x.price)}</b>`,fR=x=>`📈 ${pBtn(x.n,x.uid)}${x.wk?' <span class="tag" style="color:#b45309;border-color:#d9770688">🌟 Wonderkid</span>':x.acad?' <span class="tag" style="color:#1a9e5c;border-color:#1a9e5c55">🌱 Academy</span>':''} <small>(${esc(x.t)}, ${esc(x.pos)}, age ${x.age})</small> <b>${x.oldR} → ${x.newR}</b> <span class="tag" style="color:#1a9e5c;border-color:#1a9e5c55">+${x.delta}</span>`,fF=x=>`📉 ${pBtn(x.n,x.uid)}${x.wk?' <span class="tag" style="color:#b45309;border-color:#d9770688">🌟 Wonderkid</span>':x.acad?' <span class="tag" style="color:#1a9e5c;border-color:#1a9e5c55">🌱 Academy</span>':''} <small>(${esc(x.t)}, ${esc(x.pos)}, age ${x.age})</small> <b>${x.oldR} → ${x.newR}</b> <span class="tag sus">${x.delta}</span>`,fX=x=>`🏁 ${pBtn(x.n,x.uid)}${x.acad?' <span class="tag" style="color:#1a9e5c;border-color:#1a9e5c55">🌱 Academy</span>':''} <small>(${esc(x.pos)}, age ${x.age}, ovr ${x.r})</small> retired from <b>${esc(x.t)}</b>`,fA=x=>x.upg?`🏗️ <b>${esc(x.t)}</b> upgraded Academy +${x.age} → <b>Lv.${x.r}</b>`:`${x.wk?'🌟':'🌱'} <b>${esc(x.t)}</b> promoted ${pBtn(x.n,x.uid)} <small>(${esc(x.pos)}, ovr ${x.r}, age ${x.age})</small>${x.wk?' <b>(Wonderkid!)</b>':''} from academy`,mArr=(lg.managers||[]),pArr=(lg.presidents||[]),trArr=(lg.traits||[]),aC=lg.transfers.length+lg.rising.length+lg.falling.length+lg.retired.length+lg.academy.length+mArr.length+pArr.length+trArr.length,tD=[['all',`All (${aC})`],['transfers',`Transfers (${lg.transfers.length})`],['traits',`Traits (${trArr.length})`],['rising',`Rising (${lg.rising.length})`],['falling',`Falling (${lg.falling.length})`],['retired',`Retired (${lg.retired.length})`],['academy',`Academy (${lg.academy.length})`],['managers',`Managers (${mArr.length})`],['presidents',`Presidents (${pArr.length})`]],btns=tD.map(([k,l])=>`<button type="button" class="chip" data-logtab="${k}" aria-pressed="${lt===k}">${l}</button>`).join(''),rows=lt==='transfers'?lg.transfers.map(fT):lt==='traits'?trArr:lt==='rising'?lg.rising.map(fR):lt==='falling'?lg.falling.map(fF):lt==='retired'?lg.retired.map(fX):lt==='academy'?lg.academy.map(fA):lt==='managers'?mArr:lt==='presidents'?pArr:[...trArr,...pArr,...mArr,...lg.transfers.map(fT),...lg.rising.map(fR),...lg.falling.map(fF),...lg.retired.map(fX),...lg.academy.map(fA)];return`<section class="card" style="margin-top:16px"><div class="row" style="justify-content:space-between;margin-bottom:8px"><h2 style="margin:0">Transfer &amp; Aging Log</h2><div class="row">${btns}</div></div><div class="list" style="max-height:360px">${rows.length?rows.slice(0,TWIN.showAllLogs?rows.length:160).map(x=>`<div class="ev">${x}</div>`).join('')+(rows.length>160&&!TWIN.showAllLogs?`<button type="button" id="txShowAllLogs" class="chip" style="margin:6px auto">Show all ${rows.length} entries</button>`:''):'<p class="mute">No entries in this tab yet.</p>'}</div></section>`})();
}
$('transfer').onclick=async e=>{
  if(!TWIN)return;
  const sp=e.target.closest('[data-sp]');
  if(sp&&TWIN.turn===0&&!TWIN.aiDone){const i=+sp.dataset.sp,idx=TWIN.sponsors.indexOf(i);
    if(idx>=0){TWIN.sponsors.splice(idx,1);L.teams[i].budget=+(L.teams[i].budget-16).toFixed(1)}
    else if(TWIN.sponsors.length<3){const ci=TWIN.crises.indexOf(i);if(ci>=0){TWIN.crises.splice(ci,1);L.teams[i].budget=+(L.teams[i].budget+(L.teams[i]._crisisCut||0)).toFixed(1);L.teams[i]._crisisCut=0}TWIN.sponsors.push(i);L.teams[i].budget=+(L.teams[i].budget+16).toFixed(1)}
    renderTransferWindow();return}
  const cr=e.target.closest('[data-cr]');
  if(cr&&TWIN.turn===0&&!TWIN.aiDone){const i=+cr.dataset.cr,idx=TWIN.crises.indexOf(i);
    if(idx>=0){TWIN.crises.splice(idx,1);L.teams[i].budget=+(L.teams[i].budget+(L.teams[i]._crisisCut||0)).toFixed(1);L.teams[i]._crisisCut=0}
    else if(TWIN.crises.length<3){const si=TWIN.sponsors.indexOf(i);if(si>=0){TWIN.sponsors.splice(si,1);L.teams[i].budget=+(L.teams[i].budget-16).toFixed(1)}const cut=+(L.teams[i].budget*0.4).toFixed(1);L.teams[i]._crisisCut=cut;L.teams[i].budget=+(L.teams[i].budget-cut).toFixed(1);TWIN.crises.push(i)}
    renderTransferWindow();return}
  const lt=e.target.closest('[data-logtab]');if(lt){TWIN.logTab=lt.dataset.logtab;renderTransferWindow();return}
  const ra=e.target.closest('[data-racc]');
  if(ra){const me=L.teams[L.me],q=me.squad.find(x=>x.n===ra.dataset.racc);if(q&&q._raisePending){const rp=q._raisePending;delete q._raisePending;q.wageBase=rp.newW;nudgeSat(q,6);me.budget=+(me.budget-rp.diff).toFixed(1);TWIN.prizes[L.me].wageBill=+(TWIN.prizes[L.me].wageBill+rp.diff).toFixed(1);q._demandedRaise={...rp,accepted:true};(TWIN.logs=TWIN.logs||{transfers:[]}).transfers.unshift({turn:TWIN.turn,kind:'raise',club:me.name,n:q.n,uid:q._uid||'',pos:q.p.join('/'),r:q.r,age:q.age||25,oldW:rp.oldW,newW:rp.newW,pct:rp.pct,why:rp.why});renderTransferWindow()}return}
  const rr=e.target.closest('[data-rref]');
  if(rr){const me=L.teams[L.me],q=me.squad.find(x=>x.n===rr.dataset.rref);if(q&&q._raisePending){const rp=q._raisePending;delete q._raisePending;nudgeSat(q,-12);q._raiseRefused={...rp};q._transferListed=true;q._listDiscount=1.0;q._listTurn=TWIN.turn||0;(TWIN.logs=TWIN.logs||{transfers:[]}).transfers.unshift({turn:TWIN.turn,kind:'raise_refused',club:me.name,n:q.n,uid:q._uid||'',pos:q.p.join('/'),r:q.r,age:q.age||25,oldW:rp.oldW,newW:rp.newW,pct:rp.pct,why:rp.why});renderTransferWindow()}return}
  const ba=e.target.closest('[data-bidacc]');
  if(ba){const b=TWIN.bids&&TWIN.bids[ba.dataset.bidacc];if(b&&b.kind==='club'&&b.sellerIdx===L.me){if(settleBid(b)){if(b.highBidder!==L.me&&b.highBidder!==FOREIGN_BIDDER)applyClubBest(b.highBidder);syncYourXI()}renderTransferWindow()}return}
  const brj=e.target.closest('[data-bidrej]');
  if(brj){const b=TWIN.bids&&TWIN.bids[brj.dataset.bidrej];if(b&&b.kind==='club'&&b.sellerIdx===L.me){delete TWIN.bids[b.key];(TWIN.logs=TWIN.logs||{transfers:[]}).transfers.unshift({turn:TWIN.turn||0,kind:'drop',buyer:'Your XI (Rejected)',seller:bidderName(b.highBidder),n:b.p.n,uid:b.p._uid||'',pos:b.p.p.join('/'),r:b.p.r,age:b.p.age||25,price:b.highBid});renderTransferWindow()}return}
  const br=e.target.closest('[data-bidraise]');
  if(br){const[key,incS]=br.dataset.bidraise.split('|'),b=TWIN.bids&&TWIN.bids[key],me=L.teams[L.me];if(!b||b.highBidder===L.me||b.p.refusedClub===me.name)return;const inc=Math.max(0.5,+incS||0.5),amt=+(b.highBid+inc).toFixed(1);if(availBudget(L.me)<amt||me.buys+pendingBuys(L.me)>=winMaxTx()||me.squad.some(q=>q.n===b.p.n))return;const acc=playerAcceptsMove(b.p,L.me,false);if(!acc.ok){noteMoveReject(b.p,L.me,acc.why,true);renderTransferWindow();return}b.highBidder=L.me;b.highBid=amt;b.lastBidTurn=TWIN.turn;if(!b.bidders.includes(L.me))b.bidders.push(L.me);b.dropped=b.dropped.filter(x=>x!==L.me);(TWIN.logs=TWIN.logs||{transfers:[]}).transfers.unshift({turn:TWIN.turn,kind:'bid',buyer:'Your XI',seller:b.sellerName,n:b.p.n,uid:b.p._uid||'',pos:b.p.p.join('/'),r:b.p.r,age:b.p.age||25,price:amt});renderTransferWindow();return}
  const bd=e.target.closest('[data-biddrop]');
  if(bd){const b=TWIN.bids&&TWIN.bids[bd.dataset.biddrop];if(b&&b.highBidder!==L.me&&!b.dropped.includes(L.me)){b.dropped.push(L.me);(TWIN.logs=TWIN.logs||{transfers:[]}).transfers.unshift({turn:TWIN.turn,kind:'drop',buyer:'Your XI',seller:b.sellerName,n:b.p.n,uid:b.p._uid||'',pos:b.p.p.join('/'),r:b.p.r,age:b.p.age||25,price:b.highBid});renderTransferWindow()}return}
  const bp=e.target.closest('[data-buyp]');
  if(bp){const me=L.teams[L.me],p=TWIN.pool.find(x=>x.pid===bp.dataset.buyp);if(!p||p.refusedClub===me.name||me.buys+pendingBuys(L.me)>=winMaxTx()||me.squad.some(q=>q.n===p.n)||(TWIN.soldBy[p.n]&&TWIN.soldBy[p.n].has(me.name)))return;const ob=hasOpenBid('pool',p.pid);if(ob&&ob.highBidder===L.me)return;const amt=ob?+(ob.highBid+0.5).toFixed(1):p.price;if(availBudget(L.me)<amt)return;const acc=playerAcceptsMove(p,L.me,false);if(!acc.ok){noteMoveReject(p,L.me,acc.why,true);renderTransferWindow();return}if(TWIN.aiDone){const axMeB=me.xi&&me.xi.length?me.xi.reduce((s,q)=>s+q.r,0)/me.xi.length:0;const faW=p.freeAgent?freeAgentWageFor(p,me.rep||5,me.div||1,axMeB):0;const nwb=p.freeAgent&&faW>classicWage(p,me.rep||5,me.div||1,axMeB)?faW:0;const wHalf=TWIN.isWinter?+(Math.max(classicWage(p,me.rep||5,me.div||1,axMeB),nwb)*0.5).toFixed(2):0;me.budget=+(me.budget-amt-wHalf).toFixed(1);me.buys++;me._ver=(me._ver||0)+1;TWIN.pool.splice(TWIN.pool.indexOf(p),1);const newSatP=p.targetClub?(p.targetClub===me.name?62:45):50;const bought={n:p.n,_uid:p._uid||nextUid(),p:[...p.p],r:p.r,age:p.age||25,s:TWIN.nextSeason,form:0,yc:0,sus:0,cupYc:0,cupSus:0,fatigue:0,inj:0,sat:newSatP,clubTenure:1,raiseTimer:0,_cycleStartYear:(L.year||1)+(TWIN.isWinter?0:1),wageBase:nwb,_boughtThisWin:true,...(p.targetClub?{targetClub:p.targetClub}:{}),...(p.targetLeague?{targetLeague:true}:{}),...(p.targetCup?{targetCup:true}:{}),...(p.academy||p.isAcademy?{academy:true,isAcademy:true}:{}),...(p.wonderkid?{wonderkid:true}:{}),...(p.attrMode?{attrMode:p.attrMode}:{}),...(p.w?{w:{...p.w}}:{}),...(p.attrs?{attrs:{...p.attrs}}:{})};me.squad.push(bought);recordDeal('Your XI',p.from,bought,amt);renderTransferWindow();return}TWIN.bids=TWIN.bids||{};if(ob){ob.highBidder=L.me;ob.highBid=amt;ob.lastBidTurn=TWIN.turn;if(!ob.bidders.includes(L.me))ob.bidders.push(L.me);ob.dropped=ob.dropped.filter(x=>x!==L.me)}else{TWIN.bids['pool:'+p.pid]={key:'pool:'+p.pid,kind:'pool',p,sellerIdx:null,sellerName:p.from||'Transfer Pool',askPrice:p.price,highBidder:L.me,highBid:amt,bidders:[L.me],dropped:[],startedTurn:TWIN.turn,lastBidTurn:TWIN.turn}}(TWIN.logs=TWIN.logs||{transfers:[]}).transfers.unshift({turn:TWIN.turn,kind:'bid',buyer:'Your XI',seller:p.from||'Transfer Pool',n:p.n,uid:p._uid||'',pos:p.p.join('/'),r:p.r,age:p.age||25,price:amt});renderTransferWindow();return}
  const bc=e.target.closest('[data-buyc]');
  if(bc){const[ciStr,nm]=bc.dataset.buyc.split('|'),ci=+ciStr,O=L.teams[ci],me=L.teams[L.me],p=O&&O.squad.find(q=>q.n===nm);if(!p||!canClubSellPlayer(O,p)||me.buys+pendingBuys(L.me)>=winMaxTx()||me.squad.some(q=>q.n===p.n))return;const ob=hasOpenBid('club',ci,p.n);if(ob&&ob.highBidder===L.me)return;const ask=clubAskPrice(ci,p),amt=ob?+(ob.highBid+0.5).toFixed(1):ask;if(availBudget(L.me)<amt)return;const acc=playerAcceptsMove(p,L.me,false);if(!acc.ok){noteMoveReject(p,L.me,acc.why,true);renderTransferWindow();return}if(TWIN.aiDone){const isW=!!TWIN.isWinter,axM=me.xi&&me.xi.length?me.xi.reduce((s,q)=>s+q.r,0)/me.xi.length:0,axO=O.xi&&O.xi.length?O.xi.reduce((s,q)=>s+q.r,0)/O.xi.length:0,wB=isW?+(playerWage(p,me.rep||5,me.div||1,axM)*0.5).toFixed(2):0,wS=isW?+(playerWage(p,O.rep||5,O.div||1,axO)*0.5).toFixed(2):0;me.budget=+(me.budget-amt-wB).toFixed(1);O.budget=+(O.budget+amt+wS).toFixed(1);me.buys++;O.sells++;me._ver=(me._ver||0)+1;O._ver=(O._ver||0)+1;O.squad.splice(O.squad.indexOf(p),1);applyClubBest(ci);const newSatC=p.targetClub?(p.targetClub===me.name?62:45):50;const bought={...p,s:TWIN.nextSeason,yc:isW?(p.yc||0):0,sus:isW?(p.sus||0):0,cupYc:isW?(p.cupYc||0):0,cupSus:isW?(p.cupSus||0):0,inj:isW?(p.inj||0):0,sat:newSatC,clubTenure:1,fatigue:0,raiseTimer:isW?(p.raiseTimer||0):0,_cycleStartYear:isW?(p._cycleStartYear||1):(L.year||1)+1,wageBase:isW?(p.wageBase||0):0,_boughtThisWin:true};delete bought.at;delete bought._manual;delete bought._transferListed;delete bought._listDiscount;delete bought._listTurn;delete bought._raiseRefused;me.squad.push(bought);recordDeal('Your XI',O.name,bought,amt);renderTransferWindow();return}TWIN.bids=TWIN.bids||{};if(ob){ob.highBidder=L.me;ob.highBid=amt;ob.lastBidTurn=TWIN.turn;if(!ob.bidders.includes(L.me))ob.bidders.push(L.me);ob.dropped=ob.dropped.filter(x=>x!==L.me)}else{TWIN.bids['club:'+ci+'|'+p.n]={key:'club:'+ci+'|'+p.n,kind:'club',p,sellerIdx:ci,sellerName:O.name,askPrice:ask,highBidder:L.me,highBid:amt,bidders:[L.me],dropped:[],startedTurn:TWIN.turn,lastBidTurn:TWIN.turn}}(TWIN.logs=TWIN.logs||{transfers:[]}).transfers.unshift({turn:TWIN.turn,kind:'bid',buyer:'Your XI',seller:O.name,n:p.n,uid:p._uid||'',pos:p.p.join('/'),r:p.r,age:p.age||25,price:amt});renderTransferWindow();return}
  const li=e.target.closest('[data-loanin]');if(li){const[ciStr,nm]=li.dataset.loanin.split('|'),ci=+ciStr,P=L.teams[ci],p=P&&P.squad.find(q=>q.n===nm);if(p&&!isDerbyPair(ci,L.me)&&canClubLoanOut(P,p)){executeLoan(ci,L.me,p,TWIN.turn);renderTransferWindow()}return}
  const lra=e.target.closest('[data-lracc]');if(lra){const idx=(TWIN.loanRequests||[]).findIndex(r=>r.id===lra.dataset.lracc);if(idx>=0){const r=TWIN.loanRequests.splice(idx,1)[0];executeLoan(r.parentIdx,r.borrowerIdx,r.p,TWIN.turn);renderTransferWindow()}return}
  const lrd=e.target.closest('[data-lrdec]');if(lrd){const idx=(TWIN.loanRequests||[]).findIndex(r=>r.id===lrd.dataset.lrdec);if(idx>=0){TWIN.loanRequests.splice(idx,1);renderTransferWindow()}return}
  const lo=e.target.closest('[data-loanout]');
  if(lo){const me=L.teams[L.me],p=me.squad.find(q=>q.n===lo.dataset.loanout);if(!p||p.loan||me.squad.length<=11)return;
    const fee=loanHalfWage(p,me),d=$('dlg');if(d.open)d.close();
    const clubs=L.teams.map((t,ti)=>({t,ti})).filter(({t,ti})=>ti!==L.me&&!isDerbyPair(L.me,ti)&&availBudget(ti)>=fee&&t.squad.length<26&&!t.squad.some(q=>q.n===p.n));
    const opts=clubs.map(({t,ti})=>{const nd=teamNeeds(t),want=p.p.some(pos=>nd.empty.has(pos)||nd.thin.has(pos)||(nd.minAt[pos]!==undefined&&p.r>=nd.minAt[pos]));return`<option value="${ti}">${esc(t.name)} (${L.hasD2?((t.div||1)===2?'L2 · ':'L1 · '):''}${t.squad.length} pl · Budget ${fmtM(availBudget(ti))})${want?' ★ Needs/Fits':''}</option>`}).join('');
    d.innerHTML=`<p>Loan out <b>${esc(p.n)}</b> (${p.p.join('/')}, ${p.r}, ${p.age||25}y) for 1 year.<br><small>50% wage paid by borrower: <b>${fmtM(fee)}</b>. Returns automatically next off-season.</small></p>${clubs.length?`<p><label>Send loan offer to <select id="loClub">${opts}</select></label></p>`:'<p class="mute">No clubs can afford his 50% wage right now.</p>'}<div class="row">${clubs.length?'<button data-v="Send" class="go">Loan Now</button>':''}<button data-v="List">${p._loanListed?'Unlist from Loan':'Mark Open for Loan Offers'}</button><button data-v="Cancel">Cancel</button></div>`;
    d.oncancel=ev=>ev.preventDefault();
    d.onclick=ev=>{const v=ev.target.dataset.v;if(!v)return;const ti=d.querySelector('#loClub')?+d.querySelector('#loClub').value:-1;d.close();if(v==='Send'&&ti>=0){executeLoan(L.me,ti,p,TWIN.turn);renderTransferWindow()}else if(v==='List'){p._loanListed=!p._loanListed;renderTransferWindow()}};
    d.showModal();return}
  const rl=e.target.closest('[data-rel]');
  if(rl){const me=L.teams[L.me],p=me.squad.find(q=>q.n===rl.dataset.rel);if(!p||!canReleasePlayer(L.me,p))return;
    const fee=releaseFeeOf(L.me,p);
    if((await ask(`<p>Release <b>${esc(p.n)}</b> (${p.p.join('/')}, ${p.r}, ${p.age||25}y) as a Free Agent?</p><p class="mute">You will pay <b>${fmtM(fee)}</b> (2× his yearly wage) and he will immediately move to the Transfer Pool.</p>`,['Free player','Cancel'])).v!=='Free player')return;
    executeRelease(L.me,p,TWIN.turn);renderTransferWindow();return}
  const ls=e.target.closest('[data-list]');
  if(ls){const me=L.teams[L.me],p=me.squad.find(q=>q.n===ls.dataset.list);if(!p||p.loan||p._boughtThisWin||me.sells>=winMaxTx()||me.squad.length<=11||hasOpenBid('club',L.me,p.n))return;
    if(p._transferListed){delete p._transferListed;delete p._targetedSell;delete p._listDiscount;delete p._listTurn}
    else{if(!p._listedSatHit&&!p._raiseRefused){nudgeSat(p,-5);p._listedSatHit=true}p._transferListed=true;p._listDiscount=1.0;p._listTurn=TWIN.turn||0;delete p._loanListed;(TWIN.logs=TWIN.logs||{transfers:[]}).transfers.unshift({turn:TWIN.turn||0,kind:'list',club:'Your XI',n:p.n,uid:p._uid||'',pos:p.p.join('/'),r:p.r,age:p.age||25,price:playerPrice(p.r,p.age,p.p,p)})}
    renderTransferWindow();return}
  const bw=e.target.closest('[data-borrow]');
  if(bw){const me=L.teams[L.me],amt=Math.min(+bw.dataset.borrow||0,borrowRoom(L.me));if(amt>0){me.debt=+((me.debt||0)+amt).toFixed(1);me.budget=+(me.budget+amt).toFixed(1);renderTransferWindow()}return}
  const rp=e.target.closest('[data-repay]');
  if(rp){const me=L.teams[L.me],dNow=+(me.debt||0),av=availBudget(L.me),amt=rp.dataset.repay==='all'?Math.min(dNow,av):Math.min(+rp.dataset.repay||0,dNow,av);if(amt>0){me.debt=+(dNow-amt).toFixed(1);me.budget=+(me.budget-amt).toFixed(1);renderTransferWindow()}return}
  const am=e.target.closest('[data-acadmaint]');if(am){const me=L.teams[L.me],mc=acadMaintCost(me.acadLevel||50);if(!me._acadMaintPaid&&availBudget(L.me)>=mc){me.budget=+(me.budget-mc).toFixed(1);me._acadMaintPaid=true;renderTransferWindow()}return}
  const au=e.target.closest('[data-acadupg]');if(au){const me=L.teams[L.me],steps=+au.dataset.acadupg||1,lv=me.acadLevel||50,mc=me._acadMaintPaid?0:acadMaintCost(lv),uc=acadStepCost(lv,steps),tot=+(mc+uc).toFixed(1);if(lv<92&&availBudget(L.me)>=tot){me.budget=+(me.budget-tot).toFixed(1);me._acadMaintPaid=true;me.acadLevel=Math.min(92,lv+steps);me._acadUpgrades=(me._acadUpgrades||0)+steps;(TWIN.logs=TWIN.logs||{academy:[]}).academy.unshift({n:`Academy Lv.${me.acadLevel}`,uid:'',t:'Your XI',pos:'UPG',age:steps,r:me.acadLevel,upg:true});renderTransferWindow()}return}
  if(e.target.id==='applyWageCutBtn'){const pct=+$('wageCutPct')?.value||0;if(pct>=1&&pct<=100){applyEmergencyWageCut(L.me,pct);renderTransferWindow()}return}
  if(e.target.id==='txShowAllLogs'){TWIN.showAllLogs=true;renderTransferWindow();return}
  if(e.target.id==='txBestBtn'){applyClubBest(L.me);renderTransferWindow();return}
  if(e.target.id==='txTurnBtn'){
    if(TWIN.turn===0&&L.teams[L.me].squad.some(q=>q._raisePending)){
      const a=await ask(`<p>You have undecided 2-year wage raise request(s) for Your XI.</p>`,['Let AI decide','Accept all','Refuse & List all','Cancel']);
      if(a.v==='Cancel')return;
      resolvePendingRaisesForMe(a.v==='Accept all'?'accept':a.v==='Refuse & List all'?'refuse':'ai');
    }
    runAITurn(false,false);return;
  }
  if(e.target.id==='txAiBtn'){runAITransfers(true);return}
  const hm=e.target.closest('[data-hirem]');if(hm){if(hireSpecificMgr(L.me,hm.dataset.hirem,true)){L.teams[L.me]._needHire=false;renderTransferWindow()}return}
  if(e.target.id==='txStartBtn'){if(TWIN.isWinter)finishWinterWindow();else startNextSeason();return}
};
$('transfer').onchange=e=>{
  if(!TWIN)return;
  if(e.target.id==='txForm'){L.teams[L.me].form=e.target.value;syncYourXI();renderTransferWindow();return}
  if(e.target.id==='txPos'){TWIN.marketPos=e.target.value;renderTransferWindow();return}
  if(e.target.id==='txClub'){TWIN.marketClub=e.target.value;renderTransferWindow();return}
  if(e.target.dataset.txslot!==undefined){
    const idx=+e.target.dataset.txslot,me=L.teams[L.me],sl=parse(me.form),picked=me.squad.find(q=>q.n===e.target.value);
    if(!picked)return;
    const old=me.xi[idx],otherIdx=me.xi.findIndex(x=>x===picked);
    if(otherIdx>=0&&otherIdx!==idx&&old){old.at=sl[otherIdx].pos;me.xi[otherIdx]=old}
    picked.at=sl[idx].pos;picked._manual=true;me.xi[idx]=picked;renderTransferWindow();
  }
};
let _txSearchT=0;
$('transfer').oninput=e=>{if(TWIN&&e.target.id==='txSearch'){TWIN.marketSearch=e.target.value;clearTimeout(_txSearchT);_txSearchT=setTimeout(()=>{const inp0=$('txSearch'),pos=inp0?inp0.selectionStart:0;renderTransferWindow();const inp=$('txSearch');if(inp){inp.focus();try{inp.setSelectionRange(pos,pos)}catch(_){}}},140)}};
