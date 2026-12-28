/* ===== match engine: sector-based Poisson, stateless ===== */
const SECTOR={GK:'GK',DL:'DEF',DC:'DEF',DR:'DEF',DM:'MID',ML:'MID',MC:'MID',MR:'MID',AMC:'MID',AML:'ATT',AMR:'ATT',ST:'ATT'};
/* wing-backs count as defenders in a back five, otherwise as midfielders */
const sectorOf=(pos,f)=>pos==='WBL'||pos==='WBR'?(f.startsWith('5')?'DEF':'MID'):SECTOR[pos];
const FORM_MOD={'4-4-2':{},'4-3-3':{ATT:1.04,MID:.97},'4-5-1':{MID:1.05,ATT:.95},'3-5-2':{MID:1.03,DEF:.97},'5-3-2':{DEF:1.05,ATT:.95},
  /* formations beyond the five in the brief, edit freely */
  '4-2-3-1':{MID:1.03,ATT:.97},'4-1-4-1':{MID:1.04,ATT:.96},'4-4-2 diamond':{MID:1.02,DEF:.98},'4-2-4':{ATT:1.06,MID:.95},'3-4-3':{ATT:1.04,DEF:.97}};
/* who scores and who assists: per-position weights — central strikers lead, wingers/inside forwards next,
   multiplied by eff^4.1 so stars clearly lead team scoring/assists without blowing past 40 goals */
const SCORE_W=1,ASSIST_W=2;
const scoreWeightOf=pos=>({ST:SIM.swST,AML:SIM.swWing,AMR:SIM.swWing,AMC:SIM.swAMC,ML:SIM.swWideMid,MR:SIM.swWideMid,MC:SIM.swMC,DM:SIM.swDM,WBL:SIM.swWB,WBR:SIM.swWB,DL:SIM.swFB,DR:SIM.swFB,DC:SIM.swDC,GK:.01}[pos]??1);
const assistWeightOf=pos=>({ST:SIM.awST,AML:SIM.awWing,AMR:SIM.awWing,AMC:SIM.awAMC,ML:SIM.awWideMid,MR:SIM.awWideMid,MC:SIM.awMC,DM:SIM.awDM,WBL:SIM.awWB,WBR:SIM.awWB,DL:SIM.awFB,DR:SIM.awFB,DC:SIM.awDC,GK:.10}[pos]??1);
const ATT_POS=['ST','AML','AMR','AMC'];
/* the 11 who actually play: the best XI, with any empty slot filled from the bench (out of position) or a youth player.
   Each slot keeps src = the squad player it belongs to, so match-time form flows through */

const pBtn=(n,uid='',cl='')=>!n||n==='Youth Player'?esc(n):`<button type="button" class="plk ${cl}" data-pl="${esc(n)}"${uid?` data-uid="${esc(uid)}"`:''}>${esc(n)}</button>`;
const nextUid=()=>{if(!L)return'p_'+Math.random();L._uidSeq=(L._uidSeq||0)+1;return'p'+L._uidSeq};
function uidFor(ti,nm){
  if(!L||!nm||nm==='Youth Player')return'';
  const T=L.teams[ti];
  if(T){const f=T.squad.find(q=>q.n===nm);if(f&&f._uid)return f._uid}
  if(L.career){
    const yr=L.year||1,keys=Object.keys(L.career);
    if(!L._uidIdx||L._uidIdxLen!==keys.length||L._uidIdxYr!==yr){
      const byTm=new Map(),byNm=new Map();
      for(const k of keys){const c=L.career[k],cn=c.name||k;if(!byNm.has(cn))byNm.set(cn,k);const st=c.seasons&&c.seasons[yr];if(st&&st.teams)for(const tm of st.teams)byTm.set(tm+'|'+cn,k)}
      L._uidIdx={byTm,byNm};L._uidIdxLen=keys.length;L._uidIdxYr=yr;
    }
    const tNm=T?T.name:'';
    if(tNm&&L._uidIdx.byTm.has(tNm+'|'+nm))return L._uidIdx.byTm.get(tNm+'|'+nm);
    if(L._uidIdx.byNm.has(nm))return L._uidIdx.byNm.get(nm);
  }
  return'';
}
let gaMinCut=90;
function ensureCareer(p,teamName){
  if(!L)return null;
  L.career=L.career||{};
  const isObj=p&&typeof p==='object',nm=isObj?p.n:p;
  if(!nm||nm==='Youth Player')return null;
  const uid=isObj?(p._uid||(p._uid=nextUid())):(L.career[p]?p:(uidFor(-1,p)||p));
  let c=L.career[uid];
  if(!c){c={uid,name:nm,seasons:{},formHist:[],transfers:[],awards:[],trophies:{sl:0,cup:0,list:[]},isAcademy:false,retired:null};L.career[uid]=c}
  if(!c.name)c.name=nm;if(!c.uid)c.uid=uid;
  if(!c.awards)c.awards=[];if(!c.trophies)c.trophies={sl:0,cup:0,list:[]};if(!c.wageCuts)c.wageCuts=[];
  if(isObj&&(p.academy||p.isAcademy))c.isAcademy=true;
  if(isObj&&p.wonderkid)c.isWonderkid=true;
  const yr=L.year||1,ss=L.season||leagueSeason;
  const tmObj=teamName&&L.teams?L.teams.find(x=>x.name===teamName):null;
  const divNum=tmObj?(tmObj.div||1):null;
  let st=c.seasons[yr];
  if(!st){
    st={year:yr,season:ss,div:divNum||1,divs:divNum?[divNum]:[],teams:teamName?[teamName]:[],rStart:isObj&&p.r?p.r:60,rEnd:isObj&&p.r?p.r:60,age:isObj&&p.age?p.age:25,
        apps:0,starts:0,mins:0,lgApps:0,lgMins:0,lgG:0,lgA:0,lgCS:0,lgGA:0,lgPts:0,lgMotm:0,lgGkApps:0,
        d2Apps:0,d2Mins:0,d2G:0,d2A:0,d2CS:0,d2GA:0,d2Pts:0,d2Motm:0,
        cpApps:0,cpMins:0,cpG:0,cpA:0,cpCS:0,cpGA:0,cpPts:0,cpMotm:0,g:0,a:0,cs:0,ga:0,yc:0,rc:0,inj:0,ptsSum:0,motm:0,gkApps:0,awards:[]};
    c.seasons[yr]=st;
  }else{
    if(teamName&&!st.teams.includes(teamName))st.teams.push(teamName);
    if(divNum){st.divs=st.divs||[];if(!st.divs.includes(divNum))st.divs.push(divNum);if(!st.lgApps&&!st.d2Apps)st.div=divNum}
    if(isObj){if(p.r)st.rEnd=p.r;if(p.age)st.age=p.age}
  }
  return c;
}
function recTx(p,from,to,price,kind,yr,ss,turn){
  const c=ensureCareer(p);if(!c)return;
  c.transfers.push({year:yr||(L.year||1),season:ss||(L.season||leagueSeason),turn:turn||0,from,to,price:price||0,kind});
}
function recordMatchCareer(h,a,r,comp,label){
  if(!L)return;
  for(const[side,ti,oi,gs,gc]of[[0,h,a,r.home_goals,r.away_goals],[1,a,h,r.away_goals,r.home_goals]]){
    const T=L.teams[ti],O=L.teams[oi],sideStr=side?'away':'home',pl=(r.played&&r.played[side])?r.played[side]:null;
    if(!pl||!pl.entries)continue;
    const byId=new Map();pl.entries.forEach(ent=>byId.set(ent.id,ent));
    const stats=new Map();
    const getS=id=>{const ent=byId.get(id);if(!ent)return null;let s=stats.get(ent);if(!s){s={g:0,a:0,yc:0,rc:0,inj:0};stats.set(ent,s)}return s};
    for(const e of r.events){
      if(e.team!==sideStr)continue;
      if(!e.type){if(e.scorer_id){const s=getS(e.scorer_id);if(s){s.g++;if(e.body==='header')s.gHd=(s.gHd||0)+1;else if(e.body==='penalty')s.gPen=(s.gPen||0)+1;else if(e.body==='fk')s.gFk=(s.gFk||0)+1}}if(e.assister_id){const s=getS(e.assister_id);if(s)s.a++}}
      else if(e.type==='yellow'){const s=getS(e.player_id);if(s)s.yc++}
      else if(e.type==='red_card'||e.type==='second_yellow'){const s=getS(e.player_id);if(s)s.rc++}
      else if(e.type==='injury'){const s=getS(e.player_id);if(s)s.inj++}
    }
    for(const ent of pl.entries){
      if(!ent.src||ent.src.n==='Youth Player')continue;
      const c=ensureCareer(ent.src,T.name),st=c.seasons[L.year||1],s=stats.get(ent)||{g:0,a:0,yc:0,rc:0,inj:0};
      const isDef=(ent.sec==='GK'||ent.sec==='DEF'),gotCS=(gc===0)&&((ent.starter&&ent.at==='GK')||(isDef&&ent.mins>=45))?1:0;
      const pts=ent.pts||5.0,isM=!!(r.motm&&r.motm.side===side&&(r.motm.uid?r.motm.uid===ent.src._uid:r.motm.name===ent.src.n));
      st.formSum=(st.formSum||0)+(ent.src.form||0);st.formCnt=(st.formCnt||0)+1;st.byTeam=st.byTeam||{};const bt=st.byTeam[T.name]||(st.byTeam[T.name]={apps:0,mins:0,g:0,a:0,cs:0,ptsSum:0,motm:0});bt.apps++;bt.mins+=ent.mins;bt.g+=s.g;bt.a+=s.a;bt.cs+=gotCS;bt.ptsSum+=pts;bt.motm+=(isM?1:0);
      st.apps++;if(ent.starter)st.starts++;st.mins+=ent.mins;st.g+=s.g;st.a+=s.a;st.cs+=gotCS;if(isDef)st.ga+=gc;st.yc+=s.yc;st.rc+=s.rc;st.inj+=s.inj;
      st.ptsSum=(st.ptsSum||0)+pts;st.motm=(st.motm||0)+(isM?1:0);if(ent.at==='GK')st.gkApps=(st.gkApps||0)+1;if(s.gHd)st.gHd=(st.gHd||0)+s.gHd;if(s.gPen)st.gPen=(st.gPen||0)+s.gPen;if(s.gFk)st.gFk=(st.gFk||0)+s.gFk;if(ent.st2d){const q=ent.st2d;st.sh=(st.sh||0)+q.shots;st.sot=(st.sot||0)+q.sot;st.xg=+((st.xg||0)+(q.xg||0)).toFixed(3);st.pas=(st.pas||0)+q.passes;st.pasOk=(st.pasOk||0)+q.passesOk;st.drb=(st.drb||0)+q.dribbles;st.drbOk=(st.drbOk||0)+q.dribblesOk;st.cr=(st.cr||0)+q.crosses;st.tck=(st.tck||0)+q.tackles;st.intc=(st.intc||0)+q.interceptions;st.aer=(st.aer||0)+q.aerials;st.aerOk=(st.aerOk||0)+q.aerialsOk;st.sv=(st.sv||0)+q.saves;st.blk=(st.blk||0)+q.blocks}
      if(comp==='cup'){st.cpApps++;st.cpMins+=ent.mins;st.cpG+=s.g;st.cpA+=s.a;st.cpCS+=gotCS;if(isDef)st.cpGA+=gc;st.cpPts=(st.cpPts||0)+pts;st.cpMotm=(st.cpMotm||0)+(isM?1:0)}
      else if(comp==='d2'||comp==='d2po'){st.d2Apps=(st.d2Apps||0)+1;st.d2Mins=(st.d2Mins||0)+ent.mins;st.d2G=(st.d2G||0)+s.g;st.d2A=(st.d2A||0)+s.a;st.d2CS=(st.d2CS||0)+gotCS;if(isDef)st.d2GA=(st.d2GA||0)+gc;st.d2Pts=(st.d2Pts||0)+pts;st.d2Motm=(st.d2Motm||0)+(isM?1:0);st.div=2;st.divs=st.divs||[];if(!st.divs.includes(2))st.divs.push(2)}
      else{st.lgApps++;st.lgMins+=ent.mins;st.lgG+=s.g;st.lgA+=s.a;st.lgCS+=gotCS;if(isDef)st.lgGA+=gc;st.lgPts=(st.lgPts||0)+pts;st.lgMotm=(st.lgMotm||0)+(isM?1:0);if(ent.at==='GK')st.lgGkApps=(st.lgGkApps||0)+1;st.div=1;st.divs=st.divs||[];if(!st.divs.includes(1))st.divs.push(1)}
      c.formHist.push({label,comp,opp:O.name,form:+(ent.src.form||0).toFixed(2),min:ent.mins,g:s.g,a:s.a,pts,motm:isM});
    }
  }
}
function findPlayerState(name,uid=''){
  if(!L)return null;
  const match=q=>uid?(q._uid===uid):q.n===name;
  for(const t of L.teams){const p=t.squad.find(match);if(p)return{p,team:t.name,status:'Active'}}
  if(TWIN){const p=TWIN.pool.find(match);if(p)return{p,team:'Transfer Pool',status:'Transfer Pool'}}
  if(TWIN&&TWIN.foreignPool){const p=TWIN.foreignPool.find(match);if(p)return{p,team:`Foreign Team (${p.foreignYrsLeft||1}y abroad)`,status:'Foreign Team'}}
  if(L.carryPool){const p=L.carryPool.find(match);if(p)return{p,team:'Free Agent',status:'Free Agent'}}
  if(L.foreignPool){const p=L.foreignPool.find(match);if(p)return{p,team:`Foreign Team (${p.foreignYrsLeft||1}y abroad)`,status:'Foreign Team'}}
  const c=L.career&&(uid?L.career[uid]:Object.values(L.career).find(x=>(x.name||x.uid)===name));
  if(c&&c.retired)return{p:{n:c.name||name,_uid:c.uid,p:[...((c.retired.pos||['MC']))],r:c.retired.r,age:c.retired.age,form:0},team:c.retired.team,status:'Retired'};
  return null;
}
function renderFormSvg(hist){
  if(!hist||!hist.length)return'<p class="mute">No matches played yet this season.</p>';
  const W=540,H=150,padL=28,padR=10,padT=14,padB=22,pw=W-padL-padR,ph=H-padT-padB,midY=padT+ph/2;
  const yMax=Math.max(5,Math.ceil(Math.max(0,...hist.map(h=>Math.abs(h.form)))));
  const n=hist.length,xOf=i=>n===1?padL+pw/2:padL+(i/(n-1))*pw,yOf=v=>midY-(v/yMax)*(ph/2-6);
  let grid=`<line x1="${padL}" y1="${midY.toFixed(1)}" x2="${padL+pw}" y2="${midY.toFixed(1)}" stroke="var(--line)" stroke-width="1"/>`;
  for(const v of[yMax,+(yMax/2).toFixed(1),-(yMax/2).toFixed(1),-yMax]){const y=yOf(v);grid+=`<line x1="${padL}" y1="${y.toFixed(1)}" x2="${padL+pw}" y2="${y.toFixed(1)}" stroke="var(--line)" stroke-dasharray="3 3"/><text x="${padL-4}" y="${(y+3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="var(--mute)">${v>0?'+':''}${v}</text>`}
  grid+=`<text x="${padL-4}" y="${(midY+3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="var(--mute)">0</text>`;
  const pts=hist.map((h,i)=>`${xOf(i).toFixed(1)},${yOf(h.form).toFixed(1)}`).join(' ');
  const area=`${xOf(0).toFixed(1)},${midY.toFixed(1)} ${pts} ${xOf(n-1).toFixed(1)},${midY.toFixed(1)}`;
  const dots=hist.map((h,i)=>{
    const tip=`<b>${esc(h.label)}</b> (${esc(h.comp)}) vs <b>${esc(h.opp)}</b><br>Form: <b>${h.form>=0?'+':''}${h.form}</b>${h.pts?` · Rating: <b>${h.pts.toFixed(1)}/10</b>`:''}<br>${h.min}′ · ${h.g}G ${h.a}A${h.motm?' · ⭐ MOTM':''}`;
    return`<circle cx="${xOf(i).toFixed(1)}" cy="${yOf(h.form).toFixed(1)}" r="3.2" fill="${h.form>=0?'#1a9e5c':'#e0455a'}" stroke="var(--card)" stroke-width="1"/><circle cx="${xOf(i).toFixed(1)}" cy="${yOf(h.form).toFixed(1)}" r="8" fill="transparent" data-tip="${esc(tip)}"/>`;
  }).join('');
  const step=Math.max(1,Math.ceil(n/10));
  let xl='';for(let i=0;i<n;i++)if(i===0||i===n-1||i%step===0)xl+=`<text x="${xOf(i).toFixed(1)}" y="${H-5}" text-anchor="middle" font-size="9.5" fill="var(--mute)">${esc(hist[i].label)}</text>`;
  const paths=n>1?`<defs><clipPath id="pfTop"><rect x="${padL}" y="${padT}" width="${pw}" height="${(midY-padT).toFixed(1)}"/></clipPath><clipPath id="pfBot"><rect x="${padL}" y="${midY.toFixed(1)}" width="${pw}" height="${(padT+ph-midY).toFixed(1)}"/></clipPath></defs>`
    +`<polygon points="${area}" fill="#1a9e5c2e" clip-path="url(#pfTop)"/><polyline points="${pts}" fill="none" stroke="#1a9e5c" stroke-width="2" clip-path="url(#pfTop)"/>`
    +`<polygon points="${area}" fill="#e0455a2e" clip-path="url(#pfBot)"/><polyline points="${pts}" fill="none" stroke="#e0455a" stroke-width="2" clip-path="url(#pfBot)"/>`:'';
  return`<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;background:var(--soft);border:1px solid var(--line);border-radius:8px">${grid}${paths}${dots}${xl}</svg>`;
}
function showPlayer(name,uid=''){
  if(!L)return;
  const info=findPlayerState(name,uid);
  const realUid=uid||(info&&info.p&&info.p._uid)||'';
  const c=(L.career&&((realUid&&L.career[realUid])||Object.values(L.career).find(x=>(x.name||x.uid)===name)))||null;
  if(!info&&!c)return;
  const p=info?info.p:{n:(c&&c.name)||name,p:['MC'],r:60,age:25,form:0};
  const dispName=p.n||name;
  const dups=L.career?Object.entries(L.career).filter(([k,v])=>(v.name||k)===dispName&&k!==(c?c.uid:realUid)):[];
  const pos=Array.isArray(p.p)&&p.p.length?p.p:['MC'],grp=posGroup(pos).grp,age=p.age||25,r=p.r||60;
  const isAcad=!!((c&&c.isAcademy)||p.academy||p.isAcademy);
  const tvMult=trophyValueMult(p),tvPct=Math.round((tvMult-1)*100);
  const val=info&&info.status==='Retired'?'—':fmtM(playerPrice(r,age,pos,p));
  const fm=+(p.form||0);
  const sList=c?Object.values(c.seasons).sort((a,b)=>a.year-b.year):[];
  const tot=sList.reduce((acc,s)=>{for(const k of['apps','starts','mins','g','a','cs','ga','yc','rc','inj','ptsSum','motm'])acc[k]+=s[k]||0;return acc},{apps:0,starts:0,mins:0,g:0,a:0,cs:0,ga:0,yc:0,rc:0,inj:0,ptsSum:0,motm:0});
  const totSub=Math.max(0,tot.apps-tot.starts),avgPts=tot.apps?(tot.ptsSum/tot.apps).toFixed(2):'—';
  const per90=tot.mins>0?(((tot.g+tot.a)/tot.mins)*90).toFixed(2):'0.00';
  const mPerGA=(tot.g+tot.a)>0?Math.round(tot.mins/(tot.g+tot.a))+'′':'—';
  let kpis=[];
  if(grp==='GK'){const csPct=tot.apps?Math.round(tot.cs/tot.apps*100)+'%':'0%';kpis=[['Apps (Sub) / Pts',`${tot.apps} (${totSub}) · ${avgPts}`],['Clean Sheets',`${tot.cs} (${csPct})`],['Conceded / MOTM',`${tot.ga} · ⭐${tot.motm}`],['Minutes',`${tot.mins}′`]]}
  else if(grp==='CB'||pos.some(x=>['DL','DR','WBL','WBR'].includes(x))){kpis=[['Apps (Sub) / Pts',`${tot.apps} (${totSub}) · ${avgPts}`],['Clean Sheets',tot.cs],['G / A / MOTM',`${tot.g}G / ${tot.a}A · ⭐${tot.motm}`],['Minutes',`${tot.mins}′`]]}
  else if(grp==='ST'||grp==='WING'){kpis=[['Apps (Sub) / Pts',`${tot.apps} (${totSub}) · ${avgPts}`],['Goals / Assists',`${tot.g}G / ${tot.a}A`],['G+A/90 · MOTM',`${per90} (${mPerGA}) · ⭐${tot.motm}`],['Minutes',`${tot.mins}′`]]}
  else{kpis=[['Apps (Sub) / Pts',`${tot.apps} (${totSub}) · ${avgPts}`],['Goals + Assists',`${tot.g+tot.a} (${tot.g}G ${tot.a}A)`],['G+A/90 · MOTM',`${per90} · ⭐${tot.motm}`],['Minutes',`${tot.mins}′`]]}
  const tr=c&&c.trophies?c.trophies:{sl:0,cup:0,list:[]};
  const trHtml=(tr.sl?`<span class="tag ok">🏆 ${tr.sl}× Süper Lig</span>`:'')+(tr.cup?` <span class="tag ok">🏆 ${tr.cup}× Turkish Cup</span>`:'');
  const awHtml=[trHtml,(c&&c.awards&&c.awards.length)?c.awards.map(a=>`<span class="tag" style="color:#b45309;border-color:#d9770688;background:#d9770618">${esc(a.label)} (${esc(a.season)})</span>`).join(' '):''].filter(Boolean).join(' ');
  const isWk=!!(p.wonderkid||(c&&c.isWonderkid));
  const satVal=p.sat===undefined?50:p.sat,pFb=formBoundsOf(p),satCls=satVal>=70?'ok':satVal<=30?'sus':'',curClubNm=info&&info.status==='Active'?info.team:'';
  const tags=[
    wgtTag(p),
    info&&info.status!=='Retired'?`<span class="tag ${satCls}" title="Satisfaction sets Form range &amp; Summer runaway risk">Sat ${satVal}/99 · Form ${pFb.min>0?'+':''}${pFb.min}..+${pFb.max}</span>`:'',
    ...playerTraitTags(p,curClubNm),
    (c&&c.wageCuts&&c.wageCuts.some(w=>w.year===(L.year||1)&&(!curClubNm||w.club===curClubNm)))?`<span class="tag sus">Wage Cut (This Season): ${c.wageCuts.filter(w=>w.year===(L.year||1)&&(!curClubNm||w.club===curClubNm)).map(w=>`-${w.pct}%`).join(', ')}</span>`:'',
    (c&&c.wageCuts&&c.wageCuts.some(w=>w.year!==(L.year||1)))?`<span class="tag" title="Previous seasons only">Past cut: ${c.wageCuts.filter(w=>w.year!==(L.year||1)).map(w=>`-${w.pct}% S${w.year}`).join(', ')}</span>`:'',
    isAcad?'<span class="tag" style="color:#1a9e5c;border-color:#1a9e5c55">🌱 Academy</span>':'',
    isWk?'<span class="tag" style="color:#b45309;border-color:#d9770688;background:#d9770618">🌟 Wonderkid</span>':'',
    p.loan?`<span class="tag" style="color:#2563eb;border-color:#2563eb66">🤝 On Loan from ${esc(p.loan.parentName)}</span>`:'',
    p._transferListed?'<span class="tag sus">🏷️ Transfer Listed</span>':'',
    (p.wageBase||0)>0?`<span class="tag">💰 Contract Base ${fmtM(p.wageBase)}/y</span>`:'',
    p.raiseTimer!==undefined?`<span class="tag">⏱️ Raise ${p.raiseTimer||0}/2</span>`:'',
    info&&info.status==='Retired'?`<span class="tag sus">🏁 Retired (${esc(c.retired.season)})</span>`:'',
    p.inj>0?`<span class="tag inj">Injured (${p.inj})</span>`:'',
    p.sus>0?`<span class="tag sus">League Ban (${p.sus})</span>`:'',
    p.cupSus>0?`<span class="tag sus">Cup Ban (${p.cupSus})</span>`:'',
    p.fatigue>0?`<span class="tag inj">Fatigue -${p.fatigue.toFixed(1)}</span>`:'',
    (p.strain||0)>=60?`<span class="tag inj">High Load (${Math.round(p.strain)}%)</span>`:'',
    awHtml
  ].filter(Boolean).join(' ');
  const dupHtml=dups.length?'<div class="mute" style="font-size:12px;margin-top:4px">Same-name copy: '+dups.map(([k])=>{const st2=findPlayerState(dispName,k);return pBtn((st2?st2.team:'Copy'),k,'')}).join(' · ')+'</div>':'';
  const showCS=(grp==='GK'||grp==='CB'||pos.some(x=>['DL','DR','WBL','WBR'].includes(x)));
  const sRows=sList.map(s=>{const sp=s.apps?(s.ptsSum/s.apps).toFixed(2):'—',aw=(s.awards&&s.awards.length)?s.awards.map(x=>`<span class="tag">${esc(x)}</span>`).join(' '):'';const subN=Math.max(0,s.apps-s.starts);const has1=s.lgApps>0||(s.divs&&s.divs.includes(1)&&!s.d2Apps);const has2=(s.d2Apps||0)>0||(s.div===2&&!s.lgApps)||(s.divs&&s.divs.includes(2));const lgLbl=(has1&&has2)?'1. & 2. Lig':has2?'2nd League':'1st League';return`<tr><td>S${s.year} (${esc(s.season)})</td><td class="tm">${s.teams.length>1&&s.byTeam?s.teams.map(tn=>{const b=s.byTeam[tn];return b?`${esc(tn)} <small class="mute">(${b.apps}m ${b.g}G ${b.a}A)</small>`:esc(tn)}).join(' - '):esc(s.teams.join(' - ')||'--')}</td><td class="tm"><small>${lgLbl}</small></td><td>${s.rStart===s.rEnd?s.rEnd:`${s.rStart}→${s.rEnd}`}</td><td>${s.age}</td><td>${s.apps} <small>(${subN} sub)</small></td><td>${s.mins}′</td><td><b>${sp}</b></td><td>⭐${s.motm||0}</td><td>${s.g}</td><td>${s.a}</td>${showCS?`<td>${s.cs}</td><td>${s.ga}</td>`:`<td>${s.mins?(((s.g+s.a)/s.mins)*90).toFixed(2):'0.00'}</td>`}<td><small>${s.yc}/${s.rc}</small> ${aw}</td></tr>`}).join('');
  const tList=c&&c.transfers.length?c.transfers.slice().reverse().map(t=>{
    const ic=t.kind==='academy'?'🌱':t.kind==='retire'?'🏁':t.kind==='sell'?'🏷️':t.kind==='release'?'✂️':t.kind==='loan'?'🤝':t.kind==='loan-return'?'↩️':t.kind==='foreign'?'✈️':t.kind==='foreign-return'?'🛬':'💸';
    const fee=t.price?` · <b>${fmtM(t.price)}</b>`:'';
    const note=t.kind==='loan'?(t.winter?' (Winter loan, till Summer)':' (1-yr loan, 50/50 wages)'):t.kind==='loan-return'?' (Loan return)':t.kind==='release'?' (Freed · 2× wage)':t.kind==='foreign'?' (Abroad, 2-yr lock)':t.kind==='foreign-return'?' (Returned to pool)':'';
    return`<div class="ev">${ic} <b>S${t.year} (${esc(t.season)})</b>${t.turn?` T${t.turn}`:''}: ${esc(t.from)} → <b>${esc(t.to)}</b>${fee}${note}</div>`;
  }).join(''):'<p class="mute">No transfers recorded (one-club player).</p>';
  $('pdlg').innerHTML=`<div class="dlg-body">`
    +`<div class="row" style="justify-content:space-between;align-items:flex-start"><div><h2 style="margin:0">${esc(name)}</h2><div class="mute">${esc(info?info.team:'Unknown')}${(()=>{const ct=info&&info.team?L.teams.find(x=>x.name===info.team):null;return ct&&L.hasD2?` (${(ct.div||1)===2?'2nd League':'1st League'})`:''})()} · ${esc(pos.join('/'))} · Age ${age} · Rating <b>${r}</b> · Value <b>${val}</b>${tvPct>0?` <small class="mute">(+${tvPct}% trophies)</small>`:''}${info&&info.team&&info.status==='Active'?` · Wage <b>${fmtM((()=>{const tm=L.teams.find(x=>x.name===info.team);const ax=tm&&tm.xi&&tm.xi.length?tm.xi.reduce((s,q)=>s+q.r,0)/tm.xi.length:0;return playerWage(p,tm?tm.rep||5:5,tm?tm.div||1:1,ax)})())}/yr</b>`:''}</div><div style="margin-top:4px">${tags}</div>${dupHtml}</div><button type="button" data-pclose>Close</button></div>`
    +(()=>{const yrNow=L.year||1,curTeam=info&&info.team,tiNow=(curTeam&&info.status==='Active')?L.teams.findIndex(x=>x.name===curTeam):-1,stNow=c&&c.seasons?c.seasons[yrNow]:null;if(!stNow||tiNow<0)return'';const TNow=L.teams[tiNow],dvNow=TNow.div||1,rObj=dvNow===2?(L.d2Results||{}):L.results,eObj=dvNow===2?(L.d2Events||{}):L.events;let tmLgG=0,tmLgA=0,tmCpG=0,tmCpA=0;for(const k in rObj){const[,h,a]=k.split('-').map(Number),g=rObj[k];if(h===tiNow)tmLgG+=g[0];if(a===tiNow)tmLgG+=g[1]}for(const k in eObj)for(const ev of eObj[k])if(ev.assister_id&&+ev.assister_id.split('-')[0]===tiNow)tmLgA++;if(L.cup&&L.cup.matches)for(const cm of Object.values(L.cup.matches)){if(cm.h===tiNow)tmCpG+=cm.g[0];if(cm.a===tiNow)tmCpG+=cm.g[1];for(const ev of(L.cup.events[cm.id]||[]))if(ev.assister_id&&+ev.assister_id.split('-')[0]===tiNow)tmCpA++}const tmAllG=tmLgG+tmCpG,tmAllA=tmLgA+tmCpA,useBt=stNow.teams&&stNow.teams.length>1&&stNow.byTeam&&stNow.byTeam[curTeam];const pAllG=useBt?stNow.byTeam[curTeam].g:(stNow.g||0),pAllA=useBt?stNow.byTeam[curTeam].a:(stNow.a||0);const pLgG=dvNow===2?(stNow.d2G||0):(stNow.lgG||0),pLgA=dvNow===2?(stNow.d2A||0):(stNow.lgA||0);const gPct=tmAllG?(pAllG/tmAllG*100).toFixed(1)+'%':'—',aPct=tmAllA?(pAllA/tmAllA*100).toFixed(1)+'%':'—',gaPct=tmAllG?((pAllG+pAllA)/tmAllG*100).toFixed(1)+'%':'—';const lgGNote=tmLgG&&!useBt?` · Lg ${pLgG}/${tmLgG} (${(pLgG/tmLgG*100).toFixed(1)}%)`:'';const lgANote=tmLgA&&!useBt?` · Lg ${pLgA}/${tmLgA} (${(pLgA/tmLgA*100).toFixed(1)}%)`:'';return`<div class="secgrid" style="margin-top:8px"><div class="secbox"><small>Club Goals Share (S${yrNow})</small><b>${gPct}</b><small class="mute">${pAllG}/${tmAllG} goals${lgGNote}</small></div><div class="secbox"><small>Club Assists Share (S${yrNow})</small><b>${aPct}</b><small class="mute">${pAllA}/${tmAllA} assists${lgANote}</small></div><div class="secbox"><small>Goal Involvement (G+A/Tm G)</small><b>${gaPct}</b><small class="mute">${pAllG+pAllA} of ${tmAllG} team goals</small></div><div class="secbox"><small>Club Goal Avg / Match</small><b>${stNow.apps?((pAllG+pAllA)/stNow.apps).toFixed(2):'0.00'}</b><small class="mute">${stNow.apps} apps in S${yrNow}</small></div></div>`})()
    +`<div class="secgrid" style="margin-top:12px">${kpis.map(([k,v])=>`<div class="secbox"><small>${k}</small><b>${v}</b></div>`).join('')}</div>`
    +`<h3>Current form (${fm>=0?'+':''}${fm.toFixed(1)})${(()=>{const sc=c&&c.seasons&&c.seasons[L.year||1];return sc&&sc.formCnt>0?` <small class="mute">(Season avg: ${(sc.formSum/sc.formCnt)>=0?'+':''}${(sc.formSum/sc.formCnt).toFixed(2)})</small>`:''})()}</h3>`
    +`<p class="mute" style="margin:0 0 6px;font-size:12.5px">Match effect: ${(fm*1.0)>=0?'+':''}${(fm*1.0).toFixed(1)} rating (${c?c.formHist.length:0} appearances this season).</p>`
    +renderFormSvg(c?c.formHist:[])
    +renderAttrsSection(p)+(()=>{const a=getPlayerAttrs(p);if(!a)return'';const isG=Array.isArray(p.p)&&p.p.includes('GK');const fin=Math.round(a.sht*.60+a.dec*.22+a.hld*.10+a.spd*.08),pace=Math.round(a.spd*.60+a.drb*.25+a.sta*.15),cre=Math.round(a.pas*.60+a.dec*.30+a.hld*.10),aer=Math.round(a.hed*.70+a.phy*.30),df=Math.round(a.def*.48+a.dec*.22+a.spd*.15+a.phy*.15),sp=Math.round(a.stp*.60+a.pas*.20+a.sht*.20),gkv=Math.round(a.gk*.74+a.dec*.16+a.phy*.10);const items=isG?[['Shot Stop',gkv],['Pass/Build',cre],['Claims',Math.round(a.gk*.65+a.phy*.35)]]:[['Finish',fin],['Pace Run',pace],['Create',cre],['Aerial',aer],['Defend',df],['Set Pc',sp]];return`<div class="row" style="gap:5px;margin-top:6px"><small class="mute"><b>2D Engine Profile:</b></small>${items.map(([l,v])=>`<span class="chip">${l}: <b>${v}</b></span>`).join('')}</div>`})()
    +`<h3>Performance per season</h3>`
    +(sRows?`<div class="wide"><table><tr><th>Season</th><th class="tm">Club(s)</th><th class="tm">League</th><th>Ovr</th><th>Age</th><th>App (Sub)</th><th>Min</th><th>Pts</th><th>MOTM</th><th>G</th><th>A</th>${showCS?'<th>CS</th><th>GA</th>':'<th>G+A/90</th>'}<th>Y/R &amp; Awards</th></tr>${sRows}</table></div>`:'<p class="mute">No season records yet.</p>')
    +(()=>{const dList=sList.filter(s=>(s.sh||0)>0||(s.pas||0)>0);if(!dList.length)return'';const tt=dList.reduce((a,s)=>{for(const k of['sh','sot','xg','pas','pasOk','drb','drbOk','cr','tck','intc','aer','aerOk','sv','blk','g','gHd','gPen','gFk'])a[k]=(a[k]||0)+(s[k]||0);return a},{});const pc=(a,b)=>b?Math.round(a/b*100)+'%':'-';const dr=dList.map(s=>`<tr><td>S${s.year}</td><td>${s.sh||0} (${pc(s.sot||0,s.sh||0)})</td><td>${(s.xg||0).toFixed(2)}</td><td>${s.sh?((s.xg||0)/s.sh).toFixed(2):'-'}</td><td>${s.sh?((s.g||0)/s.sh*100).toFixed(1)+'%':'-'}</td><td>${((s.g||0)-(s.xg||0))>=0?'+':''}${((s.g||0)-(s.xg||0)).toFixed(1)}</td><td>${pc(s.pasOk||0,s.pas||0)} <small>(${s.pas||0})</small></td><td>${pc(s.drbOk||0,s.drb||0)} <small>(${s.drb||0})</small></td><td>${(s.tck||0)+(s.intc||0)}</td><td>${pc(s.aerOk||0,s.aer||0)}</td><td>${s.sv||0}</td><td><small>${s.gHd||0}/${s.gPen||0}/${s.gFk||0}</small></td></tr>`).join('');const rS=[...dList].reverse().find(s=>(s.mins||0)>=1000)||dList[dList.length-1],rYr=rS.year,rDv=rS.div||1;const rkPool=[];if(L.career)for(const uid in L.career){const q=L.career[uid].seasons&&L.career[uid].seasons[rYr];if(!q)continue;const qM=rDv===2?(q.d2Mins||0):(q.lgMins||0);if((qM||q.mins||0)>=1000&&((q.sh||0)>0||(q.pas||0)>0))rkPool.push(q)}const rk=(fn,ok)=>{const v=fn(rS);if(!ok(rS))return'';const arr=rkPool.filter(ok).map(fn).sort((a,b)=>b-a);if(!arr.length)return'';const pos=arr.findIndex(x=>x<=v+1e-9);return pos>=0?` · <b>#${pos+1}/${arr.length}</b>`:''};const rTag=((rS.mins||0)>=1000&&rkPool.length)?` <small class="mute">(S${rYr} rank vs ${rkPool.length} w/ 1000′+)</small>`:'';const gx=tt.g-tt.xg;const _okR=q=>(q.mins||0)>=1000;const _shR=q=>_okR(q)&&(q.sh||0)>=15;const _pR=q=>_okR(q)&&(q.pas||0)>=100;const _dR=q=>_okR(q)&&(q.drb||0)>=15;const _aR=q=>_okR(q)&&(q.aer||0)>=15;return`<h3>2D Match Stats (Finishing, Passing &amp; Duels)${rTag}</h3><div class="secgrid" style="margin:6px 0"><div class="secbox"><small>Conv% · Shot Qual</small><b>${tt.sh?(tt.g/tt.sh*100).toFixed(1)+'%':'-'} <small>(${tt.sh?(tt.xg/tt.sh).toFixed(2):'-'} xG/Sh)</small></b><small class="mute">Conv${rk(q=>q.g/q.sh,_shR)} · xG/Sh${rk(q=>q.xg/q.sh,_shR)} · G-xG: ${gx>=0?'+':''}${gx.toFixed(1)}${rk(q=>q.g-q.xg,_shR)} · SOT ${pc(tt.sot,tt.sh)}</small></div><div class="secbox"><small>Passing</small><b>${pc(tt.pasOk,tt.pas)}${rk(q=>q.pasOk/q.pas,_pR)}</b><small class="mute">${tt.pasOk}/${tt.pas} · ${tt.cr} cro</small></div><div class="secbox"><small>Dribbles · Def</small><b>${pc(tt.drbOk,tt.drb)}${rk(q=>q.drbOk/q.drb,_dR)} · ${tt.tck+tt.intc} T+I</b><small class="mute">T+I${rk(q=>(q.tck||0)+(q.intc||0),_okR)} · ${tt.drb} drb · ${tt.blk} blk</small></div><div class="secbox"><small>Aerials · GK</small><b>${pc(tt.aerOk,tt.aer)}${rk(q=>q.aerOk/q.aer,_aR)} · ${tt.sv} Sv</b><small class="mute">Hd ${tt.gHd} · Pk ${tt.gPen} · FK ${tt.gFk}</small></div></div><div class="wide"><table><tr><th>S</th><th>Sh (SOT%)</th><th>xG</th><th>xG/Sh</th><th>Conv%</th><th>G-xG</th><th>Pass%</th><th>Drb%</th><th>T+I</th><th>Aer%</th><th>Sv</th><th>Hd/Pk/FK</th></tr>${dr}</table></div>`})()
    +`<h3>Transfer history</h3><div class="list" style="max-height:150px">${tList}</div>`
    +`</div>`;
  $('pdlg').showModal();
}
let gaMinSort={col:'ga90',dir:'desc'};
function drawGaMin(){
  const tblEl=$('gaMinTbl'),fltEl=$('gaMinFilter');if(!tblEl||!fltEl||!L)return;
  const yr=L.year||1,dv=L.hasD2?(L.divView||1):1,rows=[];
  for(const[ti,T]of L.teams.entries()){
    if((L._snapDivs?L._snapDivs[ti]:(T.div||1))!==dv)continue;
    for(const p of T.squad){
      const key=p._uid||p.n,st=L.career&&L.career[key]&&L.career[key].seasons[yr];
      if(!st)continue;
      const mins=dv===2?(st.d2Mins||0):(st.lgMins||0),g=dv===2?(st.d2G||0):(st.lgG||0),a=dv===2?(st.d2A||0):(st.lgA||0);
      if(!mins)continue;
      const ga=g+a;
      rows.push({n:p.n,uid:p._uid||'',t:(L._snapNames&&L._snapNames[ti])||T.name,ti,mins,g,a,ga,g90:(g/mins)*90,a90:(a/mins)*90,ga90:(ga/mins)*90,mpga:ga>0?(mins/ga):1e9});
    }
  }
  const maxM=rows.reduce((m,r)=>Math.max(m,r.mins),0);
  if((maxM<90||gaMinCut>maxM)&&gaMinCut>0)gaMinCut=0;
  const cuts=[[0,'All'],[90,'90\u2032+'],[270,'270\u2032+'],[450,'450\u2032+'],[1000,'1000\u2032+']];
  fltEl.innerHTML=cuts.map(([v,lbl])=>`<button type="button" class="chip" data-gam="${v}" aria-pressed="${gaMinCut===v}" ${v>maxM&&v>0?'disabled':''}>${lbl}</button>`).join('');
  const col=gaMinSort.col,mul=gaMinSort.dir==='asc'?1:-1;
  const list=rows.filter(r=>r.mins>=gaMinCut&&(col!=='mpga'||r.ga>0));
  list.sort((x,y)=>((x[col]-y[col])*mul)||((y.ga-x.ga)*(col==='ga'?mul:1))||(y.mins-x.mins)||x.n.localeCompare(y.n,'tr'));
  const gh=(k,lb)=>`<button type="button" class="plk" data-gasort="${k}">${lb}${col===k?(gaMinSort.dir==='asc'?' ▲':' ▼'):''}</button>`;
  tblEl.innerHTML=list.length?`<table><tr><th>#</th><th>Player</th><th class="tm">Team</th><th>${gh('mins','Min')}</th><th>${gh('g','G')}</th><th>${gh('a','A')}</th><th>${gh('ga','G+A')}</th><th>${gh('g90','G/90')}</th><th>${gh('a90','A/90')}</th><th>${gh('ga90','G+A/90')}</th><th>${gh('mpga','Min/(G+A)')}</th></tr>`
    +list.map((x,i)=>`<tr class="${x.ti===L.me?'me':''}"><td>${i+1}</td><td>${pBtn(x.n,x.uid)}</td><td class="tm">${cSwatch(L.teams[x.ti]||x.t)}${esc(x.t)}</td><td>${x.mins}′</td><td>${x.g}</td><td>${x.a}</td><td><b>${x.ga}</b></td><td>${x.g90.toFixed(2)}</td><td>${x.a90.toFixed(2)}</td><td><b>${x.ga90.toFixed(2)}</b></td><td>${x.ga>0?Math.round(x.mins/x.ga)+'′':'—'}</td></tr>`).join('')+'</table>'
    :'<p class="mute">No players matching this minute filter yet.</p>';
}
if($('gaMinTbl'))$('gaMinTbl').onclick=e=>{const b=e.target.closest('[data-gasort]');if(!b)return;const c=b.dataset.gasort;if(gaMinSort.col===c)gaMinSort.dir=gaMinSort.dir==='desc'?'asc':'desc';else gaMinSort={col:c,dir:c==='mpga'?'asc':'desc'};drawGaMin()};

const effAtPos=(p,pos,useForm=false)=>{
  if(!p)return 0;
  const fm=useForm?(p.form||0):0,fmMul=(fm>0&&p.r<=76)?(SIM.formUnderdogMul??1.15):1.0;
  const fat=useForm?(p.fatigue||0):0;
  const base=Math.max(1,p.r+fm*fmMul-fat);
  const oop=p.p.includes(pos)?1:0.75;
  const gkPen=(pos==='GK'&&!p.p.includes('GK'))?0.25:(pos!=='GK'&&p.p.every(x=>x==='GK'))?0.25:1;
  return base*oop*gkPen;
};
function bestForForm(squad,form,useForm=false,locked=null){
  const sl=parse(form),out=Array(11).fill(null),isLock=Array(11).fill(false),used=new Set(),freeSlots=[];
  for(let i=0;i<11;i++){
    const lp=locked&&locked[i];
    if(lp&&squad.includes(lp)&&!used.has(lp)){out[i]=lp;isLock[i]=true;used.add(lp)}
    else freeSlots.push(i);
  }
  const avail=squad.filter(p=>!used.has(p));
  if(!freeSlots.length||!avail.length)return out;
  // Order open slots by scarcity (GK first, then fewest natural fits)
  freeSlots.sort((a,b)=>{
    const pa=sl[a].pos,pb=sl[b].pos;
    if(pa==='GK'&&pb!=='GK')return -1;if(pb==='GK'&&pa!=='GK')return 1;
    const ca=avail.filter(p=>p.p.includes(pa)).length,cb=avail.filter(p=>p.p.includes(pb)).length;
    return ca-cb;
  });
  for(const si of freeSlots){
    const pos=sl[si].pos;
    let bestP=null,bestS=-1;
    for(const p of avail){if(used.has(p))continue;const s=effAtPos(p,pos,useForm);if(s>bestS){bestS=s;bestP=p}}
    if(bestP){out[si]=bestP;used.add(bestP)}
  }
  // 2-opt polish: bench upgrades & pairwise slot swaps (handles dual-position stars cleanly)
  for(let pass=0;pass<3;pass++){
    let ch=false;
    for(const si of freeSlots){
      const pos=sl[si].pos,cur=out[si],curS=cur?effAtPos(cur,pos,useForm):-1e9;
      let bestB=null,bestBS=curS;
      for(const p of avail){if(used.has(p))continue;const s=effAtPos(p,pos,useForm);if(s>bestBS+0.001){bestBS=s;bestB=p}}
      if(bestB){if(cur)used.delete(cur);out[si]=bestB;used.add(bestB);ch=true}
    }
    for(let a=0;a<freeSlots.length;a++){
      const i=freeSlots[a],pi=sl[i].pos;
      for(let b=a+1;b<freeSlots.length;b++){
        const j=freeSlots[b],pj=sl[j].pos,A=out[i],B=out[j];
        if(!A&&!B)continue;
        const curS=(A?effAtPos(A,pi,useForm):0)+(B?effAtPos(B,pj,useForm):0);
        const nxtS=(B?effAtPos(B,pi,useForm):0)+(A?effAtPos(A,pj,useForm):0);
        if(nxtS>curS+0.001){out[i]=B;out[j]=A;ch=true}
      }
    }
    if(!ch)break;
  }
  return out;
}
function makeLineup(t,ti,comp='league',opts={}){
  const sl=parse(t.form),ok=p=>!(p.inj>0||(comp==='cup'?p.cupSus>0:p.sus>0)||(opts.rest&&opts.rest.has(p.n)));
  const avail=t.squad.filter(ok);
  const isMe=(typeof L!=='undefined'&&L&&ti===L.me);
  const usedMan=new Set();
  const locked=isMe?sl.map((x,i)=>{
    const cur=t.xi&&t.xi[i];
    if(cur&&cur._manual&&cur.at===x.pos&&ok(cur)&&!usedMan.has(cur)){usedMan.add(cur);return cur}
    const mp=(t.xi||[]).find(p=>p&&p._manual&&p.at===x.pos&&ok(p)&&!usedMan.has(p));
    if(mp){usedMan.add(mp);return mp}
    return null;
  }):null;
  const out=bestForForm(avail,t.form,true,locked);
  return sl.map((x,i)=>{
    const p=out[i];
    if(p)return{id:ti+'-'+i,n:p.n,r:p.r,p:p.p,at:x.pos,src:p,sec:sectorOf(x.pos,t.form)};
    return{id:ti+'-'+i,n:'Youth Player',r:35,p:[x.pos],at:x.pos,src:{n:'Youth Player',r:35,p:[x.pos],at:x.pos,form:0},sec:sectorOf(x.pos,t.form)};
  });
}
/* effective rating at match time: ovr plus form*0.6 (form runs -5..+5), then the 25% cut when played out of position */
const effOf=l=>{const fm=l.src.form||0,fmMul=(fm>0&&l.src.r<=76)?(SIM.formUnderdogMul??1.15):1.0;return Math.max(1,(l.src.r+fm*fmMul-(l.src.fatigue||0))*(l.src.p.includes(l.at)?1:.75))};
/* bench depth: the top-5 bench average vs the starting XI average moves DEF/MID/ATT by 1 + diff/400 (GK untouched) */
function benchMod(t){
  const xiAvg=t.xi.reduce((s,p)=>s+p.r,0)/(t.xi.length||1);
  const bench=t.squad.filter(p=>!t.xi.some(x=>x.n===p.n)).sort((a,b)=>b.r-a.r).slice(0,5);
  const bAvg=bench.length?bench.reduce((s,p)=>s+p.r,0)/bench.length:xiAvg;
  return Math.max(0.97,Math.min(1.03,1+(bAvg-xiAvg)/500));
}
function sectors(t,home,derby,neutral,matchMom=0,crowdAdj=0){
  /* Step 2: coach multiplier = 1 + (coach_ovr - 70) / SIM.coachScale, applied on top of home advantage, bench depth, league momentum, live match momentum and formation */
  const f=FORM_MOD[t.form]||{},cm=1+(coachOvr(t.coach)-70)/SIM.coachScale,bm=benchMod(t),mm=1+(t.momentum||0)*SIM.leagueMomScale,mmm=1+(matchMom||0)*SIM.matchMomScale,o={};
  const hb=neutral?0:Math.max(0,(SIM.homeAdv+(crowdAdj||0)+(derby==='big'?3:derby==='small'?1.5:0)));
  for(const k of['GK','DEF','MID','ATT']){
    const a=t.lineup.filter(p=>p.sec===k);let v=1;
    if(a.length){
      const avg=a.reduce((x,p)=>x+effOf(p),0)/a.length;
      /* talisman attack: a single generational attacker lifts the whole attack — 70% the average, 30% the best */
      v=k==='ATT'?.7*avg+.3*Math.max(...a.map(p=>effOf(p))):avg;
    }
    if(k!=='GK'){if(home&&!neutral)v*=1+hb/100;v*=f[k]||1;v*=bm}
    v*=cm;v*=mm;v*=mmm;o[k]=v}
  return o;
}
/* flat bonus added to both attack and resistance inside the conversion ratio: a weaker team sitting deep is never
   completely helpless, so giants still drop 0-0s and 1-1s instead of converting every chance */
function leagueAvgFans(){
  if(!L||!L.teams||!L.teams.length)return 20000;
  let sum=0;for(const t of L.teams){const st=t.stadium||getStadium(L.season||leagueSeason,t.repName||t.name);sum+=st.cap*(st.basePct/100)}
  return Math.max(5000,Math.round(sum/L.teams.length));
}
function computeAttendance(h,a,comp,opts={}){
  const H=L.teams[h],A=L.teams[a],hRep=H.rep||5,aRep=A.rep||5,dk=opts.derby;
  if(opts.neutral){
    const hN=(H.stadium&&H.stadium.n)||'',aN=(A.stadium&&A.stadium.n)||'';
    const cands=NEUTRAL_FINALS.filter(v=>v.n!==hN&&v.n!==aN);
    const v=cands.length?cands[Math.floor(Math.random()*cands.length)]:NEUTRAL_FINALS[0];
    const baseF=comp==='d2po'?(0.78+((hRep+aRep)/2-2)*0.07+(dk==='big'?0.12:dk==='small'?0.06:0)):(0.58+((hRep+aRep)/2-4)*0.095+(dk==='big'?0.14:dk==='small'?0.07:0));
    const fill=clamp(baseF+(Math.random()*0.08-0.04),0,1.0);
    return{stadium:v.n,cap:v.cap,att:Math.round(v.cap*fill),avgFans:leagueAvgFans(),crowdAdj:0,neutral:true};
  }
  const st=H.stadium||getStadium(L.season||leagueSeason,H.repName||H.name);
  const base=st.cap*(st.basePct/100);
  let mult=1.0;
  if(comp==='cup'){
    const hOvr=avgXI(H),rdSz=opts.roundSize||16,hD2=(H.div||1)===2,aD1=(A.div||1)===1;
    if(hD2){
      mult+=0.30;
      if(aD1)mult+=0.35+(aRep>=7?0.30:0.12);
    }else{
      if(rdSz>=8){mult+=(hOvr>=70?-0.28:(hOvr<65?0.15:0.04))}
      else if(rdSz===4){mult+=(hOvr>=70?0.10:0.25)}
      if(aRep>=7)mult+=0.14;
    }
    if(dk==='big')mult+=0.26;else if(dk==='small')mult+=0.13;
  }else if(comp==='d2po'){
    mult=(opts.leg===2?1.85:1.65)+(dk==='big'?0.28:dk==='small'?0.14:0)+(aRep>=4?0.08:0);
  }else{
    const isD2=(H.div||1)===2;
    if(isD2)mult=0.85;
    const w=opts.week||0,ranks=opts.ranks;
    if(w===0)mult+=0.16;else if(w===1)mult+=0.08;
    if(dk==='big')mult+=0.38;else if(dk==='small')mult+=0.19;
    if(w>=10&&ranks&&ranks.has(h)&&ranks.has(a)){
      const rH=ranks.get(h),rA=ranks.get(a);
      const tightTitle=rH.pos<=3&&rA.pos<=3&&(Math.abs(rH.pts-rA.pts)<=4||(rH.leadPts-rH.pts<=6&&rH.leadPts-rA.pts<=6));
      if(tightTitle)mult+=(isD2?0.58:0.44)+(w>=36?0.16:0);
      else if(opts.topSet&&opts.topSet.has(h)&&opts.topSet.has(a))mult+=(isD2?0.38:0.30);
      else if(opts.midSet&&opts.midSet.has(h)&&opts.midSet.has(a)&&!dk&&Math.max(hRep,aRep)<7)mult-=0.10;
      if(w>=14&&!tightTitle&&(rH.pos<=2||(isD2&&rH.pos<=3)||(rH.leadPts-rH.pts<=6)))mult+=(isD2?0.24:0.22);
      if(w>=34&&!(opts.lowSet&&opts.lowSet.has(h))&&(rH.leadPts-rH.pts<=6))mult+=(isD2?0.32:0.30)+(rH.leadPts-rH.pts<=3?0.20:0);
      if(w>=42&&!(opts.lowSet&&opts.lowSet.has(h))&&(rH.leadPts-rH.pts<=4))mult+=0.25;
      if(w>=8&&rA.pos<=2&&!dk)mult+=0.20;
    }else if(w>=10&&opts.topSet){
      if(opts.topSet.has(h)&&opts.topSet.has(a))mult+=(isD2?0.38:0.30);
      else if(opts.midSet&&opts.midSet.has(h)&&opts.midSet.has(a)&&!dk&&Math.max(hRep,aRep)<7)mult-=0.10;
    }
    if(aRep>=7)mult+=0.50+(aRep-7)*0.22;
    if(hRep>=7)mult+=(hRep-6)*0.04;
    const hClinched=!!(opts.champLocked&&opts.champLocked.has(h));
    if(hClinched){
      mult-=(dk==='big'?0.08:aRep>=8?0.12:0.38);
    }else if(opts.lowSet&&opts.lowSet.has(h)){
      mult-=(dk==='big'?0.06:aRep>=8?0.12:0.34);
    }
  }
  mult*=(0.96+Math.random()*0.08);
  const att=Math.round(clamp(base*mult,0,st.cap));
  const avgF=leagueAvgFans();
  const cScale=SIM.crowdHomeScale??3.0;
  const crowdAdj=cScale?+((clamp((att-avgF)/Math.max(5000,avgF),-1,1)*cScale).toFixed(2)):0;
  return{stadium:st.n,cap:st.cap,att,avgFans:avgF,crowdAdj,neutral:false};
}
function matchStats(h,a,pen,derby,neutral,matchMom,paceMul=1,crowdAdj=0,styles=null){
  /* pen: optional per-team sector multipliers from red cards and injuries, applied after every other modifier */
  const df=SIM.defFloor??10;
  const sh=sectors(L.teams[h],true,derby,neutral,matchMom?matchMom[0]:0,crowdAdj),sa=sectors(L.teams[a],false,derby,neutral,matchMom?matchMom[1]:0,0);
  if(styles)for(const[i,tm]of[[0,sh],[1,sa]]){const st=PLAY_STYLES[styles[i]]||PLAY_STYLES.balanced;tm.ATT*=st.ATT;tm.MID*=st.MID;tm.DEF*=st.DEF;if(st.GK)tm.GK*=st.GK}
  if(pen)for(const[i,tm]of[[0,sh],[1,sa]])for(const k in pen[i]||{})tm[k]*=pen[i][k];
  const stPace=styles?(((PLAY_STYLES[styles[0]]||PLAY_STYLES.balanced).pace+(PLAY_STYLES[styles[1]]||PLAY_STYLES.balanced).pace)/2):1;
  const ph=sh.MID**SIM.midExp,pa=sa.MID**SIM.midExp,share=ph/(ph+pa),totCh=SIM.chances*paceMul*stPace,chances=[totCh*share,totCh*(1-share)];
  const lam=(x,y)=>SIM.xgFactor*((x.ATT+df)/(SIM.defGkBlend*y.DEF+(1-SIM.defGkBlend)*y.GK+df))**SIM.xgExp;
  return{share:[share,1-share],chances,xg:[chances[0]*lam(sh,sa),chances[1]*lam(sa,sh)],sec:[sh,sa]};
}
function poisson(l){const e=Math.exp(-l);let k=0,p=1;do{k++;p*=Math.random()}while(p>e);return k-1}
function pick(a,w){let r=Math.random()*a.reduce((s,x)=>s+w(x),0);for(const x of a){r-=w(x);if(r<=0)return x}return a[a.length-1]}
/* booking weights: defenders get carded far more than attackers; dismissals use the same curve */
const CARD_W={DC:4,DM:3.5,DL:2.5,DR:2.5,WBL:2.5,WBR:2.5,ML:1.5,MC:1.5,MR:1.5,AMC:.5,AML:.5,AMR:.5,ST:.5,GK:.1};
const injDur=(isFatigue=false)=>{
  const r=Math.random();
  if(isFatigue)return r<.46?1:r<.76?(2+Math.floor(Math.random()*2)):r<.90?(4+Math.floor(Math.random()*5)):(10+Math.floor(Math.random()*21));
  return r<.50?1:r<.75?(2+Math.floor(Math.random()*3)):r<.89?(5+Math.floor(Math.random()*5)):(11+Math.floor(Math.random()*22));
};
function updateMatchStrain(h,a,r,isCup=false){
  if(!L||!r||!r.played)return;
  for(const[side,ti]of[[0,h],[1,a]]){
    const T=L.teams[ti],pl=r.played[side];if(!T||!pl)continue;
    const minMap=new Map();
    for(const ent of(pl.entries||[]))if(ent.src&&ent.src.n!=='Youth Player')minMap.set(ent.src,(minMap.get(ent.src)||0)+ent.mins);
    for(const p of T.squad){
      const m=minMap.get(p)||0;
      if(m>0)p.strain=Math.round(clamp((p.strain||0)*(isCup?0.94:0.72)+(m/90)*17,0,100));
      else if(!isCup)p.strain=Math.round(clamp((p.strain||0)*0.60,0,100));
    }
  }
}

function computeMatchRatings(pl,g,stats,ev,endMin,penSO=null){
  const oppXgArr=[stats.xg[1],stats.xg[0]],myXgArr=[stats.xg[0],stats.xg[1]];
  const shareArr=[stats.share[0],stats.share[1]],secArr=stats.sec;
  const allEntries=[];
  for(const P of pl){
    const side=P.side,opp=1-side,gs=g[side],gc=g[opp],sideStr=side?'away':'home';
    const myXg=myXgArr[side],oppXg=oppXgArr[side],myShare=shareArr[side];
    const mySec=secArr[side],oppSec=secArr[opp];
    const byId=new Map();for(const ent of P.entries)byId.set(ent.id,ent);
    const evMap=new Map();
    const getE=id=>{const ent=byId.get(id);if(!ent)return null;let x=evMap.get(ent);if(!x){x={g:0,a:0,yc:0,rc:0};evMap.set(ent,x)}return x};
    for(const e of ev){
      if(e.team!==sideStr)continue;
      if(!e.type){if(e.scorer_id){const x=getE(e.scorer_id);if(x)x.g++}if(e.assister_id){const x=getE(e.assister_id);if(x)x.a++}}
      else if(e.type==='yellow'){const x=getE(e.player_id);if(x)x.yc++}
      else if(e.type==='red_card'||e.type==='second_yellow'){const x=getE(e.player_id);if(x)x.rc++}
    }
    const myPow=(mySec.GK+mySec.DEF+mySec.MID+mySec.ATT)/4,oppPow=(oppSec.GK+oppSec.DEF+oppSec.MID+oppSec.ATT)/4;
    const underdog=oppPow-myPow>4,fav=myPow-oppPow>4;
    const capPts=raw=>+(raw<=9.0?Math.max(1,raw):Math.min(10,9.0+(raw-9.0)*0.35)).toFixed(1);
    for(const ent of P.entries){
      const st=evMap.get(ent)||{g:0,a:0,yc:0,rc:0};
      const mf=Math.min(1,ent.mins/60);
      const ovr=(ent.src&&ent.src.r)?ent.src.r:55;
      const ovrAdj=(ent.sec==='GK'?Math.max(-0.70,Math.min(0.95,(ovr-65)*(SIM.gkPtsOvr??0.035))):Math.max(-0.55,Math.min(0.75,(ovr-65)*(SIM.outfieldPtsOvr??0.020))))*mf;
      let pts=5.6+ovrAdj;
      if(gs>gc)pts+=(0.75+(underdog?0.06:0)+Math.min(0.35,(gs-gc-1)*0.12))*mf;
      else if(gs<gc)pts-=(0.65+(fav?0.075:0)+Math.min(0.40,(gc-gs-1)*0.12))*mf;
      else pts+=(underdog?0.06:fav?-0.075:0)*mf;
      if(ent.sec==='GK'){
        const savedXg=oppXg-gc;
        pts+=savedXg>=0?Math.min(1.35,savedXg*0.62):Math.max(-1.45,savedXg*0.65);
        if(gc===0)pts+=(0.60+(oppXg>=1.8?0.12:0))*mf;
        else if(gc>=3)pts-=Math.min(1.1,0.30*(gc-2))*mf;
        pts+=st.g*1.8+st.a*1.2;
      }else if(ent.sec==='DEF'){
        pts+=Math.max(-0.55,Math.min(0.55,(1.15-oppXg)*0.50))*mf;
        if(gc===0)pts+=0.55*mf;
        else if(gc>=2)pts-=Math.min(1.1,0.30*(gc-1))*mf;
        for(let i=0;i<st.g;i++)pts+=i===0?1.55:1.30;
        pts+=st.a*1.15;
      }else if(ent.sec==='MID'){
        pts+=Math.max(-0.50,Math.min(0.65,(myShare-0.5)*2.5))*mf;
        pts+=Math.max(-0.45,Math.min(0.55,(myXg-1.2)*0.28+(1.2-oppXg)*0.18))*mf;
        for(let i=0;i<st.g;i++)pts+=i===0?1.50:i===1?1.30:1.00;
        for(let i=0;i<st.a;i++)pts+=i===0?1.25:i===1?1.05:0.75;
      }else{
        pts+=Math.max(-0.45,Math.min(0.65,(myXg-1.1)*0.35))*mf;
        for(let i=0;i<st.g;i++)pts+=i===0?1.55:i===1?1.35:i===2?1.05:0.70;
        for(let i=0;i<st.a;i++)pts+=i===0?1.20:i===1?1.00:0.70;
        if(st.g===0&&st.a===0&&ent.mins>=60)pts-=(gs===0&&myXg>=1.6?0.75:0.45);
      }
      pts-=st.yc*0.3+st.rc*1.5;
      ent._rawPts=pts;
      ent.pts=capPts(pts);
      allEntries.push({side,ent,g:st.g,a:st.a,win:gs>gc});
    }
  }
  if(g[0]!==g[1]){
    const winSide=g[0]>g[1]?0:1;
    const winPool=allEntries.filter(x=>x.side===winSide&&x.ent.src&&x.ent.src.n!=='Youth Player');
    const wp=winPool.length?winPool:allEntries.filter(x=>x.side===winSide);
    if(wp.length){
      wp.sort((x,y)=>y.ent.pts-x.ent.pts||(y.g+y.a)-(x.g+x.a)||y.ent.mins-x.ent.mins);
      const _r0=(wp[0].ent._rawPts||wp[0].ent.pts)+0.35;wp[0].ent.pts=+(_r0<=9.0?Math.max(1,_r0):Math.min(10,9.0+(_r0-9.0)*0.35)).toFixed(1);
    }
  }
  if(penSO&&penSO[0]!==penSO[1]){
    const penSide=penSO[0]>penSO[1]?0:1;
    for(const xg of allEntries.filter(x=>x.side===penSide&&x.ent.at==='GK')){
      const _rg=(xg.ent._rawPts||xg.ent.pts)+0.65;
      xg.ent._rawPts=_rg;
      xg.ent.pts=+(_rg<=9.0?Math.max(1,_rg):Math.min(10,9.0+(_rg-9.0)*0.35)).toFixed(1);
    }
  }
  const cand=allEntries.filter(x=>x.ent.src&&x.ent.src.n!=='Youth Player');
  const poolM=cand.length?cand:allEntries;
  poolM.sort((x,y)=>y.ent.pts-x.ent.pts||(y.g+y.a)-(x.g+x.a)||(y.win?1:0)-(x.win?1:0)||y.ent.mins-x.ent.mins);
  const top=poolM[0];
  return top?{side:top.side,name:top.ent.src?top.ent.src.n:'Youth Player',uid:top.ent.src?top.ent.src._uid:'',at:top.ent.at,pts:top.ent.pts}:null;
}

const h2hPairKey=(a,b)=>a<b?a+'-'+b:b+'-'+a;
function ensureH2HIndex(){
  if(!L||!Array.isArray(L.h2h))return null;
  if(L._h2hIdx&&L._h2hIdxLen===L.h2h.length)return L._h2hIdx;
  const idx={};
  for(const m of L.h2h){const k=h2hPairKey(m.h,m.a);(idx[k]||(idx[k]=[])).push(m)}
  L._h2hIdx=idx;L._h2hIdxLen=L.h2h.length;
  return idx;
}
function getH2HInfo(h,a,maxSeq){
  if(!L||!Array.isArray(L.h2h))return{matches:[],cursed:null,streak:0,curseType:null};
  const idx=ensureH2HIndex(),bucket=(idx&&idx[h2hPairKey(h,a)])||[];
  const matches=maxSeq===undefined?bucket:bucket.filter(m=>m.seq<maxSeq);
  let lossH=0,lossA=0,unbH=0,unbA=0;
  for(const m of matches){
    if(m.winner===h){
      lossA++;lossH=0;unbH++;unbA=0;
    }else if(m.winner===a){
      lossH++;lossA=0;unbA++;unbH=0;
    }else{
      lossH=0;lossA=0;unbH++;unbA++;
    }
  }
  let cursed=null,streak=0,curseType=null;
  if(lossA>=10||unbH>=20){
    cursed=a;
    curseType=lossA>=10&&unbH>=20?'both':lossA>=10?'loss':'unbeaten';
    streak=unbH>=20&&!(lossA>=10)?unbH:Math.max(lossA,unbH>=20?unbH:0);
  }else if(lossH>=10||unbA>=20){
    cursed=h;
    curseType=lossH>=10&&unbA>=20?'both':lossH>=10?'loss':'unbeaten';
    streak=unbA>=20&&!(lossH>=10)?unbA:Math.max(lossH,unbA>=20?unbA:0);
  }
  return{matches,cursed,streak,curseType};
}
function recordH2H(h,a,g,comp,label,et,penSO,mid){
  if(!L)return;
  L.h2h=L.h2h||[];
  const seq=L.h2hSeq||0;
  L.h2hSeq=seq+1;
  const winner=g[0]>g[1]?h:g[1]>g[0]?a:(penSO?(penSO[0]>penSO[1]?h:a):null);
  const rec={seq,id:mid,year:L.year||1,season:L.season||leagueSeason,comp,label,h,a,g:[...g],et:!!et,penSO:penSO?[...penSO]:null,winner};
  L.h2h.push(rec);
  if(L._h2hIdx&&L._h2hIdxLen===L.h2h.length-1){const k=h2hPairKey(h,a);(L._h2hIdx[k]||(L._h2hIdx[k]=[])).push(rec);L._h2hIdxLen=L.h2h.length}
}
function chooseStyle(fav,diff,ovrDiff,downMan,b){
  const f=fav||'balanced';
  if(downMan)return(b>=14&&diff<0)?{style:'attacking',why:'Down a man, late push for equalizer'}:{style:'defensive',why:'Down a man, protecting shape'};
  if(b>=12&&diff<=-2)return{style:'attacking',why:`Trailing by ${Math.abs(diff)}, chasing match`};
  if(b>=12&&diff===-1)return Math.random()<(f==='attacking'?0.90:0.70)?{style:'attacking',why:'Chasing equalizer'}:{style:f,why:'Sticking with preferred style'};
  if(b>=14&&diff===1){if(f==='possessive'&&Math.random()<0.45)return{style:'possessive',why:'Keeping the ball to protect 1-goal lead'};return Math.random()<(f==='defensive'?0.90:0.65)?{style:'defensive',why:'Protecting 1-goal lead'}:{style:f,why:'Preferred style'}}
  if(b>=12&&diff>=2)return f==='attacking'?(Math.random()<0.55?{style:'possessive',why:'Comfortable lead, controlling tempo'}:{style:'balanced',why:'Comfortable lead, easing off'}):(Math.random()<0.55?{style:'possessive',why:'Comfortable lead, controlling tempo'}:{style:f,why:'Preferred style'});
  if(b>=6&&diff===0&&ovrDiff<-5&&Math.random()<0.55)return{style:'defensive',why:'Underdog playing cautiously'};
  if(b>=12&&diff===0&&ovrDiff>4&&Math.random()<0.45)return{style:'attacking',why:'Stronger side pushing for winner'};
  return{style:f,why:'Returning to preferred style'};
}
function simulate(h,a,derby,opts={}){const comp=opts.comp||'league',neutral=!!opts.neutral,isOut=p=>p.inj>0||(comp==='cup'?p.cupSus>0:p.sus>0);
  const ev=[];
  const injP=derby==='big'?.27:derby==='small'?.23:.20;
  const yel2Mult=derby==='big'?.42:derby==='small'?.34:.28;
  const dmMult=derby==='big'?1.35:derby==='small'?1.15:1.0;
  const cursedSide=(opts.curse&&opts.curse.cursed!==null&&opts.curse.cursed!==undefined)?(opts.curse.cursed===h?0:opts.curse.cursed===a?1:-1):-1;
  const fouls=[0,0],_nShare=matchStats(h,a,null,null,true,null,1,0).share;
  const pl=[0,1].map(side=>{
    const ti=side?a:h,T=L.teams[ti],lu=T.lineup,subs=[],st0=styleOf(T.coach);
    const injMin=Math.random()<injP?(5+Math.floor(Math.random()*81)):null;
    const subMins=[...Array(4)].map(()=>58+Math.floor(Math.random()*25)).sort((x,y)=>x-y);
    const restSet=opts.rest&&opts.rest[side];
    const benchP=T.squad.filter(p=>!isOut(p)&&!(restSet&&restSet.has(p.n))&&!lu.some(l=>l.src===p)&&!p.p.every(x=>x==='GK'));
    const baseOvr=lu.reduce((s,l)=>s+l.r,0)/(lu.length||1);
    const offs=[];
    const act=m=>[...lu.filter(l=>!offs.some(o=>o.id===l.id&&o.minute<=m)&&!subs.some(q=>q.out===l&&q.minute<=m)),
      ...subs.filter(q=>q.minute<=m&&!offs.some(o=>o.id===q.eid&&o.minute<=m)).map(q=>({id:q.eid,n:q.in.n,r:q.in.r,at:q.at,sec:q.sec,src:q.in,fresh:true}))];
    return{side,ti,T,lu,startStyle:st0,style:st0,favStyle:st0,baseOvr,red:null,injMin,inj:null,injRatio:1,subs,subMins,benchP,cards:[],offs,act,pen:{}};
  });
  const crowdAdj=opts.crowdAdj||0;
  const sBase=matchStats(h,a,null,derby,neutral,null,1,crowdAdj);
  const FORM_PACE={'5-3-2':0.93,'4-1-4-1':0.96,'4-2-3-1':0.99,'4-4-2':1.00,'4-4-2 diamond':1.01,'3-5-2':1.01,'4-3-3':1.03,'3-4-3':1.05,'4-2-4':1.07};
  const basePace=((FORM_PACE[L.teams[h].form]||1)+(FORM_PACE[L.teams[a].form]||1))/2*(derby==='big'?1.07:derby==='small'?1.03:1.0)*(0.91+Math.random()*0.18);
  const g=[0,0],mm=[0,0],lastCon=[-99,-99],timeline=[];
  const sumShare=[0,0],sumCh=[0,0],sumXg=[0,0],sumSec=[{GK:0,DEF:0,MID:0,ATT:0},{GK:0,DEF:0,MID:0,ATT:0}];
  const wgt=(W,e,act)=>{
    let pw=W===SCORE_W?scoreWeightOf(e.at):assistWeightOf(e.at);
    if(W===SCORE_W&&e.at==='ST'&&act){
      const sts=act.filter(x=>x.at==='ST');
      if(sts.length>=2){
        const maxEff=Math.max(...sts.map(effOf));
        pw=(SIM.swST*0.80)*(effOf(e)/Math.max(1,maxEff))**3.0;
      }
    }
    return pw*effOf(e)**(SIM.scorerOvrExp??2.4)*(e.fresh?(SIM.freshSubBoost??1.15):1);
  };
  const clampM=x=>Math.max(-10,Math.min(10,x));
  const penFor=(P,mStart,mEnd)=>{
    const p={};
    for(const o of P.offs){
      if(o.injReplaced||o.minute>mEnd)continue;
      const frac=o.minute<=mStart?1:(mEnd-o.minute+1)/5,f=1-.20*frac;
      for(const k of['DEF','MID','ATT'])p[k]=(p[k]||1)*f;
    }
    if(P.inj&&P.inj.inP&&P.inj.minute<=mEnd){
      const frac=P.inj.minute<=mStart?1:(mEnd-P.inj.minute+1)/5;
      p[P.inj.l.sec]=(p[P.inj.l.sec]||1)*((1-frac)+frac*P.injRatio);
    }
    return p;
  };
  const onGoal=(side,m)=>{
    const opp=1-side,wasBehind=g[side]<g[opp],newDiff=(g[side]+1)-g[opp];
    g[side]++;
    let boost=2.4;
    if(m-lastCon[side]<=20&&(lastCon[side]<=35||wasBehind))boost+=2.0;
    if(m>=46&&m<=58)boost+=wasBehind?2.3:1.0;
    if(newDiff===0||(wasBehind&&newDiff>=0))boost+=0.8;
    else if(wasBehind&&newDiff<0)boost+=0.6;
    if(newDiff>=3)boost=0;
    const cBoost=cursedSide>=0?(side===cursedSide?1.5:1.15):1.0;
    const cHit=cursedSide>=0?(side===cursedSide?1.25:0.85):1.0;
    mm[side]=clampM(mm[side]+boost*dmMult*cBoost);
    let hit=(opp===0&&!neutral)?-1.2:-2.0;
    if(wasBehind&&m>=46&&m<=58)hit-=0.5;
    if(g[opp]-g[side]>=2)hit*=0.50;
    if(newDiff>=3)hit*=0.35;
    mm[opp]=clampM(mm[opp]+hit*dmMult*cHit);
    lastCon[opp]=m;
  };
  const runBlock=(b,isET)=>{
    const mStart=b*5+1,mEnd=(b+1)*5;
    if(!isET){
      for(const P of pl){
        const opp=1-P.side,qEv=[];
        if(P.injMin!==null&&P.injMin>=mStart&&P.injMin<=mEnd)qEv.push({t:'inj',m:P.injMin});
        for(const sm of P.subMins)if(sm>=mStart&&sm<=mEnd)qEv.push({t:'sub',m:sm});
        const fBase=(SIM.foulBase??24.5)/18,stObj=PLAY_STYLES[P.style]||PLAY_STYLES.balanced;
        const fShare=0.32+0.36*(1-_nShare[P.side])+(P.side===1?0.025:-0.025),derbyF=derby==='big'?1.28:derby==='small'?1.14:1.0;
        const stateF=(mEnd>=75&&g[P.side]<g[opp])?1.22:(mEnd>=75&&g[P.side]-g[opp]===1)?1.16:1.0;
        const curseF=cursedSide>=0?1.15:1.0;
        const bf=poisson(fBase*fShare*stObj.foul*derbyF*stateF*curseF);
        fouls[P.side]+=bf;
        const yRate=((SIM.foulYellowRate??16.5)/100)*(derby==='big'?1.18:derby==='small'?1.08:1.0)*(mEnd>=75&&g[P.side]-g[opp]===1?1.15:1.0);
        const rRate=((SIM.foulRedRate??0.18)/100)*(derby==='big'?1.8:derby==='small'?1.3:1.0)*(cursedSide>=0?1.2:1.0);
        for(let fi=0;fi<bf;fi++){const fm=mStart+Math.floor(Math.random()*5);if(Math.random()<rRate)qEv.push({t:'red',m:fm});else if(Math.random()<yRate)qEv.push({t:'yel',m:fm})}
        qEv.sort((x,y)=>x.m-y.m);
        for(const item of qEv){
          if(item.t==='red'&&!P.red){
            const cand=P.act(item.m);if(!cand.length)continue;
            const l=pick(cand,e=>CARD_W[e.at]||.5);
            P.red={l,minute:item.m};P.offs.push({id:l.id,minute:item.m});
            const cRedOpp=cursedSide===opp?1.5:(cursedSide>=0?1.25:1);
            const cRedSide=cursedSide>=0?1.25:1;
            mm[P.side]=clampM(mm[P.side]-2.5*dmMult*cRedSide);mm[opp]=clampM(mm[opp]+1.5*dmMult*cRedOpp);
          }else if(item.t==='inj'){
            const cand=P.act(item.m);if(!cand.length)continue;
            const v=pick(cand,e=>CARD_W[e.at]||.5);
            const rSet=opts.rest&&opts.rest[P.side];
            const pool=P.T.squad.filter(p=>!isOut(p)&&!(rSet&&rSet.has(p.n))&&!P.lu.some(l=>l.src===p)&&!P.subs.some(q=>q.in===p)&&(v.at==='GK'||!p.p.every(x=>x==='GK')));
            const fit=pool.filter(p=>p.p.some(x=>sectorOf(x,P.T.form)===v.sec)).sort((x,y)=>y.r-x.r);
            const found=P.subs.length<4?(fit[0]||pool.sort((x,y)=>y.r-x.r)[0]||null):null;
            const inP=found||(v.at==='GK'&&P.subs.length<4?{n:'Youth Player',r:35,p:['GK']}:null);
            P.inj={l:v,minute:item.m,dur:injDur(),inP};
            if(inP){
              const bi=P.benchP.indexOf(inP);if(bi>=0)P.benchP.splice(bi,1);
              const mates=P.lu.filter(l=>l.sec===v.sec),n=mates.length||1;
              const oldA=mates.reduce((s,l)=>s+effOf(l),0)/n;
              const inR=Math.max(1,(inP.r+(inP.form||0)*.6-(inP.fatigue||0))*(inP.p.includes(v.at)?1:.75));
              P.injRatio=Math.max(.5,(oldA*n-effOf(v)+inR)/(n*oldA));
              P.offs.push({id:v.id,minute:item.m,injReplaced:true});
              P.subs.push({in:inP,out:v,minute:item.m,eid:P.ti+'-inj',at:v.at,sec:v.sec,forced:true});
            }else{
              P.offs.push({id:v.id,minute:item.m});
              mm[P.side]=clampM(mm[P.side]-1.5);mm[opp]=clampM(mm[opp]+1.0);
            }
          }else if(item.t==='sub'){
            if(P.subs.length>=4||!P.benchP.length)continue;
            const lead=g[P.side]-g[opp],chasing=lead<0,isLow=!!(opts.lowStakes&&opts.lowStakes[P.side]);
            const priorDiff=opts.prior?(P.side===0?opts.prior[0]-opts.prior[1]:opts.prior[1]-opts.prior[0]):0;
            const aggLead=lead+priorDiff,isFinalLike=neutral||comp==='d2po';
            const cupSafe=comp==='cup'&&!isFinalLike&&(opts.prior?(lead>=1&&aggLead>=3):lead>=2);
            const restMode=(!isFinalLike&&(lead>=3||cupSafe||(lead>=2&&mEnd>=74)))||(isFinalLike&&lead>=4&&mEnd>=76);
            const youthMode=(isLow&&lead>=0)||(!isFinalLike&&(lead>=3&&(comp!=='cup'||aggLead>=3)))||(isFinalLike&&lead>=4&&mEnd>=76);
            const wSub=p=>{
              let w=p.p.some(x=>ATT_POS.includes(x))?(chasing?8:1):1;
              if(youthMode){
                const ag=p.age||25,gap=P.baseOvr-p.r;
                if(p.wonderkid)w*=18;
                else if(p.academy||p.isAcademy)w*=6;
                if(ag<=19)w*=8;else if(ag<=22)w*=4.5;else if(ag<=24)w*=2;
                if(lead>=3&&ag>=28)w*=0.25;
                if(!isLow&&lead<4){if(gap>=22)w*=0.04;else if(gap>=15)w*=0.25}
              }else{
                w*=Math.pow(Math.max(1,p.r-25),2.8)/1000;
                if(restMode&&(p.age||25)>=28)w*=0.35;
                if(P.baseOvr-p.r>=20)w*=0.03;
              }
              return Math.max(0.02,w);
            };
            const inP=pick(P.benchP,wSub);
            const outfield=P.act(item.m).filter(l=>l.at!=='GK'&&!l.fresh);
            const secs=new Set(inP.p.map(x=>sectorOf(x,P.T.form)));
            const same=outfield.filter(l=>secs.has(l.sec)),pool=same.length?same:outfield;
            if(!pool.length)continue;
            P.benchP.splice(P.benchP.indexOf(inP),1);
            let outRef;
            if(restMode||youthMode){
              const restPool=pool.slice().sort((x,y)=>(y.r+(y.at==='ST'?3:0))-(x.r+(x.at==='ST'?3:0)));
              outRef=restPool[0];
            }else{
              outRef=pick(pool,l=>{
                const ycHit=P.cards.some(c=>c.id===l.id)?1.6:1;
                const oopHit=!l.src.p.includes(l.at)?1.4:1;
                const starKeep=chasing&&l.r>=P.baseOvr+2?0.25:(chasing&&ATT_POS.includes(l.at)?0.4:1);
                return Math.max(0.1,(95-l.r)/20)*ycHit*oopHit*starKeep;
              });
            }
            const out=P.lu.find(l=>l.id===outRef.id)||outRef;
            const sn=P.subs.filter(q=>!q.forced).length;
            P.subs.push({in:inP,out,minute:item.m,eid:P.ti+'-sub'+sn,at:out.at,sec:out.sec});
            mm[P.side]=clampM(mm[P.side]+0.4);
          }else if(item.t==='yel'){
            const cand=P.act(item.m);if(!cand.length)continue;
            const p=pick(cand,e=>(CARD_W[e.at]||.5)*(P.cards.some(c=>c.id===e.id)?yel2Mult:1)),prev=P.cards.find(c=>c.id===p.id);
            if(prev){
              prev.second=item.m;P.offs.push({id:p.id,minute:item.m});
              const cRedOpp=cursedSide===opp?1.5:(cursedSide>=0?1.25:1);
              const cRedSide=cursedSide>=0?1.25:1;
              mm[P.side]=clampM(mm[P.side]-2.5*dmMult*cRedSide);mm[opp]=clampM(mm[opp]+1.5*dmMult*cRedOpp);
            }else{
              P.cards.push({id:p.id,n:p.n,src:p.src,minute:item.m});
              if(cursedSide>=0){
                if(opp===cursedSide){mm[opp]=clampM(mm[opp]+0.45*dmMult);mm[P.side]=clampM(mm[P.side]-0.2*dmMult)}
                else{mm[P.side]=clampM(mm[P.side]-0.25*dmMult);mm[opp]=clampM(mm[opp]+0.25*dmMult)}
              }
            }
          }
        }
      }
    }
    const penB=[penFor(pl[0],mStart,mEnd),penFor(pl[1],mStart,mEnd)];
    const gdLead=Math.abs(g[0]-g[1]);
    if(gdLead>=3){const ldr=g[0]>g[1]?0:1;penB[ldr].ATT=(penB[ldr].ATT||1)*(gdLead>=5?0.76:gdLead===4?0.83:0.90);mm[ldr]*=0.80}
    const dynStr=SIM.dynamicShots??1;
    let blockPace=1;
    if(dynStr>0){
      const gdAbs=Math.abs(g[0]-g[1]);
      const actMom=(Math.abs(mm[0])+Math.abs(mm[1]))/20;
      const recGoal=(mEnd-lastCon[0]<=15||mEnd-lastCon[1]<=15)?0.07:0;
      const gapMod=gdAbs>=4?-0.16:gdAbs===3?-0.09:(mEnd>=65&&gdAbs<=1)?0.10:(g[0]===0&&g[1]===0&&mEnd<=55)?-0.05:0;
      const rawPace=basePace*(1+actMom*0.14+recGoal+gapMod);
      blockPace=Math.max(0.60,Math.min(1.55,1+(rawPace-1)*dynStr));
    }
    if(!isET&&(b===6||b===9||b===12||b===15)){
      for(const P of pl){
        const opp=1-P.side,dm=P.offs.some(o=>!o.injReplaced);
        const pDiff=opts.prior?(P.side===0?opts.prior[0]-opts.prior[1]:opts.prior[1]-opts.prior[0]):0;
        const nx=chooseStyle(P.favStyle,(g[P.side]-g[opp])+pDiff,P.baseOvr-pl[opp].baseOvr,dm,b);
        if(nx.style!==P.style){ev.push({type:'style',team:P.side?'away':'home',minute:mStart,from:P.style,to:nx.style,coach:P.T.coach.n,why:nx.why});P.style=nx.style}
      }
    }
    const sB=matchStats(h,a,penB,derby,neutral,mm,blockPace,crowdAdj,[pl[0].style,pl[1].style]);
    if(!isET){
      for(const sIdx of[0,1]){
        sumShare[sIdx]+=sB.share[sIdx];sumCh[sIdx]+=sB.chances[sIdx]/18;sumXg[sIdx]+=sB.xg[sIdx]/18;
        for(const k of['GK','DEF','MID','ATT'])sumSec[sIdx][k]+=sB.sec[sIdx][k];
      }
    }
    const bg=[poisson(sB.xg[0]/18),poisson(sB.xg[1]/18)],blockGoals=[];
    for(const P of pl)for(let i=0;i<bg[P.side];i++)blockGoals.push({P,m:mStart+Math.floor(Math.random()*5)});
    blockGoals.sort((x,y)=>x.m-y.m);
    for(const bgItem of blockGoals){
      const P=bgItem.P,m=bgItem.m,act=P.act(isET?90:m);
      if(!act.length)continue;
      const sc=pick(act,e=>wgt(SCORE_W,e,act));
      const cands=act.filter(p=>p!==sc);
      const as=cands.length&&Math.random()<SIM.assistChance/100?pick(cands,e=>wgt(ASSIST_W,e,act)):null;
      ev.push({team:P.side?'away':'home',minute:m,...(isET?{et:true}:{}),scorer_id:sc.id,scorer_name:sc.n,assister_id:as?as.id:null,assister_name:as?as.n:null});
      onGoal(P.side,m);
    }
    mm[0]*=0.87;mm[1]*=0.87;
    if(!neutral){
      if(g[0]<g[1])mm[0]+=0.30;
      else if(g[0]===g[1])mm[0]+=(g[0]===0&&g[1]===0?0.16:0.10);
      else if(blockGoals.length===0)mm[0]+=0.05;
      if(!isET&&mEnd>=46&&mEnd<=60&&g[0]<=g[1])mm[0]+=0.15;
    }
    if(!isET&&mEnd>=76&&Math.abs(g[0]-g[1])===1){
      if(g[0]<g[1]){mm[0]+=0.25;mm[1]-=0.10}else{mm[1]+=0.25;mm[0]-=0.10}
    }
    if(cursedSide>=0&&g[cursedSide]<=g[1-cursedSide])mm[cursedSide]+=0.2;
    mm[0]=clampM(mm[0]);mm[1]=clampM(mm[1]);
    timeline.push({min:mEnd,mm0:+mm[0].toFixed(2),mm1:+mm[1].toFixed(2),g0:g[0],g1:g[1]});
  };
  for(let b=0;b<18;b++)runBlock(b,false);
  const s={share:[sumShare[0]/18,sumShare[1]/18],chances:sumCh,xg:sumXg,sec:[{},{}]};
  for(const i of[0,1])for(const k of['GK','DEF','MID','ATT'])s.sec[i][k]=sumSec[i][k]/18;
  for(const P of pl){
    const p={};
    for(const o of P.offs){if(o.injReplaced)continue;const f=1-.28*((90-o.minute)/90);for(const k of['DEF','MID','ATT'])p[k]=(p[k]||1)*f}
    if(P.inj&&P.inj.inP){const t=P.inj.minute/90;p[P.inj.l.sec]=(p[P.inj.l.sec]||1)*(t+(1-t)*P.injRatio)}
    P.pen=p;
  }
  for(const P of pl){
    const nm=P.side?'away':'home';
    if(P.inj)ev.push({type:'injury',team:nm,minute:P.inj.minute,player:P.inj.l.n,player_id:P.inj.l.id,dur:P.inj.dur,player_in:P.inj.inP?P.inj.inP.n:null});
    for(const q of P.subs)ev.push({type:'sub',forced:!!q.forced,team:nm,minute:q.minute,player_in:q.in.n,player_out:q.out.n,in_id:q.eid,in_src:q.in,in_at:q.at,in_sec:q.sec,out_id:q.out.id,out_at:q.out.at});
    if(P.red)ev.push({type:'red_card',team:nm,minute:P.red.minute,player:P.red.l.n,player_id:P.red.l.id});
    for(const c of P.cards){
      ev.push({type:'yellow',team:nm,minute:c.minute,player:c.n,player_id:c.id});
      if(c.second)ev.push({type:'second_yellow',team:nm,minute:c.second,player:c.n,player_id:c.id});
    }
  }
  let et=false,penSO=null;
  if(opts.needWinner){
    const prior=opts.prior||[0,0];
    if(prior[0]+g[0]===prior[1]+g[1]){
      et=true;mm[0]*=0.6;mm[1]*=0.6;
      for(let b=18;b<24;b++)runBlock(b,true);
      if(prior[0]+g[0]===prior[1]+g[1]){
        const penProb=(atkSide,defSide)=>{
          const atkAct=pl[atkSide].act(120),defAct=pl[defSide].act(120);
          const takers=atkAct.filter(e=>e.at!=='GK').sort((x,y)=>effOf(y)-effOf(x)).slice(0,5);
          const takerAvg=takers.length?takers.reduce((s,e)=>s+effOf(e),0)/takers.length:65;
          const gk=defAct.find(e=>e.at==='GK')||defAct[0];
          const gkEff=gk?effOf(gk):60;
          return Math.max(0.55,Math.min(0.90,0.76+(takerAvg-65)*0.0028-(gkEff-65)*0.0045));
        };
        const pr0=penProb(0,1),pr1=penProb(1,0);
        let p0=0,p1=0;
        for(let k=0;k<5;k++){
          if(Math.random()<pr0)p0++;
          if(p0-p1>(5-k)||p1-p0>(4-k))break;
          if(Math.random()<pr1)p1++;
          if(Math.abs(p0-p1)>(4-k))break;
        }
        while(p0===p1){const a0=Math.random()<pr0,a1=Math.random()<pr1;if(a0)p0++;if(a1)p1++}
        penSO=[p0,p1];
      }
    }
  }
  ev.sort((x,y)=>x.minute-y.minute);
  const endMin=et?120:90;
  const played=pl.map(P=>{
    const offMap=new Map();for(const o of P.offs)offMap.set(o.id,Math.min(offMap.get(o.id)||999,o.minute));
    const entries=[];
    for(const l of P.lu){const so=P.subs.find(q=>q.out===l),em=Math.min(endMin,so?so.minute:endMin,offMap.get(l.id)||endMin);entries.push({src:l.src,id:l.id,at:l.at,sec:l.sec,starter:true,mins:Math.max(1,em)})}
    for(const q of P.subs){const em=Math.min(endMin,offMap.get(q.eid)||endMin);entries.push({src:q.in,id:q.eid,at:q.at,sec:q.sec,starter:false,mins:Math.max(1,em-q.minute)})}
    return{starters:P.lu.map(l=>l.src),subs:P.subs.map(q=>q.in),entries};
  });
  const motm=computeMatchRatings(pl.map((P,si)=>({side:si,entries:played[si].entries})),g,s,ev,endMin,penSO);
  s.fouls=[fouls[0],fouls[1]];s.styles=[pl[0].startStyle,pl[1].startStyle];
  return{home_goals:g[0],away_goals:g[1],events:ev,stats:s,statsBase:sBase,pen:[pl[0].pen,pl[1].pen],derby,et,penSO,played,timeline,motm};
}
/* post-match form update, clamped to -5..+5: the whole squad decays 15% toward 0, then everyone who played
   gains/loses form (win +0.5 / loss -0.5, +1.5 per goal, +1 per assist, keepers and defenders +1 for a clean
   sheet and -1 for conceding 3+, a striker with no goal and no assist -0.4) */
function applyForm(h,a,r,mult=1){
  for(const[side,ti,gs,gc]of[[0,h,r.home_goals,r.away_goals],[1,a,r.away_goals,r.home_goals]]){
    const T=L.teams[ti],mine=r.events.filter(e=>e.team===(side?'away':'home'));
    T.squad.forEach(p=>p.form=(p.form||0)*(p.form<0?.78:.85));
    const id2src={};T.lineup.forEach(l=>id2src[l.id]=l.src);
    const pos=new Map(T.lineup.map(l=>[l.src,{at:l.at,sec:l.sec}]));
    for(const e of mine)if(e.type==='sub'){id2src[e.in_id]=e.in_src;pos.set(e.in_src,{at:e.in_at,sec:e.in_sec})}
    const goals=new Map(),assists=new Map();
    for(const e of mine)if(!e.type){
      if(e.scorer_id&&id2src[e.scorer_id])goals.set(id2src[e.scorer_id],(goals.get(id2src[e.scorer_id])||0)+1);
      if(e.assister_id&&id2src[e.assister_id])assists.set(id2src[e.assister_id],(assists.get(id2src[e.assister_id])||0)+1)}
    const subSrcSet=new Set(mine.filter(e=>e.type==='sub'&&e.in_src).map(e=>e.in_src));
    for(const[src,ps]of pos){
      let d=gs>gc?.5:gs<gc?-.5:0;
      d+=1.5*(goals.get(src)||0)+(assists.get(src)||0);
      if(ps.sec==='GK'||ps.sec==='DEF'){if(gc===0)d++;if(gc>=3)d--}
      if(ps.at==='ST'&&!goals.get(src)&&!assists.get(src))d-=.4;
      if(subSrcSet.has(src)&&(src.age||25)<=22&&gs>=gc)d+=0.4;
      const _fb=formBoundsOf(src);src.form=Math.max(_fb.min,Math.min(_fb.max,(src.form||0)+d*mult));
    }
  }
}
/* team momentum: a rolling form score (-10..+10) built from recent results. Before each match every
   sector is multiplied by 1 + momentum*0.003 (at +10 that is +3%), so hot streaks and slumps matter a
   little; beating a stronger side lifts it more than beating a weaker one, and it decays over time */
function applyMomentum(h,a,r,mult=1,derby=null,curseInfo=null,label=''){
  const avgOvr=x=>x.reduce((s,p)=>s+p.r,0)/(x.length||1);
  const momMult=derby==='big'?mult*1.35:derby==='small'?mult*1.15:mult;
  const penWin=r.penSO?(r.penSO[0]>r.penSO[1]?h:a):null;
  for(const[side,opp,gs,gc]of[[h,a,r.home_goals,r.away_goals],[a,h,r.away_goals,r.home_goals]]){
    const T=L.teams[side],oldM=+(T.momentum||0),diff=avgOvr(L.teams[opp].xi)-avgOvr(T.xi);
    const mgrBoost=T._newMgrFirstMatch?2.5:1;
    T._newMgrFirstMatch=false;
    const decF=oldM<0?.80:.85,afterDec=oldM*decF;
    const rs=[];
    let d;
    if(gs>gc){
      d=derby==='big'?2.0:1.5;rs.push(derby==='big'?'Big derby win':'Win');
      if(diff>0){d+=diff*.25;rs.push(`Stronger opp +${(diff*.25).toFixed(2)}`)}
      if(!derby&&diff<-5){d=Math.min(d,.8);rs.push('Expected win cap')}
      if(curseInfo&&curseInfo.cursed===side){d*=1.5;rs.push('Curse broken x1.5')}
    }else if(gs===gc){
      d=diff*.15;rs.push('Draw');
      if(curseInfo&&curseInfo.cursed===side&&penWin===side){d=Math.max(d,1.5)*1.5;rs.push('Curse broken (Pens)')}
    }else{
      d=derby==='big'?-2.0:-1.5;rs.push(derby==='big'?'Big derby loss':'Loss');
      if(!derby&&diff>10){d=0;rs.push('Huge underdog (no hit)')}
      else if(!derby&&diff>4){d=-.5;rs.push('Underdog (soft hit)')}
      if(diff<-4){const ex=Math.min(1.5,Math.abs(diff)*.15);d-=ex;rs.push(`Weaker opp -${ex.toFixed(2)}`)}
    }
    if(derby)rs.push(`${derby} derby x${derby==='big'?'1.35':'1.15'}`);
    if(mult<0.99)rs.push(`Mult x${mult.toFixed(2)}`);
    if(mgrBoost>1)rs.push('New manager x2.5');
    const rawAdd=d*momMult*mgrBoost;
    const minM=afterDec<-10?Math.max(-15,afterDec*0.85):-10;
    const newM=Math.max(minM,Math.min(10,afterDec+rawAdd));
    T.momentum=newM;
    T.momHist=T.momHist||[];
    T.momHist.push({label:label||'Match',opp:L.teams[opp].name,score:`${gs}-${gc}${r.penSO?` (P)`:''}`,oldM:+oldM.toFixed(2),newM:+newM.toFixed(2),delta:+(newM-oldM).toFixed(2),matchAdd:+rawAdd.toFixed(2),reason:rs.join(', ')});
  }
}
/* availability: suspended and injured players can't be picked; every squad player left off the teamsheet
   serves one match of their suspension or recovery */
function matchPrep(t,ti,comp='league',opts={}){
  t.lineup=makeLineup(t,ti,comp,opts);
  const on=new Set(t.lineup.map(l=>l.src));
  t.missing=t.xi.filter(p=>!on.has(p)).map(p=>({n:p.n,at:p.at,r:p.r,inj:p.inj||0,sus:(comp==='cup'?p.cupSus:p.sus)||0,rest:!!(opts.rest&&opts.rest.has(p.n))}));
  for(const p of t.squad)if(!on.has(p)){if(comp==='cup')p.cupSus=Math.max(0,(p.cupSus||0)-1);else p.sus=Math.max(0,(p.sus||0)-1);p.inj=Math.max(0,(p.inj||0)-1)}
}
/* cards and injuries stick to the squad afterwards: league cards ban league, cup cards ban cup, injuries affect both */
function applyDiscipline(h,a,r,comp='league'){
  for(const[side,ti]of[[0,h],[1,a]]){
    const T=L.teams[ti],subSrc={};
    for(const e of r.events)if(e.type==='sub')subSrc[e.in_id]=e.in_src;
    for(const e of r.events){
      if(e.team!==(side?'away':'home')||!e.player_id)continue;
      const l=T.lineup.find(x=>x.id===e.player_id),p=subSrc[e.player_id]||(l&&l.src);
      if(!p)continue;
      if(e.type==='yellow'){if(comp==='cup'){p.cupYc=(p.cupYc||0)+1;if(p.cupYc%4===0)p.cupSus=1}else{p.yc=(p.yc||0)+1;if(p.yc%4===0)p.sus=1}}
      else if(e.type==='red_card'||e.type==='second_yellow'){if(comp==='cup')p.cupSus=1;else p.sus=1}
      else if(e.type==='injury')p.inj=e.dur;
    }
  }
}
