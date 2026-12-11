/* 8zTrade Morning Judge bridge v1.0.0. BD seed / OpenAI implementation.
   Passive account observer. No engine commands, network, storage or secret export. */
(() => {
  'use strict';
  const VERSION = '8Z_MORNING_BRIDGE_1', CHANNEL = '8ztrade-morning-judge-v1';
  const finite = x => typeof x === 'number' && Number.isFinite(x);
  const number = x => finite(x) ? x : null;
  const text = x => typeof x === 'string' || typeof x === 'number' ? String(x).slice(0,180) : '';
  const engine = s => s < 12 ? 'S' + s : 'C' + (s - 12);
  const uuid = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
  function baseRow(release, id, lane) {
    return {release, engine:id, lane:'LANE_' + lane, pnl_basis:'gross', price_basis:'fills',
      integrity:'unknown', flat_start:'no', out_of_sample:'no', stats_kind:'none', risk_matched:'no', dsr_iid:'no'};
  }
  function validate(rows) {
    for (const r of rows) {
      for (const k of ['capital','pnl','mtm','fees','funding','reported_cash','reported_equity','closed','maxdd'])
        if (!finite(r[k])) throw Error('Invalid source field: ' + k);
      if (r.capital <= 0 || !Number.isSafeInteger(r.closed) || r.closed < 0 || r.maxdd < 0 || r.fees < 0)
        throw Error('Invalid source ledger');
    }
    return rows;
  }
  function decodeR1(snapshot, meta) {
    if (snapshot?.magicVersion !== 80201 || snapshot.slotCount !== 11 || !Array.isArray(snapshot.rows) || snapshot.rows.length !== 11)
      throw Error('Unsupported R1 ABI');
    const rows = snapshot.rows.map((v, s) => {
      if (v.strategy_id !== s) throw Error('R1 slot order');
      const cap = Number(meta.capitals?.[s]), lev = Number(meta.leverages?.[s]);
      const r = Object.assign(baseRow('R1f', 'S' + s, 0), {
        capital:cap >= 1 ? cap : number(meta.capital), leverage:lev > 0 ? lev : number(meta.leverage),
        pnl:number(v.realized_pnl_gross), mtm:number(v.unrealized_pnl_total),
        fees:number(v.cumulative_fees), funding:number(v.cumulative_signed_funding),
        reported_cash:number(v.cash), reported_equity:number(v.equity),
        closed:number(v.closed_trades_count), win_pct:number(v.win_rate_pct), maxdd:number(v.max_drawdown_pct),
        reported_sharpe:number(v.sharpe_est), hours:null,
        provenance:'R1 ABI 80201 / live JS snapshot; legacy execution is not equivalent to R2 LANE_0; duration unavailable'
      });
      if (v.long_qty === 0 && v.short_qty === 0 && v.unrealized_pnl_total === 0) {r.open_notional=0; r.gross_loss=0;}
      return r;
    });
    return validate(rows);
  }
  function decodeR2(lbBuffer, tgBuffer, meta) {
    if (!(lbBuffer instanceof ArrayBuffer) || lbBuffer.byteLength !== 3136 ||
        !(tgBuffer instanceof ArrayBuffer) || tgBuffer.byteLength !== 1024) throw Error('Unsupported R2 buffer size');
    const lb = new Float64Array(lbBuffer), tg = new DataView(tgBuffer);
    if (lb[0] !== 80202 || lb[1] !== 16 || !finite(lb[2]) || !Number.isSafeInteger(lb[3])) throw Error('Unsupported R2 ABI');
    const rows = [], info = [];
    for (let s=0; s<16; s++) {
      const b=8+s*24, t=s*64, pack=lb[b+4];
      if (lb[b] !== s || tg.getUint16(t,true) !== s || !Number.isInteger(pack) || pack < 0 || pack > 0xffffffff)
        throw Error('Invalid R2 slot or lane');
      const lane=(pack >>> 8)&15;
      if (lane>2) throw Error('Unsupported R2 lane');
      const derived=lb[b+8]-lb[b+9]+lb[b+11]-lb[b+12];
      const captured=meta.capital, configMatches=finite(captured) && Math.abs(derived-captured)<=Math.max(.02,captured*1e-6);
      const manifest=meta.manifests?.[s], m=typeof manifest==='object' && manifest ? manifest : {};
      const activeProfile=number(lb[b+2]);
      const profile=text(activeProfile)+' / '+text(m.profile_code ?? m.profileCode);
      const configHash=text(m.configHashHex ?? m.config_hash_fnv64 ?? m.configHashFnv64);
      const r=Object.assign(baseRow('R2.3.1',engine(s),lane),{
        capital:configMatches?captured:derived, leverage:number(meta.leverage),
        pnl:number(lb[b+9]), mtm:number(lb[b+10]), fees:number(lb[b+11]), funding:number(lb[b+12]),
        reported_cash:number(lb[b+8]), reported_equity:number(lb[b+13]),
        closed:tg.getUint32(t+8,true), win_pct:number(lb[b+16]), maxdd:number(lb[b+14]),
        hours:finite(meta.hours) && meta.hours>0?meta.hours:null,
        provenance:'R2 ABI 80202 / PRIMARY / session '+text(meta.session)+' / profile '+profile+' / config '+configHash+
          ' / capital '+(configMatches?'confirmed config':'derived ledger')+' / wall duration includes setup; no equity series'
      });
      if (lb[b+6]===0 && lb[b+7]===0 && lb[b+10]===0) {r.open_notional=0; r.gross_loss=0;}
      rows.push(r);
      info.push({engine:r.engine, lane:r.lane, profile, activeProfile, configHash, manifestScope:'last received manifest; active numeric profile from snapshot',
        reportedFStar:number(lb[b+20]), gridMinutes:tg.getUint32(t+4,true),
        reportedGridLCB:tg.getUint32(t+20,true)&1?null:number(tg.getFloat64(t+32,true)),
        flags:number(lb[b+23]), capitalBasis:configMatches?'confirmed_config':'derived_ledger'});
    }
    return {rows:validate(rows),info,eventSeq:lb[3],exchangeTs:lb[2],health:lb[6]};
  }
  // Pure, bounded decoders are exposed for reproducible adapter tests.
  window.__8Z_MORNING_BRIDGE__=Object.freeze({version:VERSION,decodeR1,decodeR2});
  const release=document.currentScript?.dataset.arena;
  if (!['r1','r2'].includes(release) || typeof BroadcastChannel==='undefined') return;
  const instance=uuid(), channel=new BroadcastChannel(CHANNEL), listeners=new Map();
  let latest=null, serial=0, epoch=0, signature='', lastSeq=-1, marketAt=null, lastEvent=-1, error='';
  const unlocked=()=>window.__8Z_SHIELD_BOOT_STATUS__?.unlocked===true && window.__8Z_SHIELD_BOOT_STATUS__?.wasmSha256Verified===true;
  function publish() {
    if (!unlocked() || !latest) return;
    const now=Date.now();
    for (const [client,seen] of listeners) {
      if (now-seen>12000) {listeners.delete(client);continue;}
      channel.postMessage({type:'SNAPSHOT',protocol:VERSION,client,instance,release,
        ...latest, serial, sentAt:now, adapterError:error});
    }
  }
  channel.addEventListener('message',event=>{
    const m=event.data;
    if (m?.protocol!==VERSION || typeof m.client!=='string' || !/^[a-zA-Z0-9_-]{8,100}$/.test(m.client)) return;
    if(m.type==='HELLO') {if(listeners.size>=8 && !listeners.has(m.client))return;listeners.set(m.client,Date.now());publish();}
    else if(m.type==='BYE') listeners.delete(m.client);
  });
  function accept(rows,info,sourceSeq,exchangeTs,identity,meta) {
    const now=Date.now();
    if (!Number.isSafeInteger(sourceSeq) || sourceSeq<0 || !finite(exchangeTs)) throw Error('Invalid source clock');
    if (identity!==signature || sourceSeq<lastSeq) {epoch++; signature=identity;lastEvent=-1;marketAt=null;}
    if(sourceSeq!==lastEvent){marketAt=now;lastEvent=sourceSeq;}
    lastSeq=sourceSeq;
    latest={rows,info,sourceSeq,exchangeTs,sourceAt:now,marketAt,epoch,session:identity,
      path:location.pathname,observedAt:meta.observedAt,venue:meta.venue, symbols:meta.symbols,
      mode:meta.mode || 'paper',sourceNotes:meta.notes || '',recording:meta.recording===true};
    serial++; error='';
  }
  if (release==='r1') {
    let previous='', observedAt=Date.now();
    setInterval(()=>{
      if(!unlocked())return;
      try {
        const i=window.__8Z_ARENA_INTERNALS__, s=i?.appState?.lastSnapshot;
        if(!s)return;
        const meta={capital:i.appState.initialCapital,leverage:i.appState.leverage,
          capitals:globalThis.__8zStratCap,leverages:globalThis.__8zStratLev};
        const identity=[i.feed?.exchangeKey,i.feed?.targetPair,JSON.stringify(meta)].join('|');
        const key=identity+'|'+s.globalEventSeq+'|'+s.lastTimestampMs;
        if(key===previous)return;
        if(identity!==signature || s.globalEventSeq<lastSeq)observedAt=Date.now();
        accept(decodeR1(s,meta),[],s.globalEventSeq,s.lastTimestampMs,identity,{
          observedAt,venue:text(i.feed?.exchangeKey),symbols:text(i.feed?.targetPair),
          notes:'R1 legacy execution; run duration and full turnover unavailable.'});
        previous=key;
      }catch(e){error=text(e.message);}
    },1000);
  } else {
    const NativeWorker=window.Worker;
    if(typeof NativeWorker!=='function')return;
    // Keep transfer lists and messages unchanged. Observer failure cannot block the worker.
    window.Worker=class MorningObservedWorker extends NativeWorker {
      constructor(...args) {
        super(...args);
        const ctx={config:{},pending:null,manifests:[],ready:false,session:'',observedAt:Date.now(),version:0,replaying:false};
        const originalPost=this.postMessage.bind(this);
        this.postMessage=(...postArgs)=>{
          const result=originalPost(...postArgs);
          try {
            const m=postArgs[0];
            if(unlocked() && ['INIT_WASM_R2','RESET_OR_UPDATE_ARENA_CONFIG'].includes(m?.type))
              ctx.pending={capital:number(m.initialCapital),leverage:number(m.leverage)};
            if(unlocked() && m?.type==='TAPE_REPLAY_LOCAL')ctx.replaying=true;
          }catch(e){error=text(e.message);}
          return result;
        };
        this.addEventListener('message',event=>{
          if(!unlocked())return;
          try {
            const m=event.data;
            if(['WASM_READY_R2','ARENA_RESET_COMPLETE'].includes(m?.type)) {
              if(m.type==='WASM_READY_R2' && m.abi!==80202)return;
              ctx.config=ctx.pending || ctx.config;ctx.pending=null;ctx.ready=true;
              ctx.session=text(m.sessionId);ctx.observedAt=Date.now();ctx.version++;
              if(Array.isArray(m.manifests))ctx.manifests=m.manifests;
            }
            if(m?.type==='SLOT_MANIFEST_UPDATED' && Number.isInteger(m.slotIdx) && m.slotIdx>=0 && m.slotIdx<16) {ctx.manifests[m.slotIdx]=m.manifest;ctx.version++;}
            if(m?.type==='TAPE_REPLAY_FINISHED') {ctx.replaying=!m.resumeLiveAfter;ctx.version++;}
            if(m?.type!=='TELEMETRY_SNAPSHOT_V2' || !ctx.ready || ctx.pending)return;
            const session=text(m.journalStats?.sessionId || ctx.session), start=Number(session.match(/_(\d{13})$/)?.[1]);
            const d=decodeR2(m.leaderboardBuf,m.timegridBuf,{...ctx.config,manifests:ctx.manifests,session,
              hours:finite(start) && start<=Date.now()? (Date.now()-start)/3600000:null});
            const id=session+'|'+ctx.version+'|'+d.info.map(x=>[x.profile,x.configHash,x.lane].join(':')).join(',');
            accept(d.rows,d.info,d.eventSeq,d.exchangeTs,id,{observedAt:ctx.observedAt,
              venue:text(m.venueKey),symbols:Array.isArray(m.triad)?m.triad.map(text).join(' / '):'',
              mode:ctx.replaying || session.includes('tape_replay')?'replay':'paper', recording:m.tapeStats?.recording,
              notes:m.shadowEnabled?'PRIMARY only; shadow is excluded from this snapshot.':'PRIMARY accounts'});
          }catch(e){error=text(e.message);}
        });
      }
    };
  }
  setInterval(()=>{
    publish();
    if(!unlocked() || !document.body || document.getElementById('8z-morning-judge-link'))return;
    const a=document.createElement('a');a.id='8z-morning-judge-link';a.href='/8zt/judge/';
    a.target='_blank';a.rel='noopener';a.textContent='Morning Judge ↗';
    a.title='Odpri sodnika / Open Judge — same browser, read-only';
    a.style.cssText='position:fixed;right:14px;bottom:14px;z-index:9000;background:#142b34;color:#85e7bb;border:1px solid #3c7263;border-radius:20px;padding:8px 14px;font:13px system-ui;text-decoration:none;box-shadow:0 3px 14px #0006';
    document.body.appendChild(a);
  },2000);
})();
