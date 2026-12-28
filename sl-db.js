const emb=(typeof window!=='undefined'&&window.SL_DEFAULTS)?window.SL_DEFAULTS:null;if(emb)Object.assign(SEED,emb);
const hasServer=location.protocol.startsWith('http');
let db=JSON.parse(JSON.stringify(SEED));
if(!hasServer)try{const s=JSON.parse(localStorage.getItem('sl380'));if(s&&s.players)db=s}catch(e){}
const cleanTeam=t=>{let s=String(t||'').trim();s=s.replace(/^(?:on\s+loan(?:\s+from)?|from\s+loaned(?:\s+from)?|loaned(?:\s+from)?|loan|k[iİı]ral[iİı]k)(?:\s*[:\-]\s*|\s+)/iu,'');s=s.replace(/(?:(?:['’](?:dan|den|tan|ten))?\s+|[\s,\-/]*[\(\[]\s*|[\s,\-/]+)(?:on\s+loan|from\s+loaned|loaned|loan|k[iİı]ral[iİı]k)\s*[\)\]]?$/iu,'');s=s.replace(/\s{2,}/g,' ').trim();return /^(?:on\s+loan|from\s+loaned|loaned|loan|k[iİı]ral[iİı]k)$/iu.test(s)?'':s};
const SEASON_TEMPLATES=[];for(let y=2026;y>=2000;y--)SEASON_TEMPLATES.push(`${y}/${String((y+1)%100).padStart(2,'0')}`);
const cleanSeason=s=>{s=String(s||'').trim();let m=s.match(/^(\d{4})\s*[-–\/]\s*(\d{2})$/);if(m)return m[1]+'/'+m[2];m=s.match(/^(\d{4})\s*[-–\/]\s*(\d{4})$/);if(m)return m[1]+'/'+m[2].slice(-2);return s||'2026/27'};
const id=p=>p.n+'|'+p.t+'|'+p.s;
const cleanAge=a=>{const n=Math.round(+a);return(n>=15&&n<=45)?n:undefined};
const DEFAULT_L3_NAMES=['Sakaryaspor','Bursaspor','Eskişehirspor','Altay','Adanaspor','Boluspor','Bandırmaspor','Manisa FK','Keçiörengücü','Ümraniyespor'];
const normalizeLeague3=raw=>{
  if(Array.isArray(raw)){const a=[...new Set(raw.map(cleanTeam).filter(Boolean))];return{'2026/27':a.length?a:[...DEFAULT_L3_NAMES]}}
  if(raw&&typeof raw==='object'){const out={};for(const k of Object.keys(raw)){const nk=cleanSeason(k),arr=Array.isArray(raw[k])?[...new Set(raw[k].map(cleanTeam).filter(Boolean))]:[];if(arr.length)out[nk]=arr}return out}
  return{'2026/27':[...DEFAULT_L3_NAMES]};
};
const getLeague3=s=>{if(!db.league3||Array.isArray(db.league3))db.league3=normalizeLeague3(db.league3);const k=cleanSeason(s||'2026/27');return db.league3[k]||(db.league3[k]=[])};
{let dirty=false;const seen=new Set(),dedup=[];for(const p of db.players){const nt=cleanTeam(p.t),ns=cleanSeason(p.s);if(nt!==p.t){p.t=nt;dirty=true}if(ns!==p.s){p.s=ns;dirty=true}const dk=p.n.toLocaleLowerCase('tr')+'|'+p.t+'|'+p.s;if(p.t&&!seen.has(dk)){seen.add(dk);dedup.push(p)}else dirty=true}if(dedup.length!==db.players.length)db.players=dedup;if(Array.isArray(db.teams)){const nt=[...new Set(db.teams.map(cleanTeam).filter(Boolean))];if(nt.length!==db.teams.length||nt.some((x,i)=>x!==db.teams[i])){db.teams=nt;dirty=true}}db.gone=(db.gone||[]).map(g=>{const a=g.split('|');return a.length===3?a[0]+'|'+cleanTeam(a[1])+'|'+cleanSeason(a[2]):g});if(Array.isArray(db.coaches))for(const c of db.coaches){const ns=c.s?cleanSeason(c.s):'';if((c.s||'')!==ns){c.s=ns;dirty=true}}if(!Array.isArray(db.transferPool))db.transferPool=Array.isArray(SEED.transferPool)?JSON.parse(JSON.stringify(SEED.transferPool)):[];
db.league3=normalizeLeague3(db.league3!==undefined?db.league3:SEED.league3);
if(!db.fmProfiles||typeof db.fmProfiles!=='object')db.fmProfiles={};
for(const p of db.players){if(p.age!==undefined){const ca=cleanAge(p.age);if(ca!==p.age){if(ca)p.age=ca;else delete p.age;dirty=true}}}
const tpSeen=new Set(),tpOut=[];for(const p of db.transferPool){if(!p||!p.n||!Array.isArray(p.p)||!p.p.length||!(+p.r>=1&&+p.r<=99))continue;const ns=cleanSeason(p.s),ca=cleanAge(p.age);if(ns!==p.s){p.s=ns;dirty=true}const k=p.n.toLocaleLowerCase('tr')+'|'+ns;if(!tpSeen.has(k)){tpSeen.add(k);tpOut.push({n:p.n.trim(),p:p.p,r:+p.r,s:ns,...(ca?{age:ca}:{})})}else dirty=true}if(tpOut.length!==db.transferPool.length){db.transferPool=tpOut;dirty=true}
const have=new Set(db.players.map(p=>p.n+'|'+p.s));for(const p of SEED.players)if(!have.has(p.n+'|'+p.s)&&!db.gone.includes(id(p))){db.players.push(p);dirty=true}if(dirty)try{localStorage.setItem('sl380',JSON.stringify(db))}catch(e){}}
let _saving=false,_saveAgain=false;
async function flushSaveToServer(){
  if(_saving){_saveAgain=true;return}
  _saving=true;
  const sb=$('srvBadge'),ls=$('lastSaved'),sn=$('saveNote');
  if(sb){sb.textContent='Saving…';sb.className='badge'}
  try{
    do{
      _saveAgain=false;
      const r=await fetch('/api/save',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(db)});
      if(!r.ok)throw new Error('HTTP '+r.status);
    }while(_saveAgain);
    const t=new Date().toLocaleTimeString();
    if(ls)ls.textContent='Saved to sl-data.js at '+t;
    if(sn)sn.textContent='Saved to sl-data.js ('+t+')';
    if(sb){sb.textContent='Auto-save ON · Saved '+t;sb.className='badge ok'}
  }catch(err){
    if(sb){sb.textContent='Server offline — save failed!';sb.className='badge'}
    if(ls)ls.textContent='Server save failed (is play.bat running?)';
  }finally{_saving=false}
}
const save=()=>{
  db.sim={...SIM};db.derbies=DERBIES;db.reputations=REPS;db.repFloor=REP_FLOOR;
  db.startBudgets=START_BUDGETS;db.presidents=PRESIDENTS;db.stadiums=STADIUMS;db.clubColors=CLUB_COLORS;db.transferPool=db.transferPool||[];db.league3=normalizeLeague3(db.league3);
  if(hasServer){flushSaveToServer();return}
  try{localStorage.setItem('sl380',JSON.stringify(db))}catch(e){}
  const ls=$('lastSaved');if(ls)ls.textContent='Last saved (browser): '+new Date().toLocaleTimeString();
};
