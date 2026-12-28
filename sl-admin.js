/* coaches tab: saved coach list, editable before and between leagues. The league copies these at start */
const templateSeasons=()=>{const extra=[...new Set(db.players.map(p=>p.s))].filter(s=>s&&!SEASON_TEMPLATES.includes(s)).sort((a,b)=>b.localeCompare(a));return[...SEASON_TEMPLATES,...extra]};
const coachOfTeamInSeason=(team,s)=>db.coaches.find(c=>c.t===team&&c.s===s)||db.coaches.find(c=>c.t===team&&!c.s)||null;
function drawCoaches(){
  const tpls=templateSeasons(),cs=$('coachS'),prevS=cs.value;
  cs.innerHTML='<option value="">All seasons (default)</option>'+tpls.map(s=>`<option value="${esc(s)}">${esc(s)}</option>`).join('');
  cs.value=(prevS===''||tpls.includes(prevS))?prevS:'';
  const cf=$('coachFilterS'),prevF=cf.value||'__all__';
  const cSeasons=[...new Set([...allSeasons(),...db.coaches.map(c=>c.s).filter(Boolean)])].sort((a,b)=>a===LEAGUE_SEASON?-1:b===LEAGUE_SEASON?1:b.localeCompare(a));
  cf.innerHTML='<option value="__all__">All coaches</option><option value="">All seasons (default) only</option>'+cSeasons.map(s=>`<option value="${esc(s)}">${esc(s)}</option>`).join('');
  cf.value=(prevF==='__all__'||prevF===''||cSeasons.includes(prevF))?prevF:'__all__';
  const fv=cf.value,stBox=$('coachSeasonTeams');
  if(fv!=='__all__'&&fv!==''){
    const dm=seasonTeamDivMap(fv),ts=seasonTeams(fv);
    stBox.innerHTML=`<small class="mute" style="width:100%">Teams in ${esc(fv)} (tap a team to assign/edit its ${esc(fv)} coach):</small>`+ts.map(tm=>{
      const c=coachOfTeamInSeason(tm,fv),lbl=c?`${esc(c.n)} (${c.s?esc(c.s):'default'})`:'Auto Turkish coach';
      return`<button type="button" class="chip" data-ctm="${esc(tm)}"><b>${esc(tm)}</b>${dm.get(tm)===2?' <span class="tag">L2</span>':''}: ${lbl}</button>`;
    }).join('');
  }else stBox.innerHTML='';
  const q=($('coachFind')?.value||'').toLocaleLowerCase('tr');
  const shown=db.coaches.map((c,i)=>({c,i})).filter(({c})=>{
    if(fv===''&&c.s)return false;
    if(fv!=='__all__'&&fv!==''&&c.s&&c.s!==fv)return false;
    return(c.n+' '+(c.t||'')+' '+(c.s||'')).toLocaleLowerCase('tr').includes(q);
  });
  if(fv!=='__all__'&&fv!=='')shown.sort((a,b)=>(a.c.s===fv?0:1)-(b.c.s===fv?0:1)||b.c.r-a.c.r);
  $('coachList').innerHTML=shown.length?shown.map(({c,i})=>{
    const ag=c.age||COACH_AGE_MAP[c.n]||48,scope=(PLAY_STYLES[c.style]?PLAY_STYLES[c.style].label+' · ':'')+(c.t?(c.s?`${esc(c.t)} · ${esc(c.s)}`:`${esc(c.t)} · All seasons`):('free agent'+(c.s?` · ${esc(c.s)}`:'')));
    return`<div class="p"><span>${esc(c.n)} <small>${ag}y · ${scope}</small></span><span><b>${c.r}</b> <button data-ce="${i}" aria-label="Edit ${esc(c.n)}">Edit</button> <button data-cd="${i}" aria-label="Remove ${esc(c.n)}">Remove</button></span></div>`;
  }).join(''):'<p class="mute">No coaches match this filter.</p>';
}
function applyCoachDef(i,n,t,r,s,age,st){const c=db.coaches[i];if(n)c.n=n.trim();c.t=t.trim();c.r=Math.max(1,Math.min(99,Math.round(+r||c.r)));c.s=s?cleanSeason(s):'';if(age!==undefined&&+age>=28&&+age<=90)c.age=Math.round(+age);else if(!c.age)c.age=COACH_AGE_MAP[c.n]||48;if(st&&PLAY_STYLES[st])c.style=st;save();drawCoaches();$('cmsg').textContent='Saved — '+c.n+' ('+c.age+'y) is '+(c.t?'the coach of '+c.t+(c.s?' ('+c.s+')':' (all seasons)'):'a free agent')+' at rating '+c.r+'.';return c}
function editCoachDef(i){const c=db.coaches[i],d=$('dlg'),tpls=templateSeasons(),ss=(c.s&&!tpls.includes(c.s))?[c.s,...tpls]:tpls;
  const opts='<option value="">All seasons (default)</option>'+ss.map(s=>`<option value="${esc(s)}"${c.s===s?' selected':''}>${esc(s)}</option>`).join('');
  d.innerHTML=`<p>Edit coach</p><p><label>Name <input id="cn" value="${esc(c.n)}"></label></p><p><label>Team (empty = free agent) <input id="ct" value="${esc(c.t||'')}" list="teams"></label></p><p><label>Season <select id="cs">${opts}</select></label></p><p><label>Rating (1-99) <input id="co" type="number" min="1" max="99" value="${c.r}"></label> <label>Age <input id="ca" type="number" min="28" max="90" value="${c.age||COACH_AGE_MAP[c.n]||48}" style="width:76px"></label> <label>Style <select id="cst">${STYLE_KEYS.map(k=>`<option value="${k}"${styleOf(c)===k?' selected':''}>${PLAY_STYLES[k].label}</option>`).join('')}</select></label></p><div class="row"><button data-v="Save" class="go">Save</button><button data-v="Cancel">Cancel</button></div>`;
  d.oncancel=e=>e.preventDefault();
  d.onclick=e=>{const v=e.target.dataset.v;if(!v)return;const n=d.querySelector('#cn').value,t=d.querySelector('#ct').value,s=d.querySelector('#cs').value,r=d.querySelector('#co').value,age=d.querySelector('#ca').value,st=d.querySelector('#cst').value;d.close();
    if(v==='Save')applyCoachDef(i,n,t,r,s,age,st)};
  d.showModal()}
$('addCoach').onclick=()=>{const n=$('coachN').value.trim(),t=$('coachT').value.trim(),s=$('coachS').value,r=Math.round(+$('coachR').value),ag=Math.round(+$('coachA').value);
  if(!n||!(r>=1&&r<=99)){$('cmsg').textContent='Fill in a name and a rating from 1 to 99.';return}
  const age=(ag>=28&&ag<=90)?ag:(COACH_AGE_MAP[n]||48),st=($('coachSt')&&PLAY_STYLES[$('coachSt').value])?$('coachSt').value:'balanced';
  db.coaches.push({n,r,t,s:s?cleanSeason(s):'',age,style:st});save();drawCoaches();$('coachN').value=$('coachR').value=$('coachA').value='';$('cmsg').textContent='Coach added and saved.'};
$('coachFilterS').onchange=drawCoaches;
$('coachFind').oninput=drawCoaches;
$('coachSeasonTeams').onclick=e=>{const b=e.target.closest('[data-ctm]');if(!b)return;const tm=b.dataset.ctm,s=$('coachFilterS').value,idx=db.coaches.findIndex(c=>c.t===tm&&c.s===s);
  if(idx>=0){editCoachDef(idx);return}
  $('coachT').value=tm;$('coachS').value=s;$('coachN').focus();$('cmsg').textContent=`Assigning coach for ${tm} (${s}) — enter name & rating, then click Add coach.`};
$('coachList').onclick=async e=>{const b=e.target.closest('[data-ce],[data-cd]');if(!b)return;
  if(b.dataset.ce!==undefined)editCoachDef(+b.dataset.ce);
  else{const i=+b.dataset.cd,c=db.coaches[i];if(!c)return;
    if(!(await confirmTwice(`Remove coach <b>${esc(c.n)}</b>${c.t?' ('+esc(c.t)+(c.s?', '+esc(c.s):'')+')':''}?`,'Remove',`Are you sure you want to permanently remove <b>${esc(c.n)}</b>?`,'Yes, remove coach')))return;
    db.coaches.splice(i,1);save();drawCoaches();$('cmsg').textContent='Coach removed and saved.'}};
$('resetCoaches').onclick=async()=>{
  if(!(await confirmTwice('Bring back the original coaches? Changes you made to coaches will be lost.','Restore','Are you completely sure? All custom and per-season coaches will be permanently overwritten.','Yes, restore defaults')))return;
  db.coaches=JSON.parse(JSON.stringify(COACHES));save();drawCoaches();$('cmsg').textContent='Default coaches restored and saved.'};

/* database screen */
let dataTeamsSel=new Set();
function readDataFilters(){
  const curS=$('dataSeason')?.value||'',curL=$('dataLeague')?.value||'',q=($('find')?.value||'').toLocaleLowerCase('tr');
  const aMinRaw=+$('findAgeMin')?.value||0,aMaxRaw=+$('findAgeMax')?.value||0;
  const ageMin=aMinRaw>=15?aMinRaw:0,ageMax=aMaxRaw>=15?aMaxRaw:(ageMin>0&&!$('findAgeMax')?.value?ageMin:0);
  const fPos=$('findPos')?.value||'',oMin=+$('findOvrMin')?.value||0,oMax=+$('findOvrMax')?.value||0;
  const sort=$('dataSort')?.value||'ovr_desc';
  const attrMode=$('findAttrMode')?.value||'';
  return{curS,curL,q,ageMin,ageMax,fPos,oMin,oMax,sort,attrMode};
}
function matchPlayerFilter(p,f,checkTeam=true){
  if(f.curS&&p.s!==f.curS)return false;
  if(checkTeam&&f.curL&&String(p.lg||1)!==f.curL)return false;
  if(checkTeam&&dataTeamsSel.size&&!dataTeamsSel.has(p.t))return false;
  if(f.fPos&&(!p.p||!p.p.includes(f.fPos)))return false;
  if(f.ageMin||f.ageMax){if(!p.age)return false;if(f.ageMin&&p.age<f.ageMin)return false;if(f.ageMax&&p.age>f.ageMax)return false}
  if(f.oMin&&p.r<f.oMin)return false;
  if(f.oMax&&p.r>f.oMax)return false;
  if(f.attrMode==='fm'&&!(p.fmLinked||(typeof getFmProfile==='function'&&getFmProfile(p))))return false;
  if(f.attrMode==='weighted'&&!(typeof isWeightedPlayer==='function'&&isWeightedPlayer(p)))return false;
  if(f.attrMode==='auto'&&typeof isWeightedPlayer==='function'&&isWeightedPlayer(p))return false;
  if(f.q&&!(p.n+' '+(p.t||'')+' '+p.s).toLocaleLowerCase('tr').includes(f.q))return false;
  return true;
}
function sortPlayerList(arr,sort){
  arr.sort((a,b)=>{
    if(sort==='ovr_asc')return a.p.r-b.p.r||a.p.n.localeCompare(b.p.n,'tr');
    if(sort==='age_asc')return(a.p.age||99)-(b.p.age||99)||b.p.r-a.p.r;
    if(sort==='age_desc')return(b.p.age||0)-(a.p.age||0)||b.p.r-a.p.r;
    if(sort==='name_asc')return a.p.n.localeCompare(b.p.n,'tr')||b.p.r-a.p.r;
    return b.p.r-a.p.r||a.p.n.localeCompare(b.p.n,'tr');
  });
  return arr;
}
function getFilteredDbPlayers(){
  const f=readDataFilters();
  return sortPlayerList(db.players.map((p,i)=>({p,i})).filter(({p})=>matchPlayerFilter(p,f,true)),f.sort);
}
function openRenameTeamModal(initTeam='',initSeason=''){
  const allNm=allClubNamesAllSeasons();
  if(!allNm.length){$('msg').textContent='No teams found.';return}
  const curS=initSeason||$('dataSeason')?.value||'';
  const sTeams=curS?seasonAllTeams(curS,true):allNm;
  const defOld=(initTeam&&allNm.includes(initTeam))?initTeam:(dataTeamsSel.size===1?[...dataTeamsSel][0]:(sTeams[0]||allNm[0]));
  const d=$('dlg');if(d.open)d.close();
  const opts=(curS?sTeams:allNm).map(t=>`<option value="${esc(t)}"${t===defOld?' selected':''}>${esc(t)}</option>`).join('');
  d.innerHTML=`<h3 style="margin:0 0 6px;font-family:'Barlow Condensed',Impact,sans-serif;font-size:22px">Rename / Merge Team</h3>`
    +`<p class="mute" style="margin:0 0 8px">Renames the team across players, coaches, derbies, reputations, budgets, presidents, stadiums, colors &amp; 3rd League names. Case-insensitive matching finds existing clubs across seasons.</p>`
    +`<p><label>Team to rename <select id="rnOld" style="max-width:240px">${opts}</select></label></p>`
    +`<p><label>New team name <input id="rnNew" value="${esc(defOld)}" list="teams" style="width:240px"></label></p>`
    +(curS?`<p><label><input type="radio" name="rnScope" value="all" checked> All seasons where this name exists</label><br><label><input type="radio" name="rnScope" value="one"> Only season <b>${esc(curS)}</b></label></p>`:`<input type="hidden" id="rnAllOnly" value="1">`)
    +`<div id="rnPrev" class="rbox" style="font-size:13px;margin:8px 0"></div>`
    +`<div class="row"><button type="button" data-v="Apply" class="go">Rename / Merge</button><button type="button" data-v="Cancel">Cancel</button></div>`;
  const getInfo=()=>{
    const oldN=d.querySelector('#rnOld').value,typed=cleanTeam(d.querySelector('#rnNew').value);
    const allSc=!curS||(d.querySelector('input[name="rnScope"]:checked')?.value!=='one');
    const low=typed.toLocaleLowerCase('tr');
    const otherMatches=typed?allNm.filter(x=>x!==oldN&&x.toLocaleLowerCase('tr')===low):[];
    const canon=otherMatches.find(x=>x!==typed)||typed;
    const useCanon=!!(otherMatches.length&&canon!==typed);
    const targetChk=d.querySelector('#rnUseCanon');
    const finalN=(useCanon&&(!targetChk||targetChk.checked))?canon:typed;
    const plHit=db.players.filter(p=>p.t===oldN&&(allSc||p.s===curS));
    const seasonsHit=[...new Set([...plHit.map(p=>p.s),...Object.keys(db.league3||{}).filter(s=>(allSc||s===curS)&&(db.league3[s]||[]).includes(oldN))])];
    const sameSeasonCollision=finalN&&finalN!==oldN&&seasonsHit.some(s=>db.players.some(p=>p.s===s&&p.t===finalN));
    return{oldN,typed,finalN,allSc,otherMatches,canon,useCanon,plHit,seasonsHit,sameSeasonCollision};
  };
  const updatePrev=()=>{
    const inf=getInfo(),box=d.querySelector('#rnPrev');if(!box)return;
    if(!inf.typed||inf.typed===inf.oldN){box.innerHTML='<span class="mute">Enter a different new team name above.</span>';return}
    let h=`<div>Will update <b>${inf.plHit.length}</b> player(s) across <b>${inf.seasonsHit.length||1}</b> season(s) (${esc(inf.seasonsHit.join(', ')||'selected')}).</div>`;
    if(inf.otherMatches.length)h+=`<div style="margin-top:4px;color:#1a9e5c"><b>Case-insensitive match found:</b> "${esc(inf.otherMatches[0])}" already exists in other season(s).${inf.useCanon?` <label><input type="checkbox" id="rnUseCanon" checked> Unify using exact spelling <b>${esc(inf.canon)}</b></label>`:' They will share the exact same team name!'}</div>`;
    if(inf.sameSeasonCollision)h+=`<div style="margin-top:4px;color:#d97706"><b>Note:</b> "${esc(inf.finalN)}" already has players in the same season - squads will be merged (duplicate names skipped).</div>`;
    box.innerHTML=h;
  };
  d.querySelector('#rnOld').onchange=()=>{d.querySelector('#rnNew').value=d.querySelector('#rnOld').value;updatePrev()};
  d.querySelector('#rnNew').oninput=updatePrev;
  d.onchange=e=>{if(e.target.name==='rnScope'||e.target.id==='rnUseCanon')updatePrev()};
  updatePrev();
  d.oncancel=e=>e.preventDefault();
  d.onclick=async e=>{
    const v=e.target.dataset.v;if(!v)return;if(v==='Cancel'){d.close();return}
    const inf=getInfo();if(!inf.finalN||inf.finalN===inf.oldN)return;
    d.close();
    const msg1=`Rename <b>${esc(inf.oldN)}</b> -> <b>${esc(inf.finalN)}</b> (${inf.allSc?'all seasons':'season '+esc(curS)}, ${inf.plHit.length} player(s))?`;
    const msg2=inf.sameSeasonCollision?`<b>${esc(inf.finalN)}</b> already exists in a target season. Confirm merging them?`:`Confirm saving <b>${esc(inf.finalN)}</b> across your database?`;
    if(!(await confirmTwice(msg1,'Confirm',msg2,'Yes, apply rename')))return;
    const{oldN,finalN,allSc}=inf,inS=s=>allSc||s===curS;
    const haveInS=new Set(db.players.filter(p=>p.t===finalN).map(p=>p.s+'|'+p.n.toLocaleLowerCase('tr')));
    const remIdx=[];
    db.players.forEach((p,idx)=>{if(p.t===oldN&&inS(p.s)){const dk=p.s+'|'+p.n.toLocaleLowerCase('tr');if(haveInS.has(dk))remIdx.push(idx);else{p.t=finalN;haveInS.add(dk)}}});
    for(let k=remIdx.length-1;k>=0;k--){db.gone.push(id(db.players[remIdx[k]]));db.players.splice(remIdx[k],1)}
    db.gone=(db.gone||[]).map(g=>{const a=g.split('|');return(a.length===3&&a[1]===oldN&&inS(a[2]))?`${a[0]}|${finalN}|${a[2]}`:g});
    if(Array.isArray(db.teams))db.teams=[...new Set(db.teams.map(t=>t===oldN?finalN:t))];
    for(const c of(db.coaches||[]))if(c.t===oldN&&(allSc||!c.s||c.s===curS))c.t=finalN;
    for(const s of Object.keys(db.league3||{}))if(inS(s)&&Array.isArray(db.league3[s]))db.league3[s]=[...new Set(db.league3[s].map(x=>x===oldN?finalN:x))];
    for(const s of Object.keys(DERBIES||{}))if(inS(s)&&Array.isArray(DERBIES[s])){const seenD=new Set(),out=[];for(const[a,b,tp]of DERBIES[s]){const na=a===oldN?finalN:a,nb=b===oldN?finalN:b;if(na===nb)continue;const dk=[na,nb].sort().join('|');if(!seenD.has(dk)){seenD.add(dk);out.push([na,nb,tp])}}DERBIES[s]=out}
    for(const mp of[REPS,START_BUDGETS,PRESIDENTS,STADIUMS])for(const s of Object.keys(mp||{}))if(inS(s)&&mp[s]&&Object.prototype.hasOwnProperty.call(mp[s],oldN)){if(!Object.prototype.hasOwnProperty.call(mp[s],finalN))mp[s][finalN]=mp[s][oldN];delete mp[s][oldN]}
    if(CLUB_COLORS&&Object.prototype.hasOwnProperty.call(CLUB_COLORS,oldN)){if(!Object.prototype.hasOwnProperty.call(CLUB_COLORS,finalN))CLUB_COLORS[finalN]=CLUB_COLORS[oldN];if(allSc||!db.players.some(p=>p.t===oldN))delete CLUB_COLORS[oldN]}
    if(dataTeamsSel.has(oldN)){dataTeamsSel.delete(oldN);dataTeamsSel.add(finalN)}
    changed(`Renamed ${oldN} -> ${finalN}.`);
  };
  d.showModal();
}
function drawData(){
  if(typeof syncFmSeasonSelect==='function')syncFmSeasonSelect();
  const tpls=templateSeasons(),impSel=$('season'),prevImp=impSel.value;
  impSel.innerHTML=tpls.map(s=>`<option value="${esc(s)}">${esc(s)}</option>`).join('');
  impSel.value=tpls.includes(prevImp)?prevImp:LEAGUE_SEASON;

  const tp=db.transferPool||[];
  const noAgeClub=db.players.filter(p=>!p.age).length,noAgePool=tp.filter(p=>!p.age).length,noAgeTot=noAgeClub+noAgePool;
  const isPool=dataView==='pool',isInc=dataView==='inc';
  $('viewClubBtn').setAttribute('aria-pressed',dataView==='db');
  $('viewPoolBtn').setAttribute('aria-pressed',isPool);
  $('viewIncBtn').setAttribute('aria-pressed',isInc);
  $('viewPoolBtn').textContent=`Transfer Pool (${tp.length})`;
  $('viewIncBtn').textContent=`Incomplete (${noAgeTot})`;
  $('bulkMoveBtn').hidden=isPool||isInc;
  $('saveAllAgesBtn').hidden=!isInc;
  $('dataTeam').hidden=isPool;
  $('dataTeams').hidden=isPool||isInc;
  if($('renameTeamBtn'))$('renameTeamBtn').hidden=isPool||isInc;

  const warn=$('ageWarn');
  if(noAgeTot>0){
    warn.hidden=false;
    warn.innerHTML=`<div class="row" style="justify-content:space-between"><span>! <b>${noAgeClub}</b> club player(s) and <b>${noAgePool}</b> transfer pool player(s) are missing an <b>Age</b> (they default to 25 in leagues until set).</span>${!isInc?'<button type="button" id="fixIncBtn" class="chip">Fix incomplete players</button>':''}</div>`;
  }else warn.hidden=true;

  const allTeams=[...new Set([...db.teams,...db.players.map(p=>p.t)])].sort((a,b)=>a.localeCompare(b,'tr'));
  $('teams').innerHTML=allTeams.map(t=>`<option value="${esc(t)}">`).join('');
  const f=readDataFilters();

  if(isInc){
    const seasons=allSeasons(),ds=$('dataSeason'),prevS=ds.value;
    const allS=[...new Set([...seasons,...tp.map(p=>p.s)])].sort((a,b)=>a===LEAGUE_SEASON?-1:b===LEAGUE_SEASON?1:b.localeCompare(a));
    ds.innerHTML=`<option value="">All seasons (${noAgeTot})</option>`+allS.map(s=>{
      const cnt=db.players.filter(p=>!p.age&&p.s===s).length+tp.filter(p=>!p.age&&p.s===s).length;
      return`<option value="${esc(s)}">${esc(s)} (${cnt})</option>`;
    }).join('');
    ds.value=allS.includes(prevS)?prevS:'';
    const curS=ds.value;
    const clubInc=db.players.filter(p=>!p.age&&(!curS||p.s===curS));
    const tMap={};for(const p of clubInc)tMap[p.t]=(tMap[p.t]||0)+1;
    const sTeams=Object.keys(tMap).sort((a,b)=>a.localeCompare(b,'tr'));
    const dt=$('dataTeam'),prevT=dt.value;
    dt.innerHTML=`<option value="">All teams + Pool</option>`+sTeams.map(t=>`<option value="${esc(t)}">${esc(t)} (${tMap[t]})</option>`).join('');
    dt.value=sTeams.includes(prevT)?prevT:'';
    const curT=dt.value,f2={...f,curS,ageMin:0,ageMax:0};
    const items=[];
    db.players.forEach((p,i)=>{if(!p.age&&(!curT||p.t===curT)&&matchPlayerFilter(p,f2,false)&&(!f2.curL||String(p.lg||1)===f2.curL))items.push({kind:'db',i,p})});
    if(!curT)tp.forEach((p,i)=>{if(!p.age&&matchPlayerFilter({...p,t:''},f2,false))items.push({kind:'pool',i,p})});
    sortPlayerList(items,f.sort);
    $('count').textContent=`${items.length} incomplete player(s) missing age`+(curS?` in ${curS}`:'');
    $('all').innerHTML=items.length?items.map(({kind,i,p})=>`<div class="p"><span>${esc(p.n)}${wgtTag(p)} <small>${kind==='pool'?'Transfer Pool':esc(p.t)}, ${esc(p.s)}, ${p.p.join('/')}</small></span><span class="row" style="gap:6px"><b>${p.r}</b><input type="number" min="15" max="45" placeholder="Age" data-ageinp="${kind}|${i}" style="width:70px;padding:4px 6px"><button type="button" data-pedit="${kind}|${i}">Edit</button> <button type="button" data-agesave="${kind}|${i}">Save</button></span></div>`).join(''):'<p class="mute">All players in this filter have ages set!</p>';
    if(typeof renderBiasStudio==='function')renderBiasStudio();
    return;
  }

  if(isPool){
    const pSeasons=[...new Set(tp.map(p=>p.s))].sort((a,b)=>b.localeCompare(a));
    const ds=$('dataSeason'),prevS=ds.value;
    ds.innerHTML=`<option value="">All pool seasons (${tp.length})</option>`+pSeasons.map(s=>`<option value="${esc(s)}">${esc(s)} (${tp.filter(p=>p.s===s).length})</option>`).join('');
    ds.value=pSeasons.includes(prevS)?prevS:'';
    const fPool={...f,curS:ds.value};
    const shown=sortPlayerList(tp.map((p,i)=>({p,i})).filter(({p})=>matchPlayerFilter({...p,t:''},fPool,false)),f.sort);
    $('count').textContent=`${shown.length} Transfer Pool players`+(fPool.curS?` in ${fPool.curS}`:'')+(shown.length!==tp.length?` (${tp.length} total)`:'');
    $('all').innerHTML=shown.length?shown.map(({p,i})=>`<div class="p" data-prow="pool|${i}" aria-pressed="${biasStudioOn&&biasSel&&biasSel.kind==='pool'&&biasSel.idx===i}"><span>${esc(p.n)}${wgtTag(p)} <small>${esc(p.s)}, ${p.p.join('/')}${p.age?`, ${p.age}y`:' - <span class="tag inj">No age</span>'}</small></span><span><b>${p.r}</b> <button type="button" data-pedit="pool|${i}">Edit</button> <button type="button" data-ptoc="${i}">-&gt; Club</button> <button type="button" data-pdel="${i}" aria-label="Remove ${esc(p.n)}">Remove</button></span></div>`).join(''):'<p class="mute">Transfer Pool is empty for this selection. Add players or move/copy them from Club players.</p>';
    if(typeof renderBiasStudio==='function')renderBiasStudio();
    return;
  }

  const seasons=allSeasons(),ds=$('dataSeason'),prevS=ds.value;
  ds.innerHTML=`<option value="">All seasons (${db.players.length})</option>`+seasons.map(s=>`<option value="${esc(s)}">${esc(s)} (${db.players.filter(p=>p.s===s).length})</option>`).join('');
  ds.value=seasons.includes(prevS)?prevS:'';
  const curS=ds.value,curL=$('dataLeague')?$('dataLeague').value:'';

  const inSeason=db.players.filter(p=>(!curS||p.s===curS)&&(!curL||String(p.lg||1)===curL));
  const teamCounts={},teamDiv={};for(const p of inSeason){teamCounts[p.t]=(teamCounts[p.t]||0)+1;const lv=(p.lg||1)===2?2:1;if(!teamDiv[p.t]||lv===1)teamDiv[p.t]=lv}
  if(!curS)for(const t of db.teams)if(!(t in teamCounts))teamCounts[t]=0;
  const sTeams=Object.keys(teamCounts).sort((a,b)=>a.localeCompare(b,'tr'));
  for(const tm of [...dataTeamsSel])if(!sTeams.includes(tm))dataTeamsSel.delete(tm);

  const dt=$('dataTeam');
  dt.innerHTML=`<option value="">All teams (${sTeams.length})</option>`+sTeams.map(t=>`<option value="${esc(t)}">${esc(t)} (${teamCounts[t]})${teamDiv[t]===2?' - 2. Lig':''}</option>`).join('');
  dt.value=dataTeamsSel.size===1?[...dataTeamsSel][0]:'';

  const singleT=dataTeamsSel.size===1?[...dataTeamsSel][0]:'';
  const clrBtn=dataTeamsSel.size?`<button type="button" id="clrTeamsBtn" class="chip" style="border-color:var(--red)">Clear teams (${dataTeamsSel.size})</button>`:'';
  const mvBtn=singleT&&teamCounts[singleT]>0?`<button type="button" id="toggleTeamLgBtn" class="chip" style="border-color:var(--red)">Move ${esc(singleT)} -&gt; ${teamDiv[singleT]===2?'1st':'2nd'} League</button>`:'';
  $('dataTeams').innerHTML=clrBtn+mvBtn+sTeams.map(t=>`<button type="button" class="chip" data-dt="${esc(t)}" aria-pressed="${dataTeamsSel.has(t)}">${esc(t)} (${teamCounts[t]})${teamDiv[t]===2?' - 2.Lig':''}</button>`).join('')+(sTeams.length?'':'<small class="mute">No teams in this selection.</small>');

  const shown=getFilteredDbPlayers();
  if($('l3Season')){
    const tpls=templateSeasons(),l3Sel=$('l3Season'),prevL3=l3Sel.value;
    const allL3S=[...new Set([...tpls,...Object.keys(db.league3||{})])].sort((a,b)=>a===LEAGUE_SEASON?-1:b===LEAGUE_SEASON?1:b.localeCompare(a));
    l3Sel.innerHTML=allL3S.map(s=>`<option value="${esc(s)}">${esc(s)} (${getLeague3(s).length})</option>`).join('');
    l3Sel.value=allL3S.includes(prevL3)?prevL3:(curS&&allL3S.includes(curS)?curS:LEAGUE_SEASON);
    const l3s=l3Sel.value,cf=$('l3CopyFrom'),prevCf=cf.value;
    const srcOpts=allL3S.filter(s=>s!==l3s&&getLeague3(s).length>0);
    cf.innerHTML=srcOpts.length?srcOpts.map(s=>`<option value="${esc(s)}">${esc(s)} (${getLeague3(s).length})</option>`).join(''):'<option value="">No other seasons</option>';
    if(srcOpts.includes(prevCf))cf.value=prevCf;
    $('copyL3Btn').disabled=!srcOpts.length;
    const dm3=seasonTeamDivMap(l3s);
    if($('l3List'))$('l3List').innerHTML=getLeague3(l3s).map((nm,idx)=>`<button type="button" class="chip" data-del-l3="${idx}" title="Click to remove">${esc(nm)}${dm3.has(nm)?` <small class="mute">(in L${dm3.get(nm)})</small>`:''} x</button>`).join('')||`<small class="mute">No 3rd League names in ${esc(l3s)} yet.</small>`;
  }

  const visTeams=new Set(shown.map(({p})=>p.t)).size;
  $('count').textContent=`${shown.length} players, ${dataTeamsSel.size?visTeams:(curS?sTeams.length:visTeams)} teams`+(curS?` in ${curS}`:'')+(shown.length!==db.players.length?` (${db.players.length} total)`:'');
  const _lim=window._dataShowAll?shown.length:200;
  $('all').innerHTML=shown.length?shown.slice(0,_lim).map(({p,i})=>`<div class="p" data-prow="db|${i}" aria-pressed="${biasStudioOn&&biasSel&&biasSel.kind==='db'&&biasSel.idx===i}"><span>${esc(p.n)}${wgtTag(p)}${(p.lg||1)===2?' <span class="tag">2. Lig</span>':''} <small>${esc(p.t)}, ${esc(p.s)}, ${p.p.join('/')}${p.age?`, ${p.age}y`:' - <span class="tag inj">No age</span>'}</small></span><span><b>${p.r}</b> <button type="button" data-pedit="db|${i}">Edit</button> <button type="button" data-topool="${i}">-&gt; Pool</button> <button data-del="${i}" aria-label="Remove ${esc(p.n)}">Remove</button></span></div>`).join('')+(shown.length>_lim?`<button type="button" id="dataShowAllBtn" class="chip" style="margin:6px auto">Show all ${shown.length} players</button>`:''):'<p class="mute">No matching players.</p>';
  if(typeof renderBiasStudio==='function')renderBiasStudio();
}
$('viewClubBtn').onclick=()=>{dataView='db';drawData()};
$('viewPoolBtn').onclick=()=>{dataView='pool';drawData()};
$('viewIncBtn').onclick=()=>{dataView='inc';drawData()};
if($('biasStudioBtn'))$('biasStudioBtn').onclick=()=>{if(dataView==='inc')dataView='db';biasStudioOn=!biasStudioOn;drawData()};
$('ageWarn').onclick=e=>{if(e.target.id==='fixIncBtn'){dataView='inc';drawData()}};
$('dataSeason').onchange=()=>{$('dataTeam').value='';if($('l3Season')&&$('dataSeason').value)$('l3Season').value=$('dataSeason').value;drawData()};
if($('dataLeague'))$('dataLeague').onchange=()=>{$('dataTeam').value='';drawData()};
if($('l3Season'))$('l3Season').onchange=()=>{if($('l3Msg'))$('l3Msg').textContent='';drawData()};
if($('addL3Btn'))$('addL3Btn').onclick=()=>{
  const s=$('l3Season')?$('l3Season').value:LEAGUE_SEASON,arr=getLeague3(s);
  const raw=$('l3Input').value.split(/[,\n]/).map(cleanTeam).filter(Boolean);
  if(!raw.length)return;
  let added=0;for(const nm of raw)if(!arr.includes(nm)){arr.push(nm);added++}
  $('l3Input').value='';save();drawData();renderStadEditor();renderDerbyEditor();
  if($('l3Msg'))$('l3Msg').textContent=added?`Added ${added} name(s) to ${s}.`:`Already in ${s}.`;
};
if($('copyL3Btn'))$('copyL3Btn').onclick=()=>{
  const fromS=$('l3CopyFrom').value,toS=$('l3Season').value;
  if(!fromS||fromS===toS)return;
  const src=getLeague3(fromS),dst=getLeague3(toS);
  let added=0;for(const nm of src)if(!dst.includes(nm)){dst.push(nm);added++}
  save();drawData();renderStadEditor();renderDerbyEditor();
  if($('l3Msg'))$('l3Msg').textContent=`Copied ${added} new name(s) from ${fromS} → ${toS}.`;
};
if($('copyL3AllBtn'))$('copyL3AllBtn').onclick=async()=>{
  const fromS=$('l3Season').value,src=getLeague3(fromS);
  if(!src.length){if($('l3Msg'))$('l3Msg').textContent=`No names in ${fromS} to copy.`;return}
  const targets=allSeasons().filter(s=>s!==fromS);
  if(!targets.length)return;
  if((await ask(`<p>Copy <b>${src.length}</b> 3rd League name(s) from <b>${esc(fromS)}</b> into all ${targets.length} other player season(s)?</p>`,['Copy to all','Cancel'])).v!=='Copy to all')return;
  for(const ts of targets){const dst=getLeague3(ts);for(const nm of src)if(!dst.includes(nm))dst.push(nm)}
  save();drawData();renderStadEditor();renderDerbyEditor();
  if($('l3Msg'))$('l3Msg').textContent=`Copied ${fromS} names to ${targets.length} season(s).`;
};
if($('l3List'))$('l3List').onclick=e=>{const b=e.target.closest('[data-del-l3]');if(b){const s=$('l3Season')?$('l3Season').value:LEAGUE_SEASON;getLeague3(s).splice(+b.dataset.delL3,1);save();drawData();renderStadEditor();renderDerbyEditor();if($('l3Msg'))$('l3Msg').textContent=`Removed from ${s}.`}};
$('dataTeam').onchange=()=>{const v=$('dataTeam').value;dataTeamsSel=v?new Set([v]):new Set();drawData()};
$('dataTeams').onclick=e=>{
  if(e.target.id==='clrTeamsBtn'){dataTeamsSel.clear();$('dataTeam').value='';drawData();return}
  if(e.target.id==='toggleTeamLgBtn'){
    const curS=$('dataSeason').value,curT=dataTeamsSel.size===1?[...dataTeamsSel][0]:$('dataTeam').value;if(!curT)return;
    const match=db.players.filter(p=>p.t===curT&&(!curS||p.s===curS));if(!match.length)return;
    const nl=match.every(p=>(p.lg||1)===2)?1:2;
    for(const p of match)p.lg=nl;
    changed(`Moved ${curT}${curS?' ('+curS+')':''} to ${nl===2?'2nd':'1st'} League.`);
    return;
  }
  const b=e.target.closest('[data-dt]');if(!b)return;const t=b.dataset.dt;if(dataTeamsSel.has(t))dataTeamsSel.delete(t);else dataTeamsSel.add(t);drawData();
};
['findAgeMin','findAgeMax','findOvrMin','findOvrMax'].forEach(id=>{const el=$(id);if(el)el.oninput=()=>{window._dataShowAll=false;clearTimeout(_findT);_findT=setTimeout(drawData,110)}});
['findPos','dataSort','findAttrMode'].forEach(id=>{const el=$(id);if(el)el.onchange=()=>{window._dataShowAll=false;drawData()}});
if($('clearDataFiltersBtn'))$('clearDataFiltersBtn').onclick=()=>{dataTeamsSel.clear();if($('dataTeam'))$('dataTeam').value='';if($('dataLeague'))$('dataLeague').value='';['find','findAgeMin','findAgeMax','findOvrMin','findOvrMax','findPos','findAttrMode'].forEach(id=>{if($(id))$(id).value=''});if($('dataSort'))$('dataSort').value='ovr_desc';window._dataShowAll=false;drawData()};
if($('renameTeamBtn'))$('renameTeamBtn').onclick=()=>openRenameTeamModal();
$('addTarget').onchange=()=>{const tp=$('addTarget').value==='pool';$('qt').disabled=tp;$('qt').placeholder=tp?'Not needed (Transfer Pool)':'Team'};
const changed=m=>{save();drawData();drawCoaches();renderDerbyEditor();if(typeof TL!=='undefined'&&TL&&!$('test').hidden)renderTestLab();newDraft();$('msg').textContent=m||''};
const season=()=>cleanSeason($('season').value||LEAGUE_SEASON);
async function load(text){
  try{
    if(!text||!text.trim()){$('msg').textContent='Paste players into the box first.';return}
    $('msg').textContent='Reading pasted players...';
    found_=[];foundPool_=[];ageOnly_=[];
    const toPool=$('addTarget').value==='pool';
    const[,bad]=importText(text,season(),toPool);
    if(!found_.length&&!foundPool_.length&&!ageOnly_.length){
      $('msg').textContent=bad?`${bad} unreadable line(s). Check format or use Update ages only.`:'No players recognized in pasted text.';
      return;
    }
    const[n,skip,upd,same1]=await merge(found_);
    const[np,skp,updp,same2]=await mergePool(foundPool_);
    const[ua,sa,ma]=await applyAgeOnly(ageOnly_,toPool);
    const totBad=bad+ma,totSame=same1+same2+sa;
    const parts=[`Added ${n+np}.`];
    if(upd+updp+ua)parts.push(`Updated ${upd+updp+ua} age(s).`);
    if(totSame)parts.push(`${totSame} already up to date.`);
    const otherSkip=(skip+skp)-same1-same2;
    if(otherSkip>0)parts.push(`${otherSkip} skipped.`);
    if(totBad)parts.push(`${totBad} unreadable.`);
    changed(parts.join(' '));
  }catch(err){
    console.error(err);
    $('msg').textContent='Import error: '+(err&&err.message?err.message:String(err));
  }
}
async function loadAgesOnly(text){
  try{
    if(!text||!text.trim()){$('msg').textContent='Paste players into the box first.';return}
    $('msg').textContent='Scanning ages...';
    const toPool=$('addTarget').value==='pool';
    const list=extractAgesOnly(text,season());
    if(!list.length){$('msg').textContent='No players with ages (15-45) found in pasted text.';return}
    const[ua,sa,ma]=await applyAgeOnly(list,toPool);
    const parts=[];
    if(ua)parts.push(`Updated ${ua} age(s).`);
    if(sa)parts.push(`${sa} already had same age.`);
    if(ma)parts.push(`${ma} not found in ${toPool?'Transfer Pool':'saved clubs'}.`);
    if(!parts.length)parts.push('No age changes applied.');
    if(ua)changed(parts.join(' '));else $('msg').textContent=parts.join(' ');
  }catch(err){
    console.error(err);
    $('msg').textContent='Age update error: '+(err&&err.message?err.message:String(err));
  }
}
$('imp').onclick=()=>load($('paste').value);
$('impAges').onclick=()=>loadAgesOnly($('paste').value);
$('file').onchange=async e=>{const f=e.target.files[0];if(f)await load(await f.text());e.target.value=''};
$('qa').onclick=async()=>{found_=[];foundPool_=[];const ag=$('qaAge').value;if($('addTarget').value==='pool'){if(!addPool($('qn').value,positions($('qp').value),$('qr').value,season(),ag))return $('msg').textContent='Fill in name, a valid position and a rating from 1 to 99.';const[n,,upd]=await mergePool(foundPool_);$('qn').value=$('qr').value=$('qp').value=$('qaAge').value='';changed(n?'Added to Transfer Pool.':upd?'Age updated in Transfer Pool.':'Nothing added.')}else{if(!add($('qn').value,$('qt').value,positions($('qp').value),$('qr').value,season(),ag))return $('msg').textContent='Fill in name, team, a valid position and a rating from 1 to 99.';const[n,,upd]=await merge(found_);$('qn').value=$('qr').value=$('qp').value=$('qaAge').value='';changed(n?'Player added.':upd?'Player age updated.':'Nothing added.')}};
$('at').onclick=()=>{const t=$('nt').value.trim();if(t){db.teams=[...new Set([...db.teams,t])];$('nt').value='';changed('Team added. It joins once it has players.')}};
async function transferOneToPool(p,idx,targetSeason,move){
  await mergePool([{n:p.n,p:[...p.p],r:p.r,s:cleanSeason(targetSeason),...(p.age?{age:p.age}:{}),...(p.attrMode?{attrMode:p.attrMode}:{}),...(p.w?{w:{...p.w}}:{}),...(p.attrs?{attrs:{...p.attrs}}:{})}]);
  if(move){db.gone.push(id(p));db.players.splice(idx,1)}
}
$('saveAllAgesBtn').onclick=()=>{
  let cnt=0;
  $('all').querySelectorAll('[data-ageinp]').forEach(inp=>{
    const ca=cleanAge(inp.value);if(!ca)return;
    const[kind,idxStr]=inp.dataset.ageinp.split('|'),idx=+idxStr;
    const p=kind==='pool'?db.transferPool[idx]:db.players[idx];
    if(p){p.age=ca;cnt++}
  });
  if(cnt)changed(`Saved ages for ${cnt} player(s).`);
};
$('bulkMoveBtn').onclick=async()=>{
  const curS=$('dataSeason').value;
  const list=getFilteredDbPlayers();
  if(!list.length)return $('msg').textContent='No players match the current filter.';
  const tpls=templateSeasons(),defS=curS||season(),opts=tpls.map(s=>`<option value="${esc(s)}"${s===defS?' selected':''}>${esc(s)}</option>`).join('');
  const a=await ask(`<p>Send <b>${list.length}</b> filtered player(s) to Transfer Pool?</p><p><label>Target pool season <select id="newName">${opts}</select></label></p>`,['Copy to Pool','Move to Pool','Cancel']);
  if(a.v==='Cancel')return;
  const move=a.v==='Move to Pool',ts=cleanSeason(a.name||defS);
  if(move&&list.length>1&&!(await confirmTwice(`Move <b>${list.length}</b> players out of their clubs into <b>${esc(ts)}</b> Transfer Pool?`,'Move','Are you sure? Those players will leave their club squads.', 'Yes, move all')))return;
  foundPool_=list.map(({p})=>({n:p.n,p:[...p.p],r:p.r,s:ts,...(p.age?{age:p.age}:{}),...(p.attrMode?{attrMode:p.attrMode}:{}),...(p.w?{w:{...p.w}}:{}),...(p.attrs?{attrs:{...p.attrs}}:{})}));
  const[np,skp]=await mergePool(foundPool_);
  if(move){for(const{p,i}of list.slice().sort((x,y)=>y.i-x.i)){db.gone.push(id(p));db.players.splice(i,1)}}
  changed(`${move?'Moved':'Copied'} ${np} player(s) to ${ts} Transfer Pool.`+(skp?` ${skp} skipped.`:''));
};
$('all').onkeydown=e=>{if(e.key==='Enter'&&e.target.dataset.ageinp){const btn=$('all').querySelector(`[data-agesave="${e.target.dataset.ageinp}"]`);if(btn)btn.click()}};
$('all').onclick=async e=>{
  if(e.target.id==='dataShowAllBtn'){window._dataShowAll=true;drawData();return}
  const ped=e.target.closest('[data-pedit]');if(ped){const[k,ix]=ped.dataset.pedit.split('|');if(biasStudioOn&&k!=='inc')selectStudioPlayer(k,+ix);else openPlayerEditorModal(k,+ix);return}
  if(biasStudioOn&&!e.target.closest('button')){const row=e.target.closest('[data-prow]');if(row){const[k,ix]=row.dataset.prow.split('|');selectStudioPlayer(k,+ix);return}}
  const as=e.target.closest('[data-agesave]');
  if(as){const key=as.dataset.agesave,inp=$('all').querySelector(`[data-ageinp="${key}"]`),ca=cleanAge(inp&&inp.value);
    if(!ca)return $('msg').textContent='Enter an age from 15 to 45.';
    const[kind,idxStr]=key.split('|'),idx=+idxStr,p=kind==='pool'?db.transferPool[idx]:db.players[idx];
    if(!p)return;p.age=ca;changed(`Saved age ${ca} for ${p.n}.`);return;
  }
  const tp=e.target.closest('[data-topool]');
  if(tp){const i=+tp.dataset.topool,p=db.players[i];if(!p)return;
    const tpls=templateSeasons(),defS=p.s||season(),opts=tpls.map(s=>`<option value="${esc(s)}"${s===defS?' selected':''}>${esc(s)}</option>`).join('');
    const a=await ask(`<p>Send <b>${esc(p.n)}</b> (${esc(p.t)}, ${p.p.join('/')}, ${p.r}) to Transfer Pool?</p><p><label>Target pool season <select id="newName">${opts}</select></label></p>`,['Copy to Pool','Move to Pool','Cancel']);
    if(a.v==='Cancel')return;
    const ts=cleanSeason(a.name||defS),move=a.v==='Move to Pool';
    await transferOneToPool(p,i,ts,move);
    changed(`${move?'Moved':'Copied'} ${p.n} to ${ts} Transfer Pool.`);return;
  }
  const pc=e.target.closest('[data-ptoc]');
  if(pc){const i=+pc.dataset.ptoc,p=db.transferPool[i];if(!p)return;
    const tpls=templateSeasons(),opts=tpls.map(s=>`<option value="${esc(s)}"${s===p.s?' selected':''}>${esc(s)}</option>`).join('');
    const d=$('dlg');if(d.open)d.close();
    d.innerHTML=`<p>Send <b>${esc(p.n)}</b> (${p.p.join('/')}, ${p.r}) to a Club?</p><p><label>Team <input id="mvT" list="teams" placeholder="Club name"></label></p><p><label>Season <select id="mvS">${opts}</select></label></p><div class="row"><button data-v="Copy" class="go">Copy to Club</button><button data-v="Move">Move to Club</button><button data-v="Cancel">Cancel</button></div>`;
    d.oncancel=ev=>ev.preventDefault();
    const res=await new Promise(done=>{d.onclick=ev=>{const v=ev.target.dataset.v;if(!v)return;const tm=cleanTeam(d.querySelector('#mvT').value),ss=cleanSeason(d.querySelector('#mvS').value);d.close();done({v,tm,ss})};d.showModal()});
    if(res.v==='Cancel'||!res.tm)return;
    found_=[];add(p.n,res.tm,[...p.p],p.r,res.ss,p.age);
    const[n]=await merge(found_);
    if(res.v==='Move'&&n>0)db.transferPool.splice(i,1);
    changed(`${res.v==='Move'?'Moved':'Copied'} ${p.n} to ${res.tm} (${res.ss}).`);return;
  }
  const pd=e.target.closest('[data-pdel]');
  if(pd){const i=+pd.dataset.pdel,p=db.transferPool[i];if(!p)return;
    if(!(await confirmTwice(`Remove <b>${esc(p.n)}</b> (${esc(p.s)}, ${p.r}) from Transfer Pool?`,'Remove',`Are you sure you want to permanently remove <b>${esc(p.n)}</b> from the Transfer Pool?`,'Yes, delete player')))return;
    db.transferPool.splice(i,1);changed('Removed from Transfer Pool.');return;
  }
  const i=e.target.dataset.del;if(i===undefined)return;const p=db.players[i];if(!p)return;
  if(!(await confirmTwice(`Remove <b>${esc(p.n)}</b> (${esc(p.t)}, ${esc(p.s)}, ${p.r})?`,'Remove',`Are you completely sure you want to permanently remove <b>${esc(p.n)}</b>?`,'Yes, delete player')))return;
  db.gone.push(id(p));db.players.splice(i,1);changed('Player removed.');
};
let _findT=0;$('find').oninput=()=>{window._dataShowAll=false;clearTimeout(_findT);_findT=setTimeout(drawData,110)};
function download(name,text,type){const u=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),10000)}
if(hasServer){
  $('srvBadge').textContent='Auto-save ON (sl-data.js)';$('srvBadge').className='badge ok';
  if($('saveNote'))$('saveNote').textContent='Auto-saving all edits directly to sl-data.js (3 backups max).';
}else{
  $('srvBadge').textContent='Offline mode (start play.bat for disk auto-save)';
  $('dlFallback').hidden=false;
  $('dlFallback').onclick=()=>{
    db.sim={...SIM};db.derbies=DERBIES;db.reputations=REPS;db.repFloor=REP_FLOOR;
    db.startBudgets=START_BUDGETS;db.presidents=PRESIDENTS;db.stadiums=STADIUMS;db.clubColors=CLUB_COLORS;db.transferPool=db.transferPool||[];db.league3=normalizeLeague3(db.league3);
    download('sl-data.js','window.SL_DEFAULTS='+JSON.stringify(db).replace(/</g,'\\u003c')+';\n','text/javascript');
    $('msg').textContent='Downloaded sl-data.js (run play.bat for instant auto-save).';
  };
}
function show(tab){for(const t of['Play','Coaches','Data','League','Cup','Transfer','Test']){$(t.toLowerCase()).hidden=t!==tab;$('t'+t).setAttribute('aria-pressed',t===tab)}}
for(const t of['Play','Coaches','Data','League','Cup','Transfer','Test'])$('t'+t).onclick=()=>{if(t==='Coaches'){renderDerbyEditor();renderRepEditor();renderBudgetEditor();renderPresEditor();renderStadEditor();renderColorEditor()}if(t==='Cup')drawCup();if(t==='Transfer')renderTransferWindow();if(t==='Test')renderTestLab();show(t)};
$('form').innerHTML=Object.keys(F).map(f=>`<option>${f}</option>`).join('');
$('form').onchange=async()=>{if(busy||spun||slots.some(s=>s.pl)){const to=$('form').value;$('form').value=form;if((await ask('<p>Changing formation restarts the draft.</p>',['Restart','Cancel'])).v!=='Restart')return;$('form').value=to}newDraft()};
$('reset').onclick=async()=>{
  if(L&&!(await confirmTwice('Start a new draft? Your current league and Turkish Cup progress will be lost.','New draft','Are you completely sure you want to end the current season?','Yes, start new draft')))return;
  if(!L&&slots.some(s=>s.pl)&&(await ask('<p>Clear your current drafted players and start a new draft?</p>',['New draft','Cancel'])).v!=='New draft')return;
  newDraft();
};$('hide').onchange=draw;
$('practice').onclick=()=>{
  newDraft();
  const used=new Set(),okKeys=eligibleKeys();
  for(const s of slots){
    const pool=db.players.filter(p=>rollSeasons.has(p.s)&&okKeys.has(key(p))&&!used.has(p.n)&&p.p.includes(s.pos));
    if(!pool.length){$('hint').textContent='Not enough players in selected seasons to fill '+s.pos;draw();return}
    const tm=any([...new Set(pool.map(key))]);
    const pickP=any(pool.filter(p=>key(p)===tm));
    s.pl=pickP;used.add(pickP.n);
  }
  for(let k=0;k<5;k++){
    const pool=db.players.filter(p=>rollSeasons.has(p.s)&&okKeys.has(key(p))&&!used.has(p.n)&&!p.p.every(x=>x==='GK'));
    if(!pool.length)break;
    const tm=any([...new Set(pool.map(key))]);
    const pk=any(pool.filter(p=>key(p)===tm));
    draftSubs.push(pk);used.add(pk.n);
  }
  if(db.coaches.length)spunC=any(db.coaches);
  draw();
};
if(!db.coaches)db.coaches=JSON.parse(JSON.stringify(COACHES));
for(const c of db.coaches)if(!c.age)c.age=COACH_AGE_MAP[c.n]||48;
let pdDownOut=false;
$('pdlg').onmousedown=e=>{pdDownOut=e.target===$('pdlg')};
$('pdlg').onclick=e=>{if(e.target.dataset.pclose!==undefined||(pdDownOut&&e.target===$('pdlg')&&!getSelection().toString()))$('pdlg').close();pdDownOut=false};
document.addEventListener('click',e=>{const b=e.target.closest('[data-pl]');if(b){e.stopPropagation();showPlayer(b.dataset.pl,b.dataset.uid||'')}});
$('gaMinFilter').onclick=e=>{const b=e.target.closest('[data-gam]');if(b){gaMinCut=+b.dataset.gam;drawGaMin()}};
$('cupRestChk').onchange=()=>{if(L)L.restEasyCup=$('cupRestChk').checked};
$('repSeason').onchange=()=>{renderRepEditor();$('repMsg').textContent=''};
$('saveReps').onclick=()=>{const s=$('repSeason').value;REPS[s]=REPS[s]||{};$('repList').querySelectorAll('[data-rep-t]').forEach(inp=>{REPS[s][inp.dataset.repT]=clamp(Math.round(+inp.value||5),1,10)});REP_FLOOR=clamp(Math.round(+$('repFloor').value||3),1,10);saveReps();renderRepEditor();$('repMsg').textContent=`Saved reputations for ${s} (floor ${REP_FLOOR}).`};
$('resetReps').onclick=async()=>{const s=$('repSeason').value;if(!(await confirmTwice(`Restore default reputations for <b>${esc(s)}</b>?`,'Restore',`Overwrite custom reputations for <b>${esc(s)}</b>?`,'Yes, restore')))return;delete REPS[s];REP_FLOOR=3;saveReps();renderRepEditor();renderBudgetEditor();$('repMsg').textContent=`Defaults restored for ${s}.`};
$('budgetSeason').onchange=()=>{renderBudgetEditor();$('budgetMsg').textContent=''};
$('saveBudgets').onclick=()=>{const s=$('budgetSeason').value;START_BUDGETS[s]=START_BUDGETS[s]||{};$('budgetList').querySelectorAll('[data-bud-t]').forEach(inp=>{START_BUDGETS[s][inp.dataset.budT]=clamp(Number(inp.value)||0,0,999)});saveBudgets();renderBudgetEditor();$('budgetMsg').textContent=`Saved starting budgets for ${s}.`};
$('resetBudgets').onclick=async()=>{const s=$('budgetSeason').value;if(!(await confirmTwice(`Restore default starting budgets for <b>${esc(s)}</b>?`,'Restore',`Overwrite custom starting budgets for <b>${esc(s)}</b>?`,'Yes, restore')))return;delete START_BUDGETS[s];saveBudgets();renderBudgetEditor();$('budgetMsg').textContent=`Default starting budgets restored for ${s}.`};
$('presSeason').onchange=()=>{renderPresEditor();$('presMsg').textContent=''};
$('presSavedList').onclick=e=>{const b=e.target.closest('[data-peditn]');if(b)openMultiPresModal('','',b.dataset.peditn)};
$('stadSeason').onchange=()=>{renderStadEditor();$('stadMsg').textContent=''};
if($('stadDivFilter'))$('stadDivFilter').onchange=renderStadEditor;
$('stadSavedList').onclick=e=>{const b=e.target.closest('[data-seditn]');if(b)openMultiStadModal('','',b.dataset.seditn)};
$('stadList').onclick=e=>{const b=e.target.closest('[data-sseasons]');if(b)openMultiStadModal(b.dataset.sseasons,$('stadSeason').value)};
$('multiStadBtn').onclick=()=>openMultiStadModal('',$('stadSeason').value);
$('saveStads').onclick=()=>{
  const s=$('stadSeason').value,out={...(STADIUMS[s]||{})},propagated=[];
  $('stadList').querySelectorAll('[data-sn]').forEach(inp=>{
    const t=inp.dataset.sn,oldN=inp.dataset.sold||'',nm=inp.value.trim();
    const cap=parseCap($('stadList').querySelector(`[data-scap="${CSS.escape(t)}"]`)?.value);
    const pct=parsePct($('stadList').querySelector(`[data-spct="${CSS.escape(t)}"]`)?.value);
    const def=defaultStadiumFor(t,getRep(s,t)),prevEntry=STADIUMS[s]&&STADIUMS[s][t];
    const changed=prevEntry&&(nm!==prevEntry.n||cap!==prevEntry.cap||pct!==prevEntry.basePct);
    if(nm&&(nm!==def.n||cap!==def.cap||pct!==def.basePct)){out[t]={n:nm,cap,basePct:pct};if(changed&&oldN)propagated.push({oldN,nm,cap,pct})}
    else delete out[t];
  });
  if(Object.keys(out).length)STADIUMS[s]=out;else delete STADIUMS[s];
  let propCnt=0;
  for(const u of propagated){
    for(const sn of Object.keys(STADIUMS||{}))for(const cl of Object.keys(STADIUMS[sn]||{})){
      if(STADIUMS[sn][cl].n===u.oldN){STADIUMS[sn][cl]={n:u.nm,cap:u.cap,basePct:u.pct};propCnt++}
    }
  }
  saveStadiums();renderStadEditor();$('stadMsg').textContent=`Saved ${Object.keys(out).length} custom stadium(s) for ${s}`+(propCnt?` (updated ${propCnt} shared assignment(s)).`:'.');
};
if($('colSeason'))$('colSeason').onchange=()=>{renderColorEditor();$('colMsg').textContent=''};
if($('colList'))$('colList').onclick=e=>{const b=e.target.closest('[data-colmulti]');if(!b)return;const t=b.dataset.colmulti,c1=$('colList').querySelector(`[data-c1="${CSS.escape(t)}"]`)?.value||clubColorsOf(t)[0],c2=$('colList').querySelector(`[data-c2="${CSS.escape(t)}"]`)?.value||clubColorsOf(t)[1];openMultiColorModal(t,c1,c2)};
if($('saveColors'))$('saveColors').onclick=()=>{
  const s=$('colSeason').value,allM=$('colAllMatch')?.checked;
  $('colList').querySelectorAll('[data-c1]').forEach(inp=>{
    const t=inp.dataset.c1,c1=inp.value,c2=$('colList').querySelector(`[data-c2="${CSS.escape(t)}"]`)?.value||'#ffffff';
    if(allM)applyColorToMatching(t,c1,c2);else CLUB_COLORS[t]=[c1,c2];
  });
  saveColors();renderColorEditor();$('colMsg').textContent=allM?'Saved club colors across all matching seasons/names.':`Saved club colors for ${s}.`;if(L)drawLeague();
};
if($('resetColors'))$('resetColors').onclick=async()=>{
  if(!(await confirmTwice('Restore default Turkish club colors?','Restore','Clear all custom color overrides?','Yes, restore colors')))return;
  CLUB_COLORS={};saveColors();renderColorEditor();$('colMsg').textContent='Default colors restored.';if(L)drawLeague();
};
if($('attCard'))$('attCard').onclick=e=>{
  const m=e.target.closest('[data-attm]');if(m){attMode=m.dataset.attm;drawAttendanceTable();return}
  const d=e.target.closest('[data-attd]');if(d){attDivFlt=+d.dataset.attd;drawAttendanceTable();return}
};
if($('attCard'))$('attCard').onchange=e=>{if(e.target.id==='attYrPick'){attYearSel=+e.target.value;drawAttendanceTable()}};
$('resetStads').onclick=async()=>{
  const s=$('stadSeason').value;
  if(!(await confirmTwice(`Clear custom stadiums for <b>${esc(s)}</b>?`,'Clear',`Remove custom stadiums for <b>${esc(s)}</b>?`,'Yes, clear')))return;
  delete STADIUMS[s];saveStadiums();renderStadEditor();$('stadMsg').textContent=`Cleared custom stadiums for ${s}.`;
};
$('savePres').onclick=()=>{
  const s=$('presSeason').value,out={};
  const _trMap={};
  $('presList').querySelectorAll('input[type="checkbox"][data-ptr]:checked').forEach(c=>{const parts=c.dataset.ptr.split('|'),cl=parts[0],tk=parts[1];(_trMap[cl]||(_trMap[cl]=[])).push(tk)});
  const _nmMap={},_agMap={};
  $('presList').querySelectorAll('[data-pn]').forEach(inp=>{_nmMap[inp.dataset.pn]=inp.value.trim()});
  $('presList').querySelectorAll('[data-pa]').forEach(inp=>{_agMap[inp.dataset.pa]=+inp.value||0});
  seasonTeams(s).forEach(t=>{
    const nm=_nmMap[t]||'',ag=_agMap[t]||0,tr=_trMap[t]||[];
    if(nm||ag||tr.length)out[t]={n:nm||genTurkishName(new Set()),age:(ag>=35&&ag<=90)?Math.round(ag):54,traits:tr};
  });
  PRESIDENTS[s]=out;savePresidents();renderPresEditor();$('presMsg').textContent=`Saved ${Object.keys(out).length} custom president(s) for ${s}.`;
};
$('presList').onclick=e=>{const b=e.target.closest('[data-pseasons]');if(b)openMultiPresModal(b.dataset.pseasons,$('presSeason').value)};
$('multiPresBtn').onclick=()=>openMultiPresModal('',$('presSeason').value);
$('randPres').onclick=async()=>{
  const s=$('presSeason').value;
  if(PRESIDENTS[s]&&Object.keys(PRESIDENTS[s]).length&&!(await confirmTwice(`Replace existing custom presidents for <b>${esc(s)}</b> with random ones?`,'Randomize',`Are you sure? Custom presidents for <b>${esc(s)}</b> will be overwritten.`,'Yes, randomize')))return;
  const used=new Set(),out={};
  seasonTeams(s).forEach(t=>{const gp=genPresident(t,getRep(s,t),used);used.add(gp.n);out[t]={n:gp.n,age:gp.age,traits:gp.traits}});
  PRESIDENTS[s]=out;savePresidents();renderPresEditor();$('presMsg').textContent=`Generated random presidents for ${s}.`;
};
$('resetPres').onclick=async()=>{
  const s=$('presSeason').value;
  if(!(await confirmTwice(`Clear custom presidents for <b>${esc(s)}</b>?`,'Clear',`Remove saved custom presidents for <b>${esc(s)}</b>? (Clubs will auto-generate random ones at league start.)`,'Yes, clear')))return;
  delete PRESIDENTS[s];savePresidents();renderPresEditor();$('presMsg').textContent=`Cleared custom presidents for ${s}.`;
};
let tsState={ti:0,comp:'all',sort:'ga'};
function showTeamStatsModal(ti,comp=tsState.comp,sort=tsState.sort){
  if(!L||!L.teams[ti])return;
  tsState={ti,comp,sort};
  const T=L.teams[ti],yr=L.year||1,ss=L.season||leagueSeason;
  const xiSet=new Set(T.xi);
  const rows=[],seen=new Set();
  const pushPlayer=(p,leftClub=false)=>{
    const uid=p._uid||p.n;
    if(seen.has(uid))return;
    seen.add(uid);
    const c=L.career&&(L.career[uid]||Object.values(L.career).find(x=>(x.name||x.uid)===p.n));
    const st=c&&c.seasons?c.seasons[yr]:null;
    let apps=0,starts=0,mins=0,g=0,a=0,cs=0,ptsSum=0,motm=0,yc=0,rc=0;
    if(st){
      if(comp==='league'){
        const d2=(T.div||1)===2;
        apps=d2?(st.d2Apps||0):(st.lgApps||0);starts=apps;mins=d2?(st.d2Mins||0):(st.lgMins||0);g=d2?(st.d2G||0):(st.lgG||0);a=d2?(st.d2A||0):(st.lgA||0);
        cs=d2?(st.d2CS||0):(st.lgCS||0);ptsSum=d2?(st.d2Pts||0):(st.lgPts||0);motm=d2?(st.d2Motm||0):(st.lgMotm||0);yc=st.yc||0;rc=st.rc||0;
      }else if(comp==='cup'){
        apps=st.cpApps||0;starts=apps;mins=st.cpMins||0;g=st.cpG||0;a=st.cpA||0;
        cs=st.cpCS||0;ptsSum=st.cpPts||0;motm=st.cpMotm||0;yc=0;rc=0;
      }else if(st.byTeam&&st.byTeam[T.name]&&st.teams&&st.teams.length>1){
        const bt=st.byTeam[T.name];
        apps=bt.apps||0;starts=apps;mins=bt.mins||0;g=bt.g||0;a=bt.a||0;
        cs=bt.cs||0;ptsSum=bt.ptsSum||0;motm=bt.motm||0;yc=st.yc||0;rc=st.rc||0;
      }else{
        apps=st.apps||0;starts=st.starts||0;mins=st.mins||0;g=st.g||0;a=st.a||0;
        cs=st.cs||0;ptsSum=st.ptsSum||0;motm=st.motm||0;yc=st.yc||0;rc=st.rc||0;
      }
    }
    const avgPts=apps?(ptsSum/apps):0;
    const isXI=!leftClub&&xiSet.has(p);
    const pos=p.at||(Array.isArray(p.p)&&p.p.length?p.p.join('/'):'MC');
    rows.push({n:p.n,uid,pos,r:p.r||60,age:p.age||25,isXI,leftClub,apps,starts,subs:Math.max(0,apps-starts),mins,g,a,ga:g+a,avgPts,ptsSum,motm,cs,yc,rc});
  };
  for(const p of T.squad)pushPlayer(p,false);
  if(L.career){
    for(const uid in L.career){
      const c=L.career[uid],st=c.seasons&&c.seasons[yr];
      if(st&&st.teams&&st.teams.includes(T.name)&&!seen.has(uid)){
        pushPlayer({n:c.name||uid,_uid:uid,p:['—'],r:st.rEnd||st.rStart||60,age:st.age||25},true);
      }
    }
  }
  rows.sort((x,y)=>{
    if(sort==='a')return y.a-x.a||y.g-x.g||y.avgPts-x.avgPts||y.r-x.r;
    if(sort==='g')return y.g-x.g||y.a-x.a||y.avgPts-x.avgPts||y.r-x.r;
    if(sort==='pts')return y.avgPts-x.avgPts||y.apps-x.apps||y.ga-x.ga||y.r-x.r;
    if(sort==='mins')return y.mins-x.mins||y.ga-x.ga||y.r-x.r;
    if(sort==='ovr')return y.r-x.r||y.ga-x.ga||y.avgPts-x.avgPts;
    return y.ga-x.ga||y.g-x.g||y.a-x.a||y.avgPts-x.avgPts||y.r-x.r;
  });
  const totG=rows.reduce((s,x)=>s+x.g,0),totA=rows.reduce((s,x)=>s+x.a,0),totMotm=rows.reduce((s,x)=>s+x.motm,0);
  const totApps=rows.reduce((s,x)=>s+x.apps,0),totPtsSum=rows.reduce((s,x)=>s+x.ptsSum,0);
  const teamAvgPts=totApps?(totPtsSum/totApps).toFixed(2):'—';
  const astPct=totG?Math.round((totA/totG)*100):0;
  const topG=[...rows].filter(x=>x.g>0).sort((x,y)=>y.g-x.g||y.a-x.a)[0];
  const topA=[...rows].filter(x=>x.a>0).sort((x,y)=>y.a-x.a||y.g-x.g)[0];
  const topP=[...rows].filter(x=>x.apps>0).sort((x,y)=>y.avgPts-x.avgPts||y.apps-x.apps)[0];
  const tbl=standings((L._snapDivs&&L._snapDivs[ti])||T.div||1),posIdx=tbl.findIndex(x=>x.i===ti),stRow=posIdx>=0?tbl[posIdx]:null;
  const compChips=[['all','All (League + Cup)'],['league',(T.div||1)===2?'2nd League':'Süper Lig'],['cup','Turkish Cup']].map(([k,lb])=>`<button type="button" class="chip" data-tscomp="${k}" aria-pressed="${comp===k}">${lb}</button>`).join('');
  const sortChips=[['ga','G+A'],['a','Assists'],['g','Goals'],['pts','Avg Pts'],['mins','Minutes'],['ovr','OVR']].map(([k,lb])=>`<button type="button" class="chip" data-tssort="${k}" aria-pressed="${sort===k}">${lb}</button>`).join('');
  const hdr=(k,lb)=>`<button type="button" class="plk" data-tssort="${k}">${lb}${sort===k?' ▼':''}</button>`;
  const trs=rows.map((x,idx)=>{
    const tags=(x.isXI?' <span class="tag ok">XI</span>':'')+(x.leftClub?' <span class="tag">Left</span>':'');
    const appStr=comp==='all'&&x.subs>0?`${x.apps} <small>(${x.subs}s)</small>`:`${x.apps}`;
    const ptsStr=x.apps?`<b>${x.avgPts.toFixed(2)}</b>`:'<span class="mute">—</span>';
    return`<tr><td>${idx+1}</td><td class="tm">${pBtn(x.n,x.uid)}${tags}</td><td>${esc(x.pos)}</td><td>${x.r}</td><td>${appStr}</td><td>${x.mins}′</td><td><b>${x.g}</b></td><td><b>${x.a}</b></td><td><b>${x.ga}</b></td><td>${ptsStr}</td><td>${x.motm?`⭐${x.motm}`:'0'}</td><td>${x.cs}</td></tr>`;
  }).join('');
  const[_sc1,_sc2]=clubColorsOf(T),_sInk=inkForHex(_sc1);
  $('tsdlg').innerHTML=`<div class="dlg-body" style="border-top:5px solid ${_sc1};border-left:5px solid ${_sc2}">`
    +`<div class="cbar" style="background:${_sc1};color:${_sInk};border-left:8px solid ${_sc2};border-bottom:4px solid ${_sc2}"><div><h2 style="margin:0;color:${_sInk}">${esc(T.name)} — Season ${yr} (${esc(ss)})</h2><div class="mute">${esc(T.form)} · XI Avg ${avg(T.xi)} · Coach: ${mBtn(T.coach)} (${coachOvr(T.coach)})${stRow?` · League <b>#${posIdx+1}</b> (${stRow.Pts} pts, ${stRow.W}-${stRow.D}-${stRow.L})`:''}</div></div><div class="row"><button type="button" data-tinfo="${ti}">Club details</button><button type="button" data-tsclose>Close</button></div></div>`
    +`<div class="secgrid" style="margin-top:10px">`
    +`<div class="secbox"><small>Team Goals / Assists</small><b>${totG}G · ${totA}A</b><small class="mute">${astPct}% goals assisted</small></div>`
    +`<div class="secbox"><small>Top Scorer</small><b>${topG?`${pBtn(topG.n,topG.uid)} (${topG.g})`:'—'}</b><small class="mute">${topG?`${esc(topG.pos)} · OVR ${topG.r}`:''}</small></div>`
    +`<div class="secbox"><small>Top Assister</small><b>${topA?`${pBtn(topA.n,topA.uid)} (${topA.a})`:'—'}</b><small class="mute">${topA?`${esc(topA.pos)} · OVR ${topA.r}`:''}</small></div>`
    +`<div class="secbox"><small>Best Avg Pts (Team ${teamAvgPts})</small><b>${topP?`${pBtn(topP.n,topP.uid)} (${topP.avgPts.toFixed(2)})`:'—'}</b><small class="mute">${topP?`${topP.apps} app · OVR ${topP.r}`:''}</small></div>`
    +`</div>`
    +`<div class="row" style="justify-content:space-between;margin:10px 0 8px"><div class="row">${compChips}</div><div class="row"><small class="mute">Sort:</small>${sortChips}</div></div>`
    +`<div class="wide" style="max-height:420px;overflow:auto"><table><tr><th>#</th><th class="tm">Player</th><th>Pos</th><th>${hdr('ovr','OVR')}</th><th>App</th><th>${hdr('mins','Min')}</th><th>${hdr('g','G')}</th><th>${hdr('a','A')}</th><th>${hdr('ga','G+A')}</th><th>${hdr('pts','Avg Pts')}</th><th>MOTM</th><th>CS</th></tr>${trs}<tr style="font-weight:700;background:var(--soft)"><td></td><td class="tm">Team Total</td><td></td><td></td><td></td><td></td><td>${totG}</td><td>${totA}</td><td>${totG+totA}</td><td>${teamAvgPts}</td><td>⭐${totMotm}</td><td></td></tr></table></div>`
    +`</div>`;
  if(!$('tsdlg').open)$('tsdlg').showModal();
}
let tsDownOut=false;$('tsdlg').onmousedown=e=>{tsDownOut=e.target===$('tsdlg')};
$('tsdlg').onclick=e=>{
  if(e.target.dataset.tsclose!==undefined||(tsDownOut&&e.target===$('tsdlg')&&!getSelection().toString())){$('tsdlg').close();tsDownOut=false;return}
  tsDownOut=false;
  const c=e.target.closest('[data-tscomp]');if(c){showTeamStatsModal(tsState.ti,c.dataset.tscomp,tsState.sort);return}
  const s=e.target.closest('[data-tssort]');if(s){showTeamStatsModal(tsState.ti,tsState.comp,s.dataset.tssort);return}
  const ti=e.target.closest('[data-tinfo]');if(ti){$('tsdlg').close();showTeamModal(+ti.dataset.tinfo);return}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-tstats]');if(b){e.stopPropagation();if($('tdlg').open)$('tdlg').close();showTeamStatsModal(+b.dataset.tstats,'all','ga')}});
let tdDownOut=false;$('tdlg').onmousedown=e=>{tdDownOut=e.target===$('tdlg')};$('tdlg').onclick=e=>{if(e.target.dataset.tclose!==undefined||(tdDownOut&&e.target===$('tdlg')&&!getSelection().toString()))$('tdlg').close();tdDownOut=false};
document.addEventListener('click',e=>{const b=e.target.closest('[data-tinfo]');if(b){e.stopPropagation();showTeamModal(+b.dataset.tinfo)}});
let mgDownOut=false;$('mgdlg').onmousedown=e=>{mgDownOut=e.target===$('mgdlg')};$('mgdlg').onclick=e=>{if(e.target.dataset.mgclose!==undefined||(mgDownOut&&e.target===$('mgdlg')&&!getSelection().toString()))$('mgdlg').close();mgDownOut=false};
document.addEventListener('click',e=>{const b=e.target.closest('[data-mgr]');if(b){e.stopPropagation();showManagerModal(b.dataset.mgr||'',b.dataset.mgrn||b.textContent||'')}});
let prDownOut=false;$('prdlg').onmousedown=e=>{prDownOut=e.target===$('prdlg')};$('prdlg').onclick=e=>{if(e.target.dataset.prclose!==undefined||(prDownOut&&e.target===$('prdlg')&&!getSelection().toString()))$('prdlg').close();prDownOut=false};
document.addEventListener('click',e=>{const b=e.target.closest('[data-pres]');if(b){e.stopPropagation();showPresidentModal(b.dataset.pres||'',b.dataset.pti!==undefined?+b.dataset.pti:-1,b.dataset.prn||b.textContent||'')}});
