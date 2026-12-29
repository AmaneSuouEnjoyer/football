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
  const SH_ROLE={ST:3.60,WING:0.95,AMC:1.30,WM:0.82,MID:1.10,DM:0.32,FB:0.10,DC:0.05,GK:0.0};
  const cl=(v,a,b)=>v<a?a:(v>b?b:v);
  const d2=(x1,y1,x2,y2)=>{const a=x2-x1,b=y2-y1;return a*a+b*b};
  const ds=(x1,y1,x2,y2)=>Math.hypot(x2-x1,y2-y1);
  const rnd=(a,b)=>a+Math.random()*(b-a);
  const segD2=(x1,y1,x2,y2,px,py)=>{
    const dx=x2-x1,dy=y2-y1,l2=dx*dx+dy*dy;
    if(l2<0.0001){const a=px-x1,b=py-y1;return a*a+b*b}
    let t=((px-x1)*dx+(py-y1)*dy)/l2;if(t<0)t=0;else if(t>1)t=1;
    const ex=px-(x1+t*dx),ey=py-(y1+t*dy);return ex*ex+ey*ey;
  };
  const lerpA=(a,b,t)=>{let d=b-a;while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;return a+d*t};
  const posGrp=p=>p==='ST'?'ST':(p==='AML'||p==='AMR'||p==='ML'||p==='MR')?'WING':(p==='GK'?'GK':(p==='DC'||p==='DL'||p==='DR'||p==='WBL'||p==='WBR')?'DEF':'MID');
  const exactKey=p=>p==='ST'?'ST':(p==='AML'||p==='AMR')?'WING':p==='AMC'?'AMC':(p==='ML'||p==='MR')?'WM':(p==='MC'||p==='DM')?'MID':(p==='DL'||p==='DR'||p==='WBL'||p==='WBR')?'FB':'DC';
  const roleShKey=p=>p==='ST'?'ST':(p==='AML'||p==='AMR')?'WING':p==='AMC'?'AMC':(p==='ML'||p==='MR')?'WM':p==='MC'?'MID':p==='DM'?'DM':(p==='DL'||p==='DR'||p==='WBL'||p==='WBR')?'FB':p==='GK'?'GK':'DC';
  const shortN=s=>String(s||'Player').trim().split(/\s+/).pop().slice(0,11);
  const goalAng=(ax,ay)=>Math.abs(Math.atan2(G_BOT-ay,100-ax)-Math.atan2(G_TOP-ay,100-ax));

  window.simulateCM2D=function simulateCM2D(h,a,derby,opts={}){
    const comp=opts.comp||'league',neutral=!!opts.neutral,recordReplay=!!opts.recordReplay,recordShots=!!opts.recordShots,audit=!!opts.audit;
    const isOut=p=>p.inj>0||(comp==='cup'?p.cupSus>0:p.sus>0);
    const crowdAdj=opts.crowdAdj||0;
    const derbyFoul=derby==='big'?1.14:derby==='small'?1.07:1.0;
    const derbyY=derby==='big'?1.15:derby==='small'?1.08:1.0;
    const derbyR=derby==='big'?1.28:derby==='small'?1.12:1.0;
    const injP=derby==='big'?0.26:derby==='small'?0.22:0.19;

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
      _aud:{bTele:0,pTele:0,emptyCr:0,openRefuse:0,gkDistSum:0,gkCnt:0,fkDirect:0}
    };
    const ev=[],shotMap=[],timeline=[],flat=new Array(22);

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
        let raw=null;
        try{raw=(src.attrs&&(src.attrMode==='manual'||src.attrMode==='weighted'))?src.attrs:((typeof getPlayerAttrs==='function')?getPlayerAttrs(src):((typeof genBaseAttrsCached==='function')?genBaseAttrsCached(src.r||60,src.p||['MC'],src.n||''):null))}catch(_){}
        const r=src.r||l.r||60,at=l.at||'MC',nat=Array.isArray(src.p)&&src.p.includes(at);
        const oop=(at==='GK'&&!(Array.isArray(src.p)&&src.p.includes('GK')))?0.55:(nat?1.0:0.94);
        const fm=(src.form||0),fmAdd=(fm>0?fm*0.55:fm*0.80)-(src.fatigue||0);
        const gv=(k,d)=>cl(((raw&&raw[k]!=null)?+raw[k]:(d!=null?d:r))+fmAdd*0.85,15,99)*oop;
        const anc=ancs[i]||{x:at==='GK'?4.2:44,y:32.5};
        const hx=at==='GK'?3.8:cl((anc.x||44)*0.82,15,62),hy=at==='GK'?GY:cl(anc.y||32.5,6,59);
        const p={
          id:`${side}_${i}`,slotIdx:i,flatIdx:side*11+i,side,src,n:src.n||l.n||'Youth',sn:shortN(src.n||l.n),
          r,at,sec:l.sec||posGrp(at),shW:SH_ROLE[roleShKey(at)]??0.5,oopMul:oop,hx,hy,
          isGK:at==='GK',isDef:at==='DC'||at==='DL'||at==='DR'||at==='WBL'||at==='WBR',
          isFB:at==='DL'||at==='DR'||at==='WBL'||at==='WBR',
          isW:at==='AML'||at==='AMR'||at==='ML'||at==='MR',isM:at==='MC'||at==='AMC',
          x:side===0?hx:PW-hx,y:side===0?hy:PH-hy,vx:0,vy:0,ang:side===0?0:Math.PI,tx:side===0?hx:PW-hx,ty:side===0?hy:PH-hy,
          num:1,active:true,starter:true,startM:0,endM:999,
          spd:gv('spd',r),sta:gv('sta',r),pas:gv('pas',r),drb:gv('drb',r),def:gv('def',r),
          dec:gv('dec',r),hld:gv('hld',r),phy:gv('phy',r),hed:gv('hed',r),stp:gv('stp',r),sht:gv('sht',r),gk:gv('gk',at==='GK'?r:18),
          aiT:rnd(0.2,0.5),holdT:0,kickCd:0,duelCd:0,gkHands:false,_lastShotXg:0.1,_lastShotD:15,_lastPassZ:1,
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
    const mOvr=_oSum/22,tOff=[((mOvr-_tSum[0]/11)*0.40),((mOvr-_tSum[1]/11)*0.40)];
    const homeMul=neutral?1.0:(1.012+crowdAdj*0.004);
    const eff=(p,k,min)=>{
      const late=min>45?((min-45)/45)*cl(0.05+(70-p.sta)*0.0020,0,0.20):0;
      const v=(p[k]+tOff[p.side])*(p.side===0?homeMul:1.0)*(1-late);
      return v<12?12:(v>99?99:v);
    };

    let tapeCap=32000,tapeBuf=recordReplay?new Int16Array(tapeCap*STRIDE):null,frameCnt=0;
    const evLog=recordReplay?[]:null,subLog=recordReplay?[]:null,meta=recordReplay?{}:null;
    if(recordReplay){for(let i=0;i<22;i++){const p=flat[i];meta[i]=[p.side,p.isGK?1:0,p.num,p.at,p.sn]}}
    const logEv=(txt,isG)=>{if(recordReplay)evLog.push([frameCnt,Math.min(120,Math.floor(simT/60)),txt,isG?1:0])};

    let simT=0,half=1,addedT=0,htAdd=0,ftAdd=0,et=false,penSO=null;
    let pauseT=0,pauseKind='',restartSide=0,restartPos=null,koTaker=null,koWait=0,spInit=false,spTaker=null,spWait=0;
    let nextMomMin=5,prevSh=[0,0],prevG=[0,0],prevPoss=[0,0];
    let lastChaser=[null,null],lastPasser=null,lastPassTime=-99,lastCrossSide=-1,lastCrossTime=-99,stepN=0,lastSubMin=-1,lastFoulMin=-1,lastShotTime=-99;
    let _lastOwnerSide=0,_prevOwner=null;
    const ball={x:50,y:GY,z:0,vx:0,vy:0,vz:0,owner:null,lastSide:0,lastPlayer:null,kind:'idle',lastKind:''};
    const decQ=[]; // synchronous carrier decision queue (prevents index-order bias!)

    const isLeft=sd=>half===1?sd===0:sd===1;
    const attDir=sd=>isLeft(sd)?1:-1;
    const ownGX=sd=>isLeft(sd)?0:PW;
    const oppGX=sd=>isLeft(sd)?PW:0;
    const attXOf=(sd,wx)=>isLeft(sd)?wx:(PW-wx);
    const wX=(sd,ax)=>isLeft(sd)?ax:(PW-ax);
    const bY=(sd,hy)=>isLeft(sd)?hy:(PH-hy);
    const curMin=()=>{const m=(simT/60|0)+1,mx=et?120:90;return m<1?1:(m>mx?mx:m)};

    const recordFrame=()=>{
      if(!recordReplay)return;
      if(frameCnt>=tapeCap){const nc=tapeCap*2,nb=new Int16Array(nc*STRIDE);nb.set(tapeBuf);tapeBuf=nb;tapeCap=nc}
      const b=frameCnt*STRIDE;
      for(let i=0;i<22;i++){
        const p=flat[i],o=b+i*2;
        if(p.active){tapeBuf[o]=(p.x*10)|0;tapeBuf[o+1]=(p.y*10)|0}
        else{tapeBuf[o]=-9999;tapeBuf[o+1]=-9999}
      }
      tapeBuf[b+44]=(ball.x*10)|0;tapeBuf[b+45]=(ball.y*10)|0;tapeBuf[b+46]=(ball.z*100)|0;
      tapeBuf[b+47]=ball.owner?ball.owner.flatIdx:-1;
      tapeBuf[b+48]=(half===2?1:0)|((pauseT>0||pauseKind==='kickoff')?2:0)|(pauseKind==='goal'?4:0)|(ball.owner&&ball.owner.gkHands?8:0);
      tapeBuf[b+49]=simT|0;frameCnt++;
    };

    const doSub=(P,outP,forced,min)=>{
      if(P.subs.length>=5||!outP||outP.isGK)return null;
      const pool=P.T.squad.filter(q=>!isOut(q)&&!(P.restSet&&P.restSet.has(q.n))&&!P.allP.some(x=>x.src===q)&&!q.p.every(x=>x==='GK'));
      if(!pool.length)return null;
      pool.sort((x,y)=>((y.p.includes(outP.at)?5:0)+y.r)-((x.p.includes(outP.at)?5:0)+x.r));
      const inSrc=pool[0],eid=`${P.side}_${P.nextEid++}`,slotIdx=outP.slotIdx;
      const inP={...outP,id:eid,src:inSrc,n:inSrc.n,sn:shortN(inSrc.n),r:inSrc.r||60,active:true,starter:false,startM:min,endM:999,
        x:50,y:63.5,vx:0,vy:0,holdT:0,kickCd:0,duelCd:0,gkHands:false,
        st:{shots:0,sot:0,xg:0,passes:0,passesOk:0,crosses:0,dribbles:0,dribblesOk:0,tackles:0,interceptions:0,aerials:0,aerialsOk:0,blocks:0,saves:0}};
      P.allP.push(inP);P.slots[slotIdx]=inP;flat[inP.flatIdx]=inP;P.offs.push({id:outP.id,minute:min});outP.active=false;outP.endM=min;
      P.subs.push({forced:!!forced,minute:min,in:inSrc,out:outP,eid,at:outP.at,sec:outP.sec});
      if(recordReplay)subLog.push([frameCnt,inP.flatIdx,inP.sn,inP.num,inP.at]);
      logEv(`SUB (${P.T.name}): ${outP.sn} → ${inP.sn}`,0);return inSrc;
    };

    const doCard=(P,p,min,isRed)=>{
      const alr=P.cards.find(c=>c.id===p.id);
      if(isRed||(alr&&!alr.second)){
        if(alr)alr.second=min;
        P.red={l:p,minute:min};P.offs.push({id:p.id,minute:min});p.active=false;p.endM=min;rcArr[P.side]++;
        logEv(`RED CARD! ${p.sn} (${P.T.name}) sent off!`,0);
      }else if(!alr){
        P.cards.push({id:p.id,n:p.n,src:p.src,minute:min});ycArr[P.side]++;
        logEv(`YELLOW: ${p.sn} (${P.T.name})`,0);
      }
    };

    const recGoal=(scSide,scorer,body,min,assister)=>{
      g[scSide]++;
      ev.push({type:'goal',team:scSide?'away':'home',minute:min,scorer_name:scorer?scorer.n:'Own Goal',assister_name:assister?assister.n:null,body:body||'foot',et:et?1:0});
      diag.gTime[min<=30?0:min<=60?1:2]++;
      if(scorer){const pg=posGrp(scorer.at);diag.gByPos[pg]=(diag.gByPos[pg]||0)+1;diag.byExact[exactKey(scorer.at)][1]++;diag.ovrTier[scorer.r<60?0:scorer.r<68?1:scorer.r<75?2:3][1]++}
      if(body==='header')diag.header++;else if(body==='fk')diag.fk++;else if(body==='penalty')diag.pen++;else if(scorer&&ds(scorer.x,scorer.y,oppGX(scSide),GY)>16.5)diag.footOut++;else diag.footIn++;
      logEv(`GOAL! ${scorer?scorer.sn:''}${assister?' (ast: '+assister.sn+')':''} — ${pl[0].T.name} ${g[0]}-${g[1]} ${pl[1].T.name}`,1);
    };

    const recShotDiag=(p,distG,xg,isGoal,onT,blk)=>{
      const sd=p.side;ext.shots[sd]++;ext.xg[sd]+=xg;p.st.shots++;p.st.xg+=xg;
      if(onT){ext.sot[sd]++;p.st.sot++;diag.sotCnt++}
      if(blk)diag.blkCnt++;
      const pg=posGrp(p.at);diag.shByPos[pg]=(diag.shByPos[pg]||0)+1;diag.xgByPos[pg]=(diag.xgByPos[pg]||0)+xg;
      diag.byExact[exactKey(p.at)][0]++;diag.byExact[exactKey(p.at)][2]+=xg;
      const ti=p.r<60?0:p.r<68?1:p.r<75?2:3;diag.ovrTier[ti][0]++;diag.ovrTier[ti][2]+=xg;
      diag.shDistSum+=distG;diag.shCnt++;if(isGoal){diag.gDistSum+=distG;diag.gCnt++}
      if(recordShots)shotMap.push({s:sd,x:Math.round(p.x),y:Math.round(p.y),xg:+xg.toFixed(2),g:isGoal?1:0,m:curMin(),n:p.sn});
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
      if(snap){ball.x=50;ball.y=GY;ball.z=0;ball.vx=0;ball.vy=0;ball.vz=0;ball.owner=null;pauseT=0.4}
    };

    const allReady=()=>{
      for(let i=0;i<22;i++){
        const p=flat[i];if(!p.active)continue;
        if(p===koTaker){if(d2(p.x,p.y,50,GY)>9.0)return false;continue}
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
      const err=kind==='shot'
        ?cl(0.088-relS*0.0028+pf*0.044,0.018,0.19)
        :cl(0.005-relP*0.0004+pf*(0.009-cl((eff(p,'hld',min)-mOvr)*0.0007,-0.008,0.008)),0.002,0.028);
      const a=Math.atan2(ty-ball.y,tx-ball.x)+rnd(-err,err);
      const sm=kind==='shot'?1:cl(1+rnd(-1,1)*(0.015+cl((mOvr-eff(p,'pas',min))*0.0012,0,0.03)+pf*0.05),0.88,1.12);
      ball.vx=Math.cos(a)*spd*sm;ball.vy=Math.sin(a)*spd*sm;ball.vz=loft||0;
      ball.owner=null;ball.lastSide=p.side;ball.lastPlayer=p;ball.kind=kind;
      if(kind==='pass'||kind==='cross'||kind==='loft'){lastPasser=p;lastPassTime=simT}
      p.kickCd=0.70;p.ang=a;p.holdT=0;p.gkHands=false;
    };

    const findGK=sd=>{const o=sd*11;for(let i=o;i<o+11;i++)if(flat[i].active&&flat[i].isGK)return flat[i];return null};

    // === Real Utility-Scored Carrier AI ===
    const decide=p=>{
      const min=curMin(),defD=findNOpp(p),oppP=_noP;
      if(defD<1.85&&p.holdT>0&&!p.gkHands)p.holdT=0;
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
          ext.passes[p.side]++;p.st.passes++;diag.passDist[d<18?0:d<32?1:2]++;diag.passZAtt[0]++;
          kick(p,best.x,best.y,air?21.5:18.5,air?cl(d*0.14,4.5,6.8):0,air?'loft':'pass');
          logEv(`${p.sn} ${air?'launches long to':'plays out to'} ${best.sn}`,0);
        }
        return;
      }

      // 1. Open-goal check (never refuses an empty net!)
      const openG=!oppGK||ds(oppGK.x,oppGK.y,gX,GY)>7.5;
      if(openG&&dG<34){
        const aim=GY+rnd(-1.8,1.8),shtE=eff(p,'sht',min);
        p._lastShotXg=cl(0.65*Math.exp(-dG*0.04),0.12,0.88);p._lastShotD=dG;lastShotTime=simT;
        kick(p,gX,aim,26.5,dG>18?rnd(1.0,2.2):rnd(0.3,1.2),'shot');
        logEv(`${p.sn} shoots at open goal (${Math.round(dG)}m)!`,0);return;
      }

      // 2. Smart shooting (checks blocker count, goal angle, distance, player sht/dec!)
      if(dG<31&&p.shW>0&&simT-lastShotTime>5.2){
        const blks=shotBlockers(p,gX,GY);
        const ang=goalAng(aX,p.y);
        const is1v1=aX>79&&dG<16&&defD>3.5&&blks===0;
        const baseSh=is1v1?0.34:(dG<14?0.072:(dG<21?0.032:0.013));
        const blkPen=blks===0?1.0:(blks===1?0.58:0.25);
        const angMul=cl(ang/0.46,0.45,1.25);
        if(Math.random()<cl(baseSh*p.shW*blkPen*angMul*(defD<1.9?0.55:1.0),0,0.56)){
          const pfSh=defD<3.6?(3.6-defD)/3.6:0;
          const accP=cl(0.28+(eff(p,'sht',min)-mOvr)*0.0055+(eff(p,'dec',min)-mOvr)*0.0025-pfSh*0.14-Math.max(0,dG-14)*0.006,0.14,0.64);
          const aim=Math.random()>=accP
            ?(Math.random()<0.5?G_TOP-rnd(1.1,4.4):G_BOT+rnd(1.1,4.4))
            :(oppGK&&oppGK.y>GY?G_TOP+rnd(0.3,2.5):G_BOT-rnd(0.3,2.5));
          const shtE=eff(p,'sht',min),gkE=oppGK?eff(oppGK,'gk',min):mOvr;
          p._lastShotXg=cl(0.50*Math.exp(-dG*0.08)*Math.pow((shtE+14)/Math.max(20,gkE+14),1.08),0.015,0.58);p._lastShotD=dG;
          lastShotTime=simT;
          kick(p,gX,aim,27.5+cl((shtE-mOvr)*0.18,-2,4)+rnd(-1.2,1.6),dG>18?rnd(1.3,3.0):rnd(0.4,1.6),'shot');
          logEv(`${p.sn} shoots from ${Math.round(dG)}m!`,0);return;
        }
      }

      // 3. Smart crossing (ONLY if teammates are actually in the box!)
      const canCr=simT-lastCrossTime>18.0&&((aX>66&&(p.y<19||p.y>46))||(p.isFB&&aX>60&&(p.y<18||p.y>47)));
      if(canCr&&Math.random()<(p.isFB?0.09:0.13)){
        const o=p.side*11;let tgt=null,bh=-1,inBoxCnt=0;
        for(let i=o;i<o+11;i++){
          const m=flat[i];if(!m.active||m===p||m.isGK)continue;
          const mAx=attXOf(m.side,m.x);
          if(mAx>74&&Math.abs(m.y-GY)<17){inBoxCnt++;const s=m.hed+(m.at==='ST'?28:m.isW?12:m.isM?4:-14);if(s>bh){bh=s;tgt=m}}
        }
        if(inBoxCnt>=1&&tgt){
          ext.passes[p.side]++;p.st.passes++;ext.crosses[p.side]++;p.st.crosses++;diag.crAtt++;
          kick(p,cl(tgt.x+attDir(p.side)*2.0,4,96),cl(tgt.y+rnd(-2.0,2.0),22,43),19.5,4.8,'cross');
          lastCrossSide=p.side;lastCrossTime=simT;logEv(`${p.sn} crosses toward ${tgt.sn}`,0);return;
        }
      }

      // 4. Panic safety clearance inside own box under heavy pressure
      if(aX<18&&Math.abs(p.y-GY)<19&&defD<3.0&&Math.random()<0.42){
        ext.passes[p.side]++;p.st.passes++;
        kick(p,wX(p.side,55),GY+rnd(-22,22),22.0,5.2,'loft');
        logEv(`${p.sn} clears danger!`,0);return;
      }

      // 5. Calm patient hold when unpressured
      if(defD>3.2&&Math.random()<(p.isDef?0.84:(p.at==='DM'||p.at==='MC')?0.78:0.65)-stT.passUrg*0.35){
        p.holdT=rnd(4.6,7.4);p.tx=cl(p.x+attDir(p.side)*(p.isDef?3.5:5.5),4,96);p.ty=cl(p.y+rnd(-4.0,4.0),4,61);return;
      }

      // 6. Smart space-seeking dribble (samples 3 angles to steer AROUND defenders!)
      const db=(p.at==='AML'||p.at==='AMR'||p.at==='AMC')?0.056:(p.at==='ST'||p.at==='MC')?0.036:0.012;
      if(Math.random()<cl(db+(p.drb-mOvr)*0.0016,0.006,0.11)){
        const baseA=Math.atan2((GY-p.y)*0.35,gX-p.x);
        let bestA=baseA,bestSc=-999;
        for(const off of [-0.55,0,0.55]){
          const ta=baseA+off,tx=cl(p.x+Math.cos(ta)*11,3,97),ty=cl(p.y+Math.sin(ta)*11,3,62);
          const sc=lane(p,tx,ty)*12+(attXOf(p.side,tx)-aX)*0.35;
          if(sc>bestSc){bestSc=sc;bestA=ta}
        }
        p.tx=cl(p.x+Math.cos(bestA)*11,3,97);p.ty=cl(p.y+Math.sin(bestA)*11,3,62);p.holdT=rnd(1.8,3.0);
        if(defD<5.8&&oppP){ext.dribbles[p.side]++;p.st.dribbles++;diag.drbAtt++;logEv(`${p.sn} takes on ${oppP.sn}`,0)}
        return;
      }

      // 7. Utility-scored passing (ground vs lofted lob over blockers!)
      let best=null,bsc=-999,bestAir=false;
      const offAx=attXOf(p.side,getOff(p.side)),bAx=attXOf(p.side,ball.x),inBU=aX<62,o=p.side*11;
      for(let i=o;i<o+11;i++){
        const m=flat[i];if(!m.active||m===p)continue;
        const dd=d2(p.x,p.y,m.x,m.y);if(dd<24||dd>2100)continue;
        const d=Math.sqrt(dd),mAx=attXOf(m.side,m.x);
        if(mAx>Math.max(50,Math.max(bAx,offAx))+3.8)continue;
        const lc=lane(p,m.x,m.y),canLob=d>20&&d<46;
        if(lc<0.36&&d>7&&!canLob)continue;
        const air=lc<0.38||d>30||(Math.abs(m.y-p.y)>24&&d>22);
        const sp=Math.min(12,findNOpp(m));
        const sc=(air?lc*10+6:lc*24)+sp*1.6+(mAx-aX)*(inBU?0.11:0.28)+((inBU&&defD<4&&mAx<=aX&&sp>4.5)?5.5:0)+((d>=8&&d<=24)?4.8:(d>34?-3.0:0))-(m.isGK?(aX>40?18:3):0)+(m.at==='ST'&&aX>50?6:0)+rnd(0,2.0);
        if(sc>bsc){bsc=sc;best=m;bestAir=air}
      }
      if(best&&bsc>5.0){
        const d=ds(p.x,p.y,best.x,best.y),mAx=attXOf(best.side,best.x);
        // Real offside trap whistle on forward balls
        if(aX>38&&mAx>48&&mAx>=Math.max(bAx,offAx)-4.0&&Math.random()<0.095){
          ext.offsides[p.side]++;restartSide=1-p.side;pauseKind='fk';pauseT=1.6;
          restartPos={x:cl(best.x,8,92),y:cl(best.y,6,59)};ball.owner=null;ball.vx=0;ball.vy=0;ball.vz=0;ball.x=best.x;ball.y=best.y;
          logEv(`OFFSIDE! ${best.sn}`,0);return;
        }
        const ld=best.vx*best.vx+best.vy*best.vy>6.25?cl(d/26,0.08,0.38):0;
        const zi=aX<33?0:aX<67?1:2;ext.passes[p.side]++;p.st.passes++;diag.passDist[d<18?0:d<32?1:2]++;diag.passZAtt[zi]++;p._lastPassZ=zi;
        kick(p,cl(best.x+best.vx*ld,3,97),cl(best.y+best.vy*ld,3,62),bestAir?20.5:23.0+cl((eff(p,'pas',min)-mOvr)*0.12,-2.5,3.5),bestAir?cl(d*0.14,3.4,6.0):0,bestAir?'loft':'pass');
        if(bestAir||d>26||aX>68)logEv(`${p.sn} ${bestAir?'switches':'plays'} to ${best.sn}`,0);return;
      }
      p.holdT=rnd(1.5,2.6);p.tx=cl(p.x-attDir(p.side)*3.2,4,96);p.ty=cl(p.y+rnd(-4,4),4,61);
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
          if(dd<cd1){cd2=cd1;c2=c1;cd1=dd;c1=p}else if(dd<cd2){cd2=dd;c2=p}
        }
        const prev=lastChaser[sd];
        if(prev&&prev.active&&prev.side===sd&&prev!==ball.owner&&!prev.isGK){
          if(d2(prev.x,prev.y,pbX,pbY)<cd1+6.76)c1=prev;
        }
        lastChaser[sd]=c1;const cov=(!isAtt&&c2!==c1)?c2:null;
        const offL=getOff(sd),bAx=attXOf(sd,bx),dLAx=cl(bAx-(bAx<48?10:15)+stT.dOff,7,40);
        const inPress=(bAx<=stT.pressAx)||(!ball.owner&&ball.z<2.2);
        const gkUp=(ball.owner&&ball.owner.gkHands&&ball.owner.side===sd)?12:0;
        const r=attDir(sd)>0,lim=r?Math.max(50,Math.max(bx,offL)):Math.min(50,Math.min(bx,offL));
        const bSideY=by<GY?-1:1;

        for(let i=o;i<o+11;i++){
          const p=flat[i];if(!p.active||p===ball.owner)continue;
          // Bisector-ray GK positioning (only sweeps genuine reachable central loose balls!)
          if(p.isGK){
            if(!ball.owner&&ball.z<2.4&&d2(bx,by,ownGX(sd),GY)<81&&Math.abs(by-GY)<13){
              const gD=d2(p.x,p.y,bx,by);let closer=false;
              for(let k=(1-sd)*11;k<(1-sd)*11+11;k++){const oq=flat[k];if(oq.active&&d2(oq.x,oq.y,bx,by)<gD-5){closer=true;break}}
              if(!closer){p.tx=pbX;p.ty=pbY;continue}
            }
            const gX0=ownGX(sd),angG=Math.atan2(by-GY,bx-gX0),distB=ds(bx,by,gX0,GY);
            const gStep=cl(2.2+(distB<26?(26-distB)*0.11:0),2.2,5.6);
            p.tx=wX(sd,gStep);p.ty=cl(GY+Math.sin(angG)*gStep*0.65,29.5,35.5);continue;
          }
          // Loose ball chase
          if(!ball.owner&&ball.z<2.4&&(p===c1||d2(p.x,p.y,bx,by)<16.0)){p.tx=pbX;p.ty=pbY;continue}
          // Goal-side presser + cover shadow
          if(!isAtt&&p===c1){
            const ag=Math.atan2(GY-by,ownGX(sd)-bx),og=inPress?1.1:4.8;
            p.tx=cl(bx+Math.cos(ag)*og,4,96);p.ty=cl(by+Math.sin(ag)*og,4,61);continue;
          }
          if(p===cov&&inPress){p.tx=cl(bx-attDir(sd)*8.5,5,95);p.ty=cl(by+(GY-by)*0.45,5,60);continue}
          const by0=bY(sd,p.hy);
          if(isAtt){
            const pull=(bAx-45)*0.36;let push=stT.push+gkUp;
            const sameFl=(by0<GY&&by<GY+8)||(by0>GY&&by>GY-8);
            if(p.isFB)push+=bAx>46?(sameFl?24+(pl[sd].noW?6:0):6):4; // rest-defense 3 on weak side!
            else if(p.isM)push+=bAx>50?14:5;
            else if(p.isW)push+=bAx>44?17:6;
            else if(p.at==='ST')push+=bAx>46?17:6;
            else if(p.at==='DM')push+=bAx>55?5:1;
            let tx=wX(sd,cl(p.hx+pull+push,12,89));
            let ty=cl(by0+(by-GY)*0.22+(p.isFB&&sameFl?(by0<GY?-4.2:4.2):(p.isW&&bAx>66?(sameFl?0:(GY-by0)*0.45):0)),3.5,61.5);
            if(r&&tx>lim+0.7)tx=lim+0.5-rnd(0,1.4);if(!r&&tx<lim-0.7)tx=lim-0.5+rnd(0,1.4);
            // Passing triangle: step out of defender cover shadow around carrier
            if(ball.owner&&ball.owner.side===sd){
              const cd2v=d2(p.x,p.y,ball.owner.x,ball.owner.y);
              if(cd2v>30&&cd2v<576){const lcT=lane(ball.owner,tx,ty);if(lcT<0.48)ty=cl(ty+(ty<GY?1:-1)*5.5*(1-lcT),4,61)}
              else if(cd2v<=30)ty=cl(ty+(ty<ball.owner.y?-4.8:4.8),4,61);
            }
            p.tx=tx;p.ty=ty;
          }else{
            // Compact ball-side shifted defending block
            p.tx=p.isDef?wX(sd,dLAx+(p.isFB?1.8:0)):wX(sd,cl(p.hx+(bAx-55)*0.34-7+stT.dOff,14,72));
            p.ty=cl(by0+(by-GY)*(p.isDef?0.50:0.44)+bSideY*1.2,4.5,60.5);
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
          mm[0]=cl(mm[0]*0.82+dG*2.2+dS*0.28+dP*1.2,-10,10);mm[1]=cl(mm[1]*0.82-dG*2.2-dS*0.28-dP*1.2,-10,10);
          timeline.push({min:nextMomMin,mm0:+mm[0].toFixed(2),mm1:+mm[1].toFixed(2),g0:g[0],g1:g[1]});
          prevG=[g[0],g[1]];prevSh=[ext.shots[0],ext.shots[1]];prevPoss=[possT[0],possT[1]];nextMomMin+=5;
        }

        // === Dead-Ball & Set-Piece State Machine (players physically run into position!) ===
        if(pauseT>0||pauseKind==='kickoff'){
          addedT+=DT;if(pauseT>0)pauseT-=DT;if(pauseKind==='kickoff')koWait+=DT;
          if(!spInit&&restartPos&&(pauseKind==='corner'||pauseKind==='fk'||pauseKind==='pen')){
            spInit=true;spWait=0;
            pauseT=pauseKind==='corner'?4.8:(pauseKind==='pen'?3.6:(attXOf(restartSide,restartPos.x)>64?4.0:1.8));
            const rS=restartSide,dS=1-rS,rA=attDir(rS),gXt=oppGX(rS);
            let tkS=null,bdS=99999;for(let i=rS*11;i<rS*11+11;i++){const q=flat[i];if(!q.active||q.isGK)continue;const dd=d2(q.x,q.y,restartPos.x,restartPos.y);if(dd<bdS){bdS=dd;tkS=q}}
            spTaker=tkS;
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
            }else if(pauseKind==='pen'){
              for(let i=0;i<22;i++){const q=flat[i];if(!q.active)continue;
                if(q.isGK&&q.side===dS){q.tx=wX(dS,1.2);q.ty=GY}
                else if(q===tkS){q.tx=restartPos.x-rA*1.5;q.ty=GY}
                else if(!q.isGK){q.tx=wX(rS,cl(76+(i%4)*1.2,74,81));q.ty=cl(14+(i%8)*5.2,12,53)}}
            }
          }
          if(spInit&&pauseT<=0&&spTaker&&restartPos&&d2(spTaker.x,spTaker.y,restartPos.x,restartPos.y)>6.25&&spWait<4.5){spWait+=DT;pauseT=0.2}
          for(let i=0;i<22;i++){
            const p=flat[i];if(!p.active)continue;
            const dx=p.tx-p.x,dy=p.ty-p.y,dd=dx*dx+dy*dy;
            if(dd>0.12){const d=Math.sqrt(dd),ms=6.6+(p.spd/100)*2.4,v=Math.min(ms,d*2.8);p.vx=dx/d*v;p.vy=dy/d*v;p.x=cl(p.x+p.vx*DT,0.5,99.5);p.y=cl(p.y+p.vy*DT,0.5,64.5);p.ang=lerpA(p.ang,Math.atan2(p.vy,p.vx),0.35)}
            else{p.vx=0;p.vy=0;p.ang=lerpA(p.ang,Math.atan2(GY-p.y,50-p.x),0.25)}
          }
          if(pauseKind==='goal'&&pauseT<=0){setKO(restartSide,false);ball.x=50;ball.y=GY;ball.z=0;ball.vx=0;ball.vy=0;ball.vz=0;ball.owner=null;logEv('Returning for kick-off…',0)}
          else if(pauseKind==='kickoff'&&pauseT<=0&&(allReady()||koWait>18)){pauseKind='';koWait=0;ball.x=50;ball.y=GY;ball.z=0;ball.owner=koTaker;koTaker.x=50-attDir(koTaker.side)*0.6;koTaker.y=GY;koTaker.holdT=1.0;logEv(`Kick-Off (${pl[restartSide].T.name})`,0)}
          else if(restartPos&&pauseT<=0){
            const tk=spTaker||(()=>{let bp=null,bd=99999;for(let i=restartSide*11;i<restartSide*11+11;i++){const p=flat[i];if(!p.active)continue;const dd=d2(p.x,p.y,restartPos.x,restartPos.y);if(dd<bd){bd=dd;bp=p}}return bp})();
            if(tk){
              ball.x=restartPos.x;ball.y=restartPos.y;ball.z=0;ball.vx=0;ball.vy=0;ball.vz=0;ball.owner=tk;
              if(d2(tk.x,tk.y,restartPos.x,restartPos.y)>4.5){tk.x=restartPos.x;tk.y=restartPos.y}
              tk.holdT=0.4;
              const rk=pauseKind;pauseKind='';restartPos=null;spInit=false;spTaker=null;spWait=0;
              if(rk==='throw'){
                let mt=null,md=99999;for(let i=tk.side*11;i<tk.side*11+11;i++){const m=flat[i];if(!m.active||m===tk)continue;const dd=d2(m.x,m.y,tk.x,tk.y);if(dd<md){md=dd;mt=m}}
                if(mt){ext.passes[tk.side]++;tk.st.passes++;kick(tk,mt.x,mt.y,15.0,2.0,'pass');logEv(`${tk.sn} throws in to ${mt.sn}`,0)}
              }else if(rk==='corner'){
                ext.corners[tk.side]++;let bm=null,bh=-1;for(let i=tk.side*11;i<tk.side*11+11;i++){const m=flat[i];if(m.active&&m!==tk&&!m.isGK&&m.hed>bh){bh=m.hed;bm=m}}
                ext.passes[tk.side]++;ext.crosses[tk.side]++;tk.st.passes++;tk.st.crosses++;
                kick(tk,attDir(tk.side)>0?91:9,GY+rnd(-5,5),18.5,5.0,'cross');lastCrossSide=tk.side;lastCrossTime=simT;logEv(`CORNER! ${tk.sn} toward ${bm?bm.sn:'box'}`,0);
              }else if(rk==='pen'){
                ext.pens[tk.side]++;diag.pen++;const opGK=findGK(1-tk.side);
                const tE=eff(tk,'stp',min)*0.5+eff(tk,'sht',min)*0.3+eff(tk,'dec',min)*0.2,gE=opGK?eff(opGK,'gk',min):mOvr;
                const gp=cl(0.76+(tE-gE)*0.0035,0.58,0.90),isG=Math.random()<gp,onT=isG||Math.random()<0.72;
                recShotDiag(tk,11,gp,isG,onT,false);
                if(isG){recGoal(tk.side,tk,'penalty',min,null);restartSide=1-tk.side;pauseT=3.2;pauseKind='goal';ball.x=attDir(tk.side)>0?100.8:-0.8;ball.y=GY;ball.owner=null}
                else if(onT&&opGK){ext.saves[1-tk.side]++;opGK.st.saves++;diag.saveCnt++;ball.owner=opGK;opGK.gkHands=true;opGK.holdT=1.5;logEv(`PENALTY SAVED by ${opGK.sn}!`,0)}
                else{ball.owner=null;restartSide=1-tk.side;pauseKind='goalkick';restartPos={x:attDir(tk.side)>0?94.5:5.5,y:GY};pauseT=1.3;logEv(`PENALTY MISSED by ${tk.sn}!`,0)}
              }else if(rk==='fk'&&ds(tk.x,tk.y,oppGX(tk.side),GY)<30&&Math.random()<0.48){
                diag._aud.fkDirect++;const gX=oppGX(tk.side),dG=ds(tk.x,tk.y,gX,GY),opGK=findGK(1-tk.side),stpE=eff(tk,'stp',min),gkE=opGK?eff(opGK,'gk',min):mOvr;
                tk._lastShotXg=cl(0.09*Math.exp(-dG*0.04)*(stpE/Math.max(25,gkE)),0.02,0.22);tk._lastShotD=dG;lastShotTime=simT;
                const acc=cl(0.32+(stpE-mOvr)*0.007,0.16,0.64);
                const aim=Math.random()<acc?(opGK&&opGK.y>GY?G_TOP+rnd(0.2,2.2):G_BOT-rnd(0.2,2.2)):(Math.random()<0.5?G_TOP-rnd(1.0,3.8):G_BOT+rnd(1.0,3.8));
                kick(tk,gX,aim,25.5,rnd(2.2,3.5),'shot');ball.lastKind='fk';logEv(`FREE KICK by ${tk.sn}!`,0);
              }else decide(tk);
            }else pauseKind='';
          }
          simT+=DT;recordFrame();continue;
        }

        simT+=DT;
        if(ball.owner)possT[ball.owner.side]++;

        // Off-ball foul & yellow/red (~25F, ~4.0Y, ~0.16R)
        if(!isET&&min!==lastFoulMin){
          lastFoulMin=min;
          if(Math.random()<0.18*derbyFoul){
            const sd=Math.random()<0.5?0:1,P=pl[sd],o=sd*11,flP=flat[o+1+Math.floor(Math.random()*9)];
            if(flP&&flP.active&&!flP.isGK){
              fouls[sd]++;const alrB=P.cards.some(c=>c.id===flP.id);
              if(Math.random()<0.0032*derbyR)doCard(P,flP,min,true);
              else if(Math.random()<0.18*derbyY*(alrB?0.05:1))doCard(P,flP,min,false);
              ext.freeKicks[1-sd]++;
            }
          }
        }
        if(!isET&&min>=60&&min<=82&&min!==lastSubMin){
          lastSubMin=min;
          for(let sd=0;sd<2;sd++){const P=pl[sd];if(P.subs.length<3&&Math.random()<0.08){let c=null,ls=999;for(let i=sd*11;i<sd*11+11;i++){const p=flat[i];if(p.active&&!p.isGK&&p.sta<ls){ls=p.sta;c=p}}if(c)doSub(P,c,false,min)}}
        }
        if(Math.random()<injP/27000){const P=pl[Math.random()<0.5?0:1];if(!P.inj){let v=null;for(let i=P.side*11;i<P.side*11+11;i++)if(flat[i].active&&!flat[i].isGK){v=flat[i];break}if(v){const dur=typeof injDur==='function'?injDur():2;const inP=doSub(P,v,true,min);P.inj={l:v,minute:min,dur,inP};diag.inMatchInj++;logEv(`INJURY: ${v.sn} (${P.T.name})`,0)}}}

        // === Phase 1: Synchronous timers & carrier decision on frozen snapshot ===
        decQ.length=0;
        for(let i=0;i<22;i++){
          const p=flat[i];if(!p.active)continue;
          if(p.kickCd>0)p.kickCd-=DT;if(p.duelCd>0)p.duelCd-=DT;if(p.holdT>0)p.holdT-=DT;
          p.aiT-=DT;if(p.aiT<=0){p.aiT=0.55;if(p===ball.owner)decQ.push(p)}
        }
        for(let q=0;q<decQ.length;q++)decide(decQ[q]);

        // === Phase 2: Simultaneous player movement ===
        for(let i=0;i<22;i++){
          const p=flat[i];if(!p.active)continue;
          const dx=p.tx-p.x,dy=p.ty-p.y,dd=dx*dx+dy*dy,ms=(p.isGK?5.4:(6.0+(eff(p,'spd',min)/100)*3.0))*(p===ball.owner?0.89:1);
          if(dd>0.08){const d=Math.sqrt(dd),dv=Math.min(ms,d*3);p.vx+=(dx/d*dv-p.vx)*0.68;p.vy+=(dy/d*dv-p.vy)*0.68;p.ang=lerpA(p.ang,Math.atan2(p.vy,p.vx),0.45)}
          else{p.vx*=0.40;p.vy*=0.40;if(p!==ball.owner)p.ang=lerpA(p.ang,Math.atan2(ball.y-p.y,ball.x-p.x),0.35)}
          p.x=cl(p.x+p.vx*DT,0.8,99.2);p.y=cl(p.y+p.vy*DT,0.8,64.2);
          if(audit&&p.isGK){diag._aud.gkDistSum+=attXOf(p.side,p.x);diag._aud.gkCnt++}
        }

        // Fast off-ball refresh on turnover OR every 0.6s (stepN % 3 === 0 at 5 Hz)
        const _curOwnS=ball.owner?ball.owner.side:ball.lastSide;
        if((stepN++%3)===0||_curOwnS!==_lastOwnerSide){_lastOwnerSide=_curOwnS;updOff()}

        // === Solid separation + real multi-defender tackling ===
        for(let i=0;i<22;i++){
          const a1=flat[i];if(!a1.active)continue;
          for(let j=i+1;j<22;j++){
            const b1=flat[j];if(!b1.active)continue;
            const dx=b1.x-a1.x;if(dx>1.7||dx<-1.7)continue;
            const dy=b1.y-a1.y;if(dy>1.7||dy<-1.7)continue;
            const dd=dx*dx+dy*dy;
            if(dd>0.0001&&dd<2.7225){
              const d=Math.sqrt(dd),pu=(1.65-d)*0.52,ux=dx/d,uy=dy/d;
              a1.x-=ux*pu;a1.y-=uy*pu;b1.x+=ux*pu;b1.y+=uy*pu;
              if((a1===ball.owner||b1===ball.owner)&&!(ball.owner&&ball.owner.gkHands)&&a1.side!==b1.side&&a1.duelCd<=0&&b1.duelCd<=0){
                const car=a1===ball.owner?a1:b1,def=car===a1?b1:a1;
                car.duelCd=0.55;def.duelCd=1.8;
                const inBox=attXOf(car.side,car.x)>83.5&&car.y>12.4&&car.y<52.6;
                const fP=(inBox?0.0008:0.008)*derbyFoul*(STY[pl[def.side].style]?.foul||1);
                if(Math.random()<fP){
                  fouls[def.side]++;const alrB=pl[def.side].cards.some(c=>c.id===def.id);
                  if(Math.random()<0.0032*derbyR)doCard(pl[def.side],def,min,true);
                  else if(Math.random()<0.18*derbyY*(alrB?0.05:1))doCard(pl[def.side],def,min,false);
                  ball.owner=null;ball.vx=0;ball.vy=0;ball.vz=0;restartSide=car.side;
                  if(inBox){pauseKind='pen';restartPos={x:attDir(car.side)>0?89:11,y:GY};pauseT=1.5;logEv(`PENALTY to ${pl[car.side].T.name}!`,0)}
                  else{ext.freeKicks[car.side]++;pauseKind='fk';restartPos={x:car.x,y:car.y};pauseT=1.2;logEv(`FOUL by ${def.sn}`,0)}
                  ball.x=restartPos.x;ball.y=restartPos.y;i=99;break;
                }
                if(eff(def,'def',min)*0.45+eff(def,'phy',min)*0.30+eff(def,'spd',min)*0.25+rnd(-12,12)>eff(car,'drb',min)*0.44+eff(car,'spd',min)*0.26+eff(car,'hld',min)*0.20+eff(car,'phy',min)*0.10+10+rnd(-12,12)){
                  if(Math.random()<0.18){ext.tackles[def.side]++;def.st.tackles++}
                  if(Math.random()<0.64){ball.owner=def;ball.lastSide=def.side;def.holdT=1.4;def.kickCd=0.45;logEv(`${def.sn} tackles ${car.sn}`,0)}
                  else{ball.owner=null;ball.vx=ux*rnd(-7,7);ball.vy=uy*rnd(-7,7);ball.vz=0.8;logEv(`${def.sn} strips ${car.sn}`,0)}
                }else{
                  ext.dribblesOk[car.side]++;car.st.dribblesOk++;diag.drbOk++;
                  const sg=car.y<def.y?-1:1;car.x-=uy*sg*0.65;car.y+=ux*sg*0.65;car.vx+=Math.cos(car.ang)*2.0;car.vy+=Math.sin(car.ang)*2.0;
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
          if(ball.z>0){ball.vz-=16.5*DT;ball.vx*=0.986;ball.vy*=0.986}
          if(ball.z<=0){ball.z=0;if(ball.vz<-1.4)ball.vz=-ball.vz*0.48;else ball.vz=0;ball.vx*=0.82;ball.vy*=0.82}
          let hit=false;
          const maxZ=ball.kind==='cross'?3.4:2.85;
          if(ball.z<maxZ){
            const _flip=(stepN&1)===1;
            for(let _ii=0;_ii<22;_ii++){
              const p=flat[_flip?(21-_ii):_ii];if(!p.active||p.kickCd>0||(!p.isGK&&ball.kind!=='cross'&&ball.z>=1.95))continue;
              const sameS=(ball.lastSide===p.side);
              const rr=p.isGK?(ball.kind==='shot'?10.5:5.06):(ball.kind==='cross'?2.60:(sameS?2.85:0.32));
              if(segD2(px0,py0,ball.x,ball.y,p.x,p.y)<rr){
                if(ball.kind==='shot'&&!sameS){
                  const sh=ball.lastPlayer;
                  if(p.isGK){
                    const xg=sh?sh._lastShotXg||0.10:0.10,sd=sh?sh._lastShotD||15:15;
                    const sE=sh?eff(sh,'sht',min):mOvr,gE=eff(p,'gk',min);
                    const hBonus=(ball.lastKind==='header')?0.48:0;
                    const haFin=(!neutral&&sh&&sh.side===0)?-0.11:0;
                    const svP=cl(0.41+hBonus+haFin+(gE-sE)*0.0055,0.26,0.92);
                    if(Math.random()<svP){
                      if(sh)recShotDiag(sh,sd,xg,false,true,false);
                      ext.saves[p.side]++;p.st.saves++;diag.saveCnt++;
                      const cP=cl(0.64+(gE+eff(p,'hld',min)-mOvr*2)*0.008,0.42,0.86);
                      if(Math.random()<cP){ball.owner=p;ball.lastSide=p.side;p.gkHands=true;p.holdT=rnd(1.8,3.0);p.kickCd=0.5;logEv(`${p.sn} saves & holds!`,0)}
                      else if(Math.random()<0.64){
                        restartSide=sh?sh.side:(1-p.side);pauseKind='corner';pauseT=1.4;
                        restartPos={x:isLeft(p.side)?1.2:98.8,y:ball.y<GY?1.2:63.8};ball.x=restartPos.x;ball.y=restartPos.y;ball.vx=0;ball.vy=0;ball.vz=0;
                        logEv(`${p.sn} tips it behind for a corner!`,0);
                      }else{ball.vx=-ball.vx*0.35+rnd(-4,4);ball.vy=rnd(-8,8);ball.vz=1.1;ball.lastSide=p.side;p.kickCd=0.45;logEv(`${p.sn} parries!`,0)}
                      hit=true;break;
                    }else continue;
                  }else{
                    if(sh)recShotDiag(sh,sh._lastShotD||15,sh._lastShotXg||0.08,false,false,true);
                    ext.blocks[p.side]++;p.st.blocks++;
                    if(Math.random()<0.60){
                      restartSide=sh?sh.side:(1-p.side);pauseKind='corner';pauseT=1.4;
                      restartPos={x:isLeft(p.side)?1.2:98.8,y:ball.y<GY?1.2:63.8};ball.x=restartPos.x;ball.y=restartPos.y;ball.vx=0;ball.vy=0;ball.vz=0;
                      logEv(`BLOCKED behind for corner by ${p.sn}`,0);
                    }else{ball.vx=-ball.vx*0.3+rnd(-4,4);ball.vy=rnd(-6,6);ball.lastSide=p.side;p.kickCd=0.4;logEv(`BLOCKED by ${p.sn}`,0)}
                    hit=true;break;
                  }
                }
                if(ball.kind==='cross'&&simT-lastCrossTime<4.0&&attXOf(lastCrossSide,ball.x)>76&&!p.isGK){
                  ext.aerials[0]++;ext.aerials[1]++;diag.aerAtt++;
                  let attM=p,defM=p,bh=-1,bd2=999;
                  for(let k=0;k<22;k++){const q=flat[k];if(!q.active||q.isGK)continue;const dq=d2(q.x,q.y,ball.x,ball.y);if(q.side===lastCrossSide&&dq<64){const sc=q.hed+(q.at==='ST'?28:q.isW?10:q.isM?4:-18);if(sc>bh){bh=sc;attM=q}}else if(q.side!==lastCrossSide&&dq<bd2){bd2=dq;defM=q}}
                  attM.st.aerials++;defM.st.aerials++;
                  const aP=eff(attM,'hed',min)*0.65+eff(attM,'phy',min)*0.35,dP=eff(defM,'hed',min)*0.45+eff(defM,'phy',min)*0.35+eff(defM,'def',min)*0.20+66;
                  if(Math.random()<cl(aP/(aP+dP),0.025,0.085)){
                    ext.aerialsOk[lastCrossSide]++;ext.crossesOk[lastCrossSide]++;attM.st.aerialsOk++;diag.aerOk++;
                    const gK=findGK(1-lastCrossSide),hE=eff(attM,'hed',min),gE=gK?eff(gK,'gk',min):mOvr;
                    attM._lastShotXg=cl(0.075*((hE+12)/Math.max(20,gE+12)),0.02,0.22);attM._lastShotD=ds(attM.x,attM.y,oppGX(lastCrossSide),GY);
                    ball.z=1.35;lastShotTime=simT;kick(attM,oppGX(lastCrossSide),GY+rnd(-1,1)*cl(9.4-(hE-65)*0.09-(hE-mOvr)*0.06,5.6,12.0),19.5,0.55,'shot');ball.lastKind='header';
                    logEv(`HEADER! ${attM.sn}`,0);hit=true;break;
                  }else{
                    ext.aerialsOk[1-lastCrossSide]++;defM.st.aerialsOk++;
                    if(Math.random()<0.28){restartSide=lastCrossSide;pauseKind='corner';pauseT=1.3;restartPos={x:attDir(lastCrossSide)>0?98.8:1.2,y:ball.y<GY?1.2:63.8};ball.x=restartPos.x;ball.y=restartPos.y;ball.vx=0;ball.vy=0;ball.vz=0}
                    else{kick(defM,wX(1-lastCrossSide,40),GY+rnd(-18,18),18,4.0,'loft')}
                    hit=true;break;
                  }
                }
                const isPassPlay=ball.kind==='pass'||ball.kind==='cross'||ball.kind==='loft';
                if(!sameS){if(isPassPlay&&ball.kind!=='cross'&&(ball.vx*ball.vx+ball.vy*ball.vy)>250&&Math.random()<cl(0.50+(eff(p,'def',min)*0.55+eff(p,'dec',min)*0.45-mOvr)*0.006,0.18,0.75)){ext.interceptions[p.side]++;p.st.interceptions++;logEv(`${p.sn} intercepts`,0)}}
                else if(isPassPlay){ext.passesOk[p.side]++;if(ball.lastPlayer){ball.lastPlayer.st.passesOk++;diag.passZOk[ball.lastPlayer._lastPassZ||1]++}}
                if(p.isGK){ball.owner=p;ball.lastSide=p.side;p.gkHands=true;p.holdT=rnd(1.5,2.6);hit=true;break}
                const pd=findNOpp(p);ball.owner=p;ball.lastSide=p.side;ball.kind='carry';p.holdT=pd<2.0?0.25:pd<5.5?rnd(1.2,2.2):rnd(2.4,4.2);p.aiT=0.45;hit=true;break;
              }
            }
          }
          if(!hit){
            const inPosts=ball.y>G_TOP&&ball.y<G_BOT&&ball.z<G_H+0.15;
            if(inPosts&&(ball.x>PW+B_RAD||ball.x<-B_RAD)){
              const rE=ball.x>PW,scS=rE?(isLeft(0)?0:1):(isLeft(0)?1:0),sh=ball.lastPlayer;
              if(sh)recShotDiag(sh,sh._lastShotD||14,sh._lastShotXg||0.16,true,true,false);
              const ast=(lastPasser&&lastPasser!==sh&&lastPasser.side===scS&&simT-lastPassTime<8)?lastPasser:null;
              recGoal(scS,sh,ball.lastKind==='header'?'header':ball.lastKind==='fk'?'fk':'foot',min,ast);ball.lastKind='';
              restartSide=1-scS;pauseT=3.4;pauseKind='goal';ball.vx*=0.10;ball.vy*=0.10;ball.vz=0;
              const cx=rE?94:6,cy=ball.y<GY?12:53;
              for(let i=0;i<22;i++){const p=flat[i];if(!p.active)continue;if(p.side===scS&&!p.isGK){p.tx=p===sh?cx:cx+rnd(-5,5);p.ty=p===sh?cy:cy+rnd(-5,5)}else{p.tx=wX(p.side,p.isGK?3.4:Math.min(42,p.hx*0.78));p.ty=p.isGK?GY:bY(p.side,p.hy)}}
            }else if((ball.x>PW-0.2||ball.x<0.2)&&ball.z<G_H+0.35&&(Math.abs(ball.y-G_TOP)<0.55||Math.abs(ball.y-G_BOT)<0.55)){
              ball.vx=-ball.vx*0.65;ball.x=ball.x>50?PW-0.4:0.4;logEv('OFF THE POST!',0);
            }else if(ball.y<-B_RAD||ball.y>PH+B_RAD){
              restartSide=1-ball.lastSide;pauseKind='throw';pauseT=1.2;restartPos={x:cl(ball.x,3,97),y:ball.y<0?1:64};
              ball.x=restartPos.x;ball.y=restartPos.y;ball.vx=0;ball.vy=0;ball.vz=0;ball.z=0;logEv(`Throw-in (${pl[restartSide].T.name})`,0);
            }else if(ball.x<-B_RAD||ball.x>PW+B_RAD){
              const rE=ball.x>PW,aS=rE?(isLeft(0)?0:1):(isLeft(0)?1:0);
              if(ball.kind==='shot'&&ball.lastPlayer)recShotDiag(ball.lastPlayer,ball.lastPlayer._lastShotD||16,ball.lastPlayer._lastShotXg||0.06,false,false,false);
              if(ball.lastSide===aS){restartSide=1-aS;pauseKind='goalkick';restartPos={x:rE?94.5:5.5,y:GY}}
              else{restartSide=aS;pauseKind='corner';restartPos={x:rE?98.8:1.2,y:ball.y<GY?1.2:63.8}}
              pauseT=1.4;ball.x=restartPos.x;ball.y=restartPos.y;ball.vx=0;ball.vy=0;ball.vz=0;ball.z=0;
            }
          }
        }
        if(audit&&pauseKind===''&&_prevOwner&&ball.owner===_prevOwner&&d2(prevBX,prevBY,ball.x,ball.y)>25)diag._aud.bTele++;
        _prevOwner=ball.owner;
        recordFrame();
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
      entries:P.allP.map(p=>({src:p.src,id:p.id,at:p.at,sec:p.sec,starter:p.starter,mins:Math.max(1,Math.min(endMin,p.endM)-p.startM),st2d:p.st}))
    }));
    const motm=(typeof computeMatchRatings==='function')?computeMatchRatings(pl.map((P,si)=>({side:si,entries:played[si].entries})),g,s,ev,endMin,penSO):null;
    const replayOut=recordReplay?{_isCMTape:true,flat:true,hz:HZ,stride:STRIDE,length:frameCnt,frames:tapeBuf.subarray(0,frameCnt*STRIDE),meta,evLog,subLog,_ev:ev,_g:[g[0],g[1]],_s:s,_ext:ext}:null;
    return{home_goals:g[0],away_goals:g[1],events:ev,stats:s,statsBase:s,pen:[{},{}],derby,et,penSO,played,timeline,motm,extStats:ext,shotMap,diag,replay:replayOut};
  };
})();
