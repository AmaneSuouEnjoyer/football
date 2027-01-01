/* ===== Test Lab: Match Engine Sandbox & Batch Simulator ===== */
let testSim={...SIM},TL=null,tlIdSeq=1;
const nextTlId=()=>'tl'+(tlIdSeq++);
const tlMakeGeneric=(label,form='4-3-3',ovr=65)=>{
  const starters=parse(form).map((s,idx)=>({_tlId:nextTlId(),n:`${label} ${s.pos} ${idx+1}`,p:[s.pos],r:ovr,age:25,form:0,at:s.pos}));
  const benchPos=[['GK'],['DC'],['MC'],['AML'],['ST']];
  const bench=benchPos.map((pos,idx)=>({_tlId:nextTlId(),n:`${label} Sub ${idx+1}`,p:[...pos],r:ovr,age:25,form:0}));
  return{name:label,form,coachN:`Coach ${label}`,coachR:70,momentum:0,starters,bench};
};
function syncTestSimFromSaved(){testSim={...SIM};if(TL&&!$('test').hidden)renderTestLab()}
function isTestSimDirty(){return SIM_FIELDS.some(([k])=>Math.abs((+(testSim[k]??SIM_DEF[k]))-(+(SIM[k]??SIM_DEF[k])))>1e-9)}
function tlSimDiffs(prevSim,curSim){
  const out=[];
  for(const[k,lab]of SIM_FIELDS){
    const a=+(prevSim[k]??SIM_DEF[k]),b=+(curSim[k]??SIM_DEF[k]);
    if(Math.abs(a-b)>1e-9)out.push(`${lab}: ${a} → ${b}`);
  }
  return out;
}
function tlDeltaTag(cur,prev,dec=2,suffix=''){
  const d=cur-prev;
  if(Math.abs(d)<Math.pow(10,-dec-1))return`<span class="dlt-eq">(±0)</span>`;
  return`<span class="${d>0?'dlt-up':'dlt-dn'}">(${d>0?'+':''}${d.toFixed(dec)}${suffix})</span>`;
}
function tlPresets(){
  const m=new Map();
  for(const p of db.players){const k=p.s+'|'+p.t;m.set(k,(m.get(k)||0)+1)}
  return[...m.entries()].filter(([,cnt])=>cnt>=10).map(([k,cnt])=>{const[s,t]=k.split('|');return{s,t,cnt}})
    .sort((a,b)=>b.s.localeCompare(a.s)||a.t.localeCompare(b.t,'tr'));
}
function tlLoadPreset(side,s,tName){
  const tm=TL[side],raw=db.players.filter(p=>p.s===s&&p.t===tName).map(p=>({_tlId:nextTlId(),n:p.n,p:[...p.p],r:p.r,age:p.age||25,form:0,...(p.attrMode?{attrMode:p.attrMode}:{}),...(p.w?{w:{...p.w}}:{}),...(p.attrs?{attrs:{...p.attrs}}:{}),...(p.fmLinked?{fmLinked:true}:{})}));
  if(!raw.length)return;
  const b=best(raw),sl=parse(b.form),used=new Set(),starters=Array(11).fill(null);
  (b.slots||b.xi).forEach((p,idx)=>{if(!p)return;const orig=raw.find(q=>q.n===p.n&&!used.has(q));if(orig){orig.at=sl[idx].pos;starters[idx]=orig;used.add(orig)}});
  for(let i=0;i<11;i++)if(!starters[i]){
    const pos=sl[i].pos,cand=raw.filter(q=>!used.has(q)).sort((a,b)=>(b.p.includes(pos)?1000:0)+b.r-((a.p.includes(pos)?1000:0)+a.r))[0];
    if(cand){cand.at=pos;starters[i]=cand;used.add(cand)}
    else starters[i]={_tlId:nextTlId(),n:'Youth Player',p:[pos],r:35,age:18,form:0,at:pos};
  }
  const bench=raw.filter(q=>!used.has(q)).sort((a,b)=>b.r-a.r);
  const c=db.coaches.find(c=>c.t===tName&&c.s===s)||db.coaches.find(c=>c.t===tName&&!c.s);
  tm.name=`${tName} (${s})`;tm.form=b.form;tm.starters=starters;tm.bench=bench;tm.coachN=c?c.n:'Coach';tm.coachR=c?c.r:65;tm.momentum=0;
}
function tlChangeForm(side,newForm){
  const tm=TL[side],all=[...tm.starters,...tm.bench].map(p=>({...p}));
  const sl=parse(newForm),used=new Set(),starters=Array(11).fill(null);
  for(let i=0;i<11;i++){const cur=tm.starters[i];if(cur&&cur.p.includes(sl[i].pos)){const f=all.find(x=>x._tlId===cur._tlId&&!used.has(x));if(f){f.at=sl[i].pos;starters[i]=f;used.add(f)}}}
  for(let i=0;i<11;i++)if(!starters[i]){
    const pos=sl[i].pos,cand=all.filter(q=>!used.has(q)).sort((a,b)=>(b.p.includes(pos)?1000:0)+b.r-((a.p.includes(pos)?1000:0)+a.r))[0];
    if(cand){cand.at=pos;starters[i]=cand;used.add(cand)}
    else starters[i]={_tlId:nextTlId(),n:'Youth Player',p:[pos],r:35,age:18,form:0,at:pos};
  }
  tm.form=newForm;tm.starters=starters;tm.bench=all.filter(q=>!used.has(q)).sort((a,b)=>b.r-a.r);
}
function tlBuildSimTeams(){
  const mkT=tm=>{
    const st=tm.starters.map(p=>({...p,p:[...p.p],yc:0,sus:0,cupYc:0,cupSus:0,inj:0,fatigue:0}));
    const bn=tm.bench.map(p=>({...p,p:[...p.p],yc:0,sus:0,cupYc:0,cupSus:0,inj:0,fatigue:0}));
    const squad=[...st,...bn],sl=parse(tm.form);
    const lineup=st.map((p,i)=>({id:tm.name+'-'+i,n:p.n,r:p.r,p:p.p,at:sl[i].pos,src:p,sec:sectorOf(sl[i].pos,tm.form)}));
    return{name:tm.name,form:tm.form,squad,xi:st,lineup,momentum:tm.momentum||0,coach:{n:tm.coachN||'Coach',r:tm.coachR||70,scores:[]}};
  };
  return[mkT(TL.A),mkT(TL.B)];
}
function tlComputePreview(){
  const origL=L,origSIM=SIM;
  try{
    const teams=tlBuildSimTeams();
    L={teams,me:0,h2h:[],h2hSeq:0,year:1,season:leagueSeason};
    SIM={...SIM,...testSim};
    const h=TL.venue==='B'?1:0,a=1-h,neutral=TL.venue==='neutral';
    const ms=matchStats(h,a,null,TL.derby||null,neutral);
    const iA=h===0?0:1,iB=1-iA;
    return{
      possA:Math.round(ms.share[iA]*100),possB:100-Math.round(ms.share[iA]*100),
      shA:ms.chances[iA],shB:ms.chances[iB],xgA:ms.xg[iA],xgB:ms.xg[iB],
      secA:ms.sec[iA],secB:ms.sec[iB],
      xiAvgA:avg(TL.A.starters),xiAvgB:avg(TL.B.starters)
    };
  }finally{L=origL;SIM=origSIM}
}
function tlUpdatePreviewBar(){
  const el=$('tlPreview');if(!el||!TL||TL.mode!=='match')return;
  const pv=tlComputePreview(),f1=v=>v.toFixed(1);
  el.innerHTML=`<div class="secgrid" style="margin:6px 0">`
    +`<div class="secbox"><small>XI Avg (A vs B)</small><b>${pv.xiAvgA} vs ${pv.xiAvgB}</b></div>`
    +`<div class="secbox"><small>Legacy possession estimate</small><b>${pv.possA}% — ${pv.possB}%</b></div>`
    +`<div class="secbox"><small>Legacy shots estimate</small><b>${pv.shA.toFixed(1)} — ${pv.shB.toFixed(1)}</b></div>`
    +`<div class="secbox"><small>Legacy xG estimate</small><b>${pv.xgA.toFixed(2)} — ${pv.xgB.toFixed(2)}</b></div>`
    +`</div><div class="mute" style="font-size:12px;text-align:center">Quick legacy preview — run a CM simulation for actual stats.<br>Sectors — <b>${esc(TL.A.name)}</b>: GK ${f1(pv.secA.GK)} · DEF ${f1(pv.secA.DEF)} · MID ${f1(pv.secA.MID)} · ATT ${f1(pv.secA.ATT)} &nbsp;|&nbsp; <b>${esc(TL.B.name)}</b>: GK ${f1(pv.secB.GK)} · DEF ${f1(pv.secB.DEF)} · MID ${f1(pv.secB.MID)} · ATT ${f1(pv.secB.ATT)}</div>`;
}
function runTestSimulation(){
  if(!TL)return;
  const N=clamp(Math.round(+TL.runs||100),1,2000);
  TL.runs=N;
  const origL=L,origSIM=SIM;
  const agg={
    N,wA:0,d:0,wB:0,hW:0,aW:0,gA:0,gB:0,xgA:0,xgB:0,shA:0,shB:0,pA:0,pB:0,csA:0,csB:0,
    fA:0,fB:0,ycA:0,ycB:0,rcA:0,rcB:0,injA:0,injB:0,z0:0,hi4:0,scores:new Map(),
    ext:null,diag:null,lastShots:[],allGoals:[],
    bigDiffA:-1,bigLblA:'',bigDiffB:-1,bigLblB:'',hiTot:-1,hiLbl:''
  };
  const pMap=[new Map(),new Map()];
  const initP=(side,p,isSt,slotPos)=>{
    const key=p._tlId||p.n;
    pMap[side].set(key,{id:key,n:p.n,pos:isSt?slotPos:p.p.join('/'),pStr:p.p.join('/'),r:p.r,form:p.form||0,isSt,apps:0,starts:0,mins:0,g:0,a:0,yc:0,rc:0,ptsSum:0,motm:0});
  };
  const slA=parse(TL.A.form),slB=parse(TL.B.form);
  TL.A.starters.forEach((p,i)=>initP(0,p,true,slA[i].pos));TL.A.bench.forEach(p=>initP(0,p,false,''));
  TL.B.starters.forEach((p,i)=>initP(1,p,true,slB[i].pos));TL.B.bench.forEach(p=>initP(1,p,false,''));
  try{
    SIM={...SIM,...testSim};
    const h=TL.venue==='B'?1:0,a=1-h,neutral=TL.venue==='neutral',iA=h===0?0:1,iB=1-iA;
    for(let m=0;m<N;m++){
      const teams=tlBuildSimTeams();
      L={teams,me:0,h2h:[],h2hSeq:0,year:1,season:leagueSeason};
      const r=runMatchSim(h,a,TL.derby||null,{comp:'league',neutral,recordShots:true});
      if(r.extStats){
        if(!agg.ext)agg.ext={passes:[0,0],passesOk:[0,0],crosses:[0,0],crossesOk:[0,0],dribbles:[0,0],dribblesOk:[0,0],tackles:[0,0],interceptions:[0,0],aerials:[0,0],aerialsOk:[0,0],corners:[0,0],freeKicks:[0,0],pens:[0,0],offsides:[0,0],saves:[0,0],blocks:[0,0],shots:[0,0],sot:[0,0],xg:[0,0]};
        for(const ek of Object.keys(agg.ext)){agg.ext[ek][0]+=r.extStats[ek][iA];agg.ext[ek][1]+=r.extStats[ek][iB]}
        if(r.diag){if(!agg.diag)agg.diag=mkDiagAcc();addDiag(agg.diag,r.diag)}
        if(m===N-1)agg.lastShots=(r.shotMap||[]).map(s=>({...s,side:s.side===iA?0:1}));
        for(const s of(r.shotMap||[]))if(s.g&&agg.allGoals.length<180)agg.allGoals.push({...s,side:s.side===iA?0:1});
      }
      const gA=iA===0?r.home_goals:r.away_goals,gB=iB===0?r.home_goals:r.away_goals;
      const hg=iA===0?gA:gB,ag=iA===0?gB:gA;if(hg>ag)agg.hW++;else if(ag>hg)agg.aW++;
      agg.gA+=gA;agg.gB+=gB;
      if(gA>gB)agg.wA++;else if(gB>gA)agg.wB++;else agg.d++;
      if(gB===0)agg.csA++;if(gA===0)agg.csB++;
      if(gA===0&&gB===0)agg.z0++;if(gA+gB>=4)agg.hi4++;
      agg.xgA+=r.stats.xg[iA];agg.xgB+=r.stats.xg[iB];
      agg.shA+=r.stats.chances[iA];agg.shB+=r.stats.chances[iB];
      agg.pA+=r.stats.share[iA];agg.pB+=r.stats.share[iB];if(r.stats.fouls){agg.fA+=r.stats.fouls[iA];agg.fB+=r.stats.fouls[iB]}
      const scKey=`${gA}-${gB}`;agg.scores.set(scKey,(agg.scores.get(scKey)||0)+1);
      if(gA-gB>agg.bigDiffA){agg.bigDiffA=gA-gB;agg.bigLblA=`${gA}-${gB}`}
      if(gB-gA>agg.bigDiffB){agg.bigDiffB=gB-gA;agg.bigLblB=`${gA}-${gB}`}
      if(gA+gB>agg.hiTot){agg.hiTot=gA+gB;agg.hiLbl=`${gA}-${gB}`}
      for(const[sideIdx,simSide]of[[0,iA],[1,iB]]){
        const pl=r.played[simSide],sideStr=simSide===0?'home':'away';
        const byId=new Map();pl.entries.forEach(e=>byId.set(e.id,e));
        for(const ent of pl.entries){
          const rec=pMap[sideIdx].get(ent.src._tlId||ent.src.n);
          if(!rec)continue;
          rec.apps++;if(ent.starter)rec.starts++;rec.mins+=ent.mins;rec.ptsSum+=(ent.pts||5);
          if(ent.st2d){rec.p2d=rec.p2d||{p:0,po:0,cr:0,dr:0,dro:0,tk:0,in:0,ae:0,aeo:0};rec.p2d.p+=ent.st2d.passes;rec.p2d.po+=ent.st2d.passesOk;rec.p2d.cr+=ent.st2d.crosses;rec.p2d.dr+=ent.st2d.dribbles;rec.p2d.dro+=ent.st2d.dribblesOk;rec.p2d.tk+=ent.st2d.tackles;rec.p2d.in+=ent.st2d.interceptions;rec.p2d.ae+=ent.st2d.aerials;rec.p2d.aeo+=ent.st2d.aerialsOk}
          if(r.motm&&r.motm.side===simSide&&r.motm.name===ent.src.n)rec.motm++;
        }
        for(const e of r.events){
          if(e.team!==sideStr)continue;
          if(!e.type){
            if(e.scorer_id&&byId.has(e.scorer_id)){const rec=pMap[sideIdx].get(byId.get(e.scorer_id).src._tlId||e.scorer_name);if(rec)rec.g++}
            if(e.assister_id&&byId.has(e.assister_id)){const rec=pMap[sideIdx].get(byId.get(e.assister_id).src._tlId||e.assister_name);if(rec)rec.a++}
          }else if(e.type==='yellow'){
            if(sideIdx===0)agg.ycA++;else agg.ycB++;
            if(e.player_id&&byId.has(e.player_id)){const rec=pMap[sideIdx].get(byId.get(e.player_id).src._tlId||e.player);if(rec)rec.yc++}
          }else if(e.type==='red_card'||e.type==='second_yellow'){
            if(sideIdx===0)agg.rcA++;else agg.rcB++;
            if(e.player_id&&byId.has(e.player_id)){const rec=pMap[sideIdx].get(byId.get(e.player_id).src._tlId||e.player);if(rec)rec.rc++}
          }else if(e.type==='injury'){
            if(sideIdx===0)agg.injA++;else agg.injB++;
          }
        }
      }
    }
  }finally{L=origL;SIM=origSIM}
  if(TL.lastRes){TL.prevRes=TL.lastRes;TL.prevSnap=TL.lastSnap}
  const playersA=[...pMap[0].values()],playersB=[...pMap[1].values()];
  const topPctA=agg.gA?Math.max(...playersA.map(p=>p.g))/agg.gA*100:0;
  const topPctB=agg.gB?Math.max(...playersB.map(p=>p.g))/agg.gB*100:0;
  TL.lastSnap={sim:{...testSim},venue:TL.venue,derby:TL.derby,runs:N,nameA:TL.A.name,nameB:TL.B.name,xiAvgA:avg(TL.A.starters),xiAvgB:avg(TL.B.starters)};
  TL.lastRes={agg,playersA,playersB,nameA:TL.A.name,nameB:TL.B.name,topPctA,topPctB};
  renderTestResults();
}
let _tlBusy=false;
async function runLeagueTestSimulation(){
  if(!TL||_tlBusy)return;
  _tlBusy=true;
  document.querySelectorAll('[data-tlrun]').forEach(b=>b.disabled=true);
  const ss=TL.lgSeason||leagueSeason,dv=TL.lgDiv===2?2:1,M=clamp(Math.round(+TL.lgRuns||1),1,100);
  TL.lgRuns=M;
  const clubNames=[...new Set(db.players.filter(p=>p.s===ss&&(p.lg||1)===dv).map(p=>p.t))].filter(tn=>db.players.filter(p=>p.s===ss&&(p.lg||1)===dv&&p.t===tn).length>=10);
  if(clubNames.length<2){TL.msg=`Season ${ss} needs at least 2 clubs with 10+ players.`;renderTestLab();return}
  const origL=L,origSIM=SIM;
  const teamMap=new Map(),playerMap=new Map();
  let totMatches=0,totHWin=0,totDraw=0,totAWin=0,totHG=0,totAG=0,totHXg=0,totAXg=0,totSh=0,totFl=0,totYc=0,totRc=0,totInj=0,totCs=0,totZ0=0,totHi4=0;
  let sumTopG=0,sumTopPct=0,sumChPts=0,sumChGF=0;
  let lgExt=null,lgDiag=null;
  try{
    SIM={...SIM,...testSim};
    for(let runIdx=0;runIdx<M;runIdx++){
      document.querySelectorAll('[data-tlrun]').forEach(b=>b.textContent=`Simulating ${runIdx+1}/${M}...`);
      if(runIdx>0)await uiYield();
      const teams=clubNames.map(name=>{
        const sq=db.players.filter(p=>p.s===ss&&(p.lg||1)===dv&&p.t===name).map(p=>({...p,p:[...p.p],age:p.age||25,form:0,yc:0,sus:0,cupYc:0,cupSus:0,fatigue:0,inj:0}));
        return{name,repName:name,squad:sq,...best(sq)};
      });
      const fx=fixtures(teams.length),gbMap=new Map();
      L={teams,me:-1,year:1,baseSeason:ss,season:ss,carryPool:[],fx,cup:null,results:{},events:{},coachScores:{},gk:{},snap:{},h2h:[],h2hSeq:0,injLog:[],mgrEvents:[],managers:{},managerPool:[],_mgrSeq:0,_presSeq:0,w:0,honours:[],_lgRecorded:false,career:{},restEasyCup:false};
      teams.forEach((t,i)=>{
        t.rep=getRep(ss,t.name,dv);t.div=1;/* test lab runs one league at a time */t.stadium=getStadium(ss,t.name);t.repProg={slWins:0,cupWins:0,dryStreak:0,lowHalf:0};t.repHistory=[];t.momentum=0;
        t.xi=t.xi.map(p=>{const c=t.squad.find(q=>q.n===p.n);if(c)c.at=p.at;return c||p});
        t.lineup=makeLineup(t,i);
        const dc=db.coaches.find(c=>c.t===t.name&&c.s===ss)||db.coaches.find(c=>c.t===t.name&&!c.s);
        const _xiA=t.xi.length?t.xi.reduce((s,p)=>s+p.r,0)/t.xi.length:(dv===2?55:65);
        t.coach=mkMgrObj(dc?{n:dc.n,r:dc.r,age:dc.age,style:dc.style}:{n:genTurkishName(new Set(db.coaches.map(x=>x.n))),r:clamp(Math.round(_xiA+(Math.random()*6-3)),dv===2?45:55,76),age:36+Math.floor(Math.random()*22)});
        t.squad.forEach(p=>ensureCareer(p,t.name));
        if(!teamMap.has(t.name))teamMap.set(t.name,{name:t.name,coachN:t.coach.n,coachR:t.coach.r,xiAvg:+avg(t.xi),titles:0,top4:0,rel:0,posSum:0,P:0,W:0,D:0,L:0,GF:0,GA:0,Pts:0});
      });
      computeExpectedPositions();
      for(let w=0;w<fx.length;w++){
        runTrainingInjuries(w);
        const lowSet=computeLowStakesSet(w),done=[];
        for(const[h,a]of fx[w]){
          const k=`${w}-${h}-${a}`;
          matchPrep(L.teams[h],h);matchPrep(L.teams[a],a);
          const dk=derbyOf(h,a),mult=dk==='big'?SIM.derbyBigMult:dk==='small'?SIM.derbySmallMult:1;
          const h2hInfo=getH2HInfo(h,a);
          const _attT=computeAttendance(h,a,'league',{week:w,derby:dk});
          const r=runMatchSim(h,a,dk,{curse:h2hInfo,lowStakes:[lowSet.has(h),lowSet.has(a)],crowdAdj:_attT.crowdAdj,recordShots:false});
          if(r.extStats){if(!lgExt)lgExt={passes:0,passesOk:0,crosses:0,dribbles:0,dribblesOk:0,tackles:0,interceptions:0,aerials:0,corners:0,freeKicks:0,pens:0,offsides:0};for(const ek of Object.keys(lgExt))lgExt[ek]+=r.extStats[ek][0]+r.extStats[ek][1]}
          if(r.diag){if(!lgDiag)lgDiag=mkDiagAcc();addDiag(lgDiag,r.diag)}
          if(r.events){for(const _ev of r.events)if(!_ev.type&&_ev.scorer_name){const _ti=_ev.team==='home'?h:a,_pk=L.teams[_ti].name+'|'+_ev.scorer_name;let _gb=gbMap.get(_pk);if(!_gb){_gb={f:0,h:0,p:0,k:0};gbMap.set(_pk,_gb)}if(_ev.body==='header')_gb.h++;else if(_ev.body==='penalty')_gb.p++;else if(_ev.body==='fk')_gb.k++;else _gb.f++}}
          L.results[k]=[r.home_goals,r.away_goals];L.events[k]=r.events;
          L.gk[k]=[L.teams[h].lineup.find(l=>l.at==='GK')?.n,L.teams[a].lineup.find(l=>l.at==='GK')?.n];
          L.snap[k]={derby:dk,mult,motm:r.motm,stats:r.stats,statsBase:r.statsBase,pen:r.pen,sides:[h,a].map((ti,si)=>{const T=L.teams[ti],ents=(r.played&&r.played[si]&&r.played[si].entries)||[];return{lineup:T.lineup.map(l=>{const pe=ents.find(e=>e.id===l.id);return{n:l.n,at:l.at,r:l.r,eff:+effOf(l).toFixed(1),pts:pe?pe.pts:null}}),missing:T.missing||[]}})};
          applyForm(h,a,r,mult);recordMatchCareer(h,a,r,'league','W'+(w+1));applyMomentum(h,a,r,mult,dk,h2hInfo);recordH2H(h,a,[r.home_goals,r.away_goals],'league','Week '+(w+1),false,null,k);applyDiscipline(h,a,r);updateMatchStrain(h,a,r,false);
          done.push([h,a,k,r.home_goals-r.away_goals,dk]);
          totSh+=r.stats.chances[0]+r.stats.chances[1];
        }
        for(const[h,a,k,gd,dk]of done){
          const hs=gameScore(L.teams[h].coach,gd,dk),as=gameScore(L.teams[a].coach,-gd,dk);
          L.coachScores[k]=[hs,as];L.teams[h].coach.scores.push(hs);L.teams[a].coach.scores.push(as);
        }
      }
      recordHonours();
      const es=computeSeasonEngineStats();
      if(es){totMatches+=es.m;totHWin+=es.hw;totDraw+=es.dr;totAWin+=es.aw;totHG+=es.hg;totAG+=es.ag;totHXg+=es.hxg;totAXg+=es.axg;totFl+=(es.fl||0);totYc+=es.yc;totRc+=es.rcTot;totInj+=es.inj+(es.trInj||0);totCs+=es.cs;totZ0+=es.z0;totHi4+=es.hi4}
      const tb=standings(),nT=tb.length,relCut=nT>=6?nT-2:nT;
      sumChPts+=tb[0].Pts;sumChGF+=tb[0].GF;
      const teamGF=new Map();
      tb.forEach((row,idx)=>{
        teamGF.set(row.name,row.GF);
        const tm=teamMap.get(row.name);
        if(idx===0)tm.titles++;if(idx<4)tm.top4++;if(idx>=relCut-1&&nT>=6)tm.rel++;
        tm.posSum+=(idx+1);tm.P+=row.P;tm.W+=row.W;tm.D+=row.D;tm.L+=row.L;tm.GF+=row.GF;tm.GA+=row.GA;tm.Pts+=row.Pts;
      });
      const sa=L.seasonAwards&&L.seasonAwards[1]?L.seasonAwards[1]:{};
      const potyUid=sa.poty?sa.poty.uid:'',gkotyUid=sa.gkoty?sa.gkoty.uid:'';
      const topScUids=new Set((sa.topScorer||[]).map(x=>x.uid));
      let seasonBestG=0,seasonBestPct=0;
      for(const t of L.teams){
        const tGF=teamGF.get(t.name)||0;
        let tA=0;for(const _q of t.squad){const _qc=L.career[_q._uid||_q.n],_qst=_qc&&_qc.seasons[1];if(_qst)tA+=_qst.lgA}
        for(const p of t.squad){
          const c=L.career[p._uid||p.n],st=c&&c.seasons[1];if(!st)continue;
          const pKey=t.name+'|'+p.n;
          let rec=playerMap.get(pKey);
          if(!rec){rec={n:p.n,t:t.name,pos:p.at||p.p.join('/'),r:p.r,isGK:(st.gkApps||0)>(st.lgApps||0)/2,apps:0,mins:0,g:0,a:0,cs:0,ga:0,ptsSum:0,motm:0,gPctSum:0,aPctSum:0,poty:0,gkoty:0,boots:0};playerMap.set(pKey,rec)}
          const _gbs=gbMap.get(pKey);if(_gbs){rec.gb=rec.gb||{f:0,h:0,p:0,k:0};rec.gb.f+=_gbs.f;rec.gb.h+=_gbs.h;rec.gb.p+=_gbs.p;rec.gb.k+=_gbs.k}
          rec.apps+=st.lgApps;rec.mins+=st.lgMins;rec.g+=st.lgG;rec.a+=st.lgA;rec.cs+=st.lgCS;rec.ga+=st.lgGA;rec.ptsSum+=st.ptsSum;rec.motm+=st.lgMotm;
          if(tGF>0)rec.gPctSum+=(st.lgG/tGF)*100;
          if(tA>0)rec.aPctSum=(rec.aPctSum||0)+(st.lgA/tA)*100;
          if((st.gkApps||0)>(st.lgApps||0)/2)rec.isGK=true;
          if(p._uid===potyUid)rec.poty++;if(p._uid===gkotyUid)rec.gkoty++;if(topScUids.has(p._uid))rec.boots++;
          if(st.lgG>seasonBestG)seasonBestG=st.lgG;
          if(tGF>0&&(st.lgG/tGF)*100>seasonBestPct)seasonBestPct=(st.lgG/tGF)*100;
        }
      }
      sumTopG+=seasonBestG;sumTopPct+=seasonBestPct;
    }
  }finally{L=origL;SIM=origSIM;_tlBusy=false;document.querySelectorAll('[data-tlrun]').forEach(b=>{b.disabled=false;b.textContent=TL.mode==='league'?'Run League Simulation':'Run Simulation'})}
  if(TL.lgLastRes){TL.lgPrevRes=TL.lgLastRes;TL.lgPrevSnap=TL.lgLastSnap}
  const summary={
    M,ss,dv,m:totMatches,
    gpm:totMatches?(totHG+totAG)/totMatches:0,xgpm:totMatches?(totHXg+totAXg)/totMatches:0,shpm:totMatches?totSh/totMatches:0,
    hPct:totMatches?totHWin/totMatches*100:0,dPct:totMatches?totDraw/totMatches*100:0,aPct:totMatches?totAWin/totMatches*100:0,
    hPPM:totMatches?(totHWin*3+totDraw)/totMatches:0,aPPM:totMatches?(totAWin*3+totDraw)/totMatches:0,
    fpm:totMatches?totFl/totMatches:0,ycpm:totMatches?totYc/totMatches:0,rcpm:totMatches?totRc/totMatches:0,injpm:totMatches?totInj/totMatches:0,
    csPct:totMatches?totCs/(totMatches*2)*100:0,z0Pct:totMatches?totZ0/totMatches*100:0,hi4Pct:totMatches?totHi4/totMatches*100:0,
    avgTopG:sumTopG/M,avgTopPct:sumTopPct/M,avgChPts:sumChPts/M,avgChGF:sumChGF/M,ext:lgExt,diag:lgDiag
  };
  const table=[...teamMap.values()].sort((a,b)=>(b.Pts/M)-(a.Pts/M)||((b.GF-b.GA)/M)-((a.GF-a.GA)/M)||(b.GF/M)-(a.GF/M));
  const players=[...playerMap.values()];
  TL.lgLastSnap={sim:{...testSim},ss,dv,M};
  TL.lgLastRes={summary,table,players};
  renderTestResults();
}
function mkDiagAcc(){return{footIn:0,footOut:0,header:0,fk:0,pen:0,shByPos:{ST:0,WING:0,MID:0,DEF:0},gByPos:{ST:0,WING:0,MID:0,DEF:0},xgByPos:{ST:0,WING:0,MID:0,DEF:0},shDistSum:0,shCnt:0,gDistSum:0,gCnt:0,defDistSum:0,defDistCnt:0,zones:[0,0,0],gTime:[0,0,0],actions:0,passDist:[0,0,0],passZAtt:[0,0,0],passZOk:[0,0,0],sotCnt:0,blkCnt:0,saveCnt:0,drbAtt:0,drbOk:0,crAtt:0,crOk:0,aerAtt:0,aerOk:0,opSh:0,opBlk:0,rebSh:0,rebG:0,xgClip:0,inMatchInj:0,byExact:{ST:[0,0,0],WING:[0,0,0],AMC:[0,0,0],WM:[0,0,0],MID:[0,0,0],FB:[0,0,0],DC:[0,0,0]},ovrTier:[[0,0,0],[0,0,0],[0,0,0],[0,0,0]],formStats:{}}}
function addDiag(acc,d){if(!d)return;acc.footIn+=d.footIn;acc.footOut+=d.footOut;acc.header+=d.header;acc.fk+=d.fk;acc.pen+=d.pen;for(const k of['ST','WING','MID','DEF']){acc.shByPos[k]+=d.shByPos[k];acc.gByPos[k]+=d.gByPos[k];acc.xgByPos[k]+=(d.xgByPos?d.xgByPos[k]:0)}acc.shDistSum+=d.shDistSum;acc.shCnt+=d.shCnt;acc.gDistSum+=d.gDistSum;acc.gCnt+=d.gCnt;acc.defDistSum+=(d.defDistSum||0);acc.defDistCnt+=(d.defDistCnt||0);acc.actions+=(d.actions||0);acc.sotCnt+=(d.sotCnt||0);acc.blkCnt+=(d.blkCnt||0);acc.saveCnt+=(d.saveCnt||0);acc.drbAtt+=(d.drbAtt||0);acc.drbOk+=(d.drbOk||0);acc.crAtt+=(d.crAtt||0);acc.crOk+=(d.crOk||0);acc.aerAtt+=(d.aerAtt||0);acc.aerOk+=(d.aerOk||0);acc.opSh+=(d.opSh||0);acc.opBlk+=(d.opBlk||0);acc.rebSh+=(d.rebSh||0);acc.rebG+=(d.rebG||0);acc.xgClip+=(d.xgClip||0);acc.inMatchInj+=(d.inMatchInj||0);if(d.byExact)for(const k of['ST','WING','AMC','WM','MID','FB','DC']){const a=acc.byExact[k],b=d.byExact[k];if(b){a[0]+=b[0];a[1]+=b[1];a[2]+=b[2]}}if(d.ovrTier)for(let i=0;i<4;i++){acc.ovrTier[i][0]+=d.ovrTier[i][0];acc.ovrTier[i][1]+=d.ovrTier[i][1];acc.ovrTier[i][2]+=d.ovrTier[i][2]}if(d.formStats)for(const fk in d.formStats){const s=d.formStats[fk],t=acc.formStats[fk]||(acc.formStats[fk]={m:0,gf:0,ga:0});t.m+=s.m;t.gf+=s.gf;t.ga+=s.ga}for(let i=0;i<3;i++){acc.zones[i]+=d.zones[i];acc.gTime[i]+=d.gTime[i];acc.passDist[i]+=(d.passDist?d.passDist[i]:0);acc.passZAtt[i]+=(d.passZAtt?d.passZAtt[i]:0);acc.passZOk[i]+=(d.passZOk?d.passZOk[i]:0)}}
function render2DDiagHtml(d,mCnt){
  if(!d||!d.shCnt)return'';
  const pc=(v,t)=>t?Math.round(v/t*100)+'%':'0%';
  const gT=Math.max(1,d.gCnt),zT=Math.max(1,d.zones[0]+d.zones[1]+d.zones[2]),sT=Math.max(1,d.shCnt);
  const gTimeT=Math.max(1,d.gTime[0]+d.gTime[1]+d.gTime[2]);
  const pdT=Math.max(1,d.passDist[0]+d.passDist[1]+d.passDist[2]);
  const cRate=k=>d.shByPos[k]?(d.gByPos[k]/d.shByPos[k]*100).toFixed(1)+'%':'-';
  const xRate=k=>d.shByPos[k]?(d.xgByPos[k]/d.shByPos[k]).toFixed(2):'-';
  return`<div class="rbox" style="margin:6px 0 10px"><div style="margin-bottom:4px"><b>2D Engine Diagnostics</b> <small class="mute">(${mCnt} matches · ${(d.actions/mCnt).toFixed(0)} actions/m · Avg shot ${(d.shDistSum/sT).toFixed(1)}m · Avg goal ${d.gCnt?(d.gDistSum/d.gCnt).toFixed(1)+'m':'-'} · Avg defDist@Shot ${d.defDistCnt?(d.defDistSum/d.defDistCnt).toFixed(1)+'m':'-'})</small></div>`
    +`<div class="secgrid" style="margin:4px 0">`
    +`<div class="secbox"><small>Goal Types</small><b style="font-size:13px">In ${pc(d.footIn,gT)} · Out ${pc(d.footOut,gT)}</b><small class="mute">Hd ${pc(d.header,gT)} · FK ${pc(d.fk,gT)} · Pen ${pc(d.pen,gT)}</small></div>`
    +`<div class="secbox"><small>Goals by Position</small><b style="font-size:13px">ST ${pc(d.gByPos.ST,gT)} · Wng ${pc(d.gByPos.WING,gT)}</b><small class="mute">Mid ${pc(d.gByPos.MID,gT)} · Def ${pc(d.gByPos.DEF,gT)}</small></div>`
    +`<div class="secbox"><small>Shots by Position</small><b style="font-size:13px">ST ${pc(d.shByPos.ST,sT)} · Wng ${pc(d.shByPos.WING,sT)}</b><small class="mute">Mid ${pc(d.shByPos.MID,sT)} · Def ${pc(d.shByPos.DEF,sT)}</small></div>`
    +`<div class="secbox"><small>Zones / Goal Timing</small><b style="font-size:13px">${pc(d.zones[0],zT)}/${pc(d.zones[1],zT)}/${pc(d.zones[2],zT)}</b><small class="mute">1-30': ${pc(d.gTime[0],gTimeT)} · 31-60': ${pc(d.gTime[1],gTimeT)} · 61+': ${pc(d.gTime[2],gTimeT)}</small></div>`
    +`</div>`
    +`<div class="secgrid" style="margin:4px 0">`
    +`<div class="secbox"><small>Conv % (xG/Sh) by Pos</small><b style="font-size:12.5px">ST ${cRate('ST')} (${xRate('ST')}) · Wng ${cRate('WING')} (${xRate('WING')})</b><small class="mute">Mid ${cRate('MID')} (${xRate('MID')}) · Def ${cRate('DEF')} (${xRate('DEF')})</small></div>`
    +`<div class="secbox"><small>Shot Outcomes</small><b style="font-size:12.5px">SOT ${pc(d.sotCnt,sT)} · Blk ${pc(d.blkCnt,sT)}</b><small class="mute">Save/SOT ${pc(d.saveCnt,d.sotCnt)} · G/SOT ${pc(d.gCnt,d.sotCnt)}</small></div>`
    +`<div class="secbox"><small>Pass Dist &amp; Zone Acc%</small><b style="font-size:12.5px">S ${pc(d.passDist[0],pdT)} · M ${pc(d.passDist[1],pdT)} · L ${pc(d.passDist[2],pdT)}</b><small class="mute">Acc: Own ${pc(d.passZOk[0],d.passZAtt[0])} · Mid ${pc(d.passZOk[1],d.passZAtt[1])} · Fin ${pc(d.passZOk[2],d.passZAtt[2])}</small></div>`
    +`<div class="secbox"><small>Duels (Win %)</small><b style="font-size:12.5px">Drb ${pc(d.drbOk,d.drbAtt)} · Cr→Sh ${pc(d.crOk,d.crAtt)}</b><small class="mute">Aerial Att Win: ${pc(d.aerOk,d.aerAtt)}</small></div>`
    +`</div>`
    +`<div class="secgrid" style="margin:4px 0">`
    +`<div class="secbox"><small>Open-Play / Rebounds / Health</small><b style="font-size:12.5px">OP Blk ${pc(d.opBlk,d.opSh)} · Reb ${d.rebG}/${d.rebSh}</b><small class="mute">xGClip ${d.xgClip} · MatchInj ${(d.inMatchInj/mCnt).toFixed(2)}/m</small></div>`
    +`<div class="secbox" style="grid-column:span 3"><small>By Exact Position (G% · Sh% · xG/Sh · Conv%)</small><small class="mute" style="display:block;line-height:1.45">${[['ST','ST'],['WING','AML/R'],['AMC','AMC'],['WM','ML/R'],['MID','MC/DM'],['FB','FB/WB'],['DC','DC']].map(([k,lbl])=>{const a=d.byExact[k]||[0,0,0];return`<b>${lbl}:</b> ${pc(a[1],gT)}G/${pc(a[0],sT)}Sh (${a[0]?(a[2]/a[0]).toFixed(2):'-'} · ${a[0]?(a[1]/a[0]*100).toFixed(1)+'%':'-'})`}).join(' &nbsp;|&nbsp; ')}</small></div>`
    +`</div>`
    +`<div class="secgrid" style="margin:4px 0">`
    +`<div class="secbox" style="grid-column:span 2"><small>OVR Tiers (Shots · Goals · xG/Sh · Conv%)</small><small class="mute" style="display:block;line-height:1.45">${['<60','60-67','68-74','75+'].map((lbl,i)=>{const t=d.ovrTier[i]||[0,0,0];return`<b>${lbl}:</b> ${pc(t[1],gT)}G/${pc(t[0],sT)}Sh (${t[0]?(t[2]/t[0]).toFixed(2):'-'} · ${t[0]?(t[1]/t[0]*100).toFixed(1)+'%':'-'})`}).join(' &nbsp;|&nbsp; ')}</small></div>`
    +`<div class="secbox" style="grid-column:span 2"><small>Formations (Team-Games · GF/m · GA/m)</small><small class="mute" style="display:block;line-height:1.45">${Object.entries(d.formStats||{}).sort((a,b)=>b[1].m-a[1].m).map(([fn,fs])=>`<b>${esc(fn)}</b>(${fs.m}): ${(fs.gf/fs.m).toFixed(2)}/${(fs.ga/fs.m).toFixed(2)}`).join(' &nbsp;|&nbsp; ')||'-'}</small></div>`
    +`</div></div>`;
}
function renderShotMapSvg(agg,nameA,nameB){
  if(!agg||!agg.ext)return'';
  const mode=TL.mapMode||'last',list=mode==='goals'?(agg.allGoals||[]):(agg.lastShots||[]);
  const W=600,H=390,sx=x=>(x/100)*W,sy=y=>(y/65)*H;
  const dots=list.map(s=>{
    const cx=sx(s.x),cy=sy(s.y),r=clamp(3.2+s.xg*7,3.2,8.5);
    const col=s.side===0?'#e6b800':'#38bdf8';
    const fill=s.g?(s.side===0?'#1a9e5c':'#d0102f'):'none';
    const stroke=s.g?'#fff':col;
    const tip=`<b>${esc(s.n)}</b> (${esc(s.side===0?nameA:nameB)})<br>${s.m}' · ${esc(s.body)} · xG <b>${s.xg.toFixed(2)}</b><br>${s.g?'<b>GOAL!</b>':s.blocked?'Blocked':s.onTarget?'Saved':'Off target'}${s.asst?`<br>Assist: ${esc(s.asst)}`:''}`;
    return`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${fill}" fill-opacity="${s.g?0.95:0}" stroke="${stroke}" stroke-width="${s.g?1.6:1.4}" data-tip="${esc(tip)}"/>`;
  }).join('');
  return`<div class="rbox" style="margin:10px 0"><div class="row" style="justify-content:space-between;margin-bottom:6px"><b>Shot &amp; Goal Map (100×65)</b><span class="row" style="gap:4px"><button type="button" class="chip" data-tlmap="last" aria-pressed="${mode==='last'}">Last match (${(agg.lastShots||[]).length} shots)</button><button type="button" class="chip" data-tlmap="goals" aria-pressed="${mode==='goals'}">Sampled goals (${(agg.allGoals||[]).length})</button></span></div>`
    +`<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:740px;height:auto;display:block;margin:auto;background:var(--grass);border:2px solid #e6b800;border-radius:4px">`
    +`<rect x="6" y="6" width="${W-12}" height="${H-12}" fill="none" stroke="#ffffff55" stroke-width="1.5"/>`
    +`<line x1="${W/2}" y1="6" x2="${W/2}" y2="${H-6}" stroke="#ffffff55" stroke-width="1.5"/>`
    +`<circle cx="${W/2}" cy="${H/2}" r="48" fill="none" stroke="#ffffff55" stroke-width="1.5"/>`
    +`<rect x="6" y="${sy(12.4)}" width="${sx(16.5)-6}" height="${sy(52.6)-sy(12.4)}" fill="none" stroke="#ffffff55" stroke-width="1.5"/>`
    +`<rect x="${sx(83.5)}" y="${sy(12.4)}" width="${W-6-sx(83.5)}" height="${sy(52.6)-sy(12.4)}" fill="none" stroke="#ffffff55" stroke-width="1.5"/>`
    +`<rect x="6" y="${sy(23.5)}" width="${sx(5.5)-6}" height="${sy(41.5)-sy(23.5)}" fill="none" stroke="#ffffff55" stroke-width="1.2"/>`
    +`<rect x="${sx(94.5)}" y="${sy(23.5)}" width="${W-6-sx(94.5)}" height="${sy(41.5)-sy(23.5)}" fill="none" stroke="#ffffff55" stroke-width="1.2"/>`
    +`<rect x="2" y="${sy(28.8)}" width="4" height="${sy(36.2)-sy(28.8)}" fill="#fff"/>`
    +`<rect x="${W-6}" y="${sy(28.8)}" width="4" height="${sy(36.2)-sy(28.8)}" fill="#fff"/>`
    +dots+`</svg><p class="mute" style="margin:5px 0 0;font-size:12px;text-align:center">${esc(nameA)} attacks → (green fill = goal, yellow ring = shot) &nbsp;|&nbsp; ${esc(nameB)} attacks ← (red fill = goal, blue ring = shot). Hover dots for player, minute &amp; xG.</p></div>`;
}
function tlFmt(v,d=2){return Number.isFinite(v)?v.toFixed(d):'—'}
function tlTargetCheck(agg,N,topPctA,topPctB){
  const ext=agg.ext,diag=agg.diag;
  const per=k=>ext&&ext[k]?((ext[k][0]+ext[k][1])/N):NaN;
  const dp=k=>diag?diag[k]/N:NaN;
  const pc=(a,b)=>b?100*a/b:NaN;
  const between=(v,a,b)=>!Number.isFinite(v)?null:v>=a&&v<=b;
  const rows=[],add=(label,v,target,ok,dec=2,suffix='')=>rows.push([label,tlFmt(v,dec)+suffix,target,ok]);
  const goals=(agg.gA+agg.gB)/N,shots=(agg.shA+agg.shB)/N,xg=(agg.xgA+agg.xgB)/N;
  const sot=diag?dp('sotCnt'):per('sot'),saves=diag?dp('saveCnt'):per('saves');
  const passes=per('passes'),passOk=per('passesOk'),crosses=per('crosses'),tackles=per('tackles'),dribbles=per('dribbles'),dribblesOk=per('dribblesOk');
  add('Goals / match',goals,'2.6–2.8',between(goals,2.6,2.8));
  add('xG / match',xg,'about 1:1 with goals',null);
  add('Shots / match',shots,'20–24',between(shots,20,24),1);
  add('Shots on target',pc(sot,shots),'35–42% of shots',between(pc(sot,shots),35,42),1,'%');
  add('Save / SOT',pc(saves,sot),'65–71% of SOT',between(pc(saves,sot),65,71),1,'%');
  add('Passes / match',passes,'850–1000',between(passes,850,1000),0);
  add('Pass accuracy',pc(passOk,passes),'82–85%',between(pc(passOk,passes),82,85),1,'%');
  add('Crosses / match',crosses,'20–25',between(crosses,20,25),1);
  add('Tackles / match',tackles,'30–36',between(tackles,30,36),1);
  add('Dribbles / match',dribbles,'30–35',between(dribbles,30,35),1);
  add('Dribbles won',pc(dribblesOk,dribbles),'45–55%',between(pc(dribblesOk,dribbles),45,55),1,'%');
  add('Corners / match',per('corners'),'8–11',between(per('corners'),8,11),1);
  add('Fouls / match',(agg.fA+agg.fB)/N,'24–27',between((agg.fA+agg.fB)/N,24,27),1);
  add('Yellows / match',(agg.ycA+agg.ycB)/N,'4.0–4.6',between((agg.ycA+agg.ycB)/N,4.0,4.6),2);
  add('Reds / match',(agg.rcA+agg.rcB)/N,'0.12–0.20',between((agg.rcA+agg.rcB)/N,0.12,0.20),2);
  add('Penalties / match',per('pens'),'0.12–0.18',between(per('pens'),0.12,0.18),2);
  add('Offsides / match',per('offsides'),'3–4',between(per('offsides'),3,4),1);
  if(diag){
    const tg=Math.max(1,agg.gA+agg.gB),foot=100*(diag.footIn+diag.footOut)/tg,head=100*diag.header/tg,pen=100*diag.pen/tg,fk=100*diag.fk/tg;
    add('Foot goals',foot,'68–73%',between(foot,68,73),1,'%');
    add('Header goals',head,'18–22%',between(head,18,22),1,'%');
    add('Penalty goals',pen,'3–6%',between(pen,3,6),1,'%');
    add('Direct FK goals',fk,'2–4%',between(fk,2,4),1,'%');
  }
  const hp=100*(agg.hW||0)/N,dpct=100*agg.d/N,ap=100*(agg.aW||0)/N;
  const neutralVenue=TL.venue==='neutral';
  const hdaOk=neutralVenue?null:(between(hp,45,48)&&between(dpct,24,27)&&between(ap,26,30));
  rows.push(['Home / Draw / Away',neutralVenue?'N/A — neutral venue':`${tlFmt(hp,1)}% / ${tlFmt(dpct,1)}% / ${tlFmt(ap,1)}%`,'45–48 / 24–27 / 26–30',hdaOk]);
  const top=Math.max(topPctA||0,topPctB||0);
  rows.push(['Top scorer share',`${tlFmt(top,1)}%`,'prefer below 60%',top>0?top<=60:null]);
  return`<details open class="rbox" style="margin:8px 0"><summary><b>Realism target check</b> <small class="mute">actual vs target · use 100+ matches for stable comparisons</small></summary><div class="tblScroll" style="max-height:420px;margin-top:6px"><table><thead><tr><th>Metric</th><th>Actual</th><th>Target</th><th>Check</th></tr></thead><tbody>${rows.map(([label,actual,target,ok])=>`<tr><td>${label}</td><td><b>${actual}</b></td><td>${target}</td><td>${ok===true?'<span style="color:#15803d">✓ in range</span>':ok===false?'<span style="color:#b45309">outside</span>':'—'}</td></tr>`).join('')}</tbody></table></div><p class="mute" style="margin:5px 0 0;font-size:12px">Percentages are calculated from the aggregated match stats. Small samples are directional only.</p></details>`;
}
function tlTeamStatsTable(agg,N,nameA,nameB){
  const e=agg.ext;if(!e)return'';
  const v=(k,s)=>e[k]?e[k][s]/N:NaN,pc=(a,b)=>b?100*a/b:NaN;
  const rows=[
    ['Goals',agg.gA/N,agg.gB/N,2,''],['xG',agg.xgA/N,agg.xgB/N,2,''],
    ['Shots',v('shots',0),v('shots',1),1,''],['Shots on target',v('sot',0),v('sot',1),1,''],['Saves',v('saves',0),v('saves',1),1,''],
    ['Passes',v('passes',0),v('passes',1),0,''],['Pass accuracy',pc(e.passesOk[0],e.passes[0]),pc(e.passesOk[1],e.passes[1]),1,'%'],
    ['Crosses',v('crosses',0),v('crosses',1),1,''],['Dribbles',v('dribbles',0),v('dribbles',1),1,''],['Dribbles won',pc(e.dribblesOk[0],e.dribbles[0]),pc(e.dribblesOk[1],e.dribbles[1]),1,'%'],
    ['Tackles',v('tackles',0),v('tackles',1),1,''],['Interceptions',v('interceptions',0),v('interceptions',1),1,''],['Aerials',v('aerials',0),v('aerials',1),1,''],
    ['Corners',v('corners',0),v('corners',1),1,''],['Free kicks',v('freeKicks',0),v('freeKicks',1),1,''],['Penalties',v('pens',0),v('pens',1),2,''],['Offsides',v('offsides',0),v('offsides',1),1,''],['Blocks',v('blocks',0),v('blocks',1),1,'']
  ];
  return`<div class="rbox" style="margin:8px 0"><b>Team stats / match</b><small class="mute"> · ${esc(nameA)} vs ${esc(nameB)}</small><div class="tblScroll" style="max-height:430px;margin-top:6px"><table><thead><tr><th>Metric</th><th>${esc(nameA)}</th><th>${esc(nameB)}</th></tr></thead><tbody>${rows.map(([label,a,b,d,suffix])=>`<tr><td>${label}</td><td><b>${tlFmt(a,d)}${suffix}</b></td><td><b>${tlFmt(b,d)}${suffix}</b></td></tr>`).join('')}</tbody></table></div></div>`;
}
function renderTestResults(){
  const box=$('tlResults');if(!box||!TL)return;
  if(TL.mode==='league'){
    if(!TL.lgLastRes){box.innerHTML='';return}
    const{summary:s,table,players}=TL.lgLastRes,M=s.M,f2=v=>v.toFixed(2),f1=v=>v.toFixed(1),pct=v=>Math.round(v)+'%';
    let cmpHtml='';
    if(TL.lgPrevRes&&TL.lgPrevSnap){
      const ps=TL.lgPrevRes.summary,diffs=tlSimDiffs(TL.lgPrevSnap.sim,TL.lgLastSnap.sim);
      if(TL.lgPrevSnap.dv!==TL.lgLastSnap.dv)diffs.unshift(`Div: L${TL.lgPrevSnap.dv||1} -> L${TL.lgLastSnap.dv||1}`);
      if(TL.lgPrevSnap.ss!==TL.lgLastSnap.ss)diffs.unshift(`Season: ${TL.lgPrevSnap.ss} → ${TL.lgLastSnap.ss}`);
      if(TL.lgPrevSnap.M!==M)diffs.unshift(`Seasons: ${TL.lgPrevSnap.M} → ${M}`);
      cmpHtml=`<div class="tl-cmp"><div class="row" style="justify-content:space-between;margin-bottom:6px"><b>vs Previous League Run</b><small class="mute">${diffs.length?esc(diffs.join(' · ')):'Same settings & season (variance check)'}</small></div>`
        +`<div class="secgrid" style="margin:0">`
        +`<div class="secbox"><small>Goals / Match</small><b>${f2(s.gpm)}</b> ${tlDeltaTag(s.gpm,ps.gpm)}</div>`
        +`<div class="secbox"><small>Shots / Match</small><b>${f2(s.shpm)}</b> ${tlDeltaTag(s.shpm,ps.shpm)}</div>`
        +`<div class="secbox"><small>Champ Pts / GF</small><b>${f1(s.avgChPts)} / ${f1(s.avgChGF)}</b> ${tlDeltaTag(s.avgChGF,ps.avgChGF,1)}</div>`
        +`<div class="secbox"><small>Top Scorer G (%Tm)</small><b>${f1(s.avgTopG)} (${f1(s.avgTopPct)}%)</b> ${tlDeltaTag(s.avgTopG,ps.avgTopG,1)}</div>`
        +`</div></div>`;
    }
    const tab=TL.lgTab||'scorers';
    const minAppsAvg=15;
    let pRows='',pHead='';
    if(tab==='scorers'){
      pHead='<tr><th>#</th><th class="tm">Player</th><th class="tm">Team</th><th>Pos</th><th>OVR</th><th>App</th><th>G</th><th>G/s</th><th>Op/Hd/Pk/FK</th><th>% Team G</th><th>A/s</th><th>Pts</th><th>🏆</th></tr>';
      pRows=players.filter(p=>p.g>0).sort((a,b)=>(b.g/M)-(a.g/M)||b.r-a.r).slice(0,25).map((p,i)=>{const gb=p.gb?`${f1(p.gb.f/M)}/${f1(p.gb.h/M)}/${f1(p.gb.p/M)}/${f1(p.gb.k/M)}`:'-';return`<tr><td>${i+1}</td><td class="tm"><b>${esc(p.n)}</b></td><td class="tm">${esc(p.t)}</td><td>${esc(p.pos)}</td><td>${p.r}</td><td>${f1(p.apps/M)}</td><td><b>${p.g}</b></td><td><b>${f1(p.g/M)}</b></td><td><small>${gb}</small></td><td>${f1(p.gPctSum/M)}%</td><td>${f1(p.a/M)}</td><td>${p.apps?(p.ptsSum/p.apps).toFixed(2):'—'}</td><td><small>${p.boots?`⚽${p.boots}`:''}${p.poty?` 🏆${p.poty}`:''}</small></td></tr>`}).join('');
    }else if(tab==='assists'){
      pHead='<tr><th>#</th><th class="tm">Player</th><th class="tm">Team</th><th>Pos</th><th>OVR</th><th>App</th><th>A</th><th>A/s</th><th>% Team A</th><th>G/s</th><th>G+A/s</th><th>Pts</th></tr>';
      pRows=players.filter(p=>p.a>0).sort((a,b)=>(b.a/M)-(a.a/M)||b.r-a.r).slice(0,25).map((p,i)=>`<tr><td>${i+1}</td><td class="tm"><b>${esc(p.n)}</b></td><td class="tm">${esc(p.t)}</td><td>${esc(p.pos)}</td><td>${p.r}</td><td>${f1(p.apps/M)}</td><td><b>${p.a}</b></td><td><b>${f1(p.a/M)}</b></td><td>${f1((p.aPctSum||0)/M)}%</td><td>${f1(p.g/M)}</td><td>${f1((p.g+p.a)/M)}</td><td>${p.apps?(p.ptsSum/p.apps).toFixed(2):'—'}</td></tr>`).join('');
    }else if(tab==='ratings'){
      pHead='<tr><th>#</th><th class="tm">Player</th><th class="tm">Team</th><th>Pos</th><th>OVR</th><th>App</th><th>Min/s</th><th>G/s</th><th>A/s</th><th>Avg Pts</th><th>MOTM</th><th>🏆</th></tr>';
      pRows=players.filter(p=>(p.apps/M)>=minAppsAvg).sort((a,b)=>(b.ptsSum/b.apps)-(a.ptsSum/a.apps)||b.r-a.r).slice(0,25).map((p,i)=>`<tr><td>${i+1}</td><td class="tm"><b>${esc(p.n)}</b></td><td class="tm">${esc(p.t)}</td><td>${esc(p.pos)}</td><td>${p.r}</td><td>${f1(p.apps/M)}</td><td>${Math.round(p.mins/M)}′</td><td>${f1(p.g/M)}</td><td>${f1(p.a/M)}</td><td><b>${(p.ptsSum/p.apps).toFixed(2)}</b></td><td>${f1(p.motm/M)}</td><td><small>${p.poty?`🏆${p.poty}`:''}${p.gkoty?` 🧤${p.gkoty}`:''}</small></td></tr>`).join('');
    }else{
      pHead='<tr><th>#</th><th class="tm">Goalkeeper</th><th class="tm">Team</th><th>OVR</th><th>App</th><th>CS/s</th><th>GA/s</th><th>Avg Pts</th><th>MOTM</th><th>🧤</th></tr>';
      pRows=players.filter(p=>p.isGK&&(p.apps/M)>=10).sort((a,b)=>(b.ptsSum/b.apps)-(a.ptsSum/a.apps)||b.r-a.r).slice(0,20).map((p,i)=>`<tr><td>${i+1}</td><td class="tm"><b>${esc(p.n)}</b></td><td class="tm">${esc(p.t)}</td><td>${p.r}</td><td>${f1(p.apps/M)}</td><td>${f1(p.cs/M)}</td><td>${f1(p.ga/M)}</td><td><b>${(p.ptsSum/p.apps).toFixed(2)}</b></td><td>${f1(p.motm/M)}</td><td>${p.gkoty?`🧤${p.gkoty}`:''}</td></tr>`).join('');
    }
    const tblRows=table.map((t,i)=>`<tr><td>${i+1}</td><td class="tm"><b>${esc(t.name)}</b></td><td class="tm"><small>${esc(t.coachN)} (${t.coachR})</small></td><td>${t.xiAvg.toFixed(1)}</td><td><b>${t.titles}</b></td><td>${t.top4}</td><td>${t.rel}</td><td>${f1(t.posSum/M)}</td><td>${f1(t.W/M)}-${f1(t.D/M)}-${f1(t.L/M)}</td><td>${f1(t.GF/M)}</td><td>${f1(t.GA/M)}</td><td>${f1((t.GF-t.GA)/M)}</td><td><b>${f1(t.Pts/M)}</b></td></tr>`).join('');
    box.innerHTML=`<section class="card" style="margin-top:16px"><div class="row" style="justify-content:space-between;margin-bottom:8px"><h2 style="margin:0">League Simulation Results — ${esc(s.ss)} (${s.dv===2?'2nd League':'1st League'}, ${M} season${M>1?'s':''}, ${s.m} matches)</h2><button type="button" class="go" data-tlrun="1">Run League Again</button></div>`
      +cmpHtml
      +`<div class="secgrid"><div class="secbox"><small>Goals / Match (vs xG)</small><b>${f2(s.gpm)} <small>(${f2(s.xgpm)} xG)</small></b></div><div class="secbox"><small>Shots / Match</small><b>${f2(s.shpm)}</b></div><div class="secbox"><small>H / D / A %</small><b>${pct(s.hPct)} / ${pct(s.dPct)} / ${pct(s.aPct)}</b><small class="mute">PPM: ${f2(s.hPPM)} / ${f2(s.aPPM)}</small></div><div class="secbox"><small>Top Scorer Avg</small><b>${f1(s.avgTopG)} G <small>(${f1(s.avgTopPct)}% tm)</small></b></div></div>`
      +``+(s.ext?`<div class="secgrid" style="margin:6px 0"><div class="secbox"><small>Passes / Team / Match</small><b>${(s.ext.passes/(s.m*2)).toFixed(0)} <small>(${Math.round(s.ext.passesOk/Math.max(1,s.ext.passes)*100)}%)</small></b></div><div class="secbox"><small>Crosses / Dribbles (Tm/m)</small><b>${(s.ext.crosses/(s.m*2)).toFixed(1)} · ${(s.ext.dribbles/(s.m*2)).toFixed(1)}</b></div><div class="secbox"><small>Tackles + Int (Tm/m)</small><b>${((s.ext.tackles+s.ext.interceptions)/(s.m*2)).toFixed(1)}</b><small class="mute">Aerials: ${(s.ext.aerials/(s.m*2)).toFixed(1)}</small></div><div class="secbox"><small>Cor · FK · Pen · Off (m)</small><b>${(s.ext.corners/s.m).toFixed(1)} · ${(s.ext.freeKicks/s.m).toFixed(1)} · ${(s.ext.pens/s.m).toFixed(2)} · ${(s.ext.offsides/s.m).toFixed(1)}</b></div></div>`+render2DDiagHtml(s.diag,s.m):'')+`<p class="mute" style="margin:4px 0 10px"><b>Fouls, Cards &amp; Injuries / match:</b> ${f2(s.fpm||0)}F (${s.ycpm?((s.fpm||0)/s.ycpm).toFixed(1):'-'} F/Y) - ${f2(s.ycpm)}Y · ${f2(s.rcpm)}R · ${f2(s.injpm)} Inj &nbsp;|&nbsp; <b>Clean sheets:</b> ${pct(s.csPct)} · <b>0-0:</b> ${pct(s.z0Pct)} · <b>4+G:</b> ${pct(s.hi4Pct)} &nbsp;|&nbsp; <b>Avg Champion:</b> ${f1(s.avgChPts)} pts, ${f1(s.avgChGF)} GF</p>`
      +`<div class="stackGrid"><div class="card"><h3>${M>1?'Averaged ':''}League Table</h3><div class="tblScroll"><table><thead><tr><th>#</th><th class="tm">Team</th><th class="tm">Coach</th><th>XI</th><th>🏆</th><th>Top4</th><th>Rel</th><th>Pos</th><th>W-D-L</th><th>GF</th><th>GA</th><th>GD</th><th>Pts</th></tr></thead><tbody>${tblRows}</tbody></table></div></div>`
      +`<div class="card"><div class="row" style="justify-content:space-between;margin-bottom:8px"><h3 style="margin:0">Leaders (${M>1?'per season avg':'season'})</h3><div class="row" style="gap:4px"><button type="button" class="chip" data-tllgtab="scorers" aria-pressed="${tab==='scorers'}">Goals</button><button type="button" class="chip" data-tllgtab="assists" aria-pressed="${tab==='assists'}">Assists</button><button type="button" class="chip" data-tllgtab="ratings" aria-pressed="${tab==='ratings'}">Avg Pts</button><button type="button" class="chip" data-tllgtab="gks" aria-pressed="${tab==='gks'}">GKs</button></div></div><div class="tblScroll"><table><thead>${pHead}</thead><tbody>${pRows}</tbody></table></div></div></div></section>`;
    return;
  }
  if(!TL.lastRes){box.innerHTML='';return}
  const{agg,playersA,playersB,nameA,nameB,topPctA,topPctB}=TL.lastRes,N=agg.N,f2=v=>v.toFixed(2),pct=v=>Math.round(v/N*100)+'%';
  let cmpHtml='';
  if(TL.prevRes&&TL.prevSnap){
    const pAgg=TL.prevRes.agg,pN=pAgg.N,diffs=tlSimDiffs(TL.prevSnap.sim,TL.lastSnap.sim);
    if(TL.prevSnap.venue!==TL.lastSnap.venue)diffs.unshift(`Venue: ${TL.prevSnap.venue} → ${TL.lastSnap.venue}`);
    if(TL.prevSnap.derby!==TL.lastSnap.derby)diffs.unshift(`Derby: ${TL.prevSnap.derby||'Normal'} → ${TL.lastSnap.derby||'Normal'}`);
    if(TL.prevSnap.nameA!==nameA||TL.prevSnap.xiAvgA!==TL.lastSnap.xiAvgA)diffs.unshift(`Team A changed`);
    if(TL.prevSnap.nameB!==nameB||TL.prevSnap.xiAvgB!==TL.lastSnap.xiAvgB)diffs.unshift(`Team B changed`);
    cmpHtml=`<div class="tl-cmp"><div class="row" style="justify-content:space-between;margin-bottom:6px"><b>vs Previous Match Run (${pN}m)</b><small class="mute">${diffs.length?esc(diffs.join(' · ')):'Same settings & teams (variance check)'}</small></div>`
      +`<div class="secgrid" style="margin:0">`
      +`<div class="secbox"><small>Win A / Draw / Win B</small><b>${pct(agg.wA)} / ${pct(agg.d)} / ${pct(agg.wB)}</b><small>${tlDeltaTag(agg.wA/N*100,pAgg.wA/pN*100,1,'%')} A</small></div>`
      +`<div class="secbox"><small>Goals / Match</small><b>${f2(agg.gA/N)} — ${f2(agg.gB/N)}</b><small>${tlDeltaTag(agg.gA/N,pAgg.gA/pN)} / ${tlDeltaTag(agg.gB/N,pAgg.gB/pN)}</small></div>`
      +`<div class="secbox"><small>Avg Shots (Total)</small><b>${f2((agg.shA+agg.shB)/N)}</b><small>${tlDeltaTag((agg.shA+agg.shB)/N,(pAgg.shA+pAgg.shB)/pN)}</small></div>`
      +`<div class="secbox"><small>Top Scorer % of Goals</small><b>${Math.round(topPctA)}% / ${Math.round(topPctB)}%</b><small>${tlDeltaTag(topPctA,TL.prevRes.topPctA||0,1,'%')} A</small></div>`
      +`</div></div>`;
  }
  const topScores=[...agg.scores.entries()].sort((a,b)=>b[1]-a[1]).slice(0,8).map(([sc,cnt])=>`<span class="chip">${sc} (${cnt}, ${pct(cnt)})</span>`).join(' ');
  const sortMode=TL.resSort||'g';
  const sorter=(x,y)=>{
    if(sortMode==='a')return y.a-x.a||y.g-x.g||y.r-x.r;
    if(sortMode==='ga')return (y.g+y.a)-(x.g+x.a)||y.g-x.g||y.r-x.r;
    if(sortMode==='pts')return (y.apps?y.ptsSum/y.apps:0)-(x.apps?x.ptsSum/x.apps:0)||y.g-x.g;
    return y.g-x.g||y.a-x.a||y.r-x.r;
  };
  const mkTbl=(list,totG,title)=>`<div class="card"><h3>${esc(title)} <small class="mute">(${totG} team goals · ${f2(totG/N)}/m)</small></h3><div class="wide"><table><tr><th class="tm">Player</th><th>Pos</th><th>OVR</th><th>App (St)</th><th>Min/m</th><th>G (%Tm)</th><th>A</th><th>G+A</th><th>Pts</th><th>MOTM</th><th>Y/R</th>${agg.ext?'<th>Pass%</th><th>Cro/Drb/Tck</th>':''}</tr>`
    +list.slice().sort(sorter).map(p=>{
      const gPct=totG?Math.round(p.g/totG*100):0,avgPts=p.apps?(p.ptsSum/p.apps).toFixed(2):'—',mpm=Math.round(p.mins/N);
      return`<tr><td class="tm"><b>${esc(p.n)}</b>${p.isSt?'':' <small class="mute">(Sub)</small>'}</td><td>${esc(p.pos)}</td><td>${p.r}</td><td>${p.apps} <small>(${p.starts})</small></td><td>${mpm}′</td><td><b>${p.g}</b> <small>(${f2(p.g/N)} · ${gPct}%)</small></td><td><b>${p.a}</b> <small>(${f2(p.a/N)})</small></td><td>${p.g+p.a}</td><td><b>${avgPts}</b></td><td>${p.motm}</td><td><small>${p.yc}/${p.rc}</small></td>${agg.ext?(p.p2d?`<td>${p.p2d.p?Math.round(p.p2d.po/p.p2d.p*100)+'%':'-'} <small>(${(p.p2d.p/N).toFixed(0)})</small></td><td><small>${(p.p2d.cr/N).toFixed(1)}/${(p.p2d.dr/N).toFixed(1)}/${((p.p2d.tk+p.p2d.in)/N).toFixed(1)}</small></td>`:'<td>-</td><td>-</td>'):''}</tr>`;
    }).join('')+'</table></div></div>';
  box.innerHTML=`<section class="card" style="margin-top:16px"><div class="row" style="justify-content:space-between;margin-bottom:8px"><h2 style="margin:0">Simulation Results (${N} matches)</h2><div class="row"><button type="button" class="go" data-tlrun="1">Run Again (${N})</button><small class="mute">Sort:</small><button type="button" class="chip" data-tlsort="g" aria-pressed="${sortMode==='g'}">Goals</button><button type="button" class="chip" data-tlsort="a" aria-pressed="${sortMode==='a'}">Assists</button><button type="button" class="chip" data-tlsort="ga" aria-pressed="${sortMode==='ga'}">G+A</button><button type="button" class="chip" data-tlsort="pts" aria-pressed="${sortMode==='pts'}">Avg Pts</button></div></div>`
    +cmpHtml
    +`<div class="secgrid">`
    +`<div class="secbox"><small>${esc(nameA)} Wins</small><b>${agg.wA} <small>(${pct(agg.wA)})</small></b></div>`
    +`<div class="secbox"><small>Draws</small><b>${agg.d} <small>(${pct(agg.d)})</small></b></div>`
    +`<div class="secbox"><small>${esc(nameB)} Wins</small><b>${agg.wB} <small>(${pct(agg.wB)})</small></b></div>`
    +`<div class="secbox"><small>Goals / Match (Total)</small><b>${f2(agg.gA/N)} — ${f2(agg.gB/N)}</b><small class="mute">${agg.gA} — ${agg.gB}</small></div>`
    +`</div>`
    +`<div class="secgrid">`
    +`<div class="secbox"><small>Avg xG</small><b>${f2(agg.xgA/N)} — ${f2(agg.xgB/N)}</b></div>`
    +`<div class="secbox"><small>Avg Possession</small><b>${Math.round(agg.pA/N*100)}% — ${Math.round(agg.pB/N*100)}%</b></div>`
    +`<div class="secbox"><small>Avg Shots</small><b>${f2(agg.shA/N)} — ${f2(agg.shB/N)}</b></div>`
    +`<div class="secbox"><small>Clean Sheets</small><b>${agg.csA} — ${agg.csB}</b><small class="mute">0-0: ${agg.z0} · 4+G: ${agg.hi4}</small></div>`
    +`</div>`
    +`<p class="mute" style="margin:6px 0"><b>Fouls, Cards &amp; Injuries (Avg/m):</b> ${esc(nameA)} ${f2(agg.fA/N)}F ${f2(agg.ycA/N)}Y ${f2(agg.rcA/N)}R ${f2(agg.injA/N)}Inj &nbsp;|&nbsp; ${esc(nameB)} ${f2(agg.fB/N)}F ${f2(agg.ycB/N)}Y ${f2(agg.rcB/N)}R ${f2(agg.injB/N)}Inj &nbsp;·&nbsp; <b>Highest scoring:</b> ${agg.hiLbl} · <b>Best A/B wins:</b> ${agg.bigLblA||'—'} / ${agg.bigLblB||'—'}</p>`
    +tlTargetCheck(agg,N,topPctA,topPctB)+tlTeamStatsTable(agg,N,nameA,nameB)
    +(agg.ext?`<div class="secgrid" style="margin:6px 0"><div class="secbox"><small>Passes / m (Completion)</small><b>${(agg.ext.passes[0]/N).toFixed(0)} (${Math.round(agg.ext.passesOk[0]/Math.max(1,agg.ext.passes[0])*100)}%) — ${(agg.ext.passes[1]/N).toFixed(0)} (${Math.round(agg.ext.passesOk[1]/Math.max(1,agg.ext.passes[1])*100)}%)</b></div><div class="secbox"><small>Crosses / Dribbles (m)</small><b>${(agg.ext.crosses[0]/N).toFixed(1)}/${(agg.ext.dribbles[0]/N).toFixed(1)} — ${(agg.ext.crosses[1]/N).toFixed(1)}/${(agg.ext.dribbles[1]/N).toFixed(1)}</b></div><div class="secbox"><small>Tackles + Int / Aerials (m)</small><b>${((agg.ext.tackles[0]+agg.ext.interceptions[0])/N).toFixed(1)}/${(agg.ext.aerials[0]/N).toFixed(1)} — ${((agg.ext.tackles[1]+agg.ext.interceptions[1])/N).toFixed(1)}/${(agg.ext.aerials[1]/N).toFixed(1)}</b></div><div class="secbox"><small>Corners · FKs · Offsides (m)</small><b>${(agg.ext.corners[0]/N).toFixed(1)}·${(agg.ext.freeKicks[0]/N).toFixed(1)}·${(agg.ext.offsides[0]/N).toFixed(1)} — ${(agg.ext.corners[1]/N).toFixed(1)}·${(agg.ext.freeKicks[1]/N).toFixed(1)}·${(agg.ext.offsides[1]/N).toFixed(1)}</b></div></div>`+render2DDiagHtml(agg.diag,N)+renderShotMapSvg(agg,nameA,nameB):'')
    +`<div class="row" style="margin:6px 0 12px"><small class="mute"><b>Top scorelines:</b></small> ${topScores}</div>`
    +`<div class="cols colsWide">${mkTbl(playersA,agg.gA,nameA)}${mkTbl(playersB,agg.gB,nameB)}</div></section>`;
}
function tlPoolHtml(){
  const pool=typeof window!=='undefined'?window.SLPool:null;
  if(!pool)return'<div class="rbox" style="margin-top:10px"><b>Simulation speed diagnostics</b><p class="mute" style="margin:4px 0 0">Web Worker pool is not loaded. Test Lab simulations run on the main thread.</p></div>';
  const s=pool.stats||{},avg=(v,n)=>n?`${(v/n).toFixed(0)} ms`:'—';
  return`<div class="rbox" style="margin-top:10px"><div class="row" style="justify-content:space-between;margin-bottom:6px"><b>Simulation speed diagnostics</b><button type="button" class="chip" data-tlpoolrefresh="1">Refresh</button></div>
    <div class="secgrid"><div class="secbox"><small>Worker status</small><b>${pool.ready?`${pool.size} ready`:'not ready'}</b><small class="mute">${s.disabled?'disabled / fallback':pool.ready?'idle · '+ (s.pending||0)+' pending':'initializing'}</small></div><div class="secbox"><small>Worker matches</small><b>${s.workerHits||0}</b><small class="mute">avg ${avg(s.workerMs,s.workerHits)}</small></div><div class="secbox"><small>Main-thread fallbacks</small><b>${s.mainFallbacks||0}</b><small class="mute">avg ${avg(s.mainMs,s.mainFallbacks)}</small></div><div class="secbox"><small>Worker errors</small><b>${s.workerErrors||0}</b><small class="mute">init failures ${s.initFailures||0}</small></div></div>
    ${s.lastError?`<p class="mute" style="font-size:12px;overflow-wrap:anywhere"><b>Last worker error:</b> ${esc(s.lastError)}</p>`:''}
    <p class="mute" style="margin:5px 0 0;font-size:12px">League/Cup async simulations use this pool. Test Lab match batches run locally so sandbox teams and settings stay isolated.</p></div>`;
}
function initTestLab(){
  if(TL)return;
  TL={mode:'match',engine:'cm2d',mapMode:'last',A:tlMakeGeneric('Team A','4-3-3',65),B:tlMakeGeneric('Team B','4-3-3',65),venue:'neutral',derby:'',runs:100,resSort:'g',lastRes:null,lastSnap:null,prevRes:null,prevSnap:null,lgSeason:leagueSeason,lgDiv:1,lgRuns:1,lgTab:'scorers',lgLastRes:null,lgLastSnap:null,lgPrevRes:null,lgPrevSnap:null,msg:''};
  testSim={...SIM};
}
function renderTestLab(){
  initTestLab();
  const presets=tlPresets(),pOpts='<option value="">Load club from DB...</option>'+presets.map(x=>`<option value="${esc(x.s+'|'+x.t)}">[${esc(x.s)}] ${esc(x.t)} (${x.cnt})</option>`).join('');
  const renderCard=(side)=>{
    const tm=TL[side],other=side==='A'?'B':'A',sl=parse(tm.form);
    const benchOpts='<option value="">Swap...</option>'+tm.bench.map((b,bi)=>`<option value="${bi}">${esc(b.n)} (${b.p.join('/')}, ${b.r})</option>`).join('');
    const stRows=tm.starters.map((p,idx)=>{
      const slotPos=sl[idx].pos,oop=!p.p.includes(slotPos);
      return`<div class="tl-row"><b>${slotPos}${oop?'<span class="tag oop" title="Out of position -25%">!</span>':''}</b><input data-tled="${side}|s|${idx}|n" value="${esc(p.n)}" aria-label="Name"><input data-tled="${side}|s|${idx}|p" value="${esc(p.p.join('/'))}" aria-label="Positions"><input type="number" min="1" max="99" data-tled="${side}|s|${idx}|r" value="${p.r}" aria-label="OVR"><input type="number" min="-5" max="5" step="0.5" data-tled="${side}|s|${idx}|form" value="${p.form||0}" aria-label="Form"><input type="number" min="15" max="45" data-tled="${side}|s|${idx}|age" value="${p.age||25}" aria-label="Age"><select data-tlswap="${side}|${idx}" ${tm.bench.length?'':'disabled'}>${benchOpts}</select></div>`;
    }).join('');
    const bRows=tm.bench.map((p,idx)=>`<div class="tl-brow"><input data-tled="${side}|b|${idx}|n" value="${esc(p.n)}"><input data-tled="${side}|b|${idx}|p" value="${esc(p.p.join('/'))}"><input type="number" min="1" max="99" data-tled="${side}|b|${idx}|r" value="${p.r}"><input type="number" min="-5" max="5" step="0.5" data-tled="${side}|b|${idx}|form" value="${p.form||0}"><input type="number" min="15" max="45" data-tled="${side}|b|${idx}|age" value="${p.age||25}"><button type="button" data-tlrmb="${side}|${idx}" title="Remove sub">×</button></div>`).join('')||'<p class="mute" style="margin:4px 0">No bench subs.</p>';
    return`<section class="card"><div class="row" style="justify-content:space-between;margin-bottom:8px"><h2 style="margin:0">Team ${side}</h2><div class="row" style="gap:4px"><button type="button" class="chip" data-tlgen="${side}">Reset Generic</button><button type="button" class="chip" data-tlcopy="${side}|${other}">Copy → ${other}</button></div></div>`
      +`<div class="row" style="margin-bottom:8px"><select data-tlpre="${side}" style="flex:1;min-width:150px">${pOpts}</select><button type="button" data-tlload="${side}">Load</button></div>`
      +`<div class="row" style="margin-bottom:8px"><label>Name <input data-tlmeta="${side}|name" value="${esc(tm.name)}" style="width:120px"></label><label>Form <select data-tlform="${side}">${Object.keys(F).map(f=>`<option${f===tm.form?' selected':''}>${f}</option>`).join('')}</select></label><label>Coach <input type="number" min="1" max="99" data-tlmeta="${side}|coachR" value="${tm.coachR}" style="width:62px"></label><label>Mom <input type="number" min="-10" max="10" step="0.5" data-tlmeta="${side}|momentum" value="${tm.momentum||0}" style="width:64px"></label></div>`
      +`<div class="row" style="margin-bottom:8px"><button type="button" class="chip" data-tlovr="${side}|1">All OVR +1</button><button type="button" class="chip" data-tlovr="${side}|-1">All OVR -1</button><button type="button" class="chip" data-tlzform="${side}">Zero Form &amp; Mom</button></div>`
      +`<div class="rbox" style="margin-bottom:8px"><div class="tl-row" style="font-weight:600;color:var(--mute)"><span>Slot</span><span>Player</span><span>Pos</span><span>OVR</span><span>Form</span><span>Age</span><span>Swap</span></div>${stRows}</div>`
      +`<div class="rbox" style="margin-bottom:0"><div class="row" style="justify-content:space-between;margin-bottom:4px"><b>Bench / Subs (${tm.bench.length})</b><button type="button" class="chip" data-tladdb="${side}">+ Add Sub</button></div><div class="tl-brow" style="font-weight:600;color:var(--mute)"><span>Player</span><span>Pos</span><span>OVR</span><span>Form</span><span>Age</span><span></span></div>${bRows}</div></section>`;
  };
  const dirty=isTestSimDirty(),isLg=TL.mode==='league';
  const cmKeys=CM_LIVE_FIELDS.map(f=>f[0]);
  const liveCoreKeys=['homeAdv','crowdHomeScale','leagueMomScale','matchMomScale','formUnderdogMul','outfieldPtsOvr','gkPtsOvr','foulBase','foulYellowRate','foulRedRate','derbySmallMult','derbyBigMult'];
  const legacyKeys=['chances','dynamicShots','midExp','xgFactor','xgExp','defFloor','defGkBlend','coachScale','scorerOvrExp','assistChance','freshSubBoost'];
  const otherKeys=['coachWin','coachLoss','coachMargin','coachCap','startBudgetOverride'];
  const fieldMap=new Map(SIM_FIELDS.map(f=>[f[0],f]));
  const mkFieldBox=k=>{const f=fieldMap.get(k);if(!f)return'';const[,lab,mn,mx,st,desc]=f;return`<div><label>${lab} <input data-tlsim="${k}" type="number" min="${mn}" max="${mx}" step="${st}" value="${testSim[k]}"></label><small class="mute">${desc}</small></div>`};
  const posRoles=[['ST (Striker)','swST','awST'],['Wingers (AML/AMR)','swWing','awWing'],['Attacking Mid (AMC)','swAMC','awAMC'],['Wide Mid (ML/MR)','swWideMid','awWideMid'],['Central Mid (MC)','swMC','awMC'],['Defensive Mid (DM)','swDM','awDM'],['Wingbacks (WBL/WBR)','swWB','awWB'],['Fullbacks (DL/DR)','swFB','awFB'],['Center-backs (DC)','swDC','awDC']];
  const posHtml=`<div class="tl-poscard"><h4>Legacy Poisson Position Weights <small class="mute">(saved for compatibility; CM uses the live shot-role controls above)</small></h4><div class="tl-posrow" style="font-weight:600;color:var(--mute)"><span>Position</span><span>Goal W</span><span>Assist W</span></div>`+posRoles.map(([lbl,sk,ak])=>{const sf=fieldMap.get(sk),af=fieldMap.get(ak);return`<div class="tl-posrow"><span>${lbl}</span><input data-tlsim="${sk}" type="number" min="${sf[2]}" max="${sf[3]}" step="${sf[4]}" value="${testSim[sk]}"><input data-tlsim="${ak}" type="number" min="${af[2]}" max="${af[3]}" step="${af[4]}" value="${testSim[ak]}"></div>`}).join('')+`</div>`;
  const ssList=allSeasons();if(!ssList.includes(TL.lgSeason))TL.lgSeason=ssList[0]||leagueSeason;
  const topHtml=isLg
    ?`<div class="row" style="margin-bottom:6px"><label>Season <select id="tlLgSeason">${ssList.map(s=>`<option value="${esc(s)}"${s===TL.lgSeason?' selected':''}>${esc(s)}</option>`).join('')}</select></label><label>Division <select id="tlLgDiv"><option value="1"${TL.lgDiv===2?'':' selected'}>1st League</option><option value="2"${TL.lgDiv===2?' selected':''}>2nd League</option></select></label><label>Seasons to simulate <input id="tlLgRuns" type="number" min="1" max="100" value="${TL.lgRuns}" style="width:72px"></label><button type="button" class="chip" data-tllgruns="1">1</button><button type="button" class="chip" data-tllgruns="3">3</button><button type="button" class="chip" data-tllgruns="5">5</button><button type="button" class="chip" data-tllgruns="10">10</button><button type="button" class="chip" data-tllgruns="50">50</button><button type="button" class="chip" data-tllgruns="100">100</button><button type="button" class="go" data-tlrun="1">Run League Simulation</button></div><p class="mute" style="margin:4px 0 0;font-size:13px">Runs full Süper Lig seasons using real squads, coaches, derbies, player form, league momentum, cards &amp; injuries — <b>no transfers</b>, <b>no manager sackings</b>, and <b>no permanent player/DB changes</b>.</p>`
    :`<div class="row" style="margin-bottom:8px"><label>Matches <input id="tlRuns" type="number" min="1" max="2000" value="${TL.runs}" style="width:80px"></label><button type="button" class="chip" data-tlruns="1">1</button><button type="button" class="chip" data-tlruns="10">10</button><button type="button" class="chip" data-tlruns="100">100</button><button type="button" class="chip" data-tlruns="500">500</button><label>Venue <select id="tlVenue"><option value="neutral"${TL.venue==='neutral'?' selected':''}>Neutral ground</option><option value="A"${TL.venue==='A'?' selected':''}>Team A Home</option><option value="B"${TL.venue==='B'?' selected':''}>Team B Home</option></select></label><label>Match <select id="tlDerby"><option value=""${!TL.derby?' selected':''}>Normal</option><option value="small"${TL.derby==='small'?' selected':''}>Small derby</option><option value="big"${TL.derby==='big'?' selected':''}>Big derby</option></select></label><button type="button" id="tlRunBtn" class="go">Run Simulation</button></div><div id="tlPreview"></div>`;
  $('test').innerHTML=
    `<section class="card" style="margin-bottom:16px"><div class="row" style="justify-content:space-between;margin-bottom:8px"><div class="row"><h2 style="margin:0">Test Lab</h2><button type="button" class="chip" data-tlmode="match" aria-pressed="${!isLg}">1 · 2-Team Match Sim</button><button type="button" class="chip" data-tlmode="league" aria-pressed="${isLg}">2 · Full League Sim</button> <span class="chip" style="pointer-events:none">Single Engine: CM 03/04 2D</span></div><span id="tlSimBadge" class="badge ${dirty?'warn':'ok'}">${dirty?'Sandbox modified (unsaved)':'Matches Last Saved Settings'}</span></div>${topHtml}</section>`
    +(isLg?'':`<div class="cols" style="margin-bottom:16px">${renderCard('A')}${renderCard('B')}</div>`)
    +`<section class="card" style="margin-bottom:16px"><div class="row" style="justify-content:space-between;margin-bottom:8px"><div><h2 style="margin:0">Simulation Settings Sandbox</h2><small class="mute">Tweak numbers freely and run simulations to compare. Only <b>Save as Game Settings</b> writes to <b>${hasServer?'sl-data.js':'browser storage'}</b> and the normal game.</small></div><div class="row"><button type="button" class="go" data-tlrun="1">${isLg?'Run League Sim':'Run Match Sim'}</button><button type="button" id="tlRevertBtn">Revert to Last Saved</button><button type="button" id="tlDefaultsBtn">Load Built-in Defaults</button><button type="button" id="tlSaveBtn" class="go">Save as Game Settings</button></div></div>`
    +(TL.msg?`<p class="mute" style="margin:0 0 8px"><b>${esc(TL.msg)}</b></p>`:'')
    +`<details open><summary>Live CM 2D match controls <small class="mute">(read by simulateCM2D; defaults preserve current behaviour)</small></summary><div class="tl-simgrid">${cmKeys.map(mkFieldBox).join('')}</div></details>`
    +`<details open><summary>Shared match factors, cards &amp; ratings</summary><div id="tlSimGrid" class="tl-simgrid">${liveCoreKeys.map(mkFieldBox).join('')}</div></details>`
    +`<details><summary>Legacy Poisson / season settings <small class="mute">(not live CM match controls)</small></summary><p class="mute" style="font-size:12px">These old saved fields do not drive simulateCM2D. Use the live CM controls above for realism tests; coach/season fields below still affect career bookkeeping.</p><div class="tl-simgrid">${legacyKeys.map(mkFieldBox).join('')}</div>${posHtml}<div class="tl-simgrid">${otherKeys.map(mkFieldBox).join('')}</div></details>`
    +`<details><summary>Sandbox settings JSON (copy for your own comparisons)</summary><pre style="white-space:pre-wrap;max-height:260px;overflow:auto;font-size:11px">${esc(JSON.stringify(testSim,null,2))}</pre></details>`
    +tlPoolHtml()+'</section>'
    +`<div id="tlResults"></div>`;
  tlUpdatePreviewBar();
  renderTestResults();
}
$('test').onclick=e=>{
  if(!TL)return;
  const md=e.target.closest('[data-tlmode]');if(md){TL.mode=md.dataset.tlmode;renderTestLab();return}
  const pr=e.target.closest('[data-tlpoolrefresh]');if(pr){if(window.SLPool)Promise.resolve(window.SLPool.init()).then(()=>renderTestLab(),()=>renderTestLab());return}
  const eng=e.target.closest('[data-tleng]');if(eng){TL.engine=eng.dataset.tleng;TL.lastRes=null;TL.prevRes=null;TL.lgLastRes=null;TL.lgPrevRes=null;renderTestLab();return}
  const mp=e.target.closest('[data-tlmap]');if(mp){TL.mapMode=mp.dataset.tlmap;renderTestResults();return}
  const lt=e.target.closest('[data-tllgtab]');if(lt){TL.lgTab=lt.dataset.tllgtab;renderTestResults();return}
  const lr=e.target.closest('[data-tllgruns]');if(lr){TL.lgRuns=+lr.dataset.tllgruns;$('tlLgRuns').value=TL.lgRuns;return}
  const rn=e.target.closest('[data-tlruns]');if(rn){TL.runs=+rn.dataset.tlruns;$('tlRuns').value=TL.runs;return}
  if(e.target.id==='tlRunBtn'||e.target.closest('[data-tlrun]')){
    if(TL.mode==='league'){if($('tlLgRuns'))TL.lgRuns=+$('tlLgRuns').value||1;runLeagueTestSimulation()}
    else{if($('tlRuns'))TL.runs=+$('tlRuns').value||100;runTestSimulation()}
    return;
  }
  const st=e.target.closest('[data-tlsort]');if(st){TL.resSort=st.dataset.tlsort;renderTestResults();return}
  const gn=e.target.closest('[data-tlgen]');if(gn){const s=gn.dataset.tlgen;TL[s]=tlMakeGeneric(`Team ${s}`,'4-3-3',65);renderTestLab();return}
  const cp=e.target.closest('[data-tlcopy]');if(cp){const[from,to]=cp.dataset.tlcopy.split('|'),src=TL[from];TL[to]={...src,name:src.name===`Team ${from}`?`Team ${to}`:src.name+' (Copy)',starters:src.starters.map(p=>({...p,_tlId:nextTlId(),p:[...p.p]})),bench:src.bench.map(p=>({...p,_tlId:nextTlId(),p:[...p.p]}))};renderTestLab();return}
  const ld=e.target.closest('[data-tlload]');if(ld){const s=ld.dataset.tlload,sel=$('test').querySelector(`[data-tlpre="${s}"]`);if(sel&&sel.value){const[sn,tn]=sel.value.split('|');tlLoadPreset(s,sn,tn);renderTestLab()}return}
  const ov=e.target.closest('[data-tlovr]');if(ov){const[s,dStr]=ov.dataset.tlovr.split('|'),d=+dStr;for(const p of[...TL[s].starters,...TL[s].bench])p.r=clamp(p.r+d,1,99);renderTestLab();return}
  const zf=e.target.closest('[data-tlzform]');if(zf){const s=zf.dataset.tlzform;TL[s].momentum=0;for(const p of[...TL[s].starters,...TL[s].bench])p.form=0;renderTestLab();return}
  const ab=e.target.closest('[data-tladdb]');if(ab){const s=ab.dataset.tladdb;TL[s].bench.push({_tlId:nextTlId(),n:`${TL[s].name} Sub ${TL[s].bench.length+1}`,p:['MC'],r:65,age:25,form:0});renderTestLab();return}
  const rb=e.target.closest('[data-tlrmb]');if(rb){const[s,idx]=rb.dataset.tlrmb.split('|');TL[s].bench.splice(+idx,1);renderTestLab();return}
  if(e.target.id==='tlRevertBtn'){testSim={...SIM};TL.msg='Reverted sandbox to Last Saved Game Settings.';renderTestLab();return}
  if(e.target.id==='tlDefaultsBtn'){testSim={...SIM_DEF};TL.msg='Loaded built-in factory defaults into sandbox (click Save as Game Settings to keep them).';renderTestLab();return}
  if(e.target.id==='tlSaveBtn'){
    for(const[k,,mn,mx]of SIM_FIELDS)if(testSim[k]!==undefined&&+testSim[k]===+testSim[k])testSim[k]=clamp(+testSim[k],mn,mx);
    SIM={...SIM,...testSim};saveSim();renderSimInputs();
    TL.msg='Saved! Normal League/Cup games now use these settings.';
    renderTestLab();return;
  }
};
$('test').onchange=e=>{
  if(!TL)return;
  if(e.target.id==='tlLgSeason'){TL.lgSeason=e.target.value;return}
  if(e.target.id==='tlLgDiv'){TL.lgDiv=+e.target.value||1;return}
  if(e.target.id==='tlLgRuns'){TL.lgRuns=clamp(Math.round(+e.target.value||1),1,100);e.target.value=TL.lgRuns;return}
  if(e.target.id==='tlVenue'){TL.venue=e.target.value;tlUpdatePreviewBar();return}
  if(e.target.id==='tlDerby'){TL.derby=e.target.value;tlUpdatePreviewBar();return}
  if(e.target.id==='tlRuns'){TL.runs=clamp(Math.round(+e.target.value||100),1,2000);e.target.value=TL.runs;return}
  const fm=e.target.dataset.tlform;if(fm){tlChangeForm(fm,e.target.value);renderTestLab();return}
  const sw=e.target.dataset.tlswap;if(sw){const[s,stIdxStr]=sw.split('|'),stIdx=+stIdxStr,bIdx=+e.target.value;if(isNaN(bIdx))return;const tm=TL[s],sl=parse(tm.form),oldSt=tm.starters[stIdx],newSt=tm.bench[bIdx];if(!oldSt||!newSt)return;delete oldSt.at;newSt.at=sl[stIdx].pos;tm.starters[stIdx]=newSt;tm.bench[bIdx]=oldSt;renderTestLab();return}
  const ed=e.target.dataset.tled;if(ed){const[s,kind,idxStr,fld]=ed.split('|'),arr=kind==='s'?TL[s].starters:TL[s].bench,p=arr[+idxStr];if(!p)return;
    if(fld==='n'){p.n=e.target.value.trim()||p.n}
    else if(fld==='p'){const np=positions(e.target.value);if(np.length)p.p=np;else e.target.value=p.p.join('/')}
    else if(fld==='r'){p.r=clamp(Math.round(+e.target.value||p.r),1,99);e.target.value=p.r}
    else if(fld==='form'){p.form=clamp(+e.target.value||0,-5,5);e.target.value=p.form}
    else if(fld==='age'){p.age=clamp(Math.round(+e.target.value||25),15,45);e.target.value=p.age}
    if(fld==='p')renderTestLab();else tlUpdatePreviewBar();return;
  }
  const mt=e.target.dataset.tlmeta;if(mt){const[s,fld]=mt.split('|');
    if(fld==='name')TL[s].name=e.target.value.trim()||`Team ${s}`;
    else if(fld==='coachR'){TL[s].coachR=clamp(Math.round(+e.target.value||70),1,99);e.target.value=TL[s].coachR}
    else if(fld==='momentum'){TL[s].momentum=clamp(+e.target.value||0,-10,10);e.target.value=TL[s].momentum}
    tlUpdatePreviewBar();return;
  }
  const sk=e.target.dataset.tlsim;if(sk){const f=SIM_FIELDS.find(x=>x[0]===sk);if(f&&e.target.value!==''&&+e.target.value===+e.target.value){testSim[sk]=clamp(+e.target.value,f[2],f[3]);e.target.value=testSim[sk];TL.msg='';const b=$('tlSimBadge'),d=isTestSimDirty();if(b){b.className='badge '+(d?'warn':'ok');b.textContent=d?'Sandbox modified (unsaved)':'Matches Last Saved Settings'}tlUpdatePreviewBar()}return}
};
$('test').oninput=e=>{
  if(!TL)return;
  const sk=e.target.dataset.tlsim;
  if(sk&&e.target.value!==''&&+e.target.value===+e.target.value){
    testSim[sk]=+e.target.value;
    const b=$('tlSimBadge'),d=isTestSimDirty();
    if(b){b.className='badge '+(d?'warn':'ok');b.textContent=d?'Sandbox modified (unsaved)':'Matches Last Saved Settings'}
    tlUpdatePreviewBar();return;
  }
  if(e.target.dataset.tled||e.target.dataset.tlmeta){
    const ed=e.target.dataset.tled,mt=e.target.dataset.tlmeta;
    if(ed){const[s,kind,idxStr,fld]=ed.split('|'),arr=kind==='s'?TL[s].starters:TL[s].bench,p=arr[+idxStr];if(p&&+e.target.value===+e.target.value){if(fld==='r')p.r=clamp(+e.target.value,1,99);else if(fld==='form')p.form=clamp(+e.target.value,-5,5)}}
    if(mt){const[s,fld]=mt.split('|');if(+e.target.value===+e.target.value){if(fld==='coachR')TL[s].coachR=clamp(+e.target.value,1,99);else if(fld==='momentum')TL[s].momentum=clamp(+e.target.value,-10,10)}}
    tlUpdatePreviewBar();
  }
};
drawCoaches();drawData();renderSimInputs();renderDerbyEditor();renderRepEditor();renderBudgetEditor();renderPresEditor();renderStadEditor();renderColorEditor();
{
  const applyTheme=th=>{if(th==='dark'||th==='light')document.documentElement.dataset.theme=th;else delete document.documentElement.dataset.theme;try{localStorage.setItem('sl380theme',th||'')}catch(e){}};
  try{const st=localStorage.getItem('sl380theme');if(st)applyTheme(st)}catch(e){}
  if($('themeBtn'))$('themeBtn').onclick=()=>{const cur=document.documentElement.dataset.theme||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light');applyTheme(cur==='dark'?'light':'dark')};
  if($('lgSubTabs'))$('lgSubTabs').onclick=e=>{
    const b=e.target.closest('[data-lgtab]');if(!b)return;
    const target=b.dataset.lgtab;
    $('lgSubTabs').querySelectorAll('[data-lgtab]').forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.lgtab===target));
    for(const k of['overview','stats','honours','att','pos']){const p=$('lgPane_'+k);if(p)p.hidden=k!==target}
    activeLgTab=target;
    if((target==='stats'||target==='honours')&&L)goalTables();
    if(target==='honours'&&L)drawHonours();
    if(target==='pos'&&L)drawPosChart();
    if(target==='att'&&L){drawAttendanceTable();drawEngineStats()}
  };
}
newDraft();
{
  const rawRes=localStorage.getItem('sl_resume_game');
  if(rawRes){
    localStorage.removeItem('sl_resume_game');
    try{
      const snap=JSON.parse(rawRes);
      if(snap&&snap.L&&Array.isArray(snap.L.teams)){
        if(snap.leagueSeason)leagueSeason=snap.leagueSeason;
        L=snap.L;
        L.teams.forEach((t,i)=>{
          delete t._ev;delete t._evVer;
          t.xi=t.xi.map(x=>t.squad.find(q=>(x._uid&&q._uid===x._uid)||q.n===x.n)||x);
          if(t.coach&&L.managers&&L.managers[t.coach.id])t.coach=L.managers[t.coach.id];
          t.lineup=makeLineup(t,i);
        });
        if(L.cup&&Array.isArray(L.cup.rounds)){
          const playedMds=L.cup.matchdays.filter(m=>m.played),newUnp=[];
          let changedCup=false;
          if(L.cup.prelim&&L.cup.prelim.length&&!playedMds.some(m=>m.type==='prelim')){
            newUnp.push({type:'prelim',leg:1,label:'Qualifying',week:0,played:false});
          }
          L.cup.rounds.forEach((rd,ri)=>{
            const anyStart=rd.ties.some(t=>t.leg1||t.leg2);
            if(!anyStart&&!rd.neutral&&rd.legs===1){rd.legs=2;changedCup=true}
            if(rd.legs===2){
              if(!playedMds.some(m=>m.type==='round'&&m.round===ri&&m.leg===1))newUnp.push({type:'round',round:ri,leg:1,label:`${rd.name} · Leg 1`,week:0,played:false});
              if(!playedMds.some(m=>m.type==='round'&&m.round===ri&&m.leg===2))newUnp.push({type:'round',round:ri,leg:2,label:`${rd.name} · Leg 2`,week:0,played:false});
            }else if(!playedMds.some(m=>m.type==='round'&&m.round===ri)){
              newUnp.push({type:'round',round:ri,leg:1,label:rd.name,week:0,played:false});
            }
          });
          if(changedCup&&newUnp.length){
            const W=L.fx.length,startW=Math.min(W-1,Math.max(L.w||0,playedMds.length?playedMds[playedMds.length-1].week+1:2)),endW=W>startW+newUnp.length+1?W-2:W-1,M=newUnp.length;
            newUnp.forEach((md,i)=>{let w=M===1?endW:startW+Math.round(i*(endW-startW)/(M-1));if(i>0&&w<=newUnp[i-1].week)w=newUnp[i-1].week+1;md.week=Math.min(W-1,w)});
            L.cup.matchdays=[...playedMds,...newUnp];
          }
        }
        selTeamIdx=snap.selTeamIdx??null;
        $('tLeague').disabled=false;$('tCup').disabled=false;
        if(snap.TWIN){
          TWIN=snap.TWIN;
          const sb={};if(TWIN.soldBy)for(const k in TWIN.soldBy)sb[k]=new Set(Array.isArray(TWIN.soldBy[k])?TWIN.soldBy[k]:[]);
          TWIN.soldBy=sb;
          $('tTransfer').hidden=false;$('tTransfer').disabled=false;
          drawLeague();drawCup();renderTransferWindow();show('Transfer');
        }else{
          drawLeague();drawCup();show('League');
        }
      }
    }catch(e){console.error('Resume failed:',e)}
  }
}
{const tip=$('svgTip'),hideTip=()=>{if(tip)tip.hidden=true};
document.addEventListener('mousemove',e=>{
  const el=e.target&&e.target.closest?e.target.closest('[data-tip]'):null;
  if(!el){hideTip();return}
  const host=el.closest('dialog')||document.body;
  if(tip.parentNode!==host)host.appendChild(tip);
  tip.innerHTML=el.dataset.tip;tip.hidden=false;
  const r=tip.getBoundingClientRect(),x=Math.min(window.innerWidth-r.width-10,e.clientX+12),y=Math.min(window.innerHeight-r.height-10,e.clientY+12);
  tip.style.left=Math.max(8,x)+'px';tip.style.top=Math.max(8,y)+'px';
});
document.addEventListener('scroll',hideTip,true);
['pdlg','mdlg'].forEach(id=>$(id)&&$(id).addEventListener('close',hideTip));}
