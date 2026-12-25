'use strict';
const RELEASE={
  "id": "665eacd88109e5b2995210f5d12f8aeff0b40b4d5b4dbf07f43f6364e25d12a6",
  "assets": {
    "01_deep_humanity_300000_20000_bce.html": "25e3969e91f4c6596fa9baf5c615c7c5bbfd62649a60cc6c0a9b0ad92385cc42",
    "02_ice_age_transition_20000_10000_bce.html": "6dcf87c34ffc00adac2f23bba48e1dbde09ba242dfaff140cd86b5dc083e165e",
    "03_agriculture_10000_3000_bce.html": "1359f763005a53f9179bfb313e69f38c9fb7754a59ab26126d65276abf3ad0c8",
    "04_ancient_world_3000_1000_bce.html": "a62297c3b98dc86e845850b285a855edf0719148589aaac78829a264917c355f",
    "05_classical_world_1000_bce_500_ce.html": "c1082d42d1d6348cbadb7c1be46c98caa1b95f74c45eb34602de085d99bd5730",
    "06_medieval_world_500_1500.html": "c881c2f9819a938fafb05e3cb915ebd2a9b5a8696ff8da3a53e17cfea8992d74",
    "07_early_modern_1500_1800.html": "a2abf09b7838d7b0a7cd070d3c3a3532d0dee9e59ef10005b48924f15d0e9180",
    "08_industrial_age_1800_1900.html": "ba28ed888e89682a0ea549dd8bca9816c0bfde590ef20697810633a38b2458dd",
    "09_machine_age_1900_2000.html": "cc48da5b3f15fe9d477890e8ce4f249cd18de9d27b5df08caeab844ccf338f0e",
    "10_digital_ai_age_2000_2026.html": "6376f22e6963314cf7fc2a21d9454946974a29179248301b62ef5cb5bb118a7d",
    "11_one_possible_branch_2026_2036.html": "0cbbccd3274ffdde8750f7c75c07b0c6ad46f85998ed4b99ee36ad0cfc549f0a",
    "about.html": "a0b35fb2c935bc1cdbf080852f3d416834939d18f6a91677350a67ab71071433",
    "changelog.html": "419ee7a87a42eca297488e48bfc389a08fcaf77c5583d90a486d5b37e91b98a2",
    "explorer.css": "f2848528dede693d1609c19e10a05d668e23225e492b7027697824ead7540a91",
    "explorer.js": "8aa2eeb796ed449eb8f68cb74f0a2a5c79d6e0437c84233cfd40d90ab7d6d039",
    "glossary.html": "ed3c20b7badec317317d9ea8b83f7969a5b785e78bf2c675b18197f5571c8914",
    "glossary.js": "ce902bad4a4a2b20ea404048df72331437c6d1e459a21aceb9fbdcafd728d58f",
    "icon-180.png": "9c8747c55c8409bcdf63c880f4ac4d3db4657798431056bd6ac9df95798f8bf5",
    "icon-192.png": "c5ce9c4ff78f1085c1b923d9632c071d4d8bf31511739a233d1c939ad6b8c4a7",
    "icon-512.png": "342f83eb4bcfc0e6415a71b37f9b5c0d25bad0647d3a6b69032a4641df2d01ed",
    "index.html": "4a7ba03b5fba4510cf71a506a2a1cda940fb9238c75bdc6e93b7332d0eac0c0f",
    "manifest.webmanifest": "309b18c2141c2229c1488e4ed036b40e0869a5bff5d51f92af383fc0d2ab0886",
    "methodology.html": "a8f6ddc55572232daa6d3a6ccb771d127176454ba8fbdcddafadc175f892b494",
    "pwa.css": "57ed2ba3a1ea6af83c34c7741b2fe95196003d8ee1fa51727362f9d01d54160f",
    "pwa.js": "d40b590477e52378fbe304bf83e385ef0ca41101b4be27fec0054fd28fb93f5d",
    "timeline.html": "c153ea68ddfee3686afcd612b01eeb6a34d702785ae114c12217150969091e9c"
  }
};
const BASE=new URL(self.registration.scope),PREFIX='humanity-history-pwa-',CACHE=PREFIX+RELEASE.id,FILES=new Map(Object.keys(RELEASE.assets).map(function(n){return[new URL(n,BASE).pathname,n]}));
FILES.set(BASE.pathname,'index.html');FILES.set(new URL('index.html',BASE).pathname,'index.html');
const TEXT_RE=/\.(html|css|js|json|webmanifest)$/i;
const au=function(n){return new URL(n,BASE).href},digest=async function(b){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),function(x){return x.toString(16).padStart(2,'0')}).join('')};
function stripCr(buf){const src=new Uint8Array(buf),out=new Uint8Array(src.length);let j=0;for(let i=0;i<src.length;i++){if(src[i]===13&&i+1<src.length&&src[i+1]===10)continue;out[j++]=src[i]}return out.subarray(0,j)}
async function vf(n){const r=await fetch(new Request(au(n),{cache:'reload'}));if(!r.ok||r.type==='opaque')throw Error('History asset unavailable: '+n);const buf=await r.clone().arrayBuffer();const exp=RELEASE.assets[n];if(await digest(buf)!==exp){if(!TEXT_RE.test(n)||await digest(stripCr(buf))!==exp)throw Error('History asset hash mismatch: '+n)}return r}
self.addEventListener('install',function(e){e.waitUntil((async function(){const all=await Promise.all(Object.keys(RELEASE.assets).map(async function(n){return[n,await vf(n)]})),had=(await caches.keys()).includes(CACHE),c=await caches.open(CACHE);try{await Promise.all(all.map(function(x){return c.put(au(x[0]),x[1])}))}catch(err){if(!had)await caches.delete(CACHE);throw err}if(!self.registration.active)await self.skipWaiting()})())});
self.addEventListener('activate',function(e){e.waitUntil((async function(){const ns=await caches.keys();await Promise.all(ns.filter(function(n){return n.startsWith(PREFIX)&&n!==CACHE}).map(function(n){return caches.delete(n)}));await self.clients.claim()})())});
self.addEventListener('fetch',function(e){const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==BASE.origin)return;const n=FILES.get(u.pathname);if(!n)return;e.respondWith((async function(){const c=await caches.open(CACHE),s=await c.match(au(n));if(s)return s;const x=await vf(n);await c.put(au(n),x.clone());return x})())});
