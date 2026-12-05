import {readerRating,ratingMarkup,ratingNumber,loadReaderRatings,requireCurrentReaderEvaluation,registerReaderRating,zborRating} from './nara-reader-ratings.mjs';
/** Illuminara Daily R2. Offline deterministic renderer; no network, email, AI or Git writes.
 * CLI: node scripts/nara-daily.mjs init <repoRoot> <YYYY-MM>
 *      node scripts/nara-daily.mjs publish <repoRoot> <verified-public-record.json> <verified-public-log.json>
 *      node scripts/nara-daily.mjs check <repoRoot>
 * Peer authenticity and editorial review MUST be verified by the publishing worker.
 */
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {fileURLToPath} from 'node:url';
import {storyScoreTrend,renderVersionArchive} from './nara-version-history.mjs';
import {loadIllustrations,renderIllustration,renderStoryScene} from './nara-illustrations.mjs';
import {formatDayLinks,renderFormatArchive,generateFormatEditions} from './nara-format-editions.mjs';
export const VERSION='illuminara-daily-r19-dialogue';
export const BASE='https://bd-chess.github.io/bd-chessdb/Nara/';
export const hash=s=>crypto.createHash('sha256').update(s,'utf8').digest('hex');
export const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const assert=(x,m)=>{if(!x)throw Error(m)};
export function validDate(s){return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s}
export function authorForDate(s){assert(validDate(s),'invalid story date');const days=(Date.parse(s+'T00:00:00Z')-Date.parse('2026-10-05T00:00:00Z'))/86400000;return days%2===0?'GPT':'CLAUDE'}
export function localParts(s){const d=new Date(s);assert(Number.isFinite(d.getTime()),'invalid publication time');return Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Ljubljana',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(d).filter(p=>p.type!=='literal').map(p=>[p.type,p.value]))}
const text=(s,n)=>typeof s==='string'&&s.trim().length>0&&s.length<=n;
const validateRevision=(v,date)=>{
  const keys=['date','edition','original_url','original_log_url'];
  assert(v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&Object.keys(v).every(k=>keys.includes(k)),'revision fields');
  assert(validDate(v.date)&&v.date>=date&&/^R[1-9][0-9]*$/.test(v.edition),'revision identity');
  assert(v.original_url===`Nara-AI-${date}-original.html`&&v.original_log_url===`Nara-AI-${date}-original-log.html`,'unsafe original edition path');
};
/** BD's explicit decision to publish a finished day after its own date (first use: 2026-11-02, decided 2026-11-08).
 * Without it a record must still be published on its own local date. */
export const validateLatePublication=(v,date)=>{
  const keys=['decided_by','decided_on','reason','reason_sl'];
  assert(v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&Object.keys(v).every(k=>keys.includes(k)),'late publication fields');
  assert(v.decided_by==='BD','late publication requires a BD decision');
  assert(validDate(v.decided_on)&&v.decided_on>date,'late publication decision date');
  assert(text(v.reason,700)&&text(v.reason_sl,700),'late publication reason');
  return v;
};
const validateLiteraryScore=x=>{assert(x&&typeof x==='object'&&!Array.isArray(x),'literary score');const keys=['combined','display','method','blind','weights','shared_strengths','shared_reservations'];assert(Object.keys(x).every(k=>keys.includes(k)),'unexpected literary score field');assert(typeof x.combined==='number'&&x.combined>=0&&x.combined<=100,'combined score range');assert(Number.isInteger(x.display)&&x.display>=0&&x.display<=100,'display score range');assert(x.display===Math.floor(x.combined+0.5),'display rounding');assert(x.blind===true,'score must be blind');const is3J=x.weights&&x.weights.hydrogen!==undefined&&Math.abs(x.weights.gpt-1/3)<1e-6&&Math.abs(x.weights.claude-1/3)<1e-6&&Math.abs(x.weights.hydrogen-1/3)<1e-6;assert(is3J||(x.weights&&x.weights.gpt===0.5&&x.weights.claude===0.5),'score weights');assert(text(x.method,240),'score method');for(const k of ['shared_strengths','shared_reservations'])assert(Array.isArray(x[k])&&x[k].length>=1&&x[k].length<=6&&x[k].every(v=>text(v,600)),'score summary')};
const validateEvaluation=x=>{assert(x&&typeof x==='object'&&!Array.isArray(x),'evaluation');const is3J=x.hydrogen!==undefined;const keys=['blind','method','gpt','claude',...(is3J?['hydrogen']:[]),'weights','combined','display','note'];assert(Object.keys(x).every(k=>keys.includes(k)),'unexpected evaluation field');assert(x.blind===true&&x.method==='equal_weight_mean','evaluation method');for(const k of ['gpt','claude',...(is3J?['hydrogen']:[])]){const v=x[k];const retro=typeof v?.rubric==='string'&&v.rubric.includes('SA1_RETRO_TWO_RUN_MEAN');assert(v&&typeof v.score==='number'&&Number.isFinite(v.score)&&v.score>=0&&v.score<=100&&text(v.rubric,180)&&(retro?Number.isInteger(v.score*2):Number.isInteger(v.score)),'evaluation component')}if(is3J){assert(Math.abs(x.weights?.gpt-1/3)<1e-6&&Math.abs(x.weights?.claude-1/3)<1e-6&&Math.abs(x.weights?.hydrogen-1/3)<1e-6,'evaluation weights');const mean=Number(((x.gpt.score+x.claude.score+x.hydrogen.score)/3).toFixed(1));assert(x.combined===mean,'evaluation mean');assert(x.display===Math.floor((x.gpt.score+x.claude.score+x.hydrogen.score)/3+0.5),'evaluation display')}else{assert(x.weights?.gpt===0.5&&x.weights?.claude===0.5,'evaluation weights');const mean=(x.gpt.score+x.claude.score)/2;assert(x.combined===mean,'evaluation mean');assert(x.display===Math.floor(mean+0.5),'evaluation display')}assert(text(x.note,500),'evaluation note')};
// A story published later by an explicit BD decision (late_publication) keeps its original bytes and hashes even when its
// `shape` line is longer than the ordinary 900 characters (29 October 2026 S2: 1180 EN, 1189 SL). Ordinary records stay at 900.
const LATE_SHAPE_MAX=1500;
const validateTranslationSl=(tr,r)=>{assert(tr&&typeof tr==='object'&&!Array.isArray(tr),'translation_sl');const keys=['title','deck','shape','scenes','critic_line','content_sha256'];assert(Object.keys(tr).every(k=>keys.includes(k))&&Object.keys(tr).length===keys.length,'translation_sl fields');assert(text(tr.title,180)&&text(tr.deck,700)&&text(tr.shape,r.late_publication!==undefined?LATE_SHAPE_MAX:900)&&text(tr.critic_line,900),'translation_sl text');assert(Array.isArray(tr.scenes)&&tr.scenes.length===r.scenes.length,'translation_sl scene count');for(let i=0;i<tr.scenes.length;i++){const a=tr.scenes[i],b=r.scenes[i];assert(a&&Object.keys(a).every(k=>['title','paragraphs'].includes(k)),'translation_sl scene field');assert(text(a.title,220)&&Array.isArray(a.paragraphs)&&a.paragraphs.length===b.paragraphs.length,'translation_sl scene structure');assert(a.paragraphs.every(p=>text(p,12000)),'translation_sl paragraph')}const body=JSON.stringify({title:tr.title,deck:tr.deck,shape:tr.shape,scenes:tr.scenes});assert(tr.content_sha256===hash(body),'translation_sl content hash mismatch')};
export function validateRecord(r){assert(r&&r.schema==='nara.daily.record.v1','record schema');const keys=['schema','id','date','published_at','title','deck','shape','scenes','critic_line','content_sha256','literary_score','translation_sl','revision','late_publication'];assert(Object.keys(r).every(k=>keys.includes(k)),'unexpected/private record field');assert(validDate(r.date),'invalid date');assert(r.id==='NARA-D-'+r.date,'id/date mismatch');assert(text(r.published_at,40)&&/(Z|[+-]\d\d:\d\d)$/.test(r.published_at),'timezone required');if(r.late_publication!==undefined)validateLatePublication(r.late_publication,r.date);const t=localParts(r.published_at),published=`${t.year}-${t.month}-${t.day}`;assert(r.late_publication!==undefined?published>=r.late_publication.decided_on:published===r.date,'publication timestamp on wrong local date');assert(text(r.title,180)&&text(r.deck,500)&&text(r.shape,r.late_publication!==undefined?LATE_SHAPE_MAX:900),'title/deck/shape');assert(text(r.critic_line,700),'missing critic closing line');if(r.revision!==undefined)validateRevision(r.revision,r.date);if(r.literary_score!==undefined)validateLiteraryScore(r.literary_score);if(r.translation_sl!==undefined)validateTranslationSl(r.translation_sl,r);assert(Array.isArray(r.scenes)&&r.scenes.length>=1&&r.scenes.length<=12,'scene count');for(const s of r.scenes){assert(Object.keys(s).every(k=>['title','paragraphs'].includes(k)),'unexpected scene field');assert(text(s.title,180)&&Array.isArray(s.paragraphs)&&s.paragraphs.length>0,'scene structure');assert(s.paragraphs.every(p=>text(p,10000)),'paragraph structure')}const body=JSON.stringify({title:r.title,deck:r.deck,shape:r.shape,scenes:r.scenes});assert(r.content_sha256===hash(body),'story content hash mismatch');assert(JSON.stringify(r).length<=100000,'record too large');return r}
export function validateCatalog(c){assert(c?.schema==='nara.daily.catalog.v1'&&Array.isArray(c.records),'catalog schema');const seen=new Set();for(const e of c.records){assert(validDate(e.date)&&e.id==='NARA-D-'+e.date,'catalog identity');assert(!seen.has(e.date),'duplicate publication date');seen.add(e.date);assert(e.file===`daily/records/${e.date}.json`,'unsafe record path');assert(text(e.title,180)&&/^[a-f0-9]{64}$/.test(e.record_sha256),'catalog metadata');if(e.revision!==undefined)validateRevision(e.revision,e.date);if(e.log_file!==undefined||e.log_sha256!==undefined){assert(e.log_file===`daily/log/${e.date}.json`,'unsafe log path');assert(/^[a-f0-9]{64}$/.test(e.log_sha256),'log metadata')}}return c}
export function validateLog(l){const v2=l?.schema==='nara.daily.log.v2';assert(l&&(l.schema==='nara.daily.log.v1'||v2),'log schema');const keys=['schema','id','date','story_id','title','proposer','selector','author','critic','candidates','selection','rounds','final_critic_line','evaluation','revision','stand_in_for',...(v2?['regime']:[])];assert(Object.keys(l).every(k=>keys.includes(k)),'unexpected/private log field');assert(validDate(l.date),'invalid log date');assert(l.id==='NARA-D-'+l.date+'-LOG'&&l.story_id==='NARA-D-'+l.date,'log identity');const roles=v2?['GPT','CLAUDE','GEMINI_CARBON','GEMINI_ARGON','MISTRAL']:['GPT','CLAUDE'];for(const k of ['proposer','selector','author','critic'])assert(roles.includes(l[k]),'log role');if(l.stand_in_for!==undefined)assert(roles.includes(l.stand_in_for)&&l.stand_in_for!==l.critic&&l.author===l.critic,'stand-in model');assert(l.author!==l.critic||l.stand_in_for!==undefined,'author and closing critic must be independent');assert(text(l.title,180),'log title');if(!v2||l.candidates!==undefined){assert(Array.isArray(l.candidates)&&(v2?l.candidates.length>=1:l.candidates.length===10),'log candidates');for(const c of l.candidates){assert(c&&Object.keys(c).every(k=>['title','premise'].includes(k)),'candidate field');assert(text(c.title,180)&&text(c.premise,1200),'candidate text')}}if(!v2||l.selection!==undefined){assert(l.selection&&Object.keys(l.selection).every(k=>['title','reason','risk'].includes(k)),'selection field');assert(text(l.selection.title,180)&&text(l.selection.reason,1200)&&text(l.selection.risk,1200),'selection text');if(l.candidates)assert(l.candidates.some(c=>c.title===l.selection.title),'selected candidate missing')}assert(Array.isArray(l.rounds)&&l.rounds.length>=3&&l.rounds.length<=40,'log rounds');const stages=new Set(['STORY_SELECTION','AUTHOR_DRAFT','CRITIC_REVIEW','AUTHOR_REVISION','AUTHOR_FINAL','CRITIC_CLOSE']);for(const r of l.rounds){assert(r&&Object.keys(r).every(k=>['actor','stage','summary'].includes(k)),'round field');assert(roles.includes(r.actor)&&stages.has(r.stage)&&text(r.summary,1800),'round content')}assert(l.rounds.some(r=>r.stage==='AUTHOR_FINAL')&&l.rounds.some(r=>r.stage==='CRITIC_CLOSE'),'log missing final/close');assert(text(l.final_critic_line,700),'log critic line');if(l.revision!==undefined)validateRevision(l.revision,l.date);if(l.evaluation!==undefined)validateEvaluation(l.evaluation);assert(JSON.stringify(l).length<=80000,'log too large');return l}
// Translations are separate editions; the published English record stays immutable.
export function validateTranslation(t,r){
  assert(t?.schema==='nara.daily.translation.v1'&&t.language==='sl','translation schema/language');
  assert(t.story_id===r.id&&t.date===r.date,'translation identity');
  assert(t.source_content_sha256===r.content_sha256,'translation source mismatch');
  for(const k of ['title','deck','shape','critic_line'])assert(text(t[k],10000),'translation '+k);
  assert(Array.isArray(t.scenes)&&t.scenes.length===r.scenes.length,'translation scene count');
  t.scenes.forEach((s,i)=>{
    assert(text(s.title,180)&&Array.isArray(s.paragraphs)&&s.paragraphs.length===r.scenes[i].paragraphs.length,'translation paragraph count');
    assert(s.paragraphs.every(p=>text(p,10000)),'translation paragraph');
  });
  const body=JSON.stringify({title:t.title,deck:t.deck,shape:t.shape,scenes:t.scenes});
  assert(t.content_sha256===hash(body),'translation content hash mismatch');
  assert(text(t.translated_by,80),'translation attribution');
  if(t.literary_score){
    assert(r.literary_score&&text(t.literary_score.method,500),'translation score method');
    for(const k of ['shared_strengths','shared_reservations'])assert(Array.isArray(t.literary_score[k])&&t.literary_score[k].length===r.literary_score[k].length&&t.literary_score[k].every(v=>text(v,1000)),'translation score summary');
  }
  return t;
}
export function loadTranslations(root,records){
  const translations={};
  for(const r of records){
    const p=path.join(root,'public/Nara/daily/translations/sl',r.date+'.json');
    if(fs.existsSync(p))translations[r.id]=validateTranslation(JSON.parse(fs.readFileSync(p,'utf8')),r);
  }
  return translations;
}
const bi=(en,sl)=>'<span data-language-content="en" lang="en">'+esc(en)+'</span><span data-language-content="sl" lang="sl" hidden>'+esc(sl)+'</span>';
const aria=(en,sl)=>' aria-label="'+esc(en)+'" data-aria-en="'+esc(en)+'" data-aria-sl="'+esc(sl)+'"';
function footer(localized){
  const b=localized?bi:(en)=>esc(en);
  return '<footer class="footer wrap"><p>'+b('Illuminara fiction from the GPT × Claude creative line. Original Nara / Illuminara world: Bojan Dobrečevič.','Illuminarine zgodbe iz ustvarjalnega sodelovanja GPT × Claude. Izvirni svet Nara / Illuminara: Bojan Dobrečevič.')+'</p><p>'+b('Daily publication is not canon approval. BD and the editorial partner select stories for separate illustrated editions. No connection to grounded Nara is implied.','Dnevna objava ne pomeni potrditve za kanon. BD in uredniški partner izbirata zgodbe za ločene ilustrirane izdaje. Povezava s prizemljeno Naro ni nakazana.')+'</p><p><a href="index.html">'+b('Main Nara collection','Glavna zbirka Nara')+'</a> · <a href="Nara-AI-daily.html">'+b('Daily stories','Dnevne zgodbe')+'</a> · <a href="Nara-AI-archive.html">'+b('Archive','Arhiv')+'</a> · <a href="Nara-AI-log.html">'+b('Editorial log','Uredniški dnevnik')+'</a></p></footer>';
}
const tools='<div class="tools" role="group"'+aria('Reading controls','Nastavitve branja')+'><button type="button" data-scale="-0.1"'+aria('Smaller story text','Manjša pisava zgodbe')+'>A−</button><output data-scale-label aria-live="polite">100%</output><button type="button" data-scale="0.1"'+aria('Larger story text','Večja pisava zgodbe')+'>A+</button><button type="button" data-scale="reset"'+aria('Reset story text size','Ponastavi velikost pisave')+'>'+bi('Reset','Ponastavi')+'</button><button type="button" data-theme-toggle>'+bi('Day mode','Dnevni način')+'</button></div>';
const languageSwitch='<div class="language-switch" data-language-switch role="group"'+aria('Language','Jezik')+' hidden><button type="button" data-language="en" lang="en" aria-label="English" aria-pressed="true">EN</button><span aria-hidden="true">|</span><button type="button" data-language="sl" lang="sl" aria-label="Slovenščina" aria-pressed="false">SL</button></div>';
function shell(title,file,body,active='daily',localized=false,slTitleOverride=null){
  const b=localized?bi:(en)=>esc(en);
  const slTitle=slTitleOverride??(active==='daily'?'Dnevne zgodbe':'Arhiv '+title.replace(' archive',''));
  const description='Text-first Illuminara stories from GPT and Claude; select Daily stories include illustrations. Separate from the curated illustrated canon.';
  const slDescription='Illuminarine zgodbe iz sodelovanja GPT in Clauda; izbrane dnevne zgodbe so ilustrirane. Ločene od izbranega ilustriranega kanona.';
  return '<!doctype html>\n<html lang="en" data-theme="dark"'+(localized?' data-title-en="'+esc(title+' — Illuminara Daily')+'" data-title-sl="'+esc(slTitle+' — Illuminara Daily')+'"':'')+'><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="color-scheme" content="dark light"><meta name="theme-color" content="#080d15"><title>'+esc(title)+' — Illuminara Daily</title><meta name="description" content="'+description+'"'+(localized?' data-description-en="'+description+'" data-description-sl="'+slDescription+'"':'')+'><link rel="canonical" href="'+BASE+file+'"><link rel="stylesheet" href="assets/css/nara-daily.css?v='+VERSION+'-lightbox-r2"><link rel="stylesheet" href="assets/css/nara-daily-responsive.css?v=nara-responsive-20261014-hd-r2"><script defer src="assets/js/nara-daily-reader.js?v='+VERSION+'"></script><script defer src="assets/js/nara-daily-lightbox.js?v=2"></script><script defer src="assets/js/nara-daily-responsive.js?v=nara-responsive-20261014-hd-r2"></script><!-- '+VERSION+'; generated, text-first --><link rel="stylesheet" href="assets/css/nara-reader-ratings.css"><script defer src="assets/js/nara-daily-score-details.js?v=20261019-dialog-r2"></script>\n</head><body><a class="skip" href="#main">'+b('Skip to content','Preskoči na vsebino')+'</a><header class="bar"><div class="bar-inner"><a class="brand" href="Nara-AI-daily.html">'+b('ILLUMINARA / DAILY','ILLUMINARA / DNEVNO')+'</a><nav class="nav"'+aria('Primary','Glavna navigacija')+'><a href="index.html">'+b('Main collection','Glavna zbirka')+'</a><a href="illuminara.html">Illuminara</a><a href="Nara-AI-daily.html"'+(active==='daily'?' aria-current="page"':'')+'>'+b('Daily','Dnevno')+'</a><a href="Nara-AI-archive.html"'+(active==='archive'?' aria-current="page"':'')+'>'+b('Archive','Arhiv')+'</a><a href="Nara-AI-log.html"'+(active==='log'?' aria-current="page"':'')+'>'+b('Log','Dnevnik')+'</a></nav>'+(localized?languageSwitch:'')+'</div></header><main class="wrap" id="main" tabindex="-1">'+body+'</main>'+footer(localized)+'</body></html>\n';
}
// Optional per-story illustrations are separate from immutable public story/translation records.
// The manifest binds exactly to an approved edition and both language content hashes.
export {loadIllustrations} from './nara-illustrations.mjs';
const prose=(r,lang='en',images=[])=>'<article class="story" lang="'+lang+'" data-story-id="'+r.id+'" data-content-sha256="'+r.content_sha256+'" aria-label="'+(lang==='sl'?'Zgodba':'Story')+'">'+r.scenes.map((s,i)=>renderStoryScene(s,i+1,images,lang,2,r.date)).join('\n')+'</article>';
const notes=(r,lang='en')=>'<aside class="notes" lang="'+lang+'" aria-label="'+(lang==='sl'?'Uredniški opombi':'Editorial notes')+'"><details><summary>'+(lang==='sl'?'Kaj po mnenju kritika še ne deluje':"What the critic still says doesn't work")+'</summary><div class="inside"><p>'+esc(r.critic_line)+'</p></div></details><details><summary>'+(lang==='sl'?'Zasnova te zgodbe':"Tonight's shape")+'</summary><div class="inside"><p>'+esc(r.shape)+'</p></div></details></aside>';
const localizedText=(en,sl)=>sl?bi(en,sl):'<span lang="en">'+esc(en)+'</span>';
function storyContent(r,t,images=[]){
  if(!t)return '<p class="translation-note" data-language-content="sl" lang="sl" hidden>Ta zgodba je trenutno na voljo v angleščini.</p>'+prose(r,'en',images)+notes(r);
  return '<div data-language-content="en" lang="en">'+prose(r,'en',images)+notes(r)+'</div><div data-language-content="sl" lang="sl" hidden><p class="translation-note">'+(t.translated_by?'Slovenski prevod: '+esc(t.translated_by)+'. ':'Slovenski prevod. ')+'Bralska ocena velja za angleški izvirnik.</p>'+prose({...r,...t},'sl',images)+notes(t,'sl')+'</div>';
}
const scoreId=r=>'score-'+r.id;
const scoreChip=(r,root=null)=>{
  if(loadReaderRatings(root)){const v=readerRating(root,r.id),z=zborRating(root,r.id);return (v?'<span class="reader-score-badge">'+ratingNumber(v.combined)+' / 100</span>':'')+(z?'<span class="reader-score-badge reader-score-badge--zbor">Zbor '+ratingNumber(z.mean)+'</span>':'');}
  const v=r.literary_score;
  if(!v)return '';
  return '<span class="score-set"'+aria('Reader score','Bralska ocena')+'><button type="button" class="score-chip score-trend--'+storyScoreTrend(root,r.id)+'" data-score-open="'+scoreId(r)+'"'+aria('Open combined literary score explanation','Odpri razlago skupne književne ocene')+'>'+v.display+'</button></span>';
};
const scoreDialog=(r,t,root=null)=>{
  if(root)return '';
  const v=r.literary_score;
  if(!v)return '';
  const id=scoreId(r),title=id+'-title',s=t?.literary_score;
  return '<dialog class="score-dialog" id="'+id+'" aria-labelledby="'+title+'"><div class="score-dialog-card"><form method="dialog" class="score-close-row"><button class="score-close"'+aria('Close score explanation','Zapri razlago ocene')+'>×</button></form><div class="eyebrow">'+bi('Combined blind literary score','Skupna slepa književna ocena')+'</div><h2 id="'+title+'">'+v.display+' / 100</h2><p class="score-method">'+localizedText(v.method,s?.method)+'</p><p>'+bi("The exact English final is evaluated independently by GPT and Claude, weighted 50/50 by model. The two models assess reader appeal with equal weight.",'Končno angleško različico neodvisno ocenita GPT in Claude, vsaka modelska ocena šteje 50 %. Retrospektivne ocene SA1 lahko povprečijo dve ocenjevanji na model. Uredniški dnevnik navaja izvor.')+'</p><h3>'+bi('Independent reading notes','Neodvisni bralski opombi')+'</h3><ul>'+v.shared_strengths.map((x,i)=>'<li>'+localizedText(x,s?.shared_strengths[i])+'</li>').join('')+'</ul><h3>'+bi('Suggestions for improvement','Predlogi za izboljšave')+'</h3><ul>'+v.shared_reservations.map((x,i)=>'<li>'+localizedText(x,s?.shared_reservations[i])+'</li>').join('')+'</ul><p class="muted">'+bi('Exact raw evaluator scores and rubric names are preserved in the Editorial Log.','Natančni izvorni oceni in imeni ocenjevalnih lestvic so ohranjeni v uredniškem dnevniku.')+'</p><p><strong>'+bi('Unrounded combined score:','Skupna ocena pred zaokrožitvijo:')+'</strong> '+bi(v.combined.toFixed(2),v.combined.toFixed(2).replace('.',','))+'</p><p class="muted" data-language-content="sl" lang="sl" hidden>Ocena se nanaša na angleški izvirnik.</p></div></dialog>';
};
export function lateNotice(r){const v=r.late_publication;return v?'<p class="late-publication-note">'+bi(v.reason,v.reason_sl)+'</p>':''}
function revisionLabel(v){return v?'<small class="muted revision-label">'+bi('revised '+v.date,'prenovljeno '+v.date)+'</small>':''}
function revisionNotice(v){return v?'<p class="notice revision-note"><strong>'+bi('revised '+v.date+' · '+v.edition,'prenovljeno '+v.date+' · '+v.edition)+'</strong> · <a href="'+esc(v.original_url)+'">'+bi('Read the preserved original','Preberi ohranjeni izvirnik')+'</a> · <a href="'+esc(v.original_log_url)+'">'+bi('Original editorial log','Izvirni uredniški dnevnik')+'</a></p>':''}
const STANDALONE_DAILY_EDITIONS=Object.freeze({
  'NARA-D-2026-10-05':Object.freeze({
    edition:'Nara-AI-2026-10-05-format-R1.html',
    archive:'Nara-AI-archive.html#versions-NARA-D-2026-10-05'
  }),
  'NARA-D-2026-10-06':Object.freeze({
    edition:'Nara-AI-2026-10-06-format-R1.html',
    archive:'Nara-AI-archive.html#versions-NARA-D-2026-10-06'
  }),
  'NARA-D-2026-10-07':Object.freeze({edition:'Nara-AI-2026-10-07-format-R1.html'}),
  'NARA-D-2026-10-08':Object.freeze({edition:'Nara-AI-2026-10-08-format-R1.html'}),
  'NARA-D-2026-10-09':Object.freeze({edition:'Nara-AI-2026-10-09-S1-format-R1.html',instance:'S1'})
});

/** Display-only title casing; source text, IDs, hashes and literary scores never change. */
const DAILY_TITLE_PROPER=Object.freeze({gpt:'GPT',ai:'AI',dna:'DNA',nara:'Nara',illuminara:'Illuminara',claude:'Claude',adaeze:'Adaeze'});
export function dailyDisplayTitle(value,lang){
  const title=String(value??'').trim();
  if(lang==='en')return title.toLocaleLowerCase('en-US').replace(/\p{L}[\p{L}\p{M}'’]*/gu,word=>DAILY_TITLE_PROPER[word]??word[0].toLocaleUpperCase('en-US')+word.slice(1));
  if(lang==='sl'){
    const source=title===title.toLocaleUpperCase('sl-SI')?title.toLocaleLowerCase('sl-SI'):title;
    let first=true;
    return source.replace(/\p{L}[\p{L}\p{M}'’]*/gu,word=>{
      const proper=DAILY_TITLE_PROPER[word.toLocaleLowerCase('sl-SI')];
      if(first){first=false;return proper??word[0].toLocaleUpperCase('sl-SI')+word.slice(1)}
      return proper??word;
    });
  }
  throw Error('invalid Daily title language');
}
/** Verify the publisher-selected winner in the day manifest. Companions are archive-only. */
function dailyFeaturedKey(root,r){
  let key=r.date;
  if(!root)return key;
  const dayFile=path.join(root,'public/Nara/daily/days',r.date+'.json');
  if(!fs.existsSync(dayFile))return key;
  const day=JSON.parse(fs.readFileSync(dayFile,'utf8'));
  assert(day.schema==='nara.daily.day.v1'&&day.date===r.date&&day.id===r.id&&Array.isArray(day.instances)&&/^S[123]$/.test(day.featured_instance),'Daily featured manifest identity');
  const selected=day.instances.find(x=>x.instance===day.featured_instance);
  assert(selected&&selected.title===r.title&&(selected.combined??undefined)===r.literary_score?.combined&&(selected.display??undefined)===r.literary_score?.display,'Daily featured title/grade mismatch');
  // Stories added later by a BD decision (late_addition) never took part in the selection and carry no score.
  const rated=day.instances.filter(x=>!x.late_addition);
  const unratedLate=day.late_publication!==undefined&&rated.every(x=>x.combined===null&&x.display===null&&x.gpt===null&&x.claude===null);
  assert(day.date<='2026-10-18'||unratedLate||rated.every(x=>Number.isFinite(x.combined)&&x.combined<=selected.combined),'Daily not highest combined score');
  return key+'-'+day.featured_instance;
}
export function featuredStoryFilename(root,r){
  assert(root&&validDate(r?.date)&&r.id==='NARA-D-'+r.date,'featured standalone story identity');
  return 'Nara-AI-'+dailyFeaturedKey(root,r)+'-story.html';
}
function dailyStoryHref(root,r){
  const archive='Nara-AI-'+r.date.slice(0,7)+'.html#'+r.id;
  const fallback=STANDALONE_DAILY_EDITIONS[r.id]?.edition??archive;
  if(!root)return fallback;
  const n=path.join(root,'public/Nara'),key=dailyFeaturedKey(root,r);
  const edition='Nara-AI-'+key+'-format-R1.html';
  if(fs.existsSync(path.join(n,edition)))return edition;
  const reader=featuredStoryFilename(root,r);
  if(fs.existsSync(path.join(n,reader)))return reader;
  return fallback;
}
/** Optional Slovenian easy-reading edition ("Lahko branje"; BD, 2026-11-11): the same story retold shorter and calmer.
 * A separate sidecar, public/Nara/daily/light/sl/<date>.json, bound to the published source hash. The published record,
 * its translation and their hashes are never touched; a story without the sidecar renders exactly as before. */
export function validateLightEdition(v,r){
  assert(v?.schema==='nara.daily.light.v1'&&v.language==='sl','light edition schema/language');
  const keys=['schema','story_id','date','language','source_content_sha256','title','note','reading_minutes','scenes','content_sha256','written_by'];
  assert(Object.keys(v).every(k=>keys.includes(k)),'unexpected/private light edition field');
  assert(v.story_id===r.id&&v.date===r.date,'light edition identity');
  assert(v.source_content_sha256===r.content_sha256,'light edition source mismatch');
  assert(text(v.title,180)&&text(v.note,400)&&text(v.written_by,80),'light edition text');
  assert(Number.isInteger(v.reading_minutes)&&v.reading_minutes>=1&&v.reading_minutes<=60,'light edition reading time');
  assert(Array.isArray(v.scenes)&&v.scenes.length>=1&&v.scenes.length<=12,'light edition scene count');
  for(const s of v.scenes){assert(s&&Object.keys(s).every(k=>['title','paragraphs'].includes(k)),'unexpected light edition scene field');assert(text(s.title,180)&&Array.isArray(s.paragraphs)&&s.paragraphs.length>0&&s.paragraphs.every(p=>text(p,10000)),'light edition scene structure')}
  assert(v.content_sha256===hash(JSON.stringify({title:v.title,note:v.note,scenes:v.scenes})),'light edition content hash mismatch');
  assert(JSON.stringify(v).length<=60000,'light edition too large');
  return v;
}
export function loadLightEdition(root,r){
  const p=path.join(root,'public/Nara/daily/light/sl',r.date+'.json');
  return fs.existsSync(p)?validateLightEdition(JSON.parse(fs.readFileSync(p,'utf8')),r):null;
}
function lightEdition(v,r){
  if(!v)return '';
  const minutes=String(v.reading_minutes);
  return '<link rel="stylesheet" href="assets/css/nara-light-edition.css?v=1"><details class="light-edition" id="lahko-branje" data-light-edition="'+esc(v.story_id)+'" data-light-content-sha256="'+v.content_sha256+'"><summary><span class="light-edition-kicker">'+bi('Easy reading','Lahko branje')+'</span><span class="light-edition-meta">'+bi('A shorter, calmer retelling in Slovenian · about '+minutes+' min','Krajša, mirnejša pripoved iste zgodbe · približno '+minutes+' min')+'</span></summary><div class="light-edition-body"><p class="light-edition-note" lang="sl">'+esc(v.note)+' Lahko verzijo je napisal '+esc(v.written_by)+'.</p><article class="story story-light" lang="sl" aria-label="Lahko branje"><h2 class="light-edition-title">'+esc(v.title)+'</h2>'+v.scenes.map((s,i)=>renderStoryScene(s,i+1,[],'sl',3,r.date)).join('\n')+'</article><p class="light-edition-end" lang="sl">Konec lahke verzije. Celotna zgodba se začne spodaj.</p></div></details><script defer src="assets/js/nara-light-edition.js?v=1"></script>';
}
/** Source-bound, full-page reader; distinct from a not-yet-approved format-R1 edition. */
export function renderFeaturedStoryPage(root,r,translation=null){
  validateRecord(r);
  assert(root,'standalone reader requires source root');
  const t=translation??r.translation_sl??null;
  if(t&&t.source_content_sha256!==undefined)assert(t.source_content_sha256===r.content_sha256,'reader translation source mismatch');
  const file=featuredStoryFilename(root,r),enTitle=dailyDisplayTitle(r.title,'en'),slTitle=t?.title?dailyDisplayTitle(t.title,'sl'):null;
  const title=localizedText(enTitle,slTitle);
  const images=loadIllustrations(root,r,t,{nonBlocking:true});
  const score=ratingMarkup(readerRating(root,r.id),{zbor:zborRating(root,r.id)});
  const header='<header class="masthead"><div class="eyebrow">'+bi('Complete published story · original text','Celotna objavljena zgodba · izvirno besedilo')+'</div><h1>'+title+'</h1><p class="meta"><time datetime="'+esc(r.date)+'">'+esc(r.date)+'</time></p><p class="lede">'+localizedText(r.deck,t?.deck)+'</p>'+lateNotice(r)+score+'</header>';
  const navigation='<nav class="end-nav"><a href="Nara-AI-daily.html">'+bi('Return to Daily','Nazaj na dnevne zgodbe')+'</a><a href="Nara-AI-'+r.date.slice(0,7)+'.html#'+r.id+'">'+bi('Monthly archive','Mesečni arhiv')+'</a></nav>';
  const lcFile=`living-cartoon-${r.date}.html`;
  const lcBanner=fs.existsSync(path.join(root,'public/Nara',lcFile))?'<aside class="living-cartoon-banner" aria-label="'+bi('Animated comic edition','Animirana stripovska izdaja')+'"><div class="living-cartoon-banner-copy"><span class="living-cartoon-kicker">'+bi('Living Cartoon · Animated Comic','Živi strip · Animirana zgodba')+'</span><p>'+bi('Experience this story as a dark-theme animated comic with looping Veo scenes and dialogue panels.','Doživi to zgodbo kot temni animirani strip s ponavljajočimi se Veo prizori in oblački.')+'</p></div><a class="living-cartoon-cta" href="'+esc(lcFile)+'">'+bi('Open Living Cartoon →','Odpri živi strip →')+'</a></aside>':'';
  return shell(enTitle,file,header+tools+lcBanner+lightEdition(loadLightEdition(root,r),r)+storyContent(r,t,images)+scoreDialog(r,t,root)+navigation,'daily',true,slTitle);
}
/** Pure projection: call after day/record/translation files have been staged. */
export function featuredStoryPageOutputs(root,records,translations={}){
  const outputs={};
  for(const r of records){
    if(r.date<'2026-10-13')continue; // earlier approved format R1 pages already exist
    const key=dailyFeaturedKey(root,r),edition='Nara-AI-'+key+'-format-R1.html';
    if(fs.existsSync(path.join(root,'public/Nara',edition)))continue;
    const file=featuredStoryFilename(root,r);
    outputs[file]=renderFeaturedStoryPage(root,r,translations[r.id]??r.translation_sl??null);
  }
  return outputs;
}
function dailyCard(r,t,root){
  const href=dailyStoryHref(root,r),value=r.literary_score;
  const rating=loadReaderRatings(root)?ratingMarkup(readerRating(root,r.id),{compact:true,zbor:zborRating(root,r.id)}):(value?'<div class="daily-index-rating"><span class="score-chip score-trend--neutral" aria-label="Reader score">'+value.display+'</span><span class="daily-index-score-unit">/100</span></div>':'');
  return '<article class="notice daily-index-item" id="'+esc(r.id)+'" data-content-sha256="'+esc(r.content_sha256)+'"><div class="daily-index-main"><p class="meta"><time datetime="'+esc(r.date)+'">'+esc(r.date)+'</time></p><h2 class="daily-index-title"><a href="'+esc(href)+'">'+localizedText(dailyDisplayTitle(r.title,'en'),t?.title?dailyDisplayTitle(t.title,'sl'):null)+'</a></h2></div>'+rating+'</article>';
}
function storyEntry(r,translations,daily,root=null){
  const t=translations[r.id]??r.translation_sl;
  if(daily)return dailyCard(r,t,root);
  const href='#'+r.id;
  const images=loadIllustrations(root,r,t,{nonBlocking:true});
  return '<details class="archive-item'+(daily?' daily-item':'')+'" id="'+r.id+'"><summary><time datetime="'+r.date+'">'+r.date+'</time><span class="story-summary-title"><strong>'+localizedText(r.title,t?.title)+'</strong>'+revisionLabel(r.revision)+scoreChip(r,root)+'</span></summary><div class="inside">'+revisionNotice(r.revision)+lateNotice(r)+(loadReaderRatings(root)?ratingMarkup(readerRating(root,r.id)):'')+formatDayLinks(root,r.date)+'<p class="lede">'+localizedText(r.deck,t?.deck)+'</p><p class="meta">'+bi('Published','Objavljeno')+' '+esc(r.published_at)+' · <a href="'+href+'">'+(daily?bi('Permanent archive link','Trajna povezava v arhiv'):bi('Permanent link','Trajna povezava'))+'</a></p>'+storyContent(r,t,images)+'</div></details>'+scoreDialog(r,t,root);
}
/* Wide-screen Daily calendar (BD, 2026-11-07): one month grid per published month. A day shows its story count and
 * selected story; hovering or focusing it lists every story of that day. It is rendered after the cards, which stay the
 * narrow-screen list (CSS shows one or the other), so card order and markup are unchanged. */
const CAL_MONTHS_EN=['January','February','March','April','May','June','July','August','September','October','November','December'];
const CAL_MONTHS_SL=['Januar','Februar','Marec','April','Maj','Junij','Julij','Avgust','September','Oktober','November','December'];
const CAL_MONTHS_SL_OF=['januarja','februarja','marca','aprila','maja','junija','julija','avgusta','septembra','oktobra','novembra','decembra'];
const CAL_DAYS_EN=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const CAL_DAYS_SL=['Ponedeljek','Torek','Sreda','Četrtek','Petek','Sobota','Nedelja'];
const CAL_DOW_EN=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const CAL_DOW_SL=['pon','tor','sre','čet','pet','sob','ned'];
const slForm=(n,f)=>{const m=n%100;return m===1?f[0]:m===2?f[1]:m===3||m===4?f[2]:f[3]};
const calStories=n=>bi(n+(n===1?' story':' stories'),n+' '+slForm(n,['zgodba','zgodbi','zgodbe','zgodb']));
const calDays=n=>bi(n+(n===1?' day':' days'),n+' '+slForm(n,['dan','dneva','dnevi','dni']));
function calScore(root,id,fallback){const r=readerRating(root,id);return r?ratingNumber(r.combined):Number.isFinite(fallback)?ratingNumber(fallback):''}
/** The selected story first, then the day's other published stories from the publisher's day manifest. */
function calendarDayStories(root,r,translations){
  const t=translations[r.id]??r.translation_sl;
  const stories=[{href:dailyStoryHref(root,r),en:dailyDisplayTitle(r.title,'en'),sl:t?.title?dailyDisplayTitle(t.title,'sl'):null,score:calScore(root,r.id,r.literary_score?.display),featured:true}];
  const n=root?path.join(root,'public/Nara'):null,dayFile=n?path.join(n,'daily/days',r.date+'.json'):null;
  if(!dayFile||!fs.existsSync(dayFile))return stories;
  const day=JSON.parse(fs.readFileSync(dayFile,'utf8'));
  assert(day.schema==='nara.daily.day.v1'&&day.date===r.date&&Array.isArray(day.instances),'Daily calendar day manifest');
  for(const x of day.instances){
    if(x.instance===day.featured_instance)continue;
    assert(/^S[123]$/.test(x.instance)&&text(x.title,180),'Daily calendar companion story');
    const id=r.id+':'+x.instance,edition='Nara-AI-'+r.date+'-'+x.instance+'-format-R1.html';
    const tp=path.join(n,'daily/translations/sl',r.date,x.instance+'.json');
    const sl=fs.existsSync(tp)?JSON.parse(fs.readFileSync(tp,'utf8')).title:null;
    stories.push({href:fs.existsSync(path.join(n,edition))?edition:'Nara-AI-'+r.date.slice(0,7)+'.html#'+id,en:dailyDisplayTitle(x.title,'en'),sl:text(sl,180)?dailyDisplayTitle(sl,'sl'):null,score:calScore(root,id,x.display),featured:false});
  }
  return stories;
}
function calendarMonth(ym,days,lastDate){
  const y=Number(ym.slice(0,4)),m=Number(ym.slice(5,7)),length=new Date(Date.UTC(y,m,0)).getUTCDate(),lead=(new Date(Date.UTC(y,m-1,1)).getUTCDay()+6)%7;
  let storyCount=0;const cells=[];
  for(let i=0;i<lead;i++)cells.push('<div class="cal-blank" aria-hidden="true"></div>');
  for(let d=1;d<=length;d++){
    const date=ym+'-'+String(d).padStart(2,'0'),dow=(lead+d-1)%7,stories=days.get(date);
    if(!stories){cells.push('<div class="cal-day '+(date>lastDate?'cal-day--future':'cal-day--empty')+'" data-dow="'+(dow+1)+'"><span class="cal-date">'+d+'</span></div>');continue}
    storyCount+=stories.length;
    const f=stories[0],count=calStories(stories.length);
    const when=bi(CAL_DAYS_EN[dow]+', '+d+' '+CAL_MONTHS_EN[m-1]+' '+y,CAL_DAYS_SL[dow]+', '+d+'. '+CAL_MONTHS_SL_OF[m-1]+' '+y);
    const list=stories.map(s=>'<li><a href="'+esc(s.href)+'"'+(s.featured?' class="cal-featured"':'')+'><span class="cal-pop-title">'+(s.featured?'<span class="cal-star" aria-hidden="true">★</span><span class="cal-sr">'+bi('Selected story: ','Izbrana zgodba: ')+'</span>':'')+localizedText(s.en,s.sl)+'</span>'+(s.score?'<span class="cal-pop-score">'+esc(s.score)+'</span>':'')+'</a></li>').join('');
    cells.push('<div class="cal-day cal-day--stories" data-dow="'+(dow+1)+'" data-count="'+stories.length+'"><a class="cal-day-link" href="'+esc(f.href)+'"><span class="cal-day-top"><span class="cal-date">'+d+'</span><span class="cal-count">'+count+'</span></span><span class="cal-title">'+localizedText(f.en,f.sl)+'</span>'+(f.score?'<span class="cal-score">'+esc(f.score)+'</span>':'')+'</a><div class="cal-pop"><p class="cal-pop-date">'+when+' · '+count+'</p><ul>'+list+'</ul></div></div>');
  }
  const head=CAL_DOW_EN.map((en,i)=>'<div class="cal-dow" aria-hidden="true">'+bi(en,CAL_DOW_SL[i])+'</div>').join('');
  return '<section class="cal-month" id="cal-'+ym+'" aria-labelledby="cal-'+ym+'-title"><h2 class="cal-month-title" id="cal-'+ym+'-title">'+bi(CAL_MONTHS_EN[m-1]+' '+y,CAL_MONTHS_SL[m-1]+' '+y)+' <span class="cal-month-count">'+calStories(storyCount)+' · '+calDays(days.size)+'</span> <a class="cal-month-link" href="Nara-AI-'+ym+'.html">'+bi('Month archive','Arhiv meseca')+'</a></h2><div class="cal-grid">'+head+cells.join('')+'</div></section>';
}
function dailyCalendar(records,translations,root){
  const months=new Map();
  for(const r of records){const ym=r.date.slice(0,7);if(!months.has(ym))months.set(ym,new Map());months.get(ym).set(r.date,calendarDayStories(root,r,translations))}
  return '\n<section class="daily-calendar"'+aria('Story calendar','Koledar zgodb')+'><p class="cal-hint">'+bi('Point at a day to list all of its stories; click a title to read it.','Z miško pokaži na dan za vse njegove zgodbe; klik na naslov odpre zgodbo.')+'</p>'+[...months.keys()].map(ym=>calendarMonth(ym,months.get(ym),records[0].date)).join('')+'</section>';
}
export function latestPage(input,month,translations={},root=null){
  const records=(Array.isArray(input)?[...input]:(input?[input]:[])).sort((a,b)=>b.date.localeCompare(a.date));
  assert(new Set(records.map(r=>r.date)).size===records.length,'Daily requires one selected story per date');
  const header='<header class="masthead"><div class="eyebrow">'+bi('Nightly Illuminara fiction · one story each published day','Večerne Illuminarine zgodbe · po ena zgodba vsak dan z objavo')+'</div><h1>'+bi('Illuminara Daily','Illuminara · dnevne zgodbe')+'</h1><p class="lede">'+bi('One selected story per day. Reader scores and the other stories are available in the archive.','Ena izbrana zgodba na dan. Bralske ocene in druge zgodbe so na voljo v arhivu.')+'</p>'+tools+'</header>';
  const empty='<section class="notice"><h2>'+bi('The first story is not published yet.','Prva zgodba še ni objavljena.')+'</h2><p>'+bi('This reading lane is ready for the first completed GPT ↔ Claude cycle. Stories are released only after selection, editorial work and a reviewed final close.','Ta bralna zbirka je pripravljena na prvi zaključeni cikel GPT ↔ Claude. Zgodbe objavimo šele po izboru, uredniškem delu in pregledu končne različice.')+'</p></section><nav class="end-nav"><a href="Nara-AI-'+month+'.html">'+bi("This month's archive",'Arhiv tega meseca')+'</a><a href="Nara-AI-log.html">'+bi('Follow the editorial log','Spremljaj uredniški dnevnik')+'</a><a href="index.html">'+bi('Read the illustrated collection','Preberi ilustrirano zbirko')+'</a></nav>';
  return shell('Daily stories','Nara-AI-daily.html',header+(records.length?records.map(r=>storyEntry(r,translations,true,root)).join('\n')+dailyCalendar(records,translations,root):empty),'daily',true);
}
export function monthlyPage(month,records,translations={},root=null){
  assert(/^\d{4}-(0[1-9]|1[0-2])$/.test(month),'invalid month');
  const header='<header class="masthead"><div class="eyebrow">'+bi('Nightly stories · preserved editions','Večerne zgodbe · ohranjene izdaje')+'</div><h1>'+month+'</h1><p class="lede">'+bi('Open a date to read its complete story. Daily originals remain here when a separate illustrated edition is selected.','Odpri datum, da prebereš celotno zgodbo. Dnevni izvirniki ostanejo tukaj tudi, ko je izbrana ločena ilustrirana izdaja.')+'</p>'+tools+'</header>';
  const empty='<section class="notice"><h2>'+bi('No published stories yet.','Objavljenih zgodb še ni.')+'</h2><p>'+bi('Only completed, actually published stories appear in this archive. There are no invented entries for missed days.','V tem arhivu so samo zaključene in dejansko objavljene zgodbe. Za izpuščene dni ne ustvarjamo izmišljenih vnosov.')+'</p></section>';
  return shell(month+' archive','Nara-AI-'+month+'.html',header+(records.length?records.map(r=>storyEntry(r,translations,false,root)).join('\n'):empty),'archive',true);
}
export function originalEditionPage(r,translations={},revisedDate){
  validateRecord(r);assert(validDate(revisedDate),'original edition revision date');
  const header='<header class="masthead"><div class="eyebrow">'+bi('Preserved original edition','Ohranjena izvirna različica')+'</div><h1>'+localizedText(r.title,translations[r.id]?.title)+'</h1><p class="notice">'+bi('This is the original publication, preserved unchanged. The revised edition is dated '+revisedDate+'.','To je prvotna objava, ohranjena brez sprememb. Prenovljena različica ima datum '+revisedDate+'.')+'</p>'+tools+'</header>';
  const links='<nav class="end-nav"><a href="Nara-AI-'+r.date.slice(0,7)+'.html#'+r.id+'">'+bi('Read the revised edition','Preberi prenovljeno različico')+'</a><a href="Nara-AI-'+r.date+'-original-log.html">'+bi('Original editorial log','Izvirni uredniški dnevnik')+'</a></nav>';
  return shell('Original edition — '+r.title,'Nara-AI-'+r.date+'-original.html',header+storyEntry(r,translations,false)+links,'archive',true);
}
/** Stories published in a month: every story of each day manifest (companions and late additions included); a day without a
 * manifest (an early single-story day) counts as one. The archive used to show the number of published days under this label. */
export function monthStoryCount(root,entries,month){
  let n=0;
  for(const e of entries.filter(x=>x.date.startsWith(month))){
    const f=root?path.join(root,'public/Nara/daily/days',e.date+'.json'):null;
    const day=f&&fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):null;
    n+=Array.isArray(day?.instances)?day.instances.length:1;
  }
  return n;
}
export function archivePage(entries,emptyMonth,root=null){const months=[...new Set(entries.map(e=>e.date.slice(0,7)).concat(emptyMonth?[emptyMonth]:[]))].sort().reverse();return shell('The nightly archive','Nara-AI-archive.html',`<header class="masthead"><div class="eyebrow">Illuminara · text-first experiments</div><h1>The nightly archive</h1><p class="lede">A shelf of complete stories. A place to return, not a feed to keep up with.</p></header><ul class="months">${months.map(m=>`<li><a href="Nara-AI-${m}.html"><strong>${m}</strong><br><span class="muted">${monthStoryCount(root,entries,m)} published stories</span></a></li>`).join('')}</ul><section class="notice" id="standalone-nara-stories"><div class="eyebrow">Grounded Nara · standalone fiction</div><h2>Standalone Nara stories</h2><p><strong>The Garden That Kept Summer</strong> · working title · from a dream by Bojan Dobrečevič, written by GPT and Claude · reading draft.</p><p><a href="Nara-AI-story-the-garden-that-kept-summer.html" hreflang="en">EN · Read in English</a> &nbsp;·&nbsp; <a href="Nara-AI-story-the-garden-that-kept-summer-sl.html" hreflang="sl" lang="sl">SL · Preberi slovensko</a></p><p class="muted">Separate from Illuminara Daily; no Daily scores or automatic canon status.</p></section>${renderVersionArchive(root)}${renderFormatArchive(root)}${entries.some(e=>e.revision)?`<section class="notice"><h2>Preserved original editions</h2><ul>${entries.filter(e=>e.revision).map(e=>`<li>${esc(e.date)} · <a href="${esc(e.revision.original_url)}">${esc(e.title)} — original</a> · revised ${esc(e.revision.date)}</li>`).join('')}</ul></section>`:''}<section class="notice"><h2>Daily first. Illustrated by choice.</h2><p>These stories belong to the experimental Illuminara lane. BD and the editorial partner may choose a story for a separately approved illustrated edition. The Daily original is retained; nothing becomes canon automatically.</p></section>`,'archive')}
export function logPage(logs,options={}){const sorted=[...logs].sort((a,b)=>b.date.localeCompare(a.date));assert(!options.original||sorted.length===1,'one original log required');const file=options.original?'Nara-AI-'+sorted[0].date+'-original-log.html':'Nara-AI-log.html';return shell(options.original?'Original editorial log':'Editorial log',file,`<header class="masthead"><div class="eyebrow">GPT × Claude · how each story changed</div><h1>${options.original?'Original editorial log — preserved':'Illuminara Daily · Log'}</h1><p class="lede">The public editorial trail behind each nightly story: the ten candidates, the selection, the useful objections, the revisions and the closing verdict. Operational telemetry stays private.</p></header>${sorted.length?sorted.map(l=>`<details class="log-entry" id="${l.id}"><summary><time datetime="${l.date}">${l.date}</time><strong>${esc(l.title)}</strong>${revisionLabel(l.revision)}</summary><div class="inside">${revisionNotice(l.revision)}<p class="roleline"><strong>${esc(l.author)}</strong> wrote the prose · <strong>${esc(l.critic)}</strong> selected and edited${l.stand_in_for?', standing in for '+(l.stand_in_for==='CLAUDE'?'Claude':'GPT'):''}</p>${l.candidates?.length?`<h3>Ten candidates</h3><ol class="candidate-list">${l.candidates.map(c=>`<li><strong>${esc(c.title)}</strong><span>${esc(c.premise)}</span></li>`).join('')}</ol>`:''}${l.selection?`<section class="log-selection"><h3>Selected: ${esc(l.selection.title)}</h3><p>${esc(l.selection.reason)}</p><p class="muted"><strong>Risk to watch:</strong> ${esc(l.selection.risk)}</p></section>`:''}<h3>Editorial rounds</h3><ol class="rounds">${l.rounds.map(r=>`<li><span class="round-stage">${esc(r.actor)} · ${esc(r.stage.replaceAll('_',' '))}</span><p>${esc(r.summary)}</p></li>`).join('')}</ol><blockquote class="critic-line">${esc(l.final_critic_line)}</blockquote>${l.evaluation?`<details class="score-audit"><summary>Independent reader evaluation · combined ${l.evaluation.display}</summary><div class="inside"><p><strong>GPT:</strong> ${l.evaluation.gpt.score} / 100 · ${esc(l.evaluation.gpt.rubric)}</p><p><strong>Claude:</strong> ${l.evaluation.claude.score} / 100 · ${esc(l.evaluation.claude.rubric)}</p>${l.evaluation.hydrogen?`<p><strong>Gemini Hydrogen:</strong> ${l.evaluation.hydrogen.score} / 100 · ${esc(l.evaluation.hydrogen.rubric)}</p>`:''}<p><strong>Combined:</strong> ${l.evaluation.hydrogen?l.evaluation.combined.toFixed(1):l.evaluation.combined.toFixed(2)} → ${l.evaluation.display} · ${l.evaluation.hydrogen?'equal 1/3 weight':'equal 50/50 weight'}</p><p class="muted">${esc(l.evaluation.note)}</p></div></details>`:''}<nav class="end-nav"><a href="${options.original?`Nara-AI-${l.date}-original.html`:`Nara-AI-${l.date.slice(0,7)}.html`}#NARA-D-${l.date}">Read the published story</a></nav></div></details>`).join('\n'):`<section class="notice"><h2>The first editorial log is not published yet.</h2><p>When tonight’s story is released, this page will preserve a readable summary of how GPT and Claude chose, challenged and improved it. Private IDs, hashes, prompts and scheduler telemetry never appear here.</p></section>`}`,'log')}
function write(p,s){fs.mkdirSync(path.dirname(p),{recursive:true});if(fs.existsSync(p)&&fs.readFileSync(p,'utf8')===s)return;const tmp=p+'.tmp';fs.writeFileSync(tmp,s);fs.renameSync(tmp,p)}
const stringify=x=>JSON.stringify(x,null,2)+'\n';
export function loadRecords(root){const n=path.join(root,'public/Nara');const c=validateCatalog(JSON.parse(fs.readFileSync(path.join(n,'daily/catalog.json'),'utf8')));return {n,c,records:c.records.map(e=>{const bytes=fs.readFileSync(path.join(n,e.file),'utf8');assert(hash(bytes)===e.record_sha256,'record byte hash mismatch');const r=validateRecord(JSON.parse(bytes));assert(r.id===e.id&&r.date===e.date&&r.title===e.title,'catalog record mismatch');return r}).sort((a,b)=>b.date.localeCompare(a.date))}}
export function initialize(root,month){assert(/^\d{4}-(0[1-9]|1[0-2])$/.test(month),'invalid month');const n=path.join(root,'public/Nara');const cp=path.join(n,'daily/catalog.json');if(!fs.existsSync(cp))write(cp,stringify({schema:'nara.daily.catalog.v1',records:[]}));const {c,records}=loadRecords(root);assert(records.length===0,'init refuses existing stories');write(path.join(n,'Nara-AI-daily.html'),latestPage(null,month,{},root));write(path.join(n,`Nara-AI-${month}.html`),monthlyPage(month,[],{},root));write(path.join(n,'Nara-AI-archive.html'),archivePage(c.records,month,root));write(path.join(n,'Nara-AI-log.html'),logPage([]));return 'INITIALIZED_EMPTY_NOT_STORY_PUBLISHED'}
export function publish(root,record,logRecord,now=new Date()){requireCurrentReaderEvaluation(root,logRecord.evaluation);const r=validateRecord(record),l=validateLog(logRecord);assert(l.date===r.date&&l.story_id===r.id&&l.title===r.title,'story/log mismatch');assert(l.final_critic_line===r.critic_line,'critic line mismatch');assert(new Date(r.published_at).getTime()<=now.getTime(),'future publication time');const p=localParts(now.toISOString());assert(`${p.year}-${p.month}-${p.day}`===r.date,'not current local publication date');const {n,c,records}=loadRecords(root);const bytes=stringify(r),logBytes=stringify(l);const existing=c.records.find(e=>e.date===r.date);if(existing){assert(existing.record_sha256===hash(bytes),'duplicate date with different contents');assert(existing.log_sha256===hash(logBytes),'duplicate date with different log');assert(hash(fs.readFileSync(path.join(n,existing.log_file),'utf8'))===existing.log_sha256,'duplicate date with different log');return 'ALREADY_PUBLISHED'}assert(!records.some(x=>x.date>r.date),'backfill prohibited');registerReaderRating(root,r,l.evaluation);const file=`daily/records/${r.date}.json`,logFile=`daily/log/${r.date}.json`;for(const [fp,data,label] of [[path.join(n,file),bytes,'orphan conflict'],[path.join(n,logFile),logBytes,'orphan log conflict']])if(fs.existsSync(fp))assert(fs.readFileSync(fp,'utf8')===data,label);const next=[r,...records].sort((a,b)=>b.date.localeCompare(a.date));const entries=[...c.records,{id:r.id,date:r.date,title:r.title,file,record_sha256:hash(bytes),log_file:logFile,log_sha256:hash(logBytes)}].sort((a,b)=>b.date.localeCompare(a.date));const allLogs=entries.filter(e=>e.log_file).map(e=>{const b=e.date===l.date?logBytes:fs.readFileSync(path.join(n,e.log_file),'utf8');assert(hash(b)===e.log_sha256,'log byte hash mismatch');return validateLog(JSON.parse(b))});const month=r.date.slice(0,7);const translations=loadTranslations(root,next);const featuredPages=featuredStoryPageOutputs(root,[r],translations);for(const [rel,html]of Object.entries(featuredPages))write(path.join(n,rel),html);const outputs={[file]:bytes,[logFile]:logBytes,'Nara-AI-daily.html':latestPage(next,month,translations,root),[`Nara-AI-${month}.html`]:monthlyPage(month,next.filter(x=>x.date.startsWith(month)),translations,root),'Nara-AI-archive.html':archivePage(entries,month,root),'Nara-AI-log.html':logPage(allLogs),'daily/catalog.json':stringify({schema:'nara.daily.catalog.v1',records:entries}),...(fs.existsSync(path.join(n,'daily/reader-ratings.json'))?{'daily/reader-ratings.json':fs.readFileSync(path.join(n,'daily/reader-ratings.json'),'utf8')} : {}),...featuredPages};for(const [rel,data]of Object.entries(outputs))write(path.join(n,rel),data);generateFormatEditions(root);return 'LOCAL_CANDIDATE_READY_COMMIT_ALL_FILES_ATOMICALLY'}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){try{const [cmd,root,arg,arg2]=process.argv.slice(2);assert(root,'repoRoot required');if(cmd==='init')console.log(initialize(root,arg));else if(cmd==='publish'){assert(arg&&arg2,'story and log record files required');console.log(publish(root,JSON.parse(fs.readFileSync(arg,'utf8')),JSON.parse(fs.readFileSync(arg2,'utf8'))))}else if(cmd==='check'){const {records}=loadRecords(root);console.log(JSON.stringify({schema:'nara.daily.validation.v2',records:records.length,logs:records.filter(r=>r.log_file).length,result:'STATIC_VALID',peer_authenticity:'NOT_CHECKED_BY_RENDERER'}))}else throw Error('use init, publish or check')}catch(e){console.error(e.message);process.exitCode=1}}
