/* ===== Multi-season Transfer Window, Aging, Prizes, Sponsorships, Crisis & AI Transfers ===== */
function posGroup(posList){
  const p0=(Array.isArray(posList)?posList[0]:posList)||'MC';
  if(p0==='GK')return{grp:'GK',peak:30,decline:34,steep:38,retire:38};
  if(p0==='DC')return{grp:'CB',peak:28,decline:30,steep:33,retire:36};
  if(p0==='ST')return{grp:'ST',peak:28,decline:29,steep:32,retire:35};
  if(['ML','MR','AML','AMR','AMC'].includes(p0))return{grp:'WING',peak:26,decline:28,steep:31,retire:35};
  return{grp:'FB_CM',peak:25,decline:28,steep:32,retire:35};
}

function trophyValueMult(pRef){
  if(!pRef||typeof L==='undefined'||!L||!L.career)return 1;
  const uid=typeof pRef==='string'?pRef:(pRef._uid||pRef.n);
  const c=L.career[uid];if(!c)return 1;
  let b=0;
  if(c.trophies)b+=Math.min(0.24,(c.trophies.sl||0)*0.04)+Math.min(0.15,(c.trophies.cup||0)*0.025);
  let pa=0;
  if(c.awards)for(const a of c.awards){
    const lb=a.label||'';
    if(lb.includes('Player of the Year'))pa+=0.18;
    else if(lb.includes('Goalkeeper of the Year'))pa+=0.15;
    else if(lb.includes('League Top Scorer')||lb.includes('League Top Assister'))pa+=0.10;
    else if(lb.includes('Cup Top Scorer'))pa+=0.06;
    else if(lb.includes('Team of the Season'))pa+=0.03;
  }
  b+=Math.min(0.60,pa);
  return Math.min(2.0,+(1+b).toFixed(3));
}

const debtInterest=rep=>+(0.23-clamp(Math.round(rep||5),1,10)*0.018).toFixed(3);
const maxDebtOf=rep=>+(4+Math.pow(clamp(Math.round(rep||5),1,10),1.75)*1.45).toFixed(1);
const calcBankruptcyDeduction=(debt,rep)=>{const mx=maxDebtOf(rep);return debt>mx?(6+Math.floor((debt-mx)/1.5)):0};
const playerPrice=(r,age=25,posList=['MC'],pRef=null)=>{
  const base=1.0*Math.pow(1.122,Math.max(0,r-45));
  const peak=posGroup(posList).peak;
  const mult=Math.max(0.35,Math.min(1.55,Math.pow(1.075,peak-(age||25))));
  return Math.max(0.6,+(base*mult*trophyValueMult(pRef)).toFixed(1));
};
const fmtM=v=>'€'+Number(v||0).toFixed(1)+'M';
function agePlayerOneYear(p,defMins=null){
  const g=posGroup(p.p);
  p.age=(p.age||25)+1;
  const st=typeof L!=='undefined'&&L&&L.career&&L.career[p._uid||p.n]&&L.career[p._uid||p.n].seasons[L.year||1];
  const avgForm=(st&&st.formCnt>0)?(st.formSum/st.formCnt):(p.form||0);
  const sDelta=(st&&st.apps>=4)?((st.ptsSum/st.apps)-5.0)*1.05:0;
  const fm=Math.max(-5,Math.min(5,avgForm*0.65+sDelta));
  const mins=st?(st.mins||0):(defMins!==null?defMins:900);
  const playMult=mins<270?0.25:mins<900?0.62:mins<1800?0.90:1.08;
  const age=p.age,oldR=p.r,midBonus=(oldR>=45&&oldR<=78)?1:0;
  let d=0;
  if(age<=21){
    if(mins<270){
      d=fm>=1.5&&Math.random()<0.45?1:(fm<=-2.0&&Math.random()<0.30?-1:0);
    }else if(fm<=-2.5){
      d=Math.random()<0.20?1:0;
    }else if(fm<=-1){
      d=Math.random()<0.70*playMult?1:0;
    }else{
      d=(oldR<=74&&Math.random()<0.82*playMult)?1:0;
      if(Math.random()<(0.38+Math.max(0,fm)*0.11)*playMult)d++;
      if(fm>=1.4&&mins>=900&&Math.random()<(0.28+(fm-1.4)*0.14)*playMult)d++;
      if(fm>=3.0&&mins>=1500&&midBonus&&Math.random()<0.30)d++;
      if(st&&st.mins>=1200&&(st.ptsSum/Math.max(1,st.apps))>=6.4&&Math.random()<0.22)d++;
    }
  }else if(age<=g.peak){
    if(mins<270){
      d=fm>=2.0&&Math.random()<0.22?1:(fm<=-1.5&&Math.random()<0.35?-1:0);
    }else if(fm<=-2.5){
      d=Math.random()<0.48?-1:0;
    }else if(fm<=-1){
      d=Math.random()<0.12*playMult?1:(Math.random()<0.18?-1:0);
    }else{
      const upC=(0.38+(midBonus?0.15:0)+Math.max(0,fm)*0.10)*playMult;
      if(Math.random()<upC)d=1;
      if((fm>=2.0||(age<=24&&fm>=1.2))&&mins>=900&&Math.random()<(0.26+Math.max(0,fm-1.2)*0.13)*playMult)d++;
      if(fm>=3.4&&mins>=1500&&midBonus&&Math.random()<0.22)d++;
    }
  }else if(age<g.decline){
    if(fm>=2.0&&mins>=900&&oldR<84&&Math.random()<(0.28+(fm-2.0)*0.15))d=1;
    else if(fm>=3.6&&mins>=1500&&oldR<=78&&Math.random()<0.22)d=2;
    else if((fm<=-1.8||(mins<270&&Math.random()<0.35))&&Math.random()<(0.42+Math.max(0,Math.abs(fm+1.8)*0.16)))d=-(fm<=-3.3&&oldR>=60?2:1);
  }else if(age<g.steep){
    const baseDrop=g.grp==='GK'?0.58:g.grp==='CB'?0.68:0.80;
    if(fm>=2.4&&mins>=1200&&Math.random()<0.28)d=0;
    else{
      if(Math.random()<baseDrop)d=-1;
      if((oldR>=62||fm<-1||mins<360)&&Math.random()<(g.grp==='GK'?0.24:0.44)+(fm<0?Math.abs(fm)*0.08:0))d--;
    }
  }else{
    const yrs=age-g.steep;
    d=g.grp==='GK'?-1:-2;
    if(Math.random()<Math.min(0.92,0.42+yrs*0.18+(oldR>=65?0.18:0)))d--;
    if(yrs>=2&&oldR>=60&&Math.random()<Math.min(0.75,0.25+yrs*0.15))d--;
    if(fm>=2.6&&mins>=1200&&d<-1)d++;
  }
  p.r=Math.max(25,Math.min(95,p.r+d));
  let ret=false;
  if(age>=g.retire){
    const y=age-g.retire;
    const rc=Math.min(0.95,0.10+y*0.16);
    if(age>=(g.grp==='GK'?43:41)||Math.random()<rc)ret=true;
  }else if(age>=34&&p.r<=40&&Math.random()<0.4)ret=true;
  if(p.r!==oldR&&typeof getPlayerAttrs==='function'){
    if(p.attrMode==='weighted'&&p.w)p.attrs=applyBiasWeights(p.r,p.p,p.n,p.w);
    else if(p.attrMode==='manual'&&p.attrs)p.attrs=calibrateAttrsToOvr({...p.attrs},blendedWeights(p.p),p.r,null);
    else if(p.fmLinked&&!p.w&&p.attrs)p.attrs=calibrateAttrsToOvr({...p.attrs},blendedWeights(p.p),p.r,fmLockedFor(p.p,typeof getFmProfile==='function'?getFmProfile(p):null));
  }
  return{retired:ret,oldR,newR:p.r,delta:p.r-oldR};
}
function nextSeasonStr(s){
  const m=String(s||'').match(/^(\d{4})\/(\d{2})$/);
  if(m){const y=+m[1]+1;return`${y}/${String((y+1)%100).padStart(2,'0')}`}
  return s+' +1';
}
function getClubEval(club){
  if(club._ev&&club._evVer===(club._ver||0))return club._ev;
  const b=best(club.squad),sl=parse(b.form),need={},have={};
  for(const x of sl)need[x.pos]=(need[x.pos]||0)+1;
  for(const pos of Object.keys(need))have[pos]=club.squad.filter(p=>p.p.includes(pos)).length;
  const xiNames=new Set(b.xi.map(x=>x.n));
  club._ev={b,sl,need,have,xiNames};
  club._evVer=club._ver||0;
  return club._ev;
}
const TR_FIRST=["Ahmet", "Mehmet", "Mustafa", "Ali", "Hüseyin", "Hasan", "İbrahim", "İsmail", "Yusuf", "Ömer", "Osman", "Murat", "Emre", "Burak", "Kerem", "Arda", "Kaan", "Efe", "Can", "Enes", "Furkan", "Yiğit", "Mert", "Batuhan", "Berke", "Barış", "Onur", "Oğuz", "Oğuzhan", "Orkun", "Orhan", "Okan", "Serkan", "Volkan", "Hakan", "Gökhan", "Erkan", "Tarkan", "Sinan", "Kenan", "Adem", "Adnan", "Alper", "Alperen", "Altay", "Anıl", "Atakan", "Atilla", "Aykut", "Ayhan", "Aydın", "Aziz", "Bahadır", "Baran", "Berk", "Berkay", "Berat", "Bilal", "Bora", "Buğra", "Bülent", "Bünyamin", "Caner", "Celil", "Cem", "Cemal", "Cengiz", "Cenk", "Ceyhun", "Cihan", "Çağlar", "Çağrı", "Çağatay", "Çetin", "Deniz", "Devrim", "Doğan", "Doğukan", "Doruk", "Dorukhan", "Ege", "Egemen", "Ekrem", "Elvan", "Emin", "Emir", "Emirhan", "Emrah", "Ender", "Engin", "Ensar", "Eray", "Erdal", "Erdem", "Erdi", "Erdoğan", "Eren", "Erhan", "Erman", "Erol", "Ersan", "Ersin", "Ertuğrul", "Evren", "Eyüp", "Fatih", "Ferdi", "Ferhat", "Fırat", "Göktuğ", "Görkem", "Güven", "Halil", "Haluk", "Hamza", "Harun", "Haydar", "Hidayet", "İlhan", "İlkay", "İlker", "İlyas", "İrfan", "İsa", "İzzet", "Kadir", "Kağan", "Kamil", "Kartal", "Kazım", "Kemal", "Koray", "Korkut", "Kubilay", "Kuzey", "Levent", "Mahmut", "Melih", "Metehan", "Metin", "Miraç", "Muhammed", "Muharrem", "Mücahit", "Necip", "Nihat", "Nuri", "Oğulcan", "Oktay", "Olcay", "Onuralp", "Ozan", "Önder", "Özgür", "Poyraz", "Ramazan", "Recep", "Rıdvan", "Rıza", "Sabri", "Salih", "Samet", "Savaş", "Sefa", "Selçuk", "Selim", "Semih", "Serdar", "Serhat", "Soner", "Şahin", "Taha", "Talha", "Taner", "Tarık", "Tayfun", "Tayfur", "Taylan", "Tolga", "Tugay", "Ahmet Efe", "Ali Kemal", "Arda Deniz", "Barış Alper", "Batuhan Efe", "Berke Can", "Burak Can", "Efe Can", "Emre Can", "Enes Malik", "Furkan Emre", "Halil İbrahim", "İrfan Can", "Kaan Efe", "Kerem Can", "Mehmet Ali", "Muhammed Emin", "Mustafa Kemal", "Ömer Faruk", "Yusuf Emre"];
const TR_LAST=["Yılmaz", "Kaya", "Demir", "Çelik", "Şahin", "Yıldız", "Yıldırım", "Öztürk", "Aydın", "Özdemir", "Arslan", "Doğan", "Kılıç", "Aslan", "Çetin", "Kara", "Koç", "Kurt", "Özkan", "Şimşek", "Polat", "Korkmaz", "Çakır", "Erdoğan", "Yavuz", "Can", "Acar", "Şen", "Aksoy", "Güneş", "Bozkurt", "Bulut", "Keskin", "Ünal", "Turan", "Gül", "Avcı", "Işık", "Karahan", "Kaplan", "Sarı", "Tekin", "Taş", "Taşkın", "Aktaş", "Uçar", "Ateş", "Köse", "Baş", "Güler", "Tunç", "Erdem", "Bilgin", "Bayrak", "Bayraktar", "Karaca", "Karataş", "Yüksel", "Soylu", "Coşkun", "Toprak", "Topal", "Altın", "Altıntaş", "Altun", "Akın", "Akyüz", "Akbaş", "Akbulut", "Akçay", "Akdoğan", "Akgün", "Akman", "Alkan", "Albayrak", "Altay", "Arı", "Arıkan", "Atalay", "Ataman", "Ay", "Ayaz", "Aydemir", "Ayhan", "Babacan", "Bağcı", "Bakır", "Bal", "Balcı", "Baltacı", "Baran", "Başar", "Başaran", "Başkan", "Bayar", "Bayram", "Bektaş", "Bilgiç", "Bingöl", "Boz", "Bozdağ", "Bölükbaşı", "Budak", "Bülbül", "Ceylan", "Cihan", "Çakmak", "Çalışkan", "Çam", "Çanak", "Çavuşoğlu", "Çelen", "Çelebi", "Çiftçi", "Çolak", "Çöpür", "Dağ", "Dalkılıç", "Demirci", "Demirel", "Demirtaş", "Deniz", "Dervişoğlu", "Dikmen", "Dinç", "Dinçer", "Duman", "Dündar", "Durmaz", "Durmuş", "Dursun", "Efe", "Ekinci", "Ekşi", "Elmas", "Ercan", "Ergin", "Ergün", "Erkan", "Eroğlu", "Ersoy", "Ertaş", "Ertürk", "Esen", "Fidan", "Fırat", "Genç", "Gezer", "Göçmen", "Gök", "Gökçe", "Gökçen", "Gönül", "Gündoğan", "Gündüz", "Güner", "Güngör", "Gür", "Gürbüz", "Gürsoy", "Güven", "Güzel", "Hacıoğlu", "Harmancı", "İlhan", "İnan", "İnce", "Kabadayı", "Kahraman", "Kalaycı", "Kalkan", "Karabulut", "Karadağ", "Karademir", "Karaduman", "Karagöz", "Karakaya", "Karakaş", "Karakoç", "Karamanoğlu", "Karasu", "Kavak", "Kavukçu", "Kayalı", "Kaymak", "Keleş", "Kılıçarslan", "Kır", "Kıvrak", "Kızıl", "Kızıldağ", "Kocaman", "Konuk", "Koyuncu", "Kula", "Kutlu", "Küçük", "Mert", "Mutlu", "Ocak"];
const MID_INIT='ABCDEFGHJKLMNOPRSTVYZ';
function addMiddleInitial(name,usedSet){
  const parts=String(name||'').trim().split(/\s+/);
  const letters=[...MID_INIT].sort(()=>Math.random()-0.5);
  const has=c=>usedSet&&(usedSet.has(c)||usedSet.has(c.toLocaleLowerCase('tr')));
  for(const ch of letters){
    const cand=parts.length>=2?(parts.slice(0,-1).join(' ')+' '+ch+'. '+parts[parts.length-1]):(parts[0]+' '+ch+'.');
    if(!has(cand)){if(usedSet){usedSet.add(cand);usedSet.add(cand.toLocaleLowerCase('tr'))}return cand}
  }
  let k=1;
  while(true){
    const ch=MID_INIT[Math.floor(Math.random()*MID_INIT.length)]+(k++);
    const cand=parts.length>=2?(parts.slice(0,-1).join(' ')+' '+ch+'. '+parts[parts.length-1]):(parts[0]+' '+ch+'.');
    if(!has(cand)){if(usedSet){usedSet.add(cand);usedSet.add(cand.toLocaleLowerCase('tr'))}return cand}
  }
}
function genTurkishName(used){for(let k=0;k<200;k++){const nm=TR_FIRST[Math.floor(Math.random()*TR_FIRST.length)]+' '+TR_LAST[Math.floor(Math.random()*TR_LAST.length)];if(!used||(!used.has(nm)&&!used.has(nm.toLocaleLowerCase('tr')))){if(used){used.add(nm);used.add(nm.toLocaleLowerCase('tr'))}return nm}}return addMiddleInitial(TR_FIRST[Math.floor(Math.random()*TR_FIRST.length)]+' '+TR_LAST[Math.floor(Math.random()*TR_LAST.length)],used)}

const FOREIGN_POOLS=[
  {f:['Tiago','Diogo','Rafael','Gonçalo','João','Pedro','Bruno','André','Mateus','Gabriel','Lucas','Vinícius','Rodrigo','Henrique','Gustavo','Bernardo','Guilherme','Eduardo','Felipe','Cauã'],
   l:['Ferreira','Silva','Santos','Oliveira','Costa','Pereira','Ribeiro','Martins','Carvalho','Almeida','Sousa','Rodrigues','Mendes','Barbosa','Teixeira','Cardoso','Monteiro','Araújo','Rocha','Vieira']},
  {f:['Mateo','Julián','Enzo','Lautaro','Thiago','Alejandro','Álvaro','Pablo','Adrián','Javier','Carlos','Nicolás','Franco','Facundo','Agustín','Diego','Marcos','Tomás','Gonzalo','Sergio'],
   l:['Fernández','López','Martínez','Gómez','Rodríguez','Díaz','Sánchez','Álvarez','Romero','Torres','Navarro','Domínguez','Morales','Herrera','Castro','Vargas','Medina','Ruiz','Serrano','Molina']},
  {f:['Lukas','Jonas','Leon','Felix','Julian','Florian','Maximilian','Tobias','Niklas','Timo','Kai','Jan','Yannick','Marcel','Fabian','Philipp','Moritz','Luca','Bastian','Kevin'],
   l:['Müller','Weber','Meyer','Wagner','Becker','Hoffmann','Schäfer','Koch','Bauer','Richter','Klein','Wolf','Schröder','Neumann','Braun','Zimmermann','Krüger','Hofmann','Hartmann','Brandt']},
  {f:['Kylian','Antoine','Théo','Hugo','Romain','Maxime','Clément','Alexandre','Adrien','Moussa','Ibrahim','Mamadou','Sékou','Amadou','Ousmane','Abdoulaye','Ismaël','Cheick','Boubakary','Yanis'],
   l:['Bernard','Thomas','Petit','Robert','Moreau','Laurent','Simon','Michel','Lefèvre','Roux','Fournier','Girard','Mercier','Diallo','Traoré','Konaté','Camara','Touré','Coulibaly','Sangaré']},
  {f:['Lorenzo','Matteo','Federico','Riccardo','Alessandro','Davide','Marco','Andrea','Simone','Nicolò','Giacomo','Tommaso','Edoardo','Filippo','Michele','Gabriele','Stefano','Francesco','Pietro','Gianluca'],
   l:['Rossi','Russo','Ferrari','Esposito','Bianchi','Romano','Colombo','Ricci','Marino','Greco','Conti','Gallo','Fontana','Moretti','Lombardo','Barbieri','Pellegrini','Mancini','Cattaneo','De Luca']},
  {f:['Daan','Sem','Bram','Luuk','Jesse','Milan','Lars','Thijs','Sven','Niels','Jasper','Joost','Wouter','Jordy','Stijn','Teun','Ruben','Quinten','Tijmen','Koen'],
   l:['De Jong','Jansen','De Vries','Van Dijk','Bakker','Visser','Smit','Meijer','Mulder','De Boer','Bos','Vos','Peters','Hendriks','Van Leeuwen','Dekker','Brouwer','Vermeer','Vermeulen','Peeters']},
  {f:['Callum','Declan','Liam','Kieran','Connor','Ryan','Reece','Mason','Owen','Harvey','Elliot','Harry','Oliver','Jack','Nathan','Jamie','Aidan','Dylan','Morgan','Lewis'],
   l:['Taylor','Wilson','Davies','Evans','Roberts','Walker','Wright','Robinson','Thompson','Hughes','Edwards','Green','Hall','Wood','Clarke','Cooper','Bennett','Ward','Gallagher','Byrne']},
  {f:['Luka','Marko','Nikola','Stefan','Ivan','Filip','Josip','Dominik','Matej','Patrik','Kasper','Emil','Viktor','Rasmus','Mikkel','Erik','Anders','Jakub','Piotr','Kristoffer'],
   l:['Kovačević','Petrović','Horvat','Babić','Novak','Kovač','Janković','Popović','Zieliński','Kowalski','Wiśniewski','Eriksen','Lindqvist','Bergström','Holm','Nielsen','Andersen','Sørensen','Larsen','Olsen']}
];
const FOREIGN_POS={
  GK:[['GK']],
  DEF:[['DC'],['DC','DM'],['DL'],['DL','WBL'],['DR'],['DR','WBR'],['DL','DC'],['DR','DC']],
  MID:[['DM'],['DM','MC'],['MC'],['MC','AMC'],['ML','AML'],['MR','AMR'],['DM','MC','AMC']],
  ATT:[['ST'],['AML'],['AMR'],['AML','AMR'],['AMC'],['AMC','ST'],['AML','ST'],['AMR','ST']]
};
function genForeignName(used){
  for(let k=0;k<300;k++){
    const reg=FOREIGN_POOLS[Math.floor(Math.random()*FOREIGN_POOLS.length)];
    const nm=reg.f[Math.floor(Math.random()*reg.f.length)]+' '+reg.l[Math.floor(Math.random()*reg.l.length)];
    if(!used||(!used.has(nm)&&!used.has(nm.toLocaleLowerCase('tr')))){if(used){used.add(nm);used.add(nm.toLocaleLowerCase('tr'))}return nm}
  }
  const reg=FOREIGN_POOLS[Math.floor(Math.random()*FOREIGN_POOLS.length)];
  return addMiddleInitial(reg.f[Math.floor(Math.random()*reg.f.length)]+' '+reg.l[Math.floor(Math.random()*reg.l.length)],used);
}

const wonderkidChance=baseAcQ=>Math.max(0.01,Math.min(0.55,0.01+Math.pow(Math.max(0,baseAcQ-42)/50,1.7)*0.55));
function cycleTrophyRaisePct(p,yr){
  if(!L||!L.career)return{pct:0,reasons:[]};
  const c=L.career[p._uid||p.n];if(!c)return{pct:0,reasons:[]};
  const startYr=p._cycleStartYear||1;
  let pct=0;const reasons=[];
  if(c.trophies&&c.trophies.list){
    let sl=0,cp=0;
    for(const tr of c.trophies.list)if(tr.year>=startYr&&tr.year<=yr){if(tr.comp==='Süper Lig')sl++;else if(tr.comp==='Turkish Cup')cp++}
    if(sl){pct+=sl*0.05;reasons.push(`${sl}× SL`)}
    if(cp){pct+=cp*0.03;reasons.push(`${cp}× Cup`)}
  }
  if(c.awards){
    for(const a of c.awards)if(a.year>=startYr&&a.year<=yr){
      const lb=a.label||'';
      if(lb.includes('Player of the Year')){pct+=0.25;reasons.push('POTY')}
      else if(lb.includes('Goalkeeper of the Year')){pct+=0.20;reasons.push('GKOTY')}
      else if(lb.includes('League Top Scorer')){pct+=0.15;reasons.push('Top Scorer')}
      else if(lb.includes('League Top Assister')){pct+=0.15;reasons.push('Top Assister')}
      else if(lb.includes('Cup Top Scorer')){pct+=0.08;reasons.push('Cup Scorer')}
      else if(lb.includes('Team of the Season')){pct+=0.05;reasons.push('TOTS')}
    }
  }
  return{pct:+Math.min(1.0,pct).toFixed(2),reasons};
}
function estClubRev(t){
  const rep=clamp(Math.round((t&&t.rep)||5),1,10),div=(t&&t.div)||1;
  const estLg=div===2?1.6:(3.0+24.0*Math.pow(clamp((rep-2)/7,0.05,1),1.65));
  const estTop5=div===2?0:(rep>=8?14:rep===7?9.5:rep===6?3.5:0);
  const estRepInc=(Math.pow(rep,1.55)*0.25)*(div===2?0.35:1);
  const estSp=clubSponsorRev(rep,div);
  const st=(t&&typeof getStadium==='function'&&L)?getStadium(L.season||leagueSeason,t.repName||t.name):{cap:8000+rep*3200,basePct:52+rep*3};
  const mdRate=div===2?0.000009:0.000020;
  const estMd=st.cap*(st.basePct/100)*(div===2?0.58:1)*17*mdRate;
  return (estLg+estTop5+estRepInc+estSp+estMd)*(t&&t.president?presRevenueMult(t.president):1);
}
function aiDecideRaise(ti,t,q,oldW,newW){
  const diff=+(newW-oldW).toFixed(2),rep=t.rep||5,ev=getClubEval(t),isXI=ev.xiNames.has(q.n);
  const avgXI=ev.b.xi.length?ev.b.xi.reduce((s,x)=>s+x.r,0)/ev.b.xi.length:60;
  const des=classicWage(q,rep,t.div||1,avgXI),estRev=estClubRev(t),postW=t.budget-diff;
  const newBill=clubWageBill(t)+managerWage(t.coach)+diff,debtInt=(t.debt||0)*debtInterest(rep),acM=acadMaintCost(t.acadLevel||50);
  const nextYearNet=postW+estRev-newBill-debtInt-acM;
  const wantsMore=t.squad.length<16||Object.keys(ev.need).some(pos=>(ev.have[pos]||0)<=ev.need[pos]);
  if(isLowerClub(t)&&((t.debt||0)>maxDebtOf(rep)*0.40||nextYearNet<3.0||newBill+acM>estRev*0.74))return false;
  if((t.debt||0)>maxDebtOf(rep)*0.75)return false;
  if(nextYearNet<(hasTrait(t,'oil_money')?0.5:2.5))return false;
  if(newBill+acM>estRev*0.86&&!isXI)return false;
  if(!isXI&&(q.age||25)>=31&&newBill>estRev*0.72)return false;
  if(hasTrait(t,'star_struck')){if(q.r<=71&&!isXI)return false;if(q.r>=76&&nextYearNet>=2)return true}
  if(hasTrait(t,'academy_focused')&&(q.age||25)>=28&&!isXI&&q.r<avgXI)return false;
  if(hasTrait(t,'impatient')&&(q._lastDelta||0)<0&&!isXI)return false;
  if(hasTrait(t,'oil_money'))return postW>=-4&&nextYearNet>=0.5;
  if(hasTrait(t,'big_spender'))return postW>=0&&nextYearNet>=2;
  if(postW<0&&(wantsMore||!isXI||newW>des*1.35))return false;
  if(wantsMore&&postW<5&&!isXI)return false;
  if(!isXI&&newW>des*1.25&&postW<8)return false;
  return true;
}
function genD3PromotedClub(name,nextS,d2AvgXI,d2AvgCoach,usedNames,usedPresN){
  const formPool=['4-3-3','4-2-3-1','4-4-2','4-1-4-1'],fm=formPool[Math.floor(Math.random()*formPool.length)];
  const sl=parse(fm),baseOvr=clamp(Math.round(d2AvgXI-4+(Math.random()*3-1.5)),38,68);
  const sq=[];
  sl.forEach(s=>{
    const r=clamp(baseOvr+Math.floor(Math.random()*7)-3,35,74),age=19+Math.floor(Math.random()*11);
    sq.push({n:genTurkishName(usedNames),_uid:nextUid(),p:[s.pos],r,age,s:nextS,form:0,yc:0,sus:0,cupYc:0,cupSus:0,inj:0,fatigue:0,strain:0,raiseTimer:Math.random()<0.5?0:1,_cycleStartYear:(L.year||1)+1,wageBase:0});
  });
  for(const extraPos of['GK','DC','MC','AML','ST']){
    const r=clamp(baseOvr-3+Math.floor(Math.random()*6)-2,33,70),age=18+Math.floor(Math.random()*10);
    sq.push({n:genTurkishName(usedNames),_uid:nextUid(),p:[extraPos],r,age,s:nextS,form:0,yc:0,sus:0,cupYc:0,cupSus:0,inj:0,fatigue:0,strain:0,raiseTimer:0,_cycleStartYear:(L.year||1)+1,wageBase:0});
  }
  const b=best(sq);
  const savedPres=(PRESIDENTS&&PRESIDENTS[nextS])||{};
  const sp=savedPres[name]||Object.entries(savedPres).find(([k])=>clubMatchKey(k)===clubMatchKey(name))?.[1]||null;
  const _aRec=L.l3Archive&&L.l3Archive[clubMatchKey(name)];
  const pres=(_aRec&&_aRec.president)?_aRec.president:(sp?mkPresObj(sp):genPresident(name,2,usedPresN));usedPresN.add(pres.n);
  const cR=clamp(Math.round(d2AvgCoach-4+Math.random()*5),40,72);
  const coach=(_aRec&&_aRec.coach)?_aRec.coach:mkMgrObj({n:genTurkishName(usedNames),r:cR,age:36+Math.floor(Math.random()*20)});
  const _arch=L.l3Archive&&L.l3Archive[clubMatchKey(name)];
  if(_arch)delete L.l3Archive[clubMatchKey(name)];
  const club={name,repName:name,div:2,rep:2,repProg:_arch?_arch.repProg:{slWins:0,cupWins:0,dryStreak:0,lowHalf:0},d2RepProg:_arch?_arch.d2RepProg:{playoffs:0,top2:0},pastPresidents:_arch?_arch.pastPresidents:[],wageCutHist:_arch?_arch.wageCutHist:[],promotedFromD3:{year:(L.year||1)+1,season:nextS,returning:!!_arch},repHistory:_arch?[..._arch.repHistory,{year:L.year||1,season:L.season||leagueSeason,div:3,pos:1,nTeams:0,W:0,D:0,L:0,GF:0,GA:0,Pts:0,cupStage:'-',rep:2,outcome:'Promoted from 3rd League',notes:['Returned to 2nd League']}]:[{year:L.year||1,season:L.season||leagueSeason,div:3,pos:1,nTeams:0,W:0,D:0,L:0,GF:0,GA:0,Pts:0,cupStage:'—',rep:2,outcome:'⬆️ Promoted from 3rd League',notes:['Promoted to 2nd League']}],promotedFromD3:{year:(L.year||1)+1,season:nextS},pastPresidents:[],president:pres,stadium:(STADIUMS[nextS]&&STADIUMS[nextS][name])?getStadium(nextS,name):((L.baseSeason&&STADIUMS[L.baseSeason]&&STADIUMS[L.baseSeason][name])?getStadium(L.baseSeason,name):getStadium(nextS,name)),budget:+(3.5+Math.random()*1.5).toFixed(1),debt:0,pointDeduction:0,matchdayRev:0,acadLevel:40,acadHist:[40],_acadMaintPaid:false,_acadUpgrades:0,momentum:0,squad:sq,xi:b.xi,form:b.form,coach,_justPromotedD3:true};
  club.squad.forEach(p=>ensureCareer(p,name));
  return club;
}
