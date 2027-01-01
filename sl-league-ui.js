let lgSort={col:'Pts',dir:'desc'};
/* sim settings panel */
const SIM_FIELDS=[
['chances','Base chances (shots) per game',4,80,1,'Baseline total shots for both teams in a match, split by midfield share (possession). Raising it creates higher-scoring games.'],
['dynamicShots','Dynamic shot count strength',0,1.5,0.1,'0 = fixed base chances every match; 1 = tempo varies dynamically with formations (5-3-2 tighter vs 4-2-4 open), back-and-forth momentum/goals, close late games, and 3+ goal blowouts.'],
['midExp','Possession sharpness (midExp)',1,8,0.1,'How strongly better midfield controls possession & shots: 1 = near 50/50, higher = dominant midfield gets much more ball.'],
['xgFactor','xG per shot (base conversion)',0.01,1,0.001,'Base probability a shot becomes a goal when attack equals defense+GK (e.g. 0.085 = 8.5%).'],
['xgExp','xG sharpness (ATT vs DEF/GK)',1,6,0.1,'How steeply attack vs defense+GK swings shot conversion. Higher = big favorites dominate weaker defenses harder.'],
['defFloor','Defense floor (DEF_FLOOR)',0,40,1,'Flat number added to both ATT and DEF+GK inside xG conversion. Raising it cushions weak defenses from huge 4–5 goal blowouts.'],
['defGkBlend','Defense vs keeper blend',0,1,0.05,'Who stops a shot: 0.65 = 65% Defense, 35% Goalkeeper. Lowering it makes GK OVR matter more for goals conceded.'],
['assistChance','Assist chance %',0,100,5,'Percentage of goals that credit an assister.'],
['homeAdv','Home advantage %',0,20,0.5,'Home teams play this % better in DEF, MID and ATT (GK is not boosted).'],
['crowdHomeScale','Crowd home-adv swing (%)',0,10,0.5,'Extra +/- % home advantage when attendance is above/below league average crowd size.'],
['coachScale','Coach scale (lower = stronger)',50,2000,25,'Multiplies team sectors by 1 + (coach − 70) ÷ this number. At 400, a 90 coach gives +5%.'],
['leagueMomScale','League momentum strength',0,0.03,0.001,'Season form streak effect per momentum point (-10..+10). At 0.005, max gives ±5%.'],
['matchMomScale','In-match momentum strength',0,0.02,0.001,'Live 5-min match momentum effect per point (-10..+10). At 0.008, max gives ±8%.'],
['scorerOvrExp','Scorer/Assister OVR exponent',0,6,0.1,'Weights goal/assist chances by effective OVR^exponent. Higher = higher-OVR stars take more of their team\'s goals/assists; 0 = position weights only.'],
['formUnderdogMul','Underdog positive-form mult (<=76 OVR)',0.5,2.5,0.05,'Multiplier on positive player form for <=76 OVR players. 1.0 = equal for all players; 1.15 = slight hot-streak boost.'],
['freshSubBoost','Fresh substitute scoring boost',1,2.5,0.05,'Goal/assist weight multiplier for substitutes who come on during the match.'],
['outfieldPtsOvr','Match rating OVR factor (Outfield)',0,0.1,0.002,'Adds (OVR − 65) × this to outfield 1–10 match ratings. Higher = stars consistently average higher points.'],
['gkPtsOvr','Match rating OVR factor (GK)',0,0.1,0.002,'Adds (OVR − 65) × this to GK 1–10 match ratings. Higher = elite GKs clearly outscore weak GKs.'],
['coachWin','Coach score: win bonus',0,30,1,'How far above starting rating a coach\'s match score lands for a win.'],
['coachLoss','Coach score: loss penalty',0,30,1,'How far below starting rating a coach\'s match score lands for a loss.'],
['coachMargin','Coach score: per goal',0,10,0.5,'Extra coach score per goal of margin.'],
['coachCap','Coach score: margin cap (goals)',0,6,1,'Goal difference cap for coach match score.'],
['derbySmallMult','Small derby: form & momentum mult',1,6,0.5,'Amplifies player form & team momentum swings in small derbies.'],
['derbyBigMult','Big derby: form & momentum mult',1,8,0.5,'Amplifies player form & team momentum swings in big derbies.'],
['startBudgetOverride','Season 1 start budget (€M, 0 = rep)',0,500,1,'Flat Season 1 starting budget (€M) for every club (0 = club reputation default).'],
['swST','Goal weight: ST',0.1,40,0.5,'Relative chance a Striker (ST) scores a team goal.'],
['swWing','Goal weight: Wingers (AML/AMR)',0.1,40,0.5,'Relative chance an AML/AMR scores a team goal.'],
['swAMC','Goal weight: Attacking Mid (AMC)',0.1,40,0.5,'Relative chance an AMC scores a team goal.'],
['swWideMid','Goal weight: Wide Mid (ML/MR)',0.1,40,0.5,'Relative chance an ML/MR scores a team goal.'],
['swMC','Goal weight: Central Mid (MC)',0.1,40,0.5,'Relative chance an MC scores a team goal.'],
['swDM','Goal weight: Defensive Mid (DM)',0.1,40,0.5,'Relative chance a DM scores a team goal.'],
['swWB','Goal weight: Wingbacks (WBL/WBR)',0.1,40,0.5,'Relative chance a WBL/WBR scores a team goal.'],
['swFB','Goal weight: Fullbacks (DL/DR)',0.1,40,0.5,'Relative chance a DL/DR scores a team goal.'],
['swDC','Goal weight: Center-backs (DC)',0.1,40,0.5,'Relative chance a DC scores a team goal.'],
['awST','Assist weight: ST',0.1,40,0.5,'Relative chance a Striker (ST) gets an assist.'],
['awWing','Assist weight: Wingers (AML/AMR)',0.1,40,0.5,'Relative chance an AML/AMR gets an assist.'],
['awAMC','Assist weight: Attacking Mid (AMC)',0.1,40,0.5,'Relative chance an AMC gets an assist.'],
['awWideMid','Assist weight: Wide Mid (ML/MR)',0.1,40,0.5,'Relative chance an ML/MR gets an assist.'],
['awMC','Assist weight: Central Mid (MC)',0.1,40,0.5,'Relative chance an MC gets an assist.'],
['awDM','Assist weight: Defensive Mid (DM)',0.1,40,0.5,'Relative chance a DM gets an assist.'],
['awWB','Assist weight: Wingbacks (WBL/WBR)',0.1,40,0.5,'Relative chance a WBL/WBR gets an assist.'],
['awFB','Assist weight: Fullbacks (DL/DR)',0.1,40,0.5,'Relative chance a DL/DR gets an assist.'],
['awDC','Assist weight: Center-backs (DC)',0.1,40,0.5,'Relative chance a DC gets an assist.'],
['foulBase','Base total fouls per match',10,45,0.5,'Combined fouls baseline for both teams (~26.5 matches real Super Lig).'],
['foulYellowRate','Yellow card % per foul',5,40,0.5,'Chance each foul produces a yellow card (~17.5% = 1 in 5.7 fouls, ~4.6 yellows/match).'],
['foulRedRate','Straight red % per foul',0,2,0.02,'Chance each foul produces a straight red card (~0.18% = ~0.05 straight reds/match).']];
function renderSimInputs(){$('simGrid').innerHTML=`<div style="grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:6px 8px;background:var(--soft);border:1px solid var(--line);border-radius:6px"><div><b>Live Match Engine</b><br><small class="mute">Unified CM 03/04 Spatial Engine — used for 100% of AI, League, Cup, Play-off &amp; Your XI matches.</small></div><span class="chip" style="pointer-events:none;font-weight:600">Single Engine: CM 03/04 2D</span></div>`+SIM_FIELDS.map(([k,lab,mn,mx,st,desc])=>`<div><label>${lab} <input name="${k}" type="number" min="${mn}" max="${mx}" step="${st}" value="${SIM[k]}"></label><small class="mute">${desc}</small></div>`).join('')}
/* engine picker removed: unified simulateCM2D engine is always active */
function applySimSettings(vals){
  for(const[k,lab,mn,mx]of SIM_FIELDS)if(vals[k]!==undefined&&vals[k]!==''&&+vals[k]===+vals[k])SIM[k]=clamp(+vals[k],mn,mx);
  saveSim();return SIM;
}
$('simSave').onclick=()=>{const vals={};$('simGrid').querySelectorAll('input').forEach(inp=>vals[inp.name]=inp.value);
  applySimSettings(vals);if(typeof syncTestSimFromSaved==='function')syncTestSimFromSaved();$('simMsg').textContent='Saved. The next matches use these numbers.'};
$('simReset').onclick=async()=>{
  if(!(await confirmTwice('Reset all Sim settings to defaults?','Reset','Are you sure you want to overwrite your custom engine settings?','Yes, reset settings')))return;
  SIM={...SIM_DEF};saveSim();renderSimInputs();if(typeof syncTestSimFromSaved==='function')syncTestSimFromSaved();$('simMsg').textContent='Back to the original settings.';
};
const seasonTeamDivMap=s=>{const m=new Map();for(const p of db.players){if(p.s!==s)continue;const lv=(p.lg||1)===2?2:1;if(!m.has(p.t)||lv===1)m.set(p.t,lv)}return m};
const seasonAllTeams=(s,includeL3=false)=>{const dm=seasonTeamDivMap(s),res=[...dm.keys()];if(includeL3)for(const nm of getLeague3(s))if(!dm.has(nm))res.push(nm);return[...new Set(res)].sort((a,b)=>a.localeCompare(b,'tr'))};
const divTagOf=(s,name,dm)=>{const d=(dm||seasonTeamDivMap(s)).get(name);return d===1?'L1':d===2?'L2':getLeague3(s).includes(name)?'L3':''};
const seasonTeams=s=>seasonAllTeams(s,false);
const derbyAllSeasonsList=()=>[...new Set([...allSeasons(),...Object.keys(db.league3||{})])].sort((a,b)=>a===LEAGUE_SEASON?-1:b===LEAGUE_SEASON?1:b.localeCompare(a));
function matchTeamInSeason(s,name){const ts=seasonAllTeams(s,true),ex=ts.find(t=>t===name);if(ex)return ex;const k=clubMatchKey(name);return ts.find(t=>clubMatchKey(t)===k)||null}
function openMultiDerbyModal(aName,bName,defType='big'){
  const ss=derbyAllSeasonsList(),ka=clubMatchKey(aName),kb=clubMatchKey(bName);
  const elig=ss.map(s=>({s,a:matchTeamInSeason(s,aName),b:matchTeamInSeason(s,bName)})).filter(x=>x.a&&x.b&&x.a!==x.b);
  if(!elig.length){$('derbyMsg').textContent='No seasons found with both clubs.';return}
  const d=$('dlg');if(d.open)d.close();
  const rows=elig.map(({s,a,b})=>{
    const cur=findDerby(s,a,b),dm=seasonTeamDivMap(s),ta=divTagOf(s,a,dm),tb=divTagOf(s,b,dm);
    return`<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:4px 6px;border-bottom:1px dashed var(--line)"><label class="row" style="gap:5px"><input type="checkbox" data-mds="${esc(s)}"${cur?' checked':''}> <b>${esc(s)}</b> <small class="mute">(${esc(a)}${ta?' '+ta:''} vs ${esc(b)}${tb?' '+tb:''})</small></label><select data-mdtp="${esc(s)}" style="padding:2px 6px"><option value="big"${(cur||defType)==='big'?' selected':''}>Big</option><option value="small"${(cur||defType)==='small'?' selected':''}>Small</option></select></div>`;
  }).join('');
  d.innerHTML=`<h3 style="margin:0 0 6px;font-family:'Barlow Condensed',Impact,sans-serif;font-size:21px">Derby Across Seasons</h3><p class="mute" style="margin:0 0 8px"><b>${esc(aName)} vs ${esc(bName)}</b> — checked seasons where both teams exist (L1/L2/L3):</p><div class="row" style="margin-bottom:8px"><button type="button" class="chip" data-mdall="1">Check all</button><button type="button" class="chip" data-mdnone="1">Uncheck all</button></div><div class="rbox" style="max-height:240px;overflow:auto;margin-bottom:10px">${rows}</div><div class="row"><button type="button" data-v="Save" class="go">Save seasons</button><button type="button" data-v="Cancel">Cancel</button></div>`;
  d.oncancel=e=>e.preventDefault();
  d.onclick=e=>{
    if(e.target.closest('[data-mdall]')){d.querySelectorAll('[data-mds]').forEach(c=>c.checked=true);return}
    if(e.target.closest('[data-mdnone]')){d.querySelectorAll('[data-mds]').forEach(c=>c.checked=false);return}
    const v=e.target.dataset.v;if(!v)return;if(v==='Cancel'){d.close();return}
    let cnt=0;
    for(const{s,a,b}of elig){
      const list=getDerbies(s),chk=d.querySelector(`[data-mds="${CSS.escape(s)}"]`)?.checked,tp=d.querySelector(`[data-mdtp="${CSS.escape(s)}"]`)?.value||defType;
      for(let k=list.length-1;k>=0;k--){const[x,y]=list[k];if((clubMatchKey(x)===ka&&clubMatchKey(y)===kb)||(clubMatchKey(x)===kb&&clubMatchKey(y)===ka))list.splice(k,1)}
      if(chk){list.push([a,b,tp]);cnt++}
    }
    d.close();saveDerbies();renderDerbyEditor();$('derbyMsg').textContent=`Saved ${aName} vs ${bName} in ${cnt} season(s).`;if(L)drawLeague();
  };
  d.showModal();
}
function renderDerbyEditor(){
  const ds=$('derbySeason');if(!ds)return;
  const ss=derbyAllSeasonsList(),prev=ds.value;
  ds.innerHTML=ss.map(s=>`<option value="${esc(s)}">${esc(s)}</option>`).join('');
  ds.value=ss.includes(prev)?prev:(ss.includes(leagueSeason)?leagueSeason:(ss[0]||LEAGUE_SEASON));
  const s=ds.value,dm=seasonTeamDivMap(s),ts=seasonAllTeams(s,true);
  const opts=ts.map(t=>{const tg=divTagOf(s,t,dm);return`<option value="${esc(t)}">${esc(t)}${tg?` (${tg})`:''}</option>`}).join('');
  const pA=$('derbyA').value,pB=$('derbyB').value;
  $('derbyA').innerHTML=opts;$('derbyB').innerHTML=opts;
  if(ts.includes(pA))$('derbyA').value=pA;
  if(ts.includes(pB)&&pB!==$('derbyA').value)$('derbyB').value=pB;
  else if(ts.length>1)$('derbyB').value=ts[1];
  const list=getDerbies(s);
  $('derbyList').innerHTML=list.length?list.map(([a,b,tp],i)=>{const ta=divTagOf(s,a,dm),tb=divTagOf(s,b,dm);return`<div class="p"><span>${cSwatch(a)}${esc(a)}${ta?` <small class="tag">${ta}</small>`:''} vs ${cSwatch(b)}${esc(b)}${tb?` <small class="tag">${tb}</small>`:''} <span class="tag ${tp==='big'?'dbig':'dsmall'}">${tp==='big'?'Big derby':'Small derby'}</span></span><span class="row" style="gap:4px"><button type="button" data-dm="${i}">Seasons…</button><button type="button" data-dt="${i}">Switch to ${tp==='big'?'Small':'Big'}</button><button type="button" data-dd="${i}">Remove</button></span></div>`}).join(''):'<p class="mute">No derbies configured for this season yet.</p>';
}
$('derbySeason').onchange=()=>{renderDerbyEditor();$('derbyMsg').textContent=''};
$('addDerby').onclick=()=>{const s=$('derbySeason').value,a=$('derbyA').value,b=$('derbyB').value,tp=$('derbyType').value,allS=$('derbyAllSeasons')?.checked;
  if(!a||!b||a===b){$('derbyMsg').textContent='Pick two different teams.';return}
  if(allS){
    let cnt=0;
    for(const sn of derbyAllSeasonsList()){
      const ma=matchTeamInSeason(sn,a),mb=matchTeamInSeason(sn,b);if(!ma||!mb||ma===mb)continue;
      const list=getDerbies(sn),ka=clubMatchKey(ma),kb=clubMatchKey(mb);
      const ex=list.find(([x,y])=>(clubMatchKey(x)===ka&&clubMatchKey(y)===kb)||(clubMatchKey(x)===kb&&clubMatchKey(y)===ka));
      if(ex)ex[2]=tp;else list.push([ma,mb,tp]);cnt++;
    }
    saveDerbies();renderDerbyEditor();$('derbyMsg').textContent=`Saved ${a} vs ${b} (${tp}) across ${cnt} matching season(s).`;if(L)drawLeague();return;
  }
  const list=getDerbies(s),ka=clubMatchKey(a),kb=clubMatchKey(b);
  const ex=list.find(([x,y])=>(x===a&&y===b)||(x===b&&y===a)||(clubMatchKey(x)===ka&&clubMatchKey(y)===kb)||(clubMatchKey(x)===kb&&clubMatchKey(y)===ka));
  if(ex){ex[2]=tp;$('derbyMsg').textContent=`Updated ${a} vs ${b} (${tp}) in ${s}.`}
  else{list.push([a,b,tp]);$('derbyMsg').textContent=`Saved ${a} vs ${b} (${tp}) in ${s}.`}
  saveDerbies();renderDerbyEditor();if(L)drawLeague()};
$('derbyList').onclick=async e=>{const b=e.target.closest('[data-dt],[data-dd],[data-dm]');if(!b)return;
  const s=$('derbySeason').value,list=getDerbies(s);
  if(b.dataset.dm!==undefined){const d=list[+b.dataset.dm];if(d)openMultiDerbyModal(d[0],d[1],d[2]);return}
  if(b.dataset.dt!==undefined){const d=list[+b.dataset.dt];if(d)d[2]=d[2]==='big'?'small':'big';$('derbyMsg').textContent='Updated & saved derby size.'}
  else{const idx=+b.dataset.dd,d=list[idx];if(!d)return;
    if(!(await confirmTwice(`Remove derby <b>${esc(d[0])} vs ${esc(d[1])}</b> (${esc(s)})?`,'Remove',`Are you sure you want to permanently remove <b>${esc(d[0])} vs ${esc(d[1])}</b>?`,'Yes, remove derby')))return;
    list.splice(idx,1);$('derbyMsg').textContent='Derby removed & saved.'}
  saveDerbies();renderDerbyEditor();if(L)drawLeague()};
$('resetDerbies').onclick=async()=>{const s=$('derbySeason').value;
  if(!(await confirmTwice(`Restore default derbies for <b>${esc(s)}</b>?`,'Restore',`Are you sure? Custom derbies for <b>${esc(s)}</b> will be replaced.`,'Yes, restore derbies')))return;
  DERBIES[s]=DEFAULT_DERBIES[s]?JSON.parse(JSON.stringify(DEFAULT_DERBIES[s])):[];
  saveDerbies();renderDerbyEditor();$('derbyMsg').textContent=`Default derbies restored & saved for ${s}.`;if(L)drawLeague()};
/* coach editing: tap a coach in the Coaches table (or a team's panel) to rename them or set a new rating */
function applyCoachEdit(i,name,ovr){
  const t=L.teams[i],c=t.coach;
  c.n=name.trim()||c.n;c.r=clamp(Math.round(+ovr||c.r),1,99);c.startR=c.r;c.scores=[];
  return c;
}
function editCoachDialog(i){
  const t=L.teams[i],c=t.coach,d=$('dlg');
  d.innerHTML=`<p>Coach of <b>${esc(t.name)}</b></p><p><label>Name <input id="cn" value="${esc(c.n)}"></label></p><p><label>Rating (1-99) <input id="co" type="number" min="1" max="99" value="${c.r}"></label></p><p class="mute">Saving resets their season: this becomes their starting rating and their match scores start over. This edits the current season only — saved coaches are in the Coaches &amp; sim tab.</p><div class="row"><button data-v="Save" class="go">Save</button><button data-v="Cancel">Cancel</button></div>`;
  d.oncancel=e=>e.preventDefault();
  d.onclick=e=>{const v=e.target.dataset.v;if(!v)return;
    const n=d.querySelector('#cn').value,r=d.querySelector('#co').value;d.close();
    if(v==='Save'){applyCoachEdit(i,n,r);drawLeague()}};
  d.showModal();
}
$('team').onclick=e=>{const ax=e.target.closest('[data-autoxi]');if(ax){applyClubBest(+ax.dataset.autoxi);renderTeamPanel(+ax.dataset.autoxi);return}const b=e.target.closest('[data-ec]');if(b)editCoachDialog(+b.dataset.ec)};
$('coachTbl').onclick=e=>{const r=e.target.closest('tr[data-c]');if(r)editCoachDialog(+r.dataset.c)};
function computeBestXI(dv=1){
  if(!L)return[];
  const evObj=dv===2?(L.d2Events||{}):L.events,resObj=dv===2?(L.d2Results||{}):L.results,gkObj=dv===2?(L.d2Gk||{}):L.gk;
  const yr=L.year||1,sc=new Map(),as=new Map(),cs=new Map();
  const teamCs=Array(L.teams.length).fill(0),teamGa=Array(L.teams.length).fill(0);
  const bump=(m,at,nm,f)=>{const ti=+at.split('-')[0],k=ti+'|'+nm;let x=m.get(k);if(!x){x={n:nm,uid:uidFor(ti,nm),t:(L._snapNames&&L._snapNames[ti])||(L.teams[ti]?L.teams[ti].name:''),g:0,a:0};m.set(k,x)}x[f]++};
  for(const k in evObj)for(const e of evObj[k]){if(e.scorer_id)bump(sc,e.scorer_id,e.scorer_name,'g');if(e.assister_id)bump(as,e.assister_id,e.assister_name,'a')}
  for(const k in resObj){
    const[,h,a]=k.split('-').map(Number),g=resObj[k],gks=gkObj&&gkObj[k];
    teamGa[h]+=g[1];teamGa[a]+=g[0];if(g[1]===0)teamCs[h]++;if(g[0]===0)teamCs[a]++;
    for(const[sd,ti,cl]of[[0,h,g[1]===0],[1,a,g[0]===0]]){if(!cl||!L.teams[ti])continue;const gn=(gks&&gks[sd])||(L.teams[ti].lineup.find(l=>l.at==='GK')||{}).n;if(!gn)continue;const gid=ti+'|'+gn;let x=cs.get(gid);if(!x){x={n:gn,uid:uidFor(ti,gn),t:(L._snapNames&&L._snapNames[ti])||L.teams[ti].name,c:0};cs.set(gid,x)}x.c++}
  }
  const tbD=standings(dv),champIdx=tbD.length&&[...Array(L.fx.length).keys()].every(idx=>L.weekDone&&L.weekDone[idx])?tbD[0].i:-1;
  const cupW=L.cup&&L.cup.winner!==null?L.cup.winner:-1;
  const cand=new Map();
  const addC=(ti,n,uid,pos,sec,r)=>{
    const T=L.teams[ti];if(!T)return;
    const key=ti+'|'+n;if(cand.has(key))return;
    const st=L.career&&L.career[uid||n]&&L.career[uid||n].seasons&&L.career[uid||n].seasons[yr];
    const apps=st?(dv===2?(st.d2Apps||0):(st.lgApps||0)):0;
    const pts=apps?(dv===2?(st.d2Pts||0):(st.lgPts||0))/apps:5.6;
    const tPts=(ti===champIdx?9.0:0)+(ti===cupW?5.0:0);
    cand.set(key,{n,uid,t:(L._snapNames&&L._snapNames[ti])||T.name,ti,sec,pos,r:r||60,apps,avgPts:pts,tPts,g:0,a:0,cs:sec==='GK'?(cs.get(key)?.c||0):(sec==='DEF'?teamCs[ti]:0)});
  };
  L.teams.forEach((T,ti)=>{if((L._snapDivs?L._snapDivs[ti]:(T.div||1))!==dv)return;T.xi.forEach(p=>{const pos=p.at||(p.p&&p.p[0])||'MC';addC(ti,p.n,p._uid||uidFor(ti,p.n),pos,sectorOf(pos,T.form)||'MID',p.r)})});
  for(const m of[sc,as])for(const[at,x]of m){const ti=+at.split('|')[0],T=L.teams[ti];if(!T||(L._snapDivs?L._snapDivs[ti]:(T.div||1))!==dv)continue;const p=T.squad.find(q=>q.n===x.n);const pos=(p&&(p.at||(p.p&&p.p[0])))||'MC';addC(ti,x.n,(p&&p._uid)||x.uid||'',pos,sectorOf(pos,T.form)||'MID',p?p.r:60);const c=cand.get(ti+'|'+x.n);if(c){c.g+=x.g;c.a+=x.a}}
  const score=c=>c.sec==='GK'?(c.cs*4.5+(c.r-60)*0.45+(c.avgPts-5.5)*4.0+c.tPts-teamGa[c.ti]*0.08):c.sec==='DEF'?(c.g*5.0+c.a*4.0+c.cs*2.2+(c.r-60)*0.35+(c.avgPts-5.5)*3.0+c.tPts):c.sec==='MID'?(c.g*4.2+c.a*4.2+(c.r-60)*0.35+(c.avgPts-5.5)*3.5+c.tPts):(c.g*4.5+c.a*3.2+(c.r-60)*0.40+(c.avgPts-5.5)*3.5+c.tPts);
  const all=[...cand.values()].map(c=>({...c,score:score(c)}));
  const quotas={GK:1,DEF:4,MID:3,ATT:3};
  const pools={};
  for(const sec of['GK','DEF','MID','ATT']){
    const raw=all.filter(c=>c.sec===sec),qual=raw.filter(c=>c.apps>=6);
    pools[sec]=(qual.length>=quotas[sec]?qual:raw).sort((x,y)=>y.score-x.score||y.r-x.r||x.n.localeCompare(y.n,'tr'));
  }
  const picked=[...pools.GK.slice(0,1),...pools.DEF.slice(0,4),...pools.MID.slice(0,3),...pools.ATT.slice(0,3)];
  const maxPerClub=5;
  for(let guard=0;guard<6;guard++){
    const cnt={};for(const p of picked)cnt[p.ti]=(cnt[p.ti]||0)+1;
    const over=Object.entries(cnt).find(([,v])=>v>maxPerClub);
    if(!over)break;
    const badTi=+over[0];
    let bestSwap=null;
    picked.forEach((p,idx)=>{
      if(p.ti!==badTi)return;
      const alt=pools[p.sec].find(q=>!picked.includes(q)&&q.ti!==badTi&&(cnt[q.ti]||0)<maxPerClub);
      if(!alt)return;
      const margin=p.score-alt.score;
      if(!bestSwap||margin<bestSwap.margin)bestSwap={idx,alt,margin};
    });
    if(!bestSwap)break;
    picked[bestSwap.idx]=bestSwap.alt;
  }
  return picked;
}
function goalTables(){
  const dv=L.hasD2?(L.divView||1):1;
  const evObj=dv===2?(L.d2Events||{}):L.events,resObj=dv===2?(L.d2Results||{}):L.results,gkObj=dv===2?(L.d2Gk||{}):L.gk;
  const tbl=(head,rows,empty)=>rows?`<table>${head}${rows}</table>`:`<p class="mute">${empty}</p>`;
  const teamGF=Array(L.teams.length).fill(0),teamAst=Array(L.teams.length).fill(0);
  for(const k in resObj){const[,h,a]=k.split('-').map(Number),g=resObj[k];if(h<teamGF.length)teamGF[h]+=g[0];if(a<teamGF.length)teamGF[a]+=g[1]}
  const sc=new Map(),as=new Map();
  const bump=(m,at,nm,f)=>{const id=+at.split('-')[0],k=id+'|'+nm;let x=m.get(k);if(!x){x={n:nm,uid:uidFor(id,nm),ti:id,t:(L._snapNames&&L._snapNames[id])||(L.teams[id]?L.teams[id].name:''),g:0,a:0};m.set(k,x)}x[f]++};
  for(const k in evObj)for(const e of evObj[k]){
    if(e.scorer_id)bump(sc,e.scorer_id,e.scorer_name,'g');
    if(e.assister_id){bump(as,e.assister_id,e.assister_name,'a');const aid=+e.assister_id.split('-')[0];if(aid<teamAst.length)teamAst[aid]++}
  }
  const gRows=[...sc.values()].sort((x,y)=>y.g-x.g||x.n.localeCompare(y.n,'tr')).map((x,i)=>`<tr><td>${i+1}</td><td>${pBtn(x.n,x.uid)} <small>${cSwatch(L.teams[x.ti]||x.t)}${esc(x.t)}</small></td><td><b>${x.g}</b></td><td><small title="${x.g} of ${teamGF[x.ti]||0} team goals">${teamGF[x.ti]?(x.g/teamGF[x.ti]*100).toFixed(1)+'%':'—'}</small></td></tr>`).join('');
  const aRows=[...as.values()].sort((x,y)=>y.a-x.a||x.n.localeCompare(y.n,'tr')).map((x,i)=>`<tr><td>${i+1}</td><td>${pBtn(x.n,x.uid)} <small>${cSwatch(L.teams[x.ti]||x.t)}${esc(x.t)}</small></td><td><b>${x.a}</b></td><td><small title="${x.a} of ${teamAst[x.ti]||0} team assists (${teamGF[x.ti]?(x.a/teamGF[x.ti]*100).toFixed(1)+'%':'0%'} of team goals)">${teamAst[x.ti]?(x.a/teamAst[x.ti]*100).toFixed(1)+'%':'—'}</small></td></tr>`).join('');
  $('scorers').innerHTML=tbl('<tr><th>#</th><th>Player</th><th>G</th><th title="Percent of team goals">% Tm G</th></tr>',gRows,'No goals yet.');
  $('assists').innerHTML=tbl('<tr><th>#</th><th>Player</th><th>A</th><th title="Percent of team assists">% Tm A</th></tr>',aRows,'No assists yet.');
  const ga=[...new Set([...sc.keys(),...as.keys()])].map(at=>{const g=sc.get(at),a=as.get(at);return{n:(g||a).n,uid:(g||a).uid,ti:(g||a).ti,t:(g||a).t,g:g?g.g:0,a:a?a.a:0}})
    .sort((x,y)=>(y.g+y.a)-(x.g+x.a)||x.n.localeCompare(y.n,'tr'))
    .map((x,i)=>`<tr><td>${i+1}</td><td>${pBtn(x.n,x.uid)}</td><td class="tm">${cSwatch(L.teams[x.ti]||x.t)}${esc(x.t)}</td><td>${x.g}</td><td>${x.a}</td><td><b>${x.g+x.a}</b></td><td><small title="Directly involved in ${x.g+x.a} of ${teamGF[x.ti]||0} team goals">${teamGF[x.ti]?((x.g+x.a)/teamGF[x.ti]*100).toFixed(1)+'%':'—'}</small></td></tr>`).join('');
  $('gaTbl').innerHTML=tbl('<tr><th>#</th><th>Player</th><th class="tm">Team</th><th>G</th><th>A</th><th>G+A</th><th title="Share of team goals scored or assisted">% Tm G</th></tr>',ga,'No goals or assists yet.');
  const cs=new Map();
  for(const k in resObj){const[,h,a]=k.split('-').map(Number),g=resObj[k],gks=gkObj&&gkObj[k];
    for(const[side,ti,cl]of[[0,h,g[1]===0],[1,a,g[0]===0]]){if(!cl||!L.teams[ti])continue;
      const gn=(gks&&gks[side])||(L.teams[ti].lineup.find(l=>l.at==='GK')||{}).n;if(!gn)continue;
      const gid=ti+'|'+gn;let x=cs.get(gid);if(!x){x={n:gn,uid:uidFor(ti,gn),t:(L._snapNames&&L._snapNames[ti])||L.teams[ti].name,c:0};cs.set(gid,x)}x.c++}}
  const csr=[...cs.values()].sort((x,y)=>y.c-x.c||x.n.localeCompare(y.n,'tr')).map((x,i)=>`<tr><td>${i+1}</td><td>${pBtn(x.n,x.uid)}</td><td class="tm">${esc(x.t)}</td><td><b>${x.c}</b></td></tr>`).join('');
  $('csTbl').innerHTML=tbl('<tr><th>#</th><th>Goalkeeper</th><th class="tm">Team</th><th title="Matches conceded 0">CS</th></tr>',csr,'No clean sheets yet.');
  const cr=L.teams.map((t,ti)=>({t,ti})).filter(({t,ti})=>(L._snapDivs?L._snapDivs[ti]:(t.div||1))===dv).map(({t,ti})=>({c:t.coach,n:t.coach.n,t:(L._snapNames&&L._snapNames[ti])||t.name,age:t.coach.age||48,rel:Math.round(t.coach.boardRel!==undefined?t.coach.boardRel:75),o:coachOvr(t.coach),b:t.coach.r,cups:honourSummary('coach',t.coach.n)})).sort((x,y)=>y.o-x.o||x.n.localeCompare(y.n,'tr')).map((c,i)=>`<tr><td>${i+1}</td><td>${mBtn(c.c)}</td><td>${esc(c.t)}</td><td>${c.age}</td><td><b>${c.o}</b></td><td>${c.b}</td><td>${c.rel}</td><td><small>${esc(c.cups.short||'–')}</small></td></tr>`).join('');
  const mgrEvHtml=(L.mgrEvents&&L.mgrEvents.length)?`<div class="rbox" style="margin-top:8px"><small><b>Mid-season Manager Changes</b></small><div class="list" style="max-height:110px;margin-top:4px">${L.mgrEvents.slice().reverse().map(x=>`<div class="ev">${x}</div>`).join('')}</div></div>`:'';
  $('coachTbl').innerHTML=tbl('<tr><th>#</th><th>Coach</th><th>Team</th><th>Age</th><th>Rating</th><th>Base</th><th>Board</th><th>Cups</th></tr>',cr,'')+mgrEvHtml;
  const played=Object.keys(resObj).length;
  if(!played){$('bestXiTbl').innerHTML='<p class="mute">Play matches to see the Best XI.</p>';drawGaMin();return}
  const cand=new Map(),teamCs=Array(L.teams.length).fill(0),teamGa=Array(L.teams.length).fill(0);
  for(const k in resObj){const[,h,a]=k.split('-').map(Number),g=resObj[k];teamGa[h]+=g[1];teamGa[a]+=g[0];if(g[1]===0)teamCs[h]++;if(g[0]===0)teamCs[a]++}
  if(!$('bestXiTbl'))return;
  L.teams.forEach((T,ti)=>{if((L._snapDivs?L._snapDivs[ti]:(T.div||1))!==dv)return;T.xi.forEach(p=>{const pos=p.at||(p.p&&p.p[0])||'MC',sec=sectorOf(pos,T.form)||'MID',key=ti+'|'+p.n;cand.set(key,{n:p.n,uid:p._uid||'',t:T.name,ti,sec,pos,r:p.r,g:0,a:0,cs:sec==='GK'?(cs.get(key)?.c||0):(sec==='DEF'?teamCs[ti]:0)})})});
  for(const m of[sc,as])for(const[at,x]of m){const ti=+at.split('|')[0],T=L.teams[ti];if(!T||(L._snapDivs?L._snapDivs[ti]:(T.div||1))!==dv)continue;const key=ti+'|'+x.n;if(!cand.has(key)){const p=T.squad.find(q=>q.n===x.n);const pos=(p&&(p.at||(p.p&&p.p[0])))||'MC',sec=sectorOf(pos,T.form)||'MID';cand.set(key,{n:x.n,uid:(p&&p._uid)||x.uid||'',t:T.name,ti,sec,pos,r:p?p.r:60,g:0,a:0,cs:sec==='DEF'?teamCs[ti]:0})}const c=cand.get(key);c.g+=x.g;c.a+=x.a}
  const xi=computeBestXI(dv);
  const coords={GK:[[50,87]],DEF:[[15,67],[38,71],[62,71],[85,67]],MID:[[20,44],[50,48],[80,44]],ATT:[[18,17],[50,13],[82,17]]};
  const put=(sec,list)=>{
    const csPos=coords[sec];
    if(sec==='DEF'){const dl=list.find(x=>x.pos==='DL'||x.pos==='WBL'),dr=list.find(x=>x.pos==='DR'||x.pos==='WBR'),rest=list.filter(x=>x!==dl&&x!==dr);list=[dl||rest.shift(),rest.shift(),rest.shift(),dr||rest.shift()].filter(Boolean)}
    if(sec==='ATT'){const aml=list.find(x=>x.pos==='AML'||x.pos==='ML'),amr=list.find(x=>x.pos==='AMR'||x.pos==='MR'),rest=list.filter(x=>x!==aml&&x!==amr);list=[aml||rest.shift(),rest.shift(),amr||rest.shift()].filter(Boolean)}
    return list.map((c,i)=>{const[l,t]=csPos[i]||[50,50];const st=c.sec==='GK'?`${c.cs} CS`:c.sec==='DEF'?`${c.g}G ${c.a}A ${c.cs}CS`:`${c.g}G ${c.a}A`;return`<div class="bslot" style="left:${l}%;top:${t}%"><b>${pBtn(c.n,c.uid)}</b><small>${esc(c.t)}</small><span>${st}</span></div>`}).join('');
  };
  $('bestXiTbl').innerHTML='<div class="bpitch">'+put('GK',xi.filter(c=>c.sec==='GK'))+put('DEF',xi.filter(c=>c.sec==='DEF'))+put('MID',xi.filter(c=>c.sec==='MID'))+put('ATT',xi.filter(c=>c.sec==='ATT'))+'</div><p class="mute" style="margin-top:6px">4-3-3 Team of the Season from goals, assists, and clean sheets.</p>';
  drawGaMin();
}
function computePosHistory(div=1){
  const resObj=div===2?(L.d2Results||{}):L.results,fxArr=div===2?(L.d2Fx||[]):L.fx;
  const playedW=fxArr.map((wk,w)=>wk.length&&wk.some(([h,a])=>resObj[`${w}-${h}-${a}`])?w:-1).filter(w=>w>=0);
  if(!playedW.length)return{weeks:[],pos:[],divTeams:[]};
  const idxMap=new Map(),T=[],divTeams=[];
  L.teams.forEach((t,i)=>{const dv0=L._snapDivs?L._snapDivs[i]:(t.div||1),nm0=(L._snapNames&&L._snapNames[i])||t.name;if(dv0===div){idxMap.set(i,T.length);divTeams.push(i);T.push({i,name:nm0,P:0,W:0,D:0,L:0,GF:0,GA:0,Pts:L._snapTables?0:-(t.pointDeduction||0)})}});
  const maxW=playedW[playedW.length-1],playedSet=new Set(playedW),weeks=[],pos=[];
  for(let w=0;w<=maxW;w++){
    for(const[h,a]of fxArr[w]){const g=resObj[`${w}-${h}-${a}`];if(!g)continue;
      const th=T[idxMap.get(h)],ta=T[idxMap.get(a)];if(!th||!ta)continue;
      for(const[tm,f,v]of[[th,g[0],g[1]],[ta,g[1],g[0]]]){tm.P++;tm.GF+=f;tm.GA+=v;f>v?(tm.W++,tm.Pts+=3):f<v?tm.L++:(tm.D++,tm.Pts++)}}
    if(!playedSet.has(w))continue;
    const h2h=new Map(),groups={};
    for(const t of T)(groups[t.Pts]=groups[t.Pts]||[]).push(t);
    for(const grp of Object.values(groups)){if(grp.length<2)continue;const inTie=new Set(grp.map(x=>x.i));
      for(let ww=0;ww<=w;ww++)for(const[hh,aa]of fxArr[ww]){const g=resObj[`${ww}-${hh}-${aa}`];if(!g||!inTie.has(hh)||!inTie.has(aa))continue;h2h.set(hh,(h2h.get(hh)||0)+g[0]-g[1]);h2h.set(aa,(h2h.get(aa)||0)+g[1]-g[0])}}
    const ord=[...T].sort((a,b)=>b.Pts-a.Pts||(h2h.get(b.i)||0)-(h2h.get(a.i)||0)||(b.GF-b.GA)-(a.GF-a.GA)||b.GF-a.GF||a.name.localeCompare(b.name,'tr'));
    const rk={};ord.forEach((t,idx)=>rk[t.i]=idx+1);
    weeks.push(w);pos.push(rk);
  }
  return{weeks,pos,divTeams};
}
function drawPosChart(){
  const el=$('posChart');if(!el||!L)return;
  const dv=L.hasD2?(L.divView||1):1;
  $('posTopBtn').setAttribute('aria-pressed',!posShowAll);
  $('posAllBtn').setAttribute('aria-pressed',posShowAll);
  const{weeks,pos,divTeams}=computePosHistory(dv);
  if(!weeks.length){el.innerHTML='<p class="mute">Play at least one week to see the position chart.</p>';return}
  const n=divTeams.length,W=860,H=350,padL=40,padR=136,padT=18,padB=32,pw=W-padL-padR,ph=H-padT-padB;
  const totW=L.fx.length,xOf=w=>padL+(totW<=1?pw/2:w/(totW-1)*pw),yOf=r=>padT+(n<=1?ph/2:(r-1)/(n-1)*ph);
  const col=i=>i===L.me?'#d0102f':`hsl(${Math.round((i*137.508)%360)},68%,46%)`;
  const lastRanks=pos[pos.length-1];
  const top6=new Set(divTeams.map(i=>[lastRanks[i],i]).sort((a,b)=>a[0]-b[0]).slice(0,6).map(x=>x[1]));
  const vis=i=>posPin.size?posPin.has(i):(posShowAll||i===L.me||top6.has(i));
  let grid='';
  if(n>=6){const ry=yOf(n-2)-ph/(2*(n-1));grid+=`<rect x="${padL}" y="${ry.toFixed(1)}" width="${pw}" height="${(padT+ph-ry+4).toFixed(1)}" fill="#e0455a14"/>`}
  const yTicks=new Set([1,n]);for(let r=1;r<=n;r++)if(n<=10||r%2===1||r===n)yTicks.add(r);
  for(const r of[...yTicks].sort((a,b)=>a-b)){const y=yOf(r);grid+=`<line x1="${padL}" y1="${y.toFixed(1)}" x2="${padL+pw}" y2="${y.toFixed(1)}" stroke="var(--line)" stroke-dasharray="3 3"/><text x="${padL-6}" y="${(y+4).toFixed(1)}" text-anchor="end" font-size="11" fill="var(--mute)">#${r}</text>`}
  const step=totW>20?4:totW>10?2:1;
  for(let w=0;w<totW;w++)if(w===0||w===totW-1||(w+1)%step===0){const x=xOf(w);grid+=`<text x="${x.toFixed(1)}" y="${H-10}" text-anchor="middle" font-size="11" fill="var(--mute)">W${w+1}</text>`}
  let lines='',dots='',labels=[];
  const order=[...divTeams].sort((a,b)=>(vis(a)?1:0)-(vis(b)?1:0)||(a===L.me?1:b===L.me?-1:0));
  for(const i of order){
    const show=vis(i),c=col(i),sw=i===L.me?3.2:show?2.1:1.1,op=show?1:0.16;
    const pts=weeks.map((w,wi)=>`${xOf(w).toFixed(1)},${yOf(pos[wi][i]).toFixed(1)}`).join(' ');
    if(weeks.length>1)lines+=`<polyline fill="none" stroke="${c}" stroke-width="${sw}" stroke-opacity="${op}" stroke-linejoin="round" stroke-linecap="round" points="${pts}"><title>${esc(L.teams[i].name)}</title></polyline>`;
    if(show)weeks.forEach((w,wi)=>{const r=pos[wi][i],_tn=(L._snapNames&&L._snapNames[i])||L.teams[i].name,tip=`<b>${esc(_tn)}</b><br>Week ${w+1}: <b>#${r}</b>`;dots+=`<circle cx="${xOf(w).toFixed(1)}" cy="${yOf(r).toFixed(1)}" r="${i===L.me?3.4:2.5}" fill="${c}"/><circle cx="${xOf(w).toFixed(1)}" cy="${yOf(r).toFixed(1)}" r="7" fill="transparent" data-tip="${esc(tip)}"/>`});
    if(show)labels.push({i,y:yOf(lastRanks[i]),r:lastRanks[i],c,name:(L._snapNames&&L._snapNames[i])||L.teams[i].name});
  }
  labels.sort((a,b)=>a.y-b.y);
  for(let k=1;k<labels.length;k++)if(labels[k].y-labels[k-1].y<13)labels[k].y=labels[k-1].y+13;
  const lastX=xOf(weeks[weeks.length-1]);
  const lblSvg=labels.map(lb=>`<text x="${(lastX+7).toFixed(1)}" y="${(lb.y+4).toFixed(1)}" font-size="11" font-weight="${lb.i===L.me?700:600}" fill="${lb.c}">#${lb.r} ${esc(lb.name)}</text>`).join('');
  const leg=[...divTeams].sort((a,b)=>lastRanks[a]-lastRanks[b]).map(i=>`<button type="button" class="chip" data-pchi="${i}" aria-pressed="${posPin.has(i)}"><i style="background:${col(i)}"></i>#${lastRanks[i]} ${esc((L._snapNames&&L._snapNames[i])||L.teams[i].name)}</button>`).join('');
  el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block">${grid}${lines}${dots}${lblSvg}</svg><div class="cleg">${leg}</div>`;
}
$('posTopBtn').onclick=()=>{posShowAll=false;posPin.clear();drawPosChart()};
$('posAllBtn').onclick=()=>{posShowAll=true;posPin.clear();drawPosChart()};
$('posChart').onclick=e=>{const b=e.target.closest('[data-pchi]');if(!b)return;const i=+b.dataset.pchi;if(posPin.has(i))posPin.delete(i);else posPin.add(i);drawPosChart()};

function computeSeasonEngineStats(){
  if(!L)return null;
  const dv=L.hasD2?(L.divView||1):1;
  const resObj=dv===2?(L.d2Results||{}):L.results,snObj=dv===2?(L.d2Snap||{}):L.snap,evObj=dv===2?(L.d2Events||{}):L.events;
  const keys=Object.keys(resObj);
  let m=0,hw=0,dr=0,aw=0,hg=0,ag=0,hxg=0,axg=0,fl=0,yc=0,hyc=0,ayc=0,rc=0,rc2=0,inj=0,subs=0,cs=0,z0=0,hi4=0;
  let dM=0,dG=0,dC=0,nM=0,nG=0,nC=0,bigDiff=-1,bigLbl='',hiTot=-1,hiLbl='',extM=0,gFoot=0,gHed=0,gPen=0,gFk=0;const exS=new Array(16).fill(0);
  for(const k of keys){
    const[,h,a]=k.split('-').map(Number),[g0,g1]=resObj[k];
    m++;hg+=g0;ag+=g1;
    if(g0>g1)hw++;else if(g0<g1)aw++;else dr++;
    if(g0===0)cs++;if(g1===0)cs++;
    if(g0===0&&g1===0)z0++;if(g0+g1>=4)hi4++;
    const sn=snObj&&snObj[k];
    if(sn&&sn.stats){hxg+=sn.stats.xg[0];axg+=sn.stats.xg[1];if(sn.stats.fouls)fl+=sn.stats.fouls[0]+sn.stats.fouls[1]}if(sn&&sn.ext2d){extM++;for(let ei=0;ei<16;ei++)exS[ei]+=(sn.ext2d[ei]||0)+(sn.ext2d[ei+16]||0)}
    const ev=evObj[k]||[];let mc=0;
    for(const e of ev){
      if(e.type==='yellow'){yc++;mc++;if(e.team==='home')hyc++;else ayc++}
      else if(e.type==='red_card'){rc++;mc++}
      else if(e.type==='second_yellow'){rc2++;mc++}
      else if(e.type==='injury')inj++;
      else if(e.type==='sub')subs++;else if(!e.type){if(e.body==='header')gHed++;else if(e.body==='penalty')gPen++;else if(e.body==='fk')gFk++;else gFoot++}
    }
    const dk=(sn&&sn.derby)||derbyOf(h,a);
    if(dk){dM++;dG+=g0+g1;dC+=mc}else{nM++;nG+=g0+g1;nC+=mc}
    const diff=Math.abs(g0-g1),totG=g0+g1;
    if(diff>bigDiff){bigDiff=diff;bigLbl=`${L.teams[h].name} ${g0}-${g1} ${L.teams[a].name}`}
    if(totG>hiTot){hiTot=totG;hiLbl=`${L.teams[h].name} ${g0}-${g1} ${L.teams[a].name}`}
  }
  const cupMs=L.cup?Object.values(L.cup.matches):[];
  let cM=cupMs.length,cG=0,cEt=0,cPen=0,cYc=0,cRc=0;
  for(const cm of cupMs){cG+=cm.g[0]+cm.g[1];if(cm.et)cEt++;if(cm.penSO)cPen++;for(const e of(L.cup.events[cm.id]||[])){if(e.type==='yellow')cYc++;else if(e.type==='red_card'||e.type==='second_yellow')cRc++}}
  const hPts=m?(hw*3+dr)/m:0,aPts=m?(aw*3+dr)/m:0,gpm=m?(hg+ag)/m:0,xgpm=m?(hxg+axg)/m:0,trInj=(L.injLog||[]).length;
  return{m,hw,dr,aw,hg,ag,hxg,axg,fl,yc,hyc,ayc,rcTot:rc+rc2,rc,rc2,inj,trInj,subs,cs,z0,hi4,hPts,aPts,gpm,xgpm,dM,dG,dC,nM,nG,nC,bigLbl,hiLbl,cM,cG,cEt,cPen,cYc,cRc,extM,exS,gFoot,gHed,gPen,gFk};
}
function drawEngineStats(){
  const el=$('engineStatsCard');if(!el||!L)return;
  const s=computeSeasonEngineStats();
  if(!s||!s.m){el.innerHTML='<h2>Match Engine Statistics</h2><p class="mute">Play matches to inspect match engine averages (home/away PPM, goals/match, xG, cards, injuries).</p>';return}
  const f2=v=>v.toFixed(2),pct=(a,b)=>b?Math.round(a/b*100)+'%':'0%';
  const allDone=[...Array(L.fx.length).keys()].every(idx=>L.weekDone&&L.weekDone[idx]);
  const histRows=Object.values(L.engineHist||{}).sort((a,b)=>b.year-a.year).map(h=>`<tr><td>S${h.year} (${esc(h.season)})</td><td>${h.m}</td><td>${h.hPts.toFixed(2)} / ${h.aPts.toFixed(2)}</td><td>${h.gpm.toFixed(2)}</td><td>${h.xgpm.toFixed(2)}</td><td>${(h.yc/h.m).toFixed(2)}</td><td>${(h.rcTot/h.m).toFixed(2)}</td><td>${(h.inj/h.m).toFixed(2)}</td></tr>`).join('');
  el.innerHTML=`<div class="row" style="justify-content:space-between;margin-bottom:8px"><h2 style="margin:0">Match Engine Statistics ${allDone?'(Season Complete)':'(Live)'}</h2><span class="badge ${allDone?'ok':''}">${s.m} League Matches</span></div>`
    +`<div class="secgrid">`
    +`<div class="secbox"><small>Home PPM / Away PPM</small><b>${f2(s.hPts)} / ${f2(s.aPts)}</b><small class="mute">${pct(s.hw,s.m)} H · ${pct(s.dr,s.m)} D · ${pct(s.aw,s.m)} A</small></div>`
    +`<div class="secbox"><small>Goals / Match (vs xG)</small><b>${f2(s.gpm)} <small class="mute">(${f2(s.xgpm)} xG)</small></b><small class="mute">H ${f2(s.hg/s.m)} · A ${f2(s.ag/s.m)}</small></div>`
    +`<div class="secbox"><small>Yellow Cards / Fouls</small><b>${f2(s.yc/s.m)}Y · ${f2((s.fl||0)/s.m)}F</b><small class="mute">H ${f2(s.hyc/s.m)} · A ${f2(s.ayc/s.m)} (${s.yc?((s.fl||0)/s.yc).toFixed(1):'-'} F/Y)</small></div>`
    +`<div class="secbox"><small>Red Cards</small><b>${s.rcTot} <small class="mute">(${f2(s.rcTot/s.m)}/m)</small></b><small class="mute">${s.rc} straight · ${s.rc2} 2nd-Y</small></div>`
    +`</div>`
    +`<div class="secgrid">`
    +`<div class="secbox"><small>Injuries (Match + Train)</small><b>${s.inj+(s.trInj||0)} <small class="mute">(${s.inj}M + ${s.trInj||0}T)</small></b></div>`
    +`<div class="secbox"><small>Subs / Match</small><b>${f2(s.subs/s.m)}</b></div>`
    +`<div class="secbox"><small>Clean Sheets / 0-0 / 4+G</small><b>${pct(s.cs,s.m*2)} / ${pct(s.z0,s.m)} / ${pct(s.hi4,s.m)}</b></div>`
    +`<div class="secbox"><small>Derby vs Normal</small><b>${s.dM?`${f2(s.dG/s.dM)}G · ${f2(s.dC/s.dM)}C`:'—'}</b><small class="mute">${s.nM?`Normal: ${f2(s.nG/s.nM)}G · ${f2(s.nC/s.nM)}C`:''}</small></div>`
    +`</div>`
    +`<p class="mute" style="margin:6px 0 0;font-size:13px"><b>Biggest margin:</b> ${esc(s.bigLbl)} · <b>Highest scoring:</b> ${esc(s.hiLbl)}${s.cM?` · <b>Turkish Cup (${s.cM}m):</b> ${f2(s.cG/s.cM)} G/m, ${s.cEt} ET, ${s.cPen} Pens, ${f2((s.cYc+s.cRc)/s.cM)} cards/m`:''}</p>`
    +(s.extM?`<div class="secgrid" style="margin-top:6px"><div class="secbox"><small>Shots · SOT% · Save/SOT</small><b>${(s.exS[0]/s.extM).toFixed(1)}/m · ${pct(s.exS[1],s.exS[0])}</b><small class="mute">Save/SOT ${pct(s.exS[15],s.exS[1])} · G/SOT ${pct(s.hg+s.ag,s.exS[1])}</small></div><div class="secbox"><small>Passes (Tm/m · Acc%)</small><b>${(s.exS[2]/(s.extM*2)).toFixed(0)} (${pct(s.exS[3],s.exS[2])})</b><small class="mute">Cro ${(s.exS[4]/(s.extM*2)).toFixed(1)} · Drb ${(s.exS[5]/(s.extM*2)).toFixed(1)}</small></div><div class="secbox"><small>Tck+Int · Aer (Tm/m)</small><b>${((s.exS[6]+s.exS[7])/(s.extM*2)).toFixed(1)} · ${(s.exS[8]/(s.extM*2)).toFixed(1)}</b><small class="mute">Cor ${(s.exS[10]/s.extM).toFixed(1)} · FK ${(s.exS[11]/s.extM).toFixed(1)} · Off ${(s.exS[13]/s.extM).toFixed(1)}</small></div><div class="secbox"><small>Goal Types (${s.gFoot+s.gHed+s.gPen+s.gFk}G)</small><b>Ft ${pct(s.gFoot,s.hg+s.ag)} · Hd ${pct(s.gHed,s.hg+s.ag)}</b><small class="mute">Pk ${pct(s.gPen,s.hg+s.ag)} · FK ${pct(s.gFk,s.hg+s.ag)} · Pen/m ${(s.exS[12]/s.extM).toFixed(2)}</small></div></div>`:'')
    +(histRows?`<h3 style="margin:12px 0 4px;font-family:'Barlow Condensed',Impact,sans-serif;font-size:19px">Previous Seasons Comparison</h3><div class="wide"><table><tr><th>Season</th><th>M</th><th>H/A PPM</th><th>G/M</th><th>xG/M</th><th>YC/M</th><th>RC/M</th><th>Inj/M</th></tr>${histRows}</table></div>`:'');
}


function teamCupResult(ti){
  if(!L||!L.cup)return'—';
  const c=L.cup;
  if(c.winner===ti)return'🏆 Winners';
  for(let ri=c.rounds.length-1;ri>=0;ri--){
    const rd=c.rounds[ri];
    for(const t of rd.ties)if(t.a===ti||t.b===ti){
      if(t.winner!==null&&t.winner!==ti)return rd.name==='Final'?'🥈 Final (Runners-up)':`❌ ${rd.name}`;
      if(t.winner===null)return`⏳ ${rd.name}`;
    }
  }
  for(const t of(c.prelim||[]))if((t.a===ti||t.b===ti)&&t.winner!==null&&t.winner!==ti)return'❌ Qualifying';
  return'—';
}

function addPlAward(name,yr,ss,shortTag,fullLabel,stat){
  const c=ensureCareer(name);if(!c)return;
  if(!c.awards.some(a=>a.year===yr&&a.label===fullLabel))c.awards.push({year:yr,season:ss,label:fullLabel,stat});
  const st=c.seasons[yr];if(st&&!st.awards.includes(shortTag))st.awards.push(shortTag);
}
function recordHonours(){
  if(!L)return;
  L.honours=L.honours||[];L.seasonAwards=L.seasonAwards||{};
  const yr=L.year||1,ss=L.season||leagueSeason;
  const sa=(L.seasonAwards[yr]=L.seasonAwards[yr]||{year:yr,season:ss});
  if(L.cup&&L.cup.winner!==null&&!L.cup._recorded){
    const T=L.teams[L.cup.winner];
    L.honours.push({year:yr,season:ss,comp:'Turkish Cup',team:T.name,coach:T.coach.n,coachId:T.coach.id||''});
    if(T.coach){T.coach.trophies=T.coach.trophies||{sl:0,cup:0,list:[]};T.coach.trophies.cup++;T.coach.trophies.list.push({year:yr,season:ss,comp:'Turkish Cup',team:T.name});T.coach.boardRel=clamp((T.coach.boardRel||75)+12,0,100);T.coach.history.push({year:yr,season:ss,team:T.name,event:'Won Turkish Cup',detail:'Board thrilled (+12 relation)'})}
    L.cup._recorded=true;
    for(const p of T.squad){const cr=ensureCareer(p,T.name);if(cr){cr.trophies.cup++;cr.trophies.list.push({year:yr,season:ss,comp:'Turkish Cup',team:T.name})}}
    if(L.career){
      const cupC=[];for(const uid in L.career){const c=L.career[uid],st=c.seasons[yr];if(st&&st.cpG>0)cupC.push({uid,n:c.name||uid,t:st.teams[st.teams.length-1]||'',g:st.cpG})}
      cupC.sort((x,y)=>y.g-x.g);if(cupC.length){const top=cupC.filter(x=>x.g===cupC[0].g);sa.cupScorer=top;top.forEach(x=>addPlAward(x.uid,yr,ss,'🏆 Cup Top Scorer','🏆 Cup Top Scorer',`${x.g}G`))}
    }
  }
  const allDone=[...Array(L.fx.length).keys()].every(idx=>L.weekDone&&L.weekDone[idx]);
  if(allDone&&!L._lgRecorded){
    const tbl=standings(1),T=L.teams[tbl[0].i];
    L.honours.push({year:yr,season:ss,comp:'Süper Lig',team:T.name,coach:T.coach.n,coachId:T.coach.id||''});
    if(T.coach){T.coach.trophies=T.coach.trophies||{sl:0,cup:0,list:[]};T.coach.trophies.sl++;T.coach.trophies.list.push({year:yr,season:ss,comp:'Süper Lig',team:T.name});T.coach.boardRel=clamp((T.coach.boardRel||75)+18,0,100);T.coach.history.push({year:yr,season:ss,team:T.name,event:'Won Süper Lig',detail:'Champions (+18 relation)'})}
    if(L.hasD2){const tb2=standings(2);if(tb2.length)L.honours.push({year:yr,season:ss,comp:'2nd League',team:L.teams[tb2[0].i].name,coach:L.teams[tb2[0].i].coach.n,coachId:L.teams[tb2[0].i].coach.id||''})}
    L._lgRecorded=true;
    for(const p of T.squad){const cr=ensureCareer(p,T.name);if(cr){cr.trophies.sl++;cr.trophies.list.push({year:yr,season:ss,comp:'Süper Lig',team:T.name})}}
    const es=computeSeasonEngineStats();if(es){L.engineHist=L.engineHist||{};L.engineHist[yr]={year:yr,season:ss,...es}}
    if(L.career){
      const minApp=Math.max(1,Math.ceil(34*0.60)),minMins=Math.max(90,Math.round(34*90*0.50)),all=[],gks=[];
      for(const uid in L.career){
        const c=L.career[uid],st=c.seasons[yr];if(!st||!st.lgApps)continue;
        const avg=st.lgPts/st.lgApps,tm=st.teams[st.teams.length-1]||'',r=st.rEnd||st.rStart||60;
        const gkA=st.lgGkApps!==undefined?st.lgGkApps:(st.gkApps||0);
        const rec={uid,n:c.name||uid,t:tm,r,avg,apps:st.lgApps,mins:st.lgMins||0,motm:st.lgMotm||0,g:st.lgG,a:st.lgA,cs:st.lgCS,ga:st.lgGA,gk:gkA>st.lgApps/2};
        all.push(rec);if(rec.gk)gks.push(rec);
      }
      const awScore=x=>x.avg+(x.r-65)*(x.gk?0.022:0.016);
      const qAllM=all.filter(x=>x.apps>=minApp&&x.mins>=minMins),qAllA=all.filter(x=>x.apps>=minApp);
      const pPool=qAllM.length?qAllM:(qAllA.length?qAllA:all);
      pPool.sort((x,y)=>awScore(y)-awScore(x)||y.motm-x.motm||(y.g+y.a)-(x.g+x.a)||y.mins-x.mins||y.apps-x.apps);
      if(pPool.length){const w=pPool[0];sa.poty={uid:w.uid,n:w.n,t:w.t,avg:+w.avg.toFixed(2),motm:w.motm};addPlAward(w.uid,yr,ss,'🏆 POTY','🏆 Player of the Year',`${w.avg.toFixed(2)} avg`)}
      const qGkM=gks.filter(x=>x.apps>=minApp&&x.mins>=minMins),qGkA=gks.filter(x=>x.apps>=minApp);
      const gPool=qGkM.length?qGkM:(qGkA.length?qGkA:gks);
      gPool.sort((x,y)=>awScore(y)-awScore(x)||y.cs-x.cs||x.ga-y.ga||y.mins-x.mins||y.apps-x.apps);
      if(gPool.length){const w=gPool[0];sa.gkoty={uid:w.uid,n:w.n,t:w.t,avg:+w.avg.toFixed(2),cs:w.cs};addPlAward(w.uid,yr,ss,'🧤 GKOTY','🧤 Goalkeeper of the Year',`${w.avg.toFixed(2)} avg`)}
      const sc=all.filter(x=>x.g>0).sort((x,y)=>y.g-x.g);if(sc.length){const top=sc.filter(x=>x.g===sc[0].g);sa.topScorer=top;top.forEach(x=>addPlAward(x.uid,yr,ss,'⚽ Top Scorer','⚽ League Top Scorer',`${x.g}G`))}
      const as=all.filter(x=>x.a>0).sort((x,y)=>y.a-x.a);if(as.length){const top=as.filter(x=>x.a===as[0].a);sa.topAssist=top;top.forEach(x=>addPlAward(x.uid,yr,ss,'🎯 Top Assister','🎯 League Top Assister',`${x.a}A`))}
    }
    {
      const scB=new Map(),asB=new Map(),csB=new Map(),tCs=Array(L.teams.length).fill(0),tGa=Array(L.teams.length).fill(0);
      const bumpB=(m,at,nm,f)=>{const ti=+at.split('-')[0],k=ti+'|'+nm;let x=m.get(k);if(!x){x={n:nm,uid:uidFor(ti,nm),t:L.teams[ti]?L.teams[ti].name:'',ti,g:0,a:0};m.set(k,x)}x[f]++};
      for(const k in L.events)for(const e of L.events[k]){if(e.scorer_id)bumpB(scB,e.scorer_id,e.scorer_name,'g');if(e.assister_id)bumpB(asB,e.assister_id,e.assister_name,'a')}
      for(const k in L.results){const[,h,a]=k.split('-').map(Number),g=L.results[k],gks=L.gk&&L.gk[k];tGa[h]+=g[1];tGa[a]+=g[0];if(g[1]===0)tCs[h]++;if(g[0]===0)tCs[a]++;for(const[sd,ti,cl]of[[0,h,g[1]===0],[1,a,g[0]===0]]){if(!cl||!L.teams[ti])continue;const gn=(gks&&gks[sd])||(L.teams[ti].lineup.find(l=>l.at==='GK')||{}).n;if(!gn)continue;const gid=ti+'|'+gn;let x=csB.get(gid);if(!x){x={n:gn,uid:uidFor(ti,gn),t:L.teams[ti].name,c:0};csB.set(gid,x)}x.c++}}
      const candB=new Map();
      L.teams.forEach((T,ti)=>{if((T.div||1)!==1)return;T.xi.forEach(p=>{const pos=p.at||(p.p&&p.p[0])||'MC',sec=sectorOf(pos,T.form)||'MID',k=ti+'|'+p.n;candB.set(k,{n:p.n,uid:p._uid||uidFor(ti,p.n),t:T.name,ti,sec,pos,r:p.r,g:0,a:0,cs:sec==='GK'?(csB.get(k)?.c||0):(sec==='DEF'?tCs[ti]:0)})})});
      for(const m of[scB,asB])for(const[at,x]of m){const ti=+at.split('|')[0],T=L.teams[ti];if(!T||(T.div||1)!==1)continue;const k=ti+'|'+x.n;if(!candB.has(k)){const p=T.squad.find(q=>q.n===x.n);const pos=(p&&(p.at||(p.p&&p.p[0])))||'MC',sec=sectorOf(pos,T.form)||'MID';candB.set(k,{n:x.n,uid:(p&&p._uid)||x.uid||'',t:T.name,ti,sec,pos,r:p?p.r:60,g:0,a:0,cs:sec==='DEF'?tCs[ti]:0})}const c=candB.get(k);c.g+=x.g;c.a+=x.a}
      const ptsB=c=>c.sec==='GK'?(c.cs*6-tGa[c.ti]*0.1):c.sec==='DEF'?(c.g*5+c.a*4+c.cs*2):c.sec==='MID'?(c.g*4+c.a*4):(c.g*4+c.a*3);
      const pkB=(sec,n)=>[...candB.values()].filter(c=>c.sec===sec).sort((x,y)=>ptsB(y)-ptsB(x)||y.r-x.r||x.n.localeCompare(y.n,'tr')).slice(0,n);
      const xi=computeBestXI(1);
      if(xi.length){sa.bestXi=xi.map(c=>({uid:c.uid,n:c.n,t:c.t,pos:c.pos}));xi.forEach(c=>addPlAward(c.uid||c.n,yr,ss,'TOTS','Team of the Season',c.pos))}
    }
    const cupW=L.cup?L.cup.winner:null,tb2=L.hasD2?standings(2):[];
    const n1=tbl.length,half1=Math.ceil(n1/2);
    L.teams.forEach((t,ti)=>{
      const div=t.div||1,notes=[];
      t.rep=t.rep||5;t.repProg=t.repProg||{slWins:0,cupWins:0,dryStreak:0,lowHalf:0};t.d2RepProg=t.d2RepProg||{playoffs:0,top2:0};t.repHistory=t.repHistory||[];
      if(div===1){
        const idx=tbl.findIndex(x=>x.i===ti),pos=idx+1,row=tbl[idx],wonSL=(ti===tbl[0].i),wonCup=(ti===cupW);
        if(wonSL){t.repProg.slWins++;if(t.repProg.slWins>=3){t.repProg.slWins=0;if(t.rep<10){t.rep++;notes.push('+1 rep (3 SL titles)')}}}
        if(wonCup){t.repProg.cupWins++;if(t.repProg.cupWins>=3){t.repProg.cupWins=0;if(t.rep<10){t.rep++;notes.push('+1 rep (3 Cups)')}}}
        if(wonSL||wonCup)t.repProg.dryStreak=0;else{t.repProg.dryStreak++;if(t.repProg.dryStreak>=3){t.repProg.dryStreak=0;if(t.rep>5){t.rep--;notes.push('-1 rep (3 trophyless)')}}}
        if(n1>=2&&pos>half1){t.repProg.lowHalf++;if(t.repProg.lowHalf>=2){t.repProg.lowHalf=0;if(t.rep>REP_FLOOR){t.rep=Math.max(REP_FLOOR,t.rep-1);notes.push(`-1 rep (2× lower half)`)}}}
        const out1=wonSL?'🏆 Champions':(L.hasD2&&n1>=6&&pos>=n1-2?'⬇️ Relegated to 2nd League':'');
        t.repHistory.push({year:yr,season:ss,div:1,pos,nTeams:n1,W:row?row.W:0,D:row?row.D:0,L:row?row.L:0,GF:row?row.GF:0,GA:row?row.GA:0,Pts:row?row.Pts:0,cupStage:teamCupResult(ti),rep:t.rep,outcome:out1,notes});
      }else{
        const idx=tb2.findIndex(x=>x.i===ti),pos=idx+1,row=tb2[idx],wonCup=(ti===cupW);
        const poWin=(L.d2Playoffs&&L.d2Playoffs.winner!==null)?L.d2Playoffs.winner:null;
        if(wonCup){t.repProg.cupWins++;if(t.repProg.cupWins>=3){t.repProg.cupWins=0;if(t.rep<10){t.rep++;notes.push('+1 rep (3 Cups)')}}}
        if(t.rep>3){t.rep--;notes.push('-1 rep (2nd League)')}
        if(pos>=3&&pos<=6){t.d2RepProg.playoffs++;if(t.d2RepProg.playoffs>=3){t.d2RepProg.playoffs=0;if(t.rep<3){t.rep++;notes.push('+1 rep (3× D2 Playoffs, max 3)')}}}
        if(pos>=1&&pos<=2){t.d2RepProg.top2++;if(t.d2RepProg.top2>=3){t.d2RepProg.top2=0;if(t.rep<3){t.rep++;notes.push('+1 rep (3× D2 Top-2, max 3)')}}}
        const n2=tb2.length,out2=pos===1?'🏆 2nd League Champions (Promoted)':pos===2?'⬆️ Promoted to 1st League':ti===poWin?'⬆️ Playoff Winners (Promoted)':(pos>=3&&pos<=6)?'Playoffs':(n2>=6&&pos>=n2-2&&ti!==L.me?'⬇️ Relegated to 3rd League':'');
        t.repHistory.push({year:yr,season:ss,div:2,pos,nTeams:n2,W:row?row.W:0,D:row?row.D:0,L:row?row.L:0,GF:row?row.GF:0,GA:row?row.GA:0,Pts:row?row.Pts:0,cupStage:teamCupResult(ti),rep:t.rep,outcome:out2,notes});
      }
    });
  }
}
function honourSummary(kind,name){
  const list=(L&&L.honours||[]).filter(h=>h[kind]===name&&(h.comp==='S\u00fcper Lig'||h.comp==='Turkish Cup'));
  const sl=list.filter(h=>h.comp==='Süper Lig').map(h=>h.season),cp=list.filter(h=>h.comp==='Turkish Cup').map(h=>h.season);
  const parts=[];
  if(sl.length)parts.push(`${sl.length}× Süper Lig (${sl.join(', ')})`);
  if(cp.length)parts.push(`${cp.length}× Turkish Cup (${cp.join(', ')})`);
  const sh=[];if(sl.length)sh.push(`${sl.length} SL`);if(cp.length)sh.push(`${cp.length} Cup`);
  return{total:list.length,sl:sl.length,cp:cp.length,text:parts.join(' · '),short:sh.join(', ')};
}
function drawHonours(){
  const el=$('honoursBox');if(!el||!L)return;
  const dv=L.hasD2?(L.divView||1):1;
  const hAll=L.honours||[];
  if(dv===2){
    const h2=hAll.filter(x=>x.comp==='2nd League');
    if(!h2.length){el.innerHTML='<p class="mute">No 2nd League titles won yet in this game.</p>';return}
    const agg2=key=>{const m=new Map();for(const x of h2){let r=m.get(x[key]);if(!r){r={name:x[key],coachId:x.coachId||'',ss:[]};m.set(x[key],r)}if(x.coachId&&!r.coachId)r.coachId=x.coachId;r.ss.push(x.season)}return[...m.values()].sort((a,b)=>b.ss.length-a.ss.length||a.name.localeCompare(b.name,'tr'))};
    const tBtn=nm=>{const ti=L.teams.findIndex(t=>t.name===nm||t.repName===nm);return ti>=0?`<button type="button" class="plk" data-tinfo="${ti}">${cSwatch(L.teams[ti])}${esc(nm)}</button>`:`${cSwatch(nm)}${esc(nm)}`};
    const mk2=(title,rows,isC)=>`<div class="xibox"><h4>${title}</h4><table><tr><th>#</th><th>Name</th><th>2L Titles</th><th>Seasons</th></tr>`+rows.map((r,i)=>`<tr><td>${i+1}</td><td>${isC?mBtn({id:r.coachId||'',n:r.name}):tBtn(r.name)}</td><td><b>${r.ss.length}</b></td><td><small>${esc(r.ss.join(', '))}</small></td></tr>`).join('')+'</table></div>';
    el.innerHTML=`<div class="xi2">${mk2('2nd League Club Champions',agg2('team'),false)}${mk2('2nd League Coach Champions',agg2('coach'),true)}</div>`;
    return;
  }
  const tBtn=nm=>{const ti=L.teams.findIndex(t=>t.name===nm||t.repName===nm);return ti>=0?`<button type="button" class="plk" data-tinfo="${ti}">${cSwatch(L.teams[ti])}${esc(nm)}</button>`:`${cSwatch(nm)}${esc(nm)}`};
  const h=hAll.filter(x=>x.comp==='S\u00fcper Lig'||x.comp==='Turkish Cup');
  if(!h.length){el.innerHTML='<p class="mute">No major trophies won yet in this game. Complete a Turkish Cup or S\u00fcper Lig season to start the trophy cabinet.</p>';return}
  const agg=key=>{
    const m=new Map();
    for(const x of h){let r=m.get(x[key]);if(!r){r={name:x[key],coachId:x.coachId||'',sl:[],cp:[]};m.set(x[key],r)}if(x.coachId&&!r.coachId)r.coachId=x.coachId;if(x.comp==='S\u00fcper Lig')r.sl.push(x.season);else if(x.comp==='Turkish Cup')r.cp.push(x.season)}
    return[...m.values()].sort((a,b)=>(b.sl.length+b.cp.length)-(a.sl.length+a.cp.length)||b.sl.length-a.sl.length||a.name.localeCompare(b.name,'tr'));
  };
  const mkTbl=(title,rows,isCoach=false)=>`<div class="xibox"><h4>${title}</h4><table><tr><th>#</th><th>Name</th><th>SL</th><th>Cup</th><th>Total</th><th>Seasons</th></tr>`+rows.map((r,i)=>{
    const ss=[r.sl.length?`SL: ${r.sl.join(', ')}`:'',r.cp.length?`Cup: ${r.cp.join(', ')}`:''].filter(Boolean).join(' · ');
    const nmCell=isCoach?mBtn({id:r.coachId||'',n:r.name}):tBtn(r.name);
    return`<tr><td>${i+1}</td><td>${nmCell}</td><td>${r.sl.length}</td><td>${r.cp.length}</td><td><b>${r.sl.length+r.cp.length}</b></td><td><small>${esc(ss)}</small></td></tr>`;
  }).join('')+'</table></div>';
  const roll=h.slice().reverse().map(x=>`<div class="ev"><b>Season ${x.year} (${esc(x.season)})</b> · 🏆 ${esc(x.comp)}: <b>${tBtn(x.team)}</b> <small>(Coach: ${mBtn({id:x.coachId||'',n:x.coach})})</small></div>`).join('');
  const saList=Object.values(L.seasonAwards||{}).sort((a,b)=>b.year-a.year);
  const awHtml=saList.length?`<h3 style="margin:12px 0 6px;font-family:'Barlow Condensed',Impact,sans-serif;font-size:20px">Individual Season Awards</h3><div class="list" style="max-height:200px">`+saList.map(sa=>`<div class="ev"><b>S${sa.year} (${esc(sa.season)})</b>`+(sa.poty?` · 🏆 POTY: ${pBtn(sa.poty.n,sa.poty.uid)} <small>(${esc(sa.poty.t)}, ${sa.poty.avg.toFixed(2)}/10)</small>`:'')+(sa.gkoty?` · 🧤 GKOTY: ${pBtn(sa.gkoty.n,sa.gkoty.uid)} <small>(${esc(sa.gkoty.t)}, ${sa.gkoty.avg.toFixed(2)}/10)</small>`:'')+(sa.topScorer?` · ⚽ ${sa.topScorer.map(x=>`${pBtn(x.n,x.uid)} (${x.g}G)`).join(', ')}`:'')+(sa.topAssist?` · 🎯 ${sa.topAssist.map(x=>`${pBtn(x.n,x.uid)} (${x.a}A)`).join(', ')}`:'')+(sa.bestXi?` <small>· <b>Best XI:</b> ${sa.bestXi.map(x=>pBtn(x.n,x.uid)).join(', ')}</small>`:'')+(sa.cupScorer?` · 🏆 Cup: ${sa.cupScorer.map(x=>`${pBtn(x.n,x.uid)} (${x.g}G)`).join(', ')}`:'')+'</div>').join('')+'</div>':'';
  el.innerHTML=`<div class="xi2">${mkTbl('Club Trophies',agg('team'),false)}${mkTbl('Coach Trophies',agg('coach'),true)}</div>${awHtml}<div class="list" style="max-height:180px;margin-top:10px">${roll}</div>`;
}
function drawCup(){
  recordHonours();
  if(!L||!L.cup)return;
  const cup=L.cup,hw=L.halfEndW!==undefined?L.halfEndW:23;
  const allDone=[...Array(L.fx.length).keys()].every(idx=>L.weekDone&&L.weekDone[idx]);
  const firstHalfDone=!L.winterDone&&[...Array(hw+1).keys()].every(idx=>L.weekDone&&L.weekDone[idx]);
  const nxtMd=cup.matchdays.find(m=>!m.played);
  const anyLeagueUnp=[...Array(L.fx.length).keys()].some(idx=>(L.winterDone||idx<=hw)&&!(L.weekDone&&L.weekDone[idx]));
  $('cupState').textContent=cup.winner!==null?'Completed':(nxtMd?`Next: ${nxtMd.label} (Week ${nxtMd.week+1})`:'Completed');
  $('cupState').className='badge'+(cup.winner!==null?' ok':'');if($('cupRestChk'))$('cupRestChk').checked=!!L.restEasyCup;
  $('cupSimWeek').disabled=!anyLeagueUnp||firstHalfDone;
  $('cupNextBtn').hidden=!nxtMd||firstHalfDone;
  if(nxtMd)$('cupNextBtn').textContent=(!L.winterDone&&nxtMd.week>hw)?`Play to Winter Window (Week ${hw+1}) →`:`Play to ${nxtMd.label} (Week ${nxtMd.week+1}) →`;
  $('cupSimAll').textContent=L.winterDone?'Play rest of season':'Play first half';
  $('cupSimAll').disabled=L.winterDone?allDone:firstHalfDone;
  const sched=cup.matchdays.map(m=>`${m.played?'✓ ':''}${m.label}: W${m.week+1}`).join(' · ');
  $('cupSched').textContent='Schedule: '+sched+'. Cup cards & bans apply only to the cup; injuries & player form carry over to the league; cup matches cause 1-week league fatigue and 0.5× team momentum. The Final has no home advantage.';
  const cb=$('cupBanner');
  if(cup.winner!==null){cb.hidden=false;cb.className='card banner'+(cup.winner===L.me?' champ':'');cb.innerHTML=`<div><b style="font-size:18px">🏆 Turkish Cup Champions: ${esc(L.teams[cup.winner].name)}!</b><div class="mute">${cup.winner===L.me?'Your XI lifted the Turkish Cup!':'Congratulations to the cup winners.'}</div></div><span class="badge ok">Winners</span>`}else cb.hidden=true;
  const cols=[];
  if(cup.prelim.length)cols.push({title:`Qualifying (1 leg)`,ties:cup.prelim,legs:1});
  cup.rounds.forEach(rd=>cols.push({title:`${rd.name} (${rd.neutral?'Neutral Final':rd.legs===1?'1 leg':'2 legs'})`,ties:rd.ties,legs:rd.legs}));
  const tName=i=>i===null?'TBD':L.teams[i].name;
  const tieBox=(t,legs)=>{
    const dk=(t.a!==null&&t.b!==null)?findDerby(L.baseSeason||L.season||leagueSeason,L.teams[t.a].repName||L.teams[t.a].name,L.teams[t.b].repName||L.teams[t.b].name):null;
    const cInf=(t.a!==null&&t.b!==null)?getH2HInfo(t.a,t.b):{cursed:null,streak:0};
    const aggA=t.leg1?(t.leg1.g[1]+(t.leg2?t.leg2.g[0]:0)):null,aggB=t.leg1?(t.leg1.g[0]+(t.leg2?t.leg2.g[1]:0)):null;
    const decLeg=t.leg2||t.leg1,aIsHome=!decLeg||decLeg.h===t.a;
    const pA=t.penSO?(aIsHome?t.penSO[0]:t.penSO[1]):null,pB=t.penSO?(aIsHome?t.penSO[1]:t.penSO[0]):null;
    const penA=pA!==null?` (${pA}p)`:'',penB=pB!==null?` (${pB}p)`:'';
    const scA=t.neutral?(t.leg1?t.leg1.g[0]:''):(aggA!==null?aggA:''),scB=t.neutral?(t.leg1?t.leg1.g[1]:''):(aggB!==null?aggB:'');
    const legBtns=[t.leg1?`<button type="button" data-cm="${t.leg1.id}">${t.neutral?'Final':(legs===1?'Match':'Leg 1')}: ${t.leg1.g[0]}-${t.leg1.g[1]}${t.leg1.et?' ET':''}${legs===1&&t.penSO?` (P ${t.penSO[0]}-${t.penSO[1]})`:''}</button>`:'',t.leg2?`<button type="button" data-cm="${t.leg2.id}">Leg 2: ${t.leg2.g[0]}-${t.leg2.g[1]}${t.leg2.et?' ET':''}${t.penSO?` (P ${t.penSO[0]}-${t.penSO[1]})`:''}</button>`:''].filter(Boolean).join('');
    const tgA=t.a!==null&&L.hasD2&&(L.teams[t.a].div||1)===2?' <span class="tag">L2</span>':'';
    const tgB=t.b!==null&&L.hasD2&&(L.teams[t.b].div||1)===2?' <span class="tag">L2</span>':'';
    return`<div class="btie ${dk==='big'?'dbig':dk==='small'?'dsmall':''}"><div class="btrow ${t.winner===t.a&&t.a!==null?'win':''} ${t.a===L.me?'me':''}"><span>${esc(tName(t.a))}${tgA}</span><b>${scA}${penA}</b></div><div class="btrow ${t.winner===t.b&&t.b!==null?'win':''} ${t.b===L.me?'me':''}"><span>${esc(tName(t.b))}${tgB}</span><b>${scB}${penB}</b></div>${dk||cInf.cursed!==null?`<div>${dk?`<span class="tag ${dk==='big'?'dbig':'dsmall'}" style="margin:3px 0 0">${dk==='big'?'Big derby':'Small derby'}</span>`:''}${cInf.cursed!==null?`<span class="tag sus" style="margin:3px 0 0">🔥 Curse ${cInf.streak}</span>`:''}</div>`:''}${legBtns?`<div class="blegs">${legBtns}</div>`:''}</div>`;
  };
  $('cupBracket').innerHTML=cols.map(c=>`<div class="bcol"><h3>${esc(c.title)}</h3><div class="bties">${c.ties.map(t=>tieBox(t,c.legs)).join('')}</div></div>`).join('');
  const allM=Object.values(cup.matches).reverse();
  $('cupMatches').innerHTML=allM.length?allM.map(m=>`<button type="button" class="p ${m.h===L.me||m.a===L.me?'me':''}" data-cm="${m.id}"><span>${esc(L.teams[m.h].name)}${L.hasD2&&(L.teams[m.h].div||1)===2?' <small class="tag">L2</small>':''}</span><span><b>${m.g[0]} - ${m.g[1]}${m.et?' ET':''}${m.penSO?` (P ${m.penSO[0]}-${m.penSO[1]})`:''}</b>${m.att?`<br><small class="mute">👥 ${(m.att.att/1000).toFixed(1)}k</small>`:''}</span><span>${esc(L.teams[m.a].name)}${L.hasD2&&(L.teams[m.a].div||1)===2?' <small class="tag">L2</small>':''}</span></button>`).join(''):'<p class="mute">No cup matches played yet.</p>';
  const sc=new Map();
  for(const mid in cup.events)for(const e of cup.events[mid])if(!e.type&&e.scorer_id){const ti=+String(e.scorer_id).split('-')[0];if(isNaN(ti)||!L.teams[ti])continue;const k=ti+'|'+e.scorer_name;let x=sc.get(k);if(!x){x={n:e.scorer_name,uid:uidFor(ti,e.scorer_name),t:L.teams[ti].name,g:0};sc.set(k,x)}x.g++}
  const rows=[...sc.values()].sort((x,y)=>y.g-x.g||x.n.localeCompare(y.n,'tr')).map((x,i)=>`<tr><td>${i+1}</td><td>${pBtn(x.n,x.uid)} <small>${esc(x.t)}</small></td><td><b>${x.g}</b></td></tr>`).join('');
  $('cupScorers').innerHTML=rows?`<table><tr><th>#</th><th>Player</th><th>G</th></tr>${rows}</table>`:'<p class="mute">No cup goals yet.</p>';
}
$('cup').onclick=e=>{const b=e.target.closest('[data-cm]');if(!b||!L||!L.cup)return;const m=L.cup.matches[b.dataset.cm];if(m)showMatch(m.id,m)};
let activeLgTab='overview';
function drawLeague(){
  recordHonours();
  const dv=L.hasD2?(L.divView||1):1,dtEl=$('divTabs');
  if(dtEl){dtEl.hidden=!L.hasD2;if(L.hasD2)dtEl.innerHTML=`<button type="button" class="chip" data-divv="1" aria-pressed="${dv===1}">1st League (Süper Lig)</button><button type="button" class="chip" data-divv="2" aria-pressed="${dv===2}">2nd League</button>`}
  const tb=standings(dv),nTb=tb.length;
  const zoneTag=(n)=>{
    if(dv===2){if(n<2)return'<span class="tag ok" title="Automatic promotion">▲</span>';if(n<6)return'<span class="tag" style="color:#d97706;border-color:#d9770666" title="Promotion playoffs">PO</span>';if(nTb>=6&&n>=nTb-3)return'<span class="tag sus" title="Relegation to 3rd League">▼</span>';return''}
    if(L.hasD2&&nTb>=6&&n>=nTb-3)return'<span class="tag sus" title="Relegation to 2nd League">▼</span>';
    return'';
  };
  const rankedTb=tb.map((t,n)=>({...t,rank:n+1,GD:t.GF-t.GA}));
  if(lgSort.col!=='Pts'||lgSort.dir!=='desc'){
    const sc=lgSort.col,mul=lgSort.dir==='asc'?1:-1;
    rankedTb.sort((a,b)=>((a[sc]-b[sc])*mul)||(a.rank-b.rank));
  }
  const thBtn=(k,lb,ttl)=>`<th${ttl?` title="${ttl}"`:''}><button type="button" class="plk" data-lgsort="${k}">${lb}${lgSort.col===k&&(k!=='Pts'||lgSort.dir!=='desc')?(lgSort.dir==='asc'?' ▲':' ▼'):''}</button></th>`;
  $('table').innerHTML='<table><tr>'+thBtn('rank','#','Official standings')+'<th>Team</th>'+thBtn('P','P','Played')+thBtn('W','W','Wins')+thBtn('D','D','Draws')+thBtn('L','L','Losses')+thBtn('GF','GF','Goals scored')+thBtn('GA','GA','Goals conceded')+thBtn('GD','GD','Goal difference')+'<th title="Last 5">Last 5</th>'+thBtn('Pts','Pts','Points')+'</tr>'+rankedTb.map(t=>`<tr class="${t.i===L.me?'me':''}"><td>${t.rank}</td><td>${zoneTag(t.rank-1)} <button data-t="${t.i}">${cSwatch(L._snapNames&&L._snapNames[t.i]?L._snapNames[t.i]:L.teams[t.i])}${esc(t.name)}${(()=>{const hs=honourSummary('team',t.name);return hs.total?` <small title="${esc(hs.text)}">🏆${hs.total}</small>`:''})()}</button>${L.teams[t.i].pointDeduction?` <span class="tag sus" title="Bankruptcy point deduction">-${L.teams[t.i].pointDeduction}pts</span>`:''}</td><td>${t.P}</td><td>${t.W}</td><td>${t.D}</td><td>${t.L}</td><td>${t.GF}</td><td>${t.GA}</td><td>${t.GD}</td><td class="frm">${t.f5.map(x=>`<span class="f${x}">${x}</span>`).join('')||'<span class="mute">–</span>'}</td><td><b>${t.Pts}</b></td></tr>`).join('')+'</table><p class="mute" style="margin-top:4px">'+((L._snapTables?`Final Season ${L.year||1} table (before next season's promotion/relegation). `:'')+(dv===2?'Top 2 promote automatically; #3–#6 enter Playoffs (SF 2 legs + Final 1 leg); bottom 3 relegate to 3rd League. ':'')+'Click column headers (GF, GA, Pts...) to sort. Tap a team for its squad, stadium &amp; coach.')+'</p>';
  $('prev').disabled=L.w===0;$('next').disabled=L.w===L.fx.length-1;
  const isBreak=L.fx.length>=50&&INT_BREAKS.has(L.w);
  $('week').textContent=`Week ${L.w+1} of ${L.fx.length}${isBreak?' (Intl Break)':''}`;
  const wkPairs=dv===2?(L.d2Fx&&L.d2Fx[L.w]||[]):L.fx[L.w];
  const resObj=dv===2?(L.d2Results||{}):L.results,snObj=dv===2?(L.d2Snap||{}):L.snap,attObj=dv===2?(L.d2Att||{}):(L.att||{});
  let gamesHtml='';
  if(dv===1&&isBreak){gamesHtml='<div class="rbox">🇹🇷 <b>National Match Break</b> — 1st League rests this week (form &amp; momentum shift 25% toward 0; injuries heal 1 week). 2nd League continues playing.</div>'}
  else if(dv===2&&L.w>=47&&L.d2Playoffs){
    const po=L.d2Playoffs;
    const poRow=(m,tag)=>`<button type="button" class="p ${m.h===L.me||m.a===L.me?'me':''}" data-pom="${m.id}"><span>${esc(L.teams[m.h].name)} ${cSwatch(L.teams[m.h])}</span><span class="mid"><b>${m.g[0]} - ${m.g[1]}${m.et?' ET':''}${m.penSO?` (P ${m.penSO[0]}-${m.penSO[1]})`:''}</b><br><small class="mute">${tag} · 👥 ${(m.att.att/1000).toFixed(1)}k</small></span><span>${cSwatch(L.teams[m.a])}${esc(L.teams[m.a].name)}</span></button>`;
    if(L.w===47)gamesHtml=po.sf.map(t=>t.leg1?poRow(t.leg1,'SF Leg 1'):`<div class="p"><span>${esc(L.teams[t.b].name)}</span><b>v</b><span>${esc(L.teams[t.a].name)}</span></div>`).join('');
    else if(L.w===48)gamesHtml=po.sf.map(t=>t.leg2?poRow(t.leg2,'SF Leg 2'):`<div class="p"><span>${esc(L.teams[t.a].name)}</span><b>v</b><span>${esc(L.teams[t.b].name)}</span></div>`).join('');
    else if(L.w===49)gamesHtml=po.fin.leg1?poRow(po.fin.leg1,'Playoff Final (Neutral)'):`<div class="p"><span>${po.fin.a!==null?esc(L.teams[po.fin.a].name):'TBD'}</span><b>v</b><span>${po.fin.b!==null?esc(L.teams[po.fin.b].name):'TBD'}</span></div>`;
  }else if(wkPairs.length){
    gamesHtml=wkPairs.map(([h,a])=>{const k=`${L.w}-${h}-${a}`,g=resObj[k],sn=snObj&&snObj[k],dk=sn?sn.derby:derbyOf(h,a),cInf=sn?sn.curse:(()=>{const ci=getH2HInfo(h,a);return ci.cursed!==null?{cursed:ci.cursed,streak:ci.streak,curseType:ci.curseType,broken:false}:null})();const cTag=cInf?`<span class="tag ${cInf.broken?'ok':'sus'}" style="margin:2px 0 0">${cInf.broken?'💥 Curse broken':(cInf.curseType==='unbeaten'?'🔥 Unbeaten ':'🔥 Curse ')+cInf.streak}</span>`:'';return`<button class="p ${h===L.me||a===L.me?'me':''} ${dk==='big'?'dbig':dk==='small'?'dsmall':''}" data-m="${dv}|${k}"><span>${esc(L.teams[h].name)} ${cSwatch(L.teams[h])}</span><span class="mid"><b>${g?g.join(' - '):'v'}</b>${dk||cTag?'<br>':''}${dk?`<span class="tag ${dk==='big'?'dbig':'dsmall'}" style="margin:2px 0 0">${dk==='big'?'Big derby':'Small derby'}</span>`:''}${cTag}${sn&&sn.att?`<br><small class="mute">👥 ${(sn.att.att/1000).toFixed(1)}k</small>`:''}</span><span>${cSwatch(L.teams[a])}${esc(L.teams[a].name)}</span></button>`}).join('');
  }else gamesHtml='<p class="mute">No league fixtures in this division this week (Cup / Break week).</p>';
  $('games').innerHTML=gamesHtml;
  const hw=L.halfEndW!==undefined?L.halfEndW:23;
  const firstHalfDone=!L.winterDone&&[...Array(hw+1).keys()].every(idx=>L.weekDone&&L.weekDone[idx]);
  const wkDone=!!(L.weekDone&&L.weekDone[L.w]);
  const lockedHalf=!L.winterDone&&L.w>hw;
  const anyUnp=[...Array(L.fx.length).keys()].find(idx=>idx>L.w&&(L.winterDone||idx<=hw)&&!(L.weekDone&&L.weekDone[idx]))??[...Array(L.fx.length).keys()].find(idx=>(L.winterDone||idx<=hw)&&!(L.weekDone&&L.weekDone[idx]));
  const wkAtts=wkPairs.map(([h,a])=>attObj&&attObj[`${L.w}-${h}-${a}`]?.att).filter(Boolean);
  const wkAvg=wkAtts.length?Math.round(wkAtts.reduce((s,v)=>s+v,0)/wkAtts.length):0;
  $('wkState').textContent=wkDone?`${isBreak?'Break Done':'Played'}${wkAvg?` · Avg crowd ${wkAvg.toLocaleString()}`:''}`:(lockedHalf?'After Winter Break':'Upcoming');
  $('wkState').className='badge'+(wkDone?' ok':'');
  $('simWeek').disabled=wkDone||lockedHalf;
  $('simWeek').classList.toggle('go',!wkDone&&!lockedHalf);
  $('nextUnplayed').hidden=!(wkDone&&anyUnp>=0);
  $('nextUnplayed').classList.toggle('go',wkDone&&anyUnp>=0);
  if(anyUnp>=0)$('nextUnplayed').textContent=`Week ${anyUnp+1} →`;
  const allDone=[...Array(L.fx.length).keys()].every(idx=>L.weekDone&&L.weekDone[idx]);
  $('simAll').textContent=L.winterDone?'Play rest of season':'Play first half';
  $('simAll').disabled=L.winterDone?allDone:firstHalfDone;
  const sb=$('seasonBanner');
  if(firstHalfDone){
    sb.hidden=false;sb.className='card banner';
    sb.innerHTML=`<div><b style="font-size:18px">❄️ Mid-Season Break — First Half Complete!</b><div class="mute">Complete the 5-turn Winter Transfer Window to unlock Weeks ${hw+2}–${L.fx.length}.</div></div><div class="row"><button type="button" id="winterWinBtn" class="go">${TWIN&&TWIN.isWinter?'Open Winter Window →':'Open Winter Transfers →'}</button></div>`;
    $('winterWinBtn').onclick=openWinterTransferWindow;
  }else if(!allDone&&L.pointDeductions&&L.pointDeductions.length){
    sb.hidden=false;sb.className='card banner releg';
    sb.innerHTML=`<div><b>⚠️ Bankruptcy Point Deductions (Season ${L.year||1}):</b> ${L.pointDeductions.map(d=>`${esc(d.name)} <b>-${d.pts} pts</b> (Debt ${fmtM(d.debt)} / Max ${fmtM(d.maxDebt)})`).join(' · ')}</div>`;
  }else if(allDone){
    const myDiv=(L._snapDivs?L._snapDivs[L.me]:L.teams[L.me].div)||1,tbl=standings(myDiv),pos=tbl.findIndex(t=>t.i===L.me)+1,me=tbl[pos-1],n=tbl.length;
    const champ=myDiv===1&&pos===1,prom=myDiv===2&&(pos<=2||(L.d2Playoffs&&L.d2Playoffs.winner===L.me)),rel=myDiv===1&&L.hasD2&&n>=6&&pos>=n-2;
    sb.hidden=false;sb.className='card banner'+(champ||prom?' champ':rel?' releg':'');
    const msg=champ?`🏆 Champions! Your XI won the Süper Lig with ${me.Pts} pts!`:prom?`⬆️ Promoted! Your XI earned promotion to 1st League!`:rel?`⬇️ Relegated! Your XI finished #${pos} of ${n} and drops to 2nd League!`:`Season complete — Your XI finished #${pos} of ${n} (${myDiv===2?'2nd League':'1st League'}) with ${me.Pts} pts.`;
    sb.innerHTML=`<div><b style="font-size:18px">${msg}</b><div class="mute">Record: ${me.W}W ${me.D}D ${me.L}L · ${me.GF}:${me.GA} GD · Season ${L.year||1} (${esc(L.season||leagueSeason)})</div></div><div class="row"><span class="badge ${champ||prom?'ok':''}">${champ?'Champions':prom?'Promoted':rel?'Relegated':'Finished #'+pos}</span><button type="button" id="nextYearBtn" class="go">${TWIN?'Open Transfer Window →':'Next year →'}</button></div>`;
    $('nextYearBtn').onclick=openTransferWindow;
  }else sb.hidden=true;
  const cNote=$('cupWeekNote'),wkCups=L.cup?L.cup.matchdays.filter(m=>m.week===L.w):[];
  if(wkCups.length){cNote.hidden=false;cNote.innerHTML=`<div class="row" style="justify-content:space-between"><span>🏆 <b>Turkish Cup this week:</b> ${wkCups.map(m=>esc(m.label)+(m.played?' (played)':' (plays before league)')).join(', ')}</span><button type="button" data-gocup="1">Open Turkish Cup</button></div>`}else cNote.hidden=true;
  if(activeLgTab==='stats'||activeLgTab==='honours')goalTables();
  if(activeLgTab==='pos')drawPosChart();
  if(activeLgTab==='honours')drawHonours();
  if(activeLgTab==='att'){drawEngineStats();drawAttendanceTable()}
  if(selTeamIdx!==null&&L.teams[selTeamIdx])renderTeamPanel(selTeamIdx);
}
function renderTeamPanel(i){const t=L.teams[i];
  const curLu=makeLineup(t,+i),onPitch=new Set(curLu.map(l=>l.src)),curSec=sectors({...t,lineup:curLu},false);
  const fullLu=t.xi.map((p,idx)=>({id:'f'+idx,n:p.n,r:p.r,p:p.p,at:p.at,src:{r:p.r,p:p.p,form:0},sec:sectorOf(p.at,t.form)}));
  const fullSec=sectors({...t,momentum:0,lineup:fullLu},false);
  const miss=t.squad.filter(p=>p.inj>0||p.sus>0);
  const availBench=t.squad.filter(p=>!onPitch.has(p)&&!(p.inj>0||p.sus>0)).sort((a,b)=>b.r-a.r);
  const ythCnt=curLu.filter(l=>l.n==='Youth Player').length;
  const pr=t.repProg||{slWins:0,cupWins:0,dryStreak:0,lowHalf:0};
  const[_tc1,_tc2]=clubColorsOf(t),_tInk=inkForHex(_tc1);
  $('team').innerHTML=`<div class="teamCard" style="border-top:4px solid ${_tc1};border-left:6px solid ${_tc2}"><div class="cbar" style="background:${_tc1};color:${_tInk};border-left:8px solid ${_tc2};border-bottom:4px solid ${_tc2}"><h2 style="margin:0;color:${_tInk}">${esc(t.name)}${L.hasD2?` <span class="badge" style="background:#ffffff22;color:${_tInk};border-color:${_tc2}">${(t.div||1)===2?'2nd League':'1st League'}</span>`:''}${t.promotedFromD3?` <span class="tag ok">🆕 From 3rd League (S${t.promotedFromD3.year})</span>`:''}, ${t.form}, full XI avg ${avg(t.xi)}${ythCnt?` <span class="tag yth">${ythCnt} Youth (35) playing</span>`:''}</h2></div>`
    +`<p class="mute" style="margin:0 0 4px">🏟️ ${esc((t.stadium||getStadium(L.season||leagueSeason,t.repName||t.name)).n)} (Cap ${(t.stadium||getStadium(L.season||leagueSeason,t.repName||t.name)).cap.toLocaleString()}, Base ${(t.stadium||getStadium(L.season||leagueSeason,t.repName||t.name)).basePct}%)${t.debt?` · Debt <b style="color:#e0455a">${fmtM(t.debt)}</b>/${fmtM(maxDebtOf(t.rep||5))}`:''}${t.matchdayRev?` · Matchday Rev <b>${fmtM(t.matchdayRev)}</b>`:''}</p>`
    +`<p class="mute" style="margin:0 0 4px">Reputation: <b>⭐ ${t.rep||5}/10</b> (SL ${pr.slWins}/3 · Cup ${pr.cupWins}/3 · Dry ${pr.dryStreak}/3 · LowHalf ${pr.lowHalf}/2, floor ${REP_FLOOR}) · Est. Wages: <b>${fmtM(clubWageBill(t)+managerWage(t.coach))}/yr</b> · Academy: <b>Lv.${t.acadLevel||50}</b> (5-yr intake ~${acadIntakeBase(t)}) - Sponsor: <b>${fmtM(clubSponsorRev(t.rep||5,t.div||1))}/yr</b> ${t.lastWageCut&&t.lastWageCut.year===(L.year||1)?` · <span class="tag sus">Wage Cut -${t.lastWageCut.pct}% (This Season)</span>`:''} ${i===L.me?`<button type="button" data-autoxi="${i}">Auto-pick Best XI</button> `:''}<button type="button" data-tinfo="${i}">Club details</button> <button type="button" class="go" data-tstats="${i}">Season stats (G / A / Pts)</button></p>`
    +(i!==L.me&&t.president?`<p class="mute" style="margin:0 0 4px">President: ${presBtn(t.president,i)} (${t.president.age}y) · ${presTraitBadges(t.president)} · Approval <b>${t.president.approval}/100</b>${(t.president.trophies&&(t.president.trophies.sl+t.president.trophies.cup))?` · 🏆${t.president.trophies.sl+t.president.trophies.cup}`:''}</p>`:'')
    +`<p class="mute" style="margin:0 0 4px">Coach: ${mBtn(t.coach)} (${t.coach.age||48}y) — rating <b>${coachOvr(t.coach)}</b> (base ${t.coach.r}) · Wage <b>${fmtM(managerWage(t.coach))}/yr</b> · Board Rel <b>${Math.round(t.coach.boardRel!==undefined?t.coach.boardRel:75)}/100</b> (Exp #${t.expectedPos||'—'}) <button data-ec="${i}">Edit coach</button></p>`
    +(()=>{const th=honourSummary('team',t.name),ch=honourSummary('coach',t.coach.n);return(th.total||ch.total)?`<p class="mute" style="margin:0 0 4px">${th.total?`🏆 Club trophies: <b>${esc(th.text)}</b>`:''}${th.total&&ch.total?' · ':''}${ch.total?`🏆 Coach trophies: <b>${esc(ch.text)}</b>`:''}</p>`:''})()
    +`<p class="mute" style="margin:0 0 6px">Momentum <b>${(t.momentum||0)>0?'+':''}${(t.momentum||0).toFixed(1)}</b> — ${Math.abs(t.momentum||0)<.05?'no push from recent results yet':`recent results are ${t.momentum>0?'lifting':'dragging down'} every rating by about ${Math.abs(t.momentum*SIM.leagueMomScale*100).toFixed(1)}%`}</p>`
    +'<div class="secgrid">'+['GK','DEF','MID','ATT'].map(k=>{const d=curSec[k]-fullSec[k];return`<div class="secbox"><small>${k}</small><b>${curSec[k].toFixed(1)}</b><small class="mute">full ${fullSec[k].toFixed(1)} (${d>=0?'+':''}${d.toFixed(1)})</small></div>`}).join('')+'</div>'
    +'<div class="xibox"><h4>Next-match available XI</h4>'+(()=>{const usedOrig=new Set();return curLu.map(l=>{const yth=l.n==='Youth Player',oop=!l.p.includes(l.at),fm=+(l.src.form||0).toFixed(1),eff=effOf(l).toFixed(1),orig=t.xi.includes(l.src)?null:t.xi.find(x=>x.at===l.at&&!usedOrig.has(x)&&(x.inj>0||x.sus>0));if(orig)usedOrig.add(orig);
      const satV=!yth?(l.src.sat===undefined?50:l.src.sat):50;return`<div class="xirow"><span>${l.at}: ${pBtn(l.n,l.src?._uid)}${!yth?wgtTag(l.src):''}${!yth&&l.src.age?` <small class="mute">${l.src.age}y · Sat ${satV}</small>`:''}${yth?'<span class="tag yth">Youth</span>':''}${oop?'<span class="tag oop">OOP -25%</span>':''}${!yth&&l.src.cupSus>0?`<span class="tag sus">Cup Sus · ${l.src.cupSus}</span>`:''}${!yth&&Math.abs(fm)>=.5?`<span class="tag">Form ${fm>0?'+':''}${fm}</span>`:''}${orig?` <small class="mute">(in for ${pBtn(orig.n,orig._uid)})</small>`:''}</span><b>${eff}${+eff!==l.r?` <small class="mute">(${l.r})</small>`:''}</b></div>`}).join('')})()+'</div>'
    +(miss.length?'<div class="xibox" style="margin-top:8px"><h4>Unavailable for next League match</h4>'+miss.map(p=>`<div>${p.at||p.p[0]}: ${pBtn(p.n,p._uid||uidFor(i,p.n))} (${p.r})${p.inj>0?` <span class="tag inj">Injured · ${p.inj} match${p.inj>1?'es':''}</span>`:''}${p.sus>0?` <span class="tag sus">League Sus · ${p.sus}</span>`:''}${p.cupSus>0?` <span class="tag sus">Cup Sus · ${p.cupSus}</span>`:''}</div>`).join('')+'</div>':'')
    +`<p class="mute">Bench: ${availBench.map(p=>pBtn(p.n,p._uid)+wgtTag(p)+' '+p.r+((p.strain||0)>=65?' 😓':'')+(p.wonderkid?' 🌟':'')+(p.loan?` 🤝`:'')+(p.yc>0?` (${p.yc}Y)`:'')+(p.cupSus>0?` <span class="tag sus">Cup Sus · ${p.cupSus}</span>`:'')).join(', ')||'None (all fit players in XI)'}</p>`
    +(()=>{const lo=[];L.teams.forEach((ot,oi)=>{if(oi!==+i)ot.squad.forEach(q=>{if(q.loan&&q.loan.parentIdx===+i)lo.push({p:q,to:ot.name})})});return lo.length?`<p class="mute">Loaned out: ${lo.map(x=>`${pBtn(x.p.n,x.p._uid)} (${x.p.r}, ${x.p.age||25}y → ${esc(x.to)})`).join(', ')}</p>`:''})();
    +'</div>';
}
$('table').onclick=e=>{const sb=e.target.closest('[data-lgsort]');if(sb){const c=sb.dataset.lgsort;if(c==='rank'){lgSort={col:'Pts',dir:'desc'}}else if(lgSort.col===c){lgSort.dir=lgSort.dir==='desc'?'asc':'desc'}else{lgSort={col:c,dir:'desc'}}drawLeague();return}const i=e.target.dataset.t;if(i===undefined)return;selTeamIdx=+i;renderTeamPanel(selTeamIdx)};
$('prev').onclick=()=>{L.w=Math.max(0,L.w-1);drawLeague()};
$('next').onclick=()=>{L.w=Math.min(L.fx.length-1,L.w+1);drawLeague()};
$('start').onclick=async()=>{
  if(!spunC&&db.coaches.length){$('hint').textContent='Spin for a coach before starting the league.';return}
  const avail=allSeasons(),lgS=avail.includes(leagueSeason)?leagueSeason:(avail[0]||LEAGUE_SEASON);
  const d1Clubs=clubs(1).map(c=>({...c,div:1})),d1Set=new Set(d1Clubs.map(c=>c.name));
  const d2Clubs=clubs(2).filter(c=>!d1Set.has(c.name)).map(c=>({...c,div:2}));
  const teams=[...d1Clubs,...d2Clubs],me=d1Clubs.findIndex(t=>t.name===$('rep').value),xi=slots.map(s=>({...s.pl,at:s.pos})),subs=draftSubs.map(p=>({...p}));
  const missMap=new Map();
  const addMiss=p=>{if(p&&!p.age){const k=p.n+'|'+p.t+'|'+p.s;if(!missMap.has(k))missMap.set(k,p)}};
  xi.forEach(addMiss);subs.forEach(addMiss);
  teams.forEach((t,i)=>{if(i!==me)t.squad.forEach(addMiss)});
  if(missMap.size>0){
    const missArr=[...missMap.values()];
    const d=$('dlg');if(d.open)d.close();
    const rows=missArr.map((p,idx)=>`<div class="p" style="padding:4px 6px"><span><b>${esc(p.n)}</b> <span class="tag">${esc(p.s)}</span> <small>${esc(p.t)} - ${esc(p.p.join('/'))} - ${p.r}</small></span><input type="number" min="15" max="45" value="25" data-mage="${idx}" style="width:68px;padding:3px 6px"></div>`).join('');
    d.innerHTML=`<h3 style="margin:0 0 6px">Enter missing player ages (${missArr.length})</h3><p class="mute" style="margin:0 0 8px">Set ages below (defaults to 25). These will be permanently saved into your player database.</p><div class="list" style="max-height:300px">${rows}</div><div class="row" style="margin-top:10px"><button type="button" data-v="Save" class="go">Yes, save ages &amp; start</button><button type="button" data-v="Cancel">Cancel</button></div>`;
    d.oncancel=e=>e.preventDefault();
    const okAge=await new Promise(done=>{d.onclick=e=>{const v=e.target.dataset.v;if(!v)return;if(v==='Cancel'){d.close();done(false);return}missArr.forEach((p,idx)=>{const val=clamp(Math.round(+(d.querySelector(`[data-mage="${idx}"]`)?.value||25)),15,45);p.age=val;const orig=db.players.find(x=>x.n===p.n&&x.t===p.t&&x.s===p.s);if(orig)orig.age=val});save();d.close();done(true)};d.showModal()});
    if(!okAge)return;
    xi.forEach(p=>{const k=p.n+'|'+p.t+'|'+p.s;if(missMap.has(k))p.age=missMap.get(k).age});
    subs.forEach(p=>{const k=p.n+'|'+p.t+'|'+p.s;if(missMap.has(k))p.age=missMap.get(k).age});
  }
  const repName=teams[me].name;
  teams[me]={name:'Your XI',repName,squad:[...xi,...subs],xi,form};
  /* every team gets its coach from your saved coach list; if you spun a club's coach away, they get an interim one. No spin? You coach yourself at 70 */
  const usedPresN=new Set(),usedCoachN=new Set(db.coaches.map(c=>c.n));
  if(spunC)usedCoachN.add(spunC.n);
  const savedPres=(PRESIDENTS&&PRESIDENTS[lgS])||{};
  const customBuds=(START_BUDGETS&&START_BUDGETS[lgS])||{};
  teams.forEach((t,i)=>{
    t.rep=getRep(lgS,t.repName||t.name,t.div||1);
    t.repProg={slWins:0,cupWins:0,dryStreak:0,lowHalf:0};
    t.repHistory=[];t.pastPresidents=[];
    if(i===me){
      t.president=null;
    }else{
      const _pKey=t.repName||t.name,sp=savedPres[_pKey]||Object.entries(savedPres).find(([k])=>clubMatchKey(k)===clubMatchKey(_pKey))?.[1]||null;
      t.president=sp?mkPresObj(sp):genPresident(t.name,t.rep,usedPresN);
      usedPresN.add(t.president.n);
    }
    const baseB=getStartBudget(lgS,t.repName||t.name);
    const hasCustomB=customBuds[t.repName||t.name]!==undefined;
    t.budget=(i!==me&&t.president&&!hasCustomB)?+(baseB*presRevenueMult(t.president)).toFixed(1):baseB;t.debt=0;t.pointDeduction=0;t.matchdayRev=0;t.stadium=getStadium(lgS,t.repName||t.name);const initAc=(t.div||1)===2?40:50;t.acadLevel=initAc;t.acadHist=[initAc];t._acadMaintPaid=false;t._acadUpgrades=0;t.momentum=0;
    t.squad=t.squad.map(p=>({...p,...(p.w?{w:{...p.w}}:{}),...(p.attrs?{attrs:{...p.attrs}}:{}),age:p.age||25,form:0,yc:0,sus:0,cupYc:0,cupSus:0,fatigue:0,inj:0,raiseTimer:Math.random()<0.5?0:1,_cycleStartYear:1,wageBase:0}));
    t.xi=t.xi.map(p=>{const c=t.squad.find(q=>q.n===p.n);if(c)c.at=p.at;return c||p});
    t.lineup=makeLineup(t,i);
    const c=db.coaches.find(c=>c.t===t.name&&c.s===lgS)||db.coaches.find(c=>c.t===t.name&&!c.s);
    if(c&&!(spunC&&spunC.n===c.n&&(!spunC.s||spunC.s===c.s))){t.coach={n:c.n,r:c.r,age:c.age||COACH_AGE_MAP[c.n]||48,style:c.style||pickRandStyle(),scores:[]}}
    else{const xiA=t.xi.length?t.xi.reduce((s,p)=>s+p.r,0)/t.xi.length:((t.div||1)===2?55:65);t.coach={n:genTurkishName(usedCoachN),r:clamp(Math.round(xiA+(Math.random()*6-3)),(t.div||1)===2?45:55,76),age:36+Math.floor(Math.random()*22),scores:[]}}});
  teams[me].coach=spunC?{n:spunC.n,r:spunC.r,age:spunC.age||COACH_AGE_MAP[spunC.n]||48,style:spunC.style||pickRandStyle(),scores:[]}:{n:'You (player-coach)',r:70,age:42,style:'balanced',scores:[]};
  {
    const usedLgN=new Set();
    teams.forEach((t,i)=>{if(i===me)return;let ch=false;for(const p of t.squad){const lk=p.n.toLocaleLowerCase('tr');if(usedLgN.has(lk)){p.n=addMiddleInitial(p.n,usedLgN);ch=true}else usedLgN.add(lk)}if(ch)t.lineup=makeLineup(t,i)});
    let meCh=false;
    for(const p of teams[me].squad){const lk=p.n.toLocaleLowerCase('tr');if(usedLgN.has(lk)){p.n=addMiddleInitial(p.n,usedLgN);meCh=true}else usedLgN.add(lk)}
    if(meCh)teams[me].lineup=makeLineup(teams[me],me);
  }
  const sched=buildSeasonSchedule(teams),fx=sched.fx;
  const l3Pool=getLeague3(lgS).filter(nm=>!teams.some(t=>clubMatchKey(t.name)===clubMatchKey(nm)));
  L={teams,me,year:1,baseSeason:lgS,season:lgS,divView:1,hasD2:sched.hasD2,d2Fx:sched.d2Fx,wMap1:sched.wMap1,wMap2:sched.wMap2,lastD2W:sched.lastD2W,halfEndW:sched.halfEndW,winterDone:false,d2Playoffs:null,l3Pool,pointDeductions:[],carryPool:[],foreignPool:[],foreignManagers:[],l3Archive:{},fx,weekDone:{},d2Results:{},d2Events:{},d2CoachScores:{},d2Gk:{},d2Snap:{},d2Att:{},cup:initCup(teams,50),results:{},events:{},coachScores:{},gk:{},snap:{},h2h:[],h2hSeq:0,injLog:[],mgrEvents:[],managers:{},managerPool:[],_mgrSeq:0,_presSeq:0,w:0,honours:[],_lgRecorded:false,career:{},restEasyCup:false};
  teams.forEach(t=>{t.coach=mkMgrObj(t.coach);t.squad.forEach(p=>ensureCareer(p,t.name))});
  const usedMgrN=new Set(teams.map(t=>t.coach.n));
  for(const dc of db.coaches){
    if(dc.s&&dc.s!==lgS)continue;
    if(usedMgrN.has(dc.n))continue;
    usedMgrN.add(dc.n);L.managerPool.push(mkMgrObj(dc));
  }
  topUpManagerPool(10);
  assignInitialTraitsAndSat(teams);
  computeExpectedPositions();
  {const rk=computeClubOvrRanks();L.teams.forEach((t,i)=>{if(i!==L.me&&t.president)t.president.prevOvrRank=rk[i]});}
  TWIN=null;$('tTransfer').disabled=true;$('tTransfer').hidden=true;
  selTeamIdx=null;posPin.clear();$('tLeague').disabled=false;$('tCup').disabled=false;$('team').innerHTML='';draw();drawLeague();drawCup();show('League');
};

/* 2D engine settings */
SIM_FIELDS.push(['e2Volume','2D shot volume',0.5,5,0.05,'Higher = more shots and goals']);SIM_DEF.e2Volume=3.85;if(SIM.e2Volume===undefined)SIM.e2Volume=3.85;
SIM_FIELDS.push(['e2Conv','2D conversion',0.5,1.6,0.02,'Higher = more goals from the same shots']);SIM_DEF.e2Conv=1.36;if(SIM.e2Conv===undefined)SIM.e2Conv=1.36;
SIM_FIELDS.push(['e2Star','2D star power',0,6,0.25,'How much attacking stats decide who gets the ball and shoots']);SIM_DEF.e2Star=1.75;if(SIM.e2Star===undefined)SIM.e2Star=1.75;
SIM_FIELDS.push(['e2StarFin','2D star finishing',0,1.5,0.05,'How much attacking stats help finishing']);SIM_DEF.e2StarFin=0.35;if(SIM.e2StarFin===undefined)SIM.e2StarFin=0.35;
SIM_FIELDS.push(['e2Spread','2D goal sharing',0,0.6,0.02,'Higher = a player who already shot today shoots less']);SIM_DEF.e2Spread=0.6;if(SIM.e2Spread===undefined)SIM.e2Spread=0.6;
SIM_FIELDS.push(['e2Gap','2D club strength gap',0.1,1,0.02,'Lower = closer league']);SIM_DEF.e2Gap=0.14;if(SIM.e2Gap===undefined)SIM.e2Gap=0.14;
SIM_FIELDS.push(['e2Assist','2D assist credit',0,1,0.05,'Share of final passes counted as assists']);SIM_DEF.e2Assist=0.92;if(SIM.e2Assist===undefined)SIM.e2Assist=0.92;
SIM_FIELDS.push(['e2StShot','2D striker shooting',0.2,1.5,0.02,'How often strikers shoot']);SIM_DEF.e2StShot=0.48;if(SIM.e2StShot===undefined)SIM.e2StShot=0.48;
SIM_FIELDS.push(['e2StFeed','2D passes to strikers',0.2,1.5,0.02,'How often strikers get the ball']);SIM_DEF.e2StFeed=0.62;if(SIM.e2StFeed===undefined)SIM.e2StFeed=0.62;
SIM_FIELDS.push(['e2WingShot','2D winger shooting',0.2,1.5,0.02,'How often wingers shoot']);SIM_DEF.e2WingShot=0.84;if(SIM.e2WingShot===undefined)SIM.e2WingShot=0.84;
SIM_FIELDS.push(['e2AmcShot','2D AMC shooting',0.2,1.5,0.02,'Lower if your AMC scores too much']);SIM_DEF.e2AmcShot=0.68;if(SIM.e2AmcShot===undefined)SIM.e2AmcShot=0.68;
SIM_FIELDS.push(['e2AmcFeed','2D passes to AMC',0.2,1.5,0.02,'Lower if your AMC gets too many goals and assists']);SIM_DEF.e2AmcFeed=0.85;if(SIM.e2AmcFeed===undefined)SIM.e2AmcFeed=0.85;
SIM_FIELDS.push(['e2AmcAssist','2D AMC assist credit',0,1.5,0.05,'Multiplies assist credit for AMCs']);SIM_DEF.e2AmcAssist=0.85;if(SIM.e2AmcAssist===undefined)SIM.e2AmcAssist=0.85;
SIM_FIELDS.push(['e2StAssist','2D striker assist credit',0,1.5,0.05,'Multiplies assist credit for strikers']);SIM_DEF.e2StAssist=0.8;if(SIM.e2StAssist===undefined)SIM.e2StAssist=0.8;
SIM_FIELDS.push(['e2Hold','2D ball holding effect',0,3,0.1,'Keeping the ball when dribbling or pressed']);SIM_DEF.e2Hold=1.2;if(SIM.e2Hold===undefined)SIM.e2Hold=1.2;
SIM_FIELDS.push(['e2Stamina','2D stamina effect',0,3,0.1,'How much low stamina hurts after half-time']);SIM_DEF.e2Stamina=1.2;if(SIM.e2Stamina===undefined)SIM.e2Stamina=1.2;
SIM_FIELDS.push(['e2Late','2D late-goal effect',0,3,0.1,'Higher = more goals late in matches']);SIM_DEF.e2Late=1.8;if(SIM.e2Late===undefined)SIM.e2Late=1.8;
SIM_FIELDS.push(['e2Corners','2D corner frequency',0.5,2,0.05,'More or fewer corners']);SIM_DEF.e2Corners=1.35;if(SIM.e2Corners===undefined)SIM.e2Corners=1.35;
SIM_FIELDS.push(['e2Pens','2D penalty frequency',0,3,0.1,'More or fewer penalties']);SIM_DEF.e2Pens=1.3;if(SIM.e2Pens===undefined)SIM.e2Pens=1.3;

/* Live controls read directly by simulateCM2D. The older Poisson/e2 fields remain
   in saved settings for compatibility, but are not presented as live CM knobs. */
const CM_LIVE_FIELDS=[
['cmShotVolume','CM shot volume',0.25,2,0.05,'Scales open-play, long-shot, free-kick and header shot decisions. 1 = current behaviour.',1],
['cmFinish','CM finishing / accuracy',0.5,1.5,0.05,'Higher values make shots more accurate and raise recorded xG; lower values miss more.',1],
['cmGK','CM goalkeeping / saves',0.5,1.5,0.05,'Scales save probability, penalty conversion against the GK and cross claiming.',1],
['cmPass','CM passing tempo',0.5,1.5,0.05,'Higher values reduce holding/dribbling and make passes cleaner; 1 = current behaviour.',1],
['cmDribble','CM dribble frequency',0.5,1.5,0.05,'Scales take-on/dribble decisions without changing the 5 Hz tick rate.',1],
['cmCross','CM crossing frequency',0.5,1.5,0.05,'Scales wing/fullback crossing decisions.',1],
['cmCorner','CM corner frequency',0.5,1.5,0.05,'Scales corner restarts after saves and blocks.',1],
['cmPenalty','CM penalty frequency',0.25,2,0.05,'Scales fouls committed inside the penalty area.',1],
['cmOffside','CM offside frequency',0.25,2,0.05,'Scales offside whistles on forward passes.',1],
['cmStamina','CM stamina drain / late effect',0,2,0.05,'Scales open-play stamina drain and the late-match penalty.',1],
['cmLate','CM late-match momentum',0,2,0.05,'Scales late-game comeback/trail momentum effects.',1],
['cmStar','CM attribute influence',0,2,0.05,'Scales how strongly attacking attributes influence passing and shooting decisions.',1],
['cmGoalShare','CM repeat-shot sharing',0,2,0.05,'Extra penalty for consecutive shots by one player. 0 = current behaviour; raise to spread chances.',0],
['cmAssist','CM assist credit chance',0,1,0.05,'Probability that the final pass receives assist credit. 1 = current behaviour.',1],
['cmRoleST','CM shot role: ST',0,3,0.05,'Shot decision weight for strikers.',1.45],
['cmRoleWing','CM shot role: wingers',0,3,0.05,'Shot decision weight for AML/AMR.',1.55],
['cmRoleAMC','CM shot role: AMC',0,3,0.05,'Shot decision weight for attacking midfielders.',1.55],
['cmRoleWM','CM shot role: wide midfield',0,3,0.05,'Shot decision weight for ML/MR.',1.20],
['cmRoleMID','CM shot role: central midfield',0,3,0.05,'Shot decision weight for MC.',1.15],
['cmRoleDM','CM shot role: defensive midfield',0,3,0.05,'Shot decision weight for DM.',0.50],
['cmRoleFB','CM shot role: fullbacks/wingbacks',0,3,0.05,'Shot decision weight for DL/DR/WBL/WBR.',0.28],
['cmRoleDC','CM shot role: centre-backs',0,3,0.05,'Shot decision weight for DC.',0.20]
];
for(const f of CM_LIVE_FIELDS){SIM_FIELDS.push(f);SIM_DEF[f[0]]=f[6];if(SIM[f[0]]===undefined)SIM[f[0]]=f[6];}
