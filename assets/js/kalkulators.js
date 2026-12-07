/* Daudzdzīvokļu dzīvojamās ēkas atjaunošanas izmaksu kalkulators – aprēķina loģika.
   Dati (tarifi, EURIBOR, ALTUM izmaksas) – failā dati.js. */
(()=>{
// darbi: [atslēga tāmju īpatsvarā, nosaukums, noklusējumā atzīmēts, apkures ietaupījuma svars]
const WORKS=[['fasade','Fasādes siltināšana',1,.28],['cokols','Cokola siltināšana',1,.02],['jumts','Jumta atjaunošana, tai skaitā siltināšana',1,.06],['beni','Bēniņu pārseguma siltināšana',1,.06],['pagrabs','Pagraba pārseguma siltināšana',1,.05],['logi','Logu maiņa dzīvoklī',1,.11],['logik','Logu maiņa koplietošanas telpās',0,.01],['durvis','Ārdurvju maiņa koplietošanas telpās',1,.01],['vent','Ventilācijas šahtu tīrīšana',1,.03],['ventm','Mehāniskās ventilācijas ierīkošana',0,.03],['ventr','Ventilācijas ar rekuperāciju ierīkošana',0,.12],['apkure','Jaunas apkures sistēmas ierīkošana',1,.10],['apks','Apkures sistēmas sakārtošana',0,.06],['uk','Ūdensapgāde un kanalizācija',1,0],['elektro','Elektroinstalācijas koplietošanas telpām ievilkšana',1,0],['zibens','Zibensaizsardzība',1,0],['kapnu','Kāpņu telpas atjaunošana',1,0],['balkoni','Balkonu atjaunošana',0,0],['lodz','Lodžiju atjaunošana',0,0],['lifts','Lifta nomaiņa',0,0]];
const REL=[['tehn','Tehniskā dokumentācija (būvprojekts, energoaudits)',.04],['uzr','Būvuzraudzība un autoruzraudzība',.02],['pv','Projekta vadība',.02]];
// darbu komplekti salīdzinājumam: minimālais = pilnais bez šiem darbiem
const MIN_OUT=['kapnu','uk','apkure','apks','balkoni','lodz'];
// jaunie darbi bez tāmju datiem – daļa ir pieņēmums; ŪK = ūdensvads + kanalizācija
SH.uk={n:19,med:SH.udens.med+SH.kanal.med}; SH.logik={n:0,med:.01}; SH.apks={n:0,med:.055}; SH.lodz={n:0,med:SH.balkoni.med};
const ASSUMED=['ventm','logik','apks','lodz'];
const SAV_FULL=.47, VAT_HEAT=1.12, AREA_K=.935, MAXV=4;
// apkures daļa no kopējā siltuma (DME2 energoauditu mediāna apkurei, kWh/m² gadā); citām sērijām – kopējais mīnus karstais ūdens
const HEAT_SH={'103/104':126,'316/318':140,'464':111,'602':119,'Specprojekts':147,'Pirmskara':130}, DHW=45;
const g=id=>document.getElementById(id);
const fmt=(v,d=0)=>Number(v).toLocaleString('lv-LV',{minimumFractionDigits:d,maximumFractionDigits:d});
const E=v=>fmt(Math.round(v))+' €', E2=v=>fmt(v,2)+' €', EM=v=>fmt(v,2)+' €/mēn.', EM0=v=>fmt(Math.round(v))+' €/mēn.';
const num=s=>{s=String(s||'').trim().replace(/[\s €]/g,'');
  // vairāki „.” vai „,” – tie ir tūkstošu atdalītāji; pēdējais ir decimāldaļa tikai tad, ja aiz tā ir 1–2 cipari (1.500.000; 1,500,000.00; 1.500.000,50)
  if((s.match(/[.,]/g)||[]).length>1){const m=s.match(/[.,](\d{1,2})$/);s=m?s.slice(0,-m[0].length).replace(/[.,]/g,'')+'.'+m[1]:s.replace(/[.,]/g,'');}
  else s=s.replace(',','.');
  const x=parseFloat(s);return isFinite(x)?x:0};
const V=id=>num(g(id).value);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const up=x=>x>0?Math.ceil(x*100-1e-9)/100:0; // noapaļo uz augšu līdz centam
// izvēlnes
SER.forEach(s=>g('ser').add(new Option(s[1],s[0])));
EUR.forEach(e=>g('eur').add(new Option(`${e.n} – ${fmt(e.v,3)} % (${EUR_D})`,e.k)));
g('city').add(new Option('Cits siltuma piegādātājs vai ēkas katlumāja – ievadīšu tarifu no rēķina',''));
g('city').add(new Option(`Nezinu – Latvijas vidējais (${fmt(TAR_AVG,2)} €/MWh)`,'avg'));
const TS=[...TAR].map((t,i)=>[t,i]).sort((a,b)=>a[0][0].localeCompare(b[0][0],'lv'));
TS.forEach(([t,i])=>g('city').add(new Option(`${t[0]} – ${fmt(t[2],2)} €/MWh`,String(i))));
g('works').innerHTML=WORKS.map((w,i)=>`<label class="ck"><input type="checkbox" id="w${i}" ${w[2]?'checked':''}><span>${esc(w[1])}</span></label>`).join('');
// darbu komplekti (līdz 5 opcijām) ar paskaidrojumiem
const P_PART=['fasade','cokols','jumts','beni','pagrabs','logi','durvis'];
const PACKS=[
 {k:'part',n:'Daļēja atjaunošana',d:'Tikai siltināšana: fasāde, jumts, logi',keys:P_PART},
 {k:'std',n:'Standarta atjaunošana',d:'Siltināšana un apkures sistēmas sakārtošana',keys:[...P_PART,'vent','apks']},
 {k:'stdb',n:'Standarta ar balkoniem',d:'Standarta komplekts un balkonu, lodžiju atjaunošana',keys:[...P_PART,'vent','apks','balkoni','lodz']},
 {k:'full',n:'Pilna atjaunošana',d:'Visi galvenie darbi, arī inženiersistēmas un kāpņu telpas',keys:[...P_PART,'vent','apkure','uk','elektro','zibens','kapnu','logik','balkoni','lodz']},
 {k:'own',n:'Izvēlēšos pats',d:'Atzīmēšu katru darbu atsevišķi',keys:null}
];
let curPack='full';
const packNote=p=>p.keys?`<b>${esc(p.n)} ietver:</b><ul>${p.keys.map(k=>`<li>${esc(WORKS.find(w=>w[0]===k)[1])}</li>`).join('')}</ul>${p.k==='full'?'<p>Lifta nomaiņa un mehāniskā ventilācija nav iekļauta – tos var pievienot, izvēloties „Izvēlēšos pats”.</p>':''}`:'Tiks parādīts viss darbu saraksts, kurā var atzīmēt katru darbu atsevišķi.';
g('pk').innerHTML=PACKS.map(p=>`<div class="pkc"><label class="pko"><input type="radio" name="pack" value="${p.k}" ${p.k===curPack?'checked':''}><span><b>${esc(p.n)}</b><small>${esc(p.d)}</small></span></label><button type="button" class="pki" data-pop="${p.k}" aria-label="Kas ir iekļauts: ${esc(p.n)}" aria-expanded="false">ⓘ</button><div class="pop" id="pop-${p.k}" role="dialog" hidden>${packNote(p)}</div></div>`).join('');
function applyPack(k){ curPack=k; const p=PACKS.find(x=>x.k===k); g('works').hidden=k!=='own';
  if(p.keys) WORKS.forEach((w,i)=>{g('w'+i).checked=p.keys.includes(w[0]);}); }
document.querySelectorAll('input[name="pack"]').forEach(r=>r.addEventListener('change',()=>{applyPack(r.value);calc();}));
const closePops=()=>document.querySelectorAll('.pop').forEach(x=>{x.hidden=true;});
document.querySelectorAll('.pki').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();const pp=g('pop-'+b.dataset.pop), open=pp.hidden; closePops(); document.querySelectorAll('.pki').forEach(x=>x.setAttribute('aria-expanded','false')); pp.hidden=!open; b.setAttribute('aria-expanded',open);}));
document.addEventListener('click',e=>{if(!e.target.closest('.pop'))closePops();});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closePops();});
applyPack(curPack);
// ventilācijas veidi – izvēlas vienu
const VENT_IDX=WORKS.map((w,i)=>['vent','ventm','ventr'].includes(w[0])?i:-1).filter(i=>i>=0);
VENT_IDX.forEach(i=>g('w'+i).addEventListener('change',e=>{if(e.target.checked)VENT_IDX.forEach(j=>{if(j!==i)g('w'+j).checked=false;});}));
const HEAT_IDX=WORKS.map((w,i)=>['apkure','apks'].includes(w[0])?i:-1).filter(i=>i>=0);
HEAT_IDX.forEach(i=>g('w'+i).addEventListener('change',e=>{if(e.target.checked)HEAT_IDX.forEach(j=>{if(j!==i)g('w'+j).checked=false;});}));
// ietaupījuma kalibrācija: noklusējuma darbu komplekts = SAV_FULL
const kexp=Math.log(1-SAV_FULL)/Math.log(WORKS.filter(w=>w[2]).reduce((p,w)=>p*(1-w[3]),1));
// apmestās fasādes darbu īpatsvars – 17 DME3 tāmes 2025–2026 (03.12.2026); darbi, kuru tur nav, – no vispārējā īpatsvara
const SH_APM=Object.assign({},SH,{"buvl": {"n": 15, "med": 0.0514}, "fasade": {"n": 17, "med": 0.3515}, "cokols": {"n": 9, "med": 0.0457}, "jumts": {"n": 16, "med": 0.1062}, "beni": {"n": 10, "med": 0.0374}, "pagrabs": {"n": 13, "med": 0.0426}, "vent": {"n": 3, "med": 0.0247}, "apkure": {"n": 14, "med": 0.1263}, "uk": {"n": 14, "med": 0.1235}, "elektro": {"n": 7, "med": 0.0153}, "zibens": {"n": 3, "med": 0.0178}, "kapnu": {"n": 16, "med": 0.0651}, "citi": {"n": 11, "med": 0.0211}, "logi": {"n": 13, "med": 0.0993}, "durvis": {"n": 13, "med": 0.0193}});
let SHC=SH;
const sh=k=>SHC[k]?SHC[k].med:0;
const baseOf=()=>sh('buvl')+sh('citi')+WORKS.filter(w=>w[2]).reduce((s,w)=>s+sh(w[0]),0);
let baseSum=baseOf();
let costMode='works', rateMode='eur', lender='bank';
const ALTUM_FIX=1.75;
// izmaksu līmenis pēc dzīvokļu kopējās platības: lineāri pēc log(platības) starp grupu tipiskajām platībām (bez lēcieniem pie robežām)
function grpAt(A){
  const K=['p10','p25','p50','p75','p90'], gs=[ALT.groups.S,ALT.groups.M,ALT.groups.L], x=Math.log(Math.max(A,1));
  if(x<=Math.log(gs[0].a)) return gs[0];
  if(x>=Math.log(gs[2].a)) return gs[2];
  const i=x<Math.log(gs[1].a)?0:1, A0=gs[i], B=gs[i+1], t=(x-Math.log(A0.a))/(Math.log(B.a)-Math.log(A0.a)), o={n:A0.n+B.n, blend:true};
  K.forEach(k=>o[k]=A0[k]+(B[k]-A0[k])*t); return o;
}
document.querySelectorAll('[data-cm]').forEach(b=>b.addEventListener('click',()=>{costMode=b.dataset.cm;document.querySelectorAll('[data-cm]').forEach(x=>x.setAttribute('aria-pressed',x===b));g('cm-works').hidden=costMode!=='works';g('cm-total').hidden=costMode!=='total';calc();}));
document.querySelectorAll('[data-rm]').forEach(b=>b.addEventListener('click',()=>{rateMode=b.dataset.rm;document.querySelectorAll('[data-rm]').forEach(x=>x.setAttribute('aria-pressed',x===b));g('rm-eur').hidden=rateMode!=='eur';g('rm-fix').hidden=rateMode!=='fix';calc();}));
document.querySelectorAll('[data-ln]').forEach(b=>b.addEventListener('click',()=>{lender=b.dataset.ln;const a=lender==='altum';document.querySelectorAll('[data-ln]').forEach(x=>x.setAttribute('aria-pressed',x===b));
  g('ln-bank').hidden=a;g('ln-altum').hidden=!a;g('ln-hint-bank').hidden=a;g('ln-hint-altum').hidden=!a;g('sub-w').hidden=a;g('term-u').textContent=a?'gadi, līdz 20':'gadi, 10–20';
  document.querySelector(`input[name="sub"][value="${a?'0':(g('fas').value==='koka'?'2.0':'1.6')}"]`).checked=true; if(a&&V('term')>20)g('term').value='20'; calc();}));
g('city').addEventListener('change',e=>{const v=e.target.value;
  if(v==='avg'){g('tarif').value=fmt(TAR_AVG*VAT_HEAT,2); g('city-note').textContent=`Latvijas vidējais siltumenerģijas tarifs oktobrī: ${fmt(TAR_AVG,2)} €/MWh bez PVN (SPRK); ar 12 % PVN ${fmt(TAR_AVG*VAT_HEAT,2)} €/MWh. Tarifs maina tikai apkures ietaupījumu, ne aizdevuma maksājumu.`;}
  else if(v!==''){const t=TAR[+v]; g('tarif').value=fmt(t[2]*VAT_HEAT,2); g('city-note').textContent=`${t[0]}${t[1]?' ('+t[1]+')':''}: ${fmt(t[2],2)} €/MWh bez PVN, spēkā no ${t[3]}.; ar 12 % PVN ${fmt(t[2]*VAT_HEAT,2)} €/MWh. Avots: SPRK. Tarifs maina tikai apkures ietaupījumu, ne aizdevuma maksājumu.`;}
  calc();});
g('tarif').addEventListener('input',()=>{g('city').value='';});
const subAuto=t=>{const e=g('sub-auto'); e.textContent=t||''; e.hidden=!t;};
g('fas').addEventListener('change',e=>{const r=v=>document.querySelector(`input[name="sub"][value="${v}"]`); if(e.target.value==='koka'){ if(!r('2.0').checked){r('2.0').checked=true; subAuto('Fasāde ar koka karkasa paneļiem – subsīdija nomainīta uz 2,0 procentpunktiem.');} } else if(r('2.0').checked){r('1.6').checked=true; subAuto('Fasāde vairs nav ar koka karkasa paneļiem – subsīdija nomainīta uz 1,6 procentpunktiem.');} else subAuto('');});
document.querySelectorAll('input[name="sub"]').forEach(x=>x.addEventListener('change',()=>{ if(x.value==='2.0'&&x.checked&&g('w0').checked&&g('fas').value!=='koka'){ g('fas').value='koka'; subAuto('2,0 procentpunkti attiecas uz fasādi ar koka karkasa paneļiem, tāpēc fasādes veids nomainīts uz „koka karkasa paneļi”. Šādas fasādes izmaksas ir vidēji par 46 % lielākas.'); } else subAuto(''); }));
g('grace').addEventListener('change',()=>{g('graceOwn-w').hidden=g('grace').value!=='own';});

// ---- aizdevuma modelis ----
// L – aizdevums; gr – labvēlības periods (mēneši, tikai procenti); bm – būvdarbu ilgums (subsīdijas 1. izmaksa);
// s – subsīdija pp; k – subsidējamā daļa (0–1); mode: 'interest' (procentu samaksai) | 'principal' (pamatsummas dzēšanai)
const LAG=3; // pieņēmums: subsīdiju par būvdarbu periodu izmaksā aptuveni 3 mēnešus pēc būvdarbu pabeigšanas (pēc ēkas nodošanas)
function loan(L,ratePct,years,gr,bm,subPP,k,mode,lin){
  const n=Math.max(gr+12,Math.round(years*12)), i=ratePct/1200, s=subPP/1200*k, first=bm>0?bm+LAG:6;
  const pays=[], paid=[], its=[], prs=[], bal=[]; let b=L, pay=0, int=0, sub=0, acc=0, subBuild=0, A=0, linP=0;
  const setA=left=>{A=i>0?b*i/(1-Math.pow(1+i,-left)):b/left; linP=b/left;};
  for(let m=1;m<=n;m++){
    if(b<=0.005){pays.push(0);paid.push(0);its.push(0);prs.push(0);bal.push(0);continue;}
    const it=b*i; let pr=0;
    if(m>gr){ if(m===gr+1)setA(n-gr); pr=lin?linP:A-it; if(pr>b)pr=b; }
    const sm=m<=240?b*Math.min(s,i):0; /* subsīdija nevar pārsniegt aprēķinātos procentus */ sub+=sm; acc+=sm;
    int+=it; pay+=it+pr; pays.push(it+pr); its.push(it); prs.push(pr); b-=pr;
    const out=m>=first&&(m-first)%6===0;
    let po=0;
    if(out&&acc>0){ po=acc; if(m===first)subBuild=acc; if(mode==='principal'){b-=Math.min(acc,b); if(m>gr&&n-m>0)setA(n-m);} acc=0; }
    paid.push(po); bal.push(Math.max(0,b));
  }
  if(acc>0){paid[paid.length-1]+=acc;}
  // procentu samaksas variantā izmaksu ieskaita nākamo 6 mēnešu maksājumos
  const cred=pays.map(()=>0); paid.forEach((v,m)=>{if(v>0)for(let j=1;j<=6;j++){cred[Math.min(n-1,m+j)]+=v/6;}});
  // ieskaits nedrīkst pārsniegt mēneša maksājumu – atlikumu pārnes uz nākamajiem mēnešiem
  {let c=0; for(let m=0;m<n;m++){c+=cred[m]; const a=m<n-1?Math.min(c,pays[m]):c; cred[m]=a; c-=a;}}
  return {n,gr,pays,paid,cred,its,prs,bal,int,sub,subBuild,pay,first};
}
const yAvg=(o,from,to,net)=>{let s=0,c=0;for(let m=from;m<to&&m<o.pays.length;m++){s+=o.pays[m]-(net?o.cred[m]:0);c++;}return c?s/c:0;};
let last=null;
function calc(){
  const dz=V('dz'), ap=V('ap'), totIn=V('tot'), totEst=!(totIn>0), tot=totEst?ap:totIn;
  const miss=[]; if(!(dz>0))miss.push('<b>Jūsu dzīvokļa platība</b>, pēc kuras nama pārvaldnieks izraksta rēķinus'); if(!(ap>0))miss.push('<b>dzīvokļu kopējā platība</b>');
  if(ap>0&&dz>ap) miss.push('dzīvokļa platība nevar būt lielāka par dzīvokļu kopējo platību');
  if(!totEst&&ap>0&&totIn<ap) miss.push('ēkas kopējā lietderīgā platība nevar būt mazāka par dzīvokļu kopējo platību');
  g('empty').hidden=!miss.length; g('res').hidden=!!miss.length; g('mbar').hidden=!!miss.length; g('empty-list').innerHTML=miss.map(x=>`<li>${x}</li>`).join('');
  const altum=lender==='altum', LN=altum?'ALTUM remonta aizdevums':'Bankas aizdevums', e6=EUR.find(e=>e.k==='6');
  const eo=EUR.find(e=>e.k===g('eur').value), marza=V('marza'), rate=altum?ALTUM_FIX+V('vk')+e6.v:(rateMode==='fix'?V('fixr'):marza+eo.v);
  g('rate-l').textContent=altum?'Kopējā procentu likme = 1,75 % + Valsts kases likme + 6 mēn. EURIBOR':(rateMode==='fix'?'Fiksētā procentu likme':'Kopējā procentu likme = nemainīgā likmes daļa + EURIBOR');
  g('ln-note').innerHTML=altum?`Mainīgā likme. Valsts kases likme 7 gadu aizdevumam – pašlaik 1,25 %; faktisko likmi nosaka aizdevuma piešķiršanas brīdī. 6 mēnešu EURIBOR ${fmt(e6.v,3)} % (${EUR_D}).${V('vk')>0?'':' <span class="pill w">Valsts kases likme nav ievadīta – faktiskā likme būs augstāka</span>'}`:'';
  g('rate-v').textContent=`${fmt(rate,3)} %`;
  const noMarza=!altum&&rateMode==='eur'&&!(marza>0); g('marza-w').hidden=!noMarza;
  g('resPct-w').hidden=g('resIn').checked;
  const heatOn=g('heatOn').checked&&!altum; g('heat-w').hidden=!g('heatOn').checked; g('heat-h').parentElement.hidden=altum;
  g('works-hint').hidden=altum; g('own-heat').hidden=altum; g('grace-altum').hidden=!altum; g('fee-bank').hidden=altum; g('fee-altum').hidden=!altum;
  g('ovl-cost-alt').hidden=!altum; g('ovl-sub').hidden=altum;
  document.querySelectorAll('.notinc .nb').forEach(x=>x.hidden=altum); document.querySelectorAll('.notinc .na').forEach(x=>x.hidden=!altum);
  g('main-h').textContent=altum?'Aprēķins':'Aprēķins bez subsīdijas'; g('main-stp').hidden=altum; g('ben-h').textContent=altum?'Kopā samaksātais':'Ieguvumi un kopā samaksātais';
  if(miss.length){last=null;return;}
  const share=dz/tot, grp=ap<=ALT.thr[0]?'S':(ap<=ALT.thr[1]?'M':'L'), G=grpAt(ap);
  const ser=SER.find(s=>s[0]===g('ser').value), sf=ser[2]&&ALT.series[ser[2]]?ALT.series[ser[2]].f:1, prewar=ser[0]==='Pirmskara';
  const idx=1+Math.min(100,Math.max(-50,V('idx')))/100;
  const fasOn=g('w0').checked, fasK=altum?'':g('fas').value; g('fas-w').hidden=!fasOn||altum;
  const ff=k=>k&&!prewar&&ALT.facade[k]?ALT.facade[k].f:1;
  const apmSh=fasOn&&fasK==='apm'; SHC=apmSh?SH_APM:SH; baseSum=baseOf();
  const ownMode=costMode==='total'&&V('own')>0, thd=g('thd').checked;
  const relAll=REL.reduce((a,r)=>a+r[2],0), relSum=relAll-(thd?REL[0][2]:0), kT=thd?(1+relSum)/(1+relAll):1;
  // izmaksas pēc darbu izvēles (izmanto arī komplektu salīdzinājumam)
  const costFor=sel=>{
    let part=sh('buvl')+sh('citi'), prodSav=1;
    WORKS.forEach((w,i)=>{if(sel[i]){part+=sh(w[0]); if(w[3])prodSav*=Math.pow(1-w[3],kexp);}});
    const ws=part/baseSum, k0=sf*(sel[0]?ff(fasK):1)*ws*idx*kT, any=sel.some(Boolean);
    const m2={lo:G.p10*k0, med:G.p50*k0, hi:G.p90*k0};
    return {ws, sav:1-prodSav, m2, house:any?{lo:m2.lo*tot,med:m2.med*tot,hi:m2.hi*tot}:{lo:0,med:0,hi:0}, any};
  };
  const sel=WORKS.map((w,i)=>g('w'+i).checked);
  const cw=costFor(sel);
  let house=cw.house, m2=cw.m2, savPct=cw.sav, wshare=cw.ws, anyWork=cw.any;
  const resPct=g('resIn').checked?0:Math.max(0,V('resPct'))/100;
  const ownWorks=ownMode&&g('ownType').value==='works';
  if(ownMode){ const s=V('own')*(1+resPct)*(ownWorks?1+relSum:1); house={lo:s,med:s,hi:s}; savPct=SAV_FULL; }
  // ietaupījums no energosertifikāta
  const cB=V('cB'), cA=V('cA'), cP=V('cP'); let cert=null;
  let certErr='';
  if(cB>0&&cA>0){ if(cA<=cB) cert={pct:1-cA/cB,before:cB}; else certErr='Apkures patēriņš pēc ir lielāks par patēriņu pirms – pārbaudiet energosertifikāta skaitļus. Aprēķinā izmantots vidējais statistiskais ietaupījums.'; }
  else if(g('cP').value.trim()!==''){ if(cP>=0&&cP<100) cert={pct:cP/100,before:cB>0?cB:null}; else certErr='Ietaupījumam jābūt no 0 līdz 99 %. Aprēķinā izmantots vidējais statistiskais ietaupījums.'; }
  else if((cB>0)!==(cA>0)) certErr='Ievadiet abus – apkures patēriņu pirms un pēc – vai ietaupījumu %.';
  if(cert) savPct=cert.pct;
  const apt={lo:house.lo*share,med:house.med*share,hi:house.hi*share};
  const build=house.med/(1+relSum), tehn=thd?0:build*REL[0][2];
  // izmaksas
  const kt=x=>String(Math.round(x/1000)*1000).replace(/\B(?=(\d{3})+(?!\d))/g,'\u00a0'), kr=(a,b)=>`${kt(a)} – ${kt(b)} €`; // diapazons ar pilniem cipariem, noapaļots līdz tūkstošiem
  g('c-apt').textContent=ownMode?E(apt.med):kr(apt.lo,apt.hi);
  g('c-apt-r').textContent=ownMode?`${dz%1?fmt(dz,1):fmt(dz)}/${fmt(tot)} no ${E(house.med)}`:'';
  g('c-house').textContent=ownMode?E(house.med):kr(house.lo,house.hi);
  g('c-house-r').textContent=ownMode?`pēc Jūsu ievadītās summas${resPct>0?` + finanšu rezerve ${fmt(resPct*100,1)} %`:''}`:'';
  g('c-m2').textContent=`${fmt(house.med/tot)} €/m²`;
  g('c-m2-r').textContent=ownMode?`ēkas kopējā lietderīgā platība ${fmt(tot)} m²`:'';
  const span=Math.max(apt.hi,1)*1.1; g('rng-i').parentElement.hidden=ownMode;
  g('rng-i').style.left=(apt.lo/span*100)+'%'; g('rng-i').style.width=((apt.hi-apt.lo)/span*100)+'%'; g('rng-b').style.left=(apt.med/span*100)+'%';
  const gname={S:`dzīvokļu kopējo platību līdz ${fmt(ALT.thr[0])} m² (mazas ēkas)`,M:`dzīvokļu kopējo platību ${fmt(ALT.thr[0])}–${fmt(ALT.thr[1])} m² (vidējas ēkas)`,L:`dzīvokļu kopējo platību virs ${fmt(ALT.thr[1])} m² (lielas ēkas)`}[grp];
  const pc=x=>`par ${fmt(Math.abs(x-1)*100)} % ${x>1?'augstākas':'zemākas'}`;
  const serName=(g('ser').selectedOptions[0]||{}).textContent||'';
  const fasName={apm:'apmestā fasāde',vent:'ventilējamā fasāde',koka:'koka karkasa paneļi'}[fasK]||'';
  const ffv=fasOn?ff(fasK):1;
  const notes=[];
  if(Math.abs(sf-1)>.005) notes.push(`${serName}: izmaksas vidēji ${pc(sf)} nekā līdzīga lieluma ēkām`);
  else if(ser[0]!=='nezinu') notes.push(`${serName}: izmaksas kā vidēji līdzīga lieluma ēkām (sērija maina apkures patēriņu)`);
  if(prewar) notes.push('pirmskara ēkām tikai 5 projekti, un to izmaksas ļoti atšķiras (300–1180 €/m²) – aplēse nedroša, ieteicams pasūtīt tāmi');
  if(Math.abs(ffv-1)>.005) notes.push(`${fasName}: izmaksas vidēji ${pc(ffv)}${fasK==='koka'?' (tikai 4 līgumi – nedroši)':fasK==='apm'?' (aptuveni – šo projektu izmaksas ļoti atšķiras)':''}`);
  if(Math.abs(wshare-1)>.005) notes.push(`izvēlētie darbi – ${fmt(wshare*100)} % no pilna darbu komplekta izmaksām`);
  if(apmSh&&Math.abs(wshare-1)>.005) notes.push('darbu īpatsvars – pēc 17 apmestās fasādes tāmēm');
  if(thd) notes.push('tehniskā dokumentācija jau izstrādāta – izmaksās nav iekļauta');
  if(totEst) notes.push('ēkas kopējā lietderīgā platība nav ievadīta – aprēķinā izmantota dzīvokļu kopējā platība');
  if(grp==='L') notes.push('lielām ēkām jaunākās tāmes ir būtiski augstākas par ALTUM līgumu summām – ja ēkai ir tāme, izmantojiet „Zināma izmaksu summa”');
  g('c-note').innerHTML=ownMode?`Izmaksas pēc Jūsu ievadītās summas.${resPct>0?` Pieskaitīta finanšu rezerve ${fmt(resPct*100,1)} %.`:' Finanšu rezerve jau iekļauta summā.'}${ownWorks?` Būvdarbu tāmei pieskaitītas saistītās izmaksas (${fmt(relSum*100)} %: ${thd?'':'tehniskā dokumentācija, '}būvuzraudzība, autoruzraudzība un projekta vadība).`:''} Cenu pieaugumu šajā režīmā nepiemēro.${thd?' Tehniskā dokumentācija jau izstrādāta – aizdevumā nav atskaitīta.':''}`:`${altum?`Aplēse balstīta uz pilnas atjaunošanas projektiem ēkās ar ${gname}. Remonta aizdevuma projektos izmaksas var būt mazākas, jo darbu apjoms parasti ir mazāks.`:`Aprēķins balstīts uz 183 ALTUM projektiem; izmaksu līmenis noteikts pēc dzīvokļu kopējās platības (${fmt(ap)} m²) – mazākās ēkās 1 m² izmaksā vairāk.`}${notes.length?' '+notes.map(s=>s[0].toUpperCase()+s.slice(1)).join('. ')+'.':''}`;
  // finansējums: uzkrājums vispirms tehniskajai dokumentācijai
  const finance=hm=>{const bld=hm/(1+relSum), te=thd?0:bld*REL[0][2], teOut=altum?0:te; const fi=Math.min(Math.max(0,V('fund')),hm), fT=Math.min(fi,teOut), fL=fi-fT; return {tehn:te, tehnOut:teOut, fundTehn:fT, ownTehn:teOut-fT, fundLoan:fL, L:Math.max(0,hm-teOut-fL)};};
  const F=finance(house.med), L=F.L, La=L*share, fundLoan=F.fundLoan;
  const termRaw=V('term')||20, years=Math.min(20,Math.max(altum?1:10,Math.round(termRaw))), bmRaw=V('build'), bm=Math.min(36,Math.max(0,Math.round(bmRaw))), lin=g('atm').value==='lin';
  const clampMsg=[];
  if(years!==termRaw) clampMsg.push(Math.round(termRaw)===years?`Termiņš noapaļots līdz ${fmt(years)} gadiem`:`Termiņš ${fmt(termRaw,termRaw%1?1:0)} g. ir ārpus pieļaujamā (${altum?'līdz 20':'10–20'} g.) – aprēķinā ${fmt(years)} gadi`);
  if(bm!==bmRaw&&g('build').value.trim()!=='') clampMsg.push(`Būvdarbu ilgums ${bmRaw>36?'ierobežots līdz 36':'aprēķinā '+fmt(bm)} mēn.`);
  const gv=g('grace').value, grRaw=gv==='own'?V('graceOwn'):+gv, gr=Math.min(36,Math.max(0,Math.round(grRaw)));
  if(gr!==grRaw) clampMsg.push(`Labvēlības periods ${grRaw>36?'ierobežots līdz 36':'aprēķinā '+fmt(gr)} mēn.`);
  const pp=altum?0:+document.querySelector('input[name="sub"]:checked').value, extra=V('extra'), subPP=pp>0||extra>0?pp+extra:0;
  const kSub=Math.max(0,1-Math.min(Math.max(0,V('optout')),tot)/tot)*(altum&&L>0?Math.max(0,L-F.tehn)/L:1); // subsīdija tikai attiecināmajai daļai
  const l0=loan(L,rate,years,gr,bm,0,1,'interest',lin), li=loan(L,rate,years,gr,bm,subPP,kSub,'interest',lin), lp=loan(L,rate,years,gr,bm,subPP,kSub,'principal',lin);
  const fee=L>0?Math.max(0,V('fee')):0, nM=l0.n, feeT=fee*nM;
  // galvenais rādītājs ar valsts subsīdiju (izdevīgākais izmantošanas veids): vidējais maksājums 1. gadā pēc labvēlības perioda
  const hasSb=subPP>0, useP=(lp.pay+feeT)<=(li.pay-li.sub+feeT), sNet=hasSb&&!useP;
  const Hs=hasSb?yAvg(hasSb&&useP?lp:li,gr,gr+12,sNet)+fee:l0.pays[gr]+fee, Ts=up(Hs/tot), aptPayS=Ts*dz;
  // galvenais rādītājs: ēkas maksājums 1. mēnesī pēc labvēlības perioda, pirms subsīdijas
  const H=l0.pays[gr]+fee, T=up(H/tot), aptPay=T*dz, Hb=l0.pays[0]+fee;
  const aM=Vh=>up(Vh/tot)*dz; // dzīvokļa mēneša summa pēc tarifa €/m², noapaļota uz augšu
  // apkure
  const tar=V('tarif'), serH=Math.min(ser[3],HEAT_SH[ser[0]]??ser[3]-DHW);
  // statistiskais ietaupījums (47 %) ir izmērīts kopējam siltumam; energosertifikāta ietaupījums attiecas tikai uz apkuri
  const hPart=cert&&cert.before?cert.before:serH, wPart=cert&&cert.before?DHW:ser[3]-serH, cons=hPart+wPart;
  const saveK=cert?hPart*savPct:cons*savPct, savH=Math.min(1,saveK/hPart), savBill=saveK/cons;
  const heatA=cons*(dz/AREA_K)*tar/1000, saveY=saveK*(dz/AREA_K)*tar/1000, showHeat=heatOn&&tar>0;
  const lowSav=!ownMode&&!cert&&savPct<.30, lowCert=!!cert&&cert.pct<.30;
  // galvenais bloks
  g('k-m2').textContent=`${fmt(Ts,2)} €/m²`;
  g('k-m2-r').textContent=`mēnesī ${hasSb?'vidēji 1. gadā pēc labvēlības perioda, ar valsts subsīdiju (izdevīgākais izmantošanas veids)':'1. gadā pēc būvdarbiem'} · uz 1 m² lietderīgās platības${lin?' · lineārajā atmaksā – 1. mēneša (lielākais) maksājums':''}`;
  g('k-apt').textContent=EM(aptPayS);
  g('k-apt-r').textContent='';
  const okC=Ts*tot>=Hs-1e-6;
  g('k-ctrl').innerHTML=`<span>Kontrole: ${fmt(Ts,2)} €/m² × ${fmt(tot)} m² = <b>${EM(Ts*tot)}</b> ${okC?'≥':'<'} ēkas maksājums ${EM(Hs)}</span><span class="pill ${okC?'ok':'w'}">${okC?'✓ sedz':'nesedz'}</span>`;
  g('k-note').innerHTML=`${noMarza&&L>0?'<span class="pill w">Bankas nemainīgā likmes daļa nav ievadīta – maksājums būs lielāks</span> ':''}${years*12<gr+12?`<span class="pill w">Termiņš ir īsāks par labvēlības periodu + 1 gadu – aprēķinā termiņš pagarināts līdz ${fmt(l0.n/12,1)} gadiem</span> `:''}${clampMsg.map(t=>`<span class="pill w">${t}</span> `).join('')}${ownMode&&V('own')>0&&V('own')/tot<50?`<span class="pill w">Ievadītā izmaksu summa ir tikai ${fmt(V('own')/tot,1)} €/m² – pārbaudiet, vai skaitlis ievadīts pareizi (tūkstošus atdaliet ar atstarpi, piemēram, 1 500 000)</span> `:''}${!ownMode&&!anyWork?'Nav izvēlēts neviens darbs – atzīmējiet vismaz vienu darbu sadaļā „Kādi darbi plānoti?”.':L<=0?'Aizdevums nav nepieciešams – uzkrājums sedz visas izmaksas.':altum&&!(subPP>0)?'':`Pirmos mēnešus maksā pilno summu; ${subPP>0?'valsts subsīdija maksājumu samazina pakāpeniski – skat. sadaļu „Subsīdija”.':'subsīdija nav izvēlēta.'}`}`;
  g('k-heat').innerHTML=showHeat?`Apkures ietaupījums – atsevišķi un indikatīvi: aptuveni ${E(saveY)} gadā Jūsu dzīvoklim (skat. „Ieguvumi”).`:'';
  g('mb-c').textContent=`${fmt(Ts,2)} €/m²`; g('mb-p').textContent=EM(aptPayS);
  // 1) aprēķins bez subsīdijas
  g('share-l').textContent=`Jūsu daļa = ${dz%1?fmt(dz,1):fmt(dz)}/${fmt(tot)}`;
  g('share-note').textContent='';
  const tr=(l,h,a,cl='')=>`<tr class="${cl}"><td>${l}</td><td class="n">${a}</td><td class="n">${h}</td></tr>`;
  const intNoSub=l0.int;
  g('t-main').innerHTML=`<tr><th></th><th>Jūsu dzīvoklis</th><th>Visa ēka</th></tr>`+
    tr('Atjaunošanas izmaksas',E(house.med),E(apt.med))+
    (thd?'':altum?tr('tajā skaitā tehniskā dokumentācija<small>iekļauta ALTUM aizdevumā</small>',E(F.tehn),E(F.tehn*share)):tr('Tehniskā dokumentācija – pirms projekta<small>nav attiecināma; no uzkrājuma vai pašu līdzekļiem</small>','−'+E(F.tehn),'−'+E(F.tehn*share)))+
    (fundLoan>0?tr('Uzkrājums aizdevuma samazināšanai','−'+E(fundLoan),'−'+E(fundLoan*share)):'')+
    tr(LN,E(L),E(La),'tot')+
    (gr>0?tr(`Labvēlības periodā (${gr} mēn.) – tikai procenti${fee>0?' un citas izmaksas':''}`,EM0(Hb),EM(aM(Hb))):'')+
    tr(`Aizdevuma maksājums pēc labvēlības perioda${lin?' (1. mēnesis)':''}`,EM0(l0.pays[gr]),EM(l0.pays[gr]*share))+
    (fee>0?tr('Citas mēneša izmaksas',EM(fee),EM(fee*share)):'')+
    tr('Kopā mēnesī 1. gadā pēc būvdarbiem',EM(H),EM(H*share),'tot')+
    tr(`Procenti ${fmt(years)} gados`,E(intNoSub),E(intNoSub*share))+
    tr(`Kopā samaksās<small>pamatsumma + procenti${fee>0?' + citas izmaksas':''}</small>`,E(l0.pay+feeT),E((l0.pay+feeT)*share),'tot');
  // 2) subsīdija
  const paidI=li.pay-li.sub+feeT, paidP=lp.pay+feeT, paid0=l0.pay+feeT;
  const after=(o,net,y)=>aM(yAvg(o,gr+12*(y-1),gr+12*y,net)+fee);
  const firstOut=l0.first;
  g('subhow-c').hidden=altum&&!(subPP>0);
  g('subhow-per').textContent=`Jūsu dzīvoklim visā aizdevuma termiņā (${fmt(years)} gadi)`;
  g('sub-intro').hidden=!(subPP>0);
  const kv=rows=>`<div class="kv">${rows.map(([a,b,c])=>`<span${c?` class="${c}"`:''}>${a}</span><span${c?` class="${c}"`:''}>${b}</span>`).join('')}</div>`;
  const yrs=[5,10].filter(y=>y<years-gr/12);
  const card=(t,o,isP,best,desc)=>`<div class="opt ${best?'best':''}"><h3>${t}${best?' <span class="tag" style="background:var(--good);color:var(--surface)">izdevīgāka</span>':''}</h3><span class="hint">${desc}</span>`+kv([
      ['1. mēnesī pēc labvēlības perioda',EM(aM(o.pays[gr]-(isP?0:o.cred[gr])+fee))],
      [isP?'Vidēji 1. gadā pēc labvēlības perioda':'Vidēji 1. gadā, ņemot vērā subsīdiju',EM(after(o,!isP,1))],
      ...yrs.map(y=>[`Pēc ${y} gadiem${isP?'':' (vidēji)'}`,EM(after(o,!isP,y+1))]),
      ['Saņemtā subsīdija kopā',E(o.sub*share)],
      ['Procenti kopā',E(o.int*share)],
      ['Kopā samaksās',E((isP?paidP:paidI)*share)],
      ['<b>Ieguvums pret aprēķinu bez subsīdijas</b>',`<b>${E((paid0-(isP?paidP:paidI))*share)}</b>`,'good']])+`</div>`;
  g('subcmp').innerHTML=subPP>0?
    card('A – pamatsummas dzēšana',lp,true,paidP<=paidI,`Subsīdija ik pēc 6 mēnešiem samazina aizdevuma atlikumu; maksājumu pārrēķina, un turpmāk ir mazāki procenti. Kopā parasti izdevīgāk.`)+
    card('B – procentu samaksa',li,false,paidI<paidP,`Subsīdija sedz daļu procentu. Īpašnieki maksā pilno maksājumu; subsīdija to samazina pēc katras izmaksas.`)
    :`<p class="hint">${altum?'ALTUM remonta aizdevumam valsts procentu subsīdiju nepiemēro.':'Subsīdija nav izvēlēta.'} Procenti ${fmt(years)} gados – ${E(l0.int*share)} Jūsu dzīvoklim.</p>`;
  // maksājumi pa gadiem
  const yl=[...new Set([1,2,3,5,10,15,20,25,30].filter(y=>y<=Math.ceil((nM-gr)/12)))];
  const hasS=subPP>0;
  g('t-years').innerHTML=`<tr><th>Periods</th><th>${hasS||!altum?'Bez subsīdijas':'Maksājums'}</th>${hasS?'<th>A – pamatsummas dzēšana</th><th>B – procentu samaksa<small>vidēji, ņemot vērā subsīdiju</small></th>':''}</tr>`+
    (gr>0?`<tr><td>Labvēlības periods (${gr} mēn.)</td><td class="n">${EM(aM(yAvg(l0,0,gr,false)+fee))}</td>${hasS?`<td class="n">${EM(aM(yAvg(lp,0,gr,false)+fee))}</td><td class="n">${EM(aM(yAvg(li,0,gr,true)+fee))}</td>`:''}</tr>`:'')+
    yl.map(y=>`<tr><td>${y}. gads pēc labvēlības perioda</td><td class="n">${EM(after(l0,false,y))}</td>${hasS?`<td class="n">${EM(after(lp,false,y))}</td><td class="n">${EM(after(li,true,y))}</td>`:''}</tr>`).join('');
  g('years-note').textContent=`Vidējais maksājums mēnesī attiecīgajā gadā, ieskaitot citas mēneša izmaksas. ${lin?'Lineārajā atmaksā maksājums samazinās katru mēnesi. ':''}${hasS?'B variantā īpašnieki maksā pilno summu, un subsīdija pēc katras izmaksas sedz daļu procentu – rādīts vidējais. ':''}${altum?'':'Apkures ietaupījums šeit nav iekļauts.'}`;
  // ieguvumi
  const bt=(l,a,b,c,cl='')=>`<tr class="${cl}"><td>${l}</td><td class="n">${a}</td>${hasS?`<td class="n">${b}</td><td class="n">${c}</td>`:''}</tr>`;
  g('ben-l').textContent=`Jūsu dzīvoklim ${fmt(years)} gados${altum?'':', indikatīvi'}`;
  g('t-ben').innerHTML=`<tr><th></th><th>${hasS||!altum?'Bez subsīdijas':'Summa'}</th>${hasS?'<th>A – pamatsummas dzēšana</th><th>B – procentu samaksa</th>':''}</tr>`+
    bt('Pamatsumma',E(La),E(La),E(La))+
    bt('Procenti',E(l0.int*share),E(lp.int*share),E(li.int*share))+
    (feeT>0?bt(`Citas izmaksas (${fmt(nM)} mēn.)`,E(feeT*share),E(feeT*share),E(feeT*share)):'')+
    (hasS?bt('Saņemtā subsīdija','–','−'+E(lp.sub*share),'−'+E(li.sub*share),'sub'):'')+
    bt('<b>Kopā samaksās</b>',`<b>${E(paid0*share)}</b>`,`<b>${E(paidP*share)}</b>`,`<b>${E(paidI*share)}</b>`,'tot')+
    (hasS?bt('Ieguvums no subsīdijas','–',E((paid0-paidP)*share),E((paid0-paidI)*share),'sub'):'')+
    (F.ownTehn+F.fundTehn>0?bt(`<small>Papildus pirms projekta: tehniskā dokumentācija ${E(F.tehn*share)}</small>`,'','',''):'');
  const hf=[];
  if(!heatOn){ if(!altum) hf.push(['<span class="m">Apkures ietaupījums nav rādīts (izslēgts ievadē).</span>','','']); }
  else if(tar>0){
    hf.push([`<b>Siltuma rēķina samazinājums</b> aptuveni ${fmt(savBill*100)} % <span class="tag">indikatīvi</span><br><span class="m">Apkures daļa aptuveni ${fmt(hPart)} kWh/m² gadā (${cert&&cert.before?'energosertifikāts':'sērijas vidējais'}) samazinās par aptuveni ${fmt(savH*100)} %; karstais ūdens aptuveni ${fmt(wPart)} kWh/m² gadā paliek gandrīz nemainīgs. ${fmt(tar,2)} €/MWh; ietaupījums ${cert?'no energosertifikāta (tikai apkurei)':'vidējais statistiskais (izmērīts kopējam siltumam)'}. Atkarīgs no ziemas – vidēji gadā.</span>`,`<b>aptuveni ${E(saveY)} gadā</b>`,'good']);
    hf.push([`<span class="m">Vidēji mēnesī gadā – aptuveni ${EM(saveY/12)}; ietaupījums nav daļa no kredīta maksājuma: to redzat apkures rēķinā. Pēc ${fmt(years)} gadiem aizdevums ir atmaksāts, ietaupījums paliek.</span>`,'','']);
  } else hf.push(['<span class="m">Izvēlieties apdzīvoto vietu vai ievadiet siltuma tarifu, lai redzētu apkures ietaupījumu.</span>','','']);
  if(certErr) hf.push([`<span class="pill w">${certErr}</span>`,'','']);
  if(lowCert&&pp>0) hf.push([`<span class="pill w">Ietaupījums no energosertifikāta aptuveni ${fmt(savPct*100)} % – subsīdijai nepieciešams vismaz 30 % primārās enerģijas ietaupījuma</span>`,'','']);
  if(lowSav&&pp>0) hf.push([`<span class="pill w">Izvēlētie darbi dod aptuveni ${fmt(savPct*100)} % ietaupījumu – subsīdijai nepieciešams vismaz 30 % primārās enerģijas ietaupījuma</span>`,'','']);
  g('heat-flow').innerHTML=hf.map(r=>`<span>${r[0]}</span><span class="v ${r[2]}">${r[1]}</span>`).join('');
  // atbilstības pārbaude
  const ck=(st,t,d)=>`<li class="${st}"><span class="ic" aria-hidden="true">${st==='ok'?'✓':st==='no'?'!':'?'}</span><div><b>${t}</b><span>${d}</span></div></li>`;
  g('check-h').innerHTML=altum?'ALTUM remonta aizdevuma nosacījumi <small>MK noteikumi Nr. 481</small>':'Vai ēka var pretendēt uz atbalstu? <small>MK noteikumi Nr. 678</small>';
  g('check').innerHTML=altum?(
    ck('tbd','Bankas atteikums','ALTUM remonta aizdevumu var saņemt, ja banka aizdevumu atteikusi – atteikums ne vecāks par 3 mēnešiem (vai banka nav atbildējusi 20 darba dienās).')+
    ck(L>=10000?'ok':'no','Aizdevums vismaz 10 000 € vienai ēkai',`Kalkulatorā ${E(L)}.`)+
    ck('ok','Aizdevuma termiņš līdz 20 gadiem',`Kalkulatorā ${fmt(years)} gadi.`)+
    ck('tbd','Dzīvokļu īpašnieku lēmums','Par aizdevumu nobalso vairāk nekā 50 % + 1 balss no dzīvokļu īpašniekiem.')+
    ck('tbd','Komunālo maksājumu parādi mazāki par 10 %','Pēdējos 12 mēnešos parādi – mazāk nekā 10 % no rēķinu kopsummas.')+
    ''
  ):(
    ck(certErr||(ownMode&&!cert)?'tbd':(lowSav||lowCert?'no':'ok'),'Primārās enerģijas ietaupījums vismaz 30 %',certErr?certErr:ownMode&&!cert?'Jāpārbauda energosertifikātā (pagaidu energosertifikātā pēc projekta).':cert?`Ievadītais apkures ietaupījums no energosertifikāta – ${fmt(savPct*100)} %${lowCert?' – tas ir mazāk par 30 %, ar to var nepietikt':''}; primārās enerģijas ietaupījumu apliecina energosertifikāts.`:(lowSav?`Izvēlētie darbi dod aptuveni ${fmt(savPct*100)} % siltumenerģijas ietaupījuma – ar to var nepietikt.`:`Izvēlētie darbi parasti dod aptuveni ${fmt(savPct*100)} % ietaupījuma; galīgi apliecina energosertifikāts.`))+
    ck(years>=10?'ok':'no','Aizdevuma termiņš vismaz 10 gadi',`Kalkulatorā ${fmt(years)} gadi (garantijas nosacījums, 47.1. p.).`)+
    ck('tbd','Procentu likme fiksēta vismaz 10 gadus','Visa likme vai tās nemainīgā likmes daļa, ja likmē ir EURIBOR – jāprasa bankas piedāvājumā (47.1. p.).')+
    ck('tbd','Komunālo maksājumu parādi mazāki par 10 %','Pēdējos 12 mēnešos parādi par komunālajiem un apsaimniekošanas pakalpojumiem – mazāk nekā 10 % no rēķinu kopsummas (47.2. p.).')+
    ck('tbd','Projekts pabeigts 36 mēnešos','No ALTUM lēmuma par atbalsta rezervēšanu līdz ēkas nodošanai ekspluatācijā (25. p.).')+
    ck('tbd','Izmaksas pēc 13.11.2026.','Izmaksas, kas radušās pirms noteikumu spēkā stāšanās, nav attiecināmas (9. p.). Fosilā kurināmā iekārtas nav attiecināmas (22.3. p.).')+
    ck('tbd','Atbalsts pieejams, kamēr ir finansējums','ALTUM pieņem lēmumus, kamēr programmai pieejams finansējums (30. p.).')
  );
  // izmaksu sadalījums (vienkāršots)
  g('spend-c').hidden=!ownMode&&!anyWork;
  { const Tm=house.med/tot, b1=Tm/(1+relSum), rows=[];
    if(!ownMode){ const tw=sh('buvl')+sh('citi')+WORKS.reduce((a,w,i)=>a+(sel[i]?sh(w[0]):0),0);
      const part=ks=>WORKS.reduce((a,w,i)=>a+(sel[i]&&ks.includes(w[0])?b1*sh(w[0])/tw:0),0);
      [['Siltināšana: fasāde, jumts, logi un durvis',['fasade','cokols','jumts','beni','pagrabs','logi','logik','durvis']],
       ['Inženiersistēmas: apkure, ūdens, elektrība, ventilācija',['vent','ventm','ventr','apkure','apks','uk','elektro','zibens']],
       ['Kāpņu telpas, balkoni, lifts',['kapnu','balkoni','lodz','lifts']]].forEach(([n,ks])=>{const v=part(ks); if(v>0)rows.push([n,v,'']);});
      rows.push(['Būvlaukums un citi darbi',b1*(sh('buvl')+sh('citi'))/tw,'']); }
    rows.push([ownMode?'Būvdarbi':'Būvdarbi kopā',b1,'tot']);
    rows.push([thd?'Uzraudzība un projekta vadība':'Projektēšana, uzraudzība un projekta vadība',b1*relSum,'']);
    rows.push(['Pavisam kopā',Tm,'tot']);
    g('t-cost').innerHTML=`<tr><th>Pozīcija</th><th>Jūsu dzīvoklim</th><th>Visai ēkai</th></tr>`+rows.map(([n,v,cl])=>`<tr class="${cl}"><td>${n}</td><td class="n">${E(v*dz)}</td><td class="n">${E(v*tot)}</td></tr>`).join('');
    g('cost-note').textContent=`Aptuveni, ar PVN. Sadalījums pa darbiem ir indikatīvs.`; }
  // piemērs
  g('ex').innerHTML=`<span>Dzīvokļa platība</span><span>${dz%1?fmt(dz,1):fmt(dz)} m²</span><span>Ēkas kopējā lietderīgā platība${totEst?' (= dzīvokļu kopējā platība)':''}</span><span>${fmt(tot)} m²</span>
    <span>Jūsu daļa</span><span>${dz%1?fmt(dz,1):fmt(dz)}/${fmt(tot)}</span>
    <span>Visas ēkas izmaksas${ownMode?'':` = ${fmt(m2.med)} €/m² × ${fmt(tot)} m²`}</span><span>${E(house.med)}</span>
    ${altum||!F.tehn?'':`<span>Tehniskā dokumentācija pirms projekta</span><span>−${E(F.tehn)}</span>`}
    ${fundLoan>0?`<span>No ēkas uzkrājuma</span><span>−${E(fundLoan)}</span>`:''}
    <span class="tot">${LN}</span><span class="tot">${E(L)}</span>
    <span>Ēkas maksājums mēnesī (${fmt(rate,3)} %, ${fmt(years)} g.)${fee>0?' + citas izmaksas':''}${hasSb?', ar valsts subsīdiju':''}</span><span>${EM(Hs)}</span>
    <span>Uz 1 m² = ${EM(Hs)} ÷ ${fmt(tot)} m², noapaļots uz augšu</span><span>${fmt(Ts,2)} €/m²</span>
    <span class="tot">Jūsu maksājums = ${fmt(Ts,2)} €/m² × ${dz%1?fmt(dz,1):fmt(dz)} m²</span><span class="tot">${EM(aptPayS)}</span>`;
  const key=[dz,tot,ser[0]].join('|');
  if(vars.length&&vars[0].key!==key){ vars=[]; storeVars(); drawVars(); g('save-msg').textContent='Ēkas vai dzīvokļa dati mainīti – iepriekšējie varianti dzēsti.'; }
  last={key, who:`dzīvoklis ${dz%1?fmt(dz,1):fmt(dz)} m² · ēka ${fmt(tot)} m²`, parts:variantParts(sel,ownMode,fasK,pp,rate,years,altum,lin,gr), apt:apt.med, tm2:Ts, net:aptPayS, v:4, paid:(subPP>0?Math.min(paidP,paidI):paid0)*share, sav:altum?null:savPct};
  g('save').disabled=vars.length>=MAXV;
  sched={l0,lp,li,gr,bm,share,fee,subPP,LN,rate,years,lin,L,dz,tot};
  if(!subPP&&schedV!=='0')schedV='0';
  g('sv-seg').hidden=!(subPP>0);
  if(g('sched-c').open)drawSched();
}
let sched=null, schedW='house', schedV='A', schedRows=[];
function drawSched(){
  if(!sched)return; const S=sched, k=schedW==='apt'?S.share:1, o=schedV==='A'?S.lp:schedV==='B'?S.li:S.l0, fee=S.fee*k;
  document.querySelectorAll('[data-sw]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.sw===schedW));
  document.querySelectorAll('[data-sv]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.sv===schedV));
  const B=schedV==='B', A=schedV==='A', hasSub=schedV!=='0';
  const head=['Mēnesis','Atlikums sākumā','Procenti','Pamatsumma','Maksājums bankai',...(fee>0?['Citas izmaksas']:[]),...(hasSub?[A?'Subsīdija – pamatsummas dzēšana':'Subsīdija – izmaksa bankai']:[]),...(B?['Ieskaitīts maksājumā (subsīdija)']:[]),'Kopā maksā īpašnieki','Atlikums beigās'];
  schedRows=[]; let start=S.L*k, sum={i:0,p:0,pay:0,fee:0,sub:0,cr:0,net:0};
  for(let m=0;m<o.pays.length;m++){
    if(start<=0.005&&o.pays[m]===0)break;
    const it=o.its[m]*k, pr=o.prs[m]*k, py=o.pays[m]*k, sb=o.paid[m]*k, cr=B?o.cred[m]*k:0, net=py+fee-cr, end=o.bal[m]*k;
    schedRows.push([m+1,start,it,pr,py,...(fee>0?[fee]:[]),...(hasSub?[sb]:[]),...(B?[cr]:[]),net,end]);
    sum.i+=it;sum.p+=pr;sum.pay+=py;sum.fee+=fee;sum.sub+=sb;sum.cr+=cr;sum.net+=net; start=end;
  }
  const f2=v=>fmt(v,2);
  const per=m=>m<=S.gr?' <span class="lp">labv. periods</span>':'';
  g('t-sched').innerHTML=`<thead><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>`+
    schedRows.map(r=>`<tr${(r[0]-S.gr-1)%12===0&&r[0]>S.gr?' class="yr"':''}><td>${r[0]}${per(r[0])}</td>${r.slice(1).map(v=>`<td class="n">${f2(v)}</td>`).join('')}</tr>`).join('')+
    `<tr class="tot"><td>Kopā</td><td></td><td class="n">${f2(sum.i)}</td><td class="n">${f2(sum.p)}</td><td class="n">${f2(sum.pay)}</td>${fee>0?`<td class="n">${f2(sum.fee)}</td>`:''}${hasSub?`<td class="n">${f2(sum.sub)}</td>`:''}${B?`<td class="n">${f2(sum.cr)}</td>`:''}<td class="n">${f2(sum.net)}</td><td></td></tr></tbody>`;
  g('sched-note').textContent=`${schedW==='apt'?`Jūsu dzīvoklis (${S.dz%1?fmt(S.dz,1):fmt(S.dz)}/${fmt(S.tot)} no ēkas)`:'Visa ēka'} · ${S.LN} ${E(S.L*k)} · ${fmt(S.rate,3)} % gadā · ${fmt(S.years)} gadi · ${S.lin?'lineārais':'anuitāte'} · labvēlības periods ${S.gr} mēn. · summas eiro. Mēneši skaitīti no aizdevuma izsniegšanas; procenti rēķināti no pilnās summas jau no 1. mēneša. ${A?'Subsīdija samazina atlikumu izmaksas mēnesī, un maksājums tiek pārrēķināts atlikušajam termiņam. ':B?'Subsīdiju ALTUM izmaksā bankai; šeit tā ieskaitīta nākamo 6 mēnešu maksājumos. ':''}${hasSub?`Pirmā subsīdijas izmaksa ${S.lp.first}. mēnesī (pieņēmums – aptuveni 3 mēneši pēc būvdarbu pabeigšanas), tālāk ik pēc 6 mēnešiem. `:''}Orientējošs aprēķins, nevis bankas piedāvājums.`;
  g('sched-msg').textContent='';
  window.__schedHead=head;
}
g('sched-c').addEventListener('toggle',()=>{if(g('sched-c').open)drawSched();});
document.querySelectorAll('[data-sw]').forEach(b=>b.addEventListener('click',()=>{schedW=b.dataset.sw;drawSched();}));
document.querySelectorAll('[data-sv]').forEach(b=>b.addEventListener('click',()=>{schedV=b.dataset.sv;drawSched();}));
g('sched-copy').addEventListener('click',()=>{
  const txt=[window.__schedHead.join('\t'),...schedRows.map(r=>r.map((v,i)=>i===0?v:fmt(v,2).replace(/\s/g,'')).join('\t'))].join('\n');
  const done=()=>{g('sched-msg').textContent='Tabula nokopēta – ielīmējiet Excel vai e-pastā.';};
  try{navigator.clipboard.writeText(txt).then(done,()=>{g('sched-msg').textContent='Neizdevās nokopēt – iezīmējiet tabulu un kopējiet ar Ctrl+C.';});}catch(e){g('sched-msg').textContent='Neizdevās nokopēt – iezīmējiet tabulu un kopējiet ar Ctrl+C.';}
});
function variantParts(sel,ownMode,fasK,pp,rate,years,altum,lin,gr){
  const fas={apm:'apmestā fasāde',vent:'ventilējamā fasāde',koka:'koka karkasa paneļi'}[fasK]||'fasādes veids nav norādīts';
  return [ownMode?'Zināma izmaksu summa':`${curPack!=='own'?PACKS.find(x=>x.k===curPack).n:sel.filter(Boolean).length+' darbi'}${sel[0]&&!altum?' · '+fas:''}`,
    `${altum?'ALTUM remonta aizdevums':'banka'} · ${fmt(rate,2)} % · ${years} gadi · ${lin?'lineārais':'anuitāte'} · labvēlības periods ${gr} mēn.`,
    altum?'':(pp?`subsīdija ${fmt(pp,1)} pp`:'bez subsīdijas')].filter(Boolean);
}
// variantu salīdzinājums (saglabājas lietotāja pārlūkā)
let vars=[]; try{vars=(JSON.parse(localStorage.getItem('calc-vars')||'[]')||[]).filter(v=>v&&v.key&&v.parts&&v.v===4);}catch(e){vars=[];}
function storeVars(){try{localStorage.setItem('calc-vars',JSON.stringify(vars));}catch(e){}}
const CMP_ROWS=[['Dzīvokļa daļa izmaksās','apt',E,1,''],['Maksājums uz 1 m² mēnesī<small>1. gadā pēc labvēlības perioda, ar subsīdiju</small>','tm2',x=>fmt(x,2)+' €/m²',1,'key'],['Jūsu dzīvoklim mēnesī<small>1. gadā pēc labvēlības perioda, ar subsīdiju</small>','net',EM,1,'key'],['Kopā samaksās<small>visā aizdevuma termiņā, ar izdevīgāko subsīdijas variantu</small>','paid',E,1,''],['Apkures ietaupījums<small>indikatīvi</small>','sav',x=>fmt(x*100)+' %',-1,'']];
function drawVars(){
  g('cmp-c').hidden=!vars.length;
  if(!vars.length)return;
  g('cmp-who').textContent=vars[0].who||'Jūsu dzīvoklis';
  const head=`<thead><tr><th></th>${vars.map((v,i)=>`<th><span class="vt">${i+1}. variants<button type="button" class="btn-link" data-del="${i}" aria-label="Dzēst ${i+1}. variantu">Dzēst</button></span>${v.parts.map(p=>`<small>${esc(p)}</small>`).join('')}</th>`).join('')}</tr></thead>`;
  const body=CMP_ROWS.map(([lbl,k,f,dir,cls])=>{
    const vals=vars.map(v=>v[k]), ok=vals.filter(x=>x!=null);
    const best=ok.length>1&&new Set(ok.map(x=>Math.round(x*100))).size>1?(dir>0?Math.min(...ok):Math.max(...ok)):null;
    return `<tr class="${cls}"><td>${lbl}</td>${vals.map(x=>`<td class="n${best!=null&&x===best?' best':''}">${x==null?'–':f(x)}</td>`).join('')}</tr>`;}).join('');
  g('t-cmp').innerHTML=head+`<tbody>${body}</tbody>`;
}
g('t-cmp').addEventListener('click',e=>{const b=e.target.closest('[data-del]'); if(!b)return; vars.splice(+b.dataset.del,1); storeVars(); drawVars(); g('save').disabled=vars.length>=MAXV; g('save-msg').textContent='';});
g('cmp-clear').addEventListener('click',()=>{vars=[]; storeVars(); drawVars(); g('save').disabled=false; g('save-msg').textContent='';});
g('save').addEventListener('click',()=>{ if(!last||vars.length>=MAXV)return;
  const sig=v=>JSON.stringify(v.parts)+'|'+Math.round(v.apt)+'|'+Math.round(v.net*100);
  if(vars.some(v=>sig(v)===sig(last))){g('save-msg').textContent='Šis variants jau ir saglabāts – mainiet kādu nosacījumu.';return;}
  vars.push(last); storeVars(); drawVars(); g('save-msg').textContent=`Saglabāts ${vars.length}. variants`; g('save').disabled=vars.length>=MAXV; g('cmp-c').scrollIntoView({behavior:'smooth',block:'nearest'}); });
// speciālistu tabulas
(function expert(){
  const gr=ALT.groups;
  g('x-alt').innerHTML=`<tr><th>Dzīvokļu kopējā platība</th><th>Projekti</th><th>Tipiskā platība</th><th>10. proc.</th><th>25. proc.</th><th>Mediāna</th><th>75. proc.</th><th>90. proc.</th></tr>`+[[`līdz ${fmt(ALT.thr[0])} m²`,'S'],[`${fmt(ALT.thr[0])}–${fmt(ALT.thr[1])} m²`,'M'],[`virs ${fmt(ALT.thr[1])} m²`,'L']].map(([n,k])=>`<tr><td>${n}</td><td class="n">${gr[k].n}</td><td class="n">${fmt(gr[k].a)} m²</td>${['p10','p25','p50','p75','p90'].map(p=>`<td class="n">${fmt(gr[k][p])} €</td>`).join('')}</tr>`).join('');
  g('x-fas').innerHTML=`<tr><th>Plānotais fasādes siltināšanas veids (DME3 plānotās darbības)</th><th>Līgumi</th><th>Koeficients</th></tr>`+[['Apmestā (citi risinājumi, PE ≥ 30 %)','apm'],['Ventilējamā fasāde pilnā apmērā','vent'],['Koka karkasa paneļi pilnā apmērā','koka']].map(([n,k])=>`<tr><td>${n}</td><td class="n">${ALT.facade[k].n}</td><td class="n">${fmt(ALT.facade[k].f,2)}</td></tr>`).join('');
  g('x-ser').innerHTML=`<tr><th>Sērija</th><th>ALTUM projekti</th><th>Izmaksu koef.</th><th>Siltumenerģija pirms, kWh/m² gadā</th></tr>`+SER.map(s=>{const a=s[2]&&ALT.series[s[2]];return `<tr><td>${s[1]}</td><td class="n">${a?a.n:'–'}</td><td class="n">${a?fmt(a.f,2):'1,00'}</td><td class="n">${s[3]}</td></tr>`}).join('');
  const shA=k=>SH_APM[k]&&SH_APM[k]!==SH[k]?`${fmt(SH_APM[k].med*100,1)} % (${SH_APM[k].n})`:'–';
  g('x-kat').innerHTML=`<tr><th>Darbs</th><th>Tāmes ar šo darbu</th><th>Daļa no tāmes (mediāna)</th><th>Daļa no pilna komplekta</th><th>Apmestā fasāde (17 tāmes)</th><th>Ietaupījuma svars</th></tr>`+
    [['buvl','Būvlaukuma iekārtošana un sagatavošana',0],...WORKS.map(w=>[w[0],w[1],w[3]]),['citi','Citi būvdarbi',0]].map(([k,n,wt])=>`<tr><td>${n}${ASSUMED.includes(k)?'<small>tāmju nav – daļa ir pieņēmums</small>':''}</td><td class="n">${SH[k]?SH[k].n:0}</td><td class="n">${fmt(sh(k)*100,1)} %</td><td class="n">${fmt(sh(k)/baseSum*100,1)} %</td><td class="n">${shA(k)}</td><td class="n">${wt?fmt(wt*100)+' %':'–'}</td></tr>`).join('');
})();
g('mbar').addEventListener('click',()=>g('res').previousElementSibling.parentElement.scrollIntoView({behavior:'smooth',block:'start'}));
// pārrēķins pēc jebkuras izmaiņas – arī katrā izvēlnē atsevišķi
g('f').addEventListener('input',calc); g('f').addEventListener('change',calc);
document.querySelectorAll('#f select').forEach(s=>s.addEventListener('change',calc));
g('info1').addEventListener('click',e=>{e.preventDefault();const t=g('info1-t'),o=t.hidden;t.hidden=!o;g('info1').setAttribute('aria-expanded',o);});
g('how').addEventListener('click',()=>{g('ovl').hidden=false;g('ovl-x').focus();});
const close=()=>{g('ovl').hidden=true;g('how').focus();};
g('ovl-x').addEventListener('click',close); g('ovl').addEventListener('click',e=>{if(e.target.id==='ovl')close();});
document.addEventListener('keydown',e=>{if(g('ovl').hidden)return; if(e.key==='Escape')close();
  else if(e.key==='Tab'){ // fokuss paliek dialogā
    const f=[...g('ovl').querySelectorAll('a[href],button,input,select,textarea,summary,[tabindex]:not([tabindex="-1"])')].filter(x=>x.offsetParent!==null);
    if(!f.length)return; const i=f.indexOf(document.activeElement);
    if(e.shiftKey&&(i<=0)){e.preventDefault();f[f.length-1].focus();} else if(!e.shiftKey&&(i===-1||i===f.length-1)){e.preventDefault();f[0].focus();} }});
calc(); drawVars();
})();
