// sl-cm-engine.js — Calibrated Fast 4 Hz (0.25s) CM 03/04 Spatial Engine (Pass 3)
(function(){
  'use strict';
  const PW=100,PH=65,GY=32.5,G_TOP=28.84,G_BOT=36.16,G_H=2.44,B_RAD=0.25;
  const DT=0.25,STRIDE=50;
  const STY={
    attacking:{push:6,dOff:3.5,pressAx:76,passUrg:0.10,foul:1.08},
    possessive:{push:2,dOff:1.5,pressAx:66,passUrg:-0.09,foul:0.86},
    defensive:{push:-6,dOff:-4,pressAx:48,passUrg:0.05,foul:1.08},
    balanced:{push:0,dOff:0,pressAx:60,passUrg:0.0,foul:1.0}
  };
  const SH_ROLE={ST:3.10,WING:0.65,AMC:1.05,WM:0.70,MID:0.95,DM:0.30,FB:0.12,DC:0.05,GK:0.0};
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

  window.simulateCM2D=function simulateCM2D(h,a,derby,opts={}){
    const comp=opts.comp||'league',neutral=!!opts.neutral,recordReplay=!!opts.recordReplay,recordShots=!!opts.recordShots;
    const isOut=p=>p.inj>0||(comp==='cup'?p.cupSus>0:p.sus>0);
    const crowdAdj=opts.crowdAdj||0;
    const derbyFoul=derby==='big'?1.12:derby==='small'?1.06:1.0;
    const derbyY=derby==='big'?1.14:derby==='small'?1.07:1.0;
    const derbyR=derby==='big'?1.28:derby==='small'?1.12:1.0;
    const injP=derby==='big'?0.26:derby==='small'?0.22:0.19;
    const yel2Mult=derby==='big'?0.20:derby==='small'?0.16:0.14;

    const g=[0,0],fouls=[0,0],ycArr=[0,0],rcArr=[0,0],possT=[0,0];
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
      ovrTier:[[0,0,0],[0,0,0],[0,0,0],[0,0,0]],formStats:{}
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
        try{raw=(src.attrs&&(src.attrMode==='manual'||src.attrMode==='weighted'))?src.attrs:((typeof genBaseAttrsCached==='function')?genBaseAttrsCached(src):null)}catch(_){}
        const r=src.r||l.r||60,at=l.at||'MC',nat=Array.isArray(src.p)&&src.p.includes(at);
        const oop=(at==='GK'&&!(Array.isArray(src.p)&&src.p.includes('GK')))?0.55:(nat?1.0:0.94);
        const fm=(src.form||0),fmAdd=(fm>0?fm*0.55:fm*0.80)-(src.fatigue||0);
        const gv=(k,d)=>cl(((raw&&raw[k]!=null)?+raw[k]:(d!=null?d:r))+fmAdd*0.85,15,99)*oop;
        const anc=ancs[i]||{x:at==='GK'?4.2:44,y:32.5};
        const hx=at==='GK'?4.2:cl((anc.x||44)*0.82,15,63),hy=at==='GK'?GY:cl(anc.y||32.5,6,59);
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
          aiT:rnd(0.3,0.8),holdT:0,kickCd:0,duelCd:0,gkHands:false,_lastShotXg:0.1,_lastShotD:15,_lastPassZ:1,
          st:{shots:0,sot:0,xg:0,passes:0,passesOk:0,crosses:0,dribbles:0,dribblesOk:0,tackles:0,interceptions:0,aerials:0,aerialsOk:0,blocks:0,saves:0}
        };
        allP.push(p);slots.push(p);flat[side*11+i]=p;
      }
      const ord=slots.slice().sort((x,y)=>posRank(x.at)-posRank(y.at));
      for(let k=0;k<ord.length;k++)ord[k].num=ord[k].isGK?1:(pool[k]||k+2);
      return{side,ti,T,lu,style:sty,noW,allP,slots,subs:[],cards:[],offs:[],red:null,inj:null,restSet,nextEid:11};
    });
    const mOvr=(()=>{let s=0;for(let i=0;i<22;i++)s+=flat[i].r;return s/22})();
    const homeMul=neutral?1.0:(1.004+crowdAdj*0.005); // textbook ~+0.35-0.55 Home GD/m
    const eff=(p,k,min)=>{
      const late=min>45?((min-45)/45)*cl(0.05+(70-p.sta)*0.0022,0,0.22):0;
      const v=p[k]*(p.side===0?homeMul:1.0)*(1-late);return v<10?10:(v>99?99:v);
    };

    let tapeCap=24000,tapeBuf=recordReplay?new Int16Array(tapeCap*STRIDE):null,frameCnt=0;
    const evLog=recordReplay?[]:null,subLog=recordReplay?[]:null,meta=recordReplay?{}:null;
    if(recordReplay){for(let i=0;i<22;i++){const p=flat[i];meta[i]=[p.side,p.isGK?1:0,p.num,p.at,p.sn]}}
    const logEv=(txt,isG)=>{if(recordReplay)evLog.push([frameCnt,Math.min(120,Math.floor(simT/60)),txt,isG?1:0])};

    let simT=0,half=1,addedT=0,htAdd=0,ftAdd=0,et=false,penSO=null;
    let pauseT=0,pauseKind='',restartSide=0,restartPos=null,koTaker=null,koWait=0;
    let lastChaser=[null,null],lastPasser=null,lastPassTime=-99,lastCrossSide=-1,lastCrossTime=-99,stepN=0,lastSubMin=-1,lastFoulMin=-1,lastShotTime=-99;
    const ball={x:50,y:GY,z:0,vx:0,vy:0,vz:0,owner:null,lastSide:0,lastPlayer:null,kind:'idle',lastKind:''};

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
      const base=frameCnt*STRIDE;
      for(let i=0;i<22;i++){
        const p=flat[i],o=base+i*2;
        if(p.active){tapeBuf[o]=(p.x*10)|0;tapeBuf[o+1]=(p.y*10)|0}
        else{tapeBuf[o]=-9999;tapeBuf[o+1]=-9999}
      }
      tapeBuf[base+44]=(ball.x*10)|0;tapeBuf[base+45]=(ball.y*10)|0;tapeBuf[base+46]=(ball.z*100)|0;
      tapeBuf[base+47]=ball.owner?ball.owner.flatIdx:-1;
      tapeBuf[base+48]=(half===2?1:0)|((pauseT>0||pauseKind==='kickoff')?2:0)|(pauseKind==='goal'?4:0)|(ball.owner&&ball.owner.gkHands?8:0);
      tapeBuf[base+49]=simT|0;frameCnt++;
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
      timeline.push({m:min,s:scSide,g:[g[0],g[1]]});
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
      pauseKind='kickoff';restartSide=koSide;koWait=0;const o=koSide*11;koTaker=null;
      for(let i=o;i<o+11;i++){const p=flat[i];if(p.active&&p.at==='ST'){koTaker=p;break}}
      if(!koTaker)for(let i=o;i<o+11;i++){const p=flat[i];if(p.active&&!p.isGK){koTaker=p;break}}
      if(!koTaker)koTaker=flat[o];
      for(let i=0;i<22;i++){
        const p=flat[i];if(!p.active)continue;
        let ax=Math.min(43,p.hx*0.80),ay=bY(p.side,p.hy);
        if(p.isGK){ax=4.2;ay=GY}else if(p===koTaker){ax=49.3;ay=GY}else if(p.at==='ST'){ax=39.5;ay=GY}else if(d2(wX(p.side,ax),ay,50,GY)<104)ax=36.5;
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

    const lane=(p,x2,y2)=>{
      const dx=x2-p.x,dy=y2-p.y,l2=dx*dx+dy*dy;if(l2<1)return 1;
      const o=(1-p.side)*11;let m2=9999;
      for(let i=o;i<o+11;i++){
        const q=flat[i];if(!q.active)continue;
        const t=((q.x-p.x)*dx+(q.y-p.y)*dy)/l2;if(t<0.07||t>0.94)continue;
        const ex=q.x-(p.x+t*dx),ey=q.y-(p.y+t*dy),dd=ex*ex+ey*ey;if(dd<m2)m2=dd;
      }
      return cl((Math.sqrt(m2)-0.8)/4.6,0,1);
    };

    const kick=(p,tx,ty,spd,loft,kind)=>{
      const min=curMin(),defD=findNOpp(p),pf=defD<3.8?(3.8-defD)/3.8:0;
      const relP=eff(p,'pas',min)-mOvr,relS=eff(p,'sht',min)-mOvr;
      const err=kind==='shot'?cl(0.095-relS*0.0020+pf*0.045,0.025,0.19):cl(0.015-relP*0.0007+pf*(0.028-cl((eff(p,'hld',min)-mOvr)*0.0008,-0.015,0.015)),0.004,0.08);
      const a=Math.atan2(ty-ball.y,tx-ball.x)+rnd(-err,err);
      const sm=kind==='shot'?1:cl(1+rnd(-1,1)*(0.02+cl((mOvr-eff(p,'pas',min))*0.0014,0,0.04)+pf*0.08),0.84,1.16);
      ball.vx=Math.cos(a)*spd*sm;ball.vy=Math.sin(a)*spd*sm;ball.vz=loft||0;
      ball.owner=null;ball.lastSide=p.side;ball.lastPlayer=p;ball.kind=kind;
      if(kind==='pass'||kind==='cross'||kind==='loft'){lastPasser=p;lastPassTime=simT}
      p.kickCd=0.75;p.ang=a;p.holdT=0;p.gkHands=false;
    };

    const findGK=sd=>{const o=sd*11;for(let i=o;i<o+11;i++)if(flat[i].active&&flat[i].isGK)return flat[i];return null};

    const decide=p=>{
      const min=curMin(),defD=findNOpp(p),oppP=_noP;
      if(defD<1.9&&p.holdT>0&&!p.gkHands)p.holdT=0;
      if(p.holdT>0){
        if(d2(p.x,p.y,p.tx,p.ty)<2.0&&!p.gkHands){p.tx=cl(p.x+attDir(p.side)*3.4,4,96);p.ty=cl(p.y+rnd(-2.8,2.8),4,61)}
        return;
      }
      const gX=oppGX(p.side),dG=ds(p.x,p.y,gX,GY),aX=attXOf(p.side,p.x);
      const oppGK=findGK(1-p.side),stT=STY[pl[p.side].style]||STY.balanced;
      if(p.isGK){
        const pasE=eff(p,'pas',min),goLong=(pasE>=mOvr+2&&Math.random()<0.34)||(Math.random()<0.14),o=p.side*11;
        let best=null,bsc=-999;
        for(let i=o;i<o+11;i++){
          const m=flat[i];if(!m.active||m===p)continue;
          const sp=Math.min(14,findNOpp(m)),d=ds(p.x,p.y,m.x,m.y),mAx=attXOf(p.side,m.x);
          const sc=sp*1.7+lane(p,m.x,m.y)*(goLong?6:15)+(goLong?(d>30&&d<62?14:d>20?4:-10):(d>9&&d<28?12:d<38?3:-8))+(goLong?mAx*0.18+m.hed*0.08:0);
          if(sc>bsc){bsc=sc;best=m}
        }
        if(best){
          const d=ds(p.x,p.y,best.x,best.y),air=d>28;
          ext.passes[p.side]++;p.st.passes++;diag.passDist[d<18?0:d<32?1:2]++;diag.passZAtt[0]++;
          kick(p,best.x,best.y,air?22.0:18.5,air?cl(d*0.15,4.8,7.4):0,air?'loft':'pass');
          logEv(`${p.sn} ${air?'launches long to':'plays out to'} ${best.sn}`,0);
        }
        return;
      }
      // Calibrated shooting (~23-26 Sh/m, ~38% SOT, ~2.8 G/m, ST ~34% / Wng ~28% / Mid ~28% / Def ~8%!)
      if(dG<31&&p.shW>0&&simT-lastShotTime>9.0){
        const is1v1=aX>79&&dG<16&&defD>4.0;
        const baseSh=is1v1?0.24:(dG<14?0.042:(dG<21?0.019:0.008));
        if(Math.random()<cl(baseSh*p.shW*(defD<2.0?0.60:1.0),0,0.45)){
          const wideAim=Math.random()<0.52?(Math.random()<0.5?G_TOP-rnd(0.6,3.8):G_BOT+rnd(0.6,3.8)):(oppGK&&oppGK.y>GY?G_TOP+rnd(0.3,2.9):G_BOT-rnd(0.3,2.9));
          const shtE=eff(p,'sht',min),gkE=oppGK?eff(oppGK,'gk',min):mOvr;
          p._lastShotXg=cl(0.50*Math.exp(-dG*0.082)*Math.pow((shtE+14)/Math.max(20,gkE+14),1.08),0.015,0.58);p._lastShotD=dG;
          lastShotTime=simT;
          kick(p,gX,wideAim,27.0+cl((shtE-mOvr)*0.2,-2,4)+rnd(-1.2,1.6),dG>18?rnd(1.4,3.2):rnd(0.4,1.8),'shot');
          logEv(`${p.sn} shoots from ${Math.round(dG)}m!`,0);return;
        }
      }
      // Calibrated crosses (~13-15/tm/m!)
      const canCr=(aX>60&&(p.y<20||p.y>45))||(p.isFB&&aX>48&&(p.y<19||p.y>46));
      if(canCr&&Math.random()<(p.isFB?0.22:0.32)){
        const o=p.side*11;let tgt=null,bh=-1;
        for(let i=o;i<o+11;i++){const m=flat[i];if(m.active&&m!==p&&!m.isGK&&attXOf(m.side,m.x)>58){const s=m.hed+(m.at==='ST'?20:m.isW?6:0);if(s>bh){bh=s;tgt=m}}}
        if(tgt){
          ext.passes[p.side]++;p.st.passes++;ext.crosses[p.side]++;p.st.crosses++;diag.crAtt++;
          kick(p,cl(tgt.x+attDir(p.side)*2.0,4,96),cl(tgt.y+rnd(-2.2,2.2),22,43),19.5,5.0,'cross');
          lastCrossSide=p.side;lastCrossTime=simT;logEv(`${p.sn} crosses toward ${tgt.sn}`,0);return;
        }
      }
      // Patient calm hold/walk (~500 passes/tm/m!)
      if(defD>3.0&&Math.random()<(p.isDef?0.80:(p.at==='DM'||p.at==='MC')?0.74:0.60)-stT.passUrg*0.4){
        p.holdT=rnd(2.4,4.4);p.tx=cl(p.x+attDir(p.side)*(p.isDef?3.5:6.0),4,96);p.ty=cl(p.y+rnd(-4.5,4.5),4,61);return;
      }
      // Real take-on dribbles (~15-20/tm/m!)
      const db=(p.at==='AML'||p.at==='AMR'||p.at==='AMC')?0.055:(p.at==='ST'||p.at==='MC')?0.038:0.012;
      if(Math.random()<cl(db+(p.drb-mOvr)*0.002,0.008,0.11)){
        let dx=gX-p.x,dy=(GY-p.y)*0.45;
        if(oppP&&defD<6.5){const id=1/(defD||1);dx-=(oppP.x-p.x)*id*5.0;dy-=(oppP.y-p.y)*id*8.0}
        const dl=Math.hypot(dx,dy)||1;
        p.tx=cl(p.x+(dx/dl)*12,3,97);p.ty=cl(p.y+(dy/dl)*12,3,62);p.holdT=rnd(1.8,3.2);
        if(defD<5.8&&oppP){ext.dribbles[p.side]++;p.st.dribbles++;diag.drbAtt++;logEv(`${p.sn} takes on ${oppP.sn}`,0)}
        return;
      }
      // Smart passing (~83-85% accuracy + realistic ~2.4 offsides/m!)
      let best=null,bsc=-999;const offAx=attXOf(p.side,getOff(p.side)),bAx=attXOf(p.side,ball.x),inBU=aX<62,o=p.side*11;
      for(let i=o;i<o+11;i++){
        const m=flat[i];if(!m.active||m===p)continue;
        const dd=d2(p.x,p.y,m.x,m.y);if(dd<24||dd>2100)continue;
        const d=Math.sqrt(dd),mAx=attXOf(m.side,m.x);
        if(mAx>Math.max(50,Math.max(bAx,offAx))+4.5)continue;
        const lc=lane(p,m.x,m.y);if(lc<0.24&&d>7)continue;
        const sp=Math.min(12,findNOpp(m));
        const sc=lc*22+sp*1.6+(mAx-aX)*(inBU?0.10:0.26)+((inBU&&defD<4&&mAx<=aX&&sp>4.5)?5.5:0)+((d>=8&&d<=25)?4.5:(d>34?-3.0:0))-(m.isGK?(aX>40?18:3):0)+(m.at==='ST'&&aX>50?6:0)+rnd(0,2.0);
        if(sc>bsc){bsc=sc;best=m}
      }
      if(best&&bsc>5.0){
        const d=ds(p.x,p.y,best.x,best.y),mAx=attXOf(best.side,best.x);
        // Realistic offside trap whistle (~2.2-2.8/m!)
        if(aX>42&&mAx>48&&mAx-Math.max(bAx,offAx)>-2.2&&best.at==='ST'||(aX>45&&mAx>50&&mAx-Math.max(bAx,offAx)>-1.2)){
          if(Math.random()<0.032){
            ext.offsides[p.side]++;restartSide=1-p.side;pauseKind='fk';pauseT=1.4;
            restartPos={x:cl(best.x,8,92),y:cl(best.y,6,59)};ball.owner=null;ball.vx=0;ball.vy=0;ball.vz=0;ball.x=best.x;ball.y=best.y;
            logEv(`OFFSIDE! ${best.sn}`,0);return;
          }
        }
        const ld=best.vx*best.vx+best.vy*best.vy>6.25?cl(d/26,0.08,0.38):0;
        const isAir=d>29||(Math.abs(best.y-p.y)>24&&d>22);
        const zi=aX<33?0:aX<67?1:2;ext.passes[p.side]++;p.st.passes++;diag.passDist[d<18?0:d<32?1:2]++;diag.passZAtt[zi]++;p._lastPassZ=zi;
        kick(p,cl(best.x+best.vx*ld,3,97),cl(best.y+best.vy*ld,3,62),isAir?20.5:22.8+cl((eff(p,'pas',min)-mOvr)*0.12,-2.5,3.5),isAir?cl(d*0.14,3.5,6.2):0,isAir?'loft':'pass');
        if(isAir||d>26||aX>68)logEv(`${p.sn} ${isAir?'switches':'plays'} to ${best.sn}`,0);return;
      }
      p.holdT=rnd(1.5,2.6);p.tx=cl(p.x-attDir(p.side)*3.2,4,96);p.ty=cl(p.y+rnd(-4,4),4,61);
    };

    const updOff=()=>{
      const bx=ball.x,by=ball.y,attS=ball.owner?ball.owner.side:ball.lastSide;
      const pbX=cl(bx+ball.vx*0.32,1,99),pbY=cl(by+ball.vy*0.32,1,64);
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
          if(Math.sqrt(d2(prev.x,prev.y,pbX,pbY))<(c1?Math.sqrt(cd1):999)+2.6)c1=prev;
        }
        lastChaser[sd]=c1;const cov=(!isAtt&&c2!==c1)?c2:null;
        const offL=getOff(sd),bAx=attXOf(sd,bx),dLAx=cl(bAx-15+stT.dOff,10,43),inPress=(bAx<=stT.pressAx)||(!ball.owner&&ball.z<2.2);
        const gkUp=(ball.owner&&ball.owner.gkHands&&ball.owner.side===sd)?14:0;
        const r=attDir(sd)>0,lim=r?Math.max(50,Math.max(bx,offL)):Math.min(50,Math.min(bx,offL));
        for(let i=o;i<o+11;i++){
          const p=flat[i];if(!p.active||p===ball.owner)continue;
          if(p.isGK){
            if(!ball.owner&&d2(bx,by,ownGX(sd),GY)<182&&ball.z<2.4){p.tx=pbX;p.ty=pbY;continue}
            p.tx=wX(sd,cl(4+(bAx<25?3:0),3,10));p.ty=cl(GY+(by-GY)*0.22,29,36);continue;
          }
          if(!ball.owner&&ball.z<2.4&&(p===c1||d2(p.x,p.y,bx,by)<17.6)){p.tx=pbX;p.ty=pbY;continue}
          if(!isAtt&&p===c1){const ag=Math.atan2(GY-by,ownGX(sd)-bx),og=inPress?0.9:7.0;p.tx=cl(bx+Math.cos(ag)*og,4,96);p.ty=cl(by+Math.sin(ag)*og,4,61);continue}
          if(p===cov&&inPress){p.tx=cl(bx-attDir(sd)*9.5,5,95);p.ty=cl(by+(GY-by)*0.45,5,60);continue}
          const by0=bY(sd,p.hy);
          if(isAtt){
            const pull=(bAx-45)*0.36;let push=stT.push+gkUp;
            const sameFl=(by0<GY&&by<GY+8)||(by0>GY&&by>GY-8);
            if(p.isFB)push+=bAx>46?(sameFl?24+(pl[sd].noW?6:0):8):5;
            else if(p.isM)push+=bAx>50?14:5;else if(p.isW)push+=bAx>44?16:6;else if(p.at==='ST')push+=bAx>46?16:6;else if(p.at==='DM')push+=bAx>55?6:1;
            let tx=wX(sd,cl(p.hx+pull+push,12,88)),ty=cl(by0+(by-GY)*0.22+(p.isFB&&sameFl?(by0<GY?-4:4):(p.isW&&bAx>62?(GY-by0)*0.4:0)),3.5,61.5);
            if(r&&tx>lim+0.8)tx=lim+0.6-rnd(0,1.4);if(!r&&tx<lim-0.8)tx=lim-0.6+rnd(0,1.4);
            if(ball.owner&&ball.owner.side===sd){const cd2v=d2(p.x,p.y,ball.owner.x,ball.owner.y);if(cd2v>30&&cd2v<576){const lcT=lane(ball.owner,tx,ty);if(lcT<0.45)ty=cl(ty+(ty<GY?1:-1)*5.5*(1-lcT),4,61)}else if(cd2v<=30)ty=cl(ty+(ty<ball.owner.y?-4.5:4.5),4,61)}
            p.tx=tx;p.ty=ty;
          }else{
            p.tx=p.isDef?wX(sd,dLAx+(p.isFB?1.8:0)):wX(sd,cl(p.hx+(bAx-55)*0.34-7+stT.dOff,15,72));
            p.ty=cl(by0+(by-GY)*(p.isDef?0.48:0.42),4.5,60.5);
          }
        }
      }
    };

    const runPeriod=(limitSec,isET)=>{
      while(simT<limitSec){
        const min=curMin();
        if(pauseT>0||pauseKind==='kickoff'){
          addedT+=DT;if(pauseT>0)pauseT-=DT;if(pauseKind==='kickoff')koWait+=DT;
          for(let i=0;i<22;i++){
            const p=flat[i];if(!p.active)continue;
            const dx=p.tx-p.x,dy=p.ty-p.y,dd=dx*dx+dy*dy;
            if(dd>0.12){const d=Math.sqrt(dd),ms=6.4+(p.spd/100)*2.5,v=Math.min(ms,d*2.8);p.vx=dx/d*v;p.vy=dy/d*v;p.x=cl(p.x+p.vx*DT,0.5,99.5);p.y=cl(p.y+p.vy*DT,0.5,64.5);p.ang=lerpA(p.ang,Math.atan2(p.vy,p.vx),0.35)}
            else{p.vx=0;p.vy=0;p.ang=lerpA(p.ang,Math.atan2(GY-p.y,50-p.x),0.25)}
          }
          if(pauseKind==='goal'&&pauseT<=0){setKO(restartSide,false);ball.x=50;ball.y=GY;ball.z=0;ball.vx=0;ball.vy=0;ball.vz=0;ball.owner=null;logEv('Returning for kick-off…',0)}
          else if(pauseKind==='kickoff'&&pauseT<=0&&(allReady()||koWait>20)){pauseKind='';koWait=0;ball.x=50;ball.y=GY;ball.z=0;ball.owner=koTaker;koTaker.x=50-attDir(koTaker.side)*0.6;koTaker.y=GY;koTaker.holdT=1.2;logEv(`Kick-Off (${pl[restartSide].T.name})`,0)}
          else if(restartPos&&pauseT<=0){
            const o=restartSide*11;let tk=null,bd=99999;
            for(let i=o;i<o+11;i++){const p=flat[i];if(!p.active)continue;const dd=d2(p.x,p.y,restartPos.x,restartPos.y);if(dd<bd){bd=dd;tk=p}}
            if(tk){
              ball.x=restartPos.x;ball.y=restartPos.y;ball.z=0;ball.vx=0;ball.vy=0;ball.vz=0;ball.owner=tk;tk.x=restartPos.x;tk.y=restartPos.y;tk.holdT=0.6;
              const rk=pauseKind;pauseKind='';restartPos=null;
              if(rk==='throw'){
                let mt=null,md=99999;for(let i=o;i<o+11;i++){const m=flat[i];if(!m.active||m===tk)continue;const dd=d2(m.x,m.y,tk.x,tk.y);if(dd<md){md=dd;mt=m}}
                if(mt){ext.passes[tk.side]++;tk.st.passes++;kick(tk,mt.x,mt.y,15.0,2,'pass');logEv(`${tk.sn} throws in to ${mt.sn}`,0)}
              }else if(rk==='corner'){
                ext.corners[tk.side]++;let bm=null,bh=-1;for(let i=o;i<o+11;i++){const m=flat[i];if(m.active&&m!==tk&&!m.isGK&&m.hed>bh){bh=m.hed;bm=m}}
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
              }else decide(tk);
            }else pauseKind='';
          }
          simT+=DT;recordFrame();continue;
        }
        simT+=DT;
        if(ball.owner)possT[ball.owner.side]++;
        if(!isET&&min!==lastFoulMin){
          lastFoulMin=min;
          if(Math.random()<0.22*derbyFoul){
            const sd=Math.random()<0.5?0:1,P=pl[sd],o=sd*11,flP=flat[o+1+Math.floor(Math.random()*9)];
            if(flP&&flP.active&&!flP.isGK){
              fouls[sd]++;const alrB=P.cards.some(c=>c.id===flP.id);
              if(Math.random()<0.004*derbyR)doCard(P,flP,min,true);
              else if(Math.random()<0.16*derbyY*(alrB?yel2Mult:1))doCard(P,flP,min,false);
              ext.freeKicks[1-sd]++;
            }
          }
        }
        if(!isET&&min>=60&&min<=82&&min!==lastSubMin){
          lastSubMin=min;
          for(let sd=0;sd<2;sd++){const P=pl[sd];if(P.subs.length<3&&Math.random()<0.08){let c=null,ls=999;const o=sd*11;for(let i=o;i<o+11;i++){const p=flat[i];if(p.active&&!p.isGK&&p.sta<ls){ls=p.sta;c=p}}if(c)doSub(P,c,false,min)}}
        }
        if(Math.random()<injP/21600){const P=pl[Math.random()<0.5?0:1];if(!P.inj){const o=P.side*11;let v=null;for(let i=o;i<o+11;i++)if(flat[i].active&&!flat[i].isGK){v=flat[i];break}if(v){const dur=typeof injDur==='function'?injDur():2;const inP=doSub(P,v,true,min);P.inj={l:v,minute:min,dur,inP};diag.inMatchInj++;logEv(`INJURY: ${v.sn} (${P.T.name})`,0)}}}

        for(let i=0;i<22;i++){
          const p=flat[i];if(!p.active)continue;
          if(p.kickCd>0)p.kickCd-=DT;if(p.duelCd>0)p.duelCd-=DT;if(p.holdT>0)p.holdT-=DT;
          p.aiT-=DT;if(p.aiT<=0){p.aiT=0.65;if(p===ball.owner)decide(p)}
          const dx=p.tx-p.x,dy=p.ty-p.y,dd=dx*dx+dy*dy,ms=(p.isGK?5.2:(5.9+(eff(p,'spd',min)/100)*3.2))*(p===ball.owner?0.88:1);
          if(dd>0.08){const d=Math.sqrt(dd),dv=Math.min(ms,d*3);p.vx+=(dx/d*dv-p.vx)*0.75;p.vy+=(dy/d*dv-p.vy)*0.75;p.ang=lerpA(p.ang,Math.atan2(p.vy,p.vx),0.5)}
          else{p.vx*=0.35;p.vy*=0.35;if(p!==ball.owner)p.ang=lerpA(p.ang,Math.atan2(ball.y-p.y,ball.x-p.x),0.35)}
          p.x=cl(p.x+p.vx*DT,0.8,99.2);p.y=cl(p.y+p.vy*DT,0.8,64.2);
        }
        if((stepN++%4)===0)updOff();

        // AABB separation + calmer physical duels (~24 T+I/tm, ~26 F/m, ~0.30 Pen/m!)
        for(let i=0;i<22;i++){
          const a1=flat[i];if(!a1.active)continue;
          for(let j=i+1;j<22;j++){
            const b1=flat[j];if(!b1.active)continue;
            const dx=b1.x-a1.x;if(dx>1.4||dx<-1.4)continue;
            const dy=b1.y-a1.y;if(dy>1.4||dy<-1.4)continue;
            const dd=dx*dx+dy*dy;
            if(dd>0.0001&&dd<1.8225){
              const d=Math.sqrt(dd),pu=(1.35-d)*0.40,ux=dx/d,uy=dy/d;
              a1.x-=ux*pu;a1.y-=uy*pu;b1.x+=ux*pu;b1.y+=uy*pu;
              if((a1===ball.owner||b1===ball.owner)&&!(ball.owner&&ball.owner.gkHands)&&a1.side!==b1.side&&a1.duelCd<=0&&b1.duelCd<=0){
                const car=a1===ball.owner?a1:b1,def=car===a1?b1:a1;car.duelCd=4.2;def.duelCd=4.2;
                const inBox=attXOf(car.side,car.x)>83.5&&car.y>12.4&&car.y<52.6;
                const fP=(inBox?0.0032:0.032)*derbyFoul*(STY[pl[def.side].style]?.foul||1);
                if(Math.random()<fP){
                  fouls[def.side]++;const alrB=pl[def.side].cards.some(c=>c.id===def.id);
                  if(Math.random()<0.004*derbyR)doCard(pl[def.side],def,min,true);
                  else if(Math.random()<0.16*derbyY*(alrB?yel2Mult:1))doCard(pl[def.side],def,min,false);
                  ball.owner=null;ball.vx=0;ball.vy=0;ball.vz=0;restartSide=car.side;
                  if(inBox){pauseKind='pen';restartPos={x:attDir(car.side)>0?89:11,y:GY};pauseT=2.0;logEv(`PENALTY to ${pl[car.side].T.name}!`,0)}
                  else{ext.freeKicks[car.side]++;pauseKind='fk';restartPos={x:car.x,y:car.y};pauseT=1.4;logEv(`FOUL by ${def.sn}`,0)}
                  ball.x=restartPos.x;ball.y=restartPos.y;i=99;break;
                }
                if(eff(def,'def',min)*0.45+eff(def,'phy',min)*0.30+eff(def,'spd',min)*0.25+rnd(-12,12)>eff(car,'drb',min)*0.44+eff(car,'spd',min)*0.26+eff(car,'hld',min)*0.20+eff(car,'phy',min)*0.10+6+rnd(-12,12)){
                  if(Math.random()<0.14){ext.tackles[def.side]++;def.st.tackles++}
                  if(Math.random()<0.64){ball.owner=def;ball.lastSide=def.side;def.holdT=1.5;def.kickCd=0.5;logEv(`${def.sn} tackles ${car.sn}`,0)}
                  else{ball.owner=null;ball.vx=ux*rnd(-7,7);ball.vy=uy*rnd(-7,7);ball.vz=0.8;logEv(`${def.sn} strips ${car.sn}`,0)}
                }else{ext.dribblesOk[car.side]++;car.st.dribblesOk++;diag.drbOk++;car.vx+=Math.cos(car.ang)*2.3;car.vy+=Math.sin(car.ang)*2.3}
              }
            }
          }
        }

        if(ball.owner){
          const o=ball.owner,ld=(o.vx*o.vx+o.vy*o.vy>2.25)?0.95:0.65;
          ball.x=o.x+Math.cos(o.ang)*ld;ball.y=o.y+Math.sin(o.ang)*ld;ball.z=0;ball.vx=o.vx;ball.vy=o.vy;ball.vz=0;
        }else if(pauseT<=0&&pauseKind===''){
          const px0=ball.x,py0=ball.y;
          ball.x+=ball.vx*DT;ball.y+=ball.vy*DT;ball.z+=ball.vz*DT;
          if(ball.z>0){ball.vz-=16.5*DT;ball.vx*=0.983;ball.vy*=0.983}
          if(ball.z<=0){ball.z=0;if(ball.vz<-1.4)ball.vz=-ball.vz*0.5;else ball.vz=0;ball.vx*=0.79;ball.vy*=0.79}
          let hit=false;
          const maxZ=ball.kind==='cross'?3.4:2.65;
          if(ball.z<maxZ){
            for(let i=0;i<22;i++){
              const p=flat[i];if(!p.active||p.kickCd>0||(!p.isGK&&ball.kind!=='cross'&&ball.z>=1.95))continue;
              // Tight realistic opponent interception reach (0.76m) vs generous teammate control (1.45m)!
              const sameS=(ball.lastSide===p.side);
              const rr=p.isGK?5.06:(ball.kind==='cross'?3.24:(sameS?2.10:0.58));
              if(segD2(px0,py0,ball.x,ball.y,p.x,p.y)<rr){
                if(ball.kind==='shot'&&!sameS){
                  const sh=ball.lastPlayer;
                  if(p.isGK){
                    const xg=sh?sh._lastShotXg||0.10:0.10,sd=sh?sh._lastShotD||15:15;
                    const sE=sh?eff(sh,'sht',min):mOvr,gE=eff(p,'gk',min);
                    const svP=cl(0.70+(gE-sE)*0.0065,0.44,0.86);
                    if(Math.random()<svP){
                      if(sh)recShotDiag(sh,sd,xg,false,true,false);
                      ext.saves[p.side]++;p.st.saves++;diag.saveCnt++;
                      const cP=cl(0.64+(gE+eff(p,'hld',min)-mOvr*2)*0.008,0.42,0.86);
                      if(Math.random()<cP){ball.owner=p;ball.lastSide=p.side;p.gkHands=true;p.holdT=rnd(1.8,3.0);p.kickCd=0.5;logEv(`${p.sn} saves & holds!`,0)}
                      else if(Math.random()<0.44){
                        restartSide=sh?sh.side:(1-p.side);pauseKind='corner';pauseT=1.4;
                        restartPos={x:isLeft(p.side)?1.2:98.8,y:ball.y<GY?1.2:63.8};ball.x=restartPos.x;ball.y=restartPos.y;ball.vx=0;ball.vy=0;ball.vz=0;
                        logEv(`${p.sn} tips it behind for a corner!`,0);
                      }else{ball.vx=-ball.vx*0.35+rnd(-4,4);ball.vy=rnd(-8,8);ball.vz=1.1;ball.lastSide=p.side;p.kickCd=0.45;logEv(`${p.sn} parries!`,0)}
                      hit=true;break;
                    }else continue;
                  }else{
                    if(sh)recShotDiag(sh,sh._lastShotD||15,sh._lastShotXg||0.08,false,false,true);
                    ext.blocks[p.side]++;p.st.blocks++;
                    if(Math.random()<0.40){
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
                  for(let k=0;k<22;k++){const q=flat[k];if(!q.active||q.isGK)continue;const dq=d2(q.x,q.y,ball.x,ball.y);if(q.side===lastCrossSide&&dq<49){const sc=q.hed+(q.at==='ST'?18:q.isW?4:0);if(sc>bh){bh=sc;attM=q}}else if(q.side!==lastCrossSide&&dq<bd2){bd2=dq;defM=q}}
                  const aP=eff(attM,'hed',min)*0.65+eff(attM,'phy',min)*0.35,dP=eff(defM,'hed',min)*0.45+eff(defM,'phy',min)*0.35+eff(defM,'def',min)*0.20+44;
                  if(Math.random()<cl(aP/(aP+dP),0.10,0.34)){
                    ext.aerialsOk[lastCrossSide]++;ext.crossesOk[lastCrossSide]++;attM.st.aerialsOk++;diag.aerOk++;
                    const gK=findGK(1-lastCrossSide),hE=eff(attM,'hed',min),gE=gK?eff(gK,'gk',min):mOvr;
                    attM._lastShotXg=cl(0.095*((hE+12)/Math.max(20,gE+12)),0.03,0.28);attM._lastShotD=ds(attM.x,attM.y,oppGX(lastCrossSide),GY);
                    lastShotTime=simT;kick(attM,oppGX(lastCrossSide),GY+rnd(-3.8,3.8),23.5,1.6,'shot');ball.lastKind='header';
                    logEv(`HEADER! ${attM.sn}`,0);hit=true;break;
                  }else{
                    ext.aerialsOk[1-lastCrossSide]++;defM.st.aerialsOk++;
                    if(Math.random()<0.28){restartSide=lastCrossSide;pauseKind='corner';pauseT=1.3;restartPos={x:attDir(lastCrossSide)>0?98.8:1.2,y:ball.y<GY?1.2:63.8};ball.x=restartPos.x;ball.y=restartPos.y;ball.vx=0;ball.vy=0;ball.vz=0}
                    else{kick(defM,wX(1-lastCrossSide,40),GY+rnd(-18,18),18,4.0,'loft')}
                    hit=true;break;
                  }
                }
                const isPassPlay=ball.kind==='pass'||ball.kind==='cross'||ball.kind==='loft';
                if(!sameS){if(isPassPlay){ext.interceptions[p.side]++;p.st.interceptions++;logEv(`${p.sn} intercepts`,0)}}
                else if(isPassPlay){ext.passesOk[p.side]++;if(ball.lastPlayer){ball.lastPlayer.st.passesOk++;diag.passZOk[ball.lastPlayer._lastPassZ||1]++}}
                if(p.isGK){ball.owner=p;ball.lastSide=p.side;p.gkHands=true;p.holdT=rnd(1.5,2.6);hit=true;break}
                const pd=findNOpp(p);ball.owner=p;ball.lastSide=p.side;ball.kind='carry';p.holdT=pd<2.2?0.25:pd<5.5?rnd(1.0,2.0):rnd(2.2,4.2);p.aiT=0.50;hit=true;break;
              }
            }
          }
          if(!hit){
            const inPosts=ball.y>G_TOP&&ball.y<G_BOT&&ball.z<G_H+0.15;
            if(inPosts&&(ball.x>PW+B_RAD||ball.x<-B_RAD)){
              const rE=ball.x>PW,scS=rE?(isLeft(0)?0:1):(isLeft(0)?1:0),sh=ball.lastPlayer;
              if(sh)recShotDiag(sh,sh._lastShotD||14,sh._lastShotXg||0.16,true,true,false);
              const ast=(lastPasser&&lastPasser!==sh&&lastPasser.side===scS&&simT-lastPassTime<8)?lastPasser:null;
              recGoal(scS,sh,ball.lastKind==='header'?'header':'foot',min,ast);ball.lastKind='';
              restartSide=1-scS;pauseT=3.4;pauseKind='goal';ball.vx*=0.12;ball.vy*=0.12;ball.vz=0;
              const cx=rE?94:6,cy=ball.y<GY?12:53;
              for(let i=0;i<22;i++){const p=flat[i];if(!p.active)continue;if(p.side===scS&&!p.isGK){p.tx=p===sh?cx:cx+rnd(-5,5);p.ty=p===sh?cy:cy+rnd(-5,5)}else{p.tx=wX(p.side,p.isGK?4.2:Math.min(42,p.hx*0.78));p.ty=p.isGK?GY:bY(p.side,p.hy)}}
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
        recordFrame();
      }
    };

    setKO(0,true);runPeriod(2700,false);htAdd=cl(Math.round(addedT*0.4)+60,60,240);runPeriod(2700+htAdd,false);
    half=2;addedT=0;simT=2700;setKO(1,true);runPeriod(5400,false);ftAdd=cl(Math.round(addedT*0.4)+120,120,360);runPeriod(5400+ftAdd,false);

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
    const replayOut=recordReplay?{_isCMTape:true,flat:true,stride:STRIDE,length:frameCnt,frames:tapeBuf.subarray(0,frameCnt*STRIDE),meta,evLog,subLog,_ev:ev,_g:[g[0],g[1]],_s:s,_ext:ext}:null;
    return{home_goals:g[0],away_goals:g[1],events:ev,stats:s,statsBase:s,pen:[{},{}],derby,et,penSO,played,timeline,motm,extStats:ext,shotMap,diag,replay:replayOut};
  };
})();
