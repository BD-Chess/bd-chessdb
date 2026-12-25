/* Flip4M rDCC v4b Tactical & Entropy Coach (2.7.0)
 * Live position evaluation, Shannon entropy H, recursive regime indicator,
 * post-rotation threat radar, trap-rejection explainer, and post-game turning points.
 * Uses a dedicated background WebWorker (with deterministic fallback) for < 50 ms UI latency.
 */
(function(root){
'use strict';
const doc=root.document,$=id=>doc.getElementById(id);
const TXT={
 sl:{
  title:'rDCC v4b Taktični & Entropijski Trener',
  off:'Trener',on:'Trener ✓',
  analyzeNow:'Osveži analizo',
  evalLabel:'Ocena pozicije',
  entropyLabel:'rDCC Entropija (H)',
  depth:'Globina',nodes:'Vozlišča',worker:'WebWorker',fallback:'Rezerva',thinking:'Analiziram v ozadju …',
  regimeSharp:'Ostra taktika',regimeBalanced:'Taktično ravnotežje',regimeStagnant:'Zastoj · raziskuj',regimeVolatile:'Nestabilno · varčuj',
  radarOk:'Rotacijski radar (90°)',
  radarFlipWin:'POZOR — takojšnja zmaga z obratom!',
  radarDropWin:'POZOR — takojšnja zmaga s spustom!',
  radarSummary:'Grožnje zdaj: Rdeči {t1} · Rumeni {t2} | Po obratu 90°: Rdeči {r1} · Rumeni {r2} | Nestanovitnost V={v}%',
  flipAlertSelf:'Obrat {dir} ti prinese takojšnjo zmago (4 v vrsto)!',
  flipAlertOpp:'Nasprotnik ima takojšnjo zmago z obratom {dir} — blokiraj ali zavrti!',
  dropAlertSelf:'Spust v stolpec {cols} prinese takojšnjo zmago!',
  dropAlertOpp:'Nasprotnik grozi s takojšnjo zmago v stolpcu {cols}!',
  explainWait:'Vklopi trenerja ali odigraj potezo za rDCC v4b analizo v živo.',
  explainOverride:'rDCC v4b zavrne kratkovidno surovo izbiro ({raw}) in izbere {dcc} zaradi boljše {driver} (ΔGS {gs}, ΔMR {mr}, Δvarč {th}).',
  explainTrap:'rDCC v4b izloči past ({raw}), ki bi nasprotniku odprla {trapKind}, in izbere varno potezo {dcc}.',
  explainAgree:'Classical in rDCC v4b se strinjata za {dcc}. Entropija H={h}% ({regime}) · globina d={d}.',
  explainForced:'Izračunana prisilna zmaga/obramba — rDCC varovalka nikoli ne preglasi taktične zmage.',
  drvRot:'rotacijske stabilnosti (GS/Cn)',drvMag:'odpornosti na magnete (MR)',drvThrift:'varčnosti z orodji',
  trapFlip:'takojšnjo zmago po obratu 90°',trapDrop:'takojšnjo zmago v 1 potezi',
  tagRdcc:'rDCC',tagRaw:'RAW',tagTrap:'⚠ Past obrata',tagSafe:'✓ Varno',
  turningTitle:'Prelomne poteze partije',
  turningEmpty:'Odigraj vsaj 2 potezi za izračun prelomnih trenutkov.',
  tpSwing:'Velik preobrat ocene',tpFlip:'Odločilen obrat plošče',tpMagnet:'Taktični magnet',
  tpDiverge:'rDCC v4b popravek',tpWin:'Zmagovalna poteza',
  red:'Rdeči',yellow:'Rumeni',drop:'Spusti',flipL:'Obrni ↶',flipR:'Obrni ↷',magnet:'Magnet',
  sides:['zgoraj','desno','spodaj','levo'],
  effChoices:'enakovrednih možnosti'
 },
 en:{
  title:'rDCC v4b Tactical & Entropy Coach',
  off:'Coach',on:'Coach ✓',
  analyzeNow:'Refresh analysis',
  evalLabel:'Position eval',
  entropyLabel:'rDCC Entropy (H)',
  depth:'Depth',nodes:'Nodes',worker:'WebWorker',fallback:'Fallback',thinking:'Analyzing in background…',
  regimeSharp:'Sharp tactics',regimeBalanced:'Tactical balance',regimeStagnant:'Stagnant · explore',regimeVolatile:'Volatile · conserve',
  radarOk:'90° Rotation Radar',
  radarFlipWin:'ALERT — immediate win by rotation!',
  radarDropWin:'ALERT — immediate win by drop!',
  radarSummary:'Threats now: Red {t1} · Yellow {t2} | After 90° flip: Red {r1} · Yellow {r2} | Volatility V={v}%',
  flipAlertSelf:'Rotating {dir} wins immediately (4-in-a-row)!',
  flipAlertOpp:'Opponent has an immediate win by rotating {dir} — defend or rotate!',
  dropAlertSelf:'Dropping in column {cols} wins immediately!',
  dropAlertOpp:'Opponent threatens an immediate drop win in column {cols}!',
  explainWait:'Enable Coach or make a move for live rDCC v4b tactical analysis.',
  explainOverride:'rDCC v4b rejects short-sighted raw choice ({raw}) and selects {dcc} for stronger {driver} (ΔGS {gs}, ΔMR {mr}, Δthrift {th}).',
  explainTrap:'rDCC v4b filters trap ({raw}) that allows opponent {trapKind}, selecting safe move {dcc}.',
  explainAgree:'Classical and rDCC v4b agree on {dcc}. Entropy H={h}% ({regime}) · depth d={d}.',
  explainForced:'Proven forced win/defense — rDCC safety guard never overrides a calculated win.',
  drvRot:'rotation resilience (GS/Cn)',drvMag:'magnet robustness (MR)',drvThrift:'tool conservation (thrift)',
  trapFlip:'an immediate 90° rotation win',trapDrop:'an immediate 1-move win',
  tagRdcc:'rDCC',tagRaw:'RAW',tagTrap:'⚠ Flip trap',tagSafe:'✓ Safe',
  turningTitle:'Game Turning Points',
  turningEmpty:'Play at least 2 moves to detect turning points.',
  tpSwing:'Major eval swing',tpFlip:'Decisive board rotation',tpMagnet:'Tactical magnet',
  tpDiverge:'rDCC v4b divergence',tpWin:'Winning move',
  red:'Red',yellow:'Yellow',drop:'Drop',flipL:'Turn ↶',flipR:'Turn ↷',magnet:'Magnet',
  sides:['top','right','bottom','left'],
  effChoices:'viable options'
 }
};

const lang=()=>doc.documentElement.lang==='en'?'en':'sl';
const tt=k=>TXT[lang()][k]||k;
const fmtMove=a=>{
 if(!a)return '—';
 if(a.type==='drop')return tt('drop')+' '+(a.col+1);
 if(a.type==='flip')return a.delta===1?tt('flipL'):tt('flipR');
 return tt('magnet')+' '+tt('sides')[a.side]+' '+(a.idx+1);
};
const fmtSigned=v=>Number.isFinite(v)?(v>=0?'+':'')+v.toFixed(1):'—';

let enabled=false, coachWorker=null, coachJob=0, inflightKey='', lastBundle=null, lastKey='', lastStateDetail=null, computeMode='worker';
const PREF_KEY='flip4m.coach.enabled.v1';
try{enabled=localStorage.getItem(PREF_KEY)==='1';}catch(_){}

function stopCoachWorker(){
 coachJob++;inflightKey='';
 if(coachWorker){coachWorker.terminate();coachWorker=null;}
}

function workerScriptURL(){
 const tag=doc.querySelector('script[data-engine-ui]');
 return tag?new URL('f4m-worker.js',tag.src):null;
}

function runBackgroundCoach(detail){
 const E=root.F4M, Sim=root.F4MSim;
 if(!enabled||!detail||!detail.state||detail.finished||detail.state.result||!E)return;
 const sKey=E.key(detail.state);
 if((lastBundle&&lastBundle.report?.stateKey===sKey)||inflightKey===sKey)return;
 stopCoachWorker();
 const myJob=++coachJob;
 inflightKey=sKey;
 const badge=$('coachWorkerBadge');
 if(badge)badge.textContent=tt('thinking');
 const options={mode:'time',ms:220,depth:4};
 const dcc={guard:12,gs:true,mr:true,thrift:true,path:true,evalHistory:(detail.evalHistory||[])};
 const onDone=(bundle,mode)=>{
  if(myJob!==coachJob)return;
  inflightKey='';
  if(coachWorker){coachWorker.terminate();coachWorker=null;}
  lastBundle=bundle;lastKey=sKey;computeMode=mode;
  renderCoach(lastStateDetail);
 };
 const fallbackRun=()=>{
  if(!Sim||myJob!==coachJob)return;
  setTimeout(()=>{
   if(myJob!==coachJob)return;
   try{
    const bundle=Sim.decide(E.copy(detail.state),{mode:'time',ms:32,depth:2},dcc);
    onDone(bundle,'fallback');
   }catch(_){inflightKey='';}
  },0);
 };
 const url=workerScriptURL();
 if(typeof Worker==='undefined'||!url){fallbackRun();return;}
 try{
  coachWorker=new Worker(url);
  coachWorker.onmessage=e=>{
   const d=e.data;
   if(d.id!==myJob)return;
   if(d.type==='result'){onDone(d.answer,'worker');}
   else if(d.type==='error'){if(coachWorker){coachWorker.terminate();coachWorker=null;}fallbackRun();}
  };
  coachWorker.onerror=()=>{if(coachWorker){coachWorker.terminate();coachWorker=null;}fallbackRun();};
  coachWorker.postMessage({id:myJob,kind:'coach',state:E.copy(detail.state),options,dcc});
 }catch(_){
  if(coachWorker){coachWorker.terminate();coachWorker=null;}
  fallbackRun();
 }
}

function computeTurningPoints(detail){
 const E=root.F4M;
 if(!detail||!Array.isArray(detail.states)||detail.states.length<3||!E)return [];
 const {states,moves,records}=detail;
 const items=[];
 let prevRedEval=E.evaluate(states[0],1);
 for(let i=1;i<states.length;i++){
  const s=states[i], mv=moves[i-1], rec=records?.[i-1];
  const an=rec?.analysis;
  const side=states[i-1].curPlayer;
  let redEval;
  if(an?.dcc?.selected&&Number.isFinite(an.dcc.selected.score)){
   const sc=Math.max(-500,Math.min(500,an.dcc.selected.score));
   redEval=side===1?sc:-sc;
  }else{
   redEval=s.result===1?500:s.result===2?-500:Math.max(-500,Math.min(500,E.evaluate(s,1)));
  }
  const swing=redEval-prevRedEval;
  const absSwing=Math.abs(swing);
  let tag='', priority=absSwing;
  if(s.result===1||s.result===2){tag=tt('tpWin');priority=10000;}
  else if(an?.dcc?.changed){tag=tt('tpDiverge');priority=Math.max(priority,260);}
  else if(mv?.type==='flip'){tag=tt('tpFlip');priority=Math.max(priority,180+absSwing);}
  else if(mv?.type==='magnet'){tag=tt('tpMagnet');priority=Math.max(priority,160+absSwing);}
  else if(absSwing>=45){tag=tt('tpSwing');}
  if(tag){
   items.push({ply:i,side,move:mv,tag,swing,priority,redEval});
  }
  prevRedEval=redEval;
 }
 items.sort((a,b)=>b.priority-a.priority||a.ply-b.ply);
 return items.slice(0,4).sort((a,b)=>a.ply-b.ply);
}

function renderCoach(detail){
 const panel=$('coachPanel'), toggle=$('coachToggle');
 if(!panel||!toggle)return;
 toggle.setAttribute('aria-pressed',String(enabled));
 toggle.setAttribute('aria-expanded',String(enabled));
 toggle.textContent='◈ '+tt(enabled?'on':'off');
 panel.hidden=!enabled;
 if(!enabled)return;

 const titleEl=$('coachTitleText');if(titleEl)titleEl.textContent=tt('title');
 const refBtn=$('coachRefresh');if(refBtn)refBtn.textContent=tt('analyzeNow');
 const evalLbl=$('coachEvalLabel');if(evalLbl)evalLbl.textContent=tt('evalLabel');
 const entLbl=$('coachEntropyLabel');if(entLbl)entLbl.textContent=tt('entropyLabel');
 const tpLbl=$('coachTurningTitle');if(tpLbl)tpLbl.textContent=tt('turningTitle');

 const E=root.F4M;
 if(!detail||!detail.state||!E)return;
 const s=detail.state;
 const audit=E.rotationAudit(s);

 // 1. Live Rotation & Threat Radar (always fresh, < 0.5 ms)
 const radar=$('coachRadar');
 if(radar){
  const alerts=[];
  const p=s.curPlayer, q=3-p;
  if(audit.dropWins[p].length)alerts.push({sev:'warn',msg:tt('dropAlertSelf').replace('{cols}',audit.dropWins[p].map(c=>c+1).join(', '))});
  if(audit.dropWins[q].length)alerts.push({sev:'alert',msg:tt('dropAlertOpp').replace('{cols}',audit.dropWins[q].map(c=>c+1).join(', '))});
  const selfFlipDirs=[];
  if(s.tokens[p].flip>0){if(audit.flipWinCCW===p)selfFlipDirs.push('↶');if(audit.flipWinCW===p)selfFlipDirs.push('↷');}
  if(selfFlipDirs.length)alerts.push({sev:'warn',msg:tt('flipAlertSelf').replace('{dir}',selfFlipDirs.join(' / '))});
  const oppFlipDirs=[];
  if(s.tokens[q].flip>0){if(audit.flipWinCCW===q)oppFlipDirs.push('↶');if(audit.flipWinCW===q)oppFlipDirs.push('↷');}
  if(oppFlipDirs.length)alerts.push({sev:'alert',msg:tt('flipAlertOpp').replace('{dir}',oppFlipDirs.join(' / '))});

  const topAlert=alerts.find(a=>a.sev==='alert')||alerts[0]||null;
  radar.className='coach-radar'+(topAlert?' '+topAlert.sev:'');
  const summary=tt('radarSummary')
   .replace('{t1}',audit.threatsNow[1]).replace('{t2}',audit.threatsNow[2])
   .replace('{r1}',audit.threatsAfterFlip[1]).replace('{r2}',audit.threatsAfterFlip[2])
   .replace('{v}',Math.round(audit.volatilityMax*100));
  radar.replaceChildren();
  const h=doc.createElement('strong');
  h.textContent=topAlert?(topAlert.msg):tt('radarOk');
  const pEl=doc.createElement('span');
  pEl.textContent=summary;
  radar.append(h,pEl);
 }

 // 2. Eval + Entropy + Candidates from latest bundle matching state (or static eval fallback)
 const sKey=E.key(s);
 const bundle=(detail.lastStats&&detail.lastStats.report?.stateKey===sKey)?detail.lastStats:(lastBundle&&lastBundle.report?.stateKey===sKey?lastBundle:null);
 const redEvalStatic=E.evaluate(s,1);
 let displayRedEval=redEvalStatic;
 let depthTxt='0', nodesTxt='—', entPct=50, entBits='—', regimeKey='regimeBalanced', effTxt='';
 if(bundle){
  const r=bundle.report, dc=bundle.dcc, sel=dc?.selected;
  if(sel&&Number.isFinite(sel.score)){
   displayRedEval=r.rootPlayer===1?sel.score:-sel.score;
  }
  depthTxt=String(r.depth??0);
  nodesTxt=Number(r.nodes||0).toLocaleString();
  const rd=dc?.rdcc;
  if(rd){
   entPct=Math.round((rd.entropyNorm||0)*100);
   entBits=(rd.entropyBits||0).toFixed(2)+' b';
   regimeKey=rd.regime==='sharp'?'regimeSharp':rd.regime==='stagnant'?'regimeStagnant':rd.regime==='volatile'?'regimeVolatile':'regimeBalanced';
   effTxt=(rd.effectiveChoices||1).toFixed(1)+' '+tt('effChoices');
  }
 }
 const badge=$('coachWorkerBadge');
 if(badge)badge.textContent='rDCC v4b · '+(computeMode==='fallback'?tt('fallback'):tt('worker'))+' · d'+depthTxt;

 const redShare=Math.max(6,Math.min(94,50+Math.tanh(displayRedEval/180)*44));
 const evalVal=$('coachEvalValue');
 if(evalVal){
  evalVal.textContent=Math.abs(displayRedEval)>=997952?(displayRedEval>0?'WIN (R)':'WIN (Y)'):(displayRedEval>=0?'+':'')+Math.round(displayRedEval);
 }
 const barR=$('coachEvalRed'), barY=$('coachEvalYel');
 if(barR&&barY){barR.style.width=redShare.toFixed(1)+'%';barY.style.width=(100-redShare).toFixed(1)+'%';}
 const evalSub=$('coachEvalSub');
 if(evalSub)evalSub.textContent=tt('depth')+' '+depthTxt+' · '+tt('nodes')+' '+nodesTxt;

 const entVal=$('coachEntropyValue');
 if(entVal)entVal.textContent=entBits+' ('+entPct+'%)';
 const entFill=$('coachEntropyFill');
 if(entFill)entFill.style.width=entPct+'%';
 const entSub=$('coachEntropySub');
 if(entSub)entSub.textContent=tt(regimeKey)+(effTxt?' · '+effTxt:'');

 // 3. Why rDCC chose / rejected trap + Top 3 candidates
 const expBox=$('coachExplain'), candsBox=$('coachCands');
 if(expBox&&candsBox){
  candsBox.replaceChildren();
  if(!bundle){
   expBox.textContent=detail.finished?tt('explainWait'):tt('thinking');
  }else{
   const r=bundle.report, dc=bundle.dcc, rd=dc?.rdcc||{}, tr=rd.trapRejected;
   let line='';
   if(dc.reason==='proven-result-protected'){
    line=tt('explainForced');
   }else if(tr&&tr.kind==='dcc-override'){
    const drv=tr.driver==='rotation-stability'?tt('drvRot'):tr.driver==='magnet-robustness'?tt('drvMag'):tt('drvThrift');
    line=tt('explainOverride')
     .replace('{raw}',fmtMove(tr.rawMove)).replace('{dcc}',fmtMove(tr.dccMove))
     .replace('{driver}',drv).replace('{gs}',fmtSigned(tr.gsGain))
     .replace('{mr}',fmtSigned(tr.mrGain)).replace('{th}',fmtSigned(tr.thriftGain));
   }else if(tr&&tr.kind==='tactical-trap-filtered'){
    line=tt('explainTrap')
     .replace('{raw}',fmtMove(tr.rawMove)).replace('{dcc}',fmtMove(tr.dccMove))
     .replace('{trapKind}',tr.oppFlipWin?tt('trapFlip'):tt('trapDrop'));
   }else{
    line=tt('explainAgree')
     .replace('{dcc}',fmtMove(dc.selected?.move))
     .replace('{h}',String(entPct)).replace('{regime}',tt(regimeKey)).replace('{d}',depthTxt);
   }
   expBox.replaceChildren();
   const sp=doc.createElement('span');sp.textContent=line;
   expBox.append(sp);

   const sorted=(r.candidates||[]).slice().sort((a,b)=>b.score-a.score||a.order-b.order).slice(0,3);
   const rawId=bundle.classical?.selected?.id, dccId=dc.selected?.id;
   for(const c of sorted){
    const row=doc.createElement('div');row.className='coach-cand'+(c.id===dccId?' best':'');
    const left=doc.createElement('div');left.className='coach-cand-left';
    const mvName=doc.createElement('strong');mvName.textContent=fmtMove(c.move);left.append(mvName);
    if(c.id===dccId){const tg=doc.createElement('span');tg.className='coach-tag rdcc';tg.textContent=tt('tagRdcc');left.append(tg);}
    if(c.id===rawId&&c.id!==dccId){const tg=doc.createElement('span');tg.className='coach-tag';tg.textContent=tt('tagRaw');left.append(tg);}
    if(c.sensors?.oppFlipWin){const tg=doc.createElement('span');tg.className='coach-tag trap';tg.textContent=tt('tagTrap');left.append(tg);}
    else if(c.safe){const tg=doc.createElement('span');tg.className='coach-tag';tg.textContent=tt('tagSafe');left.append(tg);}
    const right=doc.createElement('span');right.className='coach-cand-right';
    const rk=dc.ranks?.find(x=>x.id===c.id);
    const scTxt=Math.abs(c.score)>=997952?(c.score>0?'WIN':'LOSS'):Math.round(c.score);
    right.textContent=scTxt+(rk?' · GS '+fmtSigned(rk.gs):'');
    row.append(left,right);
    candsBox.append(row);
   }
  }
 }

 // 4. Post-Game / Running Turning Points Summary
 const tpList=$('coachTurningList');
 if(tpList){
  tpList.replaceChildren();
  const tps=computeTurningPoints(detail);
  if(!tps.length){
   const empty=doc.createElement('p');empty.className='tiny';empty.style.margin='0';empty.textContent=tt('turningEmpty');
   tpList.append(empty);
  }else{
   for(const tp of tps){
    const btn=doc.createElement('button');btn.type='button';btn.className='coach-tp';
    const left=doc.createElement('span');
    left.textContent='#'+tp.ply+' · '+(tp.side===1?tt('red'):tt('yellow'))+' · '+fmtMove(tp.move)+' ';
    const sm=doc.createElement('small');sm.textContent='— '+tp.tag;left.append(sm);
    const right=doc.createElement('span');right.className='coach-tp-delta';
    right.textContent='Δ '+(tp.swing>=0?'+':'')+Math.round(tp.swing);
    btn.append(left,right);
    btn.onclick=()=>{if(root.F4MLab?.navigate)root.F4MLab.navigate(tp.ply);};
    tpList.append(btn);
   }
  }
 }
}

function setEnabled(next){
 enabled=!!next;
 try{localStorage.setItem(PREF_KEY,enabled?'1':'0');}catch(_){}
 if(!enabled)stopCoachWorker();
 renderCoach(lastStateDetail);
 if(enabled&&lastStateDetail)runBackgroundCoach(lastStateDetail);
}

function wire(){
 const toggle=$('coachToggle');
 if(toggle)toggle.addEventListener('click',()=>setEnabled(!enabled));
 const refresh=$('coachRefresh');
 if(refresh)refresh.addEventListener('click',()=>{
  lastBundle=null;lastKey='';
  if(lastStateDetail)runBackgroundCoach(lastStateDetail);
 });
 const outCoach=$('outcomeCoach');
 if(outCoach)outCoach.addEventListener('click',()=>{
  setEnabled(true);
  $('coachPanel')?.scrollIntoView({block:'nearest',behavior:'smooth'});
 });
 doc.addEventListener('f4m:state',e=>{
  lastStateDetail=e.detail;
  const sKey=root.F4M?.key(e.detail?.state)||'';
  if(e.detail?.lastStats&&e.detail.lastStats.report?.stateKey===sKey){
   lastBundle=e.detail.lastStats;lastKey=sKey;
  }
  if(e.detail?.lastComputeMode)computeMode=e.detail.lastComputeMode;
  renderCoach(lastStateDetail);
  if(enabled&&!e.detail?.thinking&&!e.detail?.finished){
   if(lastKey!==sKey&&inflightKey!==sKey)runBackgroundCoach(lastStateDetail);
  }
 });
 doc.addEventListener('f4m:analysis',e=>{
  if(e.detail?.bundle){
   lastBundle=e.detail.bundle;
   lastKey=e.detail.bundle.report?.stateKey||'';
   if(e.detail.computeMode)computeMode=e.detail.computeMode;
   renderCoach(lastStateDetail);
  }
 });
 doc.addEventListener('f4m:language',()=>renderCoach(lastStateDetail));
 root.addEventListener('pagehide',stopCoachWorker);
 root.F4MCoach=Object.freeze({
  isEnabled:()=>enabled,
  setEnabled,
  toggle:()=>setEnabled(!enabled),
  refresh:()=>{lastBundle=null;lastKey='';if(lastStateDetail)runBackgroundCoach(lastStateDetail);},
  getTurningPoints:()=>computeTurningPoints(lastStateDetail)
 });
 renderCoach(lastStateDetail);
}

if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',wire,{once:true});else wire();
})(window);
