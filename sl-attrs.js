/* ===== 12-Attribute System & Redesigned Player Editor ===== */
const ATTR_DEFS=[
  ['sht','Shooting'],['pas','Passing'],['drb','Dribbling'],['hld','Ball Holding'],
  ['def','Defending'],['hed','Heading'],['stp','Set Pieces'],['dec','Deciding'],
  ['spd','Speed'],['sta','Stamina'],['phy','Physique'],['gk','Goalkeeping']
];
const POS_WEIGHTS={
  GK: {gk:.56,dec:.12,phy:.10,pas:.08,hld:.07,spd:.04,sta:.03,hed:0,stp:0,sht:0,drb:0,def:0},
  DC: {def:.30,hed:.18,phy:.16,dec:.11,spd:.08,pas:.06,sta:.05,hld:.04,stp:.01,sht:.01,drb:0,gk:0},
  DL: {def:.22,spd:.18,sta:.14,pas:.12,drb:.10,dec:.09,phy:.07,hld:.04,hed:.02,stp:.01,sht:.01,gk:0},
  DR: {def:.22,spd:.18,sta:.14,pas:.12,drb:.10,dec:.09,phy:.07,hld:.04,hed:.02,stp:.01,sht:.01,gk:0},
  WBL:{spd:.18,sta:.16,def:.16,drb:.13,pas:.13,dec:.09,hld:.06,phy:.05,sht:.02,hed:.01,stp:.01,gk:0},
  WBR:{spd:.18,sta:.16,def:.16,drb:.13,pas:.13,dec:.09,hld:.06,phy:.05,sht:.02,hed:.01,stp:.01,gk:0},
  DM: {def:.22,pas:.17,dec:.14,sta:.13,hld:.11,phy:.10,spd:.05,hed:.04,drb:.02,sht:.01,stp:.01,gk:0},
  MC: {pas:.21,dec:.15,sta:.13,hld:.13,drb:.11,def:.09,sht:.06,spd:.05,phy:.04,stp:.02,hed:.01,gk:0},
  ML: {spd:.19,drb:.17,pas:.16,sta:.14,dec:.10,hld:.08,sht:.07,def:.04,phy:.03,stp:.01,hed:.01,gk:0},
  MR: {spd:.19,drb:.17,pas:.16,sta:.14,dec:.10,hld:.08,sht:.07,def:.04,phy:.03,stp:.01,hed:.01,gk:0},
  AMC:{pas:.20,drb:.18,dec:.16,sht:.15,hld:.11,spd:.08,sta:.05,stp:.03,phy:.02,def:.01,hed:.01,gk:0},
  AML:{spd:.20,drb:.20,sht:.17,pas:.13,dec:.10,hld:.08,sta:.06,stp:.02,phy:.02,hed:.01,def:.01,gk:0},
  AMR:{spd:.20,drb:.20,sht:.17,pas:.13,dec:.10,hld:.08,sta:.06,stp:.02,phy:.02,hed:.01,def:.01,gk:0},
  ST: {sht:.24,spd:.15,hed:.14,dec:.13,phy:.11,drb:.10,hld:.06,pas:.04,sta:.02,stp:.01,def:0,gk:0}
};
function blendedWeights(posList){
  const list=(Array.isArray(posList)&&posList.length)?posList:['MC'];
  const out={};for(const[k]of ATTR_DEFS)out[k]=0;
  let cnt=0;
  for(const pos of list){const pw=POS_WEIGHTS[pos];if(!pw)continue;cnt++;for(const[k]of ATTR_DEFS)out[k]+=pw[k]||0}
  if(!cnt){const pw=POS_WEIGHTS.MC;for(const[k]of ATTR_DEFS)out[k]=pw[k];return out}
  for(const[k]of ATTR_DEFS)out[k]/=cnt;
  return out;
}
function calcOvrWithWeights(attrs,w){
  let s=0;for(const[k]of ATTR_DEFS)s+=(attrs[k]||0)*(w[k]||0);
  return Math.max(1,Math.min(99,Math.round(s)));
}
function calcGeneralOvr(attrs,posList){return calcOvrWithWeights(attrs,blendedWeights(posList))}
function calcSlotOvr(attrs,slotPos,natPos){
  const pw=POS_WEIGHTS[slotPos]||POS_WEIGHTS.MC;
  let s=0;for(const[k]of ATTR_DEFS)s+=(attrs[k]||0)*(pw[k]||0);
  if(!Array.isArray(natPos)||!natPos.includes(slotPos))s*=0.95;
  return Math.max(1,Math.min(99,Math.round(s)));
}
function attrJitter(name,key){
  const str=String(name||'')+'|'+key;let h=2166136261;
  for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}
  return((h>>>0)%5)-2;
}
function calibrateAttrsToOvr(attrs,w,targetR,lockedSet){
  const cands=ATTR_DEFS.map(([k])=>k).filter(k=>(w[k]||0)>0&&!(lockedSet&&lockedSet.has(k)));
  const pool=cands.length?cands:ATTR_DEFS.map(([k])=>k).filter(k=>(w[k]||0)>0);
  for(let pass=0;pass<4;pass++){
    let cur=0,wSum=0;
    for(const[k]of ATTR_DEFS)cur+=(attrs[k]||0)*(w[k]||0);
    for(const k of pool)wSum+=w[k];
    const diff=targetR-cur;
    if(Math.abs(diff)<0.2||wSum<=0)break;
    const shift=diff/wSum;
    for(const k of pool)attrs[k]=Math.max(1,Math.min(99,Math.round(attrs[k]+shift)));
  }
  const ordered=[...pool].sort((a,b)=>(w[b]||0)-(w[a]||0));
  for(let step=0;step<80;step++){
    let cur=0;for(const[k]of ATTR_DEFS)cur+=(attrs[k]||0)*(w[k]||0);
    const rnd=Math.max(1,Math.min(99,Math.round(cur)));
    if(rnd===targetR)break;
    const dir=rnd<targetR?1:-1;
    let moved=false;
    for(const k of ordered){
      if((dir>0&&attrs[k]<99)||(dir<0&&attrs[k]>1)){attrs[k]+=dir;moved=true;break}
    }
    if(!moved)break;
  }
  return attrs;
}
const POS_OFFSETS={
  GK: {gk:+4, dec:+1, phy:-2, pas:-8, hld:-2, spd:-18,sta:-6, hed:-40,stp:-36,sht:-46,drb:-42,def:-40},
  DC: {def:+7,hed:+5, phy:+5, dec:-1, sta:0,  hld:-6, spd:-8, pas:-15,drb:-25,sht:-27,stp:-36,gk:-56},
  DL: {def:+1,spd:+6, sta:+6, dec:-3, hld:-2, phy:-3, pas:-4, drb:-6, hed:-12,sht:-16,stp:-24,gk:-56},
  DR: {def:+1,spd:+6, sta:+6, dec:-3, hld:-2, phy:-3, pas:-4, drb:-6, hed:-12,sht:-16,stp:-24,gk:-56},
  WBL:{spd:+7,sta:+7, def:-1, pas:-2, drb:-3, hld:-2, dec:-3, phy:-5, sht:-14,hed:-14,stp:-20,gk:-56},
  WBR:{spd:+7,sta:+7, def:-1, pas:-2, drb:-3, hld:-2, dec:-3, phy:-5, sht:-14,hed:-14,stp:-20,gk:-56},
  DM: {def:+6,sta:+6, dec:+2, hld:0,  pas:-2, phy:-3, spd:-7, drb:-8, hed:-14,sht:-16,stp:-30,gk:-56},
  MC: {pas:+6,hld:+2, dec:+2, drb:+1, sta:0,  sht:-5, def:-10,phy:-11,spd:-12,stp:-14,hed:-23,gk:-56},
  ML: {spd:+6,drb:+5, pas:+2, sta:+3, hld:-1, sht:-2, dec:-4, stp:-12,phy:-10,def:-20,hed:-24,gk:-56},
  MR: {spd:+6,drb:+5, pas:+2, sta:+3, hld:-1, sht:-2, dec:-4, stp:-12,phy:-10,def:-20,hed:-24,gk:-56},
  AMC:{pas:+5,drb:+5, sht:+4, dec:+1, hld:0,  sta:-2, stp:-6, spd:-5, phy:-15,hed:-22,def:-30,gk:-56},
  AML:{spd:+6,drb:+6, sht:+2, pas:0,  sta:+2, hld:-2, dec:-5, stp:-10,phy:-10,hed:-24,def:-30,gk:-56},
  AMR:{spd:+6,drb:+6, sht:+2, pas:0,  sta:+2, hld:-2, dec:-5, stp:-10,phy:-10,hed:-24,def:-30,gk:-56},
  ST: {sht:+6,hed:+5, phy:+2, dec:+1, spd:0,  hld:-2, drb:-5, sta:-5, pas:-14,stp:-28,def:-36,gk:-56}
};
function genBaseAttrs(r,posList,name=''){
  const list=(Array.isArray(posList)&&posList.length)?posList:['MC'];
  const R=Math.max(1,Math.min(99,Math.round(+r||60))),negScale=Math.min(1,R/70),attrs={};
  const isGkAny=list.includes('GK');
  for(const[k]of ATTR_DEFS){
    let sum=0;
    for(const pos of list){
      const prof=POS_OFFSETS[pos]||POS_OFFSETS.MC;
      const off=prof[k]||0;
      sum+=R+(off<0?off*negScale:off);
    }
    const base=sum/list.length;
    const jit=(k==='gk'&&!isGkAny)?0:attrJitter(name,k);
    attrs[k]=Math.max((k==='gk'&&!isGkAny)?5:8,Math.min(99,Math.round(base)+jit));
  }
  const locked=new Set();if(!isGkAny)locked.add('gk');
  return calibrateAttrsToOvr(attrs,blendedWeights(list),R,locked);
}
function fmLockedFor(p,fm){const isGkPos=Array.isArray(p)&&p.includes('GK');const hasGk=fm&&['Reflexes','One on Ones','Handling','Aerial Reach','Command of Area'].some(k=>fm[k]!==undefined);const s=new Set();if(!hasGk&&!isGkPos)s.add('gk');if(hasGk||isGkPos){for(const k of['sht','drb','def','hed','stp'])s.add(k)}return s}
function applyBiasWeights(r,posList,name,wObj,fmBase=null){
  const R=Math.max(1,Math.min(99,Math.round(+r||60)));
  const w=blendedWeights(posList),attrs=(fmBase&&typeof computeTraitsFromFm==='function')?computeTraitsFromFm(fmBase,R,posList,false):genBaseAttrs(R,posList,name),locked=new Set();
  const OVR_STEP=0.65;
  for(const[k]of ATTR_DEFS){
    const b=Math.round(+(wObj&&wObj[k])||0);
    if(!b)continue;
    locked.add(k);
    const denom=Math.max(0.025,w[k]||0);
    const delta=Math.round((b*OVR_STEP)/denom);
    attrs[k]=Math.max(1,Math.min(99,attrs[k]+delta));
  }
  return calibrateAttrsToOvr(attrs,w,R,locked);
}
const _genAttrsCache=new Map();
function genBaseAttrsCached(r,posList,name=''){
  const k=`${r}|${Array.isArray(posList)?posList.join(','):'MC'}|${name}`;
  let hit=_genAttrsCache.get(k);
  if(!hit){hit=genBaseAttrs(r,posList,name);if(_genAttrsCache.size>5000)_genAttrsCache.clear();_genAttrsCache.set(k,hit)}
  return hit;
}
function getPlayerAttrs(p){
  if(!p)return null;
  if(p.attrs&&(p.attrMode==='manual'||p.attrMode==='weighted'))return{...p.attrs};
  if(p.w&&Object.values(p.w).some(v=>v!==0))return applyBiasWeights(p.r||60,p.p,p.n,p.w);
  return{...genBaseAttrsCached(p.r||60,p.p,p.n)};
}
const isWeightedPlayer=p=>!!(p&&(p.attrMode==='weighted'||p.attrMode==='manual'||(p.w&&Object.values(p.w).some(v=>v!==0))));
const wgtTag=p=>(p&&p.fmLinked?' <span class="tag fm" title="Imported FMInside stats">FM</span>':'')+(isWeightedPlayer(p)?' <span class="tag wgt" title="Custom weighted/edited attributes">weighted</span>':'');
function renderFmProfileHtml(fm){
  if(!fm)return'<p class="mute">No FMInside stats imported for this player yet.</p>';
  const clsOf=v=>v>=16?'fmHi':v>=11?'fmMid':v>=6?'fmLow':'fmMin';
  return`<div class="fmGrid">`+FM_GROUPS.map(([title,keys])=>{
    const rows=keys.filter(k=>fm[k]!==undefined).map(k=>`<div class="fmRow"><span>${esc(k)}</span><span class="fmV ${clsOf(fm[k])}">${fm[k]}</span></div>`).join('');
    return rows?`<div class="fmGrp"><h4>${esc(title)}</h4>${rows}</div>`:'';
  }).join('')+`</div>`;
}
function renderAttrsSection(p){
  if(!p)return'';
  const attrs=getPlayerAttrs(p),posList=Array.isArray(p.p)&&p.p.length?p.p:['MC'];
  const fm=getFmProfile(p);
  const bars=ATTR_DEFS.map(([k,lbl])=>{
    const v=attrs[k]||0,col=v>=80?'#1a9e5c':v>=65?'#2563eb':v>=50?'#d97706':'#94a3b8';
    const bv=(p.w&&p.w[k])?` <small style="color:${p.w[k]>0?'#1a9e5c':'#e0455a'}">(${p.w[k]>0?'+':''}${p.w[k]})</small>`:'';
    return`<div class="attrRow"><span>${lbl}${bv}</span><div class="attrBar"><i style="width:${v}%;background:${col}"></i></div><b>${v}</b></div>`;
  }).join('');
  const posCards=ORDER.map(pos=>{
    const nat=posList.includes(pos),ov=calcSlotOvr(attrs,pos,posList);
    return`<span class="chip" style="${nat?'border-color:#1a9e5c;font-weight:700':''}" title="${nat?'Natural position':'Out of position (-5%)'}">${pos}: <b>${ov}</b></span>`;
  }).join('');
  const tabs=fm?`<span class="row" style="gap:5px;margin-left:auto"><button type="button" class="chip" data-fmprof="game" aria-pressed="true">Game Traits (12)</button><button type="button" class="chip" data-fmprof="fm" aria-pressed="false">FM Stats (1-20)</button></span>`:'';
  return`<div class="row" style="justify-content:space-between;align-items:center;margin-top:12px"><h3 style="margin:0">Attributes${wgtTag(p)}</h3>${tabs}</div>`
    +`<div data-fmpane="game"><div class="attrGrid">${bars}</div><div class="row" style="gap:4px;margin-top:6px"><small class="mute" style="width:100%">Positional OVR (-5% OOP):</small>${posCards}</div></div>`
    +(fm?`<div data-fmpane="fm" hidden="">${renderFmProfileHtml(fm)}</div>`:'');
}
let biasStudioOn=false,biasSel=null,biasState=null,biasViewTab='bias';
function createAttrEditState(kind,idx,viewTab){
  const list=kind==='pool'?db.transferPool:db.players,p=list[idx];
  if(!p)return null;
  const isPool=(kind==='pool');
  const dW={};for(const[k]of ATTR_DEFS)dW[k]=(p.w&&p.w[k])?Math.round(p.w[k]):0;
  const dMode=p.attrMode||(Object.values(dW).some(v=>v!==0)?'weighted':'auto');
  return{
    kind,idx,p,isPool,
    dName:p.n,dTeam:p.t||'',dSeason:p.s||LEAGUE_SEASON,dAge:p.age||'',
    dPos:[...p.p],dLg:(p.lg||1)===2?2:1,dR:p.r,
    dMode,dW,dAttrs:getPlayerAttrs(p),
    warnedSession:(dMode==='auto'),
    wasWeightedAtOpen:(dMode!=='auto'),
    viewTab:viewTab||(dMode==='manual'?'direct':'bias'),
    dirty:false
  };
}
function renderAttrEditorHTML(st,opts={}){
  const inModal=!!opts.modal,wSum=blendedWeights(st.dPos),fmProf=getFmProfile(st.p),activeTab=(st.viewTab==='fm'&&!fmProf)?'bias':st.viewTab;
  const tpls=templateSeasons();
  const sOpts=(st.p.s&&!tpls.includes(st.p.s)?[st.p.s,...tpls]:tpls).map(s=>`<option value="${esc(s)}"${s===st.dSeason?' selected':''}>${esc(s)}</option>`).join('');
  const posBtns=ORDER.map(pos=>`<button type="button" class="chip" data-pepos="${pos}" aria-pressed="${st.dPos.includes(pos)}">${pos}</button>`).join('');
  const tabBtns=`<button type="button" class="chip" data-petab="bias" aria-pressed="${activeTab==='bias'}">⚡ Quick Bias (-3..+3)</button><button type="button" class="chip" data-petab="direct" aria-pressed="${activeTab==='direct'}">🎚️ Direct Stats (1-99)</button>`+(fmProf?`<button type="button" class="chip" data-petab="fm" aria-pressed="${activeTab==='fm'}">📋 FM Stats (1-20)</button>`:``);
  const rowsHtml=activeTab==='fm'?renderFmProfileHtml(fmProf):ATTR_DEFS.map(([k,lbl])=>{
    const v=st.dAttrs[k]||1,wt=Math.round((wSum[k]||0)*100),col=v>=80?'#1a9e5c':v>=65?'#2563eb':v>=50?'#d97706':'#94a3b8';
    if(activeTab==='bias'){
      const wb=[-3,-2,-1,0,1,2,3].map(val=>{
        const cls=val<0?'wNeg':val>0?'wPos':'wZero';
        return`<button type="button" class="chip wBtn ${cls}" data-pew="${k}|${val}" aria-pressed="${st.dW[k]===val}">${val>0?'+'+val:val}</button>`;
      }).join('');
      return`<div class="peBiasRow"><span>${lbl} <small class="mute">(${wt}%)</small></span><b style="text-align:right">${v}</b><div class="attrBar"><i style="width:${v}%;background:${col}"></i></div><span class="wBtns">${wb}</span></div>`;
    }
    return`<div class="peAttrRow"><span class="peLbl">${lbl} <small class="mute">(${wt}%)</small></span><div class="attrBar"><i style="width:${v}%;background:${col}"></i></div><input type="number" min="1" max="99" data-pea="${k}" value="${v}" style="width:58px;padding:3px 5px"><span class="row" style="gap:4px"><button type="button" class="chip wBtn" data-penudge="${k}|-1">-1</button><button type="button" class="chip wBtn" data-penudge="${k}|1">+1</button>${st.dW[k]?`<small class="mute">(${st.dW[k]>0?'+':''}${st.dW[k]})</small>`:''}</span></div>`;
  }).join('');
  const posOvrHtml=ORDER.map(pos=>{
    const nat=st.dPos.includes(pos),ov=calcSlotOvr(st.dAttrs,pos,st.dPos);
    return`<span class="chip" style="${nat?'border-color:#1a9e5c;font-weight:700':''}">${pos}: <b>${ov}</b></span>`;
  }).join('');
  const modeTag=st.dMode==='manual'?'<span class="tag wgt">weighted (manual)</span>':st.dMode==='weighted'?(st.p.fmLinked?'<span class="tag wgt">weighted (FM)</span>':'<span class="tag wgt">weighted (bias)</span>'):'<span class="tag">auto</span>';
  const hdrBtns=inModal?'<button type="button" data-peclose>Close</button>':(opts.hasNext?'<button type="button" data-penext="1">Skip →</button>':'');
  const footerBtns=inModal
    ?`<button type="button" data-pesave="1" class="go">Save player</button><button type="button" data-peclose>Cancel</button>`
    :`<button type="button" data-pesave="1" class="go">Save player</button>${opts.hasNext?'<button type="button" data-pesavenext="1" class="go">Save &amp; Next →</button>':''}`;
  return`<div class="${inModal?'dlg-body':''}">`
    +`<div class="row" style="justify-content:space-between;margin-bottom:8px"><h2 style="margin:0">${inModal?'Edit Player':esc(st.dName)} ${modeTag}${st.dirty?' <span class="tag warn">Unsaved</span>':''}</h2><span class="row">${hdrBtns}</span></div>`
    +`<div class="row" style="margin-bottom:8px"><label>Name <input id="peName" value="${esc(st.dName)}" style="width:160px"></label>`
    +(st.isPool?'':`<label>Team <input id="peTeam" value="${esc(st.dTeam)}" list="teams" style="width:140px"></label>`)
    +`<label>Season <select id="peSeason">${sOpts}</select></label>`
    +`<label>Age <input id="peAge" type="number" min="15" max="45" placeholder="-" value="${st.dAge}" style="width:62px"></label>`
    +(st.isPool?'':`<label>League <select id="peLg"><option value="1"${st.dLg===1?' selected':''}>1st</option><option value="2"${st.dLg===2?' selected':''}>2nd</option></select></label>`)
    +`<label><b>General OVR</b> <input id="peOvr" type="number" min="1" max="99" value="${st.dR}" style="width:64px;font-weight:700"></label></div>`
    +`<div class="rbox" style="margin-bottom:8px"><div class="row" style="gap:4px"><small class="mute"><b>Positions (equal blend):</b></small>${posBtns}</div></div>`
    +`<div class="rbox" style="margin-bottom:8px"><div class="row" style="justify-content:space-between;margin-bottom:6px"><span class="row" style="gap:6px">${tabBtns}</span>${getFmProfile(st.p)?`<button type="button" data-perefm="1" class="chip">↺ Recalc from FM</button>`:""}<button type="button" data-pereset="1" class="chip">Reset to Auto</button></div>${rowsHtml}</div>`
    +`<div class="rbox" style="margin-bottom:8px"><div class="row" style="gap:4px"><small class="mute" style="width:100%"><b>Positional OVR (-5% OOP):</b></small>${posOvrHtml}</div></div>`
    +`<div class="row" style="justify-content:space-between"><span id="peMsg" class="mute"></span><span class="row">${footerBtns}</span></div>`
    +`</div>`;
}
async function confirmAttrEdit(st,actionLbl,switchCheck=false){
  if(st.warnedSession&&!switchCheck)return true;
  const msg=st.dMode==='manual'
    ?`Are you sure? <b>${esc(st.dName)}</b> has hand-edited stats ('weighted'). ${actionLbl} will overwrite/modify those custom values.`
    :`Are you sure? <b>${esc(st.dName)}</b> is already marked 'weighted'. Confirm ${actionLbl.toLowerCase()}?`;
  const ok=(await ask(`<p>${msg}</p>`,['Yes, proceed','Cancel'])).v==='Yes, proceed';
  if(ok)st.warnedSession=true;
  return ok;
}
function saveAttrEditState(st,host){
  const nmEl=host.querySelector('#peName'),tmEl=host.querySelector('#peTeam'),ssEl=host.querySelector('#peSeason'),agEl=host.querySelector('#peAge'),lgEl=host.querySelector('#peLg');
  const nm=(nmEl?nmEl.value:st.dName).trim(),tm=st.isPool?'':cleanTeam(tmEl?tmEl.value:st.dTeam);
  const ss=cleanSeason(ssEl?ssEl.value:st.dSeason),agRaw=agEl?agEl.value:String(st.dAge);
  const ag=agRaw===''?undefined:cleanAge(agRaw);
  if(!nm||(!st.isPool&&!tm)||!st.dPos.length||!(st.dR>=1&&st.dR<=99)||(agRaw!==''&&!ag)){
    const msgEl=host.querySelector('#peMsg');if(msgEl)msgEl.textContent='Check Name, Team, Positions, OVR (1-99), and Age (15-45 or blank).';
    return false;
  }
  const p=st.p;
  p.n=nm;if(!st.isPool){p.t=tm;p.lg=+(lgEl?lgEl.value:st.dLg)===2?2:1}
  p.s=ss;p.p=[...st.dPos];p.r=st.dR;
  if(ag)p.age=ag;else delete p.age;
  if(st.dMode==='auto'){delete p.attrMode;delete p.w;delete p.attrs}
  else if(st.dMode==='weighted'){p.attrMode='weighted';const nw={};for(const[k]of ATTR_DEFS)if(st.dW[k])nw[k]=st.dW[k];p.w=nw;p.attrs={...st.dAttrs}}
  else{p.attrMode='manual';delete p.w;p.attrs={...st.dAttrs}}
  st.dirty=false;st.warnedSession=(st.dMode==='auto');st.wasWeightedAtOpen=(st.dMode!=='auto');
  save();drawData();drawCoaches();renderDerbyEditor();
  $('msg').textContent=`Saved ${p.n} (${p.r} OVR${isWeightedPlayer(p)?', weighted':''}).`;
  return true;
}
async function handleAttrEditorClick(e,st,host,redraw,onDone){
  const tb=e.target.closest('[data-petab]');
  if(tb){st.viewTab=tb.dataset.petab;if(st.viewTab!=='fm')biasViewTab=st.viewTab;redraw();return true}
  const pb=e.target.closest('[data-pepos]');
  if(pb){
    const pos=pb.dataset.pepos,ix=st.dPos.indexOf(pos);
    if(ix>=0){if(st.dPos.length===1)return true;st.dPos.splice(ix,1)}else st.dPos.push(pos);
    const _fm=getFmProfile(st.p);
    if(st.dMode==='manual')st.dR=calcGeneralOvr(st.dAttrs,st.dPos);
    else if(st.dMode==='weighted')st.dAttrs=(st.p.fmLinked&&!Object.values(st.dW).some(v=>v!==0))?calibrateAttrsToOvr({...st.dAttrs},blendedWeights(st.dPos),st.dR,fmLockedFor(st.dPos,_fm)):applyBiasWeights(st.dR,st.dPos,st.dName,st.dW,st.p.fmLinked?_fm:null);
    else st.dAttrs=genBaseAttrs(st.dR,st.dPos,st.dName);
    st.dirty=true;redraw();return true;
  }
  const wb=e.target.closest('[data-pew]');
  if(wb){
    const[k,vStr]=wb.dataset.pew.split('|'),val=+vStr;
    if(st.dW[k]===val&&st.dMode!=='manual')return true;
    const needWarn=!st.warnedSession||(st.dMode==='manual');
    if(needWarn&&!(await confirmAttrEdit(st,'Applying bias weights',st.dMode==='manual')))return true;
    st.dW[k]=val;
    const anyW=Object.values(st.dW).some(v=>v!==0);
    st.dMode=anyW?'weighted':'auto';
    const _fmW=st.p.fmLinked?getFmProfile(st.p):null;
    st.dAttrs=anyW?applyBiasWeights(st.dR,st.dPos,st.dName,st.dW,_fmW):(_fmW?computeTraitsFromFm(_fmW,st.dR,st.dPos,false):genBaseAttrs(st.dR,st.dPos,st.dName));
    if(!anyW&&_fmW)st.dMode='weighted';
    st.dirty=true;redraw();return true;
  }
  const nb=e.target.closest('[data-penudge]');
  if(nb){
    const[k,dStr]=nb.dataset.penudge.split('|'),nv=clamp((st.dAttrs[k]||1)+(+dStr),1,99);
    if(nv===st.dAttrs[k])return true;
    const sw=(st.dMode==='weighted');
    if((!st.warnedSession||sw)&&st.dMode!=='auto'&&!(await confirmAttrEdit(st,'Editing a specific stat by hand',sw)))return true;
    st.dAttrs[k]=nv;st.dMode='manual';for(const[wk]of ATTR_DEFS)st.dW[wk]=0;
    st.dR=calcGeneralOvr(st.dAttrs,st.dPos);
    st.dirty=true;redraw();return true;
  }
  if(e.target.closest('[data-perefm]')){
    const fm=getFmProfile(st.p);if(!fm)return true;
    if(st.dMode!=='auto'&&!(await confirmAttrEdit(st,'Recalculating from FM stats',true)))return true;
    for(const[k]of ATTR_DEFS)st.dW[k]=0;
    st.dAttrs=computeTraitsFromFm(fm,st.dR,st.dPos,true);
    st.dMode='weighted';st.dirty=true;redraw();return true;
  }
  if(e.target.closest('[data-pereset]')){
    if(st.dMode!=='auto'&&!(await confirmAttrEdit(st,'Resetting to Auto',true)))return true;
    for(const[k]of ATTR_DEFS)st.dW[k]=0;
    st.dMode='auto';st.dAttrs=genBaseAttrs(st.dR,st.dPos,st.dName);
    st.dirty=true;redraw();return true;
  }
  if(e.target.closest('[data-pesave]')){
    if(saveAttrEditState(st,host)&&onDone)onDone('save');
    return true;
  }
  if(e.target.closest('[data-pesavenext]')){
    if(saveAttrEditState(st,host)&&onDone)onDone('next');
    return true;
  }
  if(e.target.closest('[data-penext]')){
    if(onDone)onDone('skip');
    return true;
  }
  return false;
}
async function handleAttrEditorChange(e,st,redraw){
  if(e.target.id==='peName'){st.dName=e.target.value.trim()||st.dName;st.dirty=true;return}
  if(e.target.id==='peTeam'){st.dTeam=e.target.value;st.dirty=true;return}
  if(e.target.id==='peSeason'){st.dSeason=e.target.value;st.dirty=true;return}
  if(e.target.id==='peAge'){st.dAge=e.target.value;st.dirty=true;return}
  if(e.target.id==='peLg'){st.dLg=+e.target.value===2?2:1;st.dirty=true;return}
  if(e.target.id==='peOvr'){
    const nv=clamp(Math.round(+e.target.value||st.dR),1,99);
    if(nv===st.dR)return;
    if((!st.warnedSession||st.wasWeightedAtOpen)&&st.dMode!=='auto'&&!(await confirmAttrEdit(st,'Changing General OVR',st.dMode==='manual'))){e.target.value=st.dR;return}
    st.dR=nv;
    const _fmO=getFmProfile(st.p);
    if(st.dMode==='manual')st.dAttrs=calibrateAttrsToOvr({...st.dAttrs},blendedWeights(st.dPos),st.dR,null);
    else if(st.dMode==='weighted')st.dAttrs=(st.p.fmLinked&&!Object.values(st.dW).some(v=>v!==0))?calibrateAttrsToOvr({...st.dAttrs},blendedWeights(st.dPos),st.dR,fmLockedFor(st.dPos,_fmO)):applyBiasWeights(st.dR,st.dPos,st.dName,st.dW,st.p.fmLinked?_fmO:null);
    else st.dAttrs=genBaseAttrs(st.dR,st.dPos,st.dName);
    st.dirty=true;redraw();return;
  }
  if(e.target.dataset.pea){
    const k=e.target.dataset.pea,nv=clamp(Math.round(+e.target.value||st.dAttrs[k]),1,99);
    if(nv===st.dAttrs[k])return;
    const sw=(st.dMode==='weighted');
    if((!st.warnedSession||sw)&&st.dMode!=='auto'&&!(await confirmAttrEdit(st,'Editing a specific stat by hand',sw))){e.target.value=st.dAttrs[k];return}
    st.dAttrs[k]=nv;st.dMode='manual';for(const[wk]of ATTR_DEFS)st.dW[wk]=0;
    st.dR=calcGeneralOvr(st.dAttrs,st.dPos);
    st.dirty=true;redraw();
  }
}
function openPlayerEditorModal(kind,idx){
  const st=createAttrEditState(kind,idx,biasViewTab);if(!st)return;
  const d=$('pedlg');if(d.open)d.close();
  const redraw=()=>{d.innerHTML=renderAttrEditorHTML(st,{modal:true})};
  redraw();
  let peDownOut=false;
  d.onmousedown=e=>{peDownOut=(e.target===d)};
  d.onclick=async e=>{
    if(e.target.dataset.peclose!==undefined||(peDownOut&&e.target===d&&!getSelection().toString())){d.close();peDownOut=false;return}
    peDownOut=false;
    await handleAttrEditorClick(e,st,d,redraw,act=>{if(act==='save')d.close()});
  };
  d.onchange=e=>handleAttrEditorChange(e,st,redraw);
  d.showModal();
}
function getStudioVisibleList(){
  if(dataView==='pool'){
    const tp=db.transferPool||[],f=readDataFilters(),curS=$('dataSeason')?.value||'';
    return sortPlayerList(tp.map((p,i)=>({p,i})).filter(({p})=>matchPlayerFilter({...p,t:''},{...f,curS},false)),f.sort).map(({i})=>({kind:'pool',idx:i}));
  }
  return getFilteredDbPlayers().map(({i})=>({kind:'db',idx:i}));
}
function renderBiasStudio(){
  const pane=$('biasStudioPane'),wrap=$('dataWork'),btn=$('biasStudioBtn');
  if(!pane||!wrap)return;
  const active=biasStudioOn&&dataView!=='inc';
  if(btn)btn.setAttribute('aria-pressed',active);
  pane.hidden=!active;
  wrap.className=active?'studioSplit':'';
  if(!active)return;
  const vis=getStudioVisibleList();
  if(!vis.length){biasSel=null;biasState=null;pane.innerHTML='<p class="mute">No players match your current filter.</p><button type="button" class="chip" data-stfm="1">Toggle FM imported only</button>';return}
  if(!biasSel||!vis.some(x=>x.kind===biasSel.kind&&x.idx===biasSel.idx)){
    biasSel=vis[0];
    biasState=createAttrEditState(biasSel.kind,biasSel.idx,biasViewTab);
  }else if(!biasState||biasState.kind!==biasSel.kind||biasState.idx!==biasSel.idx){
    biasState=createAttrEditState(biasSel.kind,biasSel.idx,biasViewTab);
  }
  const curPos=vis.findIndex(x=>x.kind===biasSel.kind&&x.idx===biasSel.idx);
  const srcLbl=dataView==='pool'?'Transfer Pool':'Club players',sLbl=$('dataSeason')?.value||'All seasons',fmOnly=($('findAttrMode')?.value==='fm');
  const barHtml=`<div class="row" style="justify-content:space-between;margin-bottom:8px;padding:5px 8px;background:var(--soft);border:1px solid var(--line);border-radius:4px;font-size:12px"><span><b>${srcLbl}</b> · ${esc(sLbl)} · <b>${vis.length}</b> shown (${curPos+1}/${vis.length})</span><button type="button" class="chip" data-stfm="1" aria-pressed="${fmOnly}">FM imported only</button></div>`;
  pane.innerHTML=barHtml+renderAttrEditorHTML(biasState,{modal:false,hasNext:vis.length>1});
  pane.dataset.nextKind=(curPos>=0&&vis.length>1)?vis[(curPos+1)%vis.length].kind:'';
  pane.dataset.nextIdx=(curPos>=0&&vis.length>1)?String(vis[(curPos+1)%vis.length].idx):'';
}
async function selectStudioPlayer(kind,idx){
  if(biasState&&biasState.dirty&&(biasState.kind!==kind||biasState.idx!==idx)){
    const ans=await ask(`<p>Save changes to <b>${esc(biasState.dName)}</b> before switching players?</p>`,['Save & Switch','Discard','Cancel']);
    if(ans.v==='Cancel')return;
    if(ans.v==='Save & Switch'&&!saveAttrEditState(biasState,$('biasStudioPane')))return;
  }
  biasSel={kind,idx};
  biasState=createAttrEditState(kind,idx,biasViewTab);
  drawData();
}
if($('biasStudioPane')){
  const sp=$('biasStudioPane');
  sp.onclick=async e=>{
    if(e.target.closest('[data-stfm]')){const el=$('findAttrMode');if(el){el.value=el.value==='fm'?'':'fm';window._dataShowAll=false;drawData()}return}
    if(!biasState)return;
    await handleAttrEditorClick(e,biasState,sp,renderBiasStudio,act=>{
      if(act==='save'){renderBiasStudio();return}
      const nk=sp.dataset.nextKind,ni=sp.dataset.nextIdx;
      if(nk&&ni!==''){biasSel={kind:nk,idx:+ni};biasState=createAttrEditState(nk,+ni,biasViewTab);drawData()}
    });
  };
  sp.onchange=e=>{if(biasState)handleAttrEditorChange(e,biasState,renderBiasStudio)};
}

/* ===== FMInside CSV Attribute Importer (db.fmProfiles, 1-20 scale) ===== */
const FM_GROUPS=[
  ['Technical',['Crossing','Dribbling','Finishing','First Touch','Heading','Long Shots','Marking','Passing','Tackling','Technique']],
  ['Mental',['Aggression','Anticipation','Bravery','Composure','Concentration','Decisions','Determination','Flair','Leadership','Off the Ball','Positioning','Teamwork','Vision','Work Rate']],
  ['Physical',['Acceleration','Agility','Balance','Jumping Reach','Natural Fitness','Pace','Stamina','Strength']],
  ['Set Pieces',['Corners','Free Kick Taking','Long Throws','Penalty Taking']],
  ['Goalkeeping',['Aerial Reach','Command of Area','Communication','Eccentricity','Handling','Kicking','One on Ones','Punching','Reflexes','Rushing Out','Throwing']]
];
const FM_STAT_LIST=FM_GROUPS.flatMap(([,ks])=>ks);
const FM_STAT_MAP=new Map(FM_STAT_LIST.map(k=>[k.toLowerCase(),k]));
function fmKey(name){
  return String(name||'')
    .replace(/İ/g,'I').replace(/ı/g,'i').replace(/Ğ/g,'G').replace(/ğ/g,'g')
    .replace(/Ş/g,'S').replace(/ş/g,'s').replace(/Ç/g,'C').replace(/ç/g,'c')
    .replace(/Ö/g,'O').replace(/ö/g,'o').replace(/Ü/g,'U').replace(/ü/g,'u')
    .replace(/Ł/g,'L').replace(/ł/g,'l').replace(/Ø/g,'O').replace(/ø/g,'o')
    .replace(/ß/g,'ss').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .toLowerCase().replace(/['’`.]/g,'').replace(/\s+/g,' ').trim();
}
function getFmProfile(p){
  if(!p||!db||!db.fmProfiles)return null;
  const k=fmKey(p.n);
  return db.fmProfiles[k]||null;
}
function parseCsvLine(line){
  const out=[];let cur='',inQ=false;
  for(let i=0;i<line.length;i++){
    const ch=line[i];
    if(inQ){
      if(ch==='"'&&line[i+1]==='"'){cur+='"';i++}
      else if(ch==='"')inQ=false;
      else cur+=ch;
    }else if(ch==='"')inQ=true;
    else if(ch===','){out.push(cur.trim());cur=''}
    else cur+=ch;
  }
  out.push(cur.trim());
  return out;
}
function parseFmCsv(text){
  const lines=String(text||'').replace(/\r\n/g,'\n').replace(/\r/g,'\n').split('\n').filter(l=>l.trim());
  if(lines.length<2)return[];
  const hdr=parseCsvLine(lines[0]);
  const nameIdx=hdr.findIndex(h=>/^name$/i.test(h));
  if(nameIdx<0)return[];
  const statCols=[];
  hdr.forEach((h,i)=>{const std=FM_STAT_MAP.get(h.toLowerCase());if(std)statCols.push([i,std])});
  if(!statCols.length)return[];
  const rows=[];let maxVal=0;
  for(let r=1;r<lines.length;r++){
    const cols=parseCsvLine(lines[r]),nm=cols[nameIdx];
    if(!nm)continue;
    const raw={};let any=false;
    for(const[ci,std]of statCols){
      const s=cols[ci];if(s===undefined||s==='')continue;
      const v=parseFloat(s);if(isNaN(v)||v<0)continue;
      raw[std]=v;if(v>maxVal)maxVal=v;any=true;
    }
    if(any)rows.push({name:nm,raw});
  }
  const is100=maxVal>20;
  for(const row of rows){
    const fm20={};
    for(const[k,v]of Object.entries(row.raw)){
      fm20[k]=is100?Math.max(1,Math.min(20,Math.round(v/5))):Math.max(1,Math.min(20,Math.round(v)));
    }
    row.fm=fm20;
  }
  return rows;
}
function wAvgFm(fm,pairs,fallbackVal){
  let sum=0,wt=0;
  for(const[k,w]of pairs){
    const v=fm[k];
    if(v!==undefined&&v!==null&&!isNaN(v)){sum+=(v*5)*w;wt+=w}
  }
  if(wt<=0)return fallbackVal;
  return sum/wt;
}
function computeTraitsFromFm(fm,targetR,posList,addJitter=true){
  const isGkPos=Array.isArray(posList)&&posList.includes('GK');
  const hasGkStats=['Reflexes','One on Ones','Handling','Aerial Reach','Command of Area'].some(k=>fm[k]!==undefined);
  const isGK=isGkPos||hasGkStats;
  const jit=()=>addJitter?(Math.floor(Math.random()*5)-2):0;
  const fm20=k=>(fm[k]!==undefined&&fm[k]!==null&&!isNaN(fm[k]))?fm[k]:null;

  const shtVal=(isGK&&fm20('Finishing')===null&&fm20('Long Shots')===null)
    ?Math.max(10,Math.min(28,10+(fm20('Technique')??5)*0.7+(fm20('Composure')??5)*0.3))
    :wAvgFm(fm,[['Finishing',.45],['Long Shots',.25],['Composure',.15],['Technique',.15]],isGK?18:targetR);

  const drbVal=(isGK&&fm20('Dribbling')===null)
    ?Math.max(12,Math.min(34,12+(fm20('Technique')??5)*0.7+(fm20('Agility')??8)*0.6))
    :wAvgFm(fm,[['Dribbling',.50],['Agility',.25],['Technique',.15],['Flair',.10]],isGK?18:targetR);

  const defVal=(isGK&&fm20('Tackling')===null&&fm20('Marking')===null)
    ?Math.max(12,Math.min(35,12+(fm20('Positioning')??8)*0.7+(fm20('Anticipation')??8)*0.5))
    :wAvgFm(fm,[['Tackling',.35],['Marking',.30],['Positioning',.25],['Anticipation',.10]],isGK?20:targetR);

  const hedVal=(isGK&&fm20('Heading')===null)
    ?Math.max(16,Math.min(40,16+(fm20('Jumping Reach')??8)*1.1))
    :wAvgFm(fm,[['Heading',.60],['Jumping Reach',.40]],isGK?28:targetR);

  const stpFm=isGK?{Corners:1,...fm}:fm;
  const stpVal=wAvgFm(stpFm,[['Free Kick Taking',.45],['Corners',.30],['Penalty Taking',.25]],isGK?25:targetR);

  const raw={
    sht:shtVal,
    pas:wAvgFm(fm,[['Passing',.45],['Vision',.30],['Crossing',.15],['Technique',.10]],targetR),
    drb:drbVal,
    hld:wAvgFm(fm,[['First Touch',.40],['Balance',.35],['Strength',.25]],targetR),
    def:defVal,
    hed:hedVal,
    stp:stpVal,
    dec:wAvgFm(fm,[['Decisions',.45],['Anticipation',.25],['Composure',.15],['Concentration',.15]],targetR),
    spd:wAvgFm(fm,[['Pace',.55],['Acceleration',.45]],targetR),
    sta:wAvgFm(fm,[['Stamina',.75],['Natural Fitness',.25]],targetR),
    phy:wAvgFm(fm,[['Strength',.50],['Jumping Reach',.25],['Balance',.15],['Aggression',.10]],targetR),
    gk: hasGkStats?wAvgFm(fm,[['Reflexes',.30],['One on Ones',.25],['Handling',.20],['Aerial Reach',.15],['Command of Area',.10]],5):5
  };
  const _bwD=blendedWeights(posList),_lckD=fmLockedFor(posList,fm);
  let _rSum=0,_rWt=0;
  for(const[k]of ATTR_DEFS){const wt=_bwD[k]||0;if(wt>0&&!_lckD.has(k)){_rSum+=raw[k]*wt;_rWt+=wt}}
  const _rAvg=_rWt>0?_rSum/_rWt:targetR;
  const attrs={};
  for(const[k]of ATTR_DEFS){
    const v=(_bwD[k]>0&&!_lckD.has(k))?(_rAvg+(raw[k]-_rAvg)*0.88):raw[k];
    const addJ=(k==='gk'&&!hasGkStats)?0:jit();
    attrs[k]=Math.max(1,Math.min(99,Math.round(v)+addJ));
  }
  const locked=fmLockedFor(posList,fm);
  return calibrateAttrsToOvr(attrs,blendedWeights(posList),Math.max(1,Math.min(99,Math.round(+targetR||60))),locked);
}
function importFmCsvText(text){
  const rows=parseFmCsv(text);
  const msgEl=$('fmImpMsg'),sumEl=$('fmImpSummary');
  if(!rows.length){if(msgEl)msgEl.textContent='No valid FMInside CSV rows found. Include header starting with Name,...';return}
  db.fmProfiles=db.fmProfiles||{};
  const selS=$('fmImpSeason')?.value||'',tgt=$('fmImpTarget')?.value||'both',ovw=!!$('fmImpOverwrite')?.checked;
  const targets=[];
  if(tgt==='both'||tgt==='db')for(const p of db.players)if(!selS||p.s===selS)targets.push(p);
  if(tgt==='both'||tgt==='pool')for(const p of(db.transferPool||[]))if(!selS||p.s===selS)targets.push(p);
  const exactMap=new Map(),normMap=new Map();
  for(const p of targets){
    const ek=p.n.toLocaleLowerCase('tr'),nk=fmKey(p.n);
    if(!exactMap.has(ek))exactMap.set(ek,[]);exactMap.get(ek).push(p);
    if(!normMap.has(nk))normMap.set(nk,[]);normMap.get(nk).push(p);
  }
  let matchedRows=0,updatedPlayers=0,skippedWgt=0;const unmatched=[];
  for(const row of rows){
    const ek=row.name.toLocaleLowerCase('tr'),nk=fmKey(row.name);
    db.fmProfiles[nk]={...(db.fmProfiles[nk]||{}),...row.fm};
    const hits=[...new Set([...(exactMap.get(ek)||[]),...(normMap.get(nk)||[])])];
    if(!hits.length){unmatched.push(row.name);continue}
    matchedRows++;
    for(const p of hits){
      if(!ovw&&isWeightedPlayer(p)&&!p.fmLinked){skippedWgt++;continue}
      p.attrs=computeTraitsFromFm(db.fmProfiles[nk],p.r,p.p,true);
      p.attrMode='weighted';delete p.w;p.fmLinked=true;
      updatedPlayers++;
    }
  }
  save();drawData();
  if(msgEl)msgEl.textContent=`Imported ${rows.length} FM profile(s): matched ${matchedRows}, updated ${updatedPlayers} player entry(s)`+(skippedWgt?`, skipped ${skippedWgt} edited`:'')+(unmatched.length?`, ${unmatched.length} unmatched.`:'.');
  if(sumEl){
    sumEl.hidden=false;
    sumEl.innerHTML=`<div><b>Matched:</b> ${matchedRows} / ${rows.length} CSV players · <b>Updated:</b> ${updatedPlayers} DB/Pool entries · <b>Saved in db.fmProfiles:</b> ${Object.keys(db.fmProfiles).length}</div>`
      +(skippedWgt?`<div><b>Skipped (already weighted, overwrite unchecked):</b> ${skippedWgt}</div>`:'')
      +(unmatched.length?`<div style="margin-top:4px"><b>Unmatched (${unmatched.length}):</b> ${unmatched.map(esc).join(', ')}</div>`:'');
  }
}
function syncFmSeasonSelect(){
  const sel=$('fmImpSeason');if(!sel)return;
  const prev=sel.value,ss=allSeasons();
  sel.innerHTML='<option value="">All seasons</option>'+ss.map(s=>`<option value="${esc(s)}">${esc(s)}</option>`).join('');
  if(prev===''||ss.includes(prev))sel.value=prev;
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-fmprof]');if(!b)return;
  const mode=b.dataset.fmprof,host=b.closest('dialog')||document.body;
  const wrap=b.parentElement.parentElement;
  b.parentElement.querySelectorAll('[data-fmprof]').forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.fmprof===mode));
  const next1=wrap.nextElementSibling,next2=next1?next1.nextElementSibling:null;
  if(next1&&next1.dataset.fmpane)next1.hidden=(next1.dataset.fmpane!==mode);
  if(next2&&next2.dataset.fmpane)next2.hidden=(next2.dataset.fmpane!==mode);
});
if($('fmImpBtn'))$('fmImpBtn').onclick=()=>importFmCsvText($('fmPaste')?.value||'');
if($('fmRecalcAllBtn'))$('fmRecalcAllBtn').onclick=async()=>{
  if(!db.fmProfiles||!Object.keys(db.fmProfiles).length){if($('fmImpMsg'))$('fmImpMsg').textContent='No FM profiles saved yet.';return}
  if((await ask('<p>Recalculate 12 traits for all players who have saved <b>db.fmProfiles</b> stats (keeping their DB OVR)?</p>',['Recalculate all','Cancel'])).v!=='Recalculate all')return;
  let cnt=0;
  for(const p of[...db.players,...(db.transferPool||[])]){
    const fm=getFmProfile(p);if(!fm)continue;
    if(p.attrMode==='manual')continue;
    p.attrs=computeTraitsFromFm(fm,p.r,p.p,true);p.attrMode='weighted';delete p.w;p.fmLinked=true;cnt++;
  }
  save();drawData();if($('fmImpMsg'))$('fmImpMsg').textContent=`Recalculated ${cnt} FM-imported player(s).`;
};
if($('fmImpFile'))$('fmImpFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;const txt=await f.text();if($('fmPaste'))$('fmPaste').value=txt;importFmCsvText(txt);e.target.value=''};
if($('tData'))$('tData').addEventListener('click',syncFmSeasonSelect);
setTimeout(syncFmSeasonSelect,0);
