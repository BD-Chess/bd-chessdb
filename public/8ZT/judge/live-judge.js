/* 8zTrade Morning Judge live receiver v1.0.0. Same-origin browser memory only. */
(() => {
  'use strict';
  const VERSION='8Z_MORNING_BRIDGE_1', CHANNEL='8ztrade-morning-judge-v1';
  const finite=x=>typeof x==='number' && Number.isFinite(x);
  const safe=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function validPacket(p,client,now) {
    if(!p || p.type!=='SNAPSHOT' || p.protocol!==VERSION || p.client!==client || !['r1','r2'].includes(p.release))return false;
    if(typeof p.instance!=='string' || !/^[a-zA-Z0-9_-]{8,100}$/.test(p.instance))return false;
    if(!Number.isSafeInteger(p.serial) || p.serial<1 || !Number.isSafeInteger(p.epoch) || p.epoch<1 ||
       !Number.isSafeInteger(p.sourceSeq) || p.sourceSeq<0 || !finite(p.sourceAt) || p.sourceAt>now+5000 ||
       !finite(p.sentAt) || p.sentAt>now+5000 || !finite(p.exchangeTs) ||
       !(p.marketAt===null || finite(p.marketAt)) || typeof p.session!=='string' || p.session.length>8000)return false;
    if(typeof p.path!=='string' || !new RegExp('^/8zt/'+p.release+'(?:/(?:index\\.html)?)?$','i').test(p.path))return false;
    if(!Array.isArray(p.rows) || p.rows.length!==(p.release==='r1'?11:16))return false;
    return p.rows.every((r,i)=>r && r.release===(p.release==='r1'?'R1f':'R2.3.1') &&
      r.engine===(i<12?'S'+i:'C'+(i-12)) && /^LANE_[012]$/.test(r.lane) &&
      ['capital','pnl','mtm','fees','funding','reported_cash','reported_equity','closed','maxdd'].every(k=>finite(r[k])) &&
      r.capital>0 && Number.isSafeInteger(r.closed) && r.closed>=0 && r.maxdd>=0 && r.fees>=0);
  }
  window.__8Z_JUDGE_LIVE_TEST__=Object.freeze({validPacket});
  if(!document.getElementById('livePanel') || !window.MJ)return;
  const $=id=>document.getElementById(id), M=window.MJ;
  const client=globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+Math.random().toString(36).slice(2);
  const sources=new Map(), selected={r1:'',r2:''};
  let channel=null, following=M.getRows().length===0, lastApply='', message='', lastLang='';
  const T=(sl,en)=>M.getLanguage()==='sl'?sl:en;
  const num=(x,n=2)=>finite(x)?x.toLocaleString(M.getLanguage()==='sl'?'sl-SI':'en-US',{maximumFractionDigits:n}):'—';
  const key=p=>p.release+':'+p.instance;
  const chosen=()=>['r1','r2'].map(r=>sources.get(selected[r])).filter(Boolean);
  function onPacket(p) {
    if(!validPacket(p,client,Date.now()))return;
    const k=key(p), old=sources.get(k);
    if(old && p.serial<=old.serial)return;
    // Drop contradictory source sequence metadata; genuine resets must increment epoch.
    if(old && (p.epoch<old.epoch || (p.epoch===old.epoch && (p.session!==old.session || p.sourceSeq<old.sourceSeq))))return;
    if(sources.size>=16 && !sources.has(k))return;
    sources.set(k,p);
    if(!selected[p.release])selected[p.release]=k;
    paint();
  }
  function apply() {
    if(!following)return;
    const list=chosen();if(!list.length)return;
    const fingerprint=list.map(p=>key(p)+':'+p.serial).join('|');
    if(fingerprint===lastApply)return;
    lastApply=fingerprint;
    const rows=list.flatMap(p=>p.rows.map(r=>({...r,provenance:String(r.provenance||'').slice(0,5000)+
      ' / bridge '+p.instance+' / epoch '+p.epoch+' / event '+p.sourceSeq+' / captured '+new Date(p.sourceAt).toISOString()+
      ' / '+(p.mode==='replay'?'REPLAY':'PAPER')+' / SOURCE SNAPSHOT, NOT A STATISTICAL SERIES'})));
    M.liveApply(rows,list.map(p=>({instance:p.instance,epoch:p.epoch,session:p.session,sourceSeq:p.sourceSeq,sourceAt:p.sourceAt,path:p.path,mode:p.mode})));
  }
  function paint() {
    const lang=M.getLanguage(), now=Date.now();
    if(lastLang!==lang) {
      lastLang=lang;
      $('liveHelp').textContent=T('Odpri sodnika v istem brskalniku in profilu kot odklenjeni areni. Povezava bere samo rezultate; podatkov ne pošilja na strežnik. Izberi zavihek pri vsaki izdaji.','Open Judge in the same browser and profile as the unlocked arenas. The connection only reads results; it sends no account data to a server. Select a tab for each release.');
      $('liveLimits').textContent=T('Že odprti zavihki iz časa pred to objavo še nimajo povezave. Med nočnim tekom jih ne osvežuj: najprej shrani njihove izvoze in jih uvozi spodaj. Nova povezava se vključi ob naslednjem običajnem odprtju arene po odklepu. Odprtje novega zavihka arene začne ločeno sejo. R1 nima obnovljivega začetka teka; R2 čas je stenski čas seje, vključno s pripravo. Celoten promet, povprečna izpostavljenost, bruto izgube posameznih nog in statistična mreža niso v sedanji telemetriji. Ostanejo nedoločeni do dopolnitve. Vir f* je prijavljeni podatek arene, ne ponovno preverjen izračun sodnika. R1 legacy oznaka LANE_0 ni dokaz paritete z R2. Druge naprave, profili ali drugačen origin ne delijo teh živih podatkov.','Tabs opened before this deployment do not contain the bridge. Do not refresh them during the overnight run: save their exports first and import them below. The bridge starts on the next normal arena load after unlocking. Opening a new arena tab starts a separate session. R1 has no recoverable run start; R2 duration is wall time including setup. Complete turnover, mean exposure, gross per-leg losses and statistical time series are absent from current telemetry and remain unknown until supplied. Source f* is arena-reported, not independently recomputed by Judge. The R1 legacy LANE_0 label does not prove parity with R2. Other devices, browser profiles or origins do not share these live results.');
    }
    for(const release of ['r1','r2']) {
      const options=Array.from(sources.entries()).filter(([,p])=>p.release===release), suffix=release.toUpperCase();
      const select=$('liveSource'+suffix), current=selected[release];
      const optionHTML='<option value="">'+T('Čakanje na odklenjeno areno','Waiting for an unlocked arena')+'</option>'+options.map(([k,p])=>'<option value="'+safe(k)+'">'+safe(p.venue+' · '+p.symbols+' · '+p.instance.slice(0,8))+'</option>').join('');
      if(select.dataset.options!==optionHTML){select.innerHTML=optionHTML;select.dataset.options=optionHTML;}select.value=current;
      const p=sources.get(current), status=$('live'+suffix);
      if(!p) {status.className='status muted';status.textContent=T('Ni posnetka. Arena mora biti odprta in odklenjena na ','No snapshot. Arena must be open and unlocked on ')+location.origin;continue;}
      const age=Math.max(0,(now-p.sourceAt)/1000), market=p.marketAt===null?null:Math.max(0,(now-p.marketAt)/1000);
      const stale=age>10 || market===null || market>15;
      status.className='status '+(stale?'warning':'positive');
      status.textContent=(stale?T('STAR / MIRUJOČ POSNETEK','STALE / IDLE SNAPSHOT'):T('POVEZANO','CONNECTED'))+
        ' · '+(p.mode==='replay'?'REPLAY':'PAPER')+' · '+T('posnetek ','snapshot ')+num(age,1)+' s · '+T('dogodek ','event ')+num(market,1)+' s'+
        '\n'+T('Dogodkovni števec ','Event sequence ')+p.sourceSeq+' · '+T('epoha ','epoch ')+p.epoch+
        (options.length>1?'\n'+T('Več zavihkov: uporabljen je samo izbrani.','Multiple tabs: only the selected one is used.'):'')+
        (p.adapterError?'\n'+T('Napaka opazovalca: ','Observer error: ')+String(p.adapterError).slice(0,180):'');
    }
    $('liveFollow').textContent=following?T('Živo spremljanje vključeno','Live following enabled'):T('Uporabi živa posnetka','Use live snapshots');
    $('liveFreeze').disabled=!following || !chosen().length;
    $('liveDownload').disabled=!chosen().length;
    $('liveMessage').textContent=message || (following?T('Samodejna osvežitev približno vsaki 2 sekundi. Za urejanje zamrzni sodnikov posnetek; areni tečeta naprej.','Automatic refresh about every 2 seconds. Freeze the Judge snapshot to edit it; arenas continue running.'):T('Ročna revizija je zamrznjena. Zgornji pregled virov se še vedno osvežuje.','Manual audit is frozen. The source overview above continues updating.'));
    $('liveHead').innerHTML='<tr>'+[T('Vir / motor','Source / engine'),'Cash','R gross','MTM',T('Dejanski neto','Actual net'),'N',T('Win %','Win %'),'DD %',T('Vir f* bps','Source f* bps')].map(x=>'<th>'+x+'</th>').join('')+'</tr>';
    $('liveRows').innerHTML=chosen().flatMap(p=>p.rows.map((r,i)=>'<tr><td>'+safe(r.release+' '+r.engine)+'<small>'+safe(p.release==='r1'?'legacy':r.lane)+'</small></td><td>'+num(r.reported_cash)+'</td><td>'+num(r.pnl)+'</td><td class="'+(r.mtm<0?'negative':'positive')+'">'+num(r.mtm)+'</td><td>'+num(r.reported_equity-r.capital)+'</td><td>'+num(r.closed,0)+'</td><td>'+num(r.win_pct)+'</td><td>'+num(r.maxdd)+'</td><td>'+num(p.info?.[i]?.reportedFStar,3)+'</td></tr>')).join('') || '<tr><td colspan="9">'+T('Čakanje na podatke R1 / R2.','Waiting for R1 / R2 data.')+'</td></tr>';
    apply();
  }
  function stopFollowing() {
    following=false;lastApply='';
    if(M.isLive())M.liveFreeze();
    paint();
  }
  $('liveFollow').onclick=()=>{
    if(!following && M.getRows().length && !confirm(T('Nadomestim trenutno ročno revizijo z živima posnetkoma? Pred tem jo lahko izvoziš.','Replace the current manual audit with live snapshots? You can export it first.')))return;
    following=true;lastApply='';message='';paint();
  };
  $('liveFreeze').onclick=()=>{message=T('Posnetek je zamrznjen za dopolnitev. Noben ukaz ni bil poslan arenama.','Snapshot frozen for completion. No command was sent to either arena.');stopFollowing();};
  ['r1','r2'].forEach(r=>$('liveSource'+r.toUpperCase()).onchange=e=>{selected[r]=e.target.value;lastApply='';paint();});
  // Capture before the existing import/edit actions; never overwrite a manual review behind the user.
  for(const id of ['import','demo','add','remove','clear','file'])$(id)?.addEventListener('click',()=>{following=false;if(M.isLive())M.liveFreeze();},true);
  $('liveDownload').onclick=()=>{
    const payload={schema:'8Z_MORNING_LIVE_SNAPSHOT_1',exportedUTC:new Date().toISOString(),origin:location.origin,snapshots:chosen()};
    const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download='8zTrade_Live_Source_Snapshot.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
  };
  if(typeof BroadcastChannel==='undefined') {
    following=false;message=T('Ta brskalnik nima BroadcastChannel. Uporabi ročni uvoz spodaj.','This browser has no BroadcastChannel. Use manual import below.');
  }else {
    channel=new BroadcastChannel(CHANNEL);channel.addEventListener('message',e=>onPacket(e.data));
    const hello=()=>channel.postMessage({protocol:VERSION,type:'HELLO',client});hello();setInterval(hello,3000);
    window.addEventListener('pagehide',()=>channel.postMessage({protocol:VERSION,type:'BYE',client}));
  }
  setInterval(paint,2000);paint();
})();
