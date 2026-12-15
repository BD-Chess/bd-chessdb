'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'public/index.html'),'utf8');
const data=JSON.parse(fs.readFileSync(path.join(root,'public/site-search-index.json'),'utf8'));
// Since ee527fd8 the MDL×DCC brand toggles the Guide; BD opens the story page and LAB opens Start.
assert.match(html,/<button class="brand-home" id="guide-brand-toggle"/);
assert.match(html,/<nav class="brand-sub"[^>]*><a href="\.\/BD\/zgodba\/">BD<\/a><span aria-hidden="true">×<\/span><button id="guide-toggle"[^>]*>AI<\/button><a href="\.\/Start\/index\.html">LAB<\/a><\/nav>/);
assert.ok(fs.existsSync(path.join(root,'public/BD/zgodba/index.html')),'BD story page exists');
// Search remains left of the menu; the book and settings stay inside the menu.
assert.match(html,/<div class="utilities"><button class="utility search-utility" id="search-open"[^>]*>S<\/button><details class="main-menu"/);
assert.match(html,/<div class="main-menu-actions"><a class="main-menu-action" id="book-link" href="\.\/knjiga\/"/);
assert.ok(fs.existsSync(path.join(root,'public/knjiga/index.html')),'Book page exists');
assert.match(html,/id="landing-compact-header"/);
for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
 if(!/application\/ld\+json|\bsrc=/.test(m[1]))new vm.Script(m[2]);
}
assert.equal(data.body_indexed,false,'No protected bodies indexed');
assert.equal(data.total_pages,data.items.length);
assert.match(html,/home:'https:\/\/193\.77\.159\.220\//);
assert.match(html,/dom:'https:\/\/193\.77\.159\.220\//);

const canonical=url=>url.replace(/\/index\.html$/i,'/').replace(/\/+$/,'').toLowerCase();
const targets=['/Start/index.html','/chess-lab/','/S/new/','/Trip/new/','/F4M/new/','/CW/new/'];
for(const url of targets){
 const matches=data.items.filter(x=>canonical(x.url)===canonical(url));
 assert.equal(matches.length,1,'One canonical result: '+url);
 if(url!==targets[0])assert.equal(matches[0].channel,'lab');
}
// Execute actual production normalization, seeds, index merge and ranking, not a test copy.
const runtime=html.match(/<script id="landing-runtime">([\s\S]*?)<\/script>/)[1];
const seed=runtime.slice(runtime.indexOf('const BASE='),runtime.indexOf('function localPath'));
const helpers=runtime.slice(runtime.indexOf('function localPath'),runtime.indexOf('let history=[]'));
const search=runtime.slice(runtime.indexOf('async function loadIndex'),runtime.indexOf('function historyView'));
const submit=runtime.match(/^\$\('#search-form'\)\.addEventListener\('submit',[^\n]+/m)[0];
async function check(base,offline){
 let submitHandler,navigated;
 const location=new URL(base);location.assign=url=>{navigated=url;};
 const context={URL,Map,document:{baseURI:base},location,render(){},remember(){},input:{value:''},results:[],active:-1,
  $:selector=>{assert.equal(selector,'#search-form');return {addEventListener(type,handler){assert.equal(type,'submit');submitHandler=handler;}};},
  fetch:async()=>{
  if(offline)throw Error('Offline');return {ok:true,json:async()=>data};
 }};
 vm.createContext(context);
 vm.runInContext(seed+helpers+search+submit+';globalThis.qa={shortlist,loadIndex,get pages(){return pages}}',context);
 function checkDirectRoutes(phase){
  const tsp=context.qa.shortlist('8ztsp');
  assert.ok(tsp.some(p=>new URL(p.url).pathname.toLowerCase().endsWith('/tsp/8ztsp/')),'8zTSP is searchable '+phase);
  context.input.value='8ztsp';context.results=tsp;context.active=-1;navigated=null;
  submitHandler({preventDefault(){}});
  assert.ok(new URL(navigated).pathname.toLowerCase().endsWith('/tsp/8ztsp/'),'Enter opens 8zTSP '+phase);
  const home=['home','dom','HOME',' DOM ','domača','domača stran'];
  const start=['start','Start','bd start','začetna','začetna stran'];
  for(const q of [...home,...start]){
   const target=home.includes(q)?'https://193.77.159.220/':new URL('Start/index.html',base).href;
   const matches=context.qa.shortlist(q);
   assert.equal(matches[0]?.url,target,'First result '+phase+': '+q);
   // Exercise the real submit handler. Plain Enter takes the direct route; since 485068cd an
   // arrow-selected (active) result deliberately wins over the direct route.
   context.input.value=q;context.results=matches;context.active=-1;navigated=null;
   let prevented=false;
   submitHandler({preventDefault(){prevented=true;}});
   assert.equal(prevented,true);
   assert.equal(navigated,target,'Enter '+phase+': '+q);
   if(matches.length>1){
    context.active=1;navigated=null;
    submitHandler({preventDefault(){}});
    assert.equal(navigated,matches[1].url,'Arrow-selected result wins '+phase+': '+q);
   }
  }
 }
 checkDirectRoutes('before index');
 await context.qa.loadIndex();
 checkDirectRoutes('after index');
 const first=q=>canonical(new URL(context.qa.shortlist(q)[0]?.url).pathname.replace(new URL(base).pathname.replace(/\/$/,''),''));
 assert.equal(context.qa.shortlist('LAB').length,6,'Only the six active LAB entrances');
 for(const q of ['šah lab','chess lab','lab chess','sah lab'])assert.equal(first(q),'/chess-lab');
 for(const [q,target] of [['sudoku lab','/s/new'],['trip lab','/trip/new'],['flip4m lab','/f4m/new'],['križanke lab','/cw/new'],['crosswords lab','/cw/new'],['dualframe','/nara/dualframe-lab'],['Start','/start'],['/Start/','/start'],['začetna','/start'],['chess','/chess']])assert.equal(first(q),target,q);
 for(const q of ['home','dom','domaca','domaca stran'])assert.equal(new URL(context.qa.shortlist(q)[0]?.url).href,'https://193.77.159.220/',q);
 assert.equal(context.qa.shortlist('lab no-such-project-321').length,0);
 assert.ok(context.qa.shortlist('LAB').every(x=>!x.url.includes('/old/')));
 console.log('PASS actual search ranking and Enter routing',new URL(base).pathname,offline?'fallback':'global index','before/after index');
}
(async()=>{
 for(const base of ['https://www.mdlxdcc.org/','https://bd-chess.github.io/bd-chessdb/'])for(const offline of [false,true])await check(base,offline);
 console.log('PASS landing header/search source, canonical LAB metadata, languages, global and offline fallback');
})().catch(e=>{console.error(e);process.exitCode=1});
