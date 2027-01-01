/* ===== sl-engine-2d.js: Headless Coordinate-Based Match Engine (Phase 2.13 Final) ===== */
const PITCH_W=100,PITCH_H=65,GOAL_Y=32.5,POST_TOP=28.84,POST_BOT=36.16;
const _hy=(a,b)=>Math.sqrt(a*a+b*b);
const STYLE_2D={
  balanced:  {shiftX:0,   press:1.0, space:1.0, risk:1.0,  shot:1.0,  cross:1.0,  foul:1.0},
  attacking: {shiftX:3.5, press:1.08,space:1.03,risk:1.10, shot:1.08, cross:1.10, foul:1.08},
  defensive: {shiftX:-3.5,press:0.92,space:0.94,risk:0.92, shot:0.94, cross:0.94, foul:1.08},
  possessive:{shiftX:1.8, press:1.03,space:0.92,risk:0.90, shot:0.94, cross:0.92, foul:0.84}
};
const PHYS_MENT_KEYS=new Set(['spd','sta','phy','dec','def','drb','hld']);
const _formAnchorsCache={};
const TUNE_2D={
  star:1.25,
  shot:{ST:0.56,AMC:0.96,WIDE_AM:0.76,WIDE_MID:0.76,MID:1.00,DEF:0.95}, // how often each role shoots
  feed:{ST:0.72,AMC:1.10,WIDE:0.94,MID:1.12},  // how often each role receives the ball in attack
  feedSkill:1.15,   // higher = team looks for its best attackers more
  shotSkill:1.5,   // higher = good shooters pull the trigger more
  finish:1.20,     // higher = shooting vs keeper matters more (was 1.05)
  volume:1.65,     // global shot volume (goals per match)
  gap:0.40         // strength gap between clubs: 1 = old behaviour, lower = closer league
};
const star2D=(p,ref=70)=>{if(p._pg>=3)return 1;const r=p.raw,v=(r.sht??50)*0.30+(r.drb??50)*0.20+(r.hld??50)*0.15+(r.spd??50)*0.15+(r.dec??50)*0.10+(r.hed??50)*0.10;
  return clamp(Math.pow(Math.max(1,(v+p.formAdd*0.5)*p.oopMul)/ref,TUNE_2D.star),0.50,2.10)};
// Player quality is compared with his own team-mates, so it decides WHO shoots, not how many shots a weak club gets.
const qShot2D=p=>Math.max(1,((p.raw.sht??50)+p.formAdd)*p.oopMul);
const qAtt2D=p=>Math.max(1,((p.raw.sht??50)*0.35+(p.raw.spd??50)*0.25+(p.raw.hed??50)*0.15+(p.raw.dec??50)*0.15+(p.raw.drb??50)*0.10+p.formAdd)*p.oopMul);
function formAnchors2D(form){
  if(_formAnchorsCache[form])return _formAnchorsCache[form];
  const sl=parse(form);
  const out=sl.map(s=>({
    pos:s.pos,
    sec:sectorOf(s.pos,form),
    x:s.pos==='GK'?4.2:clamp(85-(+s.t)*0.82,16,76),
    y:s.pos==='GK'?GOAL_Y:clamp(6+(+s.l/100)*53,6,59)
  }));
  _formAnchorsCache[form]=out;
  return out;
}
function goalAngleAt(ax,ay){
  const dx=Math.max(0.5,PITCH_W-ax);
  const a1=Math.atan2(POST_TOP-ay,dx),a2=Math.atan2(POST_BOT-ay,dx);
  return Math.abs(a2-a1);
}
function segPointDist(x1,y1,x2,y2,px,py){
  const dx=x2-x1,dy=y2-y1,l2=dx*dx+dy*dy;
  if(l2<0.01)return{d:_hy(px-x1,py-y1),t:0};
  const t=clamp(((px-x1)*dx+(py-y1)*dy)/l2,0,1);
  return{d:_hy(px-(x1+t*dx),py-(y1+t*dy)),t};
}
function posGroup2D(pos){
  if(pos==='ST')return'ST';
  if(pos==='AML'||pos==='AMR'||pos==='ML'||pos==='MR')return'WING';
  if(pos==='AMC'||pos==='MC'||pos==='DM')return'MID';
  return'DEF';
}
function build2DPlayer(ent,side,slotIdx,anc){
  const raw=(ent.src.attrs&&(ent.src.attrMode==='manual'||ent.src.attrMode==='weighted'))?ent.src.attrs:((typeof genBaseAttrsCached==='function'&&!(ent.src.w&&Object.values(ent.src.w).some(v=>v!==0)))?genBaseAttrsCached(ent.src.r||60,ent.src.p||[ent.at],ent.src.n):((typeof getPlayerAttrs==='function'?getPlayerAttrs(ent.src):null)||genBaseAttrs(ent.src.r||60,ent.src.p||[ent.at],ent.src.n)));
  const nat=Array.isArray(ent.src.p)&&ent.src.p.includes(ent.at);
  const isGkPos=ent.at==='GK',isGkNat=Array.isArray(ent.src.p)&&ent.src.p.includes('GK');
  const oopMul=(isGkPos!==isGkNat)?0.30:(nat?1.00:0.85);
  const fm=ent.src.form||0,fmMul=(fm>0&&(ent.src.r||60)<=76)?(SIM.formUnderdogMul??1.15):1.0;
  const formAdd=(fm>0?fm*fmMul*0.55:fm*0.80)-(ent.src.fatigue||0);
  return{
    id:ent.id,n:ent.n,r:ent.r,at:ent.at,sec:ent.sec,src:ent.src,side,slotIdx,
    bx:anc.x,by:anc.y,x:anc.x,y:anc.y,vx:0,vy:0,
    _isGK:ent.at==='GK',_isST:ent.at==='ST',_isDef:ent.sec==='DEF',_isMid:ent.sec==='MID',
    _isWM:ent.at==='ML'||ent.at==='MR',_isWA:ent.at==='AML'||ent.at==='AMR'||ent.at==='ML'||ent.at==='MR',
    _isCam:ent.at==='AMC',_isWB:ent.at==='WBL'||ent.at==='WBR',
    _pg:ent.at==='ST'?0:(ent.at==='AML'||ent.at==='AMR'||ent.at==='ML'||ent.at==='MR')?1:(ent.at==='AMC'||ent.at==='MC'||ent.at==='DM')?2:3,
    _spdMul:1+clamp(((raw.spd??60)-60)/160,-0.10,0.22),
    _staK:0.18-((raw.sta??65)/100)*0.11,
    raw,oopMul,formAdd,fresh:!!ent.fresh,
    st:{passes:0,passesOk:0,crosses:0,dribbles:0,dribblesOk:0,tackles:0,interceptions:0,aerials:0,aerialsOk:0,shots:0,sot:0,xg:0,saves:0,blocks:0},_maxSpd:0
  };
}
function simulate2D(h,a,derby,opts={}){
  /* Removed duplicate engine — single source of truth is simulateCM2D */
  return simulateCM2D(h,a,derby,opts);
}
const _EXT2D_KEYS=['shots','sot','passes','passesOk','crosses','dribbles','tackles','interceptions','aerials','aerialsOk','corners','freeKicks','pens','offsides','blocks','saves'];
function packP2D(played){if(!played||played.length!==2)return null;return played.map(sd=>(sd.entries||[]).map(e=>{const q=e.st2d||{};return[e.src?e.src.n:'Youth',e.at||'',e.mins||0,+(e.pts||0).toFixed(1),q.shots||0,q.sot||0,+(q.xg||0).toFixed(2),q.passes||0,q.passesOk||0,q.crosses||0,q.dribbles||0,q.dribblesOk||0,q.tackles||0,q.interceptions||0,q.aerials||0,q.aerialsOk||0,q.blocks||0,q.saves||0]}))}
function packExt2D(ex){if(!ex)return null;const out=[];for(const s of[0,1])for(const k of _EXT2D_KEYS)out.push(ex[k]?ex[k][s]:0);return out}
function runMatchSim(h,a,derby,opts={}){
  /* One official engine for every match. Replay recording is only an output option. */
  if(typeof simulateCM2D!=='function')throw new Error('simulateCM2D is required as the unified match engine');
  if(opts.recordHighlights===undefined&&opts.recordReplay!==undefined&&typeof L!=='undefined'&&L){
    opts={...opts,recordHighlights:(h!==L.me&&a!==L.me)};
  }
  return simulateCM2D(h,a,derby,opts);
}
