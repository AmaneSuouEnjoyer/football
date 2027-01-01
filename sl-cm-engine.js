// sl-cm-engine.js — v2 Real CM 03/04 Tactical Spatial Engine (5 Hz, single source of truth)
(function(){
  'use strict';
  const PW=100,PH=65,GY=32.5,G_TOP=28.84,G_BOT=36.16,G_H=2.44,B_RAD=0.25;
  const HZ=5,DT=0.20,STRIDE=50;
  const STY={
    attacking:{push:6,dOff:3.5,pressAx:74,passUrg:0.08,foul:1.08},
    possessive:{push:2,dOff:1.5,pressAx:64,passUrg:-0.10,foul:0.86},
    defensive:{push:-6,dOff:-4.0,pressAx:46,passUrg:0.06,foul:1.08},
    balanced:{push:0,dOff:0.0,pressAx:58,passUrg:0.0,foul:1.0}
  };
  const SH_ROLE={ST:1.45,WING:1.55,AMC:1.55,WM:1.20,MID:1.15,DM:0.50,FB:0.28,DC:0.20,GK:0.0};
  const ROLE_SETTING={ST:'cmRoleST',WING:'cmRoleWing',AMC:'cmRoleAMC',WM:'cmRoleWM',MID:'cmRoleMID',DM:'cmRoleDM',FB:'cmRoleFB',DC:'cmRoleDC'};
  const cl=(v,a,b)=>v<a?a:(v>b?b:v);
  const d2=(x1,y1,x2,y2)=>{const a=x2-x1,b=y2-y1;return a*a+b*b};
  const ds=(x1,y1,x2,y2)=>{const a=x2-x1,b=y2-y1;return Math.sqrt(a*a+b*b)};
  const rnd=(a,b)=>a+Math.random()*(b-a);
  const segD2=(x1,y1,x2,y2,px,py)=>{
    const dx=x2-x1,dy=y2-y1,l2=dx*dx+dy*dy;
    if(l2<0.0001){const a=px-x1,b=py-y1;return a*a+b*b}
    let t=((px-x1)*dx+(py-y1)*dy)/l2;if(t<0)t=0;else if(t>1)t=1;
    const ex=px-(x1+t*dx),ey=py-(y1+t*dy);return ex*ex+ey*ey;
  };
  const lerpA=(a,b,t)=>{let d=b-a;if(d>3.14159265)d-=6.28318531;else if(d<-3.14159265)d+=6.28318531;return a+d*t};
  const posGrp=p=>p==='ST'?'ST':(p==='AML'||p==='AMR'||p==='ML'||p==='MR')?'WING':(p==='GK'?'GK':(p==='DC'||p==='DL'||p==='DR'||p==='WBL'||p==='WBR')?'DEF':'MID');
  const exactKey=p=>p==='ST'?'ST':(p==='AML'||p==='AMR')?'WING':p==='AMC'?'AMC':(p==='ML'||p==='MR')?'WM':(p==='MC'||p==='DM')?'MID':(p==='DL'||p==='DR'||p==='WBL'||p==='WBR')?'FB':'DC';
  const roleShKey=p=>p==='ST'?'ST':(p==='AML'||p==='AMR')?'WING':p==='AMC'?'AMC':(p==='ML'||p==='MR')?'WM':p==='MC'?'MID':p==='DM'?'DM':(p==='DL'||p==='DR'||p==='WBL'||p==='WBR')?'FB':p==='GK'?'GK':'DC';
  const shortN=s=>String(s||'Player').trim().split(/\s+/).pop().slice(0,11);
  const goalAng=(ax,ay)=>Math.abs(Math.atan2(G_BOT-ay,100-ax)-Math.atan2(G_TOP-ay,100-ax));

  window.simulateCM2D=function simulateCM2D(h,a,derby,opts={}){
    const comp=opts.comp||'league',neutral=!!opts.neutral,recordReplay=!!opts.recordReplay,recordHighlights=!!opts.recordHighlights&&!recordReplay,recordTape=recordReplay||recordHighlights,recordShots=!!opts.recordShots,audit=!!opts.audit;
    const isOut=p=>p.inj>0||(comp==='cup'?p.cupSus>0:p.sus>0);
    const crowdAdj=opts.crowdAdj||0;
    const derbyFoul=derby==='big'?1.14:derby==='small'?1.07:1.0;
    const derbyY=derby==='big'?1.15:derby==='small'?1.08:1.0;
    const derbyR=derby==='big'?1.28:derby==='small'?1.12:1.0;
    const injP=derby==='big'?0.26:derby==='small'?0.22:0.19;
    const cursedSide=(opts.curse&&opts.curse.cursed!==null&&opts.curse.cursed!==undefined)?(opts.curse.cursed===h?0:opts.curse.cursed===a?1:-1):-1;
    const dmMult=derby==='big'?1.35:derby==='small'?1.15:1.0;
    const lastCon=[-99,-99];
    const _sim=(typeof SIM!=='undefined'&&SIM)?SIM:{};
    const _cv=(k,d)=>{const v=+_sim[k];return Number.isFinite(v)?v:d};
    const _mul=(k,d=1)=>cl(_cv(k,d)/d,0,4);
    const shotVol=_cv('cmShotVolume',1),finish=_cv('cmFinish',1),gkMul=_cv('cmGK',1),passMul=_cv('cmPass',1),dribbleMul=_cv('cmDribble',1),crossMul=_cv('cmCross',1),cornerMul=_cv('cmCorner',1),penaltyMul=_cv('cmPenalty',1),offsideMul=_cv('cmOffside',1),staminaMul=_cv('cmStamina',1),lateMul=_cv('cmLate',1),starMul=_cv('cmStar',1),goalShare=_cv('cmGoalShare',0),assistChance=_cv('cmAssist',1);
    const formMul=_mul('formUnderdogMul',1.15);
    const foulScale=_mul('foulBase',24.5),yellowScale=_mul('foulYellowRate',16.5),redScale=_mul('foulRedRate',0.18);
    const derbyScale=derby==='big'?_mul('derbyBigMult',4):derby==='small'?_mul('derbySmallMult',2.5):1;
    const _clampM=x=>Math.max(-10,Math.min(10,x));
    const _onGoalMom=(scS,m)=>{const opp=1-scS,wasB=g[scS]<g[opp],nd=g[scS]-g[opp];let bo=2.4;if(m-lastCon[scS]<=20&&(lastCon[scS]<=35||wasB))bo+=2.0;if(m>=46&&m<=58)bo+=wasB?2.3:1.0;if(nd===0||(wasB&&nd>=0))bo+=0.8;else if(wasB&&nd<0)bo+=0.6;if(nd>=3)bo=0;const cB=cursedSide>=0?(scS===cursedSide?1.5:1.15):1.0;const cH=cursedSide>=0?(scS===cursedSide?1.25:0.85):1.0;mm[scS]=_clampM(mm[scS]+bo*dmMult*derbyScale*cB);let hi=(opp===0&&!neutral)?-1.2:-2.0;if(wasB&&m>=46&&m<=58)hi-=0.5;if(g[opp]-g[scS]>=2)hi*=0.50;if(nd>=3)hi*=0.35;mm[opp]=_clampM(mm[opp]+hi*dmMult*derbyScale*cH);lastCon[opp]=m;};

    const g=[0,0],fouls=[0,0],ycArr=[0,0],rcArr=[0,0],possT=[0,0],mm=[0,0];
    const ext={
      passes:[0,0],passesOk:[0,0],crosses:[0,0],crossesOk:[0,0],
      dribbles:[0,0],dribblesOk:[0,0],tackles:[0,0],interceptions:[0,0],
      aerials:[0,0],aerialsOk:[0,0],corners:[0,0],freeKicks:[0,0],
      pens:[0,0],offsides:[0,0],shots:[0,0],sot:[0,0],blocks:[0,0],saves:[0,0],xg:[0,0]
    };
    const diag={
      footIn:0,footOut:0,header:0,fk:0,pen:0,
      shByPos:{ST:0,WING:0,MID:0,DEF:0},gByPos:{ST:0,WING:0,MID:0,DEF:0},xgByPos:{ST:0,WING:0,MID:0,DEF:0},
      shDistSum:0,shCnt:0,gDistSum:0,gCnt:0,defDistSum:0,defDistCnt:0,
      zones:[0,0,0],gTime:[0,0,0],actions:0,
      passDist:[0,0,0],passZAtt:[0,0,0],passZOk:[0,0,0],
      sotCnt:0,blkCnt:0,saveCnt:0,drbAtt:0,drbOk:0,crAtt:0,crOk:0,aerAtt:0,aerOk:0,
      opSh:0,opBlk:0,rebSh:0,rebG:0,xgClip:0,inMatchInj:0,
      byExact:{ST:[0,0,0],WING:[0,0,0],AMC:[0,0,0],WM:[0,0,0],MID:[0,0,0],FB:[0,0,0],DC:[0,0,0]},
      ovrTier:[[0,0,0],[0,0,0],[0,0,0],[0,0,0]],formStats:{},
      tagStats:{},passKind:{},passFail:{opp:0,out:0},passFailK:{opp:{},out:{}},airWhy:{},
      _aud:{bTele:0,pTele:0,emptyCr:0,openRefuse:0,gkDistSum:0,gkCnt:0,fkDirect:0,fkw:0,gkT:0,gkO:0,gkS:0,gkG:0}
    };
    const ev=[],shotMap=[],timeline=[],flat=new Array(22);

    const readAttrs=src=>{try{return (src.attrs&&(src.attrMode==='manual'||src.attrMode==='weighted'))?src.attrs:((typeof getPlayerAttrs==='function')?getPlayerAttrs(src):((typeof genBaseAttrsCached==='function')?genBaseAttrsCached(src.r||60,src.p||['MC'],src.n||''):null))}catch(_){return null}};
    const attrSet=(src,r,at)=>{
      const raw=readAttrs(src),nat=Array.isArray(src.p)&&src.p.includes(at);
      const oop=(at==='GK'&&!nat)?0.55:(nat?1.0:0.94);
      const fm=src.form||0,fmAdd=(fm>0?fm*0.55*formMul:fm*0.80)-(src.fatigue||0);
      const gv=(k,d)=>cl(((raw&&raw[k]!=null)?+raw[k]:(d!=null?d:r))+fmAdd*0.85,15,99)*oop;
      const staBase=cl(((raw&&raw.sta!=null)?+raw.sta:r)+fmAdd*0.85,15,99);
      return{raw,nat,oop,gv,staBase};
    };

    const pl=[0,1].map(side=>{
      const ti=side?a:h,T=L.teams[ti],lu=T.lineup||[];
      let sty='balanced';try{if(typeof styleOf==='function'&&T.coach)sty=styleOf(T.coach)||'balanced'}catch(_){}
      const ancs=(typeof formAnchors2D==='function'&&T.form)?formAnchors2D(T.form):[];
      const restSet=opts.rest&&opts.rest[side];
      const noW=!lu.some(l=>l.at==='AML'||l.at==='AMR'||l.at==='ML'||l.at==='MR');
      const allP=[],slots=[];
      const posRank=p=>p==='GK'?0:(p==='DR'||p==='WBR')?1:(p==='DL'||p==='WBL')?2:p==='DC'?3:p==='DM'?4:p==='MC'?5:(p==='AMC'||p==='AML'||p==='AMR'||p==='ML'||p==='MR')?6:7;
      const pool=[1,2,3,4,5,6,8,10,7,11,9];
      for(let i=0;i<11;i++){
        const l=lu[i]||{n:'Youth',r:55,at:i===0?'GK':'MC'},src=l.src||l;
        const r=src.r||l.r||60,at=l.at||'MC',roleKey=roleShKey(at),roleSetting=ROLE_SETTING[roleKey];
        const _a=attrSet(src,r,at),oop=_a.oop,gv=_a.gv;
        const lowMul=((opts.lowStakes&&opts.lowStakes[side])?0.975:1.0)*((cursedSide===side)?0.96:1.0);
        const anc=ancs[i]||{x:at==='GK'?4.2:44,y:32.5};
        const hx=at==='GK'?3.8:cl((anc.x||44)*0.82,15,62),hy=at==='GK'?GY:cl(anc.y||32.5,6,59);
        const p={
          id:(l.id!=null?l.id:`${ti}-${i}`),slotIdx:i,flatIdx:side*11+i,side,src,n:src.n||l.n||'Youth',sn:shortN(src.n||l.n),
          r,at,sec:l.sec||posGrp(at),shW:roleSetting?_cv(roleSetting,SH_ROLE[roleKey]??0.5):(SH_ROLE[roleKey]??0.5),oopMul:oop,hx,hy,
          isGK:at==='GK',isDef:at==='DC'||at==='DL'||at==='DR'||at==='WBL'||at==='WBR',
          isFB:at==='DL'||at==='DR'||at==='WBL'||at==='WBR',
          isW:at==='AML'||at==='AMR'||at==='ML'||at==='MR',isM:at==='MC'||at==='AMC',
          x:side===0?hx:PW-hx,y:side===0?hy:PH-hy,vx:0,vy:0,ang:side===0?0:Math.PI,tx:side===0?hx:PW-hx,ty:side===0?hy:PH-hy,
          num:1,active:true,starter:true,startM:0,endM:999,
          spd:gv('spd',r),sta:gv('sta',r),staBase:_a.staBase,pas:gv('pas',r),drb:gv('drb',r),def:gv('def',r),
          dec:gv('dec',r),hld:gv('hld',r),phy:gv('phy',r),hed:gv('hed',r),stp:gv('stp',r),sht:gv('sht',r),gk:gv('gk',at==='GK'?r:18),
          aiT:rnd(0.2,0.5),holdT:0,kickCd:0,duelCd:0,gkHands:false,_lastShotXg:0.1,_lastShotD:15,_lastPassZ:1,
          _gkSweeping:false,_drbChain:0,_shotChain:0,_effMin:-1,_effSta:-1,_effMul:1,_lowMul:lowMul,_spdV:null,_penVar:0,_penPhase:0,_fkShot:false,
          st:{shots:0,sot:0,xg:0,passes:0,passesOk:0,crosses:0,dribbles:0,dribblesOk:0,tackles:0,interceptions:0,aerials:0,aerialsOk:0,blocks:0,saves:0}
        };
        allP.push(p);slots.push(p);flat[side*11+i]=p;
      }
      const ord=slots.slice().sort((x,y)=>posRank(x.at)-posRank(y.at));
      for(let k=0;k<ord.length;k++)ord[k].num=ord[k].isGK?1:(pool[k]||k+2);
      return{side,ti,T,lu,style:sty,noW,allP,slots,subs:[],cards:[],offs:[],red:null,inj:null,restSet,nextEid:11};
    });

    // Global match OVR + team-vs-team gap compression (keeps intra-team stars 100% distinct!)
    let _oSum=0;const _tSum=[0,0];
    for(let i=0;i<22;i++){const v=flat[i].r;_oSum+=v;_tSum[flat[i].side]+=v}
    const mOvr=_oSum/22,tOff=[((mOvr-_tSum[0]/11)*0.56),((mOvr-_tSum[1]/11)*0.56)];
    const _haVal=(_sim.homeAdv!=null?_sim.homeAdv:7);
    const _crVal=(_sim.crowdHomeScale!=null?_sim.crowdHomeScale:3.0);
    const _sMomScale=(_sim.leagueMomScale!=null?_sim.leagueMomScale:0.005);
    const _mMomScale=(_sim.matchMomScale!=null?_sim.matchMomScale:0.008);
    const _coachScale=Math.max(100,_cv('coachScale',400));
    const _coachRating=c=>{
      if(!c)return 70;
      const base=Number.isFinite(+c.r)?+c.r:70;
      if(typeof coachOvr==='function'){try{const v=+coachOvr(c);if(Number.isFinite(v))return v}catch(_){}}
      const scores=Array.isArray(c.scores)?c.scores.filter(v=>Number.isFinite(+v)).map(v=>+v):[];
      if(!scores.length)return base;
      const avg=scores.reduce((x,y)=>x+y,0)/scores.length;
      return cl(base+cl((avg-base)*0.35,-3,3),1,99);
    };
    const coachMul=[0,1].map(sd=>cl(1+(_coachRating(pl[sd].T.coach)-70)/_coachScale,0.88,1.12));
    diag.coach=pl.map((P,sd)=>({ovr:_coachRating(P.T.coach),mul:coachMul[sd],style:P.style}));
    const homeMul=neutral?1.0:(1+_haVal*0.0045+crowdAdj*_crVal*0.0010);
    const _dayVar=[1+rnd(-0.030,0.030),1+rnd(-0.030,0.030)];
    const seasonMul=[0,1].map(sd=>{const T=pl[sd].T;const raw=(T&&(T.mom!=null?T.mom:(T.seasonMom!=null?T.seasonMom:(T.momentum!=null?T.momentum:(T.leagueMom||0)))))||0;return 1+cl(raw*_sMomScale,-0.06,0.06);});
    const _getAttr=(p,k)=>{switch(k){case 'spd':return p.spd;case 'sta':return p.sta;case 'pas':return p.pas;case 'drb':return p.drb;case 'def':return p.def;case 'dec':return p.dec;case 'hld':return p.hld;case 'phy':return p.phy;case 'hed':return p.hed;case 'stp':return p.stp;case 'sht':return p.sht;case 'gk':return p.gk;default:return p.r}};
    const eff=(p,k,min)=>{
      if(p._effMin!==min||p._effSta==null||Math.abs(p._effSta-p.sta)>=2){
        p._effMin=min;p._effSta=p.sta;
        const condition=cl(0.94+p.sta*0.0006,0.94,1.0);
        const late=min>45?((min-45)/45)*cl(0.05+(70-p.sta)*0.0020,0,0.20)*staminaMul:0;
        p._effMul=(p.side===0&&!p.isGK?homeMul:1.0)*coachMul[p.side]*seasonMul[p.side]*_dayVar[p.side]*p._lowMul*condition*(1-late);
      }
      const _gdT=g[1-p.side]-g[p.side];
      const _lt=min>58?cl((min-58)/32,0,1):0;
      const _trail=cl(_gdT*(0.010+_lt*0.020*lateMul),-0.035,0.045);
      const mMul=1+cl((mm[p.side]||0)*_mMomScale,-0.050,0.050)+_trail;
      const v=(_getAttr(p,k)+tOff[p.side])*p._effMul*mMul;
      return v<12?12:(v>99?99:v);
    };

    const highlightRing=recordHighlights?50:0;
    let tapeCap=highlightRing||32000,tapeBuf=recordTape?new Int16Array(tapeCap*STRIDE):null,frameCnt=0;
    const activeClips=[],completedClips=[];
    const evLog=recordTape?[]:null,subLog=recordTape?[]:null,statLog=recordTape?[]:null,offsideLog=recordTape?[]:null,meta=recordTape?{}:null;
    const _sLog=(sd,slot,k,v)=>{if(statLog)statLog.push([frameCnt,sd,slot,k,v==null?1:v])};
    if(recordTape){for(let i=0;i<22;i++){const p=flat[i];meta[i]=[p.side,p.isGK?1:0,p.num,p.at,p.sn]}}
    const logEv=(txt,isG)=>{if(recordTape)evLog.push([frameCnt,Math.min(120,Math.floor(simT/60)),txt,isG?1:0])};

    let simT=0,half=1,addedT=0,htAdd=0,ftAdd=0,et=false,penSO=null;
    let pauseT=0,pauseKind='',restartSide=0,restartPos=null,koTaker=null,koWait=0,spInit=false,spTaker=null,spWait=0;
    let nextMomMin=5,prevSh=[0,0],prevG=[0,0],prevPoss=[0,0];
    let lastChaser=[null,null],lastPasser=null,lastPassTime=-99,lastCrossSide=-1,lastCrossTime=-99,stepN=0,lastSubMin=-1,lastFoulMin=-1,lastShotTime=-99;
    let _lastOwnerSide=0,_prevOwner=null;
    const ball={x:50,y:GY,z:0,vx:0,vy:0,vz:0,owner:null,lastSide:0,lastPlayer:null,kind:'idle',lastKind:''};
    const decQ=[];const _px=new Float64Array(22),_py=new Float64Array(22),_pa=new Uint8Array(22);let _spdMin=-1; // synchronous carrier decision queue (prevents index-order bias!)
    const _gridW=50,_gridH=33,_grid=Array.from({length:_gridW*_gridH},()=>[]),_gridUsed=[];
    const _markIdx=new Int16Array(22),_usedMark=new Uint8Array(22),_assignedX=new Float64Array(22),_assignedY=new Float64Array(22),_defenders=[[],[]];

    const isLeft=sd=>half===1?sd===0:sd===1;
    const attDir=sd=>isLeft(sd)?1:-1;
    const ownGX=sd=>isLeft(sd)?0:PW;
    const oppGX=sd=>isLeft(sd)?PW:0;
    const attXOf=(sd,wx)=>isLeft(sd)?wx:(PW-wx);
    const wX=(sd,ax)=>isLeft(sd)?ax:(PW-ax);
    const bY=(sd,hy)=>isLeft(sd)?hy:(PH-hy);
    const curMin=()=>{const m=(simT/60|0)+1,mx=et?120:90;return m<1?1:(m>mx?mx:m)};

    const recordFrame=()=>{
      if(!recordTape)return;
      if(!highlightRing&&frameCnt>=tapeCap){const nc=tapeCap*2,nb=new Int16Array(nc*STRIDE);nb.set(tapeBuf);tapeBuf=nb;tapeCap=nc}
      const slot=highlightRing?(frameCnt%highlightRing):frameCnt,b=slot*STRIDE,f=frameCnt;
      for(let i=0;i<22;i++){
        const p=flat[i],o=b+i*2;
        if(p.active){tapeBuf[o]=(p.x*10)|0;tapeBuf[o+1]=(p.y*10)|0}
        else{tapeBuf[o]=-9999;tapeBuf[o+1]=-9999}
      }
      tapeBuf[b+44]=(ball.x*10)|0;tapeBuf[b+45]=(ball.y*10)|0;tapeBuf[b+46]=(ball.z*100)|0;
      tapeBuf[b+47]=ball.owner?ball.owner.flatIdx:-1;
      tapeBuf[b+48]=(half===2?1:0)|((pauseT>0||pauseKind==='kickoff')?2:0)|(pauseKind==='goal'?4:0)|(ball.owner&&ball.owner.gkHands?8:0);
      tapeBuf[b+49]=simT|0;
      if(highlightRing)for(const c of activeClips)if(f>=c.start&&f<c.end)c.frames.set(tapeBuf.subarray(b,b+STRIDE),(f-c.start)*STRIDE);
      frameCnt++;
      if(highlightRing)for(let i=activeClips.length-1;i>=0;i--){const c=activeClips[i];if(frameCnt>=c.end){c.length=Math.min(frameCnt,c.end)-c.start;if(c.length>0)completedClips.push(c);activeClips.splice(i,1)}}
    };

    const beginHighlightClip=(goalFrame,goalMinute,goalText)=>{
      if(!highlightRing)return;
      const start=Math.max(0,goalFrame-50),frames=new Int16Array(111*STRIDE);
      for(let f=start;f<goalFrame;f++){const b=(f%highlightRing)*STRIDE;frames.set(tapeBuf.subarray(b,b+STRIDE),(f-start)*STRIDE)}
      activeClips.push({start,end:goalFrame+61,goalFrame,goalMinute,goalText,frames,length:0});
    };

    const doSub=(P,outP,forced,min)=>{
      if(P.subs.length>=5||!outP||outP.isGK)return null;
      const pool=P.T.squad.filter(q=>q&&!isOut(q)&&!(P.restSet&&P.restSet.has(q.n))&&!P.allP.some(x=>x.src===q)&&!(q.p||[]).every(x=>x==='GK'));
      if(!pool.length)return null;
      pool.sort((x,y)=>(((y.p||[]).includes(outP.at)?5:0)+(y.r||60))-(((x.p||[]).includes(outP.at)?5:0)+(x.r||60)));
      const inSrc=pool[0],eid=`${P.ti}-${P.nextEid++}`,slotIdx=outP.slotIdx,inR=inSrc.r||60,inAt=outP.at;
      const _a=attrSet(inSrc,inR,inAt),gv=_a.gv;
      const inP={...outP,id:eid,src:inSrc,n:inSrc.n,sn:shortN(inSrc.n),r:inR,oopMul:_a.oop,active:true,starter:false,startM:min,endM:999,
        spd:gv('spd',inR),sta:gv('sta',inR),staBase:_a.staBase,pas:gv('pas',inR),drb:gv('drb',inR),def:gv('def',inR),dec:gv('dec',inR),hld:gv('hld',inR),phy:gv('phy',inR),hed:gv('hed',inR),stp:gv('stp',inR),sht:gv('sht',inR),gk:gv('gk',18),
        x:50,y:63.5,vx:0,vy:0,holdT:0,kickCd:0,duelCd:0,gkHands:false,_gkSweeping:false,_drbChain:0,_shotChain:0,_effMin:-1,_effSta:-1,_effMul:1,_spdV:null,_penVar:0,_penPhase:0,_fkShot:false,
        st:{shots:0,sot:0,xg:0,passes:0,passesOk:0,crosses:0,dribbles:0,dribblesOk:0,tackles:0,interceptions:0,aerials:0,aerialsOk:0,blocks:0,saves:0}};
      P.allP.push(inP);P.slots[slotIdx]=inP;flat[inP.flatIdx]=inP;P.offs.push({id:outP.id,minute:min});outP.active=false;outP.endM=min;
      P.subs.push({forced:!!forced,minute:min,in:inSrc,out:outP,eid,at:outP.at,sec:outP.sec});
      if(recordTape)subLog.push([frameCnt,inP.flatIdx,inP.sn,inP.num,inP.at]);
      if(recordTape)logEv(`SUB (${P.T.name}): ${outP.sn} → ${inP.sn}`,0);return inSrc;
    };

    const doCard=(P,p,min,isRed)=>{
      const alr=P.cards.find(c=>c.id===p.id);
      if(isRed||(alr&&!alr.second)){
        if(alr)alr.second=min;
        P.red={l:p,minute:min};P.offs.push({id:p.id,minute:min});p.active=false;p.endM=min;rcArr[P.side]++;
        if(recordTape)logEv(`RED CARD! ${p.sn} (${P.T.name}) sent off!`,0);
      }else if(!alr){
        P.cards.push({id:p.id,n:p.n,src:p.src,minute:min});ycArr[P.side]++;
        if(recordTape)logEv(`YELLOW: ${p.sn} (${P.T.name})`,0);
      }
    };

    const recGoal=(scSide,scorer,body,min,assister)=>{
      g[scSide]++;for(const p of flat)if(p)p._shotChain=0;_sLog(scSide,scorer?scorer.slotIdx:-1,'gl',1);
      ev.push({team:scSide?'away':'home',minute:min,scorer_id:scorer?scorer.id:null,scorer_name:scorer?scorer.n:'Own Goal',assister_id:assister?assister.id:null,assister_name:assister?assister.n:null,body:body||'foot',et:et?1:0});
      diag.gTime[min<=30?0:min<=60?1:2]++;
      if(scorer){const pg=posGrp(scorer.at);diag.gByPos[pg]=(diag.gByPos[pg]||0)+1;diag.byExact[exactKey(scorer.at)][1]++;diag.ovrTier[scorer.r<60?0:scorer.r<68?1:scorer.r<75?2:3][1]++}
      if(body==='header')diag.header++;else if(body==='fk')diag.fk++;else if(body==='penalty')diag.pen++;else if(scorer&&ds(scorer.x,scorer.y,oppGX(scSide),GY)>16.5)diag.footOut++;else diag.footIn++;
      const goalText=`GOAL! ${scorer?scorer.sn:''}${assister?' (ast: '+assister.sn+')':''} — ${pl[0].T.name} ${g[0]}-${g[1]} ${pl[1].T.name}`;
      if(recordTape)logEv(goalText,1);
      if(highlightRing)beginHighlightClip(frameCnt,Math.min(120,Math.floor(simT/60)),goalText);
    };

    const recShotDiag=(p,distG,xg,isGoal,onT,blk)=>{
      xg=cl(xg*finish,0.001,0.95);
      const sd=p.side;ext.shots[sd]++;ext.xg[sd]+=xg;p.st.shots++;p.st.xg+=xg;_sLog(sd,p.slotIdx,'sh',1);_sLog(sd,p.slotIdx,'xg',xg);
      {const tg=p._shotTag||'?',ts=diag.tagStats[tg]||(diag.tagStats[tg]=[0,0,0,0,0]);ts[0]++;ts[4]+=xg;if(onT)ts[1]++;if(isGoal)ts[2]++;if(blk)ts[3]++}
      if(onT){ext.sot[sd]++;p.st.sot++;_sLog(sd,p.slotIdx,'so',1);diag.sotCnt++}
      if(blk)diag.blkCnt++;
      const pg=posGrp(p.at);diag.shByPos[pg]=(diag.shByPos[pg]||0)+1;diag.xgByPos[pg]=(diag.xgByPos[pg]||0)+xg;
      diag.byExact[exactKey(p.at)][0]++;diag.byExact[exactKey(p.at)][2]+=xg;
      const ti=p.r<60?0:p.r<68?1:p.r<75?2:3;diag.ovrTier[ti][0]++;diag.ovrTier[ti][2]+=xg;
      diag.shDistSum+=distG;diag.shCnt++;if(isGoal){diag.gDistSum+=distG;diag.gCnt++}
      if(recordShots)shotMap.push({s:sd,x:Math.round(p.x),y:Math.round(p.y),xg:+xg.toFixed(2),g:isGoal?1:0,goal:isGoal?1:0,onTarget:onT?1:0,blocked:blk?1:0,body:p._shotTag||'shot',side:sd,m:curMin(),n:p.sn});
    };

    const setKO=(koSide,snap)=>{
      pauseKind='kickoff';restartSide=koSide;koWait=0;spInit=false;spTaker=null;spWait=0;
      const o=koSide*11;koTaker=null;
      for(let i=o;i<o+11;i++){const p=flat[i];if(p.active&&p.at==='ST'){koTaker=p;break}}
      if(!koTaker)for(let i=o;i<o+11;i++){const p=flat[i];if(p.active&&!p.isGK){koTaker=p;break}}
      if(!koTaker)koTaker=flat[o];
      for(let i=0;i<22;i++){
        const p=flat[i];if(!p.active)continue;
        let ax=Math.min(43,p.hx*0.80),ay=bY(p.side,p.hy);
        if(p.isGK){ax=3.4;ay=GY}
        else if(p===koTaker){ax=49.3;ay=GY}
        else if(p.at==='ST'){ax=39.5;ay=GY}
        else if(d2(wX(p.side,ax),ay,50,GY)<104)ax=36.5;
        p.tx=wX(p.side,ax);p.ty=ay;
        if(snap){p.x=p.tx;p.y=p.ty;p.vx=0;p.vy=0;p.ang=attDir(p.side)>0?0:Math.PI}
      }
      if(snap){ball.x=50;ball.y=GY;ball.z=0;ball.vx=0;ball.vy=0;ball.vz=0;ball.owner=null;ball.lastKind='';ball.passTarget=null;pauseT=0.4}
    };

    const allReady=()=>{
      for(let i=0;i<22;i++){
        const p=flat[i];if(!p.active)continue;
        if(p===koTaker){if(d2(p.x,p.y,50,GY)>2.25)return false;continue}
        if(isLeft(p.side)?p.x>49.7:p.x<50.3)return false;
        if(p.side!==restartSide&&d2(p.x,p.y,50,GY)<84.6)return false;
      }
      return true;
    };

    const getOff=sd=>{
      const r=attDir(sd)>0,o=(1-sd)*11;let a1=r?-999:999,a2=r?-999:999;
      for(let i=o;i<o+11;i++){const p=flat[i];if(!p.active)continue;const x=p.x;if(r){if(x>a1){a2=a1;a1=x}else if(x>a2)a2=x}else{if(x<a1){a2=a1;a1=x}else if(x<a2)a2=x}}
      return a2>-500&&a2<500?a2:(r?80:20);
    };

    let _noP=null;
    const findNOpp=p=>{
      const o=(1-p.side)*11;let bp=null,bd2=99999;
      for(let i=o;i<o+11;i++){const q=flat[i];if(!q.active)continue;const a=q.x-p.x,b=q.y-p.y,dd=a*a+b*b;if(dd<bd2){bd2=dd;bp=q}}
      _noP=bp;return bp?Math.sqrt(bd2):20;
    };

    // Fast ray-to-defender clearance (0 = blocked, 1 = wide open)
    const lane=(p,x2,y2)=>{
      const dx=x2-p.x,dy=y2-p.y,l2=dx*dx+dy*dy;if(l2<1)return 1;
      const o=(1-p.side)*11;let m2=9999;
      for(let i=o;i<o+11;i++){
        const q=flat[i];if(!q.active)continue;
        const t=((q.x-p.x)*dx+(q.y-p.y)*dy)/l2;if(t<0.07||t>0.94)continue;
        const ex=q.x-(p.x+t*dx),ey=q.y-(p.y+t*dy),dd=ex*ex+ey*ey;if(dd<m2)m2=dd;
      }
      return cl((Math.sqrt(m2)-0.75)/4.4,0,1);
    };

    // Count actual shot blockers between shooter and goal target
    const shotBlockers=(p,gx,gy)=>{
      const dx=gx-p.x,dy=gy-p.y,l2=dx*dx+dy*dy;if(l2<1)return 0;
      const o=(1-p.side)*11;let cnt=0;
      for(let i=o;i<o+11;i++){
        const q=flat[i];if(!q.active||q.isGK)continue;
        const t=((q.x-p.x)*dx+(q.y-p.y)*dy)/l2;if(t<0.08||t>0.95)continue;
        const ex=q.x-(p.x+t*dx),ey=q.y-(p.y+t*dy);if(ex*ex+ey*ey<1.55)cnt++;
      }
      return cnt;
    };

    const kick=(p,tx,ty,spd,loft,kind)=>{
      const min=curMin(),defD=findNOpp(p),pf=defD<3.6?(3.6-defD)/3.6:0;
      const relP=eff(p,'pas',min)-mOvr,relS=eff(p,'sht',min)-mOvr;
      const relK=p._fkShot?(eff(p,'stp',min)-mOvr):relS;p._fkShot=false;
      const err=kind==='shot'
        ?cl((0.088-relK*0.0028+pf*0.044)/finish,0.018,0.19)
        :cl((0.0022-relP*0.0004+pf*(0.0050-cl((eff(p,'hld',min)-mOvr)*0.0008,-0.008,0.008)))/passMul,0.002,0.020);
      const kDist=ds(ball.x,ball.y,tx,ty);
      const wasHead=(ball.lastKind==='header');
      let adjSpd=spd,adjLoft=loft||0;
      if(kind==='pass'){adjSpd=cl(8.4+kDist*0.46+(relP*0.06),10.2,24.5)}
      else if(kind==='loft'||kind==='cross'){adjSpd=cl(spd*0.80+kDist*0.16,14.5,24.5);if(kDist>18&&adjLoft>0)adjLoft=cl(kDist*0.14,2.8,6.2)}
      else if(kind==='shot'&&!wasHead){adjSpd=kDist<13?cl(23.5+kDist*0.32+(relS*0.10),22.5,29.0):cl(25.5+kDist*0.24+(relS*0.12),25.0,33.0)}
      const a=Math.atan2(ty-ball.y,tx-ball.x)+rnd(-err,err);
      const sm=kind==='shot'?1:cl(1+rnd(-1,1)*(0.015+cl((mOvr-eff(p,'pas',min))*0.0012,0,0.03)+pf*0.05),0.88,1.12);
      ball.vx=Math.cos(a)*adjSpd*sm;ball.vy=Math.sin(a)*adjSpd*sm;ball.vz=adjLoft;
      ball.owner=null;ball.lastSide=p.side;ball.lastPlayer=p;ball.kind=kind;ball._gkTested=false;ball._relX=p.x;ball.lastKind='';ball.passTarget=null;
      if(kind==='pass'||kind==='cross'||kind==='loft'){lastPasser=p;lastPassTime=simT;diag.passKind[kind]=(diag.passKind[kind]||0)+1}
      p.kickCd=0.70;p.ang=a;p.holdT=0;p.gkHands=false;p._drbChain=0;
      if(kind==='shot')p._shotChain=(p._shotChain||0)+1;else if(kind==='pass'||kind==='cross'||kind==='loft')p._shotChain=0;
    };

    const findGK=sd=>{const o=sd*11;for(let i=o;i<o+11;i++)if(flat[i].active&&flat[i].isGK)return flat[i];return null};

    const passDecision=(p,min,defD)=>{
      const aX=attXOf(p.side,p.x);
      const pressureOpp=_noP;
      // Under a real close duel, sometimes take on the defender instead of dumping the ball.
      if(defD<2.8&&pressureOpp&&!pressureOpp.isGK&&Math.random()<0.45)return false;
      let best=null,bsc=-999,bestAir=false,bestTx=0,bestTy=0,bestTag='pass',bestAirWhy='';
      const offAx=attXOf(p.side,getOff(p.side)),bAx=attXOf(p.side,ball.x),inBU=aX<58,o=p.side*11;
      const pasSkill=eff(p,'pas',min),decSkill=eff(p,'dec',min);
      const vision=(pasSkill*0.55+decSkill*0.45);
      for(let i=o;i<o+11;i++){
        const m=flat[i];if(!m.active||m===p)continue;
        const dd=d2(p.x,p.y,m.x,m.y);if(dd<24||dd>3400)continue;
        const d=Math.sqrt(dd),mAx=attXOf(m.side,m.x);
        if(m.isGK&&aX>45)continue;
        // Through-ball lead target when ST/Winger runs behind defensive line
        const isRunner=(m.at==='ST'||m.isW||m.at==='AMC')&&mAx>46&&mAx<88&&mAx>=offAx-7&&mAx<=offAx+3.2;
        const wantTB=isRunner&&vision>56&&aX>24&&aX<80&&Math.random()<(0.26+(vision-60)*0.008);
        const lead=wantTB?cl(6.0+(m.spd-60)*0.12,4.5,10.5):0;
        const tx=cl(m.x+attDir(p.side)*lead,2,98),ty=cl(m.y+(wantTB?rnd(-1.5,1.5):0),2,63);
        if(!wantTB&&mAx>Math.max(50,Math.max(bAx,offAx))+3.5)continue;
        const lc=lane(p,tx,ty),canLob=d>32&&d<58;
        if(lc<0.16&&d>7&&!canLob)continue;
        const isSwitch=Math.abs(m.y-p.y)>38&&d>42;
        const isLongDirect=inBU&&m.at==='ST'&&d>38&&d<58;
        const air=(!wantTB&&lc<0.16&&d>32)||d>50||(isSwitch&&d>44)||isLongDirect;
        const sp=Math.min(14,findNOpp(m));
        const backward=(mAx<aX-2&&aX>55)?-20:0,quality=(m.pas+m.hld+m.dec)/3-mOvr;
        const sc=(air?lc*10+6.5:lc*28)+sp*3.0+(mAx-aX)*(inBU?0.28:0.52)
          +(wantTB?10.5+(m.spd-65)*0.14:0)+(isSwitch&&sp>6?3.0:0)+(isLongDirect&&(m.hed>72||m.spd>74)?5.5:0)
          +((inBU&&defD<4&&mAx<=aX&&sp>4.5)?5.2:0)+(d<18?3.0:(d>=8&&d<=24)?4.4:(d>42?-2.5:0))
          +(defD<3&&sp<1.2?-8:0)+backward+quality*0.06-(m.isGK?4:0)
          +(m.at==='ST'&&aX>48?2.5:((m.isW||m.at==='AMC')&&aX>48?2.2:0))
          +((m.isW&&aX>45&&Math.abs(m.y-GY)>18)?4.5:0)+((m.sht+m.drb+m.pas)/3-mOvr)*0.03*(starMul-1)+rnd(0,1.4);
        if(sc>bsc){bsc=sc;best=m;bestAir=air;bestTx=tx;bestTy=ty;bestTag=wantTB?'through':isSwitch?'switch':isLongDirect?'long':'pass';bestAirWhy=air?(isSwitch?'switch':isLongDirect?'long':d>38?'d38':(!wantTB&&lc<0.26?'lane':'tbAir')):''}
      }
      if(best&&bsc>(defD<3.0?8.0:5.0)&&(defD<3.5||Math.random()<0.62)){
        if(bestAir)diag.airWhy[bestAirWhy]=(diag.airWhy[bestAirWhy]||0)+1;
        const d=ds(p.x,p.y,best.x,best.y),mAx=attXOf(best.side,best.x);
        // Real offside trap whistle on forward balls
        if(aX>38&&mAx>48&&mAx>=Math.max(bAx,offAx)-4.0&&Math.random()<0.052*offsideMul){
          ext.offsides[p.side]++;_sLog(p.side,p.slotIdx,'of',1);if(offsideLog)offsideLog.push([frameCnt,getOff(p.side),best.x,best.y,p.side]);restartSide=1-p.side;pauseKind='fk';pauseT=0.05;
          restartPos={x:cl(best.x,8,92),y:cl(best.y,6,59)};ball.owner=null;ball.vx=0;ball.vy=0;ball.vz=0;ball.x=best.x;ball.y=best.y;
          if(recordTape)logEv(`OFFSIDE! ${best.sn}`,0);return true;
        }
        const ld=best.vx*best.vx+best.vy*best.vy>6.25?cl(d/(bestAir?13:26),0.08,bestAir?1.05:0.38):0;
        const zi=aX<33?0:aX<67?1:2;ext.passes[p.side]++;p.st.passes++;_sLog(p.side,p.slotIdx,'pa',1);diag.passDist[d<18?0:d<32?1:2]++;diag.passZAtt[zi]++;p._lastPassZ=zi;
        const _pTx=(bestTag==='through')?bestTx:cl(best.x+best.vx*ld,3,97);
        const _pTy=(bestTag==='through')?bestTy:cl(best.y+best.vy*ld,3,62);
        kick(p,_pTx,_pTy,bestAir?20.5:23.0+cl((eff(p,'pas',min)-mOvr)*0.14,-3.0,4.0),bestAir?cl(d*0.14,3.4,6.0):0,bestAir?'loft':'pass');ball.passTarget=best;
        if(bestTag==='through'&&recordTape)logEv(`${p.sn} threads through-ball to ${best.sn}!`,0);
        if(bestAir||d>26||aX>68)if(recordTape)logEv(`${p.sn} ${bestAir?'switches':'plays'} to ${best.sn}`,0);return true;
      }
      return false;
    };

    // === Real Utility-Scored Carrier AI ===
    const decide=p=>{
      const min=curMin(),defD=findNOpp(p),oppP=_noP;
      if(defD<1.25&&p.holdT>0&&!p.gkHands)p.holdT=0;
      if(!p.isGK&&p.holdT>0){const _gko=findGK(1-p.side),_gx=oppGX(p.side),_dg=_gko?ds(p.x,p.y,_gko.x,_gko.y):999;if(!_gko||(_dg<24&&attXOf(p.side,p.x)>62)||ds(_gko.x,_gko.y,_gx,GY)>7.5||((attDir(p.side)>0?_gko.x<p.x-2.2:_gko.x>p.x+2.2)&&_dg<18))p.holdT=0}
      if(p.holdT>0){
        if(d2(p.x,p.y,p.tx,p.ty)<2.0&&!p.gkHands){p.tx=cl(p.x+attDir(p.side)*3.6,4,96);p.ty=cl(p.y+rnd(-2.8,2.8),4,61)}
        return;
      }
      const gX=oppGX(p.side),dG=ds(p.x,p.y,gX,GY),aX=attXOf(p.side,p.x);
      const oppGK=findGK(1-p.side),stT=STY[pl[p.side].style]||STY.balanced;

      // GK distribution: short to open CB/FB, or long to striker/wing if pressed
      if(p.isGK){
        const pasE=eff(p,'pas',min),goLong=(pasE<mOvr-4&&Math.random()<0.45)||Math.random()<0.20,o=p.side*11;
        let best=null,bsc=-999;
        for(let i=o;i<o+11;i++){
          const m=flat[i];if(!m.active||m===p)continue;
          const sp=Math.min(14,findNOpp(m)),d=ds(p.x,p.y,m.x,m.y),mAx=attXOf(p.side,m.x);
          const sc=sp*1.8+lane(p,m.x,m.y)*(goLong?6:16)+(goLong?(d>32&&d<64?14:d>20?4:-12):(d>9&&d<28?14:d<38?4:-10))+(goLong?mAx*0.18+m.hed*0.08:0);
          if(sc>bsc){bsc=sc;best=m}
        }
        if(best){
          const d=ds(p.x,p.y,best.x,best.y),air=d>28;
          ext.passes[p.side]++;p.st.passes++;_sLog(p.side,p.slotIdx,'pa',1);diag.passDist[d<18?0:d<32?1:2]++;diag.passZAtt[0]++;
          kick(p,best.x,best.y,air?21.5:18.5,air?cl(d*0.14,4.5,6.8):0,air?'loft':'pass');ball.passTarget=best;
          if(recordTape)logEv(`${p.sn} ${air?'launches long to':'plays out to'} ${best.sn}`,0);
        }
        return;
      }

      // A genuine GK 1v1 is resolved as a shot or a take-on, never an automatic back-pass.
      const oneV1=!!oppGK&&oppP===oppGK&&dG<24&&aX>62&&simT-lastShotTime>3.0;
      if(oneV1){
        const shootChance=shotVol<=0?0:cl((0.42+(eff(p,'sht',min)-eff(oppGK,'gk',min))*0.006+(eff(p,'dec',min)-mOvr)*0.002)*shotVol,0.16,0.82);
        if(Math.random()>=shootChance){
          const side=p.y<GY?-1:1;p.tx=cl(p.x+attDir(p.side)*4.5,3,97);p.ty=cl(p.y+side*5.5,3,62);p.holdT=0.45;p.aiT=0.35;
          if(recordTape)logEv(`${p.sn} takes on the keeper`,0);return;
        }
      }

      // 1. Open-goal check (never refuses an empty net!)
      const gkBehind=!!oppGK&&(attDir(p.side)>0?oppGK.x<p.x-2.2:oppGK.x>p.x+2.2);
      const openG=!oppGK||oneV1||ds(oppGK.x,oppGK.y,gX,GY)>7.5||(gkBehind&&dG<18);
      const openChance=oneV1?cl(0.58+(eff(p,'sht',min)-eff(oppGK,'gk',min))*0.006,0.35,0.90):cl(0.30+(22-dG)*0.035,0.16,0.62);
      if(openG&&dG<(oneV1?24:22)&&simT-lastShotTime>(oneV1?3.0:2.5)&&Math.random()<openChance*shotVol){
        const shtE=eff(p,'sht',min),_oc=cl(0.84+(eff(p,'dec',min)-mOvr)*0.005+(finish-1)*0.08,0.70,0.96);
        const aim=Math.random()<_oc?GY+rnd(-1.8,1.8):(Math.random()<0.5?G_TOP-rnd(0.6,2.8):G_BOT+rnd(0.6,2.8));
        p._lastShotXg=cl(0.34*Math.exp(-dG*0.065),0.08,0.48);p._lastShotD=dG;lastShotTime=simT;p._shotTag='open';
        kick(p,gX,aim,26.5,dG>18?rnd(1.0,2.2):rnd(0.3,1.2),'shot');
        if(recordTape)logEv(`${p.sn} shoots at open goal (${Math.round(dG)}m)!`,0);return;
      }

      // 2. Smart shooting (realistic volume, rebounds, long shots, blocker/angle/sht/dec aware)
      if(dG<33&&p.shW>0&&simT-lastShotTime>3.0){
        const blks=shotBlockers(p,gX,GY);
        const ang=goalAng(aX,p.y);
        const is1v1=aX>78&&dG<16&&defD>3.0&&blks===0;
        const longMul=(dG>=20&&blks===0&&defD>2.8)?(1+cl((eff(p,'sht',min)-62)*0.025,-0.25,0.75)):1.0;
        const baseSh=is1v1?0.200:(dG<14?0.065:(dG<21?0.030:0.012*longMul));
        const blkPen=blks===0?1.0:(blks===1?0.56:0.22);
        const angMul=cl(ang/0.46,0.45,1.30);
        if(Math.random()<cl(baseSh*p.shW*blkPen*angMul*(defD<1.8?0.52:1.0)*shotVol*cl(1-(p._shotChain||0)*0.12*goalShare,0.35,1)*(1+(p.sht-mOvr)*0.002*(starMul-1)),0,0.78)){
          const pfSh=defD<3.4?(3.4-defD)/3.4:0;
          const accP=cl(0.468+(eff(p,'sht',min)-mOvr)*0.0105+(eff(p,'dec',min)-mOvr)*0.0040-pfSh*0.10-Math.max(0,dG-16)*0.0048+(finish-1)*0.10,0.16,0.82);
          const aim=Math.random()>=accP
            ?(Math.random()<0.5?G_TOP-rnd(1.1,4.4):G_BOT+rnd(1.1,4.4))
            :(oppGK&&oppGK.y>GY?G_TOP+rnd(0.3,2.5):G_BOT-rnd(0.3,2.5));
          const shtE=eff(p,'sht',min),gkE=oppGK?eff(oppGK,'gk',min):mOvr;
          p._lastShotXg=cl(0.215*Math.exp(-dG*0.075)*Math.pow((shtE+14)/Math.max(20,gkE+14),1.08),0.01,0.36);p._lastShotD=dG;p._shotTag='reg';
          lastShotTime=simT;
          kick(p,gX,aim,27.5+cl((shtE-mOvr)*0.18,-2,4)+rnd(-1.2,1.6),dG>18?rnd(1.3,3.0):rnd(0.4,1.6),'shot');
          if(recordTape)logEv(`${p.sn} shoots from ${Math.round(dG)}m!`,0);return;
        }
      }

      // 3. Smart crossing (ONLY if teammates are actually in the box!)
      const canCr=simT-lastCrossTime>15.5&&((aX>66&&(p.y<19||p.y>46))||(p.isFB&&aX>61&&(p.y<18||p.y>47)));
      if(canCr&&Math.random()<(p.isFB?0.050:0.070)*crossMul){
        const o=p.side*11;let tgt=null,bh=-1,inBoxCnt=0;
        for(let i=o;i<o+11;i++){
          const m=flat[i];if(!m.active||m===p||m.isGK)continue;
          const mAx=attXOf(m.side,m.x);
          if(mAx>74&&Math.abs(m.y-GY)<17){inBoxCnt++;const s=m.hed+(m.at==='ST'?12:m.isW?10:m.isM?6:-12);if(s>bh){bh=s;tgt=m}}
        }
        if(inBoxCnt>=1&&tgt){
          ext.passes[p.side]++;p.st.passes++;ext.crosses[p.side]++;p.st.crosses++;_sLog(p.side,p.slotIdx,'pa',1);_sLog(p.side,p.slotIdx,'cr',1);diag.crAtt++;
          kick(p,cl(tgt.x+attDir(p.side)*2.0,4,96),cl(tgt.y+rnd(-2.0,2.0),22,43),19.5,4.8,'cross');
          lastCrossSide=p.side;lastCrossTime=simT;if(recordTape)logEv(`${p.sn} crosses toward ${tgt.sn}`,0);return;
        }
      }

      // 4. Panic safety clearance inside own box under heavy pressure
      if(aX<18&&Math.abs(p.y-GY)<19&&defD<3.0&&Math.random()<0.42){
        ext.passes[p.side]++;p.st.passes++;_sLog(p.side,p.slotIdx,'pa',1);
        kick(p,wX(p.side,55),GY+rnd(-22,22),22.0,5.2,'loft');
        if(recordTape)logEv(`${p.sn} clears danger!`,0);return;
      }

      // Passing is the default action when a sound option exists.
      if(passDecision(p,min,defD))return;

      // 5. Short hold only when there is genuinely no useful pass.
      if(defD>5.0&&Math.random()<cl(0.16-stT.passUrg*0.10,0.04,0.25)/passMul){
        p.holdT=rnd(0.8,1.6)/passMul;p.tx=cl(p.x+attDir(p.side)*(p.isDef?2.0:3.5),4,96);p.ty=cl(p.y+rnd(-3.5,3.5),4,61);return;
      }

      // 6. Smart space-seeking dribble with real physical take-on duel
      const drbSkill=cl((eff(p,'drb',min)-35)/60,0,1),dbRole=(p.at==='AML'||p.at==='AMR'||p.at==='AMC')?0.040:(p.at==='ST'||p.at==='MC')?0.024:0.008,dbCarryRole=(p.at==='AML'||p.at==='AMR'||p.at==='AMC')?0.050:(p.at==='ST'||p.at==='MC')?0.030:(p.isDef?0.010:0.014);
      const db=dbRole*(0.08+drbSkill*1.92)*dribbleMul*(defD<2.8?2.5:1),dbCarry=dbCarryRole*(0.05+drbSkill*1.95)*dribbleMul;
      const drbEdge=cl((p.drb-mOvr)*0.004,-0.020,0.020);
      if(Math.random()<cl((defD<4.2?db:dbCarry)+drbEdge,0.001,0.14)){
        if(defD<4.2&&oppP){
          ext.dribbles[p.side]++;p.st.dribbles++;_sLog(p.side,p.slotIdx,'dr',1);diag.drbAtt++;
          const dAtk=eff(p,'drb',min)*0.62+eff(p,'spd',min)*0.24+eff(p,'phy',min)*0.14;
          const dDef=eff(oppP,'def',min)*0.55+eff(oppP,'phy',min)*0.28+eff(oppP,'dec',min)*0.17;
          const _dc=p._drbChain||0;
          const _dWinP=cl(0.30+(p.drb-mOvr)*0.012+(dAtk-dDef)*0.020*starMul-_dc*(0.16+(100-p.drb)*0.0015),0.03,0.78);
          if(Math.random()<_dWinP){
            p._drbChain=_dc+1;ext.dribblesOk[p.side]++;p.st.dribblesOk++;diag.drbOk++;
            const baseA=Math.atan2((GY-p.y)*0.30,gX-p.x),sideS=Math.random()<0.5?0.62:-0.62;
            p.tx=cl(p.x+Math.cos(baseA+sideS)*7.5,3,97);p.ty=cl(p.y+Math.sin(baseA+sideS)*7.5,3,62);p.holdT=rnd(0.55,1.05);p.aiT=0.35;
            oppP.kickCd=0.45;if(recordTape)logEv(`${p.sn} beats ${oppP.sn}!`,0);return;
          }else{
            if((p.y<8||p.y>57)&&Math.random()<0.34){restartSide=p.side;pauseKind='throw';pauseT=0.05;restartPos={x:cl(p.x,3,97),y:p.y<GY?1:64};ball.owner=null;ball.x=restartPos.x;ball.y=restartPos.y;ball.vx=0;ball.vy=0;ball.vz=0;p.kickCd=0.6;if(recordTape)logEv(`${oppP.sn} tackles out for a throw-in`,0);return;}
            ball.owner=oppP;ball.lastSide=oppP.side;p.kickCd=0.70;oppP.holdT=0.45;oppP.aiT=0.35;
            if(recordTape)logEv(`${oppP.sn} wins the duel against ${p.sn}!`,0);return;
          }
        }
        const baseA=Math.atan2((GY-p.y)*0.35,gX-p.x);
        let bestA=baseA,bestSc=-999;
        for(const off of [-0.60,0,0.60]){
          const ta=baseA+off,tx=cl(p.x+Math.cos(ta)*10,3,97),ty=cl(p.y+Math.sin(ta)*10,3,62);
          const sc=lane(p,tx,ty)*14+(attXOf(p.side,tx)-aX)*0.38;
          if(sc>bestSc){bestSc=sc;bestA=ta}
        }
        p.tx=cl(p.x+Math.cos(bestA)*10,3,97);p.ty=cl(p.y+Math.sin(bestA)*10,3,62);p.holdT=rnd(0.55,1.15);return;
      }

      p.holdT=rnd(0.8,1.5);p.tx=cl(p.x+attDir(p.side)*2.5,4,96);p.ty=cl(p.y+rnd(-3,3),4,61);
    };

    // === Real Phase-of-Play Tactical Block AI ===
    const updOff=()=>{
      const bx=ball.x,by=ball.y,attS=ball.owner?ball.owner.side:ball.lastSide;
      const pbX=cl(bx+ball.vx*0.30,1,99),pbY=cl(by+ball.vy*0.30,1,64);
      for(let sd=0;sd<2;sd++){
        const stT=STY[pl[sd].style]||STY.balanced,o=sd*11,isAtt=(sd===attS);
        let c1=null,c2=null,cd1=99999,cd2=99999;
        for(let i=o;i<o+11;i++){
          const p=flat[i];if(!p.active||p.isGK||p===ball.owner)continue;
          const dd=d2(p.x,p.y,pbX,pbY);
          if(dd<cd1){cd2=cd1;c2=c1;c1=p}else if(dd<cd2){cd2=dd;c2=p}
        }
        const prev=lastChaser[sd];
        if(prev&&prev.active&&prev.side===sd&&prev!==ball.owner&&!prev.isGK&&d2(prev.x,prev.y,pbX,pbY)<cd1+6.76)c1=prev;
        lastChaser[sd]=c1;const cov=(!isAtt&&c2)?c2:null;
        const offL=getOff(sd),bAx=attXOf(sd,bx),dLAx=cl(bAx-(bAx<48?10:15)+stT.dOff,7,40);
        const inPress=(bAx<=stT.pressAx)||(!ball.owner&&ball.z<2.2);
        const gkUp=(ball.owner&&ball.owner.gkHands&&ball.owner.side===sd)?12:0;
        const r=attDir(sd)>0,lim=r?Math.max(50,Math.max(bx,offL)):Math.min(50,Math.min(bx,offL));
        const bSideY=by<GY?-1:1;
        for(let k=0;k<22;k++){_markIdx[k]=-1;_usedMark[k]=0}
        let assignedN=0;const defenders=_defenders[sd];defenders.length=0;
        // Give each defender a distinct mark; everybody must not chase the same ball.
        if(!isAtt){
          for(let i=o;i<o+11;i++){const p=flat[i];if(p.active&&!p.isGK&&p!==ball.owner)defenders.push(p)}
          defenders.sort((a,b)=>(b.isDef?1:0)-(a.isDef?1:0)||a.slotIdx-b.slotIdx);
          for(const p of defenders){
            let best=null,bestScore=1e9;const nx=wX(sd,p.hx),ny=bY(sd,p.hy);
            for(let j=(1-sd)*11;j<(1-sd)*11+11;j++){
              const q=flat[j];if(!q.active||q.isGK||_usedMark[q.flatIdx])continue;
              const score=d2(nx,ny,q.x,q.y)-(q.at==='ST'?18:0);
              if(score<bestScore){bestScore=score;best=q}
            }
            if(best){_markIdx[p.flatIdx]=best.flatIdx;_usedMark[best.flatIdx]=1}
          }
        }
        const setTarget=(p,tx,ty,space=true)=>{
          tx=cl(tx,2,98);ty=cl(ty,2,63);
          if(space)for(let ai=0;ai<assignedN;ai++){
            const dx=tx-_assignedX[ai],dy=ty-_assignedY[ai],dd=dx*dx+dy*dy;
            if(dd<36){
              const d=Math.sqrt(dd)||0.01,push=(6-d)*0.45;
              ty=cl(ty+(dy>=0?push:-push),2,63);
              if(Math.abs(dy)<0.1)ty=cl(ty+(bY(sd,p.hy)<GY?-push:push),2,63);
              tx=cl(tx+(dx>=0?push*0.20:-push*0.20),2,98);
            }
          }
          p.tx=tx;p.ty=ty;_assignedX[assignedN]=tx;_assignedY[assignedN]=ty;assignedN++;
        };
        for(let i=o;i<o+11;i++){
          const p=flat[i];if(!p.active||p===ball.owner)continue;
          if(p.isGK){
            const bOwnAx=attXOf(sd,bx),inOwnBox=(bOwnAx<15.2&&Math.abs(by-GY)<16.5);
            p._gkSweeping=false;
            if(!ball.owner&&ball.z<2.4&&inOwnBox){
              const gD=d2(p.x,p.y,bx,by);let closer=false;
              for(let k=0;k<22;k++){const oq=flat[k];if(!oq.active||oq===p)continue;if(d2(oq.x,oq.y,bx,by)<gD-(oq.side===sd?2:6)){closer=true;break}}
              if(!closer){p._gkSweeping=true;setTarget(p,wX(sd,cl(attXOf(sd,pbX),1.0,15.2)),cl(pbY,14.5,50.5),false);continue}
            }
            const gX0=ownGX(sd),angG=Math.atan2(by-GY,bx-gX0),distB=ds(bx,by,gX0,GY);
            const gStep=distB<18?cl(1.8+(18-distB)*0.22,1.8,5.2):cl(1.4+(38-Math.min(38,distB))*0.06,1.4,2.6);
            const gRatio=cl(Math.sin(angG),-0.82,0.82);
            setTarget(p,wX(sd,gStep),cl(GY+gRatio*Math.min(3.15,gStep*0.78),29.2,35.8),false);continue;
          }
          if(!ball.owner&&ball.passTarget&&ball.passTarget===p){setTarget(p,pbX,pbY,false);continue}
          // Only the nearest player (and a nearby support player) chases a loose ball.
          if(!ball.owner&&ball.z<2.4&&p===c1){setTarget(p,pbX,pbY,false);continue}
          if(!ball.owner&&ball.z<2.4&&p===c2&&c2!==c1&&d2(p.x,p.y,pbX,pbY)<100){setTarget(p,cl(pbX-attDir(sd)*2.5,2,98),cl(pbY+(p.hy<GY?-3:3),2,63),false);continue}
          if(!isAtt&&p===c1){
            const ag=Math.atan2(GY-by,ownGX(sd)-bx),og=inPress?1.8:3.2;
            setTarget(p,bx+Math.cos(ag)*og,by+Math.sin(ag)*og,false);continue;
          }
          if(!isAtt&&p===cov){
            const mark=_markIdx[p.flatIdx]>=0?flat[_markIdx[p.flatIdx]]:null;
            if(mark){const dir=attDir(sd);setTarget(p,mark.x-dir*5.5,mark.y+(GY-mark.y)*0.08,false)}
            else{const ag2=Math.atan2(GY-by,ownGX(sd)-bx);setTarget(p,bx+Math.cos(ag2)*8,GY+(by-GY)*0.25+(by<GY?-7:7),false)}
            continue;
          }
          const by0=bY(sd,p.hy);
          if(isAtt){
            const pull=(bAx-45)*0.36;let push=stT.push+gkUp;
            const sameFl=(by0<GY&&by<GY+8)||(by0>GY&&by>GY-8);
            if(p.isFB)push+=bAx>46?(sameFl?24+(pl[sd].noW?6:0):6):4;
            else if(p.isM)push+=bAx>50?14:5;
            else if(p.isW)push+=bAx>44?17:6;
            else if(p.at==='ST')push+=bAx>46?17:6;
            else if(p.at==='DM')push+=bAx>55?5:1;
            let tx=wX(sd,cl(p.hx+pull+push,12,89)),ty;
            const flank=by0<GY?-1:1;
            if(p.isW)ty=cl((flank<0?9:56)+(by-GY)*0.08,5,60);
            else if(p.isFB)ty=cl((flank<0?14:51)+(by-GY)*0.10+(sameFl?flank*3:0),5,60);
            else if(p.at==='ST')ty=cl(GY+(by0-GY)*0.35+(by-GY)*0.10,12,53);
            else ty=cl(by0+(by-GY)*0.14,4,61);
            if(r&&tx>lim+0.7)tx=lim+0.5;if(!r&&tx<lim-0.7)tx=lim-0.5;
            if(ball.owner&&ball.owner.side===sd){
              const cd2v=d2(p.x,p.y,ball.owner.x,ball.owner.y);
              if(cd2v>30&&cd2v<576){const lcT=lane(ball.owner,tx,ty);if(lcT<0.48)ty=cl(ty+(ty<ball.owner.y?-1:1)*5.5*(1-lcT),4,61)}
              else if(cd2v<=30)ty=cl(ty+(ty<ball.owner.y?-4.8:4.8),4,61);
            }
            setTarget(p,tx,ty);
            // Spacing must never pull a width role back into the middle.
            if(p.isW)p.ty=cl((flank<0?9:56)+(by-GY)*0.08,5,60);
            else if(p.isFB)p.ty=cl((flank<0?14:51)+(by-GY)*0.10+(sameFl?flank*3:0),5,60);
            _assignedY[assignedN-1]=p.ty;
          }else{
            const mark=_markIdx[p.flatIdx]>=0?flat[_markIdx[p.flatIdx]]:null;
            if(mark&&(p.isDef||d2(p.x,p.y,mark.x,mark.y)<900)){
              const dir=attDir(sd);setTarget(p,mark.x-dir*(p.isFB?2.2:1.6),mark.y+(GY-mark.y)*0.06);
            }else setTarget(p,p.isDef?wX(sd,dLAx+(p.isFB?1.8:0)):wX(sd,cl(p.hx+(bAx-55)*0.20-4+stT.dOff,14,72)),cl(by0+(by-GY)*0.20+bSideY*0.8,4.5,60.5));
          }
        }
      }
    };

    const runPeriod=(limitSec,isET)=>{
      while(simT<limitSec){
        const min=curMin(),mC=half===1?Math.min(45,min):min;
        if(!isET&&mC>=nextMomMin&&nextMomMin<=90){
          const dG=(g[0]-prevG[0])-(g[1]-prevG[1]),dS=(ext.shots[0]-prevSh[0])-(ext.shots[1]-prevSh[1]);
          const dp0=possT[0]-prevPoss[0],dp1=possT[1]-prevPoss[1],dP=(dp0+dp1)?(dp0-dp1)/(dp0+dp1):0;
          mm[0]=cl(mm[0]*0.72+dG*0.55+dS*0.10+dP*0.35,-10,10);mm[1]=cl(mm[1]*0.72-dG*0.55-dS*0.10-dP*0.35,-10,10);
          timeline.push({min:nextMomMin,mm0:+mm[0].toFixed(2),mm1:+mm[1].toFixed(2),g0:g[0],g1:g[1]});
          prevG=[g[0],g[1]];prevSh=[ext.shots[0],ext.shots[1]];prevPoss=[possT[0],possT[1]];nextMomMin+=5;
        }

        // === Dead-Ball & Set-Piece State Machine (players physically run into position!) ===
        if(pauseT>0||pauseKind==='kickoff'){
          addedT+=DT;if(pauseT>0)pauseT-=DT;if(pauseKind==='kickoff')koWait+=DT;
          if(!spInit&&restartPos&&(pauseKind==='corner'||pauseKind==='fk'||pauseKind==='pen'||pauseKind==='goalkick'||pauseKind==='throw')){
            spInit=true;spWait=0;
            pauseT=0.05;
            const rS=restartSide,dS=1-rS,rA=attDir(rS),gXt=oppGX(rS);
            let tkS=null,bdS=99999;
            if(pauseKind==='goalkick'){tkS=findGK(rS)}
            else{for(let i=rS*11;i<rS*11+11;i++){const q=flat[i];if(!q.active||q.isGK)continue;const dd=d2(q.x,q.y,restartPos.x,restartPos.y);if(dd<bdS){bdS=dd;tkS=q}}}
            spTaker=tkS;
            if(pauseKind==='pen'&&spTaker){spTaker._penVar=0;spTaker._penPhase=0;}
            if(pauseKind==='corner'){
              let ai=0,di=0;for(let i=0;i<22;i++){const q=flat[i];if(!q.active||q.isGK)continue;
                if(q===tkS){q.tx=restartPos.x;q.ty=restartPos.y;continue}
                if(q.side===rS){if(ai<6){q.tx=wX(rS,87+(ai%3)*2.8);q.ty=cl(23+(ai%5)*4.6,21,44);ai++}else{q.tx=wX(rS,56+(ai%2)*10);q.ty=cl(22+(ai%3)*10,16,49);ai++}}
                else{if(di<7){q.tx=wX(rS,90+(di%3)*2.4);q.ty=cl(23+(di%5)*4.2,21,44)}else{q.tx=wX(rS,62+(di%2)*10);q.ty=cl(24+(di%3)*8,18,47)}di++}}
            }else if(pauseKind==='fk'&&attXOf(rS,restartPos.x)>64){
              const ang=Math.atan2(GY-restartPos.y,gXt-restartPos.x),wx0=restartPos.x+Math.cos(ang)*9.15,wy0=restartPos.y+Math.sin(ang)*9.15;
              let wi=0,ai=0;for(let i=0;i<22;i++){const q=flat[i];if(!q.active||q.isGK)continue;
                if(q===tkS){q.tx=restartPos.x-Math.cos(ang)*1.2;q.ty=restartPos.y-Math.sin(ang)*1.2;continue}
                if(q.side===dS&&wi<3){const off=(wi-1)*1.15;q.tx=cl(wx0-Math.sin(ang)*off,4,96);q.ty=cl(wy0+Math.cos(ang)*off,4,61);wi++}
                else if(q.side===rS&&attXOf(rS,q.x)>50){q.tx=wX(rS,83+(ai%3)*2.5);q.ty=cl(22+(ai%5)*5,18,47);ai++}}
            }else if(pauseKind==='goalkick'){
              for(let i=0;i<22;i++){const q=flat[i];if(!q.active)continue;
                if(q===tkS){q.tx=restartPos.x-rA*0.9;q.ty=restartPos.y;continue}
                if(q.side===rS){q.tx=wX(rS,cl(q.isDef?14+(q.isFB?8:0):q.hx*0.72,10,62));q.ty=bY(rS,q.hy)}
                else if(!q.isGK){q.tx=wX(rS,cl(Math.max(22,attXOf(rS,q.x)),22,82));q.ty=bY(dS,q.hy)}}
            }else if(pauseKind==='throw'){
              for(let i=0;i<22;i++){const q=flat[i];if(!q.active||q.isGK)continue;
                if(q===tkS){q.tx=restartPos.x;q.ty=restartPos.y;continue}
                const dTo=ds(q.x,q.y,restartPos.x,restartPos.y);
                if(q.side===rS&&dTo<22){q.tx=cl(restartPos.x+rA*rnd(5,12),4,96);q.ty=cl(restartPos.y+(restartPos.y<GY?rnd(5,14):-rnd(5,14)),5,60)}
                else if(q.side===dS&&dTo<14){q.tx=cl(restartPos.x-rA*rnd(2,6),4,96);q.ty=cl(restartPos.y+(restartPos.y<GY?rnd(3,9):-rnd(3,9)),5,60)}}
            }else if(pauseKind==='pen'){
              for(let i=0;i<22;i++){const q=flat[i];if(!q.active)continue;
                if(q.isGK&&q.side===dS){q.tx=wX(dS,1.1);q.ty=GY}
                else if(q===tkS){q.tx=restartPos.x-rA*1.6;q.ty=GY}
                else if(!q.isGK){q.tx=wX(rS,cl(76+(i%4)*1.2,74,81));q.ty=cl(14+(i%8)*5.2,12,53)}}
              if(recordTape)logEv(`PENALTY! Players crowd the referee…`,0);
            }
          }
          if(spInit&&pauseT<=0&&spTaker&&restartPos&&d2(spTaker.x,spTaker.y,restartPos.x,restartPos.y)>2.8&&spWait<9.0){spWait+=DT;pauseT=0.2}
          for(let i=0;i<22;i++){
            const p=flat[i];if(!p.active)continue;
            const dx=p.tx-p.x,dy=p.ty-p.y,dd=dx*dx+dy*dy;
            if(dd>0.12){const d=Math.sqrt(dd),ms=6.6+(p.spd/100)*2.4,v=Math.min(ms,d*2.8);p.vx=dx/d*v;p.vy=dy/d*v;p.x=cl(p.x+p.vx*DT,0.5,99.5);p.y=cl(p.y+p.vy*DT,0.5,64.5);p.ang=lerpA(p.ang,Math.atan2(p.vy,p.vx),0.35)}
            else{p.vx=0;p.vy=0;p.ang=lerpA(p.ang,Math.atan2(GY-p.y,50-p.x),0.25)}
          }
          if(pauseKind==='kickoff'){ball.x+=(50-ball.x)*0.10;ball.y+=(GY-ball.y)*0.10;ball.z*=0.75;if(d2(ball.x,ball.y,50,GY)<0.20){ball.x=50;ball.y=GY;ball.z=0}}
          if(pauseKind==='goal'&&pauseT<=0){setKO(restartSide,true);ball.vx=0;ball.vy=0;ball.vz=0;ball.owner=null;if(recordTape)logEv('Returning for kick-off…',0)}
          else if(pauseKind==='kickoff'&&pauseT<=0&&(allReady()||koWait>22)){pauseKind='';koWait=0;ball.x=50;ball.y=GY;ball.z=0;ball.owner=koTaker;koTaker.holdT=0.8;if(recordTape)logEv(`Kick-Off (${pl[restartSide].T.name})`,0)}
          else if(restartPos&&pauseT<=0){
            const tk=spTaker||(()=>{let bp=null,bd=99999;for(let i=restartSide*11;i<restartSide*11+11;i++){const p=flat[i];if(!p.active)continue;const dd=d2(p.x,p.y,restartPos.x,restartPos.y);if(dd<bd){bd=dd;bp=p}}return bp})();
            if(tk){
              ball.x=restartPos.x;ball.y=restartPos.y;ball.z=0;ball.vx=0;ball.vy=0;ball.vz=0;ball.owner=tk;
              if(d2(tk.x,tk.y,restartPos.x,restartPos.y)>2.5){tk.x+=(restartPos.x-tk.x)*0.55;tk.y+=(restartPos.y-tk.y)*0.55}
              tk.holdT=0.4;
              const rk=pauseKind;pauseKind='';restartPos=null;spInit=false;spTaker=null;spWait=0;
              if(rk==='throw'){
                let mt=null,md=99999;for(let i=tk.side*11;i<tk.side*11+11;i++){const m=flat[i];if(!m.active||m===tk)continue;const dd=d2(m.x,m.y,tk.x,tk.y);if(dd<md){md=dd;mt=m}}
                if(mt){ext.passes[tk.side]++;tk.st.passes++;_sLog(tk.side,tk.slotIdx,'pa',1);kick(tk,mt.x,mt.y,15.0,2.0,'pass');ball.passTarget=mt;if(recordTape)logEv(`${tk.sn} throws in to ${mt.sn}`,0)}
              }else if(rk==='corner'){
                ext.corners[tk.side]++;_sLog(tk.side,tk.slotIdx,'co',1);let bm=null,bh=-1;for(let i=tk.side*11;i<tk.side*11+11;i++){const m=flat[i];if(m.active&&m!==tk&&!m.isGK&&m.hed>bh){bh=m.hed;bm=m}}
                ext.passes[tk.side]++;ext.crosses[tk.side]++;tk.st.passes++;tk.st.crosses++;_sLog(tk.side,tk.slotIdx,'pa',1);_sLog(tk.side,tk.slotIdx,'cr',1);
                kick(tk,attDir(tk.side)>0?91:9,GY+rnd(-5,5),18.5,5.0,'cross');lastCrossSide=tk.side;lastCrossTime=simT;if(recordTape)logEv(`CORNER! ${tk.sn} toward ${bm?bm.sn:'box'}`,0);
              }else if(rk==='pen'){
                ext.pens[tk.side]++;_sLog(tk.side,tk.slotIdx,'pn',1);const opGK=findGK(1-tk.side);
                const tE=eff(tk,'stp',min)*0.5+eff(tk,'sht',min)*0.3+eff(tk,'dec',min)*0.2,gE=opGK?eff(opGK,'gk',min):mOvr;
                const gp=cl((0.65+(tE-gE)*0.0035)/gkMul+(finish-1)*0.08,0.50,0.86),isG=Math.random()<gp,onT=isG||Math.random()<0.72;
                tk._shotTag='pen';recShotDiag(tk,11,gp,isG,onT,false);
                if(isG){recGoal(tk.side,tk,'penalty',min,null);restartSide=1-tk.side;pauseT=3.2;pauseKind='goal';ball.x=attDir(tk.side)>0?100.8:-0.8;ball.y=GY;ball.owner=null}
                else if(onT&&opGK){ext.saves[1-tk.side]++;opGK.st.saves++;_sLog(opGK.side,opGK.slotIdx,'sv',1);diag.saveCnt++;ball.owner=opGK;opGK.gkHands=true;opGK.holdT=1.5;if(recordTape)logEv(`PENALTY SAVED by ${opGK.sn}!`,0)}
                else{ball.owner=null;restartSide=1-tk.side;pauseKind='goalkick';restartPos={x:attDir(tk.side)>0?94.5:5.5,y:GY};pauseT=1.3;if(recordTape)logEv(`PENALTY MISSED by ${tk.sn}!`,0)}
              }else if(rk==='fk'&&ds(tk.x,tk.y,oppGX(tk.side),GY)<33&&Math.random()<cl(0.56*shotVol,0,0.95)){
                diag._aud.fkDirect++;const gX=oppGX(tk.side),dG=ds(tk.x,tk.y,gX,GY),opGK=findGK(1-tk.side),stpE=eff(tk,'stp',min),gkE=opGK?eff(opGK,'gk',min):mOvr;
                tk._lastShotXg=cl(0.545*Math.exp(-dG*0.045)*(stpE/Math.max(25,gkE)),0.04,0.38);tk._lastShotD=dG;lastShotTime=simT;
                const wallBlk=cl(0.34-(stpE-68)*0.006,0.16,0.50);
                if(Math.random()<wallBlk){diag._aud.fkw++;tk._shotTag='fkw';ext.shots[tk.side]++;tk.st.shots++;_sLog(tk.side,tk.slotIdx,'sh',1);ext.blocks[1-tk.side]++;_sLog(1-tk.side,-1,'bl',1);kick(tk,tk.x+attDir(tk.side)*4,tk.y+rnd(-8,8),10,1.2,'pass');if(recordTape)logEv(`Free kick hits the wall!`,0)}
                else{const acc=cl(0.44+(stpE-mOvr)*0.008,0.22,0.70);
                const aim=Math.random()<acc?(opGK&&opGK.y>GY?G_TOP+rnd(0.2,2.2):G_BOT-rnd(0.2,2.2)):(Math.random()<0.5?G_TOP-rnd(1.0,4.2):G_BOT+rnd(1.0,4.2));
                tk._shotTag='fk';tk._fkShot=true;kick(tk,gX,aim,25.5,rnd(2.2,3.5),'shot');ball.lastKind='fk';if(recordTape)logEv(`FREE KICK by ${tk.sn}!`,0)}
              }else if(rk==='goalkick'){
                const o=tk.side*11,goLong=Math.random()<0.42;let tgt=null,bsc=-999;
                for(let i=o;i<o+11;i++){const m=flat[i];if(!m.active||m===tk)continue;const d=ds(tk.x,tk.y,m.x,m.y),sp=Math.min(14,findNOpp(m));const sc=sp*2+(goLong?(d>30&&d<62?14:-6):(d>10&&d<28?14:-8))+(goLong?m.hed*0.1:0);if(sc>bsc){bsc=sc;tgt=m}}
                if(tgt){const d=ds(tk.x,tk.y,tgt.x,tgt.y),air=d>26;ext.passes[tk.side]++;tk.st.passes++;_sLog(tk.side,tk.slotIdx,'pa',1);kick(tk,tgt.x,tgt.y,air?21.5:17.5,air?cl(d*0.14,4.2,6.5):0,air?'loft':'pass');ball.passTarget=tgt;if(recordTape)logEv(`${tk.sn} takes goal kick to ${tgt.sn}`,0)}
              }else if(rk==='fk'){
                const o=tk.side*11;let target=null,best=-999;
                for(let i=o;i<o+11;i++){
                  const m=flat[i];if(!m.active||m===tk||m.isGK)continue;
                  const tx=cl(m.x,3,97),ty=cl(m.y,8,57),d=ds(tk.x,tk.y,tx,ty),ax=attXOf(tk.side,tx),lc=lane(tk,tx,ty);
                  const width=m.isW&&Math.abs(m.y-GY)>18?5:(m.isFB?2:0),score=lc*12-d*0.08+(ax-attXOf(tk.side,tk.x))*0.10+width+(m.pas-mOvr)*0.03;
                  if(score>best){best=score;target=m}
                }
                if(target){
                  const tx=cl(target.x,3,97),ty=cl(target.y,8,57),d=ds(tk.x,tk.y,tx,ty),air=d>30,cross=attXOf(tk.side,tk.x)>64&&Math.abs(tk.y-GY)>18&&attXOf(tk.side,target.x)>70;
                  ext.passes[tk.side]++;tk.st.passes++;_sLog(tk.side,tk.slotIdx,'pa',1);
                  if(cross){ext.crosses[tk.side]++;tk.st.crosses++;_sLog(tk.side,tk.slotIdx,'cr',1);lastCrossSide=tk.side;lastCrossTime=simT}
                  kick(tk,tx,ty,air?20.5:17.5,air?cl(d*0.13,3.2,5.5):0,cross?'cross':air?'loft':'pass');ball.passTarget=target;
                  if(recordTape)logEv(`${tk.sn} delivers the free kick to ${target.sn}`,0);
                }else kick(tk,wX(tk.side,45),GY,16,0,'pass');
              }else decide(tk);
            }else pauseKind='';
          }
          simT+=DT;if(recordTape)recordFrame();continue;
        }

        simT+=DT;
        if(ball.owner)possT[ball.owner.side]++;
        // Open-play stamina drain: low-stamina players fade faster; substitutes enter fresh.
        for(let i=0;i<22;i++){
          const p=flat[i];if(!p.active)continue;
          const base=p.staBase==null?p.sta:p.staBase;
          const role=p.isGK?0.35:(p.isW?1.15:(p.isDef?0.90:1.0));
          const exertion=p===ball.owner?1.12:1.0;
          p.sta=cl(p.sta-(0.0012+(100-base)*0.000025)*role*exertion*DT*staminaMul,12,99);
        }

        // Off-ball foul & yellow/red (~25F, ~4.0Y, ~0.16R)
        if(!isET&&min!==lastFoulMin){
          lastFoulMin=min;
          if(Math.random()<0.16*derbyFoul*foulScale){
            const sd=Math.random()<0.5?0:1,P=pl[sd],o=sd*11,flP=flat[o+1+Math.floor(Math.random()*9)];
            if(flP&&flP.active&&!flP.isGK){
              fouls[sd]++;const alrB=P.cards.some(c=>c.id===flP.id);
              if(Math.random()<0.0043*derbyR*redScale)doCard(P,flP,min,true);
              else if(Math.random()<0.19*derbyY*yellowScale*(alrB?0.05:1))doCard(P,flP,min,false);
              ext.freeKicks[1-sd]++;_sLog(1-sd,-1,'fk',1);_sLog(sd,-1,'fl',1);
            }
          }
        }
        if(!isET&&min>=60&&min<=82&&min!==lastSubMin){
          lastSubMin=min;
          for(let sd=0;sd<2;sd++){const P=pl[sd];if(P.subs.length<3&&Math.random()<0.08){let c=null,ls=999;for(let i=sd*11;i<sd*11+11;i++){const p=flat[i];if(p.active&&!p.isGK&&p.sta<ls){ls=p.sta;c=p}}if(c)doSub(P,c,false,min)}}
        }
        if(Math.random()<injP/27000){const P=pl[Math.random()<0.5?0:1];if(!P.inj){let v=null;for(let i=P.side*11;i<P.side*11+11;i++)if(flat[i].active&&!flat[i].isGK){v=flat[i];break}if(v){const dur=typeof injDur==='function'?injDur():2;const inP=doSub(P,v,true,min);P.inj={l:v,minute:min,dur,inP};diag.inMatchInj++;if(recordTape)logEv(`INJURY: ${v.sn} (${P.T.name})`,0)}}}

        // === Phase 1: Synchronous timers & carrier decision on frozen snapshot ===
        decQ.length=0;
        for(let i=0;i<22;i++){
          const p=flat[i];if(!p.active)continue;
          if(p.kickCd>0)p.kickCd-=DT;if(p.duelCd>0)p.duelCd-=DT;if(p.holdT>0)p.holdT-=DT;
          p.aiT-=DT;if(p.aiT<=0){p.aiT=1.1;if(p===ball.owner)decQ.push(p)}
        }
        for(let q=0;q<decQ.length;q++)decide(decQ[q]);

        // === Phase 2: Simultaneous player movement (cached _effSpd + flat Float64Array) ===
        const _reSpd=(min!==_spdMin);if(_reSpd)_spdMin=min;
        const _bo=ball.owner,_noOwn=!_bo;
        for(let i=0;i<22;i++){
          const p=flat[i];if(!p.active){_pa[i]=0;continue}
          _pa[i]=1;
          if(_reSpd||p._spdV==null)p._spdV=5.2+(eff(p,'spd',min)*0.042);
          let px=p.x,py=p.y,vx=p.vx,vy=p.vy;
          const dx=p.tx-px,dy=p.ty-py,dd=dx*dx+dy*dy,isBO=(p===_bo),isGK=p.isGK;
          if(dd>0.06){
            const d=Math.sqrt(dd);
            const topSpd=(isGK?(p._gkSweeping?6.1:4.8):p._spdV)*(isBO?0.87:1);
            const gear=isGK?1.0:(d<2.2?0.50:((isBO||(_noOwn&&d<16)||d>9.5)?1.0:0.74));
            const ms=topSpd*gear,dv=ms<d*2.5?ms:d*2.5,inv=dv/d,tvx=dx*inv,tvy=dy*inv;
            const acc=(vx*tvx+vy*tvy<0)?0.56:(isBO?0.46:0.40);
            vx+=(tvx-vx)*acc;vy+=(tvy-vy)*acc;
            if(isBO||(stepN&3)===0)p.ang=lerpA(p.ang,Math.atan2(vy,vx),(vx*vx+vy*vy>30.25)?0.26:0.40);
          }else{
            vx*=0.56;vy*=0.56;
          }
          if(isGK){
            const sw=p._gkSweeping;
            const gAx=cl(attXOf(p.side,px+vx*DT),sw?0.9:1.0,sw?15.6:6.2);
            px=wX(p.side,gAx);py=cl(py+vy*DT,sw?13.8:28.2,sw?51.2:36.8);
          }else{
            px+=vx*DT;if(px<0.8)px=0.8;else if(px>99.2)px=99.2;
            py+=vy*DT;if(py<0.8)py=0.8;else if(py>64.2)py=64.2;
          }
          p.x=px;p.y=py;p.vx=vx;p.vy=vy;_px[i]=px;_py[i]=py;
          if(audit&&isGK){diag._aud.gkDistSum+=attXOf(p.side,px);diag._aud.gkCnt++}
        }

        // Fast off-ball refresh on turnover OR every 0.6s (stepN % 3 === 0 at 5 Hz)
        const _curOwnS=ball.owner?ball.owner.side:ball.lastSide;
        if((stepN++%3)===0||_curOwnS!==_lastOwnerSide){_lastOwnerSide=_curOwnS;updOff()}

        // === Solid separation + real multi-defender tackling (spatial grid) ===
        for(let k=0;k<_gridUsed.length;k++)_grid[_gridUsed[k]].length=0;
        _gridUsed.length=0;
        for(let i=0;i<22;i++){
          if(!_pa[i])continue;
          const gx=cl((_px[i]*0.5)|0,0,_gridW-1),gy=cl((_py[i]*0.5)|0,0,_gridH-1),cell=gy*_gridW+gx;
          if(!_grid[cell].length)_gridUsed.push(cell);_grid[cell].push(i);
        }
        separation:
        for(let i=0;i<22;i++){
          if(!_pa[i])continue;
          const ax=_px[i],ay=_py[i],gx=cl((ax*0.5)|0,0,_gridW-1),gy=cl((ay*0.5)|0,0,_gridH-1);
          for(let yy=Math.max(0,gy-1);yy<=Math.min(_gridH-1,gy+1);yy++){
            for(let xx=Math.max(0,gx-1);xx<=Math.min(_gridW-1,gx+1);xx++){
              const bucket=_grid[yy*_gridW+xx];
              for(let q=0;q<bucket.length;q++){
                const j=bucket[q];if(j<=i)continue;
                const dx=_px[j]-ax;if(dx>1.7||dx<-1.7)continue;
                const dy=_py[j]-ay;if(dy>1.7||dy<-1.7)continue;
                const dd=dx*dx+dy*dy;
                if(dd>0.0001&&dd<2.7225){const a1=flat[i],b1=flat[j];
                  const d=Math.sqrt(dd),pu=(1.65-d)*0.52,ux=dx/d,uy=dy/d;
                  if(!a1.isGK){a1.x-=ux*pu*(b1.isGK?2:1);a1.y-=uy*pu*(b1.isGK?2:1)}if(!b1.isGK){b1.x+=ux*pu*(a1.isGK?2:1);b1.y+=uy*pu*(a1.isGK?2:1)}
                  if((a1===ball.owner||b1===ball.owner)&&!(ball.owner&&ball.owner.gkHands)&&a1.side!==b1.side&&a1.duelCd<=0&&b1.duelCd<=0){
                    const car=a1===ball.owner?a1:b1,def=car===a1?b1:a1;
                    car.duelCd=0.55;def.duelCd=1.8;
                    const inBox=attXOf(car.side,car.x)>83.5&&car.y>12.4&&car.y<52.6;
                    const fP=(inBox?0.00075*penaltyMul:0.008)*derbyFoul*foulScale*(STY[pl[def.side].style]?.foul||1);
                    if(Math.random()<fP){
                      fouls[def.side]++;_sLog(def.side,-1,'fl',1);const alrB=pl[def.side].cards.some(c=>c.id===def.id);
                      if(Math.random()<0.0043*derbyR*redScale)doCard(pl[def.side],def,min,true);
                      else if(Math.random()<0.19*derbyY*yellowScale*(alrB?0.05:1))doCard(pl[def.side],def,min,false);
                      ball.owner=null;ball.vx=0;ball.vy=0;ball.vz=0;restartSide=car.side;
                      if(inBox){pauseKind='pen';restartPos={x:attDir(car.side)>0?89:11,y:GY};pauseT=1.5;if(recordTape)logEv(`PENALTY to ${pl[car.side].T.name}!`,0)}
                      else{ext.freeKicks[car.side]++;_sLog(car.side,-1,'fk',1);pauseKind='fk';restartPos={x:car.x,y:car.y};pauseT=1.2;if(recordTape)logEv(`FOUL by ${def.sn}`,0)}
                      ball.x=restartPos.x;ball.y=restartPos.y;break separation;
                    }
                    const goalSide=(def.x-car.x)*attDir(def.side)<1.0;
                const defScore=eff(def,'def',min)*0.45+eff(def,'phy',min)*0.30+eff(def,'spd',min)*0.25;
                const carScore=eff(car,'drb',min)*0.44+eff(car,'spd',min)*0.26+eff(car,'hld',min)*0.20+eff(car,'phy',min)*0.10+3;
                if(defScore+rnd(-8,8)>carScore+rnd(-8,8)&&(goalSide||Math.random()<0.30)){
                      if(Math.random()<0.12){ext.tackles[def.side]++;def.st.tackles++;_sLog(def.side,def.slotIdx,'tk',1)}
                      if(Math.random()<0.58){ball.owner=def;ball.lastSide=def.side;def.holdT=1.4;def.kickCd=0.45;if(recordTape)logEv(`${def.sn} tackles ${car.sn}`,0)}
                      else{ball.owner=null;ball.vx=ux*rnd(-7,7);ball.vy=uy*rnd(-7,7);ball.vz=0.8;if(recordTape)logEv(`${def.sn} strips ${car.sn}`,0)}
                    }else{
                      /* Contact jostle: slight realistic slowdown (no free warp/boost, no runaway dribblesOk!) */
                      car.vx*=0.86;car.vy*=0.86;
                    }
                  }
                }
              }
            }
          }
        }

        // === Ball Physics + CM 03/04 Stride-Knock Dribbling ===
        const prevBX=ball.x,prevBY=ball.y;
        if(ball.owner){
          const o=ball.owner,isRun=(o.vx*o.vx+o.vy*o.vy)>2.25,ph=(simT*2.6+o.flatIdx*0.37)%1;
          const ld=o.gkHands?0.45:(isRun?(ph<0.28?0.55+(ph/0.28)*1.20:1.75-((ph-0.28)/0.72)*1.20):0.60);
          ball.x=cl(o.x+Math.cos(o.ang)*ld,0.5,99.5);ball.y=cl(o.y+Math.sin(o.ang)*ld,0.5,64.5);ball.z=o.gkHands?1.05:0;ball.vx=o.vx;ball.vy=o.vy;ball.vz=0;
        }else if(pauseT<=0&&pauseKind===''){
          const px0=ball.x,py0=ball.y;
          ball.x+=ball.vx*DT;ball.y+=ball.vy*DT;ball.z+=ball.vz*DT;
          if(ball.z>0){ball.vz-=16.5*DT;ball.vx*=0.985;ball.vy*=0.985}
          if(ball.z<=0){ball.z=0;if(ball.vz<-1.2)ball.vz=-ball.vz*0.46;else ball.vz=0;ball.vx*=0.89;ball.vy*=0.89}
          let hit=false;
          const maxZ=ball.kind==='cross'?3.4:2.85;
          if(ball.z<maxZ){
            const _flip=(stepN&1)===1;
            const _bx0=(px0<ball.x?px0:ball.x)-10.5,_bx1=(px0>ball.x?px0:ball.x)+10.5,_by0=(py0<ball.y?py0:ball.y)-10.5,_by1=(py0>ball.y?py0:ball.y)+10.5;
            for(let _ii=0;_ii<22;_ii++){
              const p=flat[_flip?(21-_ii):_ii];if(!p.active||p.kickCd>0||(!p.isGK&&ball.kind!=='cross'&&ball.z>=1.95))continue;
              if(p.x<_bx0||p.x>_bx1||p.y<_by0||p.y>_by1)continue;
              const sameS=(ball.lastSide===p.side);
              const rr=p.isGK?(ball.kind==='shot'?(ball.lastKind==='header'?16:10.5):5.06):(ball.kind==='cross'?2.60:(sameS?5.30:0.18));
              if(segD2(px0,py0,ball.x,ball.y,p.x,p.y)<rr){
                if(!sameS&&!p.isGK&&(ball.kind==='pass'||ball.kind==='loft')){
                  const iChance=cl(0.16+(eff(p,'def',min)+eff(p,'dec',min)-2*mOvr)*0.005-(ball.vx*ball.vx+ball.vy*ball.vy)*0.00035,0.04,0.52);
                  if(Math.random()>iChance){ball.vx*=0.86;ball.vy*=0.86;ball.vy+=p.y<ball.y?1.5:-1.5;p.kickCd=0.35;continue}
                }
                if(ball.kind==='shot'&&!sameS){
                  const sh=ball.lastPlayer;
                  if(p.isGK){
                    const xg=sh?sh._lastShotXg||0.10:0.10,sd=sh?sh._lastShotD||15:15;
                    const sE=sh?eff(sh,'sht',min):mOvr,gE=eff(p,'gk',min);
                    if(ball._gkTested)continue;
                    if(sh&&((attDir(sh.side)>0&&p.x<ball._relX-2.2)||(attDir(sh.side)<0&&p.x>ball._relX+2.2)))continue;
                    ball._gkTested=true;
                    const gx0=ownGX(p.side);
                    let onT=false,bx=ball.x,by=ball.y,bz=ball.z,bvx=ball.vx,bvy=ball.vy,bvz=ball.vz;
                    for(let k=0;k<14;k++){
                      const pbx=bx,pby=by,pbz=bz;
                      bx+=bvx*DT;by+=bvy*DT;bz+=bvz*DT;
                      if(bz>0){bvz-=16.5*DT;bvx*=0.985;bvy*=0.985}
                      if(bz<=0){bz=0;if(bvz<-1.2)bvz=-bvz*0.46;else bvz=0;bvx*=0.89;bvy*=0.89}
                      if((bvx>0&&bx>=gx0&&pbx<gx0)||(bvx<0&&bx<=gx0&&pbx>gx0)){
                        const fr=(gx0-pbx)/((bx-pbx)||1),yC=pby+(by-pby)*fr,zC=pbz+(bz-pbz)*fr;
                        onT=(yC>G_TOP+0.12&&yC<G_BOT-0.12&&zC<G_H+0.15);break;
                      }
                      if(by<-0.5||by>PH+0.5)break;
                    }
                    diag._aud.gkT++;
                    if(!onT)continue;
                    diag._aud.gkO++;
                    const hBonus=(ball.lastKind==='header')?0.0:((ball.lastKind==='fk')?0.05:0);
                    const haFin=(!neutral&&sh&&sh.side===0)?-0.014:0;
                    const svP=cl((0.788+hBonus+haFin+(gE-sE)*0.0105)*gkMul,0.30,0.95);
                    diag._aud.gkS+=svP;
                    if(Math.random()<svP){
                      if(sh)recShotDiag(sh,sd,xg,false,true,false);
                      ext.saves[p.side]++;p.st.saves++;_sLog(p.side,p.slotIdx,'sv',1);diag.saveCnt++;
                      ball.kind='loose';
                      const cP=cl(0.64+(gE+eff(p,'hld',min)-mOvr*2)*0.008,0.42,0.86);
                      if(Math.random()<cP){ball.owner=p;ball.passTarget=null;ball.lastSide=p.side;p.gkHands=true;p.holdT=rnd(1.8,3.0);p.kickCd=0.5;if(recordTape)logEv(`${p.sn} saves & holds!`,0)}
                      else if(Math.random()<cl(0.68*cornerMul,0,0.98)){
                        restartSide=sh?sh.side:(1-p.side);pauseKind='corner';pauseT=0.05;
                        restartPos={x:isLeft(p.side)?1.2:98.8,y:ball.y<GY?1.2:63.8};ball.x=restartPos.x;ball.y=restartPos.y;ball.vx=0;ball.vy=0;ball.vz=0;
                        if(recordTape)logEv(`${p.sn} tips it behind for a corner!`,0);
                      }else{ball.vx=-ball.vx*0.35+rnd(-4,4);ball.vy=rnd(-8,8);ball.vz=1.1;ball.lastSide=p.side;p.kickCd=0.45;if(recordTape)logEv(`${p.sn} parries!`,0)}
                      hit=true;break;
                    }else continue;
                  }else{
                    if(ball.lastKind==='fk'&&Math.random()<0.72)continue;
                    if(sh)recShotDiag(sh,sh._lastShotD||15,sh._lastShotXg||0.08,false,false,true);
                    ball.kind='loose';
                    ext.blocks[p.side]++;p.st.blocks++;_sLog(p.side,p.slotIdx,'bl',1);
                    if(Math.random()<cl(0.64*cornerMul,0,0.98)){
                      restartSide=sh?sh.side:(1-p.side);pauseKind='corner';pauseT=1.4;
                      restartPos={x:isLeft(p.side)?1.2:98.8,y:ball.y<GY?1.2:63.8};ball.x=restartPos.x;ball.y=restartPos.y;ball.vx=0;ball.vy=0;ball.vz=0;
                      if(recordTape)logEv(`BLOCKED behind for corner by ${p.sn}`,0);
                    }else{ball.vx=-ball.vx*0.3+rnd(-4,4);ball.vy=rnd(-6,6);ball.lastSide=p.side;p.kickCd=0.4;if(recordTape)logEv(`BLOCKED by ${p.sn}`,0)}
                    hit=true;break;
                  }
                }
                if(ball.kind==='cross'&&simT-lastCrossTime<4.0&&attXOf(lastCrossSide,ball.x)>76&&p.isGK&&attXOf(p.side,ball.x)<8.2&&Math.abs(ball.y-GY)<9.5){
                  const _claim=(eff(p,'gk',min)*0.55+eff(p,'hed',min)*0.22+eff(p,'phy',min)*0.23);
                  if(Math.random()<cl((0.28+(_claim-mOvr)*0.012)*gkMul,0.14,0.62)){ball.owner=p;ball.lastSide=p.side;p.gkHands=true;p.holdT=rnd(1.4,2.4);ext.interceptions[p.side]++;p.st.interceptions++;_sLog(p.side,p.slotIdx,'in',1);if(recordTape)logEv(`${p.sn} claims the cross!`,0);hit=true;break}
                }
                if(ball.kind==='cross'&&simT-lastCrossTime<4.0&&attXOf(lastCrossSide,ball.x)>76&&!p.isGK){
                  ext.aerials[0]++;ext.aerials[1]++;diag.aerAtt++;
                  let attM=p,defM=p,bh=-1,bd2=999;
                  for(let k=0;k<22;k++){const q=flat[k];if(!q.active||q.isGK)continue;const dq=d2(q.x,q.y,ball.x,ball.y);if(q.side===lastCrossSide&&dq<64){const sc=q.hed+(q.at==='ST'?12:q.isW?10:q.isM?6:-14);if(sc>bh){bh=sc;attM=q}}else if(q.side!==lastCrossSide&&dq<bd2){bd2=dq;defM=q}}
                  attM.st.aerials++;defM.st.aerials++;
                  const aP=eff(attM,'hed',min)*0.65+eff(attM,'phy',min)*0.35,dP=eff(defM,'hed',min)*0.52+eff(defM,'phy',min)*0.30+eff(defM,'def',min)*0.18;
                  const hDiff=(aP-dP)*0.012;
                  if(Math.random()<cl((0.195+hDiff)*shotVol,0.05,0.40)){
                    ext.aerialsOk[lastCrossSide]++;ext.crossesOk[lastCrossSide]++;attM.st.aerialsOk++;diag.aerOk++;
                    const gK=findGK(1-lastCrossSide),hE=eff(attM,'hed',min),gE=gK?eff(gK,'gk',min):mOvr;
                    attM._lastShotXg=cl(0.187*((hE+12)/Math.max(20,gE+12)),0.038,0.32);attM._lastShotD=ds(attM.x,attM.y,oppGX(lastCrossSide),GY);
                    attM._shotTag='head';ball.z=1.35;lastShotTime=simT;kick(attM,oppGX(lastCrossSide),GY+(Math.random()<cl(0.58+(hE-mOvr)*0.012+(finish-1)*0.08,0.38,0.76)?rnd(-3.4,3.4):(Math.random()<0.5?-1:1)*rnd(3.8,7.0)),19.5,0.55,'shot');ball.lastKind='header';
                    if(recordTape)logEv(`HEADER! ${attM.sn}`,0);hit=true;break;
                  }else{
                    ext.aerialsOk[1-lastCrossSide]++;defM.st.aerialsOk++;
                    if(Math.random()<cl(0.34*cornerMul,0,0.95)){restartSide=lastCrossSide;pauseKind='corner';pauseT=0.05;restartPos={x:attDir(lastCrossSide)>0?98.8:1.2,y:ball.y<GY?1.2:63.8};ball.x=restartPos.x;ball.y=restartPos.y;ball.vx=0;ball.vy=0;ball.vz=0}
                    else{kick(defM,wX(1-lastCrossSide,40),GY+rnd(-18,18),18,4.0,'loft')}
                    hit=true;break;
                  }
                }
                const isPassPlay=ball.kind==='pass'||ball.kind==='cross'||ball.kind==='loft';
                if(!sameS){if(isPassPlay){diag.passFail.opp++;diag.passFailK.opp[ball.kind]=(diag.passFailK.opp[ball.kind]||0)+1}if(isPassPlay&&ball.kind!=='cross'&&(ball.vx*ball.vx+ball.vy*ball.vy)>250&&Math.random()<cl(0.28+(eff(p,'def',min)*0.55+eff(p,'dec',min)*0.45-mOvr)*0.006,0.18,0.75)){ext.interceptions[p.side]++;p.st.interceptions++;_sLog(p.side,p.slotIdx,'in',1);if(recordTape)logEv(`${p.sn} intercepts`,0)}}
                else if(isPassPlay&&(!ball.passTarget||p===ball.passTarget)){ext.passesOk[p.side]++;_sLog(ball.lastPlayer?ball.lastPlayer.side:p.side,ball.lastPlayer?ball.lastPlayer.slotIdx:p.slotIdx,'po',1);if(ball.lastPlayer){ball.lastPlayer.st.passesOk++;diag.passZOk[ball.lastPlayer._lastPassZ||1]++}}
                if(p.isGK&&ball.kind!=='cross'){ball.owner=p;ball.passTarget=null;ball.lastSide=p.side;p.gkHands=true;p.holdT=rnd(1.5,2.6);hit=true;break}
                const pd=findNOpp(p);ball.owner=p;ball.passTarget=null;ball.lastSide=p.side;ball.kind='carry';p.holdT=pd<2.0?0.35:pd<5.5?rnd(1.2,2.4):rnd(2.0,3.4);p.aiT=0.45;hit=true;break;
              }
            }
          }
          if(!hit){
            const inPosts=ball.y>G_TOP&&ball.y<G_BOT&&ball.z<G_H+0.15;
            if(inPosts&&(ball.x>PW+B_RAD||ball.x<-B_RAD)){
              const rE=ball.x>PW,scS=rE?(isLeft(0)?0:1):(isLeft(0)?1:0),sh=ball.lastPlayer;
              if(sh)recShotDiag(sh,sh._lastShotD||14,sh._lastShotXg||0.16,true,true,false);
              const ast=(lastPasser&&lastPasser!==sh&&lastPasser.side===scS&&simT-lastPassTime<8&&(assistChance>=1||Math.random()<assistChance))?lastPasser:null;
              recGoal(scS,sh,ball.lastKind==='header'?'header':ball.lastKind==='fk'?'fk':'foot',min,ast);ball.lastKind='';
              restartSide=1-scS;setKO(restartSide,true);pauseT=0;pauseKind='';ball.x=50;ball.y=GY;ball.z=0;ball.vx=0;ball.vy=0;ball.vz=0;ball.owner=koTaker;
              const cx=rE?94:6,cy=ball.y<GY?12:53;
              for(let i=0;i<22;i++){const p=flat[i];if(!p.active)continue;if(p.side===scS&&!p.isGK){p.tx=p===sh?cx:cx+rnd(-5,5);p.ty=p===sh?cy:cy+rnd(-5,5)}else{p.tx=wX(p.side,p.isGK?3.4:Math.min(42,p.hx*0.78));p.ty=p.isGK?GY:bY(p.side,p.hy)}}
            }else if((ball.x>PW-0.2||ball.x<0.2)&&ball.z<G_H+0.35&&(Math.abs(ball.y-G_TOP)<0.55||Math.abs(ball.y-G_BOT)<0.55)){
              ball.vx=-ball.vx*0.65;ball.x=ball.x>50?PW-0.4:0.4;if(recordTape)logEv('OFF THE POST!',0);
            }else if(ball.y<-B_RAD||ball.y>PH+B_RAD){
              if(ball.kind==='pass'||ball.kind==='loft'){diag.passFail.out++;diag.passFailK.out[ball.kind]=(diag.passFailK.out[ball.kind]||0)+1}
              restartSide=1-ball.lastSide;pauseKind='throw';pauseT=0.05;restartPos={x:cl(ball.x,3,97),y:ball.y<0?1:64};
              ball.x=restartPos.x;ball.y=restartPos.y;ball.z=0;
              ball.vx=0;ball.vy=0;ball.vz=0;if(recordTape)logEv(`Throw-in (${pl[restartSide].T.name})`,0);
            }else if(ball.x<-B_RAD||ball.x>PW+B_RAD){
              if(ball.kind==='pass'||ball.kind==='loft'){diag.passFail.out++;diag.passFailK.out[ball.kind]=(diag.passFailK.out[ball.kind]||0)+1}
              const rE=ball.x>PW,aS=rE?(isLeft(0)?0:1):(isLeft(0)?1:0);
              if(ball.kind==='shot'&&ball.lastPlayer)recShotDiag(ball.lastPlayer,ball.lastPlayer._lastShotD||16,ball.lastPlayer._lastShotXg||0.06,false,false,false);
              if(ball.lastSide===aS){restartSide=1-aS;pauseKind='goalkick';restartPos={x:rE?94.5:5.5,y:ball.y<GY?28.9:36.1}}
              else{restartSide=aS;pauseKind='corner';restartPos={x:rE?98.8:1.2,y:ball.y<GY?1.2:63.8}}
              pauseT=0.05;
              ball.x=restartPos.x;ball.y=restartPos.y;ball.z=0;
              ball.vx=0;ball.vy=0;ball.vz=0;
            }
          }
        }
        if(audit&&pauseKind===''&&_prevOwner&&ball.owner===_prevOwner&&d2(prevBX,prevBY,ball.x,ball.y)>25)diag._aud.bTele++;
        _prevOwner=ball.owner;
        mm[0]*=0.9992;mm[1]*=0.9992;
        if(recordTape)recordFrame();
      }
    };

    setKO(0,true);runPeriod(2700,false);htAdd=cl(Math.round(addedT*0.14)+60,60,240);runPeriod(2700+htAdd,false);
    half=2;addedT=0;simT=2700;setKO(1,true);runPeriod(5400,false);ftAdd=cl(Math.round(addedT*0.14)+120,120,360);runPeriod(5400+ftAdd,false);

    if(opts.needWinner){
      const prior=opts.prior||[0,0];
      if(prior[0]+g[0]===prior[1]+g[1]){
        et=true;half=1;simT=5400;setKO(0,true);runPeriod(6300,true);
        half=2;simT=6300;setKO(1,true);runPeriod(7200,true);
        if(prior[0]+g[0]===prior[1]+g[1]){
          const prOf=(s0,s1)=>{const gE=findGK(s1)?.gk||mOvr;return cl(0.76+(mOvr-gE)*0.0038,0.55,0.90)};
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
    const totP=Math.max(1,possT[0]+possT[1]);
    const secAvg=[0,1].map(sd=>{
      const o={GK:0,DEF:0,MID:0,ATT:0},c={GK:0,DEF:0,MID:0,ATT:0};
      for(const p of pl[sd].allP.slice(0,11)){const v=p.r*p.oopMul;o[p.sec]=(o[p.sec]||0)+v;c[p.sec]=(c[p.sec]||0)+1}
      for(const k of['GK','DEF','MID','ATT'])o[k]=c[k]?o[k]/c[k]:50;return o;
    });
    const s={share:[possT[0]/totP,possT[1]/totP],chances:[ext.shots[0],ext.shots[1]],xg:[ext.xg[0],ext.xg[1]],fouls:[fouls[0],fouls[1]],styles:[pl[0].style,pl[1].style],sec:secAvg};
    const played=pl.map(P=>({
      starters:P.lu.map(l=>l.src),subs:P.subs.map(q=>q.in),
      entries:P.allP.map(p=>({src:p.src,id:p.id,at:p.at,sec:p.sec,starter:p.starter,mins:Math.max(1,Math.min(endMin,p.endM)-p.startM),staStart:p.staBase==null?p.sta:p.staBase,staEnd:p.sta,st2d:p.st}))
    }));
    const motm=(typeof computeMatchRatings==='function')?computeMatchRatings(pl.map((P,si)=>({side:si,entries:played[si].entries})),g,s,ev,endMin,penSO):null;
    const replayOut=recordReplay?{_isCMTape:true,flat:true,hz:HZ,stride:STRIDE,length:frameCnt,frames:tapeBuf.subarray(0,frameCnt*STRIDE),meta,evLog,subLog,statLog,offsideLog,_ev:ev,_g:[g[0],g[1]],_s:s,_ext:ext}:null;
    if(highlightRing)for(const c of activeClips){c.length=Math.min(frameCnt,c.end)-c.start;if(c.length>0)completedClips.push(c)}
    activeClips.length=0;completedClips.sort((a,b)=>a.goalFrame-b.goalFrame);
    const highlightReels=[];
    if(highlightRing&&evLog){
      const rebase=(list,start)=> (list||[]).filter(e=>e[0]>=start).map(e=>[e[0]-start,...e.slice(1)]);
      for(const clip of completedClips){
        const start=clip.start,length=clip.length;if(length<=0)continue;
        const frames=new Int16Array(length*STRIDE);frames.set(clip.frames.subarray(0,length*STRIDE));
        const clipEvents=(list)=>rebase(list,start).filter(e=>e[0]<length);
        const priorAtZero=(list)=>(list||[]).filter(e=>e[0]<start).map(e=>[0,...e.slice(1)]);
        const baseScore=[0,0];for(const e of evLog){if(e[0]>=start)break;if(e[3]!==1)continue;const nm=(e[2]||'').match(/(\d+)-(\d+)/);if(nm){baseScore[0]=+nm[1];baseScore[1]=+nm[2]}}
        highlightReels.push({_isCMTape:true,flat:true,hz:HZ,stride:STRIDE,length,frames,meta,evLog:clipEvents(evLog),subLog:[...priorAtZero(subLog),...clipEvents(subLog)],statLog:[...priorAtZero(statLog),...clipEvents(statLog)],offsideLog:clipEvents(offsideLog),_ev:ev,_g:[g[0],g[1]],_s:s,_ext:ext,baseScore,highlight:true,goalMinute:clip.goalMinute,goalText:clip.goalText,sourceFrame:clip.goalFrame});
      }
    }
    return{home_goals:g[0],away_goals:g[1],events:ev,stats:s,statsBase:s,pen:[{},{}],derby,et,penSO,played,timeline,motm,extStats:ext,shotMap,diag,replay:replayOut,highlightReels};
  };
})();
