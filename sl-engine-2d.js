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
  const _lt=SIM.e2Late??1.8,_cor=SIM.e2Corners??1.35,_pen=SIM.e2Pens??1.3;
  TUNE_2D.shot.ST=SIM.e2StShot??0.52;
  TUNE_2D.feed.ST=SIM.e2StFeed??0.62;
  TUNE_2D.shot.WIDE_AM=SIM.e2WingShot??0.84;
  TUNE_2D.shot.AMC=SIM.e2AmcShot??0.68;
  TUNE_2D.feed.AMC=SIM.e2AmcFeed??0.85;
  const _amcA=SIM.e2AmcAssist??0.85,_stA2=SIM.e2StAssist??0.45,_hold=SIM.e2Hold??1.2,_stam=SIM.e2Stamina??1.2;
  TUNE_2D.volume=SIM.e2Volume??2.2;TUNE_2D.star=SIM.e2Star??2.25;TUNE_2D.gap=SIM.e2Gap??0.28;
  const _conv=SIM.e2Conv??1.28,_sfin=SIM.e2StarFin??0.15,_spr=SIM.e2Spread??0.34,_astP=SIM.e2Assist??0.7;
  const comp=opts.comp||'league',neutral=!!opts.neutral,isOut=p=>p.inj>0||(comp==='cup'?p.cupSus>0:p.sus>0);
  const recordShots=!!opts.recordShots,recordReplay=!!opts.recordReplay;
  const crowdAdj=opts.crowdAdj||0;
  const cursedSide=(opts.curse&&opts.curse.cursed!==null&&opts.curse.cursed!==undefined)?(opts.curse.cursed===h?0:opts.curse.cursed===a?1:-1):-1;
  const injP=derby==='big'?.27:derby==='small'?.23:.20;
  const yel2Mult=derby==='big'?.42:derby==='small'?.36:.32;
  const dmMult=derby==='big'?1.35:derby==='small'?1.15:1.0;
  const ev=[],shotMap=[],replay=[];
  let ball={vx:0,vy:0,speed:0,z:0,mode:'carry'},lastDt=4.5,styleEventDue=false,styleUrgent=false,lastTxt='',_lateOpen=1,_lateXg=1,_lastMinC=-1,_defLen=0,_offLine=82,_jSeed=((Math.random()*0xffffffff)>>>0)||1;const _matesBuf=[],_pwBuf=[],_defX=new Float64Array(12),_defY=new Float64Array(12),_defP=new Array(12),_ndOut={p:null,x:0,y:0,d:0};const _jRand=()=>{_jSeed^=_jSeed<<13;_jSeed^=_jSeed>>>17;_jSeed^=_jSeed<<5;return((_jSeed>>>0)*2.3283064365386963e-10)};const wC=(sd,x,y)=>sd===0?[Math.round(x),Math.round(y)]:[Math.round(PITCH_W-x),Math.round(PITCH_H-y)];
  const g=[0,0],mm=[0,0],lastCon=[-99,-99],timeline=[];
  const possTicks=[0,0],fouls=[0,0],ycArr=[0,0],rcArr=[0,0];
  const ext={
    passes:[0,0],passesOk:[0,0],crosses:[0,0],crossesOk:[0,0],
    dribbles:[0,0],dribblesOk:[0,0],tackles:[0,0],interceptions:[0,0],
    aerials:[0,0],aerialsOk:[0,0],corners:[0,0],freeKicks:[0,0],
    pens:[0,0],offsides:[0,0],shots:[0,0],sot:[0,0],blocks:[0,0],saves:[0,0],
    xg:[0,0]
  };
  const diag={
    footIn:0,footOut:0,header:0,fk:0,pen:0,
    shByPos:{ST:0,WING:0,MID:0,DEF:0},
    gByPos:{ST:0,WING:0,MID:0,DEF:0},
    xgByPos:{ST:0,WING:0,MID:0,DEF:0},
    shDistSum:0,shCnt:0,gDistSum:0,gCnt:0,defDistSum:0,defDistCnt:0,
    zones:[0,0,0],gTime:[0,0,0],actions:0,
    passDist:[0,0,0],passZAtt:[0,0,0],passZOk:[0,0,0],
    sotCnt:0,blkCnt:0,saveCnt:0,drbAtt:0,drbOk:0,crAtt:0,crOk:0,aerAtt:0,aerOk:0,
    opSh:0,opBlk:0,rebSh:0,rebG:0,xgClip:0,inMatchInj:0,
    byExact:{ST:[0,0,0],WING:[0,0,0],AMC:[0,0,0],WM:[0,0,0],MID:[0,0,0],FB:[0,0,0],DC:[0,0,0]},
    ovrTier:[[0,0,0],[0,0,0],[0,0,0],[0,0,0]],
    formStats:{}
  };
  const pl=[0,1].map(side=>{
    const ti=side?a:h,T=L.teams[ti],lu=T.lineup,st0=styleOf(T.coach),ancs=formAnchors2D(T.form);
    const restSet=opts.rest&&opts.rest[side];
    const benchP=T.squad.filter(p=>!isOut(p)&&!(restSet&&restSet.has(p.n))&&!lu.some(l=>l.src===p)&&!p.p.every(x=>x==='GK'));
    const subMins=[...Array(4)].map(()=>58+Math.floor(Math.random()*25)).sort((x,y)=>x-y);
    const injMin=Math.random()<injP?(5+Math.floor(Math.random()*81)):null;
    const baseOvr=lu.reduce((s,l)=>s+l.r,0)/(lu.length||1);
    const hb=neutral?0:Math.max(0,(SIM.homeAdv+crowdAdj+(derby==='big'?3:derby==='small'?1.5:0)));
    const cm=1+(coachOvr(T.coach)-70)/SIM.coachScale;
    const bm=benchMod(T);
    const lm=1+(T.momentum||0)*SIM.leagueMomScale;
    const baseTeamMul=(side===0&&!neutral?(1+hb/100):1)*cm*bm*lm;
    const players=lu.map((l,idx)=>build2DPlayer(l,side,idx,ancs[idx]||ancs[0]));
    return{
      side,ti,T,lu,ancs,players,offs:[],cards:[],subs:[],subMins,injMin,inj:null,
      startStyle:st0,style:st0,favStyle:st0,baseOvr,baseTeamMul,benchP,red:null,
      noWingAtt:!lu.some(l=>l.at==='AML'||l.at==='AMR'||l.at==='AMC'),
      _act:players.slice(),_dirty:false,_spCache:null,
      lastStyleChangeSec:-999,nextStyleCheckSec:420+Math.random()*780,
      active(){if(this._dirty){this._act=this.players.filter(p=>!this.offs.some(o=>o.id===p.id));this._spCache=null;this._dirty=false}return this._act}
    };
  });
  for(const P of pl){const f=P.players.filter(p=>p._pg<3);const n=f.length||1;
    P.refS=f.reduce((s,p)=>s+qShot2D(p),0)/n;P.refA=f.reduce((s,p)=>s+qAtt2D(p),0)/n}
  for(const P of pl)P.nST=P.players.filter(p=>p._isST).length;
  {const m=pl.map(P=>{const f=P.players.filter(p=>!p._isGK);return f.reduce((s,p)=>s+['sht','pas','drb','def','spd','dec','hld','phy'].reduce((t,k)=>t+(p.raw[k]??50),0)/8*p.oopMul,0)/(f.length||1)});
    pl.forEach((P,i)=>P.off=(m[i]-(m[0]+m[1])/2)*(1-TUNE_2D.gap))}
  const _mOvr=(pl[0].baseOvr+pl[1].baseOvr)/2,_refShift=clamp(64-_mOvr,0,22),_starRef=clamp(70-_refShift+Math.max(0,_mOvr-64)*0.85,48,84);
  const _mmScale=SIM.matchMomScale;
  const teamMulNow=side=>pl[side].baseTeamMul*(1+mm[side]*_mmScale);
  const eff=(p,k,matchMin)=>{
    const base=p.raw[k]??50,tm=teamMulNow(p.side);
    const late=(matchMin<=45)?0:((matchMin-45)/45)*clamp(p._staK+(70-(p.raw.sta??65))*0.003*_stam,0,0.35);
    // Fatigue affects defensive legs/pressing more than pure shot technique -> realistic late openness
    const kFat=(k==='def'||k==='spd')?(1-late):(k==='dec'||k==='sta'||k==='phy'||k==='drb'||k==='hld')?(1-late*0.75):(k==='gk')?(1-late*0.55):(1-late*0.25);
    return clamp((base+p.formAdd)*p.oopMul*tm-(pl[p.side].off||0),1,99)*kFat;
  };
  const clampM=x=>Math.max(-10,Math.min(10,x));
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
    styleEventDue=true;
  };
  const recShot=(side,p,ax,ay,xg,isGoal,body,min,asst,onTarget,blocked,isReb=false)=>{
    ext.shots[side]++;ext.xg[side]+=xg;p.st.shots++;p.st.xg+=xg;
    if(onTarget){ext.sot[side]++;p.st.sot++}
    if(blocked){ext.blocks[1-side]++}
    const distG=_hy(PITCH_W-ax,GOAL_Y-ay);
    const pg=posGroup2D(p.at);
    diag.shByPos[pg]++;diag.xgByPos[pg]+=xg;diag.shDistSum+=distG;diag.shCnt++;
    if(body==='foot'){diag.opSh++;if(blocked)diag.opBlk++}
    if(isReb){diag.rebSh++;if(isGoal)diag.rebG++}
    const exK=p.at==='ST'?'ST':(p.at==='AML'||p.at==='AMR')?'WING':p.at==='AMC'?'AMC':(p.at==='ML'||p.at==='MR')?'WM':(p.at==='MC'||p.at==='DM')?'MID':p.at==='DC'?'DC':'FB';
    const exArr=diag.byExact[exK];exArr[0]++;exArr[2]+=xg;if(isGoal)exArr[1]++;
    const ot=p.r<60?0:p.r<68?1:p.r<75?2:3;
    diag.ovrTier[ot][0]++;diag.ovrTier[ot][2]+=xg;if(isGoal)diag.ovrTier[ot][1]++;
    if(onTarget)diag.sotCnt++;if(blocked)diag.blkCnt++;
    const worldX=side===0?ax:PITCH_W-ax,worldY=side===0?ay:PITCH_H-ay;
    if(recordShots){
      shotMap.push({side,x:+worldX.toFixed(1),y:+worldY.toFixed(1),xg:+xg.toFixed(3),goal:isGoal,onTarget,blocked,body,min,n:p.n,asst:asst?asst.n:null});
    }
    if(isGoal){
      diag.gByPos[pg]++;diag.gDistSum+=distG;diag.gCnt++;
      if(body==='penalty')diag.pen++;
      else if(body==='fk')diag.fk++;
      else if(body==='header')diag.header++;
      else if(ax>83.5&&ay>12.4&&ay<52.6)diag.footIn++;
      else diag.footOut++;
      diag.gTime[min<=30?0:min<=60?1:2]++;
      ev.push({team:side?'away':'home',minute:min,...(min>90?{et:true}:{}),scorer_id:p.id,scorer_name:p.n,assister_id:asst?asst.id:null,assister_name:asst?asst.n:null,body,xg:+xg.toFixed(3),x:+worldX.toFixed(1),y:+worldY.toFixed(1)});
      onGoal(side,min);
    }
  };
  const movePlayerToward=(p,tx,ty,dt,matchMin,inertia=0.32)=>{
    const stepDt=dt>11?11:(dt<0.8?0.8:dt);
    const maxSpd=p._maxSpd||(p._isGK?4.5:(5.6+(eff(p,'spd',matchMin)/99)*4.0));
    const dx=tx-p.x,dy=ty-p.y,d2=dx*dx+dy*dy;
    let desVx=0,desVy=0;
    if(d2>0.01){const dist=Math.sqrt(d2),spd=dist<maxSpd*stepDt?dist/stepDt:maxSpd,inv=spd/dist;desVx=dx*inv;desVy=dy*inv}
    const ni=1-inertia;
    let vx=p.vx*inertia+desVx*ni,vy=p.vy*inertia+desVy*ni;
    const sp2=vx*vx+vy*vy,ms2=maxSpd*maxSpd;
    if(sp2>ms2){const k=maxSpd/Math.sqrt(sp2);vx*=k;vy*=k}
    p.vx=vx;p.vy=vy;
    let nx=p.x+vx*stepDt,ny=p.y+vy*stepDt;
    if(p.at==='GK'){if(nx<2.5)nx=2.5;else if(nx>12)nx=12}else{if(nx<4)nx=4;else if(nx>94)nx=94}
    if(ny<3)ny=3;else if(ny>62)ny=62;
    p.x=nx;p.y=ny;
  };
  const positionAll=(attSide,ax,ay,dt,matchMin)=>{
    const defSide=1-attSide,PA=pl[attSide],stA=STYLE_2D[PA.style]||STYLE_2D.balanced,stD=STYLE_2D[pl[defSide].style]||STYLE_2D.balanced;
    const pullX=(ax-45)*0.34,pullY=(ay-GOAL_Y)*0.22,noW=PA.noWingAtt,spA=stA.space,spD=stD.space;
    const aAct=PA.active(),dAct=pl[defSide].active(),al=aAct.length,dl=dAct.length;const _dXs=[];for(let _k=0;_k<dl;_k++)_dXs.push(PITCH_W-dAct[_k].x);_dXs.sort((u,v)=>v-u);const _offLim=Math.max(50,Math.max(ax,_dXs.length>1?_dXs[1]:78));
    for(let i=0;i<al;i++){
      const p=aAct[i];let tx,ty;
      if(p._isGK){tx=4.2+(ax>45?(ax-45)*0.09:0);if(tx<3)tx=3;else if(tx>11)tx=11;ty=GOAL_Y+(ay-GOAL_Y)*0.12;if(ty<27)ty=27;else if(ty>38)ty=38}
      else{
        const _isFB2=p.at==='DL'||p.at==='DR',_sameFlank=(p.by<GOAL_Y&&ay<GOAL_Y+7)||(p.by>GOAL_Y&&ay>GOAL_Y-7);const _fbAtk=PA.style==='attacking'?36:PA.style==='possessive'?32:PA.style==='defensive'?14:27;const _fbSpd=clamp(((p.raw.spd??60)+(p.raw.sta??60)-110)*0.18,-4,7);const _fbPush=(_isFB2||p._isWB)?(ax>38?(_sameFlank?_fbAtk+(noW?7:0)+(p._isWB?5:0)+_fbSpd:10+(p._isWB?6:0)):(p._isWB?10:4)):0;const fwdPush=p._isST?(ax>45?(noW?6:4):(noW?3:2)):p._isWM?(ax>38?16:8):p._isWA?(ax>40?13:6):p._isCam?(ax>42?12:6):(_isFB2||p._isWB)?_fbPush:(p.at==='DM'?(ax>50?6:2):p._isMid?(ax>46?17:6):0);
        const maxX=p._isST?87:89;
        tx=p.bx+stA.shiftX+pullX*spA+fwdPush+(_jRand()*4-2);if(tx<10)tx=10;else if(tx>maxX)tx=maxX;if(!p._isGK&&Math.hypot(p.x-ax,p.y-ay)>3.5&&tx>_offLim+2.5)tx=_offLim+2.5-Math.random()*2.0;
        const _fbY=(_isFB2||p._isWB)?(_sameFlank&&ax>42?(p.by<GOAL_Y?-3.5:3.5):(GOAL_Y-p.by)*0.18):0;const cutIn=(p._isWA&&ax>56)?(GOAL_Y-p.by)*0.54:(p._isCam&&ax>58?(GOAL_Y-p.by)*0.26:_fbY);
        ty=p.by+pullY*spA+cutIn+(_jRand()*3.5-1.75);if(ty<3.5)ty=3.5;else if(ty>61.5)ty=61.5;
      }
      movePlayerToward(p,tx,ty,dt,matchMin,(p._isWA||p._isCam)?0.24:0.32);
    }
    const defBallX=PITCH_W-ax,defBallY=PITCH_H-ay,shD=stD.shiftX*0.4;
    let dLineTarget=defBallX-11+stD.shiftX*0.35;if(dLineTarget<10)dLineTarget=10;else if(dLineTarget>36)dLineTarget=36;
    const dPullX=(defBallX-50)*0.24,dPullY=(defBallY-GOAL_Y)*0.34;
    for(let i=0;i<dl;i++){
      const p=dAct[i];let tx,ty;
      if(p._isGK){tx=3.8+(defBallX>50?(defBallX-50)*0.07:0);if(tx<2.5)tx=2.5;else if(tx>10)tx=10;ty=GOAL_Y+(defBallY-GOAL_Y)*0.12;if(ty<28)ty=28;else if(ty>37)ty=37}
      else if(p._isDef){const _dFB=p.at==='DL'||p.at==='DR'||p._isWB,_dSame=_dFB&&((p.by<GOAL_Y&&defBallY<GOAL_Y+8)||(p.by>GOAL_Y&&defBallY>GOAL_Y-8));tx=dLineTarget+(_dSame?5:_dFB?1:-1)+(_jRand()*2.5-1.25);if(tx<8)tx=8;else if(tx>42)tx=42;ty=p.by+dPullY*spD*(_dSame?1.45:1.0)+(_jRand()*3-1.5);if(ty<3.5)ty=3.5;else if(ty>61.5)ty=61.5}
      else{tx=p.bx+shD+dPullX*spD+(_jRand()*3.5-1.75);if(tx<16)tx=16;else if(tx>85)tx=85;ty=p.by+dPullY*spD+(_jRand()*3-1.5);if(ty<3.5)ty=3.5;else if(ty>61.5)ty=61.5}
      movePlayerToward(p,tx,ty,dt,matchMin,p._isDef?0.18:0.26);
    }
  };
  const syncDefs=defList=>{
    let n=0,m1=-1e9,m2=-1e9;
    for(let i=0;i<defList.length;i++){
      const d=defList[i],rx=PITCH_W-d.x;
      if(rx>m1){m2=m1;m1=rx}else if(rx>m2){m2=rx}
      if(!d._isGK){_defX[n]=rx;_defY[n]=PITCH_H-d.y;_defP[n]=d;n++}
    }
    _defLen=n;_offLine=m2>-1e8?m2:(m1>-1e8?m1:82);
  };
  const nearestDefDistFast=(px,py)=>{
    let b=262.44;
    for(let i=0;i<_defLen;i++){const dx=_defX[i]-px,dy=_defY[i]-py,d2=dx*dx+dy*dy;if(d2<b)b=d2}
    if(b>=262.44)return 1.8;
    if(b<=16.4025)return 0.45;
    return Math.sqrt(b)/9;
  };
  const nearestDefFast=(ax,ay)=>{
    let bi=-1,bestD2=1e9;
    for(let i=0;i<_defLen;i++){const dx=_defX[i]-ax,dy=_defY[i]-ay,d2=dx*dx+dy*dy;if(d2<bestD2){bestD2=d2;bi=i}}
    if(bi<0)return null;
    _ndOut.p=_defP[bi];_ndOut.x=_defX[bi];_ndOut.y=_defY[bi];_ndOut.d=Math.sqrt(bestD2);
    return _ndOut;
  };
  const pickGK=side=>pl[side].players.find(p=>p._isGK)||pl[side].players[0];
  const spScoreOf=(p,kind)=>{
    const stp=(p.raw.stp??40)+p.formAdd*0.5,pas=(p.raw.pas??40)+p.formAdd*0.5,sht=(p.raw.sht??40)+p.formAdd*0.5,dec=(p.raw.dec??40)+p.formAdd*0.5;
    if(kind==='corner')return stp*0.62+pas*0.30+dec*0.08;
    if(kind==='fkCross')return stp*0.58+pas*0.32+dec*0.10;
    if(kind==='penalty')return stp*0.52+sht*0.28+dec*0.20;
    return stp*0.60+sht*0.30+dec*0.10;
  };
  const SP_WEIGHTS={corner:[0.62,0.25,0.13],fkDirect:[0.60,0.26,0.14],fkCross:[0.58,0.27,0.15],penalty:[0.78,0.16,0.06]};
  const ensureSpCache=P=>{
    const act=P.active();
    if(P._spCache)return P._spCache;
    const outfield=act.filter(p=>p.at!=='GK'),pool=outfield.length?outfield:act;
    const top3=kind=>pool.slice().sort((a,b)=>spScoreOf(b,kind)-spScoreOf(a,kind)).slice(0,3);
    P._spCache={corner:top3('corner'),fkDirect:top3('fkDirect'),fkCross:top3('fkCross'),penalty:top3('penalty')};
    return P._spCache;
  };
  const pickSpTaker=(P,kind)=>{
    const list=ensureSpCache(P)[kind]||P.active();
    if(!list.length)return P.players[0];
    if(list.length===1)return list[0];
    const ws=SP_WEIGHTS[kind]||[0.65,0.25,0.10];
    let tot=0;for(let i=0;i<list.length;i++)tot+=(ws[i]||0.05);
    let r=Math.random()*tot;
    for(let i=0;i<list.length;i++){r-=(ws[i]||0.05);if(r<=0)return list[i]}
    return list[0];
  };
  const kickOff=side=>{_lastPosSide=-1;_posDt=0;
    for(const P of pl){
      for(const p of P.active()){
        p.x=p.at==='GK'?4.2:clamp(p.bx*0.68,10,49);
        p.y=p.by;p.vx=0;p.vy=0;
      }
    }
    ball={vx:0,vy:0,speed:0,z:0,mode:'carry'};
    const mids=pl[side].active().filter(p=>p.at!=='GK').sort((x,y)=>Math.abs(x.bx-50)-Math.abs(y.bx-50));
    return{side,carrier:mids[0]||pl[side].players[0],ax:50,ay:GOAL_Y,lastPasser:null,passAge:99};
  };
  const pickFouler=(defList,P_def)=>{
    const cands=defList.filter(d=>d.at!=='GK');
    if(!cands.length)return null;
    return pick(cands,d=>(CARD_W[d.at]||0.5)*(P_def.cards.some(c=>c.id===d.id)?yel2Mult:1));
  };
  const takeCorner=(side,min)=>{
    ext.corners[side]++;
    const attL=pl[side].active(),defL=pl[1-side].active(),gk=pickGK(1-side);
    const taker=pickSpTaker(pl[side],'corner');
    const boxAtt=attL.filter(p=>p!==taker&&p.at!=='GK').sort((x,y)=>eff(y,'hed',min)*0.72+eff(y,'phy',min)*0.28-(eff(x,'hed',min)*0.72+eff(x,'phy',min)*0.28)).slice(0,5);
    const boxDef=defL.filter(p=>p.at!=='GK').sort((x,y)=>eff(y,'hed',min)+eff(y,'def',min)-(eff(x,'hed',min)+eff(x,'def',min))).slice(0,5);
    const delQ=eff(taker,'stp',min)*0.58+eff(taker,'pas',min)*0.32+eff(taker,'dec',min)*0.10;
    ball={vx:0,vy:0,speed:14+delQ*0.08,z:3.5,mode:'lofted'};
    if(Math.random()<clamp((eff(gk,'gk',min)*0.7+eff(gk,'phy',min)*0.3)/(delQ+eff(gk,'gk',min)*1.6+35),0.14,0.38)){
      return{side:1-side,carrier:gk,ax:6,ay:GOAL_Y,lastPasser:null,passAge:99};
    }
    const target=pick(boxAtt.length?boxAtt:attL,p=>((Math.max(15,eff(p,'hed',min)*0.72+eff(p,'phy',min)*0.28))/65)**1.9);
    const marker=boxDef[Math.floor(Math.random()*Math.max(1,boxDef.length))]||gk;
    ext.aerials[side]++;ext.aerials[1-side]++;target.st.aerials++;marker.st.aerials++;
    const attPow=eff(target,'hed',min)*0.6+eff(target,'phy',min)*0.4+(delQ-(60-_refShift))*0.18;
    const defPow=eff(marker,'hed',min)*0.45+eff(marker,'phy',min)*0.35+eff(marker,'def',min)*0.20+(58-_refShift);
    if(Math.random()<clamp(attPow/(attPow+defPow),0.11,0.36)){
      target.st.aerialsOk++;ext.aerialsOk[side]++;
      const sx=91+Math.random()*5,sy=27+Math.random()*11;
      const gkEff=eff(gk,'gk',min),hedEff=eff(target,'hed',min);
      const xg=clamp(0.070*((delQ/(68-_refShift))**1.18)*((hedEff/Math.max(25,gkEff))**1.05),0.010,0.22);
      const onTP=clamp(0.24+(hedEff/360),0.20,0.45),onT=Math.random()<onTP;
      const isGoal=onT&&Math.random()<clamp(xg/onTP,0.02,0.75);
      if(recordReplay){const _wc=wC(side,sx,sy);lastTxt=`CORNER! ${taker.n} -> ${target.n} header (${_wc[0]},${_wc[1]}) ${isGoal?'GOAL!':onT?'saved':'wide'} (xG ${xg.toFixed(2)})`}recShot(side,target,sx,sy,xg,isGoal,'header',min,taker,onT,false);
      if(isGoal)return kickOff(1-side);
      if(onT){ext.saves[1-side]++;gk.st.saves++;diag.saveCnt++}
      return{side:1-side,carrier:gk,ax:6,ay:GOAL_Y,lastPasser:null,passAge:99};
    }
    marker.st.aerialsOk++;ext.aerialsOk[1-side]++;
    return{side:1-side,carrier:marker,ax:14,ay:clamp(GOAL_Y+(Math.random()*20-10),12,53),lastPasser:null,passAge:99};
  };
  const takeFreeKick=(side,fx,fy,min)=>{
    ext.freeKicks[side]++;
    const attL=pl[side].active(),gk=pickGK(1-side);
    const dist=_hy(PITCH_W-fx,GOAL_Y-fy);
    if(dist<25&&Math.abs(fy-GOAL_Y)<16&&(dist<=22||Math.random()<0.65)){
      const taker=pickSpTaker(pl[side],'fkDirect');
      const stpEff=eff(taker,'stp',min),shtEff=eff(taker,'sht',min),decEff=eff(taker,'dec',min),gkEff=eff(gk,'gk',min);
      const fkQ=0.55*stpEff+0.33*shtEff+0.12*decEff;
      const baseXg=clamp(0.042*Math.exp(-(dist-17)*0.13),0.006,0.055);
      const xg=clamp(baseXg*((fkQ/Math.max(25,gkEff))**0.78),0.005,0.078);
      const onTP=clamp(0.24+fkQ/330,0.20,0.48),onT=Math.random()<onTP;
      const isGoal=onT&&Math.random()<clamp(xg/onTP,0.01,0.40);
      ball={vx:0,vy:0,speed:24+fkQ*0.10,z:2.2,mode:'shot'};
      if(recordReplay){const _wf=wC(side,fx,fy);lastTxt=`FREE KICK! ${taker.n} (${_wf[0]},${_wf[1]}) ${isGoal?'GOAL!':onT?'saved':'wide'} (xG ${xg.toFixed(2)})`}recShot(side,taker,fx,fy,xg,isGoal,'fk',min,null,onT,false);
      if(isGoal)return kickOff(1-side);
      if(onT){ext.saves[1-side]++;gk.st.saves++;diag.saveCnt++;if(Math.random()<0.34)return takeCorner(side,min)}
      return{side:1-side,carrier:gk,ax:6,ay:GOAL_Y,lastPasser:null,passAge:99};
    }
    const taker=pickSpTaker(pl[side],'fkCross');
    ball={vx:0,vy:0,speed:14+eff(taker,'pas',min)*0.08,z:3.8,mode:'lofted'};
    const target=pick(attL.filter(p=>p!==taker&&p.at!=='GK'),p=>eff(p,'hed',min)+eff(p,'dec',min));
    return{side,carrier:target||taker,ax:clamp(fx+14,24,84),ay:clamp(GOAL_Y+(Math.random()*28-14),8,57),lastPasser:taker,passAge:0};
  };
  const takePenalty=(side,min)=>{
    ext.pens[side]++;
    const attL=pl[side].active(),gk=pickGK(1-side),taker=pickSpTaker(pl[side],'penalty');
    const tEff=eff(taker,'stp',min)*0.50+eff(taker,'sht',min)*0.30+eff(taker,'dec',min)*0.20;
    ball={vx:0,vy:0,speed:29+tEff*0.09,z:1.2,mode:'shot'};
    const gEff=eff(gk,'gk',min)*0.75+eff(gk,'dec',min)*0.25;
    const gp=clamp(0.76+(tEff-gEff)*0.0035,0.58,0.90);
    const isGoal=Math.random()<gp,onT=isGoal||Math.random()<0.70;
    if(recordReplay){const _wp=wC(side,89,GOAL_Y);lastTxt=`PENALTY! ${taker.n} (${_wp[0]},${_wp[1]}) ${isGoal?'GOAL!':onT?'saved':'missed'}`}recShot(side,taker,89,GOAL_Y,gp,isGoal,'penalty',min,null,onT,false);
    if(isGoal)return kickOff(1-side);
    if(onT){ext.saves[1-side]++;gk.st.saves++;diag.saveCnt++}
    return{side:1-side,carrier:gk,ax:6,ay:GOAL_Y,lastPasser:null,passAge:99};
  };
  const issueCard=(P,p,min,isStraightRed)=>{
    if(isStraightRed){
      if(P.red)return;
      P.red={l:p,minute:min};P.offs.push({id:p.id,minute:min});P._dirty=true;rcArr[P.side]++;styleEventDue=true;styleUrgent=true;
      const opp=1-P.side,cRedOpp=cursedSide===opp?1.5:(cursedSide>=0?1.25:1),cRedSide=cursedSide>=0?1.25:1;
      mm[P.side]=clampM(mm[P.side]-2.5*dmMult*cRedSide);mm[opp]=clampM(mm[opp]+1.5*dmMult*cRedOpp);
      return;
    }
    const prev=P.cards.find(c=>c.id===p.id);
    if(prev){
      prev.second=min;P.offs.push({id:p.id,minute:min});P._dirty=true;rcArr[P.side]++;styleEventDue=true;styleUrgent=true;
      const opp=1-P.side,cRedOpp=cursedSide===opp?1.5:(cursedSide>=0?1.25:1),cRedSide=cursedSide>=0?1.25:1;
      mm[P.side]=clampM(mm[P.side]-2.5*dmMult*cRedSide);mm[opp]=clampM(mm[opp]+1.5*dmMult*cRedOpp);
    }else{
      P.cards.push({id:p.id,n:p.n,src:p.src,minute:min});ycArr[P.side]++;
      if(cursedSide>=0){const opp=1-P.side;if(opp===cursedSide){mm[opp]=clampM(mm[opp]+0.45*dmMult);mm[P.side]=clampM(mm[P.side]-0.2*dmMult)}else{mm[P.side]=clampM(mm[P.side]-0.25*dmMult);mm[opp]=clampM(mm[opp]+0.25*dmMult)}}
    }
  };
  const runScheduledEvents=(prevMin,curMin,isET)=>{
    if(isET)return;
    for(const P of pl){
      if(P.injMin!==null&&P.injMin>prevMin&&P.injMin<=curMin&&!P.inj){
        const cand=P.active();
        if(cand.length){
          const v=pick(cand,e=>CARD_W[e.at]||.5);
          const rSet=opts.rest&&opts.rest[P.side];
          const pool=P.T.squad.filter(p=>!isOut(p)&&!(rSet&&rSet.has(p.n))&&!P.lu.some(l=>l.src===p)&&!P.subs.some(q=>q.in===p)&&(v.at==='GK'||!p.p.every(x=>x==='GK')));
          const fit=pool.filter(p=>p.p.some(x=>sectorOf(x,P.T.form)===v.sec)).sort((x,y)=>y.r-x.r);
          const found=P.subs.length<4?(fit[0]||pool.sort((x,y)=>y.r-x.r)[0]||null):null;
          const inP=found||(v.at==='GK'&&P.subs.length<4?{n:'Youth Player',r:35,p:['GK']}:null);
          P.inj={l:v,minute:curMin,dur:injDur(),inP};diag.inMatchInj++;
          if(inP){
            const bi=P.benchP.indexOf(inP);if(bi>=0)P.benchP.splice(bi,1);
            const eid=P.ti+'-inj';
            P.offs.push({id:v.id,minute:curMin,injReplaced:true});
            P.subs.push({in:inP,out:v,minute:curMin,eid,at:v.at,sec:v.sec,forced:true});
            P.players.push(build2DPlayer({id:eid,n:inP.n,r:inP.r,at:v.at,sec:v.sec,src:inP,fresh:true},P.side,v.slotIdx,{x:v.bx,y:v.by}));
          }else{
            P.offs.push({id:v.id,minute:curMin});
            mm[P.side]=clampM(mm[P.side]-1.5);mm[1-P.side]=clampM(mm[1-P.side]+1.0);styleEventDue=true;styleUrgent=true;
          }
          P._dirty=true;
        }
      }
      for(const sm of P.subMins){
        if(sm>prevMin&&sm<=curMin&&P.subs.length<4&&P.benchP.length){
          const opp=1-P.side,lead=g[P.side]-g[opp],chasing=lead<0,isLow=!!(opts.lowStakes&&opts.lowStakes[P.side]);
          const priorDiff=opts.prior?(P.side===0?opts.prior[0]-opts.prior[1]:opts.prior[1]-opts.prior[0]):0;
          const aggLead=lead+priorDiff,isFinalLike=neutral||comp==='d2po';
          const cupSafe=comp==='cup'&&!isFinalLike&&(opts.prior?(lead>=1&&aggLead>=3):lead>=2);
          const restMode=(!isFinalLike&&(lead>=3||cupSafe||(lead>=2&&curMin>=74)))||(isFinalLike&&lead>=4&&curMin>=76);
          const youthMode=(isLow&&lead>=0)||(!isFinalLike&&lead>=3&&(comp!=='cup'||aggLead>=3))||(isFinalLike&&lead>=4&&curMin>=76);
          const inP=pick(P.benchP,p=>{
            let w=p.p.some(x=>ATT_POS.includes(x))?(chasing?8:1):1;
            if(youthMode){const ag=p.age||25,gp=P.baseOvr-p.r;if(p.wonderkid)w*=18;else if(p.academy||p.isAcademy)w*=6;if(ag<=19)w*=8;else if(ag<=22)w*=4.5;else if(ag<=24)w*=2;if(lead>=3&&ag>=28)w*=0.25;if(!isLow&&lead<4){if(gp>=22)w*=0.04;else if(gp>=15)w*=0.25}}
            else{w*=Math.pow(Math.max(1,p.r-25),2.8)/1000;if(restMode&&(p.age||25)>=28)w*=0.35;if(P.baseOvr-p.r>=20)w*=0.03}
            return Math.max(0.02,w);
          });
          const outfield=P.active().filter(l=>l.at!=='GK'&&!l.fresh);
          const secs=new Set(inP.p.map(x=>sectorOf(x,P.T.form)));
          const same=outfield.filter(l=>secs.has(l.sec)),pool=same.length?same:outfield;
          if(!pool.length)continue;
          P.benchP.splice(P.benchP.indexOf(inP),1);
          const outRef=restMode||youthMode?pool.slice().sort((x,y)=>(y.r+(y.at==='ST'?3:0))-(x.r+(x.at==='ST'?3:0)))[0]:pick(pool,l=>Math.max(0.1,(95-l.r)/20)*(P.cards.some(c=>c.id===l.id)?1.6:1)*((100-(l.raw.sta||65))/50+0.6)*(chasing&&ATT_POS.includes(l.at)?0.4:1));
          const sn=P.subs.filter(q=>!q.forced).length,eid=P.ti+'-sub'+sn;
          P.offs.push({id:outRef.id,minute:curMin,subbed:true});
          P.subs.push({in:inP,out:outRef,minute:curMin,eid,at:outRef.at,sec:outRef.sec});
          P.players.push(build2DPlayer({id:eid,n:inP.n,r:inP.r,at:outRef.at,sec:outRef.sec,src:inP,fresh:true},P.side,outRef.slotIdx,{x:outRef.bx,y:outRef.by}));
          P._dirty=true;
          mm[P.side]=clampM(mm[P.side]+0.4);
        }
      }
    }
  };
  let tSec=0,matchMin=1,lastBlock=-1,_posDt=0,_lastPosSide=-1,_lastDefL=null,_tickN=0,state=null;state=kickOff(Math.random()<0.5?0:1);
  const runHalf=(endSec,isET,capMin)=>{
    while(tSec<endSec){
      const prevMin=matchMin;
      matchMin=Math.min(capMin||(isET?120:90),Math.floor(tSec/60)+1);
      const b=Math.floor((matchMin-1)/5);
      if(!isET){
        for(const P of pl){
          const cooldownOk=styleUrgent||(tSec-P.lastStyleChangeSec>=180);
          if((tSec>=P.nextStyleCheckSec||styleEventDue)&&cooldownOk){
            const opp=1-P.side,dm=P.offs.some(o=>!o.injReplaced&&!o.subbed);
            const pDiff=opts.prior?(P.side===0?opts.prior[0]-opts.prior[1]:opts.prior[1]-opts.prior[0]):0;
            const nx=chooseStyle(P.favStyle,(g[P.side]-g[opp])+pDiff,P.baseOvr-pl[opp].baseOvr,dm,b);
            if(nx.style!==P.style){ev.push({type:'style',team:P.side?'away':'home',minute:matchMin,from:P.style,to:nx.style,coach:P.T.coach.n,why:nx.why});P.style=nx.style;P.lastStyleChangeSec=tSec}
            P.nextStyleCheckSec=tSec+240+Math.random()*300;
          }
        }
        styleEventDue=false;styleUrgent=false;
      }
      if(b>lastBlock){
        for(const P of pl)for(const p of P.active())p._maxSpd=p.at==='GK'?4.5:(5.6+(eff(p,'spd',matchMin)/99)*4.0);
        if(lastBlock>=0){
          mm[0]*=0.87;mm[1]*=0.87;
          if(!neutral){if(g[0]<g[1])mm[0]+=0.30;else if(g[0]===g[1])mm[0]+=0.12}
          mm[0]=clampM(mm[0]);mm[1]=clampM(mm[1]);
          timeline.push({min:lastBlock*5+5,mm0:+mm[0].toFixed(2),mm1:+mm[1].toFixed(2),g0:g[0],g1:g[1]});
        }
        lastBlock=b;
      }
      if(matchMin>prevMin)runScheduledEvents(prevMin,matchMin,isET);
      const side=state.side,opp=1-side,P=pl[side],O=pl[opp];
      const attL=P.active(),defL=O.active();
      if(!attL.length||!defL.length){tSec+=10;continue}
      if(!attL.includes(state.carrier))state.carrier=attL[Math.floor(Math.random()*attL.length)];
      const carrier=state.carrier,ax=state.ax,ay=state.ay;
      const stA=STYLE_2D[P.style]||STYLE_2D.balanced,stD=STYLE_2D[O.style]||STYLE_2D.balanced;
      if(matchMin!==_lastMinC){_lastMinC=matchMin;_lateOpen=1.0+(clamp((matchMin-35)/55,0,1)**1.35)*0.42*_lt;_lateXg=1.0+(clamp((matchMin-45)/45,0,1)**1.2)*0.34*_lt*0.7;}
      const lateOpen=_lateOpen;
      possTicks[side]++;
      const _zi=ax<33?0:ax<67?1:2;diag.zones[_zi]++;diag.actions++;
      _posDt+=lastDt;
      if(side!==_lastPosSide||defL!==_lastDefL||((_tickN++)&1)===0){positionAll(side,ax,ay,_posDt,matchMin);syncDefs(defL);_posDt=0;_lastPosSide=side;_lastDefL=defL}
      const nd=nearestDefFast(ax,ay),defDist=nd?nd.d:30,distGoal=_hy(PITCH_W-ax,GOAL_Y-ay);
      const isWideFinal=ax>68&&(ay<20||ay>45),isBox=ax>83.5&&ay>12.4&&ay<52.6;
      const isCentralShot=distGoal<31&&(ay>14&&ay<51);
      const decEff=eff(carrier,'dec',matchMin),shtEff=eff(carrier,'sht',matchMin),pasEff=eff(carrier,'pas',matchMin);
      const drbEff=eff(carrier,'drb',matchMin);
      const drbPosMul=(carrier.at==='DM'||carrier.sec==='DEF')?0.65:((carrier.at==='AML'||carrier.at==='AMR'||carrier.at==='AMC')?1.25:1.0);
      let wPass=86*(stA.risk<1?1.06:1.0),wDrib=7.0*(stA.risk>1?1.12:0.96)*drbPosMul*(0.45+Math.max(0,drbEff-(35-_refShift))/50),wCross=0,wShoot=0;
      if(carrier.at==='GK'){wPass=96;wDrib=0;wCross=0;wShoot=0}
      else{
        const pgC=posGroup2D(carrier.at);
        const _ts=TUNE_2D.shot;
        const posShotMul=(pgC==='ST'?_ts.ST:(carrier._isCam?_ts.AMC:(carrier._isWM?_ts.WIDE_MID:(pgC==='WING'?_ts.WIDE_AM:(pgC==='MID'?_ts.MID:_ts.DEF)))))*clamp(Math.pow(qShot2D(carrier)/(P.refS||65),TUNE_2D.shotSkill),0.55,1.55)*Math.pow(star2D(carrier,_starRef),0.6)*(carrier._isST&&P.nST===1?0.74:1)*TUNE_2D.volume/(1+_spr*Math.max(0,carrier.st.shots-matchMin/40));
        const _isFB=carrier.at==='DL'||carrier.at==='DR'||carrier.at==='WBL'||carrier.at==='WBR';if(isWideFinal){wCross=(_isFB?10.5:18.0)*stA.cross*(0.75+(pasEff+_refShift)/160);wDrib*=1.25;wPass*=0.78}else if(_isFB&&ax>52&&(ay<18||ay>47)){wCross=5.0*stA.cross*(0.75+(pasEff+_refShift)/160);wPass*=0.92}
        if(isBox){
          wShoot=(defDist>5.5?7.6:4.8)*posShotMul*stA.shot*lateOpen*1.10;
          wPass*=defDist<4.5?1.35:0.94;wDrib*=0.52;
        }else if(isCentralShot&&distGoal<24){
          wShoot=4.9*posShotMul*stA.shot*lateOpen*1.09*(0.85+decEff/350);
        }else if(isCentralShot&&distGoal<31){
          wShoot=1.45*posShotMul*stA.shot*lateOpen*((shtEff+_refShift)/140)*((decEff+_refShift)<55?1.25:0.95);
        }
      }
      if(ax>82&&distGoal<16&&defDist>7.5&&!carrier._isGK){wShoot*=1.65;wPass*=0.62;wCross*=0.62}const totW=wPass+wDrib+wCross+wShoot;
      const roll=Math.random()*totW;
      let dt=4.2+Math.random()*2.6,skipFoul=false;
      const _rx=recordReplay?(side===0?ax:PITCH_W-ax):0,_ry=recordReplay?(side===0?ay:PITCH_H-ay):0,_rs=side,_rc=carrier.n;let _psPre=null;if(recordReplay){if(!replay._meta)replay._meta={};_psPre=[];for(let _si=0;_si<2;_si++){const _al=pl[_si].active();for(let _pi=0;_pi<_al.length;_pi++){const _p=_al[_pi];if(!replay._meta[_p.id])replay._meta[_p.id]=[_si,_p._isGK?1:0,_p.at,String(_p.n||'').trim().split(/\s+/).pop().slice(0,10)];const _isC=(_p===carrier);_psPre.push(_p.id,+(_isC?_rx:(_si===0?_p.x:PITCH_W-_p.x)).toFixed(1),+(_isC?_ry:(_si===0?_p.y:PITCH_H-_p.y)).toFixed(1));}}}
      if(roll<wShoot){
        skipFoul=true;
        const gk=pickGK(opp),gkEff=eff(gk,'gk',matchMin);
        diag.defDistSum+=defDist;diag.defDistCnt++;
        const angleF=clamp(goalAngleAt(ax,ay)/0.52,0.62,1.05);
        const lateXg=_lateXg;
        const homeXgMul=(side===0&&!neutral)?1.06:1.0;
        const closePress=defDist<3.5?0.78:(defDist>8&&distGoal<16?1.10:1.0);
        const asst=(state.lastPasser&&state.lastPasser!==carrier&&state.passAge<=2&&Math.random()<_astP*(state.lastPasser._isST?_stA2:state.lastPasser._isCam?_amcA:1))?state.lastPasser:null;
        const asstQ=asst?(0.65*eff(asst,'pas',matchMin)+0.35*eff(asst,'dec',matchMin)):65;
        const asstMul=asst?clamp((asstQ/(65-_refShift))**0.45,0.84,1.20):1.0;
        const baseXg=0.75*Math.exp(-distGoal*0.080)*closePress*lateXg*homeXgMul*asstMul;
        const spdEdge=nd?clamp((eff(carrier,'spd',matchMin)-eff(nd.p,'spd',matchMin))*0.008,-0.06,0.14):0.05;
        const blkP=nd?clamp((nd.d<3.5?0.48:nd.d<6.0?0.32:nd.d<9.0?0.20:0.10)*(0.7+eff(nd.p,'def',matchMin)/165)*(1-spdEdge*0.8),0.06,0.54):0.06;
        const blocked=Math.random()<blkP;
        const sRat=((0.60*shtEff+0.22*decEff+0.10*eff(carrier,'hld',matchMin)+0.08*eff(carrier,'spd',matchMin))/Math.max(20,0.74*gkEff+0.16*eff(gk,'dec',matchMin)+0.10*eff(gk,'phy',matchMin)));
        const rawXg=clamp(baseXg*angleF*(sRat**TUNE_2D.finish)*Math.pow(star2D(carrier,_starRef),_sfin)*_conv,0.010,0.64);
        const onTP=clamp(0.24+((shtEff+_refShift)/280),0.22,0.56);
        if(rawXg>onTP*0.98)diag.xgClip++;
        const effRaw=Math.min(rawXg,onTP*0.98);
        const xg=clamp(effRaw*(1-blkP),0.008,0.78);
        const onT=!blocked&&Math.random()<onTP;
        const isGoal=onT&&Math.random()<clamp(effRaw/onTP,0.01,0.98);
        ball={vx:0,vy:0,speed:26+shtEff*0.12,z:distGoal>18?1.8:0.8,mode:'shot'};
        if(recordReplay){const _ws=wC(side,ax,ay);lastTxt=`${carrier.n} shot (${_ws[0]},${_ws[1]}) ${isGoal?'GOAL!':blocked?'blocked':onT?'saved':'wide'} (xG ${xg.toFixed(2)})`}recShot(side,carrier,ax,ay,xg,isGoal,'foot',matchMin,asst,onT,blocked,!!state.fromReb);
        if(isGoal){state=kickOff(opp);dt=12}
        else if(blocked){
          nd.p.st.blocks++;if(recordReplay){const _wb=wC(side,ax,ay);lastTxt=`BLOCKED! ${nd.p.n} deflected ${carrier.n}'s shot (${_wb[0]},${_wb[1]})`}
          if(Math.random()<0.36*_cor){state=takeCorner(side,matchMin);dt=9}
          else if(Math.random()<0.18){
            const rx=clamp(ax+(Math.random()*6-3),66,92),ry=clamp(ay+(Math.random()*10-5),10,55);
            const rAtt=pick(attL.filter(p=>p.at!=='GK'),p=>Math.max(1,(100-_hy(p.x-rx,p.y-ry))*0.6+eff(p,'spd',matchMin)*0.2+eff(p,'dec',matchMin)*0.2));
            const attWin=rAtt&&Math.random()<(eff(rAtt,'spd',matchMin)+eff(rAtt,'dec',matchMin))/(eff(rAtt,'spd',matchMin)+eff(rAtt,'dec',matchMin)+eff(nd.p,'def',matchMin)+eff(nd.p,'spd',matchMin));
            ball={vx:0,vy:0,speed:7,z:0.2,mode:'loose'};
            if(recordReplay)lastTxt=`DEFLECTION! ${attWin?rAtt.n:nd.p.n} won loose ball off block`;state=attWin?{side,carrier:rAtt,ax:rx,ay:ry,lastPasser:null,passAge:99,fromReb:true}:{side:opp,carrier:nd.p,ax:PITCH_W-nd.x,ay:PITCH_H-nd.y,lastPasser:null,passAge:99};dt=2.8;
          }else{ball={vx:0,vy:0,speed:5,z:0,mode:'carry'};state={side:opp,carrier:nd.p,ax:PITCH_W-nd.x,ay:PITCH_H-nd.y,lastPasser:null,passAge:99};dt=8}
        }else if(onT){
          ext.saves[opp]++;gk.st.saves++;diag.saveCnt++;
          if(Math.random()<0.42*_cor){state=takeCorner(side,matchMin);dt=9}
          else if(Math.random()<0.14){
            const rx=clamp(91-Math.random()*9,81,94),ry=clamp(GOAL_Y+(Math.random()*16-8),18,47);
            const rAtt=pick(attL.filter(p=>p.at!=='GK'),p=>Math.max(1,(100-_hy(p.x-rx,p.y-ry))*0.6+eff(p,'spd',matchMin)*0.2+eff(p,'dec',matchMin)*0.2));
            const rDef=nearestDefFast(rx,ry)?.p||gk;
            const attWin=rAtt&&Math.random()<(eff(rAtt,'spd',matchMin)+eff(rAtt,'dec',matchMin)+eff(rAtt,'hld',matchMin))/(eff(rAtt,'spd',matchMin)+eff(rAtt,'dec',matchMin)+eff(rAtt,'hld',matchMin)+eff(rDef,'def',matchMin)+eff(rDef,'spd',matchMin)+eff(rDef,'dec',matchMin)+12);
            ball={vx:0,vy:0,speed:9,z:0.4,mode:'loose'};
            if(recordReplay)lastTxt=`REBOUND! ${attWin?rAtt.n:rDef.n} won loose ball off parry`;state=attWin?{side,carrier:rAtt,ax:rx,ay:ry,lastPasser:null,passAge:99,fromReb:true}:{side:opp,carrier:rDef,ax:rDef.x,ay:rDef.y,lastPasser:null,passAge:99};dt=2.5;
          }else{ball={vx:0,vy:0,speed:4,z:0,mode:'carry'};state={side:opp,carrier:gk,ax:6,ay:GOAL_Y,lastPasser:null,passAge:99};dt=8.5}
        }else{ball={vx:0,vy:0,speed:0,z:0,mode:'carry'};state=Math.random()<0.11*_cor?takeCorner(side,matchMin):{side:opp,carrier:gk,ax:6,ay:GOAL_Y,lastPasser:null,passAge:99};dt=10}
      }else if(roll<wShoot+wCross){
        skipFoul=true;
        if(recordReplay){const _wc=wC(side,ax,ay);lastTxt=`${carrier.n} crossed (${_wc[0]},${_wc[1]})`}ext.crosses[side]++;carrier.st.crosses++;diag.crAtt++;
        const boxTargets=attL.filter(p=>p!==carrier&&p.at!=='GK'&&p.x>58);
        const tgt=pick(boxTargets.length?boxTargets:attL.filter(p=>p!==carrier),p=>{
          const pg=posGroup2D(p.at);
          return Math.max(0.05,(pg==='ST'?1.18:pg==='WING'?0.88:pg==='MID'?1.00:0.65)*((Math.max(15,eff(p,'hed',matchMin))/65)**1.85));
        });
        const defAir=defL.filter(p=>p.at!=='GK').sort((x,y)=>eff(y,'hed',matchMin)+eff(y,'def',matchMin)-(eff(x,'hed',matchMin)+eff(x,'def',matchMin)));
        const marker=defAir[Math.floor(Math.random()*Math.min(3,Math.max(1,defAir.length)))]||pickGK(opp);
        const gk=pickGK(opp);
        const crossQ=eff(carrier,'pas',matchMin)*0.65+eff(carrier,'dec',matchMin)*0.25+eff(carrier,'spd',matchMin)*0.10;
        if(tgt&&Math.random()<clamp((eff(gk,'gk',matchMin)*0.6+eff(gk,'phy',matchMin)*0.4)/(crossQ+eff(gk,'gk',matchMin)*2.0+35),0.12,0.34)){
          if(recordReplay)lastTxt=`GK ${gk.n} claimed ${carrier.n}'s cross`;state={side:opp,carrier:gk,ax:6,ay:GOAL_Y,lastPasser:null,passAge:99};dt=7;
        }else if(tgt){
          ext.aerials[side]++;ext.aerials[opp]++;diag.aerAtt++;tgt.st.aerials++;marker.st.aerials++;
          const aP=eff(tgt,'hed',matchMin)*0.72+eff(tgt,'phy',matchMin)*0.28+(crossQ-(62-_refShift))*0.55;
          const dP=eff(marker,'hed',matchMin)*0.45+eff(marker,'phy',matchMin)*0.30+eff(marker,'def',matchMin)*0.25+(76-_refShift);
          if(Math.random()<clamp(aP/(aP+dP),0.10,0.35)){
            ext.aerialsOk[side]++;tgt.st.aerialsOk++;diag.aerOk++;ext.crossesOk[side]++;diag.crOk++;
            const sx=88+Math.random()*7,sy=26+Math.random()*13;
            const sRat=eff(tgt,'hed',matchMin)/Math.max(25,eff(gk,'gk',matchMin));
            const xg=clamp(0.066*(sRat**1.05)*((crossQ/(68-_refShift))**1.20),0.009,0.19);
            const onTP=clamp(0.24+(eff(tgt,'hed',matchMin)/360),0.20,0.45),onT=Math.random()<onTP;
            const isGoal=onT&&Math.random()<clamp(xg/onTP,0.02,0.74);
            if(recordReplay){const _wh=wC(side,sx,sy);lastTxt=`CROSS! ${carrier.n} -> ${tgt.n} header (${_wh[0]},${_wh[1]}) ${isGoal?'GOAL!':onT?'saved':'wide'} (xG ${xg.toFixed(2)})`}recShot(side,tgt,sx,sy,xg,isGoal,'header',matchMin,carrier,onT,false);
            if(isGoal){state=kickOff(opp);dt=12}
            else if(onT){ext.saves[opp]++;gk.st.saves++;diag.saveCnt++;state=Math.random()<0.34?takeCorner(side,matchMin):{side:opp,carrier:gk,ax:6,ay:GOAL_Y,lastPasser:null,passAge:99};dt=8}
            else{state={side:opp,carrier:gk,ax:6,ay:GOAL_Y,lastPasser:null,passAge:99};dt=9}
          }else{
            if(recordReplay)lastTxt=`${marker.n} beat ${tgt.n} in the air & cleared cross`;ext.aerialsOk[opp]++;marker.st.aerialsOk++;
            state=Math.random()<0.28*_cor?takeCorner(side,matchMin):{side:opp,carrier:marker,ax:14,ay:clamp(GOAL_Y+(Math.random()*24-12),10,55),lastPasser:null,passAge:99};dt=7;
          }
        }
      }else if(roll<wShoot+wCross+wDrib){
        const nx=clamp(ax+(isWideFinal?6:8)+Math.random()*5,6,92);
        const ny=clamp(isWideFinal?(ay+(GOAL_Y-ay)*0.15):(ay+(Math.random()*12-6)),4,61);
        if(nd&&nd.d<8.0){
          ext.dribbles[side]++;carrier.st.dribbles++;diag.drbAtt++;
          const aD=eff(carrier,'drb',matchMin)*0.50+eff(carrier,'spd',matchMin)*0.35+eff(carrier,'hld',matchMin)*0.15+(eff(carrier,'hld',matchMin)-(65-_refShift))*0.35*_hold;
          const dD=eff(nd.p,'def',matchMin)*0.45+eff(nd.p,'spd',matchMin)*0.30+eff(nd.p,'phy',matchMin)*0.25;
          const boxFoulMul=isBox?0.11*_pen:1.0;
          const foulP=((SIM.foulBase??24.5)/950)*stD.foul*(derby==='big'?1.12:derby==='small'?1.07:1.0)*1.68*boxFoulMul;
          if(Math.random()<foulP){
            fouls[opp]++;
            const alreadyB=O.cards.some(c=>c.id===nd.p.id);
            const yRate=((SIM.foulYellowRate??16.5)/100)*(derby==='big'?1.18:derby==='small'?1.08:1.0)*(alreadyB?yel2Mult:1.0);
            const rRate=((SIM.foulRedRate??0.18)/100)*(derby==='big'?1.30:derby==='small'?1.15:1.0)*1.35;
            if(Math.random()<rRate)issueCard(O,nd.p,matchMin,true);
            else if(Math.random()<yRate)issueCard(O,nd.p,matchMin,false);
            skipFoul=true;state=isBox?takePenalty(side,matchMin):takeFreeKick(side,ax,ay,matchMin);dt=10;
          }else if(Math.random()<clamp(aD/(aD+dD)+0.04,0.26,0.78)){
            if(recordReplay){const _wd=wC(side,nx,ny);lastTxt=`${carrier.n} dribbled to (${_wd[0]},${_wd[1]})`}ext.dribblesOk[side]++;carrier.st.dribblesOk++;diag.drbOk++;
            state={side,carrier,ax:nx,ay:ny,lastPasser:state.lastPasser,passAge:state.passAge+1};dt=4.5;
          }else{
            if(recordReplay){const _wt=wC(opp,PITCH_W-nd.x,PITCH_H-nd.y);lastTxt=`TACKLE! ${nd.p.n} stripped ${carrier.n} (${_wt[0]},${_wt[1]})`}ext.tackles[opp]++;nd.p.st.tackles++;
            state={side:opp,carrier:nd.p,ax:PITCH_W-nd.x,ay:PITCH_H-nd.y,lastPasser:null,passAge:99};dt=5;
          }
        }else{
          if(recordReplay){const _wc=wC(side,nx,ny);lastTxt=`${carrier.n} carried ball forward (${_wc[0]},${_wc[1]})`}state={side,carrier,ax:nx,ay:ny,lastPasser:state.lastPasser,passAge:state.passAge+1};dt=4.5;
        }
      }else{
        ext.passes[side]++;carrier.st.passes++;
        let _mc=0,_wSum=0;const _nWA=P.noWingAtt;
        for(let i=0;i<attL.length;i++){
          const p=attL[i];if(p===carrier)continue;
          const dxp=p.x-ax,dyp=p.y-ay,d2p=dxp*dxp+dyp*dyp;
          let w=0.05;
          if(d2p>=4){
            const dist=Math.sqrt(d2p),pg=p._pg;
            const fwd=dxp>0?(1.08+(dxp>22.8?0.95:dxp/24)*stA.risk)*p._spdMul:(ax>62?0.92:0.75);
            const safe=d2p<324?1.75:d2p<784?0.95:0.34;
            const _dyA=dyp<0?-dyp:dyp,lane=_dyA<16?1.25:_dyA<28?0.96:0.65;
            let op=nearestDefDistFast(p.x,p.y);
            const _tf=TUNE_2D.feed;
            let roleBoost=1.0;
            if(ax>50){
              roleBoost=pg===0?_tf.ST*(P.nST===1?0.78:1):p._isCam?_tf.AMC:pg===1?_tf.WIDE:pg===2?_tf.MID:1.0;
              if(pg<3)roleBoost*=clamp(Math.pow(qAtt2D(p)/(P.refA||65),TUNE_2D.feedSkill),0.55,1.70)*star2D(p,_starRef)/(1+_spr*0.6*Math.max(0,p.st.shots-matchMin/40));
            }
            if(ax>42&&(p.at==='DL'||p.at==='DR'||p._isWB)&&p.x>42)roleBoost*=1.65;w=fwd*safe*lane*op*roleBoost*(p._isGK?0.18:1);if(w<0.05)w=0.05;
          }
          _matesBuf[_mc]=p;_pwBuf[_mc]=w;_wSum+=w;_mc++;
        }
        let rec=_matesBuf[_mc-1],_rr=Math.random()*_wSum;
        for(let i=0;i<_mc;i++){_rr-=_pwBuf[i];if(_rr<=0){rec=_matesBuf[i];break}}
        const isThrough=(rec.x>ax&&rec.x>50&&rec.x>_offLine+1.5&&!rec._isGK);
        if(isThrough){
          const attIq=eff(rec,'dec',matchMin)*0.6+eff(rec,'spd',matchMin)*0.4;
          const offDef=nearestDefFast(rec.x,rec.y)?.p||defL.find(d=>!d._isGK)||defL[0];
          const defIq=eff(offDef,'dec',matchMin)*0.5+eff(offDef,'def',matchMin)*0.5;
          if(Math.random()<clamp(0.013+(defIq-attIq)*0.0008,0.005,0.032)){
            if(recordReplay){const _wo=wC(side,rec.x,rec.y);lastTxt=`${rec.n} offside (${_wo[0]},${_wo[1]})`;replay.push({t:tSec,m:matchMin,bx:+_rx.toFixed(1),by:+_ry.toFixed(1),s:_rs,c:_rc,bv:+ball.speed.toFixed(1),bz:+ball.z.toFixed(1),bm:'offside',txt:lastTxt})}
            ext.offsides[side]++;
            const gk=pickGK(opp);
            state={side:opp,carrier:gk,ax:Math.min(35,PITCH_W-rec.x),ay:PITCH_H-rec.y,lastPasser:null,passAge:99};dt=9;lastDt=dt;
            tSec+=dt;continue;
          }
        }
        const dist=_hy(rec.x-ax,rec.y-ay);
        diag.passDist[dist<18?0:dist<32?1:2]++;diag.passZAtt[_zi]++;
        let closeInt=null,closeDist=999;
        const _sw=Math.abs(rec.y-ay)>26&&dist>22,_drivMax=26+clamp((eff(carrier,'pas',matchMin)-(60-_refShift))*0.20,0,6.5);
        const isLofted=_sw||dist>_drivMax;
        const bSpd=isLofted?(10.0+eff(carrier,'pas',matchMin)*0.12):(11.0+eff(carrier,'pas',matchMin)*0.16);
        const bZ=isLofted?clamp(1.6+(dist-26)*0.11,1.6,4.8):0;
        const bVx=dist>0.1?((rec.x-ax)/dist)*bSpd:0,bVy=dist>0.1?((rec.y-ay)/dist)*bSpd:0;
        ball={vx:bVx,vy:bVy,speed:bSpd,z:bZ,mode:isLofted?'lofted':'ground'};
        const _sdx=rec.x-ax,_sdy=rec.y-ay,_sl2=_sdx*_sdx+_sdy*_sdy;let _cd2=closeDist*closeDist;
        for(let i=0;i<_defLen;i++){
          const rx=_defX[i],ry=_defY[i];
          const t=_sl2<0.01?0:((rx-ax)*_sdx+(ry-ay)*_sdy)/_sl2;
          if(t<=0.12||t>=0.95||(isLofted&&t>0.20&&t<0.78))continue;
          const ex=rx-(ax+t*_sdx),ey=ry-(ay+t*_sdy),d2=ex*ex+ey*ey;
          if(d2<_cd2){_cd2=d2;closeInt=_defP[i]}
        }
        closeDist=closeInt?Math.sqrt(_cd2):999;
        const pressPen=nd&&nd.d<4.0?clamp(6-(eff(carrier,'hld',matchMin)-(65-_refShift))*0.3*_hold,0,14):0;
        const pQ=eff(carrier,'pas',matchMin)*0.55+eff(carrier,'dec',matchMin)*0.25+eff(carrier,'hld',matchMin)*0.20-Math.max(0,dist-20)*0.42-pressPen;
        let intProb=0.045+Math.max(0,dist-26)*0.007;
        if(closeInt&&closeDist<5.8){
          const iQ=eff(closeInt,'def',matchMin)*0.45+eff(closeInt,'dec',matchMin)*0.30+eff(closeInt,'spd',matchMin)*0.25;
          intProb+=clamp((5.8-closeDist)/20,0.02,0.22)*(iQ/Math.max(30,pQ+20));
        }
        const zMul=_zi===0?0.72:_zi===1?1.28:1.72;
        const _defInt=nd?clamp(1+(eff(nd.p,'def',matchMin)-(65-_refShift))*0.006,0.75,1.25):1;intProb=clamp(intProb*zMul*(1+(65-_refShift-pQ)*0.011)*_defInt,0.020,0.52);
        if(Math.random()<intProb){
          const interceptor=(closeInt&&closeDist<9.5)?closeInt:(nd?.p||pickGK(opp));
          if(closeInt&&closeDist<3.6&&Math.random()<0.50){ext.interceptions[opp]++;interceptor.st.interceptions++}
          if(recordReplay){const _wi=wC(opp,interceptor.x,interceptor.y);lastTxt=`${interceptor.n} intercepted ${carrier.n}'s pass (${_wi[0]},${_wi[1]})`}
          ball={vx:0,vy:0,speed:4,z:0,mode:'carry'};
          state={side:opp,carrier:interceptor,ax:interceptor.x,ay:interceptor.y,lastPasser:null,passAge:99};dt=4.5;
        }else{
          if(recordReplay){const _wp=wC(side,rec.x,rec.y);lastTxt=`${carrier.n} ${isLofted?'lofted':'passed'} -> ${rec.n} (${_wp[0]},${_wp[1]}, z:${bZ.toFixed(1)})`}ext.passesOk[side]++;carrier.st.passesOk++;diag.passZOk[_zi]++;
          state={side,carrier:rec,ax:rec.x,ay:rec.y,lastPasser:carrier,passAge:0};dt=clamp(2.8+dist/Math.max(8,bSpd)*2.0,3.4,7.4);
        }
      }
      if(!isET&&!skipFoul){
        const boxFoulMul=isBox?0.095*_pen:1.0;
        const fBase=(SIM.foulBase??24.5)/950*dt*0.19*boxFoulMul;
        if(Math.random()<fBase*stD.foul*(derby==='big'?1.10:derby==='small'?1.06:1.0)&&defL.length>1){
          const fouler=pickFouler(defL,O);
          if(fouler){if(recordReplay){const _wf=wC(side,ax,ay);lastTxt=`FOUL by ${fouler.n} (${_wf[0]},${_wf[1]})`}
            fouls[opp]++;
            const alreadyB=O.cards.some(c=>c.id===fouler.id);
            const yRate=((SIM.foulYellowRate??16.5)/100)*(derby==='big'?1.18:derby==='small'?1.08:1.0)*(alreadyB?yel2Mult:1.0);
            const rRate=((SIM.foulRedRate??0.18)/100)*(derby==='big'?1.30:derby==='small'?1.15:1.0)*1.35;
            if(Math.random()<rRate)issueCard(O,fouler,matchMin,true);
            else if(Math.random()<yRate)issueCard(O,fouler,matchMin,false);
            state=isBox?takePenalty(side,matchMin):takeFreeKick(side,ax,ay,matchMin);dt=9;
          }
        }
      }
      if(recordReplay){const _tx=lastTxt||_rc;let _ex=(state.side===0?state.ax:PITCH_W-state.ax),_ey=(state.side===0?state.ay:PITCH_H-state.ay),_es=state.side;if(_tx.includes('GOAL!')){_ex=_rs===0?99.5:0.5;_ey=clamp(_ry,29.5,35.5);_es=_rs}else if(/shot.*(saved|wide)|CROSS!.*(saved|wide)/.test(_tx)){_ex=_rs===0?96.2:3.8;_ey=clamp(32.5+(_ry-32.5)*0.18,26,39)}replay.push({t:tSec,dt:+Math.max(1.0,Math.min(14,dt)).toFixed(2),m:matchMin,bx:+_rx.toFixed(1),by:+_ry.toFixed(1),ex:+_ex.toFixed(1),ey:+_ey.toFixed(1),s:_rs,es:_es,c:_rc,bv:+ball.speed.toFixed(1),bz:+ball.z.toFixed(1),bm:ball.mode,txt:_tx,ps:_psPre});}
      lastDt=dt;tSec+=dt;
    }
  };
  const htStop=120+Math.floor(Math.random()*120);
  const ftStop=240+Math.floor(Math.random()*240);
  runHalf(2700+htStop,false,45);
  tSec=2700;state=kickOff(1);
  runHalf(5400+ftStop,false,90);
  let et=false,penSO=null;
  if(opts.needWinner){
    const prior=opts.prior||[0,0];
    if(prior[0]+g[0]===prior[1]+g[1]){
      et=true;tSec=5400;mm[0]*=0.6;mm[1]*=0.6;
      runHalf(6300,true,105);tSec=6300;state=kickOff(0);runHalf(7200,true,120);
      if(prior[0]+g[0]===prior[1]+g[1]){
        const prOf=(s0,s1)=>{
          const pSc=p=>eff(p,'stp',120)*0.52+eff(p,'sht',120)*0.28+eff(p,'dec',120)*0.20;
          const atk=pl[s0].active().filter(p=>p.at!=='GK').sort((x,y)=>pSc(y)-pSc(x)).slice(0,5);
          const tA=atk.length?atk.reduce((s,p)=>s+pSc(p),0)/atk.length:65;
          const gE=eff(pickGK(s1),'gk',120);
          return clamp(0.76+(tA-gE)*0.0038,0.55,0.90);
        };
        const pr0=prOf(0,1),pr1=prOf(1,0);let p0=0,p1=0;
        for(let k=0;k<5;k++){if(Math.random()<pr0)p0++;if(p0-p1>(5-k)||p1-p0>(4-k))break;if(Math.random()<pr1)p1++;if(Math.abs(p0-p1)>(4-k))break}
        while(p0===p1){if(Math.random()<pr0)p0++;if(Math.random()<pr1)p1++}
        penSO=[p0,p1];
      }
    }
  }
  const endMin=et?120:90;
  for(const P of pl){
    const nm=P.side?'away':'home';
    if(P.inj)ev.push({type:'injury',team:nm,minute:P.inj.minute,player:P.inj.l.n,player_id:P.inj.l.id,dur:P.inj.dur,player_in:P.inj.inP?P.inj.inP.n:null});
    for(const q of P.subs)ev.push({type:'sub',forced:!!q.forced,team:nm,minute:q.minute,player_in:q.in.n,player_out:q.out.n,in_id:q.eid,in_src:q.in,in_at:q.at,in_sec:q.sec,out_id:q.out.id,out_at:q.out.at});
    if(P.red)ev.push({type:'red_card',team:nm,minute:P.red.minute,player:P.red.l.n,player_id:P.red.l.id});
    for(const c of P.cards){ev.push({type:'yellow',team:nm,minute:c.minute,player:c.n,player_id:c.id});if(c.second)ev.push({type:'second_yellow',team:nm,minute:c.second,player:c.n,player_id:c.id})}
  }
  ev.sort((x,y)=>x.minute-y.minute);
  const totPoss=Math.max(1,possTicks[0]+possTicks[1]);
  const secAvg=[0,1].map(sd=>{
    const o={GK:0,DEF:0,MID:0,ATT:0},c={GK:0,DEF:0,MID:0,ATT:0};
    for(const p of pl[sd].players.slice(0,11)){const v=p.r*p.oopMul;o[p.sec]+=v;c[p.sec]++}
    for(const k of['GK','DEF','MID','ATT'])o[k]=c[k]?o[k]/c[k]:50;
    return o;
  });
  const s={share:[possTicks[0]/totPoss,possTicks[1]/totPoss],chances:[ext.shots[0],ext.shots[1]],xg:[ext.xg[0],ext.xg[1]],fouls:[fouls[0],fouls[1]],styles:[pl[0].startStyle,pl[1].startStyle],sec:secAvg};
  const played=pl.map(P=>{
    const offMap=new Map();for(const o of P.offs)offMap.set(o.id,Math.min(offMap.get(o.id)||999,o.minute));
    const entries=[];
    for(const p of P.players){
      const subRec=P.subs.find(q=>q.eid===p.id);
      const startM=subRec?subRec.minute:0,em=Math.min(endMin,offMap.get(p.id)||endMin);
      entries.push({src:p.src,id:p.id,at:p.at,sec:p.sec,starter:!subRec,mins:Math.max(1,em-startM),st2d:p.st});
    }
    return{starters:P.lu.map(l=>l.src),subs:P.subs.map(q=>q.in),entries};
  });
  for(let si=0;si<2;si++){const fn=pl[si].T.form||'4-4-2',cur=diag.formStats[fn]||(diag.formStats[fn]={m:0,gf:0,ga:0});cur.m++;cur.gf+=g[si];cur.ga+=g[1-si]}
  const motm=computeMatchRatings(pl.map((P,si)=>({side:si,entries:played[si].entries})),g,s,ev,endMin,penSO);
  return{home_goals:g[0],away_goals:g[1],events:ev,stats:s,statsBase:s,pen:[{},{}],derby,et,penSO,played,timeline,motm,extStats:ext,shotMap,diag,replay:recordReplay?(replay._ev=ev,replay._g=[g[0],g[1]],replay._s=s,replay._ext=ext,replay):null};
}
const _EXT2D_KEYS=['shots','sot','passes','passesOk','crosses','dribbles','tackles','interceptions','aerials','aerialsOk','corners','freeKicks','pens','offsides','blocks','saves'];
function packP2D(played){if(!played||played.length!==2)return null;return played.map(sd=>(sd.entries||[]).map(e=>{const q=e.st2d||{};return[e.src?e.src.n:'Youth',e.at||'',e.mins||0,+(e.pts||0).toFixed(1),q.shots||0,q.sot||0,+(q.xg||0).toFixed(2),q.passes||0,q.passesOk||0,q.crosses||0,q.dribbles||0,q.dribblesOk||0,q.tackles||0,q.interceptions||0,q.aerials||0,q.aerialsOk||0,q.blocks||0,q.saves||0]}))}
function packExt2D(ex){if(!ex)return null;const out=[];for(const s of[0,1])for(const k of _EXT2D_KEYS)out.push(ex[k]?ex[k][s]:0);return out}
function runMatchSim(h,a,derby,opts={}){
  if(opts.recordReplay&&SIM.matchEngine!=='classic'&&SIM.matchEngine!=='old2d'&&typeof simulateCM2D==='function')return simulateCM2D(h,a,derby,opts);
  const use2D=(SIM.matchEngine!=='classic')&&(typeof simulate2D==='function');
  return use2D?simulate2D(h,a,derby,opts):simulate(h,a,derby,opts);
}
