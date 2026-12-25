/* Flip4M rDCC v4b Policy & Entropy Telemetry (v4.0.0-rdcc-v4b).
 * Physical sensors (GS, MR, flip resilience C_n, thrift, depth stability) +
 * candidate Shannon entropy H and recursive L2/L3 regime estimation.
 * Bounded safety contract: NEVER overrides a forced win/loss or 1-move tactical blunder.
 * No consciousness or Elo verdict claimed.
 */
(function(root){'use strict';
const C=root.F4MClassical||(typeof require==='function'?require('./f4m-classical.js'):null);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

function path(values){
 const v=values.map(x=>x.score).filter(Number.isFinite);
 if(v.length<3)return {status:'unknown',samples:v.length,floor:null,volatility:null,recovery:null,bonus:0};
 const floor=Math.min(...v),vol=v.slice(1).reduce((a,b,i)=>a+Math.abs(b-v[i]),0)/(v.length-1);
 return {status:'complete',samples:v.length,floor,volatility:vol,recovery:v.at(-1)-floor,bonus:-clamp(vol/100,0,2)};
}

function computeEntropy(candidates){
 const finite=candidates.filter(m=>Number.isFinite(m.score)).slice().sort((a,b)=>b.score-a.score||a.order-b.order);
 const n=finite.length;
 if(n<=1)return {bits:0,norm:0,topGap:0,spread:0,effectiveChoices:n};
 const top=finite[0].score, second=finite[1].score;
 const topGap=top-second;
 // If there is a forced mate/loss at the root, entropy collapses to near-0.
 if(Math.abs(top)>=997952){
  const winning=finite.filter(m=>m.score>=997952).length;
  const bits=winning>1?Math.log2(winning):0;
  const maxBits=Math.log2(n);
  return {bits,norm:maxBits>0?clamp(bits/maxBits,0,1):0,topGap,spread:0,effectiveChoices:Math.max(1,winning)};
 }
 const k=Math.min(n,8), slice=finite.slice(0,k);
 const mean=slice.reduce((a,m)=>a+m.score,0)/k;
 const variance=slice.reduce((a,m)=>a+(m.score-mean)*(m.score-mean),0)/k;
 const spread=Math.sqrt(variance);
 // Fixed physical temperature scale (45 F4M points) so sharp positions yield low H and flat positions yield high H.
 const T=45;
 const exps=slice.map(m=>Math.exp(clamp((m.score-top)/T,-30,0)));
 const Z=exps.reduce((a,b)=>a+b,0)||1;
 let bits=0;
 for(const e of exps){const p=e/Z;if(p>1e-12)bits-=p*Math.log2(p);}
 const maxBits=Math.log2(k);
 return {bits,norm:maxBits>0?clamp(bits/maxBits,0,1):0,topGap,spread,effectiveChoices:Math.pow(2,bits)};
}

function computeRegime(entropy,evalHistory){
 const hist=Array.isArray(evalHistory)?evalHistory.filter(Number.isFinite):[];
 let histSpread=entropy.spread, regime='balanced', aggression=0.5;
 if(hist.length>=3){
  const rec=hist.slice(-4);
  const mn=rec.reduce((a,b)=>a+b,0)/rec.length;
  histSpread=Math.sqrt(rec.reduce((a,v)=>a+(v-mn)*(v-mn),0)/rec.length);
  const slope=rec[rec.length-1]-rec[0];
  aggression=clamp(0.5+(slope<=0?0.18:-0.12),0.1,0.9);
 }
 if(entropy.norm<0.32||entropy.topGap>=120)regime='sharp';
 else if(histSpread>160||entropy.spread>140)regime='volatile';
 else if(entropy.norm>0.72&&histSpread<35)regime='stagnant';
 else regime='balanced';
 return {regime,histSpread,aggression};
}

function select(report,config={}){
 const raw=C.select(report),best=raw.selected,guard=clamp(Number(config.guard??12),0,40);
 const weights={gs:config.gs!==false,mr:config.mr!==false,thrift:config.thrift!==false,path:config.path!==false};
 const entropy=computeEntropy(report.candidates||[]);
 const reg=computeRegime(entropy,config.evalHistory);
 const rdccMeta={
  version:'v4b',
  entropyBits:entropy.bits,
  entropyNorm:entropy.norm,
  effectiveChoices:entropy.effectiveChoices,
  topGap:entropy.topGap,
  spread:entropy.spread,
  regime:reg.regime,
  aggression:reg.aggression,
  trapRejected:null,
  rotationAudit:report.rotationAudit||null
 };
 const base={...raw,policy:'dcc',version:'4.0.0-rdcc-v4b',guard,weights,coverage:'unknown',ranks:[],rdcc:rdccMeta};
 if(!best)return {...base,reason:'terminal'};
 if(best.terminalResult||best.immediateWin||Math.abs(best.score)>=997952)return {...base,reason:'proven-result-protected'};
 if(!report.depth||!report.safetyComplete)return {...base,reason:'raw-retained-incomplete-coverage'};
 const pool=report.candidates.filter(m=>m.safe===best.safe&&m.score>=best.score-guard&&Math.abs(m.score)<997952);
 if(!pool.every(m=>m.depth===report.depth&&m.sensors.status==='complete'))return {...base,reason:'raw-retained-incomparable-coverage'};
 // Modulate tool thrift by rDCC v4b regime: conserve more in volatile states, explore more in stagnant states.
 const thriftScale=reg.regime==='stagnant'?0.55:reg.regime==='volatile'?1.35:1.0;
 const ranks=pool.map(m=>{
  const s=m.sensors,dm=path(m.byDepth),cost=m.move.type==='drop'?0:m.move.type==='flip'?1:1.3;
  // Soft inverse-volatility thrift with an explicit floor; finite on an empty board.
  const thrift=-Math.min(4,0.3*thriftScale*cost/Math.max(0.1,s.volatility));
  const gs=s.gs===null?0:clamp((s.gs-m.score)/80,-4,2);
  const mr=s.mr===null?0:clamp((s.mr-m.score)/80,-4,2);
  const flipCn=clamp((s.flipThreatDelta||0)*0.45,-1.5,1.5);
  const bonus=(weights.gs?(gs+flipCn):0)+(weights.mr?mr:0)+(weights.thrift?thrift:0)+(weights.path?dm.bonus:0);
  return {id:m.id,move:m.move,raw:m.score,rankScore:m.score+bonus,bonus,gs,mr,thrift,flipCn,depthStability:dm,
   practicality:{nonWinning:s.nonWinningReplies,total:s.totalReplies},oppFlipWin:!!s.oppFlipWin,coverage:s.status};
 });
 ranks.sort((a,b)=>b.rankScore-a.rankScore||b.raw-a.raw||(a.id===best.id?-1:b.id===best.id?1:a.id.localeCompare(b.id)));
 const selected=report.candidates.find(m=>m.id===ranks[0]?.id)||best;
 const selRank=ranks.find(x=>x.id===selected.id)||null;
 const rawRank=ranks.find(x=>x.id===best.id)||null;
 const changed=selected.id!==best.id;
 // Detect whether rDCC rejected a short-sighted move (either overriding rawBest or filtering an unsafe flip trap).
 const unsafeDropCandidates=(report.candidates||[]).filter(m=>!m.safe&&m.score>best.score);
 if(changed&&selRank&&rawRank){
  const gsDiff=selRank.gs-rawRank.gs, mrDiff=selRank.mr-rawRank.mr, thDiff=selRank.thrift-rawRank.thrift;
  const driver=Math.abs(gsDiff)>=Math.abs(mrDiff)&&Math.abs(gsDiff)>=Math.abs(thDiff)?'rotation-stability':Math.abs(mrDiff)>=Math.abs(thDiff)?'magnet-robustness':'resource-thrift';
  rdccMeta.trapRejected={kind:'dcc-override',driver,rawId:best.id,rawMove:best.move,dccId:selected.id,dccMove:selected.move,
   rawGap:best.score-selected.score,gsGain:gsDiff,mrGain:mrDiff,thriftGain:thDiff,flipCnGain:(selRank.flipCn||0)-(rawRank.flipCn||0)};
 }else if(unsafeDropCandidates.length){
  const trap=unsafeDropCandidates.slice().sort((a,b)=>b.score-a.score)[0];
  rdccMeta.trapRejected={kind:'tactical-trap-filtered',driver:trap.sensors.oppFlipWin?'rotation-ambush':'instant-reply',
   rawId:trap.id,rawMove:trap.move,dccId:selected.id,dccMove:selected.move,oppFlipWin:!!trap.sensors.oppFlipWin,
   oppDropWin:!!trap.sensors.oppDropWin,oppMagWin:!!trap.sensors.oppMagWin};
 }
 return {...base,selected,changed,rawGap:best.score-selected.score,coverage:'complete',ranks,rdcc:rdccMeta,
  reason:changed?'physics-preference-within-guard':'raw-and-dcc-agree'};
}
const api={VERSION:'4.0.0-rdcc-v4b',select,path,computeEntropy,computeRegime};root.F4MDCC=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
