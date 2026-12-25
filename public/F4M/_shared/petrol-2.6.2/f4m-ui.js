/* Flip4M Lab 2.7.0. V2 board, animations, help and translation foundation retained.
 * Upgraded with rDCC v4b default engine, WebWorker + deterministic non-blocking fallback,
 * Redo, full keyboard navigation (arrows/Enter/1-8/R), quick difficulty tiers,
 * compact URL/text share & import, and live events for rDCC Tactical & Entropy Coach.
 */
(()=>{'use strict';
const E=window.F4M,S=window.F4MSearch,T=window.F4MTime,B=window.F4MSim,Store=window.F4MStore,$=id=>document.getElementById(id);
const VERSION='2.7.0-petrol',CHANNEL='unified',PREF='flip4m.unified.2.6.preferences';
try{if(!localStorage.getItem(PREF)){for(const key of ['flip4m.lab.2.2.preferences','flip4m.lab.2.1.preferences','flip4m.app.2.2.preferences']){const old=localStorage.getItem(key);if(old){localStorage.setItem(PREF,old);break;}}}}catch(_){}
const EN={about:'About',original:'Original',tagline:'Connect four. One move changes everything.',how:'How to play?',left:'Turn left',right:'Turn right',magnet:'Magnet',undo:'↶ Undo',redo:'↷ Redo',hint:'✦ Hint',pause:'Ⅱ Pause',resume:'▶ Continue',new:'＋ New game',yourGame:'Your game',local:'LOCAL',opponent:'Opponent',cpu:'Play against AI',pvp:'Two players',demo:'AI vs AI',tools:'Rules / tools per player',classic:'Classic · no tools',magnetic:'Flip4M · 2 flips + 2 magnets',pro:'Pro · 3 flips + 3 magnets',difficulty:'AI strength',beginner:'Easy · Beginner',casual:'Medium · Casual',strong:'Challenge · rDCC v4b',master:'Master · rDCC v4b',first:'First move',you:'You',style:'DCC style',balanced:'Balanced',defensive:'Defensive',aggressive:'Aggressive',start:'Start a new game →',settingsNote:'Rules and players change when you start a new game. AI strength can change during play.',analysis:'Under the hood · AI & rDCC v4b',dcc:'rDCC v4b · bounded re-ranking',dccNote:'rDCC v4b compares rotation resilience, magnet robustness, entropy and resource thrift within the safety band. It never overrides a calculated win or tactical safety.',depth:'Depth',nodes:'Nodes',time:'Time',history:'History & saves',save:'Export JSON',load:'Import JSON',note:'Start without tools. Once you know connect four, add rotations and magnets — the same board, a whole new depth.',privacy:'No account. No API. Everything stays in your browser.',receipt:'Release record',play:'Let’s play →',rematch:'Play again',red:'Red',yellow:'Yellow',turn:'to move',thinking:'AI is thinking',paused:'Paused',review:'Review',choose:'Select a lane on the board (or ←/→ + Enter).',chooseMag:'Select a rim slot. One magnet token per action.',watch:'Watching AI vs AI. Pause to inspect.',move:'Move',grav:'Board gravity',flips:'Flips',magnets:'Magnets',win:'wins!',draw:'Draw',full:'Board full',line:'Four connected',saved:'Saved automatically on this device.',storage:'Local saving unavailable. Export JSON to keep this game.',restored:'Game restored. Press Continue to resume.',newConfirm:'Start a new game? Export JSON first to keep the current game.',invalid:'The file or code could not be loaded',loaded:'Game imported. Press Continue to resume.',exported:'Game exported, including history and archived variations.',hintLabel:'Hint',calcWin:'immediate win',searched:'completed search',fallback:'bounded fallback',noMoves:'No legal moves.',error:'AI stopped safely. Press Continue to retry.',slow:'AI exceeded its limit and was stopped. Press Continue to retry.',working:'Searching',complete:'completed',safe:'One-move safety checked',incomplete:'Safety scan incomplete',dccChanged:'rDCC v4b changed the near-equal choice',dccSame:'rDCC v4b kept the search choice',workerFallback:'Worker unavailable: deterministic fallback search',top:'top',rightSide:'right',bottom:'bottom',leftSide:'left',drop:'Drop',flip:'Turn',position:'Position',branch:'Later positions have been retained as an archived variation in JSON.',reviewNote:'History view. Continue to play from this position.',toolOff:'This game has no tools. Select Flip4M or Pro and start a new game.',expire:'remaining turns',remove:'removes opposing magnet',refresh:'refreshes this magnet',place:'places a magnet',wins:'winning line',square:'Square',
 tierEasy:'Easy',tierMedium:'Medium',tierMaster:'Master rDCC v4b',
 shareTitle:'Share / Import compact game',copyCode:'Copy code',copyUrl:'Copy link',importCode:'Import code',importPlaceholder:'Paste F4M1… code or share link',
 codeCopied:'Compact game code copied!',urlCopied:'Shareable game link copied!',codeImported:'Compact game imported. Press Continue or inspect moves.',
 shareBtn:'⤴ Share',coachSummaryBtn:'◈ Turning points',kbLane:'Selected lane'};
const SL={about:'O igri',original:'Izvirnik',tagline:'Štiri v vrsto. Ena poteza spremeni vse.',how:'Kako igrati?',left:'Obrni levo',right:'Obrni desno',magnet:'Magnet',undo:'↶ Razveljavi',redo:'↷ Ponovi',hint:'✦ Namig',pause:'Ⅱ Premor',resume:'▶ Nadaljuj',new:'＋ Nova igra',yourGame:'Tvoja igra',local:'LOKALNO',opponent:'Nasprotnik',cpu:'Igraj proti AI',pvp:'Dva igralca',demo:'AI vs AI',tools:'Pravila / orodja na igralca',classic:'Klasika · brez orodij',magnetic:'Flip4M · 2 obrata + 2 magneta',pro:'Pro · 3 obrati + 3 magneti',difficulty:'Moč AI',beginner:'Lahka · Začetnik',casual:'Srednja · Sproščeno',strong:'Izziv · rDCC v4b',master:'Mojster · rDCC v4b',first:'Začne',you:'Ti',style:'Slog DCC',balanced:'Uravnotežen',defensive:'Obramben',aggressive:'Napadalen',start:'Začni novo igro →',settingsNote:'Pravila in igralci se spremenijo šele z novo igro. Moč AI lahko spremeniš med igro.',analysis:'Pod pokrovom · AI in rDCC v4b',dcc:'rDCC v4b · omejeno razvrščanje',dccNote:'rDCC v4b znotraj varnostnega pasu primerja rotacijsko stabilnost, odpornost na magnete, entropijo in varčnost z orodji. Nikoli ne preglasi izračunane zmage ali taktične varnosti.',depth:'Globina',nodes:'Vozlišča',time:'Čas',history:'Zgodovina in deljenje',save:'Izvozi JSON',load:'Uvozi JSON',note:'Začni brez orodij. Ko obvladaš štiri v vrsto, vključi rotacije in magnete — ista plošča, povsem nova globina.',privacy:'Brez računa. Brez API-ja. Vse ostane v tvojem brskalniku.',receipt:'Zapis izdaje',play:'Igrajmo →',rematch:'Še ena igra',red:'Rdeči',yellow:'Rumeni',turn:'na potezi',thinking:'AI razmišlja',paused:'Premor',review:'Pregled',choose:'Izberi stolpec na plošči (ali ←/→ + Enter).',chooseMag:'Izberi mesto na robu. Poteza stane en magnet.',watch:'Igra AI proti AI. Za pregled pritisni Premor.',move:'Poteza',grav:'Gravitacija plošče',flips:'Obrati',magnets:'Magneti',win:'zmaga!',draw:'Remi',full:'Plošča je polna',line:'Štiri v vrsto',saved:'Samodejno shranjeno na tej napravi.',storage:'Lokalno shranjevanje ni na voljo. Za ohranitev igre izvozi JSON.',restored:'Igra je obnovljena. Za nadaljevanje pritisni Nadaljuj.',newConfirm:'Začnem novo igro? Za ohranitev trenutne igre jo prej izvozi v JSON.',invalid:'Datoteke ali kode ni bilo mogoče uvoziti',loaded:'Igra je uvožena. Za nadaljevanje pritisni Nadaljuj.',exported:'Igra je izvožena z zgodovino in arhiviranimi različicami.',hintLabel:'Namig',calcWin:'takojšnja zmaga',searched:'zaključeno iskanje',fallback:'časovno omejena rezervna izbira',noMoves:'Ni dovoljenih potez.',error:'AI se je varno ustavil. Pritisni Nadaljuj za nov poskus.',slow:'AI je presegel omejitev in je ustavljen. Pritisni Nadaljuj za nov poskus.',working:'Iskanje',complete:'zaključeno',safe:'Preverjena varnost pred takojšnjim porazom',incomplete:'Preverjanje varnosti ni zaključeno',dccChanged:'rDCC v4b je spremenil skoraj enakovredno izbiro',dccSame:'rDCC v4b je ohranil izbiro iskanja',workerFallback:'Worker ni na voljo: deterministično rezervno iskanje',top:'zgoraj',rightSide:'desno',bottom:'spodaj',leftSide:'levo',drop:'Spusti',flip:'Obrni',position:'Pozicija',branch:'Poznejše poteze so ohranjene kot arhivirana različica v JSON.',reviewNote:'Pregled zgodovine. Nadaljuj za igro od te pozicije.',toolOff:'Ta igra je brez orodij. Izberi Flip4M ali Pro in začni novo igro.',expire:'preostale poteze',remove:'odstrani nasprotnikov magnet',refresh:'obnovi ta magnet',place:'postavi magnet',wins:'zmagovalna vrsta',square:'Polje',
 tierEasy:'Lahka',tierMedium:'Srednja',tierMaster:'Mojster rDCC v4b',
 shareTitle:'Deljenje / uvoz kompaktne partije',copyCode:'Kopiraj kodo',copyUrl:'Kopiraj povezavo',importCode:'Uvozi kodo',importPlaceholder:'Prilepi kodo F4M1… ali povezavo',
 codeCopied:'Kompaktna koda partije kopirana!',urlCopied:'Povezava za deljenje partije kopirana!',codeImported:'Partija je uvožena. Pritisni Nadaljuj ali preglej poteze.',
 shareBtn:'⤴ Deli',coachSummaryBtn:'◈ Prelomne poteze',kbLane:'Izbrani stolpec'};

Object.assign(EN,{stressSeeds:'Seeded · rotations & magnets',previewGame:'Game v2',engine:'Opponent engine',timeSettings:'Clocks & displays',showTimers:'Show player clocks',showStamps:'Show move timestamps',timeControl:'Time per player',custom:'Custom',seconds:'Seconds',increment:'Increment (s)',clockNote:'Animations and pauses do not cost time. Sim has no match clock limit.',compare:'Compare this position',sensors:'rDCC sensors / ablation',guard:'Safety band (F4M points)',depthStability:'Stability across depths',experiments:'Sim · experiments & results',resumeBatch:'Resume Sim',backToPlay:'Back to my game',batchEvidence:'These are policy experiments. Repeated starts are not independent evidence.',bookmark:'Export position',simIntro:'Same physics, search and funded report. Different move selection.',redEngine:'Red engine',yellowEngine:'Yellow engine',swap:'⇄ Swap engines',simStartAt:'Starting position',current:'Current position',seeded:'Seeded opening positions',empty:'Empty board',simLength:'Experiment length',single:'Single game',onePair:'Pair · engines swap colors',computeMode:'Computation budget',workMode:'Reproducible · state transitions',timeMode:'Time per decision',workUnits:'State transitions',milliseconds:'Milliseconds',presentation:'Presentation',watchMode:'Watch · animations',fastMode:'Fast · no animations',simNote:'Sim never loses on time. The budget limits one analysis. Both policies observe the same analyzer and sensors. Fast mode does not alter compute.',startSim:'Start Sim →',timeout:'Time expired',sameChoice:'Same choice',differentChoice:'Different choice',rawGap:'Raw gap',inspecting:'Inspecting last decision',currentAnalysis:'Current position',noAnalysis:'No position analyzed yet.',noBatch:'No experiment yet. Open Sim to start.',pausedBatch:'Experiment paused; Resume Sim continues its checkpoint.',batchFinished:'Experiment complete',progressGames:'Completed / planned',winsLabel:'rDCC / Classical / draws',uniquePairs:'Unique complete opening pairs',redYellow:'Red / Yellow wins',noCI:'At least 5 unique complete pairs are required for the descriptive bootstrap interval.',ci:'95% paired-start bootstrap interval',meanCompute:'Mean computation',toolsUsed:'Flips / magnets',analysisNote:'Raw scores are F4M heuristic points, not chess centipawns. rDCC v4b ranks are bounded preferences.',safetyGap:'rDCC retained raw choice: incomplete or incomparable measurements.',selection:'Selected',exportNote:'Export includes checkpoint, all moves and analysis provenance.',newBatchConfirm:'Start another experiment? Export the current Sim first to retain it separately.',loading:'Restoring checkpoint…',importOK:'Imported and paused. Continue when ready.',storeIdb:'Checkpoint saved locally (IndexedDB).',storeLocal:'Checkpoint saved locally (fallback).',returnNote:'Your previous game is restored and paused.',timedHint:'Analysis pauses the game clock.',seedNote:'The opening seed diversifies starts; moves are deterministic in work mode.',dccNote:'rDCC v4b ranks candidates within the safety band using complete physical measurements, entropy, and rotation resilience.',settingsNote:'Rules, clocks and players apply to a new game. AI strength and engine can be adjusted live.',workLabel:'Work',statusComplete:'complete',statusUnknown:'unknown',statusPartial:'partial',noManualSim:'Pause Sim to inspect; use Back to my game for manual play.',batchReplace:'Current game is retained behind Back to my game.',sourceNote:'Rules: production v2 · engine: rDCC v4b · Petrol 2.7'});
Object.assign(SL,{stressSeeds:'Seed · rotacije in magneti',previewGame:'Igra v2',engine:'Nasprotnikov motor',timeSettings:'Časi in prikazi',showTimers:'Prikaži uri igralcev',showStamps:'Prikaži časovne oznake potez',timeControl:'Čas na igralca',custom:'Po meri',seconds:'Sekunde',increment:'Dodatek (s)',clockNote:'Animacije in premor ne porabljajo časa. Sim nima časovne omejitve partije.',compare:'Primerjaj ta položaj',sensors:'rDCC senzorji / ablation',guard:'Varnostni pas (F4M točke)',depthStability:'Stabilnost med globinami',experiments:'Sim · poskusi in rezultati',resumeBatch:'Nadaljuj Sim',backToPlay:'Nazaj v mojo igro',batchEvidence:'To so poskusi politik. Ponovitve iste pozicije niso neodvisni dokazi.',bookmark:'Izvozi pozicijo',simIntro:'Ista fizika, iskanje in financirano poročilo. Drugačna izbira poteze.',redEngine:'Rdeči motor',yellowEngine:'Rumeni motor',swap:'⇄ Zamenjaj motorja',simStartAt:'Začetna pozicija',current:'Trenutna pozicija',seeded:'Začetne pozicije iz seeda',empty:'Prazna plošča',simLength:'Dolžina poskusa',single:'Ena igra',onePair:'Par · zamenjani barvi motorjev',computeMode:'Računski proračun',workMode:'Ponovljivo · število prehodov',timeMode:'Čas na odločitev',workUnits:'Prehodi stanja',milliseconds:'Milisekunde',presentation:'Prikaz',watchMode:'Gledanje · animacije',fastMode:'Hitro · brez animacij',simNote:'Sim ne izgublja na čas. Proračun omejuje posamezno analizo. Obe politiki opazujeta isti analizator in senzorje. Hiter prikaz ne spremeni računskega proračuna.',startSim:'Začni Sim →',timeout:'Čas je potekel',sameChoice:'Ista izbira',differentChoice:'Različna izbira',rawGap:'Razlika surove ocene',inspecting:'Zadnja odločitev',currentAnalysis:'Trenutna pozicija',noAnalysis:'Pozicija še ni analizirana.',noBatch:'Ni poskusa. Odpri Sim za začetek.',pausedBatch:'Poskus je ustavljen; Nadaljuj Sim obnovi shranjeno stanje.',batchFinished:'Poskus je končan',progressGames:'Končane / načrtovane igre',winsLabel:'rDCC / Classical / remi',uniquePairs:'Različni dokončani začetni pari',redYellow:'Zmage rdečih / rumenih',noCI:'Za opisni bootstrap interval je potrebnih vsaj 5 različnih dokončanih parov.',ci:'95 % bootstrap interval po začetnih parih',meanCompute:'Povprečno računanje',toolsUsed:'Obrati / magneti',analysisNote:'Surove ocene so hevristične točke F4M, ne šahovski centipioni. rDCC v4b rang je varnostno omejena preferenca.',safetyGap:'rDCC je ohranil osnovno izbiro: meritve niso dokončane ali primerljive.',selection:'Izbira',exportNote:'Izvoz vključuje stanje, vse poteze in izvor analiz.',newBatchConfirm:'Začnem drug poskus? Za ločeno ohranitev prejšnjega Sima ga prej izvozi.',loading:'Obnavljam stanje …',importOK:'Uvoženo in ustavljeno. Nadaljuj, ko želiš.',storeIdb:'Stanje je shranjeno lokalno (IndexedDB).',storeLocal:'Stanje je shranjeno lokalno (rezervni način).',returnNote:'Tvoja prejšnja igra je obnovljena in ustavljena.',timedHint:'Analiza ustavi igralno uro.',seedNote:'Seed razprši začetne pozicije; način s prehodi je determinističen.',dccNote:'rDCC v4b razvrsti iste kandidate znotraj varnostnega pasu na podlagi fizičnih meritev, entropije in rotacijske stabilnosti.',settingsNote:'Pravila, ure in igralci veljajo za novo igro. Moč AI in motor lahko prilagajaš med igro.',workLabel:'Delo',statusComplete:'dokončano',statusUnknown:'neznano',statusPartial:'delno',noManualSim:'Ustavi Sim za pregled; za ročno igro izberi Nazaj v mojo igro.',batchReplace:'Trenutna igra ostane shranjena pod Nazaj v mojo igro.',sourceNote:'Pravila: produkcija v2 · motor: rDCC v4b · Petrol 2.7'});
Object.assign(SL,{grandmaster:'Velemojster · rDCC v4b (1 min)',champion:'Prvak · rDCC v4b (2 min)',
 longThinkNote:'Velemojster: do 60 s; Prvak: do 120 s. Prvi dve potezi vsakega AI sta hitri; od tretje Smart Time v2 zvišuje čas glede na fazo, grožnje, magnete in orodja. Premor prekine računanje.',
 budgetTime:'Časovni proračun',stopReason:'Razlog konca',searchingDepth:'Računam globino'});
Object.assign(EN,{grandmaster:'Grandmaster · rDCC v4b (1 min)',champion:'Champion · rDCC v4b (2 min)',
 longThinkNote:'Grandmaster: up to 60 s; Champion: up to 120 s. Each AI keeps its first two moves fast; from its third move Smart Time v2 scales time with phase, threats, magnets and tools. Pause cancels computation.',
 budgetTime:'Time budget',stopReason:'Stop reason',searchingDepth:'Searching depth'});

let searchRuntime=null, lastComputeMode='worker', kbCol=3, kbActive=false;
let prefs={lang:'sl',theme:'dark',mode:'cpu',tools:'2',difficulty:'casual',first:'human',cpuEngine:'dcc',demoRed:'classical',demoYellow:'dcc',showTimers:false,showTimestamps:false,timeControl:'0',customSeconds:300,customIncrement:3,guard:'12',sensorGs:true,sensorMr:true,sensorThrift:true,sensorPath:true};
try{const x=JSON.parse(localStorage.getItem(PREF)||'null');if(x&&typeof x==='object')Object.assign(prefs,x);}catch(_){}
prefs.lang=prefs.lang==='en'?'en':'sl';prefs.theme=prefs.theme==='light'?'light':'dark';
const selectPrefs=['mode','tools','difficulty','first','cpuEngine','demoRed','demoYellow','timeControl','guard'];
const checkPrefs=['showTimers','showTimestamps','sensorGs','sensorMr','sensorThrift','sensorPath'];
for(const k of selectPrefs){if([...$(k).options].some(o=>o.value===String(prefs[k])))$(k).value=String(prefs[k]);else prefs[k]=$(k).value;}
for(const k of checkPrefs)$(k).checked=!!prefs[k];
$('customSeconds').value=String(prefs.customSeconds);$('customIncrement').value=String(prefs.customIncrement);
let game={mode:'cpu',human:1,tools:2,engine:prefs.cpuEngine||'dcc'},states=[E.create(2)],moves=[],archived=[],records=[],clocks=[],cursor=0;
let timer=T.create(),timeout=null,paused=true,animating=false,thinking=false,magMode=false,worker=null,workerURL=null,job=0,animationEpoch=0,watchdog=null,searchClock=null,nextTimer=null,presentationTimer=null;
let lastStats=null,lastHint=null,angle=0,batch=null,pastBatches=[],backup=null,inSimulation=false,simDisplay='watch',loading=true,saveSerial=0;
const now=()=>performance.now(),state=()=>states[cursor],t=k=>(prefs.lang==='sl'?SL:EN)[k]||k,color=p=>t(p===1?'red':'yellow');
const policy=p=>game.mode==='pvp'?'human':game.mode==='demo'?(game.policies?.[p]||'classical'):p===game.human?'human':game.engine||'dcc';
const label=p=>p==='human'?t('you'):p==='dcc'?'AI · rDCC v4b':'Classical AI';
const name=p=>game.mode==='pvp'?color(p):label(policy(p));
const finished=()=>state().result||(timeout?.cursor===cursor?timeout.winner:0);
const isCPU=()=>policy(state().curPlayer)!=='human';
const canPlay=()=>!loading&&!inSimulation&&!paused&&!animating&&!thinking&&!finished()&&!isCPU();
const message=txt=>{$('feedback').textContent=txt;};
const sideName=s=>t(['top','rightSide','bottom','leftSide'][s]);
function fmt(a){return !a?'—':a.type==='drop'?t('drop')+' '+(a.col+1):a.type==='flip'?t('flip')+' '+(a.delta===1?'↶':'↷'):t('magnet')+' '+sideName(a.side)+' '+(a.idx+1);}
function evalHistory(){
 const out=[];
 for(let i=Math.max(0,cursor-8);i<cursor;i++){
  const sc=records[i]?.analysis?.dcc?.selected?.score;
  if(Number.isFinite(sc))out.push(sc);
 }
 return out;
}
function dccConfig(){return {guard:Number(prefs.guard),gs:!!prefs.sensorGs,mr:!!prefs.sensorMr,thrift:!!prefs.sensorThrift,path:!!prefs.sensorPath,evalHistory:evalHistory()};}
function syncQuickTiers(){
 const bar=$('quickTier');if(!bar)return;
 for(const btn of bar.querySelectorAll('button[data-tier]')){
  const tier=btn.dataset.tier;
  const active=(tier==='beginner'&&prefs.difficulty==='beginner')||
   (tier==='casual'&&prefs.difficulty==='casual')||
   (tier==='master'&&['strong','master','grandmaster','champion'].includes(prefs.difficulty));
  btn.setAttribute('aria-pressed',String(active));
 }
}
function preferences(){
 for(const k of selectPrefs)prefs[k]=$(k).value;
 for(const k of checkPrefs)prefs[k]=$(k).checked;
 prefs.customSeconds=Math.max(1,Math.min(86400,Number($('customSeconds').value)||300));
 prefs.customIncrement=Math.max(0,Math.min(3600,Number($('customIncrement').value)||0));
 $('customTime').hidden=prefs.timeControl!=='custom';
 $('demoOptions').hidden=prefs.mode!=='demo';
 $('cpuEngine').closest('label').hidden=prefs.mode!=='cpu';
 $('first').closest('.two-fields').hidden=prefs.mode!=='cpu';
 if(game.mode==='cpu')game.engine=prefs.cpuEngine||'dcc';
 syncQuickTiers();
 try{localStorage.setItem(PREF,JSON.stringify(prefs));}catch(_){}
}
function setDifficulty(level,engine){
 if(![...$('difficulty').options].some(o=>o.value===level))return;
 $('difficulty').value=level;prefs.difficulty=level;
 if(engine&&['classical','dcc'].includes(engine)){$('cpuEngine').value=engine;prefs.cpuEngine=engine;if(game.mode==='cpu')game.engine=engine;}
 preferences();render();persist();
}
function clockOptions(){const v=prefs.timeControl;return v==='custom'?{seconds:prefs.customSeconds,increment:prefs.customIncrement}:v==='182'?{seconds:180,increment:2}:v==='303'?{seconds:300,increment:3}:v==='600'?{seconds:600,increment:0}:{seconds:0,increment:0};}
function session(){return {game,states,moves,archived,records,clocks,cursor,timeout,clock:T.snapshot(timer,now())};}
function envelope(){return {format:'flip4m.lab.session',schema:1,engine:VERSION,rules:E.RULES,...session(),settings:prefs,batch,pastBatches,backup,inSimulation,simDisplay,savedAt:new Date().toISOString()};}
function persist(){if(loading)return Promise.resolve('unavailable');const serial=++saveSerial;return Store.write(envelope()).then(status=>{if(serial===saveSerial)$('saveStatus').textContent=t(status==='indexeddb'?'storeIdb':status==='localstorage'?'storeLocal':'storage');return status;});}
function stopWork(){searchRuntime=null;job++;animationEpoch++;if(worker){worker.terminate();worker=null;}if(workerURL){URL.revokeObjectURL(workerURL);workerURL=null;}clearTimeout(watchdog);clearInterval(searchClock);clearTimeout(nextTimer);clearTimeout(presentationTimer);T.pause(timer,now());thinking=false;animating=false;$('searchBar').style.width='0%';}
function pauseAll(note=''){stopWork();paused=true;if(inSimulation&&batch)B.stop(batch);setAngle(-state().gravityDir*90);render();persist();if(note)message(note);}
function translate(){
 document.documentElement.lang=prefs.lang;document.documentElement.dataset.theme=prefs.theme;
 for(const el of document.querySelectorAll('[data-i18n]'))el.textContent=t(el.dataset.i18n);
 for(const el of document.querySelectorAll('[data-i18n-placeholder]'))el.placeholder=t(el.dataset.i18nPlaceholder);
 $('lang').textContent=prefs.lang==='sl'?'EN':'SL';
 document.title='Flip4M '+(document.body.dataset.presentation==='app'?'APP':'LAB')+' · rDCC v4b';
 helpText();render();showStats(lastStats);renderBatch();
}
function helpText(){
 const rows=prefs.lang==='sl'?[
 ['01 · Poveži štiri','Zmaga prva zaznana četverica iste barve: vodoravno, navpično ali diagonalno. Klikni ploščo ali uporabi puščice ←/→ in Enter; ob miški se prikaže mesto pristanka. Rdeči vedno začne.'],
 ['02 · Obrni svet','↶ in ↷ (tipki Q/E ali R) zavrtita ploščo za 90°. Vse nepripete figure se znova posedejo. Obrat porabi eno orodje in celotno potezo — po obratu ne dodajaš še figure.'],
 ['03 · Magneti','Vključi Magnet (tipka M), nato izberi mesto na robu. Magnet privleče najbližjo figuro v svoji vrsti ali stolpcu, ne glede na barvo, in jo drži na robu. Nasprotni magnet drugega igralca se s to potezo odstrani.'],
 ['04 · rDCC v4b & Trener','Iskanje teče v ozadju (WebWorker), da vmesnik ostane odziven (< 50 ms). Vklopi gumb Trener (tipka C) za rotacijski radar 90°, entropijo rDCC (H), razlago zavrnjenih pasti in povzetek prelomnih potez.'],
 ['05 · Deljenje & zgodovina','Razveljavi (U) in Ponovi (Y) ohranita zgodovino potez. V zavihku Zgodovina lahko kopiraš kompaktno kodo (F4M1…) ali povezavo za deljenje in uvoziš katerokoli partijo.']]:[
 ['01 · Connect four','The first detected line of four of one color wins: horizontal, vertical or diagonal. Click the board or use ←/→ + Enter; hover previews the landing. Red always starts.'],
 ['02 · Turn the world','↶ and ↷ (keys Q/E or R) rotate the board 90°. Every unpinned token settles again. A rotation costs one flip token and your entire turn — you do not also drop a piece.'],
 ['03 · Magnets','Select Magnet (key M), then a rim slot. A magnet pulls the nearest token in its row or column, regardless of color, and holds it on the rim. An opposing magnet is removed instead of placing a new one.'],
 ['04 · rDCC v4b & Coach','AI search runs off the main thread in a WebWorker (< 50 ms UI latency). Toggle Coach (key C) for the 90° rotation radar, rDCC entropy (H), trap-rejection notes, and post-game turning points.'],
 ['05 · Share & history','Undo (U) and Redo (Y) preserve your move timeline. Use History to copy a compact F4M1… game code or shareable link, or import any game string.']];
 $('helpText').replaceChildren();for(const [title,body] of rows){const h=document.createElement('h3'),p=document.createElement('p');h.textContent=title;p.textContent=body;$('helpText').append(h,p);}
 const d=document.createElement('details'),su=document.createElement('summary'),p=document.createElement('p');su.textContent=prefs.lang==='sl'?'Združljivost pravil in tipkovnica':'Rule compatibility & keyboard';
 p.textContent=prefs.lang==='sl'?'Ohranjeno iz produkcije: ob sočasnih četvericah odloča prvi zadetek pri pregledu od zgoraj levo; polna plošča brez zmage je remi. Tipke: ←/→ premik stolpca, Enter/↓ spust, 1–8 neposredni stolpec, R/E obrat desno, Shift+R/Q obrat levo, M magnet, U razveljavi, Y ponovi, H namig, C trener, preslednica premor/nadaljuj. rDCC v4b je omejena eksperimentalna politika; rezultati igranja niso dokaz zavesti.':'Preserved from production: simultaneous lines use the first match in the top-left scan; a full board without a win is a draw. Keys: ←/→ move column, Enter/↓ drop, 1–8 direct lane, R/E rotate right, Shift+R/Q rotate left, M magnet, U undo, Y redo, H hint, C coach, Space pause/resume. rDCC v4b is a bounded experimental policy; game performance is not proof of consciousness.';
 d.append(su,p);$('helpText').append(d);
}
function setAngle(deg,animate=false){angle=deg;$('rotor').style.transition=animate?'':'none';document.documentElement.style.setProperty('--angle',deg+'deg');}
const cells=[];
for(let r=0;r<8;r++)for(let c=0;c<8;c++){
 const b=document.createElement('button');b.className='cell';b.dataset.r=r;b.dataset.c=c;
 b.addEventListener('click',()=>{kbActive=false;if(canPlay()&&!magMode)play({type:'drop',col:state().gravityDir%2?r:c});});
 b.addEventListener('pointerenter',()=>{if(canPlay()&&!magMode)preview({type:'drop',col:state().gravityDir%2?r:c});});
 b.addEventListener('focus',()=>{if(canPlay()&&!magMode)preview({type:'drop',col:state().gravityDir%2?r:c});});
 $('matrix').append(b);cells.push(b);
}
$('arena').addEventListener('pointerleave',()=>{if(!lastHint&&!kbActive)$('ghost').replaceChildren();});
const rim=[];
for(let side=0;side<4;side++)for(let idx=0;idx<8;idx++){
 const b=document.createElement('button');b.type='button';b.className='mag-slot';b.dataset.side=side;b.dataset.idx=idx;
 const cap=document.createElement('span'),life=document.createElement('span');cap.className='mag-cap';life.className='mag-life';cap.setAttribute('aria-hidden','true');cap.append(life);b.append(cap);
 b.style.setProperty('--lane',((idx+.5)*12.5)+'%');
 b.addEventListener('click',()=>{if(canPlay()&&magMode)play({type:'magnet',side,idx});});
 $('rim').append(b);rim.push(b);
}
function visibleLaneToCol(lane){
 const g=state().gravityDir;
 return g<2?lane:7-lane;
}
function piece(p,r,c,ghost=false){const el=document.createElement('div');el.className='piece p'+p+(ghost?' ghost':'');el.style.top=r*12.5+'%';el.style.left=c*12.5+'%';const disc=document.createElement('div');disc.className='disc';el.append(disc);return el;}
function preview(a){try{if(!E.validMove(state(),a))return;const v=E.action(state(),a,true),p=v.paths[v.paths.length-1];$('ghost').replaceChildren();if(a.type==='drop')$('ghost').append(piece(p.p,p.toR,p.toC,true));}catch(_){} }
function clearHint(){lastHint=null;document.querySelectorAll('.hint-flash').forEach(e=>e.classList.remove('hint-flash'));$('ghost').replaceChildren();}
function getShareCode(){try{return E.encodeCompact(game,moves.slice(0,cursor));}catch(_){return '';}}
function getShareUrl(){
 const code=getShareCode();
 const url=new URL(location.href);
 url.searchParams.set('g',code);
 return url.toString();
}
function paintKeyboardLane(){
 const col=visibleLaneToCol(kbCol);
 const dir=state().gravityDir;
 for(let i=0;i<64;i++){
  const r=i>>3,c=i%8;
  const inLane=kbActive&&canPlay()&&!magMode&&((dir%2===0&&c===col)||(dir%2===1&&r===col));
  cells[i].classList.toggle('kb-col',inLane);
 }
 if(kbActive&&canPlay()&&!magMode)preview({type:'drop',col});
}
function dispatchState(){
 document.dispatchEvent(new CustomEvent('f4m:state',{detail:{
  state:state(),states,moves,records,cursor,game,finished:finished(),thinking,paused,
  lastStats,lastComputeMode,difficulty:prefs.difficulty,evalHistory:evalHistory()
 }}));
}
function render(paths=null){
 const s=state(),end=finished();$('arena').classList.toggle('magnet-mode',magMode);
 for(const p of [1,2]){$('name'+p).textContent=name(p);$('player'+p).classList.toggle('active',!end&&s.curPlayer===p);$('resources'+p).textContent='↶ '+s.tokens[p].flip+'  ·  ⊓ '+s.tokens[p].mag;}
 updateStatus();
 if(!animating||paths){$('pieces').replaceChildren();$('ghost').replaceChildren();if(paths){for(const v of paths)$('pieces').append(piece(v.p,v.r,v.c));}else for(let r=0;r<8;r++)for(let c=0;c<8;c++)if(s.grid[r][c])$('pieces').append(piece(s.grid[r][c],r,c));}
 const wins=E.winningLines(s.grid).filter(l=>l.p===s.result).flatMap(l=>l.cells.map(([r,c])=>r*8+c));
 for(let i=0;i<64;i++){const b=cells[i],r=i>>3,c=i%8;b.disabled=!canPlay()||magMode;b.classList.toggle('winning',wins.includes(i));b.setAttribute('aria-label',t('square')+' '+(r+1)+', '+(c+1)+(s.grid[r][c]?' · '+color(s.grid[r][c]):''));}
 paintKeyboardLane();
 for(const b of rim){const side=+b.dataset.side,idx=+b.dataset.idx,m=s.mag[E.SIDES[side]][idx],op=s.mag[E.SIDES[(side+2)%4]][idx];b.className='mag-slot '+(m?'owned'+m.p:'empty')+(m?.life===1?' expiring':'');b.querySelector('.mag-life').textContent=m?m.life:'';b.disabled=!canPlay()||!magMode||s.tokens[s.curPlayer].mag<=0;b.setAttribute('aria-label',t('magnet')+' '+sideName(side)+' '+(idx+1)+(m?' · '+color(m.p)+' · '+m.life+' '+t('expire'):'')+' · '+(op&&op.p!==s.curPlayer?t('remove'):m?.p===s.curPlayer?t('refresh'):t('place')));b.title=b.getAttribute('aria-label');}
 for(const id of ['flipLeft','flipRight'])$(id).disabled=!canPlay()||s.tokens[s.curPlayer].flip<=0;
 $('magnet').disabled=!canPlay()||s.tokens[s.curPlayer].mag<=0;$('magnet').classList.toggle('selected',magMode);$('magnet').setAttribute('aria-pressed',String(magMode));
 $('undo').disabled=loading||cursor===0||inSimulation;
 if($('redo'))$('redo').disabled=loading||cursor>=states.length-1||inSimulation;
 $('hint').disabled=loading||animating||!!end;$('compare').disabled=loading||animating||!!end;
 $('pause').disabled=loading||(!inSimulation&&!!end);$('pause').textContent=t(paused?'resume':'pause');
 $('instruction').textContent=(inSimulation||game.mode==='demo')?t('watch'):magMode?t('chooseMag'):t('choose');$('ply').textContent=t('move')+' '+(s.ply||cursor);
 $('outcome').hidden=!end||animating;if(end){$('outcomeTitle').textContent=end===3?t('draw'):name(end)+' '+t('win');$('outcomeText').textContent=t(timeout?.cursor===cursor?'timeout':end===3?'full':'line');}
 $('historyCount').textContent=cursor+' / '+(states.length-1);$('prev').disabled=cursor===0||loading;$('next').disabled=cursor===states.length-1||loading;
 $('moveList').replaceChildren();states.forEach((_,i)=>{const b=document.createElement('button');b.textContent=i===0?'0':i+' · '+fmt(moves[i-1]);b.classList.toggle('current',cursor===i);b.onclick=()=>navigate(i);if(prefs.showTimestamps&&records[i-1]?.atUTC){const el=document.createElement('time');el.dateTime=records[i-1].atUTC;el.textContent=new Date(el.dateTime).toLocaleTimeString();el.title=el.dateTime;b.append(el);}$('moveList').append(b);});
 if($('shareCode'))$('shareCode').value=getShareCode();
 syncQuickTiers();
 renderClocks();
 dispatchState();
}
function updateStatus(){const end=finished();$('status').textContent=loading?t('loading'):end?(end===3?t('draw'):name(end)+' '+t('win')):thinking?t('thinking')+'…':paused?t(cursor<states.length-1?'review':'paused'):name(state().curPlayer)+' · '+t('turn');$('gravity').textContent=t('grav')+' '+['↓','←','↑','→'][state().gravityDir];}
function renderClocks(){
 if(loading)return;T.tick(timer,now());
 for(const p of [1,2]){const el=$('clock'+p);el.hidden=!prefs.showTimers;el.textContent=T.format(timer.mode==='countdown'?timer.remaining[p]:timer.used[p]);el.classList.toggle('timeout-clock',timer.flagged===p);}
 if(timer.flagged&&!finished()&&!inSimulation){timeout={cursor,winner:3-timer.flagged,reason:'timeout',atUTC:new Date().toISOString()};pauseAll(t('timeout'));}
}
function showStats(bundle){
 const panel=$('decision');panel.replaceChildren();$('candidates').replaceChildren();$('sensorDetails').textContent='';
 if(!bundle){panel.textContent=t('noAnalysis');return;}
 const r=bundle.report,a=bundle.classical.selected,b=bundle.dcc.selected,rd=bundle.dcc.rdcc;
 const h=document.createElement('small');h.textContent=(r.stateKey===E.key(state())?t('currentAnalysis'):t('inspecting'))+' · '+B.fingerprint(r.stateKey)+' · '+color(r.rootPlayer)+(rd?' · H='+Math.round((rd.entropyNorm||0)*100)+'% ('+rd.regime+')':'');panel.append(h);
 for(const [lbl,c] of [['Classical AI',a],['AI · rDCC v4b',b]]){const row=document.createElement('div');row.textContent=lbl+': '+fmt(c?.move)+' · '+(c?Math.round(c.score):'—');panel.append(row);}
 const note=document.createElement('small');note.textContent=(bundle.dcc.changed?t('differentChoice'):t('sameChoice'))+' · '+t('rawGap')+': '+bundle.dcc.rawGap+' · '+bundle.dcc.reason;panel.append(note);
 $('statDepth').textContent=r.depth;$('statNodes').textContent=r.nodes.toLocaleString();$('statTime').textContent=(bundle.total_ms/1000).toFixed(2)+' s';
 $('searchInfo').textContent=t('workLabel')+' '+r.work.toLocaleString()+' · '+(r.safetyComplete?t('safe'):t('incomplete'))+' · '+t('stopReason')+': '+(r.stopReason||'—')+' · '+t('analysisNote');
 const sorted=r.candidates.slice().sort((x,y)=>y.score-x.score||x.order-y.order);
 for(const c of sorted){const row=document.createElement('button');row.className=c.id===b?.id?'picked':'';const left=document.createElement('span'),right=document.createElement('span');left.textContent=(c.id===a?.id?'A ':'')+(c.id===b?.id?'D ':'')+fmt(c.move)+(c.sensors?.oppFlipWin?' ⚠':'');right.textContent=Math.abs(c.score)>997952?(c.score>0?'WIN':'LOSS'):String(Math.round(c.score));row.append(left,right);
  row.onclick=()=>{const x=c.sensors,d=bundle.dcc.ranks?.find(z=>z.id===c.id);$('sensorDetails').textContent=fmt(c.move)+' · '+x.status+' · GS '+(x.gs??'—')+' · MR '+(x.mr??'—')+' · replies '+x.replies+'/'+x.totalReplies+' · non-winning '+x.nonWinningReplies+' · rDCC '+(d?.rankScore?.toFixed(2)??'—')+' · '+c.byDepth.map(x=>'d'+x.depth+':'+x.score).join(' → ');};$('candidates').append(row);
 }
}
function branch(){if(cursor<states.length-1){archived.push({from:cursor,states:states.slice(cursor+1),moves:moves.slice(cursor),records:records.slice(cursor),clocks:clocks.slice(cursor+1)});states=states.slice(0,cursor+1);moves=moves.slice(0,cursor);records=records.slice(0,cursor);clocks=clocks.slice(0,cursor+1);timeout=null;message(t('branch'));}}
function play(a,meta={}){
 if(loading||animating||finished()||!E.validMove(state(),a))return;
 const side=state().curPlayer;
 let timing=meta.timing;
 if(!timing){T.tick(timer,now());if(timer.flagged){renderClocks();return;}timing=T.move(timer,side,3-side,now(),new Date().toISOString());}
 if(!timing&&!inSimulation)return;
 clearHint();message('');branch();
 const change=E.action(state(),a,true);states.push(change.state);moves.push(a);cursor++;
 const row={...(meta.row||{}),atUTC:timing?.atUTC||new Date().toISOString(),think_ms:timing?.think_ms||0,clockAfter:T.copy(timer),analysis:inSimulation?undefined:meta.bundle||null};
 records.push(row);clocks.push(T.copy(timer));
 const epoch=++animationEpoch;animating=true;magMode=false;render(change.paths);persist();
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches||(inSimulation&&simDisplay==='fast');
 const animationStart=now();if(a.type==='flip')setAngle(angle+(a.delta===1?-90:90),!reduce);
 function complete(){if(epoch!==animationEpoch)return;const spent=now()-animationStart;if(meta.row){meta.row.presentation_ms+=spent;meta.row.wall_ms+=spent;row.presentation_ms=meta.row.presentation_ms;row.wall_ms=meta.row.wall_ms;}animating=false;render();renderBatch();persist();scheduleAI();}
 if(reduce){complete();return;}
 const animate=()=>{if(epoch!==animationEpoch)return;[...$('pieces').children].forEach((el,i)=>{const p=change.paths[i];if(p){el.style.left=p.toC*12.5+'%';el.style.top=p.toR*12.5+'%';}});setTimeout(complete,360);};
 requestAnimationFrame(()=>requestAnimationFrame(()=>{if(a.type==='flip')setTimeout(animate,470);else animate();}));
}
const levels=S.LEVELS;
function request(kind='ai'){
 if(loading||state().result||animating||finished())return;
 stopWork();clearHint();
 if(kind!=='ai'){paused=true;if(inSimulation&&batch)B.stop(batch);message(t('timedHint'));}
 else T.resume(timer,now());
 thinking=true;const id=++job,key=E.key(state()),side=state().curPlayer,actor=policy(side);
 const options=inSimulation&&kind==='ai'?batch.config.budget:{mode:'time',...(levels[prefs.difficulty]||levels.casual)};
 const dcc=inSimulation&&kind==='ai'?batch.config.dcc:dccConfig(),started=now();
 searchRuntime={kind,options:S.normalizeBudget(options),started};
 $('statDepth').textContent='0';$('statNodes').textContent='0';
 $('searchInfo').textContent=options.mode==='time'?t('budgetTime')+': '+(options.ms/1000)+' s':'';render();
 searchClock=setInterval(()=>{if(id!==job)return;$('statTime').textContent=((now()-started)/1000).toFixed(1)+' s';if(options.mode==='time'){$('searchBar').style.width=Math.min(99,(now()-started)/options.ms*100)+'%';$('status').textContent=t('thinking')+' · '+((now()-started)/1000).toFixed(1)+' / '+(options.ms/1000)+' s';}},100);
 let usedFallback=false, gotProgress=false;
 function receive(data){
  if(data.id!==job||E.key(state())!==key)return;
  if(data.type==='progress'){gotProgress=true;const r=data.report;$('statDepth').textContent=r.depth;$('statNodes').textContent=r.nodes.toLocaleString();
   $('searchInfo').textContent=t('workLabel')+' '+r.work.toLocaleString()+(r.progressOnly?' · '+t('searchingDepth')+' '+r.searchingDepth+' · '+r.rootDone+'/'+r.rootTotal:'');
   if(options.mode==='work')$('searchBar').style.width=Math.min(95,r.work/options.work*100)+'%';return;}
  clearTimeout(watchdog);clearInterval(searchClock);if(worker){worker.terminate();worker=null;}if(workerURL){URL.revokeObjectURL(workerURL);workerURL=null;}thinking=false;
  if(data.type==='error'){
   if(!usedFallback&&!gotProgress){runDeterministicFallback();return;}
   pauseAll(t('error')+' '+data.error);return;
  }
  const bundle=data.answer;searchRuntime=null;lastStats=bundle;lastComputeMode=usedFallback?'fallback':'worker';
  showStats(bundle);$('searchBar').style.width='100%';
  document.dispatchEvent(new CustomEvent('f4m:analysis',{detail:{bundle,kind,computeMode:lastComputeMode}}));
  const selected=(actor==='dcc'||kind!=='ai'?bundle.dcc:bundle.classical).selected;
  if(!selected||!E.validMove(state(),selected.move)){pauseAll(t('error'));return;}
  if(kind!=='ai'){
   render();const a=selected.move;lastHint=a;message((usedFallback?t('workerFallback')+' · ':'')+t('hintLabel')+': '+fmt(a));if(a.type==='drop')preview(a);else if(a.type==='flip')$(a.delta===1?'flipLeft':'flipRight').classList.add('hint-flash');else rim.find(b=>+b.dataset.side===a.side&&+b.dataset.idx===a.idx)?.classList.add('hint-flash');persist();return;
  }
  if(paused)return;
  T.pause(timer,now());
  if(timer.flagged){renderClocks();return;}
  const decisionAt=now(),wait=inSimulation&&simDisplay==='watch'?400:0;
  animating=true;render();
  presentationTimer=setTimeout(()=>{
   if(id!==job||E.key(state())!==key||paused)return;animating=false;
   const acceptedAt=now();T.resume(timer,acceptedAt);const timing=T.move(timer,side,3-side,acceptedAt,new Date().toISOString());
   if(!timing){renderClocks();return;}
   let row=null;
   if(inSimulation){try{row=B.append(batch,bundle,now()-decisionAt,now()-started).row;}catch(e){pauseAll(t('error')+' '+e.message);return;}}
   play(selected.move,{timing,bundle,row});
  },wait);
 }
 function runDeterministicFallback(){
  usedFallback=true;thinking=true;
  message(t('workerFallback'));
  const fbOpts=options.mode==='work'
   ?{mode:'work',work:Math.min(options.work,1800),depth:Math.min(options.depth,3)}
   :{mode:'time',ms:Math.min(options.ms,35),depth:Math.min(options.depth,3)};
  setTimeout(()=>{
   if(id!==job||E.key(state())!==key)return;
   try{
    const answer=B.decide(E.copy(state()),fbOpts,dcc);
    receive({id,type:'result',answer});
   }catch(err){
    receive({id,type:'error',error:String(err.message||err)});
   }
  },0);
 }
 watchdog=setTimeout(()=>{if(id===job)pauseAll(t('slow'));},options.mode==='time'?options.ms+5000:180000);
 if(typeof Worker==='undefined'){runDeterministicFallback();return;}
 try{
  const body=$('f4m-worker-body');
  if(body){const parts=['f4m-core','f4m-search','f4m-classical','f4m-dcc','f4m-sim'].map(n=>document.querySelector('script[data-f4m-module="'+n+'"]').textContent);parts.push(body.textContent);workerURL=URL.createObjectURL(new Blob(parts,{type:'text/javascript'}));worker=new Worker(workerURL);}
  else worker=new Worker(new URL('f4m-worker.js',document.querySelector('script[data-engine-ui]').src));
  worker.onmessage=e=>receive(e.data);
  worker.onerror=e=>receive({id,type:'error',error:e.message||'Worker load failed'});
  worker.postMessage({id,kind,state:E.copy(state()),options,dcc});
 }catch(_){runDeterministicFallback();}
}
function scheduleAI(){
 if(loading||paused||animating||thinking)return;
 if(inSimulation){
  if(!batch)return;
  if(!batch.active){if(batch.status==='complete'){paused=true;render();renderBatch();persist();message(t('batchFinished'));return;}
   const id=job;nextTimer=setTimeout(()=>{if(id!==job||paused)return;adoptRun(B.begin(batch));scheduleAI();},simDisplay==='watch'?800:0);return;}
 }
 if(finished())return;T.resume(timer,now());
 if(isCPU()){const id=job;nextTimer=setTimeout(()=>{if(id===job&&!paused)request('ai');},0);}
}
function navigate(i){if(i<0||i>=states.length)return;pauseAll();clearHint();cursor=i;timer=T.restore(clocks[i]||T.create({turn:state().curPlayer}),now());setAngle(-state().gravityDir*90);lastStats=records[i-1]?.analysis||null;render();showStats(lastStats);persist();message(inSimulation?(prefs.lang==='sl'?'Sim nadaljuje shranjeno stanje; za novo vejo odpri Sim → Trenutna pozicija.':'Resume Sim restores its checkpoint; use Sim → Current position for a new branch.'):t('reviewNote'));}
function undo(){if(!cursor||inSimulation)return;pauseAll();clearHint();cursor--;if(game.mode==='cpu')while(cursor>0&&state().curPlayer!==game.human)cursor--;timer=T.restore(clocks[cursor]||T.create({turn:state().curPlayer}),now());timeout=null;paused=isCPU();setAngle(-state().gravityDir*90);lastStats=records[cursor-1]?.analysis||null;render();showStats(lastStats);persist();message('');scheduleAI();}
function redo(){
 if(loading||inSimulation||cursor>=states.length-1)return;
 pauseAll();clearHint();
 cursor++;
 if(game.mode==='cpu'&&cursor<states.length-1&&state().curPlayer!==game.human&&!state().result)cursor++;
 timer=T.restore(clocks[cursor]||T.create({turn:state().curPlayer}),now());
 timeout=null;paused=isCPU();setAngle(-state().gravityDir*90);
 lastStats=records[cursor-1]?.analysis||null;render();showStats(lastStats);persist();message('');scheduleAI();
}
function togglePause(){if(loading)return;if(!paused){pauseAll();return;}if(inSimulation){resumeBatch();return;}if(finished())return;paused=false;render();message('');scheduleAI();persist();}
function start(force=false){
 if(loading)return;if(!force&&cursor>0&&!finished()&&!confirm(t('newConfirm')))return;
 preferences();stopWork();clearHint();inSimulation=false;backup=null;kbActive=false;
 game={mode:prefs.mode,human:prefs.first==='cpu'?2:1,tools:Number(prefs.tools),engine:prefs.cpuEngine||'dcc',...(prefs.mode==='demo'?{policies:{1:prefs.demoRed,2:prefs.demoYellow}}:{})};states=[E.create(game.tools)];moves=[];archived=[];records=[];cursor=0;timeout=null;
 timer=T.create({...clockOptions(),turn:1,now:now()});clocks=[T.copy(timer)];paused=false;magMode=false;lastStats=null;setAngle(0);render();showStats(null);renderBatch();message('');persist();scheduleAI();
}
function importCompact(rawText,autoResume=false){
 const decoded=E.decodeCompact(rawText);
 pauseAll();clearHint();inSimulation=false;backup=null;kbActive=false;
 game=decoded.game;
 states=decoded.states;
 moves=decoded.moves;
 archived=[];
 records=moves.map(()=>({atUTC:new Date().toISOString(),think_ms:0,analysis:null}));
 clocks=states.map(s=>T.create({turn:s.curPlayer,now:now()}));
 cursor=decoded.cursor;
 timeout=null;
 timer=T.copy(clocks[cursor]);
 paused=!autoResume;
 magMode=false;lastStats=null;
 setAngle(-state().gravityDir*90);
 if(game.mode==='cpu'&&['classical','dcc'].includes(game.engine)){$('cpuEngine').value=game.engine;prefs.cpuEngine=game.engine;}
 render();showStats(null);renderBatch();persist();
 message(t('codeImported'));
 return decoded;
}
async function copyText(str,okKey){
 try{
  if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(str);}
  else{const ta=document.createElement('textarea');ta.value=str;ta.style.position='fixed';ta.style.opacity='0';document.body.append(ta);ta.select();document.execCommand('copy');ta.remove();}
  message(t(okKey));
  if($('shareFeedback'))$('shareFeedback').textContent=t(okKey);
 }catch(_){
  if($('shareCode')){$('shareCode').focus();$('shareCode').select();}
  message(t(okKey));
 }
}
function adoptRun(run){
 if(!run)return;game={mode:'demo',human:1,tools:batch.config.tools,policies:{...run.policies}};
 states=[E.copy(run.start)];moves=[];records=[];archived=[];clocks=[];timeout=null;cursor=0;timer=T.create({turn:run.start.curPlayer,now:now()});clocks.push(T.copy(timer));
 for(const row of run.trace){states.push(E.action(states.at(-1),row.move));moves.push(row.move);records.push(row);timer.used[row.side]+=row.compute_ms;timer.turn=states.at(-1).curPlayer;clocks.push(T.copy(timer));cursor++;}
 setAngle(-state().gravityDir*90);lastStats=null;clearHint();render();showStats(null);
}
function renderBatch(){
 $('resumeBatch').disabled=!batch||batch.status==='complete'||loading;$('backToPlay').disabled=!backup||loading;$('exportBatch').disabled=!batch;$('exportCSV').disabled=!batch;
 $('experimentHistory').replaceChildren();const defaultOption=document.createElement('option');defaultOption.textContent=prefs.lang==='sl'?'Prejšnji poskusi ('+pastBatches.length+')':'Earlier experiments ('+pastBatches.length+')';defaultOption.value='';$('experimentHistory').append(defaultOption);pastBatches.forEach((b,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=b.experimentId+' · '+b.runs.length+' games';$('experimentHistory').append(o);});$('experimentHistory').disabled=!pastBatches.length;
 $('runList').replaceChildren();if(!batch){$('batchStatus').textContent=t('noBatch');$('batchStats').replaceChildren();return;}
 const a=B.summarize(batch);$('batchStatus').textContent=batch.experimentId+' · '+batch.status+' · '+(batch.config.budget.mode==='work'?batch.config.budget.work+' transitions':batch.config.budget.ms+' ms');
 const rows=[t('progressGames')+': '+a.games+'/'+a.planned,t('winsLabel')+': '+a.dccWins+' / '+a.classicalWins+' / '+a.draws,
  t('redYellow')+': '+a.redWins+' / '+a.yellowWins,t('uniquePairs')+': '+a.uniqueStarts+' ('+a.pairs+')',
  a.pairBootstrap95?t('ci')+': '+a.pairBootstrap95.map(x=>(100*x).toFixed(1)+'%').join(' – '):t('noCI')];
 for(const p of ['classical','dcc']){const z=a.byPolicy[p];rows.push(label(p)+' · '+t('meanCompute')+': '+(z.meanComputeMs===null?'—':z.meanComputeMs.toFixed(1)+' ms')+' · '+t('toolsUsed')+': '+z.flips+' / '+z.magnets+' · Δ '+z.changes);}
 $('batchStats').replaceChildren();for(const text of rows){const div=document.createElement('div');div.textContent=text;$('batchStats').append(div);}
 batch.runs.forEach(run=>{const b=document.createElement('button');b.textContent='#'+(run.index+1)+' · '+run.state+' · '+(run.result===3?'½':run.result?color(run.result):'—');b.onclick=()=>{pauseAll();inSimulation=true;$('historyPanel').open=true;adoptRun(run);renderBatch();persist();message(inSimulation?(prefs.lang==='sl'?'Sim nadaljuje shranjeno stanje; za novo vejo odpri Sim → Trenutna pozicija.':'Resume Sim restores its checkpoint; use Sim → Current position for a new branch.'):t('reviewNote'));};$('runList').append(b);});
}
function resumeBatch(){
 if(!batch||batch.status==='complete')return;stopWork();if(!inSimulation&&!backup)backup=JSON.parse(JSON.stringify(session()));inSimulation=true;
 const run=B.begin(batch);if(!run)return;adoptRun(run);batch.status='running';paused=false;render();renderBatch();persist();message('');scheduleAI();
}
function openSim(){if(loading)return;pauseAll();$('simTools').value=String(game.tools);$('simNotice').textContent=t('batchReplace')+' '+t('seedNote');$('simDialog').showModal();}
function startSim(){
 const length=$('simLength').value,cfg={pairs:length==='single'?1:Number(length),single:length==='single',seed:Number($('simSeed').value),tools:Number($('simTools').value),start:$('simStartAt').value,red:$('simRed').value,yellow:$('simYellow').value,
  budget:{mode:$('computeMode').value,work:Number($('simWork').value),ms:Number($('simMs').value),depth:$('computeMode').value==='time'?S.LIMITS.depth:12},dcc:dccConfig()};
 try{const next=B.create(cfg,state());if(!inSimulation)backup=JSON.parse(JSON.stringify(session()));if(batch)pastBatches.push(batch);batch=next;simDisplay=$('simDisplay').value;inSimulation=true;$('simDialog').close();$('batchPanel').open=true;resumeBatch();}catch(e){$('simNotice').textContent=e.message;}
}
function validateSession(data){
 let raw=data;
 if(Array.isArray(data))raw={states:data,moves:[],game:{mode:data.at(-1)?.humanPlayer?'cpu':'pvp',human:data.at(-1)?.humanPlayer||1,tools:3},cursor:data.length-1};
 else if(data?.format==='flip4m.preview'&&data.schema===2&&data.rules===E.RULES)raw=data;
 else if(data?.format==='flip4m.lab.position'&&data.rules===E.RULES)raw={states:[data.state],moves:[],game:{mode:'pvp',human:1,tools:3},cursor:0};
 else if(data?.format!=='flip4m.lab.session'||data.schema!==1||data.rules!==E.RULES)throw Error('Unknown session format/rules');
 return validateSessionFields(raw);
}
function validateSessionFields(raw){
 const ss=raw.states;if(!Array.isArray(ss)||ss.length<1||ss.length>1024)throw Error('Invalid history');
 const clean=ss.map(E.validate),mm=Array.from({length:ss.length-1},(_,i)=>raw.moves?.[i]||null);
 for(let i=0;i<mm.length;i++)if(mm[i]&&(!E.validMove(clean[i],mm[i])||E.key(E.action(clean[i],mm[i]))!==E.key(clean[i+1])))throw Error('Move/history mismatch '+i);
 const g=raw.game;if(!g||!['cpu','pvp','demo'].includes(g.mode)||![1,2].includes(g.human)||![0,2,3].includes(g.tools))throw Error('Invalid players');
 if(g.engine&&!['classical','dcc'].includes(g.engine))throw Error('Invalid engine');
 if(g.policies&&[1,2].some(p=>!['classical','dcc'].includes(g.policies[p])))throw Error('Invalid side policy');
 if(!Number.isInteger(raw.cursor)||raw.cursor<0||raw.cursor>=ss.length)throw Error('Invalid cursor');
 const cc=clean.map((s,i)=>raw.clocks?.[i]?T.restore(raw.clocks[i],now()):T.create({turn:s.curPlayer,now:now()}));
 const ct=raw.clock?T.restore(raw.clock,now()):T.copy(cc[raw.cursor]);
 if(ct.turn!==clean[raw.cursor].curPlayer&&!clean[raw.cursor].result)throw Error('Clock side mismatch');
 if(raw.timeout&&(!Number.isInteger(raw.timeout.cursor)||raw.timeout.cursor<0||raw.timeout.cursor>=ss.length||![1,2].includes(raw.timeout.winner)))throw Error('Invalid timeout');
 if(raw.archived&&(!Array.isArray(raw.archived)||raw.archived.length>128))throw Error('Invalid variations');
 const aa=(raw.archived||[]).map(b=>{if(!b||!Array.isArray(b.states)||b.states.length>1024)throw Error('Invalid variation');return {...b,states:b.states.map(E.validate)};});
 return {game:{...g,engine:g.engine||'dcc'},states:clean,moves:mm,cursor:raw.cursor,clocks:cc,clock:ct,records:Array.isArray(raw.records)?raw.records.slice(0,mm.length):[],archived:aa,timeout:raw.timeout||null};
}
function installSession(x){
 stopWork();clearHint();({game,states,moves,records,clocks,cursor,timeout,archived}=x);timer=x.clock;paused=true;magMode=false;lastStats=null;setAngle(-state().gravityDir*90);render();showStats(null);
}
function download(data,name,type='application/json'){const blob=new Blob([typeof data==='string'?data:JSON.stringify(data,null,2)],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('start').onclick=()=>start();$('newGame').onclick=()=>start();$('rematch').onclick=()=>start(true);
$('flipLeft').onclick=()=>{if(canPlay())play({type:'flip',delta:1});};$('flipRight').onclick=()=>{if(canPlay())play({type:'flip',delta:-1});};$('magnet').onclick=()=>{if(canPlay()){clearHint();magMode=!magMode;render();}};
$('undo').onclick=undo;if($('redo'))$('redo').onclick=redo;
$('pause').onclick=togglePause;$('hint').onclick=$('compare').onclick=()=>{request('hint');$('analysisPanel').open=true;};$('prev').onclick=()=>navigate(cursor-1);$('next').onclick=()=>navigate(cursor+1);
$('help').onclick=()=>{pauseAll();$('helpDialog').showModal();};$('closeHelp').onclick=$('helpDone').onclick=()=>$('helpDialog').close();
$('lang').onclick=()=>{prefs.lang=prefs.lang==='sl'?'en':'sl';preferences();translate();persist();};$('theme').onclick=()=>{prefs.theme=prefs.theme==='dark'?'light':'dark';preferences();document.documentElement.dataset.theme=prefs.theme;};
for(const k of [...selectPrefs,...checkPrefs,'customSeconds','customIncrement'])$(k).addEventListener('change',()=>{preferences();if(!['showTimers','showTimestamps','difficulty','cpuEngine'].includes(k)&&!paused)pauseAll();render();persist();});
if($('quickTier')){
 $('quickTier').querySelectorAll('button[data-tier]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   const tier=btn.dataset.tier;
   setDifficulty(tier,tier==='master'?'dcc':undefined);
  });
 });
}
if($('copyCode'))$('copyCode').onclick=()=>copyText(getShareCode(),'codeCopied');
if($('copyUrl'))$('copyUrl').onclick=()=>copyText(getShareUrl(),'urlCopied');
if($('outcomeShare'))$('outcomeShare').onclick=()=>copyText(getShareUrl(),'urlCopied');
if($('importCodeBtn'))$('importCodeBtn').onclick=()=>{
 const raw=$('importCodeInput')?.value||'';
 try{importCompact(raw,false);if($('shareFeedback'))$('shareFeedback').textContent=t('codeImported');}
 catch(err){const msg=t('invalid')+': '+err.message;message(msg);if($('shareFeedback'))$('shareFeedback').textContent=msg;}
};
$('sim').onclick=openSim;$('closeSim').onclick=()=>$('simDialog').close();$('startSim').onclick=startSim;
$('swapEngines').onclick=()=>{[$('simRed').value,$('simYellow').value]=[$('simYellow').value,$('simRed').value];};
$('computeMode').onchange=()=>{$('simWork').disabled=$('computeMode').value!=='work';$('simMs').disabled=$('computeMode').value!=='time';};$('computeMode').onchange();
$('simStartAt').onchange=()=>{$('simTools').disabled=$('simStartAt').value==='current';};
$('resumeBatch').onclick=resumeBatch;$('backToPlay').onclick=()=>{if(!backup)return;pauseAll();const x=validateSessionFields(backup);inSimulation=false;backup=null;installSession(x);renderBatch();persist();message(t('returnNote'));};
$('experimentHistory').onchange=()=>{const value=$('experimentHistory').value;if(value==='')return;pauseAll();const chosen=pastBatches.splice(Number(value),1)[0];if(!chosen)return;if(batch)pastBatches.push(batch);batch=chosen;inSimulation=true;adoptRun(batch.active||batch.runs.at(-1)||B.begin(batch));paused=true;renderBatch();persist();};
$('exportBatch').onclick=()=>{if(batch)download(batch,batch.experimentId+'.json');};$('exportCSV').onclick=()=>{if(batch)download(B.csv(batch),batch.experimentId+'.csv','text/csv');};
$('save').onclick=()=>{download(envelope(),'Flip4M_Lab_2_7_'+Date.now()+'.json');message(t('exported'));};
$('bookmark').onclick=()=>download({format:'flip4m.lab.position',schema:1,rules:E.RULES,sourceVersion:VERSION,state:E.copy(state()),key:E.key(state())},'F4M_position_'+B.fingerprint(E.key(state()))+'.json');
$('load').onclick=()=>$('file').click();
$('file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{
 if(f.size>100*1024*1024)throw Error('Maximum file size: 100 MB');const data=JSON.parse(await f.text());
 if(data?.format==='flip4m.lab.batch'){const next=B.restore(data);pauseAll();if(!inSimulation)backup=JSON.parse(JSON.stringify(session()));if(batch)pastBatches.push(batch);batch=next;inSimulation=true;adoptRun(batch.active||batch.runs.at(-1)||B.begin(batch));paused=true;B.stop(batch);if(batch.nextIndex>=B.count(batch))batch.status='complete';renderBatch();persist();}
 else{const x=validateSession(data),nextBatch=data.batch?B.restore(data.batch):null,nextBackup=data.backup?validateSessionFields(data.backup):null,previous=(data.pastBatches||[]).map(B.restore);pauseAll();batch=nextBatch;pastBatches=previous;backup=nextBackup;inSimulation=!!data.inSimulation&&!!batch;simDisplay=data.simDisplay==='fast'?'fast':'watch';installSession(x);renderBatch();persist();}
 message(t('importOK'));
 }catch(err){message(t('invalid')+': '+err.message);}};
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||document.querySelector('dialog[open]'))return;
 const inTablist=!!e.target.closest?.('[role="tablist"]');
 const onControl=/BUTTON|A/.test(e.target.tagName)&&!e.target.classList.contains('cell');
 const k=e.key.toLowerCase();
 if(!inTablist&&(e.key==='ArrowLeft'||e.key==='ArrowRight')&&canPlay()&&!magMode){
  kbActive=true;kbCol=(kbCol+(e.key==='ArrowRight'?1:7))%8;
  if(onControl)$('playPanel')?.focus({preventScroll:true});
  paintKeyboardLane();message(t('kbLane')+' '+(kbCol+1));e.preventDefault();return;
 }
 if(!onControl&&(e.key==='Enter'||e.key==='ArrowDown')&&canPlay()&&!magMode){
  if(e.target.classList.contains('cell')&&e.key==='Enter')return;
  kbActive=true;play({type:'drop',col:visibleLaneToCol(kbCol)});e.preventDefault();return;
 }
 if(/^[1-8]$/.test(k)&&canPlay()&&!magMode){kbCol=+k-1;kbActive=true;play({type:'drop',col:visibleLaneToCol(kbCol)});e.preventDefault();return;}
 if(k==='u'&&e.shiftKey){redo();e.preventDefault();return;}
 if(k==='u'){undo();e.preventDefault();return;}
 if(k==='y'){redo();e.preventDefault();return;}
 if(k==='h'){request('hint');e.preventDefault();return;}
 if(k==='c'){$('coachToggle')?.click();e.preventDefault();return;}
 if(k==='m'){$('magnet').click();e.preventDefault();return;}
 if(k==='q'||(k==='r'&&e.shiftKey)){$('flipLeft').click();e.preventDefault();return;}
 if(k==='e'||k==='r'){$('flipRight').click();e.preventDefault();return;}
 if(!onControl&&k===' '){togglePause();e.preventDefault();}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!loading&&!paused)pauseAll();});window.addEventListener('pagehide',()=>{if(!loading)pauseAll();});
setInterval(renderClocks,100);
preferences();setAngle(0);translate();
(async()=>{
 let restored=false;
 const urlParams=new URLSearchParams(location.search);
 const sharedCode=urlParams.get('g')||(location.hash.match(/g=([A-Za-z0-9._-]+)/)||[])[1];
 const reqLang=(urlParams.get('lang')||'').toLowerCase();
 if(reqLang==='en'||reqLang==='sl'){prefs.lang=reqLang;preferences();}
 if(sharedCode){
  try{
   loading=false;
   importCompact(sharedCode,false);
   restored=true;
  }catch(err){
   loading=true;
   message(t('invalid')+': '+err.message);
  }
 }
 if(!restored){
  try{const data=await Store.read();if(data){const x=validateSession(data),nb=data.batch?B.restore(data.batch):null,bk=data.backup?validateSessionFields(data.backup):null,previous=(data.pastBatches||[]).map(B.restore);batch=nb;pastBatches=previous;backup=bk;inSimulation=!!data.inSimulation&&!!batch;simDisplay=data.simDisplay==='fast'?'fast':'watch';installSession(x);restored=true;}}catch(err){await Store.quarantine();console.warn('Flip4M checkpoint:',err.message);message(t('invalid')+': '+err.message);}
  loading=false;
  if(!restored)start(true);else{$('batchPanel').open=!!batch;render();renderBatch();message(t('restored'));}
 }
 translate();
 document.dispatchEvent(new Event('f4m:language'));
})();
window.F4MLab=Object.freeze({
 version:VERSION,
 snapshot:()=>JSON.parse(JSON.stringify(envelope())),
 status:()=>({paused,thinking,animating,loading,inSimulation,cursor,job,computeMode:lastComputeMode,difficulty:prefs.difficulty,engine:game.engine,search:searchRuntime?JSON.parse(JSON.stringify(searchRuntime)):null}),
 validateSave:validateSession,
 flush:()=>Store.flush(),
 pause:()=>pauseAll(),
 navigate,
 undo,
 redo,
 setDifficulty,
 getShareCode,
 getShareUrl,
 importCompact,
 evalHistory,
 setLanguage:lang=>{prefs.lang=lang==='en'?'en':'sl';preferences();translate();persist();document.dispatchEvent(new Event('f4m:language'));},
 saveForUpdate:async()=>{if(loading)throw Error('Still loading');pauseAll();const expected=JSON.stringify(session()),status=await persist();await Store.flush();if(status==='unavailable')throw Error('Save unavailable');const saved=await Store.read();validateSession(saved);if(JSON.stringify({game:saved.game,states:saved.states,moves:saved.moves,archived:saved.archived,records:saved.records,clocks:saved.clocks,cursor:saved.cursor,timeout:saved.timeout,clock:saved.clock})!==expected)throw Error('Save readback mismatch');return status;}
});
})();
