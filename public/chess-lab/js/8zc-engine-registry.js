/* One source of engine-family capabilities. Importing it never starts a worker. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ChessEngineRegistry=api;})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  const entries={
    'sf-lite':{family:'stockfish',role:'SF',label:'Stockfish Lite',available:true,depth:true,multiPV:true,restrictedRoots:true},
    'sf-full':{family:'stockfish',role:'SF',label:'Stockfish Full',available:true,depth:true,multiPV:true,restrictedRoots:true},
    '8zchess':{family:'8zchess',role:'8ZC',label:'8zChess',available:true,depth:true,multiPV:true,restrictedRoots:true},
    lc0:{family:'lc0',role:'LC0',label:'LCZero NN / Maia1900 / browser PUCT',available:true,depth:false,visits:true,multiPV:false,restrictedRoots:false},
    reckless:{family:'reckless',role:'RLE',label:'Reckless',available:true,depth:true,multiPV:true,restrictedRoots:false},
    berserk:{family:'berserk',role:'BER',label:'Berserk',available:true,depth:true,multiPV:true,restrictedRoots:true}
  };
  const slotDefaults=Object.freeze({slot5:'lc0',slot6:'reckless'});
  const slotBenches=Object.freeze({
    slot5:Object.freeze(['lc0']),
    slot6:Object.freeze(['reckless','berserk'])
  });
  function normalizeSlots(slots){
    const raw5=slots?.slot5Engine||slots?.slot5;
    const raw6=slots?.slot6Engine||slots?.slot6;
    return {
      slot5:slotBenches.slot5.includes(raw5)?raw5:slotDefaults.slot5,
      slot6:slotBenches.slot6.includes(raw6)?raw6:slotDefaults.slot6
    };
  }
  function cardRoles(slots){
    const {slot5,slot6}=normalizeSlots(slots);
    return ['CDB','8ZC','DCC','SF',entries[slot5]?.role||'LC0',entries[slot6]?.role||'RLE'];
  }
  const listeners=new Set();
  const get=mode=>entries[mode]?Object.freeze({...entries[mode],id:mode}):null;
  const supported=mode=>!!entries[mode]?.available;
  const participants=function(variant,slots){
    const isSup=typeof this?.supported==='function'?this.supported.bind(this):supported;
    const {slot5,slot6}=normalizeSlots(slots);
    const pick=(chosen,bench)=>isSup(chosen)?chosen:bench.find(isSup);
    return [variant==='sf-full'?'sf-full':'sf-lite','8zchess',pick(slot5,slotBenches.slot5),pick(slot6,slotBenches.slot6)].filter(id=>id&&isSup(id));
  };
  function rootSupport(ids){
    const unsupported=ids.filter(id=>!entries[id]?.restrictedRoots);
    return {supported:ids.length>0&&!unsupported.length,unsupported,
      reason:unsupported.length?'Restricted first moves unavailable: '+unsupported.map(id=>entries[id]?.label||id).join(', ')+' does not support this search.':ids.length?'':'No available engine participants.'};
  }
  return {get,supported,participants,rootSupport,modes:()=>Object.keys(entries).filter(supported),roleFor:mode=>entries[mode]?.role,
    label:mode=>entries[mode]?.label||mode,count:(variant,slots)=>participants(variant,slots).length,
    slotDefaults,slotBench:slot=>(slotBenches[slot]||[]).slice(),normalizeSlots,cardRoles,
    setAvailable(mode,available){if(entries[mode]){entries[mode].available=!!available;for(const fn of listeners)fn();}},
    subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn);}};
});
