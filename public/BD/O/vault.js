/* BD O vault v2: one password entry, authenticated ciphertext, no plaintext password storage. */
(async function () {
'use strict';
const ROOT=new URL('./',location.href).pathname, SESSION='bd-o-v2-session', NOTES='bd-o-private-notes-v2';
const TE=new TextEncoder(), TD=new TextDecoder('utf-8',{fatal:true});
const $=id=>document.getElementById(id);
const from64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const to64=u=>btoa(String.fromCharCode(...new Uint8Array(u)));
const allowedNotes=['bd-o-font-size','bd-cardio-prep-v1','bd-cardio-prep-v1-size','bd-o-reader-percent-v1','ai8_status_font_scale_pct','cfh_private_notes_isolated_v2','cfh_layout_v2_Unified_V2','cfh_layout_v2_P1_SplitDock','cfh_sessions_history_v2','cfh_unified_bento_mode'];
let cfg, extraCfg={format:'BD-O-EXTRA-1',release:null,pages:{}}, master, bundle, sessionValue, storeData={}, queue=Promise.resolve();
let nativeStore, nativeSession;
const aad=kind=>TE.encode('BD/O:v2:'+kind+':'+(kind==='data'?cfg.release:cfg.vault));
function showError(text){const e=$('error');if(e)e.textContent=text;const b=$('unlock');if(b){b.disabled=false;b.textContent='Odkleni';}}
async function getText(path){
 const r=await fetch(ROOT+path,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
 if(!r.ok)throw new Error('Prenos zaščitenih podatkov ni uspel. Osveži stran.');
 return r.text();
}
async function digest(bytes){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');}
function validPage(s){return typeof s==='string'&&(cfg.pages.includes(s)||Object.hasOwn(extraCfg.pages||{},s));}
function loginURL(page){return ROOT+'index.html'+(page!=='index.html'?'?next='+encodeURIComponent(page):'');}
function readSession(){try{const x=JSON.parse(nativeSession.getItem(SESSION)||'null');return x&&x.vault===cfg.vault&&typeof x.key==='string'&&from64(x.key).length===32?x:null;}catch(_){return null;}}
function eraseSession(){try{nativeSession.removeItem(SESSION);nativeSession.removeItem('_bd_o_pp');}catch(_){}}
async function importMaster(raw){return crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);}
async function openBundle(){
 const chunks=await Promise.all(cfg.data.parts.map(async p=>{const t=await getText(p.path);if(await digest(TE.encode(t))!==p.sha256)throw new Error('Preverjanje celovitosti ni uspelo. Osveži stran.');return t;}));
 const bytes=from64(chunks.join(''));
 if(await digest(bytes)!==cfg.data.sha256)throw new Error('Preverjanje celovitosti ni uspelo.');
 const compressed=await crypto.subtle.decrypt({name:'AES-GCM',iv:from64(cfg.data.iv),additionalData:aad('data')},master,bytes);
 // Consume the readable stream concurrently: no writer/read deadlock on larger pages.
 const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));
 const json=TD.decode(await new Response(stream).arrayBuffer());
 bundle=JSON.parse(json);
 if(bundle.format!=='BD-O-PAGES-2'||!Array.isArray(bundle.fragments)||!bundle.pages||Object.keys(bundle.pages).length!==cfg.pages.length||!cfg.pages.every(p=>Array.isArray(bundle.pages[p])))throw new Error('Neveljaven zaščiten arhiv.');
}
function decodedPage(name){return bundle.pages[name].map(x=>typeof x==='number'?bundle.fragments[x]:x).join('');}
async function decodedExtraPage(name){
 const x=extraCfg.pages&&extraCfg.pages[name];if(!x)throw new Error('Zaščitena stran ni v dodatnem svežnju.');
 const chunks=await Promise.all(x.parts.map(async p=>{const t=await getText(p.path);if(await digest(TE.encode(t))!==p.sha256)throw new Error('Preverjanje dodatne strani ni uspelo.');return t;}));
 const bytes=from64(chunks.join(''));if(await digest(bytes)!==x.sha256)throw new Error('Celovitost dodatne strani ni potrjena.');
 const compressed=await crypto.subtle.decrypt({name:'AES-GCM',iv:from64(x.iv),additionalData:TE.encode('BD/O:v2:extra:'+cfg.release+':'+name)},master,bytes);
 const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));
 return TD.decode(await new Response(stream).arrayBuffer());
}
async function persistNotes(){
 const payload=JSON.stringify(storeData);
 queue=queue.then(async()=>{
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad('notes')},master,TE.encode(payload));
  nativeStore.setItem(NOTES,JSON.stringify({vault:cfg.vault,iv:to64(iv),cipher:to64(cipher)}));
 });
 return queue;
}
async function loadNotes(){
 const saved=nativeStore.getItem(NOTES);
 if(saved){const x=JSON.parse(saved);
  // Notes of an earlier key generation stay preserved under their own key; unlock continues with fresh notes.
  if(x.vault!==cfg.vault){try{nativeStore.setItem(NOTES+'-'+x.vault,saved);nativeStore.removeItem(NOTES);}catch(_){}}
  else storeData=JSON.parse(TD.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:from64(x.iv),additionalData:aad('notes')},master,from64(x.cipher))));}
 let migrate=false;
 for(const key of allowedNotes){const value=nativeStore.getItem(key);if(value!==null){if(!(key in storeData))storeData[key]=value;migrate=true;}}
 if(migrate){await persistNotes();for(const key of allowedNotes)nativeStore.removeItem(key);}
}
function storageWarning(){let el=$('bdo-storage-warning');if(!el){el=document.createElement('p');el.id='bdo-storage-warning';el.setAttribute('role','alert');el.style.cssText='padding:16px;background:#321922;color:#fff';document.body.prepend(el);}el.textContent='Zapiski se niso shranili. Pred zapiranjem jih kopiraj.';}
const safeStore={getItem:k=>Object.hasOwn(storeData,k)?storeData[k]:null,setItem:(k,v)=>{if(!allowedNotes.includes(k))throw new Error('Unsupported note key');storeData[k]=String(v);persistNotes().catch(storageWarning);},removeItem:k=>{delete storeData[k];persistNotes().catch(storageWarning);}};
async function lock(){
 try{await queue;}catch(_){storageWarning();return;}
 eraseSession();master=null;bundle=null;storeData={};document.documentElement.style.visibility='hidden';location.replace(ROOT+'index.html');
}
function guard(){if(!readSession()){document.documentElement.style.visibility='hidden';location.replace(ROOT+'index.html');return false;}document.documentElement.style.visibility='';return true;}
// Shared reader: +10 percentage points per tap, no application-level upper cap.
function installReader(){
 const root=document.documentElement, pref='bd-o-reader-percent-v1';
 const minus=$('fontMinus')||$('smaller'), plus=$('fontPlus')||$('larger');
 if(!minus||!plus||$('bdoFontReset'))return;
 const previousBody=parseFloat(getComputedStyle(document.body).fontSize);
 root.dataset.size='2';
 const normalBody=parseFloat(getComputedStyle(document.body).fontSize);
 const saved=safeStore.getItem(pref), parsed=Number(saved);
 let percent=saved!==null&&Number.isFinite(parsed)&&parsed>0?parsed:Math.round(previousBody/normalBody*100);
 if(!Number.isFinite(percent)||percent<=0)percent=100;
 percent=Math.max(70,percent);
 const reset=document.createElement('button');reset.id='bdoFontReset';reset.type='button';
 reset.title='Povrni običajno velikost črk (100 %)';
 plus.insertAdjacentElement('afterend',reset);
 minus.setAttribute('aria-label','Zmanjšaj črke');plus.setAttribute('aria-label','Povečaj črke');
 const style=document.createElement('style');style.id='bdoReaderStyle';style.textContent=`
 .top,.topbar{font-size:20px!important}
 .topin{flex-wrap:wrap;min-width:0;padding-top:6px;padding-bottom:6px}
 .tools{flex-wrap:wrap;max-width:100%;min-width:0}
 .tools button,.tools a{font-size:16px!important;min-height:44px;min-width:44px}
 #bdoFontReset{font-variant-numeric:tabular-nums;min-width:5em}
 main,article,section,.card,.content,.hero,.qcard,.summary,.priority,.list{min-width:0;overflow-wrap:anywhere}
 .actions button{min-width:0;max-width:100%;white-space:normal;overflow-wrap:anywhere}
 .qhead{grid-template-columns:28px auto minmax(0,1fr)}
 .qhead .num{width:auto;height:auto;min-width:42px;min-height:42px;padding:.15em .3em}
 html[data-bdo-large-font="true"] .qhead .qtitle{grid-column:1/-1}
 pre{max-width:100%;white-space:pre-wrap;overflow-wrap:anywhere;overflow-x:auto}
 `;document.head.appendChild(style);
 // Read every baseline before writing: nested elements are scaled once, not recursively.
 // Capturing computed sizes also includes fixed-pixel card captions and table text.
 const elements=[document.body,...document.body.querySelectorAll('*')].filter(el=>
  !['SCRIPT','STYLE','LINK','META','NOSCRIPT'].includes(el.tagName)&&!el.closest('.top,.topbar'));
 const rows=elements.map(el=>({el,value:el.style.getPropertyValue('font-size'),priority:el.style.getPropertyPriority('font-size'),px:0}));
 function measure(){
  for(const row of rows){if(row.value)row.el.style.setProperty('font-size',row.value,row.priority);else row.el.style.removeProperty('font-size');}
  for(const row of rows)row.px=parseFloat(getComputedStyle(row.el).fontSize);
 }
 function paint(){
  for(const row of rows){const px=row.px*percent/100;if(Number.isFinite(px)&&px>0)row.el.style.setProperty('font-size',px+'px','important');}
  root.dataset.bdoFontPercent=String(percent);root.dataset.bdoLargeFont=String(percent>=200);
  reset.textContent=percent+'%';reset.setAttribute('aria-label','Velikost '+percent+' %. Povrni na 100 %.');
  minus.disabled=percent<=70;plus.disabled=false;
 }
 function change(value){
  // Reject only invalid arithmetic; do not clamp legitimate large sizes.
  if(!Number.isFinite(value)||value<=0)return;
  percent=Math.max(70,value);paint();safeStore.setItem(pref,String(percent));
 }
 minus.onclick=()=>change(percent-10);plus.onclick=()=>change(percent+10);reset.onclick=()=>change(100);
 measure();paint();
 let pending=0;
 window.addEventListener('resize',()=>{cancelAnimationFrame(pending);pending=requestAnimationFrame(()=>{measure();paint();});});
}
function afterRender(){
 document.body.dataset.bdoUnlocked='true';
 let button=$('lockNow');
 if(!button){button=document.createElement('button');button.id='lockNow';button.type='button';button.textContent='Zakleni';const box=document.querySelector('.tools,.top-actions,.actions,.cfh-topbar .topbar-right')||document.body;if(box.matches&&box.matches('.topbar-right'))button.className='btn sm';box.appendChild(button);}
 button.onclick=lock;
 const here=location.pathname.replace(/\/+$/,'/');
 if(/\/BD\/O\/(?:index\.html)?$/i.test(here)){
  let med=$('bdoMedicationShortcut');
  if(!med){
   med=document.createElement('a');med.id='bdoMedicationShortcut';med.href=ROOT+'tablete.html';med.setAttribute('aria-label','Odpri dnevni načrt tablet');
   med.innerHTML='<span style="font-size:1.7em;line-height:1">💊</span><span style="min-width:0"><strong style="display:block;color:#fff;font:900 1.15em/1.2 system-ui,-apple-system,Segoe UI,sans-serif">Tablete · dnevni načrt</strong><small style="display:block;margin-top:4px;color:#b8c7d8;font:700 .78em/1.35 system-ui,-apple-system,Segoe UI,sans-serif">Danes / jutri · ura vstajanja · checkboxi · opomniki</small></span><span style="font-size:1.5em;color:#67e0d7;font-weight:900">→</span>';
   med.style.cssText='display:grid;grid-template-columns:auto 1fr auto;gap:14px;align-items:center;text-decoration:none;color:#f3f8ff;border:1px solid rgba(103,224,215,.65);border-radius:20px;background:linear-gradient(135deg,rgba(103,224,215,.15),rgba(121,192,255,.08)),#0d1727;padding:16px 18px;margin:0 0 16px;box-shadow:0 14px 36px rgba(0,0,0,.28);min-width:0';
   const hero=document.querySelector('.hero');
   const host=document.querySelector('main,.wrap,.container,.content');
   if(hero&&hero.parentNode)hero.insertAdjacentElement('afterend',med);else if(host)host.prepend(med);else document.body.prepend(med);
  }
  let dossier=$('bdoDossierShortcut');
  if(!dossier&&validPage('dosje.html')){
   dossier=document.createElement('a');dossier.id='bdoDossierShortcut';dossier.href=ROOT+'dosje.html';dossier.setAttribute('aria-label','Odpri celovit zdravstveni dosje');
   dossier.innerHTML='<span style="font-size:1.7em;line-height:1">🩺</span><span style="min-width:0"><strong style="display:block;color:#fff;font:900 1.15em/1.2 system-ui,-apple-system,Segoe UI,sans-serif">Zdravstveni dosje</strong><small style="display:block;margin-top:4px;color:#b8c7d8;font:700 .78em/1.35 system-ui,-apple-system,Segoe UI,sans-serif">Celovit pregled · izvidi · zdravila · napotnice · časovnica</small></span><span style="font-size:1.5em;color:#79c0ff;font-weight:900">→</span>';
   dossier.style.cssText='display:grid;grid-template-columns:auto 1fr auto;gap:14px;align-items:center;text-decoration:none;color:#f3f8ff;border:1px solid rgba(121,192,255,.65);border-radius:20px;background:linear-gradient(135deg,rgba(121,192,255,.15),rgba(103,224,215,.06)),#0d1727;padding:16px 18px;margin:0 0 16px;box-shadow:0 14px 36px rgba(0,0,0,.28);min-width:0';
   if(med&&med.parentNode)med.insertAdjacentElement('afterend',dossier);else if(hero&&hero.parentNode)hero.insertAdjacentElement('afterend',dossier);else if(host)host.prepend(dossier);else document.body.prepend(dossier);
  }
  let sef=$('bdoSefLink');
  if(!sef){sef=document.createElement('a');sef.id='bdoSefLink';sef.href=ROOT+'sef.html';sef.textContent='🔐 Sef';sef.title='Skrite poti, gesla in dostopi';sef.style.cssText='display:inline-flex;align-items:center;justify-content:center;min-height:42px;padding:8px 12px;border:1px solid #4c7b75;border-radius:999px;background:#10252b;color:#7fe8dd;font:800 14px/1.2 system-ui;text-decoration:none';const box=document.querySelector('.tools,.top-actions,.actions')||document.body;box.appendChild(sef);}
 }
 if(/\/BD\/O\/status(?:\.html|\/)?$/i.test(here)&&!$('bdoStatusLayman')){
  const s=document.createElement('script');s.id='bdoStatusLayman';s.src='/status/layman-popup-enhancer.js';s.defer=true;document.body.appendChild(s);
 }
 window.addEventListener('pageshow',guard);
 window.addEventListener('pagehide',()=>{document.documentElement.style.visibility='hidden';});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)guard();});
 document.addEventListener('click',async ev=>{
  const a=ev.target.closest('a[href]');if(!a||ev.defaultPrevented||ev.button!==0||ev.metaKey||ev.ctrlKey||ev.shiftKey||a.target==='_blank')return;
  const url=new URL(a.href,location.href);
  if(url.origin!==location.origin){a.rel='noopener noreferrer';a.referrerPolicy='no-referrer';return;}
  if(url.hash&&url.pathname===location.pathname&&url.search===location.search)return;
  ev.preventDefault();try{await queue;location.assign(url.href);}catch(_){storageWarning();}
 });
 const note=document.createElement('p');note.className='footer';note.style.cssText='font:14px/1.5 system-ui;color:#aebdd0;text-align:center;padding:14px';
 note.textContent='Odklenjeno v tem zavihku. Po uporabi izberi Zakleni. Zapiski so šifrirani v tem brskalniku; niso sinhronizirani med napravami.';document.body.appendChild(note);
 installReader();
}
async function render(name){
 let html=(extraCfg.pages&&extraCfg.pages[name])?await decodedExtraPage(name):decodedPage(name);
 // Only storage plumbing changes; original article markup and wording stay intact.
 html=html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi,(_,attrs,body)=>'<script'+attrs+'>'+body.replace(/\blocalStorage\b/g,'window.BDO.store')+'<\/script>');
 html=html.replace('</head>','<meta name="robots" content="noindex,nofollow,noarchive,nosnippet"><meta name="referrer" content="no-referrer"></head>');
 html=html.replace('</body>','<script>window.BDO.afterRender();<\/script></body>');
 window.BDO={store:safeStore,afterRender,lock};
 document.open();document.write(html);document.close();
}
async function unlock(ev){
 ev.preventDefault();const input=$('pw'),button=$('unlock');let value=input.value;
 if(!value){showError('Vnesi geslo.');return;}
 button.disabled=true;button.textContent='Odklepam…';$('error').textContent='';
 try{
  const material=await crypto.subtle.importKey('raw',TE.encode(value),'PBKDF2',false,['deriveKey']);
  value='';input.value='';
  const kek=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:from64(cfg.kdf.salt),iterations:cfg.kdf.iterations},material,{name:'AES-GCM',length:256},false,['decrypt']);
  let raw;
  try{raw=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:from64(cfg.wrap.iv),additionalData:aad('wrap')},kek,from64(cfg.wrap.cipher)));}catch(_){throw new Error('Napačno geslo.');}
  master=await importMaster(raw);await openBundle();await loadNotes();
  sessionValue={vault:cfg.vault,key:to64(raw)};raw.fill(0);
  nativeSession.setItem(SESSION,JSON.stringify(sessionValue));nativeSession.removeItem('_bd_o_pp');
  const next=new URLSearchParams(location.search).get('next');
  if(next==='sef'){location.replace(ROOT+'sef.html');return;}
  if(validPage(next)&&next!=='index.html'){location.replace(ROOT+next);return;}
  if(location.search)history.replaceState(null,'',ROOT+'index.html');await render('index.html');
 }catch(err){master=null;bundle=null;eraseSession();showError(err.message||'Odklepanje ni uspelo.');}
}
try{
 if(!window.isSecureContext||!crypto.subtle||!window.DecompressionStream)throw new Error('Odpri HTTPS naslov v posodobljenem brskalniku Safari, Chrome ali Edge.');
 nativeStore=window.localStorage;nativeSession=window.sessionStorage;
 const probe='bdo-test';nativeSession.setItem(probe,'1');nativeSession.removeItem(probe);
 cfg=JSON.parse(await getText('vault.json'));
 if(cfg.format!=='BD-O-VAULT-2'||cfg.kdf.iterations<600000)throw new Error('Neveljavna nastavitev zaščite.');
 try{const x=JSON.parse(await getText('vault-extra.json'));if(x.format==='BD-O-EXTRA-1'&&x.release===cfg.release&&x.pages)extraCfg=x;}catch(_){extraCfg={format:'BD-O-EXTRA-1',release:cfg.release,pages:{}};}
 const leaf=decodeURIComponent(location.pathname.split('/').filter(Boolean).pop()||'');
 const page=leaf==='O'?'index.html':leaf.endsWith('.html')?leaf:leaf+'.html';
 const target=validPage(page)?page:'index.html';
 const existing=readSession();
 if(!existing&&target!=='index.html'){location.replace(loginURL(target));return;}
 $('gate').hidden=false;
 if(existing){try{master=await importMaster(from64(existing.key));await openBundle();await loadNotes();sessionValue=existing;await render(target);return;}catch(_){eraseSession();master=null;bundle=null;if(target!=='index.html'){location.replace(loginURL(target));return;}}}
 $('form').addEventListener('submit',unlock);$('unlock').disabled=false;
 $('show').addEventListener('click',()=>{const p=$('pw');p.type=p.type==='password'?'text':'password';$('show').textContent=p.type==='password'?'Pokaži':'Skrij';});
}catch(err){if($('gate'))$('gate').hidden=false;showError(err.message||'Zaščiteni portal trenutno ni dosegljiv.');}
})();
