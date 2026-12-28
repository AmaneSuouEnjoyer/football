/* positions */
function positions(str){
  const norm=String(str||'').toUpperCase()
    .replace(/\b(GK|ST|DM|WB[LR]|AM[LCR]|M[LCR]|D[LCR])\s+(?=(?:GK|ST|DM|WB|AM|D|M)\b)/g,'$1,');
  const out=[];let wait=[];
  for(let tok of norm.split(/[,\/]/)){
    tok=tok.replace(/[^A-Z]/g,'');
    const m=tok.match(/^(GK|ST|DM|WB|AM|D|M)([LCR]*)$/);
    if(!m)continue;
    let [,base,sides]=m;
    if(['GK','ST','DM'].includes(base)){out.push(base);continue}
    if(!sides){wait.push(base);continue}
    for(const b of [...wait,base])for(const x of sides)if(!(b==='WB'&&x==='C'))out.push(b+x);
    wait=[];
  }
  return [...new Set(out)];
}
let found_=[],foundPool_=[],ageOnly_=[],dataView='db';
function add(n,t,p,r,s,age,lg){
  n=n.trim();t=cleanTeam(t);r=+r;const ag=cleanAge(age);
  const tier=lg!==undefined?+lg:(($('addLeague')&&+$('addLeague').value===2)?2:1);
  if(!n||!t||!p.length||!(r>=1&&r<=99))return false;
  found_.push({n,t,p,r,s,...(tier===2?{lg:2}:{}),...(ag?{age:ag}:{})});return true;
}
function addPool(n,p,r,s,age){
  n=n.trim();r=+r;s=cleanSeason(s);const ag=cleanAge(age);
  if(!n||!p.length||!(r>=1&&r<=99))return false;
  foundPool_.push({n,p,r,s,...(ag?{age:ag}:{})});return true;
}
function ask(html,buttons){return new Promise(done=>{const d=$('dlg');if(d.open)d.close();d.innerHTML=html+'<div class="row">'+buttons.map(b=>`<button data-v="${b}">${b}</button>`).join('')+'</div>';d.oncancel=e=>e.preventDefault();d.onclick=e=>{const v=e.target.closest('[data-v]')?.dataset.v;if(v){const o={v,name:d.querySelector('#newName')?.value.trim(),all:d.querySelector('#all_')?.checked};d.close();done(o)}};d.showModal()})}
async function confirmTwice(m1,b1,m2,b2){if((await ask(`<p>${m1}</p>`,[b1,'Cancel'])).v!==b1)return false;return(await ask(`<p>${m2}</p>`,[b2,'Cancel'])).v===b2}
async function confirmAgeUpdates(ups,label){
  if(!ups.length)return 0;
  const rows=ups.map(({old,p})=>`<div class="ev"><b>${esc(old.n)}</b> <small>${esc(old.t||old.s)}</small>: ${old.age?old.age:'no age'} → <b>${p.age}</b></div>`).join('');
  const a=await ask(`<p><b>${ups.length}</b> existing ${label} player(s) have updated ages:</p><div class="list" style="max-height:220px;font-size:13px;margin:8px 0">${rows}</div>`,['Update all ages','Skip age updates']);
  if(a.v!=='Update all ages')return 0;
  for(const{old,p}of ups)old.age=p.age;
  return ups.length;
}
const samePos=(a,b)=>[...a].sort().join(',')===[...b].sort().join(',');
async function merge(list){
  let n=0,skip=0,upd=0,same=0,rule=null;
  const find=p=>db.players.find(x=>x.n.toLocaleLowerCase('tr')===p.n.toLocaleLowerCase('tr')&&x.s===p.s);
  const ageUps=[];
  for(const p of list){
    let old;
    while((old=find(p))){
      if(old.t===p.t&&old.r===p.r&&samePos(old.p,p.p)){
        if(p.age&&old.age!==p.age){if(!ageUps.some(x=>x.old===old))ageUps.push({old,p})}
        else same++;
        break;
      }
      const hasNewAge=!!(p.age&&old.age!==p.age);
      const btns=hasNewAge?['Replace','Update age only','Keep both','Skip']:['Replace','Keep both','Skip'];
      const a=rule?{v:rule}:await ask(`<p><b>${esc(p.n)}</b> already exists.<br>Saved: ${esc(old.t)}, ${old.p.join('/')}, ${old.r}${old.age?', age '+old.age:''}<br>New: ${esc(p.t)}, ${p.p.join('/')}, ${p.r}${p.age?', age '+p.age:''}</p><p>Name if keeping both <input id="newName" value="${esc(p.n+' ('+p.t+')')}"></p><p><label><input type="checkbox" id="all_"> Do the same for all</label></p>`,btns);
      if(a.all&&a.v!=='Keep both')rule=a.v;
      if(a.v==='Keep both'){if(a.name)p.n=a.name;continue}
      if(a.v==='Update age only'){if(p.age&&old.age!==p.age&&!ageUps.some(x=>x.old===old))ageUps.push({old,p});break}
      if(a.v==='Replace'){if(!p.age&&old.age)p.age=old.age;db.gone.push(id(old));db.players.splice(db.players.indexOf(old),1);continue}
      break;
    }
    if(old){skip++;continue}
    db.gone=db.gone.filter(g=>g!==id(p));db.players.push(p);n++;
  }
  upd=await confirmAgeUpdates(ageUps,'club');
  return[n,skip,upd,same];
}
async function mergePool(list){
  let n=0,skip=0,upd=0,same=0,rule=null;
  const find=p=>db.transferPool.find(x=>x.n.toLocaleLowerCase('tr')===p.n.toLocaleLowerCase('tr')&&x.s===p.s);
  const ageUps=[];
  for(const p of list){
    let old;
    while((old=find(p))){
      if(old.r===p.r&&samePos(old.p,p.p)){
        if(p.age&&old.age!==p.age){if(!ageUps.some(x=>x.old===old))ageUps.push({old,p})}
        else same++;
        break;
      }
      const hasNewAge=!!(p.age&&old.age!==p.age);
      const btns=hasNewAge?['Replace','Update age only','Skip']:['Replace','Skip'];
      const a=rule?{v:rule}:await ask(`<p><b>${esc(p.n)}</b> is already in the ${esc(p.s)} Transfer Pool.<br>Saved: ${old.p.join('/')}, ${old.r}${old.age?', age '+old.age:''}<br>New: ${p.p.join('/')}, ${p.r}${p.age?', age '+p.age:''}</p><p><label><input type="checkbox" id="all_"> Do the same for all</label></p>`,btns);
      if(a.all)rule=a.v;
      if(a.v==='Update age only'){if(p.age&&old.age!==p.age&&!ageUps.some(x=>x.old===old))ageUps.push({old,p});break}
      if(a.v==='Replace'){if(!p.age&&old.age)p.age=old.age;db.transferPool.splice(db.transferPool.indexOf(old),1);continue}
      break;
    }
    if(old){skip++;continue}
    db.transferPool.push(p);n++;
  }
  upd=await confirmAgeUpdates(ageUps,'Transfer Pool');
  return[n,skip,upd,same];
}
async function applyAgeOnly(list,toPool){
  if(!list.length)return[0,0,0];
  const ageUps=[];let miss=0,same=0;
  const target=toPool?db.transferPool:db.players;
  for(const u of list){
    const nm=u.n.toLocaleLowerCase('tr');
    let matches=target.filter(x=>x.s===u.s&&x.n.toLocaleLowerCase('tr')===nm&&(!u.t||x.t===u.t));
    if(!matches.length)matches=target.filter(x=>x.s===u.s&&x.n.toLocaleLowerCase('tr')===nm);
    if(!matches.length)matches=target.filter(x=>x.n.toLocaleLowerCase('tr')===nm&&(!u.t||x.t===u.t));
    if(!matches.length)matches=target.filter(x=>x.n.toLocaleLowerCase('tr')===nm);
    if(!matches.length){miss++;continue}
    for(const old of matches){
      if(old.age===u.age)same++;
      else if(!ageUps.some(x=>x.old===old))ageUps.push({old,p:u});
    }
  }
  const upd=await confirmAgeUpdates(ageUps,toPool?'Transfer Pool':'club');
  return[upd,same,miss];
}
function extractAgesOnly(text,season){
  const out=[];
  try{
    const j=JSON.parse(text);
    for(const x of(j.players||[]))if(cleanAge(x.age))out.push({n:x.n,t:cleanTeam(x.t),s:cleanSeason(x.s||season),age:cleanAge(x.age)});
    for(const x of(j.transferPool||[]))if(cleanAge(x.age))out.push({n:x.n,s:cleanSeason(x.s||season),age:cleanAge(x.age)});
    if(out.length)return out;
  }catch(e){}
  const matches=[...text.matchAll(/\[([^\]]+)\]\([^)]*\/players\/[^)]*\)/g)];
  if(matches.length){
    for(let idx=0;idx<matches.length;idx++){
      const m=matches[idx],name=m[1].trim();
      const nextStart=idx+1<matches.length?matches[idx+1].index:text.length;
      let after=text.slice(m.index+m[0].length,nextStart);
      if(idx+1<matches.length){
        const aLines=after.split('\n');let cut=aLines.length;
        for(let k=aLines.length-1,seen=0;k>=0&&seen<3;k--){
          const tl=aLines[k].replace(/^[\s*•\-|]+/,'').trim();
          if(!tl){cut=k;continue}
          if(/^(\d{2})(?:[\s\/\-|]*(\d{2}))?$/.test(tl)){cut=k;seen++;continue}
          break;
        }
        after=aLines.slice(0,cut).join('\n');
      }
      const cm=after.match(/\[([^\]]+)\]\([^)]*\/clubs\/[^)]*\)/);
      const firstNl=after.indexOf('\n');
      const sameLine=firstNl<0?after:after.slice(0,firstNl);
      const belowLines=(firstNl<0?'':after.slice(firstNl+1)).split('\n').map(x=>x.trim()).filter(Boolean);
      const sameNoClub=(cm?sameLine.replace(cm[0],''):sameLine).replace(/\[([^\]]*)\]\([^)]*\)/g,'$1');
      const ageScope=[sameNoClub];
      for(const bl of belowLines.slice(0,3)){
        if(/^\d{2}-\d{2}$/.test(bl)||/^[€£$]/.test(bl))break;
        ageScope.push(bl);
      }
      const ageM=ageScope.join(' ').match(/(?:^|[\s,|;])(1[5-9]|[2-3]\d|4[0-5])(?=$|[\s,|;])/);
      if(ageM)out.push({n:name,t:cm?cleanTeam(cm[1]):'',s:season,age:+ageM[1]});
    }
    return out;
  }
  found_=[];foundPool_=[];ageOnly_=[];
  importText(text,season,false);
  for(const p of found_)if(p.age)out.push({n:p.n,t:p.t,s:p.s,age:p.age});
  for(const p of ageOnly_)if(p.age)out.push(p);
  if(!out.length){found_=[];foundPool_=[];ageOnly_=[];importText(text,season,true);for(const p of foundPool_)if(p.age)out.push({n:p.n,s:p.s,age:p.age});for(const p of ageOnly_)if(p.age)out.push(p)}
  found_=[];foundPool_=[];ageOnly_=[];
  return out;
}
function importText(text,season,toPool=false){
  try{const j=JSON.parse(text);let k=0;
    if(Array.isArray(j.players))for(const x of j.players)k+=(toPool?addPool(x.n,positions(x.p.join(',')),x.r,cleanSeason(x.s),x.age):add(x.n,x.t,positions(x.p.join(',')),x.r,cleanSeason(x.s),x.age,x.lg||1));
    if(Array.isArray(j.league3)){const arr=getLeague3(season);for(const nm of j.league3.map(cleanTeam).filter(Boolean))if(!arr.includes(nm))arr.push(nm)}
    else if(j.league3&&typeof j.league3==='object'){const imp=normalizeLeague3(j.league3);for(const k in imp){const arr=getLeague3(k);for(const nm of imp[k])if(!arr.includes(nm))arr.push(nm)}}
    if(Array.isArray(j.transferPool))for(const x of j.transferPool)addPool(x.n,positions(x.p.join(',')),x.r,cleanSeason(x.s),x.age);
    if(Array.isArray(j.teams))db.teams=[...new Set([...db.teams,...j.teams.map(cleanTeam).filter(Boolean)])];
    if(j.sim&&typeof j.sim==='object'){SIM={...SIM,...j.sim};saveSim();renderSimInputs();if(typeof syncTestSimFromSaved==='function')syncTestSimFromSaved()}
    if(j.derbies&&typeof j.derbies==='object'){DERBIES=j.derbies;saveDerbies();renderDerbyEditor()}
    if(j.reputations&&typeof j.reputations==='object'){REPS=j.reputations;if(j.repFloor>=1&&j.repFloor<=10)REP_FLOOR=Math.round(+j.repFloor);saveReps();renderRepEditor()}
    if(j.startBudgets&&typeof j.startBudgets==='object'){START_BUDGETS=j.startBudgets;saveBudgets();renderBudgetEditor()}
    if(j.presidents&&typeof j.presidents==='object'){PRESIDENTS=j.presidents;savePresidents();renderPresEditor()}
    return[k,(j.players?j.players.length:0)-k]}catch(e){}
  const put=(n,t,p,r,age)=>toPool?addPool(n,p,r,season,age):add(n,t,p,r,season,age);
  const matches=[...text.matchAll(/\[([^\]]+)\]\([^)]*\/players\/[^)]*\)/g)];
  let ok=0,bad=0,found=matches.length>0;
  const parseRatingLines=lines=>{
    for(let i=lines.length-1;i>=0;i--){
      const rm=lines[i].match(/^(\d{2})(?:[\s\/\-|]+(\d{2}))?$/)||lines[i].match(/^(\d{2})(\d{2})$/);
      if(rm)return +rm[1];
      const tm=lines[i].match(/(?:^|\s)(\d{2})(?:\s+(\d{2}))?$/);
      if(tm&&+tm[1]>=25)return +tm[1];
    }
    return 0;
  };
  for(let idx=0;idx<matches.length;idx++){
    const m=matches[idx],name=m[1].trim();
    const prevEnd=idx===0?0:(matches[idx-1].index+matches[idx-1][0].length);
    let before=text.slice(Math.max(prevEnd,m.index-160),m.index);
    const lastClub=before.lastIndexOf('/clubs/');
    if(lastClub>=0){const nl=before.indexOf('\n',lastClub);before=nl>=0?before.slice(nl+1):before.slice(lastClub)}
    const bLines=before.split('\n').map(l=>l.replace(/^[\s*•\-|]+/,'').trim()).filter(Boolean).slice(-3);
    const r=parseRatingLines(bLines);
    const nextStart=idx+1<matches.length?matches[idx+1].index:text.length;
    let after=text.slice(m.index+m[0].length,nextStart);
    if(idx+1<matches.length){
      const aLines=after.split('\n');
      let cut=aLines.length;
      for(let k=aLines.length-1,seen=0;k>=0&&seen<3;k--){
        const tl=aLines[k].replace(/^[\s*•\-|]+/,'').trim();
        if(!tl){cut=k;continue}
        if(/^(\d{2})(?:[\s\/\-|]*(\d{2}))?$/.test(tl)){cut=k;seen++;continue}
        break;
      }
      after=aLines.slice(0,cut).join('\n');
    }
    const cm=after.match(/\[([^\]]+)\]\([^)]*\/clubs\/[^)]*\)/);
    let posText='',team='';
    const firstNl=after.indexOf('\n');
    const sameLine=firstNl<0?after:after.slice(0,firstNl);
    const belowLines=(firstNl<0?'':after.slice(firstNl+1)).split('\n').map(x=>x.trim()).filter(Boolean);
    if(cm){
      posText=after.slice(0,cm.index).replace(/\[([^\]]*)\]\([^)]*\)/g,'$1');
      team=cm[1].trim();
    }else{
      posText=sameLine.replace(/\[([^\]]*)\]\([^)]*\)/g,'$1');
    }
    let pos=positions(posText);
    if(!pos.length&&cm)pos=positions(after.slice(cm.index+cm[0].length).replace(/\[([^\]]*)\]\([^)]*\)/g,'$1'));
    if(!pos.length&&!cm&&belowLines.length){
      const pl=belowLines.find(x=>positions(x).length>0&&!/^[€£$]/.test(x)&&!/^\d/.test(x));
      if(pl)pos=positions(pl);
    }
    const sameNoClub=(cm?sameLine.replace(cm[0],''):sameLine).replace(/\[([^\]]*)\]\([^)]*\)/g,'$1');
    const ageScope=[sameNoClub];
    for(const bl of belowLines.slice(0,3)){
      if(/^\d{2}-\d{2}$/.test(bl)||/^[€£$]/.test(bl))break;
      ageScope.push(bl);
    }
    const ageM=ageScope.join(' ').match(/(?:^|[\s,|;])(1[5-9]|[2-3]\d|4[0-5])(?=$|[\s,|;])/);
    const ageTok=ageM?ageM[1]:undefined;
    if(toPool){addPool(name,pos,r,season,ageTok)?ok++:bad++}
    else if(cm){put(name,team,pos,r,ageTok)?ok++:bad++}
    else{
      const sameClean=sameLine.replace(/\[([^\]]*)\]\([^)]*\)/g,'$1').trim();
      const tailTeam=sameClean.replace(/^((?:(?:GK|ST|DM|WB[LR]|AM[LCR]|M[LCR]|D[LCR])(?:[\s,\/]+|$))+)/,'').replace(/[\s,]+(1[5-9]|[2-3]\d|4[0-5])$/,'').trim();
      const isBadTeam=x=>!x||/^(1[5-9]|[2-3]\d|4[0-5])$/.test(x)||/^(unknown|free\s*agent)$/i.test(x)||/^[€£$\d]/.test(x)||/^\d+[kKmM]?$/.test(x)||positions(x).length>0;
      const tCand=!isBadTeam(tailTeam)?tailTeam:belowLines.slice(0,2).find(x=>!isBadTeam(x));
      if(tCand)put(name,tCand.replace(/[\s,]+(1[5-9]|[2-3]\d|4[0-5])$/,''),pos,r,ageTok)?ok++:bad++;
      else bad++;
    }
  }
  if(!found){
    const src=text.replace(/\[([^\]]+)\]\([^)]*\)/g,'$1');
    const L=src.split('\n').map(x=>x.trim()).filter(Boolean);
    const POS_TOK=/^(?:GK|ST|DM|WB[LR]|AM[LCR]|M[LCR]|D[LCR])$/i;
    const isPosOnly=l=>{const t=l.split(/[\s,\/]+/).filter(Boolean);return t.length>0&&t.every(x=>POS_TOK.test(x))};
    const isRating=l=>/^(\d{2})(?:[\s\/\-|]*(\d{2}))?$/.test(l);
    const isAge=l=>/^(1[5-9]|[2-3]\d|4[0-5])$/.test(l);
    const POS_PRE=/^((?:(?:GK|ST|DM|WB[LR]|AM[LCR]|M[LCR]|D[LCR])(?:[\s,\/]+|(?=\p{Lu}\p{Ll})))+)(.+)$/u;
    const findRatingBack=start=>{
      let k=start,steps=0;
      while(k>=0&&steps<4){
        const rm=L[k].match(/^(\d{2})(?:[\s\/\-|]*(\d{2}))?$/);
        if(rm)return +rm[1];
        if(isPosOnly(L[k])||POS_PRE.test(L[k]))break;
        k--;steps++;
      }
      return 0;
    };
    const usedLines=new Set();
    L.forEach((l,i)=>{
      if(i<1||usedLines.has(i))return;
      const q=l.match(POS_PRE);
      if(q&&positions(q[1]).length){
        let rest=q[2].trim();
        if(!isRating(rest)&&!isAge(rest)&&!/^[€£$]/.test(rest)){
          let ageTok;
          const ta=rest.match(/^(.*?)[\s,\t]+(1[5-9]|[2-3]\d|4[0-5])$/);
          if(ta){rest=ta[1].trim();ageTok=ta[2]}
          else if(i+1<L.length&&isAge(L[i+1])){ageTok=L[i+1];usedLines.add(i+1)}
          const r=findRatingBack(i-2);
          found=true;
          if(toPool||/^(?:unknown|free\s*agent)$/i.test(rest)){
            if(toPool)addPool(L[i-1],positions(q[1]),r,season,ageTok)?ok++:bad++;
          }else put(L[i-1],rest,positions(q[1]),r,ageTok)?ok++:bad++;
          return;
        }
      }
      if(isPosOnly(l)){
        const r=findRatingBack(i-2);
        if(toPool){
          let ageTok;
          for(let a=1;a<=2&&i+a<L.length;a++){
            if(isAge(L[i+a])){ageTok=L[i+a];usedLines.add(i+a);break}
            if(!/^(?:unknown|free\s*agent)$/i.test(L[i+a]))break;
          }
          found=true;
          addPool(L[i-1],positions(l),r,season,ageTok)?ok++:bad++;
        }else if(i+1<L.length&&!isRating(L[i+1])&&!isPosOnly(L[i+1])&&!isAge(L[i+1])&&!/^[€£$]/.test(L[i+1])){
          let team=L[i+1],ageTok;
          usedLines.add(i+1);
          const ta=team.match(/^(.*?)[\s,\t]+(1[5-9]|[2-3]\d|4[0-5])$/);
          if(ta){team=ta[1].trim();ageTok=ta[2]}
          else if(i+2<L.length&&isAge(L[i+2])){ageTok=L[i+2];usedLines.add(i+2)}
          found=true;
          if(!/^(?:unknown|free\s*agent)$/i.test(team))put(L[i-1],team,positions(l),r,ageTok)?ok++:bad++;
        }
      }
    });
  }
  const splitRow=line=>{
    if(!/["']/.test(line))return line.split(/[,;\t|]/).map(x=>x.trim());
    const out=[];let cur='',q=null;
    for(const ch of line){
      if(q){if(ch===q)q=null;else cur+=ch}
      else if(ch==='"'||ch==="'")q=ch;
      else if(/[,;\t|]/.test(ch)){out.push(cur.trim());cur=''}
      else cur+=ch;
    }
    out.push(cur.trim());
    return out;
  };
  if(!found)for(const line of text.split('\n')){
    if(!line.trim())continue;
    const t=line.trim().split('\t').map(x=>x.trim());
    if(t.length===6&&/^\d{1,2}$/.test(t[3])&&/^\d{1,3}$/.test(t[5])){
      const r=Math.max(1,Math.min(99,Math.round(+t[5]/2)));
      put(t[0],t[2],positions(t[4]),r)?ok++:bad++;continue;
    }
    const c=splitRow(line);
    if(/^(name|player)$/i.test(c[0])&&/^(team|club|pos|positions|age)/i.test(c[1]||''))continue;
    if(c.length===2&&/^(1[5-9]|[2-3]\d|4[0-5])$/.test(c[1])){
      ageOnly_.push({n:c[0],age:+c[1],s:season});continue;
    }
    if(c.length===3&&!toPool&&/^(1[5-9]|[2-3]\d|4[0-5])$/.test(c[2])&&!positions(c[1]).length){
      ageOnly_.push({n:c[0],t:cleanTeam(c[1]),age:+c[2],s:season});continue;
    }
    if(toPool){
      if(c.length===3){addPool(c[0],positions(c[1]),c[2],season)?ok++:bad++;continue}
      if(c.length===4){
        if(positions(c[1]).length&&/^\d{1,2}$/.test(c[2]))addPool(c[0],positions(c[1]),c[2],season,c[3])?ok++:bad++;
        else addPool(c[0],positions(c[2]),c[3],season)?ok++:bad++;
        continue;
      }
      if(c.length===5){addPool(c[0],positions(c[2]),c[3],season,c[4])?ok++:bad++;continue}
      if(c.length>5){
        const hasAge=/^(1[5-9]|[2-3]\d|4[0-5])$/.test(c[c.length-1])&&/^\d{1,2}$/.test(c[c.length-2]);
        const rIdx=hasAge?c.length-2:c.length-1;
        const p1=positions(c.slice(1,rIdx).join(',')),p2=positions(c.slice(2,rIdx).join(','));
        const pos=p1.length>=p2.length?p1:p2;
        addPool(c[0],pos,c[rIdx],season,hasAge?c[c.length-1]:undefined)?ok++:bad++;continue;
      }
    }else{
      if(c.length===4){put(c[0],c[1],positions(c[2]),c[3])?ok++:bad++;continue}
      if(c.length===5){put(c[0],c[1],positions(c[2]),c[3],c[4])?ok++:bad++;continue}
      if(c.length>5){
        const hasAge=/^(1[5-9]|[2-3]\d|4[0-5])$/.test(c[c.length-1])&&/^\d{1,2}$/.test(c[c.length-2]);
        const rIdx=hasAge?c.length-2:c.length-1;
        put(c[0],c[1],positions(c.slice(2,rIdx).join(',')),c[rIdx],hasAge?c[c.length-1]:undefined)?ok++:bad++;continue;
      }
    }
    bad++;
  }
  return[ok,bad];
}
/* keep links when copying straight from the website */
$('paste').addEventListener('paste',e=>{
  const h=e.clipboardData.getData('text/html');
  if(!h||!h.includes('/players/'))return;
  e.preventDefault();
  const walk=n=>{
    if(n.nodeType===3)return n.textContent;
    const inner=[...n.childNodes].map(walk).join('');
    if(n.nodeName==='A'&&n.getAttribute('href'))return ` [${inner.replace(/\s+/g,' ').trim()}](${n.getAttribute('href')}) `;
    if(/^(TD|TH|SPAN)$/.test(n.nodeName))return ' '+inner+' ';
    return /^(LI|DIV|P|TR|UL|OL|TABLE|SECTION|ARTICLE|BR)$/.test(n.nodeName)?'\n'+inner+'\n':inner;
  };
  $('paste').setRangeText(walk(new DOMParser().parseFromString(h,'text/html').body).replace(/[ \t]+\n/g,'\n').replace(/\n[ \t]+/g,'\n').replace(/[ \t]{2,}/g,' ').replace(/\n{2,}/g,'\n').trim()+'\n',$('paste').selectionStart,$('paste').selectionEnd,'end');
});
