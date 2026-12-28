const getDerbies=s=>{if(Object.prototype.hasOwnProperty.call(DERBIES,s))return DERBIES[s];DERBIES[s]=DEFAULT_DERBIES[s]?JSON.parse(JSON.stringify(DEFAULT_DERBIES[s])):[];return DERBIES[s]};
const findDerby=(s,a,b)=>{if(!a||!b||a===b)return null;const list=getDerbies(s),ka=clubMatchKey(a),kb=clubMatchKey(b);const f=list.find(([x,y])=>(x===a&&y===b)||(x===b&&y===a)||(clubMatchKey(x)===ka&&clubMatchKey(y)===kb)||(clubMatchKey(x)===kb&&clubMatchKey(y)===ka));return f?f[2]:null};
const derbyOf=(h,a)=>{if(!L)return null;const H=L.teams[h],A=L.teams[a];if(!H||!A)return null;const n1=H.repName||H.name,n2=A.repName||A.name;return findDerby(L.baseSeason||L.season||leagueSeason,n1,n2)||findDerby(L.season,n1,n2)||findDerby('*',n1,n2)};
let spunC=null;
const coachOvr=c=>{if(!c)return 70;if(!c.scores||!c.scores.length)return c.r;const avgS=c.scores.reduce((x,y)=>x+y,0)/c.scores.length;return Math.max(1,Math.min(99,Math.round(c.r+Math.max(-3,Math.min(3,(avgS-c.r)*0.35)))))};
const gameScore=(c,gd,derby)=>{const cm=derby==='big'?2:derby==='small'?1.5:1,res=gd>0?SIM.coachWin:gd<0?-SIM.coachLoss:0,mg=SIM.coachMargin*Math.max(-SIM.coachCap,Math.min(SIM.coachCap,gd));return Math.max(1,Math.min(99,Math.round(c.r+(res+mg)*cm)))};
const mBtn=(c,cls='')=>!c?'—':`<button type="button" class="plk ${cls}" data-mgr="${esc(c.id||'')}" data-mgrn="${esc(c.n)}">${esc(c.n)}</button>`;
const PLAY_STYLES={
  balanced:{label:'Balanced',ATT:1,MID:1,DEF:1,pace:1,foul:1},
  attacking:{label:'Attacking',ATT:1.08,MID:1.01,DEF:0.93,GK:1.00,pace:1.08,foul:1.08},
  defensive:{label:'Defensive',ATT:0.94,MID:0.99,DEF:1.13,GK:1.03,pace:0.90,foul:1.08},
  possessive:{label:'Possessive',ATT:0.98,MID:1.08,DEF:1.01,GK:1.00,pace:0.93,foul:0.84}
};
const STYLE_KEYS=Object.keys(PLAY_STYLES);
const pickRandStyle=()=>{const r=Math.random();return r<0.40?'balanced':r<0.60?'attacking':r<0.80?'defensive':'possessive'};
const styleOf=c=>(c&&PLAY_STYLES[c.style])?c.style:'balanced';
function managerWage(c){
  if(!c)return 0.6;
  const r=c.r||60,sl=(c.trophies&&c.trophies.sl)||0,cp=(c.trophies&&c.trophies.cup)||0;
  const trophyBonus=1+Math.min(1.00,sl*0.15+cp*0.08);
  const base=0.45+Math.pow(Math.max(0,r-45),1.45)*0.042;
  const eliteMult=r>80?Math.pow(1.16,r-80):1;
  return Math.max(0.45,+(base*eliteMult*trophyBonus).toFixed(2));
}
const isMgrBannedFromClub=(m,clubName)=>!!(m&&m.firedBans&&L&&m.firedBans[clubName]===(L.year||1));
function mkMgrObj(c){
  const id=c.id||(L?('m'+(L._mgrSeq=(L._mgrSeq||0)+1)):'m_'+Math.random().toString(36).slice(2,7));
  const age=Math.max(28,Math.min(90,Math.round(+(c.age||COACH_AGE_MAP[c.n]||48))));
  const obj={id,n:c.n,r:clamp(Math.round(+c.r||65),35,99),startR:clamp(Math.round(+c.r||65),35,99),age,style:PLAY_STYLES[c.style]?c.style:pickRandStyle(),scores:[],trophies:c.trophies||{sl:0,cup:0,list:[]},boardRel:c.boardRel!==undefined?c.boardRel:75,matchFireBonus:0,lastOvrDelta:0,playedAt:c.playedAt?[...c.playedAt]:[],retiredFromPlayer:!!c.retiredFromPlayer,playerUid:c.playerUid||'',playerSummary:c.playerSummary||null,firedBans:c.firedBans?{...c.firedBans}:{},history:c.history?[...c.history]:[],retired:false};
  if(L){L.managers=L.managers||{};L.managers[id]=obj}
  return obj;
}
function genRandomManager(usedNames){
  const isTr=Math.random()<0.65;
  const name=isTr?genTurkishName(usedNames):genForeignName(usedNames);
  const rr=Math.random(),r=rr<0.06?72+Math.floor(Math.random()*7):rr<0.28?64+Math.floor(Math.random()*8):rr<0.75?56+Math.floor(Math.random()*8):50+Math.floor(Math.random()*6);
  const age=37+Math.floor(Math.random()*24);
  return mkMgrObj({n:name,r,age});
}
function topUpManagerPool(minSize=10){
  if(!L)return;
  L.managerPool=L.managerPool||[];
  const used=new Set();
  for(const t of L.teams)if(t.coach)used.add(t.coach.n);
  for(const m of L.managerPool)used.add(m.n);
  if(L.managers)for(const k in L.managers)used.add(L.managers[k].n);
  while(L.managerPool.length<minSize)L.managerPool.push(genRandomManager(used));
}
function computeExpectedPositions(){
  if(!L)return;
  for(const dv of[1,2]){
    const arr=L.teams.map((t,i)=>({i,div:t.div||1,ovr:t.xi.reduce((s,p)=>s+p.r,0)/(t.xi.length||1)})).filter(x=>x.div===dv).sort((a,b)=>b.ovr-a.ovr||a.i-b.i);
    arr.forEach((x,idx)=>{L.teams[x.i].expectedPos=idx+1});
  }
}
function mgrRetirementProb(c,t,weekly=false){
  if(!c||c.age<65)return 0;
  if(c.age>=85)return weekly?0.25:1;
  let ann=c.age<70?(0.04+(c.age-65)*0.02):c.age<75?(0.14+(c.age-70)*0.04):c.age<80?(0.34+(c.age-75)*0.06):(0.65+(c.age-80)*0.08);
  const yr=L?L.year||1:1;
  const wonRecent=c.trophies&&c.trophies.list&&c.trophies.list.some(x=>x.year>=yr-1);
  if(wonRecent)ann*=0.35;
  if(t&&(t.momentum||0)>2)ann*=0.65;
  if(t&&(t.momentum||0)<-2)ann=Math.min(0.95,ann*1.65+0.08);
  if((c.lastOvrDelta||0)<=-2)ann=Math.min(0.95,ann*1.85+0.12);
  ann=Math.max(0,Math.min(0.96,ann));
  return weekly?(ann/42):ann;
}
function hireBestAffordableMgr(ti,chargeWage=true){
  if(!L)return null;
  topUpManagerPool(10);
  const t=L.teams[ti],av=TWIN?availBudget(ti):(t.budget||0);
  const frac=TWIN?1:Math.max(0.25,(L.fx.length-L.w)/Math.max(1,L.fx.length));
  const estR=typeof estClubRev==='function'?estClubRev(t):40,maxMW=isLowerClub(t)?Math.max(0.8,estR*0.24):Math.max(2.5,estR*0.34);
  const rawPool=L.managerPool.filter(m=>!m.retired&&!isMgrBannedFromClub(m,t.name)&&(managerWage(m)*frac)<=av);
  const sustPool=rawPool.filter(m=>managerWage(m)<=maxMW);
  const pool=sustPool.length?sustPool:rawPool;
  let pickM=null;
  if(pool.length){
    const impW=hasTrait(t,'impatient')?1.25:1.0;
    const scored=pool.map(m=>{
      const aff=(m.playedAt&&m.playedAt.length)?(m.playedAt[0]===t.name||m.playedAt[0]===t.repName?18:(m.playedAt.includes(t.name)||m.playedAt.includes(t.repName)?10:0)):0;
      return{m,sc:m.r*impW+aff-(m.age>=65?(m.age-64)*1.2:0)};
    }).sort((a,b)=>b.sc-a.sc);
    pickM=scored[0].m;
    L.managerPool.splice(L.managerPool.indexOf(pickM),1);
  }else{
    const used=new Set(L.teams.map(x=>x.coach&&x.coach.n));
    pickM=mkMgrObj({n:genTurkishName(used),r:50,age:42});
  }
  const cost=chargeWage?+(managerWage(pickM)*frac).toFixed(1):0;
  if(chargeWage)t.budget=Math.max(0,+((t.budget||0)-cost).toFixed(1));
  pickM.boardRel=75;pickM.matchFireBonus=0;pickM.scores=[];pickM.startR=pickM.r;
  pickM.history.push({year:L.year||1,season:L.season||leagueSeason,team:t.name,event:'Hired',detail:`Signed at €${managerWage(pickM).toFixed(2)}M/yr`});
  t.coach=pickM;t._needHire=false;t.momentum=0;t._newMgrFirstMatch=true;
  return pickM;
}
function hireSpecificMgr(ti,mgrId,chargeWage=true){
  if(!L)return null;
  const idx=(L.managerPool||[]).findIndex(m=>m.id===mgrId);
  if(idx<0)return null;
  const t=L.teams[ti],m=L.managerPool[idx],av=TWIN?availBudget(ti):(t.budget||0);
  if(isMgrBannedFromClub(m,t.name))return null;
  const frac=TWIN?1:Math.max(0.25,(L.fx.length-L.w)/Math.max(1,L.fx.length));
  const cost=+(managerWage(m)*frac).toFixed(1);
  if(chargeWage&&cost>av)return null;
  if(t.coach&&!t.coach.retired){
    const old=t.coach;old.boardRel=75;old.matchFireBonus=0;old.scores=[];
    old.history.push({year:L.year||1,season:L.season||leagueSeason,team:t.name,event:'Left club',detail:'Replaced by new manager'});
    L.managerPool.push(old);
  }
  L.managerPool.splice(idx,1);
  if(chargeWage)t.budget=+(t.budget-cost).toFixed(1);
  m.boardRel=75;m.matchFireBonus=0;m.scores=[];m.startR=m.r;
  m.history.push({year:L.year||1,season:L.season||leagueSeason,team:t.name,event:'Hired',detail:`Signed at €${managerWage(m).toFixed(2)}M/yr`});
  t.coach=m;t._needHire=false;t.momentum=0;t._newMgrFirstMatch=true;
  return m;
}
function openHireManagerDialog(reasonMsg){
  if(!L)return;
  topUpManagerPool(10);
  const me=L.teams[L.me],frac=TWIN?1:Math.max(0.25,(L.fx.length-L.w)/Math.max(1,L.fx.length)),av=TWIN?availBudget(L.me):(me.budget||0);
  const list=L.managerPool.slice().sort((a,b)=>b.r-a.r);
  const d=$('dlg');if(d.open)d.close();
  const rows=list.map(m=>{
    const w=managerWage(m),cost=+(w*frac).toFixed(1),banned=isMgrBannedFromClub(m,me.name),ok=!banned&&cost<=av;
    const aff=m.playedAt&&m.playedAt.length?` · Prefers ${esc(m.playedAt[0])}`:'';
    return`<div class="p"><span><b>${esc(m.n)}</b> <small>${m.age}y · Wage ${fmtM(w)}/y${frac<1?` (${fmtM(cost)} now)`:''}${aff}</small></span><span><b>${m.r}</b> <button type="button" class="go" data-hmgr="${esc(m.id)}" ${ok?'':'disabled'}>${banned?'Fired this yr':ok?'Hire':'Too costly'}</button></span></div>`;
  }).join('');
  d.innerHTML=`<h3 style="margin:0 0 6px;font-family:'Barlow Condensed',Impact,sans-serif;font-size:22px">Hire a Manager for Your XI</h3><p class="mute">${esc(reasonMsg||'Choose a manager from the pool.')} Available budget: <b>${fmtM(av)}</b>.${av<0.6?' <small>(Auto-hire signs a free 50-OVR Turkish coach.)</small>':''}</p><div class="list" style="max-height:300px">${rows}</div><div class="row" style="margin-top:8px"><button type="button" data-hauto="1">Auto-hire best affordable</button></div>`;
  d.oncancel=e=>e.preventDefault();
  d.onclick=e=>{
    const hb=e.target.closest('[data-hmgr]');
    if(hb){if(hireSpecificMgr(L.me,hb.dataset.hmgr,true)){d.close();drawLeague();if(TWIN)renderTransferWindow()}return}
    if(e.target.closest('[data-hauto]')){hireBestAffordableMgr(L.me,true);d.close();drawLeague();if(TWIN)renderTransferWindow()}
  };
  d.showModal();
}
function showManagerModal(id,nameFallback){
  if(!L)return;
  let c=(L.managers&&id&&L.managers[id])||null;
  if(!c&&L.managers)c=Object.values(L.managers).find(m=>m.n===nameFallback)||null;
  let curTeam='Manager Pool';
  if(L.foreignManagers&&L.foreignManagers.includes(c))curTeam=`Foreign Team (${c.foreignYrsLeft||1}y abroad - unhireable)`;
  for(const t of L.teams)if(t.coach&&(t.coach===c||(id&&t.coach.id===id)||(!id&&t.coach.n===nameFallback))){c=t.coach;curTeam=t.name;break}
  if(!c)return;
  const ti=L.teams.findIndex(t=>t.coach===c);
  const T=ti>=0?L.teams[ti]:null;
  const tbl=T?standings((L._snapDivs&&ti>=0&&L._snapDivs[ti])||T.div||1):null;
  const curPos=T&&tbl?(tbl.findIndex(x=>x.i===ti)+1):null;
  const rel=Math.round(c.boardRel!==undefined?c.boardRel:75);
  const relCol=rel>=65?'#1a9e5c':rel>=50?'#d97706':'#e0455a';
  const tr=c.trophies||{sl:0,cup:0,list:[]};
  const trHtml=(tr.sl?`<span class="tag ok">🏆 ${tr.sl}× Süper Lig</span> `:'')+(tr.cup?`<span class="tag ok">🏆 ${tr.cup}× Turkish Cup</span>`:'');
  const ps=c.playerSummary;
  const prefHtml=c.playedAt&&c.playedAt.length?`<div class="mute" style="font-size:12px;margin-top:4px">Preferential clubs: <b>${c.playedAt.map((tm,idx)=>idx===0?esc(tm)+' ★':esc(tm)).join(', ')}</b></div>`:'';
  const psHtml=ps?`<h3>Playing Career Summary</h3><div class="secgrid"><div class="secbox"><small>Last Club / Peak</small><b>${esc(ps.lastTeam)} (${ps.peakR})</b></div><div class="secbox"><small>Apps / Mins</small><b>${ps.apps} (${ps.mins}′)</b></div><div class="secbox"><small>Goals / Assists</small><b>${ps.g}G / ${ps.a}A</b></div><div class="secbox"><small>CS / MOTM</small><b>${ps.cs} CS · ⭐${ps.motm}</b></div></div><div class="rbox" style="margin-bottom:8px;font-size:13px"><b>Pos:</b> ${esc((ps.pos||[]).join('/'))} · <b>Clubs played for:</b> ${ps.teams&&ps.teams.length?ps.teams.map(esc).join(' → '):esc(ps.lastTeam)}${ps.trophies&&(ps.trophies.sl||ps.trophies.cup)?` · <b>Player Trophies:</b> ${ps.trophies.sl?ps.trophies.sl+'× SL ':''}${ps.trophies.cup?ps.trophies.cup+'× Cup':''}`:''}${ps.awards&&ps.awards.length?` · <b>Awards:</b> ${ps.awards.map(a=>esc(a.label)+' ('+esc(a.season)+')').join(', ')}`:''}${c.playerUid?` <div style="margin-top:4px">${pBtn('Open full player profile →',c.playerUid)}</div>`:''}</div>`:'';
  const hist=(c.history||[]).slice().reverse().map(h=>`<div class="ev"><b>S${h.year} (${esc(h.season)})${h.week?` · W${h.week}`:''}</b> · ${esc(h.team)} — <b>${esc(h.event)}</b> <small>${esc(h.detail||'')}</small></div>`).join('')||'<p class="mute">No career events yet.</p>';
  $('mgdlg').innerHTML=`<div class="dlg-body"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><h2 style="margin:0">${esc(c.n)}${c.retired?' <span class="tag sus">Retired</span>':''}</h2><div class="mute">${esc(curTeam)} · Age ${c.age} · Base OVR <b>${c.r}</b> (Match OVR <b>${coachOvr(c)}</b>) · Wage <b>${fmtM(managerWage(c))}/yr</b></div><div style="margin-top:4px">${c.retiredFromPlayer?'<span class="tag" style="color:#1a9e5c;border-color:#1a9e5c55">⚽ Ex-Player</span> ':''}${trHtml}</div>${prefHtml}</div><button type="button" data-mgclose>Close</button></div>`
    +(T?`<h3>Board Relation (${rel}/100)</h3><div class="bar" style="height:10px;margin:4px 0"><i style="width:${rel}%;background:${relCol}"></i></div><p class="mute" style="margin:4px 0 8px">Expected League Pos (OVR): <b>#${T.expectedPos||'—'}</b> · Current Pos: <b>#${curPos||'—'}</b>${ti===L.me?' · <small>(Your XI manager cannot be sacked by the board)</small>':(rel<50?' · <span class="tag sus">Under pressure — weekly sacking risk!</span>':'')}</p>`:'<p class="mute" style="margin-top:10px">Currently available in the Free-Agent Manager Pool.</p>')
    +psHtml
    +`<h3>Managerial History</h3><div class="list" style="max-height:210px">${hist}</div></div>`;
  $('mgdlg').showModal();
}

const LEAGUE_SEASON='2026/27';
let leagueSeason=LEAGUE_SEASON;
let rollSeasons=new Set([LEAGUE_SEASON]);
const allSeasons=()=>[...new Set(db.players.map(p=>p.s))].sort((a,b)=>a===LEAGUE_SEASON?-1:b===LEAGUE_SEASON?1:b.localeCompare(a));
function syncRollSeasons(){
  const avail=new Set(db.players.map(p=>p.s));
  if(!avail.has(leagueSeason))leagueSeason=avail.has(LEAGUE_SEASON)?LEAGUE_SEASON:(allSeasons()[0]||LEAGUE_SEASON);
  for(const s of [...rollSeasons])if(!avail.has(s))rollSeasons.delete(s);
  if(!rollSeasons.size){if(avail.has(LEAGUE_SEASON))rollSeasons.add(LEAGUE_SEASON);else for(const s of avail)rollSeasons.add(s)}
}
function drawRollSeasons(lock){
  syncRollSeasons();
  const ss=allSeasons(),allOn=ss.length>1&&ss.every(s=>rollSeasons.has(s)),dis=busy||lock;
  const lg=$('lgSeason');
  if(lg){lg.innerHTML=ss.map(s=>`<option value="${esc(s)}">${esc(s)}</option>`).join('');lg.value=leagueSeason;lg.disabled=busy||!!L}
  const allBtn=ss.length>1?`<button type="button" class="chip" data-rs-all="1" aria-pressed="${allOn}" ${dis?'disabled':''}>All</button>`:'';
  $('rollSeasons').innerHTML=allBtn+ss.map(s=>`<button type="button" class="chip" data-rs="${esc(s)}" aria-pressed="${rollSeasons.has(s)}" ${dis?'disabled':''}>${esc(s)}</button>`).join('')+(ss.length<2?'<small class="mute">Add players with another season to mix eras in the roll.</small>':'');
}
$('rollSeasons').onclick=e=>{
  if(busy||(spun&&pend===null))return;
  if(e.target.closest('[data-rs-all]')){const ss=allSeasons();rollSeasons=new Set(ss.every(s=>rollSeasons.has(s))?[ss[0]]:ss);if(spun&&!rollSeasons.has(spun.split('|')[1]))spun=sel=pend=null;draw();return}
  const b=e.target.closest('[data-rs]');if(!b)return;
  const s=b.dataset.rs;
  if(rollSeasons.has(s)){if(rollSeasons.size===1)return;rollSeasons.delete(s)}else rollSeasons.add(s);
  if(spun&&!rollSeasons.has(spun.split('|')[1])){spun=sel=pend=null}
  draw();
};
$('addSeasonBtn').onclick=()=>{show('Data');$('season').focus()};
$('lgSeason').onchange=()=>{if(busy||L)return;leagueSeason=$('lgSeason').value;draw()};
let TWIN=null;
function newDraft(){run++;busy=false;form=$('form').value;slots=parse(form);draftSubs=[];pendSub=null;spun=spunC=sel=pend=L=TWIN=null;selTeamIdx=null;$('tLeague').disabled=true;$('tCup').disabled=true;$('tTransfer').disabled=true;$('tTransfer').hidden=true;if(!$('league').hidden||!$('cup').hidden||!$('transfer').hidden)show('Play');draw()}
function reel(k){const[t,s]=k.split('|');$('reel').innerHTML=`<div class="big">${esc(t)}</div><small>${esc(s)}</small>`}
function draw(){
  const picked=slots.filter(s=>s.pl).map(s=>s.pl),xiDone=picked.length===11,subsDone=draftSubs.length===5,done=xiDone&&subsDone;
  const mustPick=!!(spun&&(xiDone?pendSub===null:pend===null)&&db.players.some(p=>key(p)===spun&&free(p)));
  drawRollSeasons(mustPick);
  const secret=$('hide').checked&&!done,rt=p=>secret?'':p.r;
  const okKeys=eligibleKeys();
  const pool=db.players.filter(p=>rollSeasons.has(p.s)&&okKeys.has(key(p))&&free(p));
  $('hide').disabled=busy||!!spun||picked.length>0;
  $('pitch').innerHTML=slots.map((s,i)=>{const can=sel&&sel.p.includes(s.pos)&&(!s.pl||pend===i);return`<button class="slot ${s.pl?'full':''} ${can?'can':''} ${pend===i?'pend':''}" style="left:${s.l}%;top:${s.t}%" data-i="${i}" ${can?'':'disabled'}>${s.pl?`${esc(s.pl.n)}<br><b>${rt(s.pl)}</b> ${s.pos}${pend===i?' ✓':''}`:s.pos}</button>`}).join('');
  $('score').textContent=(picked.length||draftSubs.length)&&!secret?`${picked.length}/11 XI${xiDone?` + ${draftSubs.length}/5 subs`:''}, avg ${avg([...picked,...draftSubs])}`:'';
  if($('draftSubsBox')){
    $('draftSubsBox').hidden=!xiDone&&!draftSubs.length;
    $('draftSubsBox').innerHTML=`<div class="row" style="justify-content:space-between;margin-bottom:4px"><b>Bench / Substitutes (${draftSubs.length}/5)</b><small class="mute">${xiDone?(subsDone?'Bench complete!':'Tap a player to draft as sub'):'Complete XI first'}</small></div><div class="row" style="gap:6px">${draftSubs.map((sp,idx)=>`<span class="chip">${esc(sp.n)} <small>${sp.p.join('/')} ${secret?'':sp.r}</small>${pendSub===idx?' *':''}</span>`).join('')||'<small class="mute">No subs picked yet.</small>'}</div>`;
  }
  const canStartNow=xiDone&&(subsDone||(!pool.length&&!mustPick));
  $('spin').disabled=busy||done||!pool.length||mustPick;
  $('spinC').disabled=busy||!!spunC||!!L||!db.coaches.length||mustPick;
  $('coachLine').textContent=spunC?`Your coach: ${spunC.n} (rating ${spunC.r})`:'No coach yet. Spin for one before you start.';
  if(spun)reel(spun);else if(spunC)reel(spunC.n+'|'+'your coach, rating '+spunC.r);else if(!busy)$('reel').innerHTML=`<div class="big">${done?'Squad complete':'Who will it be?'}</div>`;
  $('hint').textContent=(canStartNow&&!spunC&&db.coaches.length)?'Spin for a coach before starting the league.':canStartNow?'Your squad (XI + 5 subs) is ready. Start the league.':(xiDone&&!subsDone)?(pendSub!==null?`${draftSubs[pendSub].n} added to bench — tap another player from this team to swap, or Spin for next sub.`:mustPick?'Pick 1 substitute from this team before spinning again.':'XI done! Spin to draft 5 substitutes.'):pend!==null&&slots[pend].pl?`${slots[pend].pl.n} is in the ${slots[pend].pos} spot for now — tap another player, then this spot to swap, or Spin for the next team.`:mustPick?(sel?'Tap a red position to place your pick.':'Pick a player from this team before spinning again.'):pool.length?'Spin to draw a team.':(db.players.some(p=>rollSeasons.has(p.s)&&okKeys.has(key(p)))?'No players left for your open positions.':'No teams with 10+ players in the selected seasons.');
  const team=spun?db.players.filter(p=>key(p)===spun):[];
  const btn=p=>`<button class="p" data-id="${db.players.indexOf(p)}" aria-pressed="${p===sel}" ${free(p)?'':'disabled'}><span>${esc(p.n)} <small>${p.p.join(', ')}</small></span><b>${rt(p)}</b></button>`;
  const byName=(a,b)=>a.n.localeCompare(b.n,'tr');
  if(!spun)$('squad').innerHTML='';
  else if(secret){
    /* hidden ratings: group by main position, A-Z inside each group, never by rating */
    const g={};for(const p of team)(g[p.p[0]]=g[p.p[0]]||[]).push(p);
    const ord=k=>ORDER.includes(k)?ORDER.indexOf(k):99;
    $('squad').innerHTML=Object.keys(g).sort((a,b)=>ord(a)-ord(b)).map(k=>`<strong class="mute">${k}</strong>`+g[k].sort(byName).map(btn).join('')).join('');
  }else $('squad').innerHTML=team.sort((a,b)=>b.r-a.r).map(btn).join('');
  $('go').hidden=!canStartNow||!!L;
  const T=canStartNow&&!L?clubs():[];
  $('start').disabled=busy||(canStartNow&&(T.length<2||(!spunC&&db.coaches.length>0)));$('rep').disabled=busy||T.length<2;
  if(canStartNow&&!L){const prev=$('rep').value;$('rep').innerHTML=[...T].sort((a,b)=>avg(a.xi)-avg(b.xi)).map(t=>`<option>${esc(t.name)}</option>`).join('');if(prev&&[...$('rep').options].some(o=>o.value===prev))$('rep').value=prev;if(T.length<2)$('hint').textContent=`Season ${leagueSeason} needs at least 2 teams to start a league.`}
}
$('spin').onclick=()=>{
  const okKeys=eligibleKeys();
  const pool=db.players.filter(p=>rollSeasons.has(p.s)&&okKeys.has(key(p))&&free(p));
  if(!pool.length)return;
  const win=any([...new Set(pool.map(key))]);
  const names=[...new Set(db.players.filter(p=>rollSeasons.has(p.s)&&okKeys.has(key(p))).map(key))],mine=++run;
  let i=0;busy=true;draw();
  const tick=()=>{if(mine!==run)return;if(++i>24){busy=false;spun=win;sel=pend=pendSub=null;draw();return}reel(any(names));setTimeout(tick,40+i*i/3)};tick();
};
$('squad').onclick=e=>{
  const b=e.target.closest('[data-id]');if(!b)return;
  const pl=db.players[b.dataset.id];if(!pl)return;
  if(xiFilled()){
    if(draftSubs.length>=5&&pendSub===null)return;
    if(pendSub!==null){draftSubs[pendSub]=pl}
    else{pendSub=draftSubs.length;draftSubs.push(pl)}
    sel=pl;draw();return;
  }
  sel=pl;draw();
};
$('pitch').onclick=e=>{const b=e.target.closest('[data-i]');if(!b||busy||!sel)return;const i=+b.dataset.i;
  if(!sel.p.includes(slots[i].pos))return;/* the player cannot play there */
  if(slots[i].pl&&i!==pend)return;/* occupied spots are locked unless it is this roll's own pick */
  if(pend!==null&&pend!==i)slots[pend].pl=null;/* moving the roll pick: free the old spot first */
  slots[i].pl=sel;pend=i;draw()};
$('spinC').onclick=()=>{if(!db.coaches.length)return;const mine=++run;let i=0;busy=true;draw();
  const tick=()=>{if(mine!==run)return;if(++i>24){busy=false;spunC=any(db.coaches);draw();return}
    reel(any(db.coaches).n+'|'+'coach');setTimeout(tick,40+i*i/3)};tick()};

/* best XI: most slots filled, then highest total rating */
const _bestDp=new Int32Array(2048),_bestPrev=new Int16Array(2048),_bestP=new Int16Array(2048),_bestIdx=new Int8Array(2048);
function best(squad){
  const cand=[...squad].sort((a,b)=>b.r-a.r),seen={};
  const top=cand.filter(p=>p.p.filter(x=>(seen[x]=(seen[x]||0)+1)<=5).length);
  let winScore=-1,winForm='4-3-3',winPrev=null,winP=null,winIdx=null,winMask=0;
  for(const f in F){
    const sl=parse(f);
    _bestDp.fill(-1);_bestPrev.fill(-1);_bestP.fill(-1);_bestDp[0]=0;
    for(let pi=0;pi<top.length;pi++){
      const p=top[pi];let pMask=0;
      for(let i=0;i<11;i++)if(p.p.includes(sl[i].pos))pMask|=1<<i;
      if(!pMask)continue;
      const val=1000+p.r;
      for(let m=2047;m>=0;m--){
        const cs=_bestDp[m];if(cs<0)continue;
        let av=pMask&~m;
        while(av){
          const bit=av&-av;av^=bit;
          const n=m|bit,s=cs+val;
          if(_bestDp[n]<s){_bestDp[n]=s;_bestPrev[n]=m;_bestP[n]=pi;_bestIdx[n]=31-Math.clz32(bit)}
        }
      }
    }
    let fBest=-1,fMask=0;
    for(let m=0;m<2048;m++)if(_bestDp[m]>fBest){fBest=_bestDp[m];fMask=m}
    if(fBest>winScore){winScore=fBest;winForm=f;winMask=fMask;winPrev=_bestPrev.slice();winP=_bestP.slice();winIdx=_bestIdx.slice()}
  }
  const slots=Array(11).fill(null),wsl=parse(winForm);let cur=winMask;
  while(cur>0&&winPrev){const pi=winP[cur],idx=winIdx[cur];if(pi<0)break;slots[idx]={...top[pi],at:wsl[idx].pos};cur=winPrev[cur]}
  return{score:winScore,xi:slots.filter(Boolean),slots,form:winForm};
}
function clubs(tier=1){
  const avail=allSeasons(),s=avail.includes(leagueSeason)?leagueSeason:(avail[0]||LEAGUE_SEASON);
  return[...new Set(db.players.filter(p=>p.s===s&&(p.lg||1)===tier).map(p=>p.t))].map(name=>{const squad=db.players.filter(p=>p.s===s&&(p.lg||1)===tier&&p.t===name);return{name,squad,...best(squad)}});
}
const INT_BREAKS=new Set([6,14,22,30,38,44]);
function fixturesFor(idxList){
  return fixtures(idxList.length).map(wk=>wk.map(([x,y])=>[idxList[x],idxList[y]]));
}
function buildSeasonSchedule(teams){
  const d1=[],d2=[];
  teams.forEach((t,i)=>{if((t.div||1)===2)d2.push(i);else d1.push(i)});
  const shufIdx=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  shufIdx(d1);shufIdx(d2);
  const fx1Raw=fixturesFor(d1),fx2Raw=d2.length>=2?fixturesFor(d2):[];
  const nonBreak=[];for(let w=0;w<50;w++)if(!INT_BREAKS.has(w))nonBreak.push(w);
  const fx=Array.from({length:50},()=>[]),d2Fx=Array.from({length:50},()=>[]);
  const wMap1=Array(50).fill(-1),wMap2=Array(50).fill(-1);
  let halfEndW=23;
  const d1HalfIdx=fx1Raw.length>=2?Math.floor(fx1Raw.length/2)-1:0;
  fx1Raw.forEach((wk,ri)=>{
    const pos=fx1Raw.length===1?0:Math.round(ri*(nonBreak.length-1)/(fx1Raw.length-1));
    const w=nonBreak[Math.min(nonBreak.length-1,pos)];
    fx[w]=wk;wMap1[w]=ri;
    if(ri===d1HalfIdx)halfEndW=w;
  });
  let lastD2W=-1;
  if(fx2Raw.length){
    const regCap=d2.length>=6?47:50,d2HalfIdx=Math.floor(fx2Raw.length/2)-1;
    fx2Raw.forEach((wk,ri)=>{
      let w=fx2Raw.length===1?0:Math.round(ri*(regCap-1)/(fx2Raw.length-1));
      if(fx2Raw.length>=2){
        if(ri<=d2HalfIdx&&w>halfEndW)w=halfEndW;
        if(ri>d2HalfIdx&&w<=halfEndW)w=Math.min(regCap-1,halfEndW+1+(ri-d2HalfIdx-1));
        while(d2Fx[w].length&&w<regCap-1)w++;
      }
      d2Fx[w]=wk;wMap2[w]=ri;lastD2W=Math.max(lastD2W,w);
    });
  }
  return{fx,d2Fx,wMap1,wMap2,lastD2W,halfEndW,hasD2:d2.length>=2};
}
function fixtures(n){
  /* a fresh random draw for every league: shuffle the wheel, flip a coin for every home/away, shuffle the round order.
     The second half mirrors the first, so every pair still meets exactly once at home and once away */
  const a=[...Array(n).keys()];if(n%2)a.push(-1);
  for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
  const m=a.length,first=[];
  for(let r=0;r<m-1;r++){const w=[];for(let i=0;i<m/2;i++){const x=a[i],y=a[m-1-i];if(x>=0&&y>=0)w.push(Math.random()<.5?[y,x]:[x,y])}first.push(w);a.splice(1,0,a.pop())}
  const shuf=arr=>{for(let i=arr.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}return arr};
  shuf(first);first.forEach(w=>shuf(w));
  const second=first.map(w=>shuf(w.map(([x,y])=>[y,x])));
  return[...first,...second];
}
