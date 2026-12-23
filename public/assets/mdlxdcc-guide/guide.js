import { createPublicRoutes, isPublicTripDemo, parseGlance } from './routes.mjs?v=20261022-trip1';

const root = new URL('../../', import.meta.url);
const endpoint = new URL('/.netlify/functions/mdlxdcc-guide', location.origin);
const authEndpoint = new URL('/.netlify/functions/mdlxdcc-guide-auth', location.origin);
const PRESENCE_URL = '/api/ai8-guide/presence';
const PRESENCE_INTERVAL_MS = 15000;
const ALL_PROVIDERS = ['cvetka', 'gams', 'gpt', 'claude'];

const $ = id => document.getElementById(id);
const panel = $('guide-panel'), log = $('guide-messages'), input = $('guide-input'), frame = $('guide-frame');
const storageKey = 'mdlxdcc-guide-conversation-v1';
const providerKey = 'mdlxdcc-guide-provider-v2';
const entryKey = 'mdlxdcc-guide-entry-v1';

const guideSessionId = (() => {
  try {
    let id = sessionStorage.getItem('mdlxdcc-guide-sid-v1');
    if (!id) {
      id = Math.random().toString(36).slice(2) + Date.now().toString(36);
      sessionStorage.setItem('mdlxdcc-guide-sid-v1', id);
    }
    return id;
  } catch {
    return 'anon';
  }
})();

let fallbackVisitorId = null;
function generateRandomUuid() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  if (globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

function getVisitorId() {
  try {
    let id = localStorage.getItem('ai8_guide_visitor_id');
    if (!id || !/^[A-Za-z0-9._:-]{8,128}$/.test(id)) {
      id = generateRandomUuid();
      localStorage.setItem('ai8_guide_visitor_id', id);
    }
    fallbackVisitorId = id;
    return id;
  } catch {
    if (!fallbackVisitorId) fallbackVisitorId = generateRandomUuid();
    return fallbackVisitorId;
  }
}

function isLocalProvider(p) {
  return p === 'cvetka' || p === 'gams';
}

const providerName = provider =>
  provider === 'razer_backup' ? 'AI8 · Razer' :
  provider === 'rose_fallback' ? 'RoSE' :
  provider === 'cvetka' ? 'Cvetka · AI8' :
  provider === 'gams' ? 'GaMS · AI8' :
  provider === 'claude' ? 'Claude' : 'GPT';

const MODEL_CARDS = {
  cvetka: {
    sl: {
      title: 'Cvetka · AI8',
      tag: 'Apache-2.0 · lokalno · brez gesla',
      body: 'Osnova: Cvetka-R1-27B (CJVT / Qwen3.8-27B + Micka-65k, Apache-2.0) · Original BF16 ~54 GiB → AI8 predelava: 14,38 GiB datoteka / 15,87 GiB VRAM (Q4_K_M + AI8 QLoRA R2 + RoSE v2.2 + ai8_site_guide.8zc).',
      meta: 'R4 (RTX 5090): 95,0/100 · 4/4 pasti · 91,7 % virov · TTFT 1,09 s · 29,2 tok/s'
    },
    en: {
      title: 'Cvetka · AI8',
      tag: 'Apache-2.0 · local · no login',
      body: 'Base: Cvetka-R1-27B (CJVT / Qwen3.8-27B + Micka-65k, Apache-2.0) · Original BF16 ~54 GiB → AI8 build: 14.38 GiB file / 15.87 GiB VRAM (Q4_K_M + AI8 QLoRA R2 + RoSE v2.2 + ai8_site_guide.8zc).',
      meta: 'R4 (RTX 5090): 95.0/100 · 4/4 traps · 91.7% citations · TTFT 1.09 s · 29.2 tok/s'
    }
  },
  gams: {
    sl: {
      title: 'GaMS · AI8',
      tag: 'Gemma Terms · lokalno · brez gesla',
      body: 'Osnova: cjvt/GaMS-27B-Instruct (UL CJVT / PoVeJMo, Gemma 2, Gemma Terms of Use) · Original BF16 ~54 GiB → AI8 predelava: 16,40 GiB datoteka / 18,94 GiB VRAM (RHP v3 Q4_K_M_ASYM + RoSE v2.2 + ai8_site_guide.8zc).',
      meta: 'R4 (RTX 5090): 88,5/100 · 4/4 pasti · 66,7 % virov · TTFT 1,02 s · 25,2 tok/s'
    },
    en: {
      title: 'GaMS · AI8',
      tag: 'Gemma Terms · local · no login',
      body: 'Base: cjvt/GaMS-27B-Instruct (UL CJVT / PoVeJMo, Gemma 2, Gemma Terms of Use) · Original BF16 ~54 GiB → AI8 build: 16.40 GiB file / 18.94 GiB VRAM (RHP v3 Q4_K_M_ASYM + RoSE v2.2 + ai8_site_guide.8zc).',
      meta: 'R4 (RTX 5090): 88.5/100 · 4/4 traps · 66.7% citations · TTFT 1.02 s · 25.2 tok/s'
    }
  },
  gpt: {
    sl: {
      title: 'GPT',
      tag: 'Oblačni model · geslo',
      body: 'Zunanji oblačni referenčni model (dostop z geslom).',
      meta: 'API dostop za prijavljene uporabnike.'
    },
    en: {
      title: 'GPT',
      tag: 'Cloud model · password',
      body: 'External cloud reference model (password required).',
      meta: 'API access for signed-in users.'
    }
  },
  claude: {
    sl: {
      title: 'Claude',
      tag: 'Oblačni model · geslo',
      body: 'Zunanji oblačni referenčni model (dostop z geslom).',
      meta: 'API dostop za prijavljene uporabnike.'
    },
    en: {
      title: 'Claude',
      tag: 'Cloud model · password',
      body: 'External cloud reference model (password required).',
      meta: 'API access for signed-in users.'
    }
  }
};

const words = {
  sl: {
    title: 'AI8 Model Guide',
    subtitle: 'Javni vodnik',
    cvetkaSubtitle: 'Cvetka · AI8 · javni viri',
    gamsSubtitle: 'GaMS · AI8 · javni viri',
    close: 'Skrij klepet',
    cardClose: 'Zapri podatke o modelu',
    modelInfo: 'Podatki o modelu',
    welcome: 'Pozdravljeni! Sem Cvetka · AI8.',
    welcomeCvetka: 'Pozdravljeni! Sem Cvetka · AI8.',
    welcomeGams: 'Pozdravljeni! Sem GaMS · AI8.',
    welcomeGpt: 'Pozdravljeni! Sem GPT.',
    welcomeClaude: 'Pozdravljeni! Sem Claude.',
    intro: 'Poznam javne vsebine BD × AI Lab na mdlxdcc.org. Brez prijave in gesla vam pomagam raziskovati naše rešitve, rezultate in ideje na podlagi javnih virov. Lahko me vprašate ali začnete vodeni ogled.',
    introCloud: 'Poznam javne vsebine BD × AI Lab na mdlxdcc.org. Za vprašanja oblačnemu modelu je potrebna prijava, javni vodeni ogled pa deluje brez prijave.',
    starter1: '6 stebrov 8zC?',
    starter1Query: 'Predstavi šest stebrov 8zC, njihove posebnosti in objavljene rezultate na testnem naboru Silesia. Odpri pregled 8zC.',
    starter2: '8zTSP: Nikaragva & Gaia',
    starter2Query: 'Predstavi dokumentirani rezultat 8zTSP za Nikaragvo (nu3496) pod štirimi sekundami na telefonu in raziskovalni izziv Gaia.',
    starter3: 'Začni vodeni ogled →',
    glance: 'Začni glance →',
    projects: 'Kaj je MDL×DCC?',
    dgte: 'DGTE: elektrika v €?',
    mobileNudgeText: 'Cvetka · AI8 · Vprašaj ali začni ogled',
    mobileNudgeTextGams: 'GaMS · AI8 · Vprašaj ali začni ogled',
    mobileNudgeCta: 'Odpri',
    mobileNudgeClose: 'Zapri povabilo',
    localFallback: 'Trenutno sem zaseden ali začasno nedosegljiv. Medtem lahko nadaljujete z vodenim ogledom javnih vsebin, ki deluje tudi brez AI.',
    fineCvetka: 'Brez prijave. Vaše vprašanje obdeluje izoliran lokalni model Cvetka · AI8 na podlagi javnega paketa ai8_site_guide.8zc. Odgovore preverite ob priloženih virih.',
    fineGams: 'Brez prijave. Vaše vprašanje obdeluje izoliran lokalni model GaMS · AI8 na podlagi javnega paketa ai8_site_guide.8zc. Odgovore preverite ob priloženih virih.',
    nextSuggestions: 'Raziščite naprej',
    localBusy: 'Raziskujem javne vire …',
    loadingCvetka: 'Nalagam lokalni model Cvetka-27B (~5–15 s) …',
    loadingGams: 'Nalagam lokalni model GaMS-27B (~5–15 s) …',
    placeholder: 'Vprašaj o projektu …',
    send: 'Pošlji',
    fine: 'Skupen pogovor ostane v tem zavihku. Vprašanje in pogovor obdeluje {provider}. Odgovore preveri ob virih.',
    reading: 'Berem javne vire …',
    thinking: 'Razmišljam …',
    checking: 'Preverjam podatke …',
    unavailable: 'Pomočnik trenutno ni dosegljiv. Poskusi pozneje. Vodeni ogled je na voljo s komentarji iz scenarija.',
    rate: 'Dosežena je omejitev vprašanj. Počakaj minuto in poskusi znova.',
    timeout: 'Odgovor se je zavlekel. Poskusi znova ali skrajšaj vprašanje.',
    interrupted: 'Odgovor je prekinjen.',
    sources: 'Prebrani viri',
    scenario: 'Komentar iz scenarija',
    next: 'Naprej · n',
    pause: 'Pavza',
    resume: 'Nadaljuj',
    back: 'Nazaj',
    stop: 'Končaj',
    home: 'Na začetno',
    loading: 'Odpiram stran …',
    paused: 'Pavza — vprašaj ali nadaljuj.',
    wait: 'Naslednji prizor čez',
    seconds: 's',
    completed: 'Ogled je končan. Vprašaj o čemerkoli prikazanem.',
    pageError: 'Strani ni bilo mogoče preveriti. Uporabi Naprej ali odpri povezavo neposredno.',
    unknown: 'Izberi: glance, glance it, glance devices, glance creative, glance ai8, glance theories ali glance trip.',
    ready: 'javni viri',
    offline: 'povezava ni na voljo',
    tour: 'Ogled',
    external: 'Odpri stran v zavihku',
    truncated: 'Odgovor je skrajšan. Za nadaljevanje postavi dodatno vprašanje.'
  },
  en: {
    title: 'AI8 Model Guide',
    subtitle: 'Public guide',
    cvetkaSubtitle: 'Cvetka · AI8 · public sources',
    gamsSubtitle: 'GaMS · AI8 · public sources',
    close: 'Hide chat',
    cardClose: 'Close model info',
    modelInfo: 'Model info',
    welcome: 'Hello! I am Cvetka · AI8.',
    welcomeCvetka: 'Hello! I am Cvetka · AI8.',
    welcomeGams: 'Hello! I am GaMS · AI8.',
    welcomeGpt: 'Hello! I am GPT.',
    welcomeClaude: 'Hello! I am Claude.',
    intro: 'I know the public BD × AI Lab content on mdlxdcc.org. No login or password is required. Explore our solutions, results and ideas through public sources. Ask me a question or start a guided tour.',
    introCloud: 'I know the public BD × AI Lab content on mdlxdcc.org. Sign in to ask cloud models, or start the public guided tour without signing in.',
    starter1: 'Six 8zC pillars?',
    starter1Query: 'Introduce the six pillars of 8zC, their distinctive features and published Silesia benchmark results. Open the 8zC overview.',
    starter2: '8zTSP: Nicaragua & Gaia',
    starter2Query: 'Explain the documented 8zTSP result for Nicaragua (nu3496) in under four seconds on a phone and the Gaia research challenge.',
    starter3: 'Start glance →',
    glance: 'Start glance →',
    projects: 'What is MDL×DCC?',
    dgte: 'DGTE: electricity in €?',
    mobileNudgeText: 'Cvetka · AI8 · Ask or start tour',
    mobileNudgeTextGams: 'GaMS · AI8 · Ask or start tour',
    mobileNudgeCta: 'Open',
    mobileNudgeClose: 'Dismiss invitation',
    localFallback: 'I am currently busy or temporarily unavailable. In the meantime, you can explore our public content through the guided tour, which also works without AI.',
    fineCvetka: 'No login required. Your question is processed by an isolated local Cvetka · AI8 model using the public ai8_site_guide.8zc package. Verify answers against their sources.',
    fineGams: 'No login required. Your question is processed by an isolated local GaMS · AI8 model using the public ai8_site_guide.8zc package. Verify answers against their sources.',
    nextSuggestions: 'Explore next',
    localBusy: 'Exploring public sources …',
    loadingCvetka: 'Loading local Cvetka-27B (~5–15 s) …',
    loadingGams: 'Loading local GaMS-27B (~5–15 s) …',
    placeholder: 'Ask about a project …',
    send: 'Send',
    fine: 'One shared conversation in this tab. {provider} processes your question and conversation. Check answers against their sources.',
    reading: 'Reading public sources …',
    thinking: 'Thinking …',
    checking: 'Checking the details …',
    unavailable: 'The assistant is currently unavailable. Try again later. The guided tour is available with comments from its script.',
    rate: 'The question limit has been reached. Wait a minute and try again.',
    timeout: 'The answer took too long. Try again or shorten the question.',
    interrupted: 'The answer was interrupted.',
    sources: 'Sources read',
    scenario: 'Comment from the tour script',
    next: 'Next · n',
    pause: 'Pause',
    resume: 'Resume',
    back: 'Back',
    stop: 'Finish',
    home: 'Back to landing',
    loading: 'Opening the page …',
    paused: 'Paused — ask a question or resume.',
    wait: 'Next scene in',
    seconds: 's',
    completed: 'The tour is complete. Ask about anything you have seen.',
    pageError: 'This page could not be verified. Choose Next or open the link directly.',
    unknown: 'Choose: glance, glance it, glance devices, glance creative, glance ai8, glance theories or glance trip.',
    ready: 'public sources',
    offline: 'connection unavailable',
    tour: 'Tour',
    external: 'Open page in a tab',
    truncated: 'The answer was shortened. Ask a follow-up to continue.'
  }
};

const lang = () => (document.documentElement.lang || '').toLowerCase().startsWith('sl') ? 'sl' : 'en';

Object.assign(words.sl, {
  loginTitle: 'Prijava za vprašanja GPT in Claude',
  registerTitle: 'Ustvari račun za vodnika',
  loginInfo: 'Vprašanje ostane pripravljeno. Javni ogled deluje tudi brez prijave.',
  email: 'E-pošta',
  password: 'Geslo',
  login: 'Prijava',
  logout: 'Odjava',
  register: 'Ustvari račun',
  registerChoice: 'Še nimaš računa? Ustvari ga',
  loginChoice: 'Že imaš račun? Prijavi se',
  cancelLogin: 'Nazaj v klepet',
  budgetInfo: 'Obiskovalci si delijo največ 100 USD mesečne porabe API. BD je izven te kvote.',
  signedOut: 'Vprašanja s prijavo · glance je javen',
  signedIn: 'Prijavljen obiskovalec',
  owner: 'BD · izven javne kvote',
  monthlyLimit: 'Skupna mesečna kvota obiskovalcev je porabljena. Ogled glance ostaja na voljo.',
  storageError: 'Prijava ali beleženje porabe trenutno ni dosegljivo. Poskusi pozneje.',
  invalidLogin: 'E-pošta ali geslo ni pravilno.',
  exists: 'Račun s to e-pošto že obstaja. Uporabi Prijava.',
  invalidPassword: 'Geslo mora imeti vsaj 8 in največ 256 znakov.',
  invalidEmail: 'Vpiši veljaven e-poštni naslov.',
  pool: 'Javna poraba',
  ownUsage: 'Tvoja vprašanja',
  conservative: 'konservativna ocena',
  loginRequired: 'Za odgovor se prijavi. Vprašanje ostane pripravljeno.'
});

Object.assign(words.en, {
  loginTitle: 'Sign in to ask GPT or Claude',
  registerTitle: 'Create your Guide account',
  loginInfo: 'Your question stays ready. The public tour also works without signing in.',
  email: 'Email',
  password: 'Password',
  login: 'Sign in',
  logout: 'Sign out',
  register: 'Create account',
  registerChoice: 'New here? Create an account',
  loginChoice: 'Already registered? Sign in',
  cancelLogin: 'Back to chat',
  budgetInfo: 'Visitors share a maximum $100 monthly API budget. BD is outside that quota.',
  signedOut: 'Sign in to ask · glance is public',
  signedIn: 'Signed-in visitor',
  owner: 'BD · outside the public quota',
  monthlyLimit: 'The shared monthly visitor budget is exhausted. The glance tour remains available.',
  storageError: 'Sign-in or usage accounting is currently unavailable. Try again later.',
  invalidLogin: 'The email or password is incorrect.',
  exists: 'An account with this email already exists. Choose Sign in.',
  invalidPassword: 'Use a password of 8 to 256 characters.',
  invalidEmail: 'Enter a valid email address.',
  pool: 'Public usage',
  ownUsage: 'Your questions',
  conservative: 'conservative estimate',
  loginRequired: 'Sign in for an answer. Your question stays ready.'
});

Object.assign(words.sl, {
  razerBusyTooltip: 'OMEN RTX 5090 je trenutno zaseden — vprašanja brez prijave samodejno obdeluje rezervni motor AI8 · Razer.',
  roseBusyTooltip: 'OMEN RTX 5090 je trenutno zaseden — deterministični vodeni ogled (ai8_site_guide.8zc) deluje brez GPU in brez prijave.',
  razerSubtitle: 'AI8 · Razer · rezervni motor · javni viri',
  razerPrivacy: 'Tvoje vprašanje brez prijave obdeluje rezervni lokalni motor AI8 · Razer na podlagi javnih virov ai8_site_guide.8zc.',
  razerWelcome: 'Pozdravljeni! Deluje rezervni motor AI8 · Razer.',
  razerMobileNudge: 'AI8 · Razer · Vprašaj ali začni ogled',
  razerBadge: 'AI8 · Razer',
  roseSubtitle: 'RoSE · javni vodeni ogled (brez GPU)',
  rosePrivacy: 'Lokalni GPU-ji so začasno zasedeni ali nedosegljivi. Deterministični vodeni ogled in javni RoSE odgovori iz ai8_site_guide.8zc delujejo brez GPU in brez prijave.',
  roseWelcome: 'Pozdravljeni! Deluje javni vodeni ogled RoSE.',
  roseMobileNudge: 'RoSE · Vprašaj ali začni ogled',
  roseBadge: 'RoSE · ogled'
});

Object.assign(words.en, {
  razerBusyTooltip: 'OMEN RTX 5090 is currently busy — backup engine AI8 · Razer handles questions automatically without login.',
  roseBusyTooltip: 'OMEN RTX 5090 is currently busy — the deterministic guided tour (ai8_site_guide.8zc) works without GPU and without login.',
  razerSubtitle: 'AI8 · Razer · backup engine · public sources',
  razerPrivacy: 'Your question is handled without login by the local backup engine AI8 · Razer using public sources from ai8_site_guide.8zc.',
  razerWelcome: 'Hello! Backup engine AI8 · Razer is active.',
  razerMobileNudge: 'AI8 · Razer · Ask or start tour',
  razerBadge: 'AI8 · Razer',
  roseSubtitle: 'RoSE · public guided tour (no GPU)',
  rosePrivacy: 'The local GPUs are temporarily busy or unavailable. The deterministic guided tour and public RoSE answers from ai8_site_guide.8zc work without GPU or login.',
  roseWelcome: 'Hello! The public RoSE guided tour is active.',
  roseMobileNudge: 'RoSE · Ask or start tour',
  roseBadge: 'RoSE · tour'
});

const w = key => words[lang()][key] || key;

let messages = [], available = null, activeRequest = null, requestNumber = 0, tour = null, sceneNumber = 0, timer = null, manifestPromise, catalogPromise;
let selectedProvider = 'cvetka';
let providerAvailable = { cvetka: true, gams: true, gpt: null, claude: null };
let account = null, usage = null, authMode = 'login', authBusy = false;

let presenceState = {
  active_model_id: 'cvetka',
  active_display: 'Cvetka',
  active_visitors: 1,
  switch_allowed: true,
  cooldown_remaining_sec: 0,
  gpu_ready: true,
  omen_gpu_busy: false,
  razer_gpu_ready: false,
  gpu_maintenance: false,
  active_backend: 'omen',
  busy_providers: [],
  razer_model: ''
};
let presenceInFlight = false;
let presenceController = null;
let presenceSeq = 0;
let lockNoticeDisplayOverride = null;
let busyNoticeProvider = null;

const GUIDE_BACKENDS = new Set(['omen', 'razer', 'rose_fallback']);
const GUIDE_FAILOVER_FIELDS = ['active_backend', 'omen_gpu_busy', 'razer_gpu_ready', 'gpu_maintenance', 'busy_providers', 'razer_model'];

/* AI8 GUIDE PATCH — Sidebar-First 4-Profile Operation + Explicit Fullscreen + Owner GPU Takeover + Auto/OMEN/Razer + Zero Raw IP (100% online Mistral Large 4 High). */
const STUDIO_PAGE_URL = './ai8-studio/';
const STUDIO_API_BASE = '/api/ai8-studio';
const TAKEOVER_TOKEN_KEY = 'ai8_gpu_takeover_token';
const BACKEND_PREF_KEY = 'mdlxdcc-guide-backend-pref-v1';
let selectedBackendPref = (() => {
  try {
    const v = sessionStorage.getItem(BACKEND_PREF_KEY);
    return v === 'omen' || v === 'razer' ? v : 'auto';
  } catch { return 'auto'; }
})();
let activeProfile = 'guide';
let selectedCouncilSize = 3;
let activeStudioRunId = null;
let studioPollTimer = null;
let studioConfigCache = null;
let renderedTurnKeys = {};
let eightZmmDemoCache = null;
let publicStudioPresenceCache = null;

function getTakeoverToken() {
  try { return sessionStorage.getItem(TAKEOVER_TOKEN_KEY) || ''; } catch { return ''; }
}
function studioHeaders(extra = {}) {
  const h = { ...extra };
  const tok = getTakeoverToken();
  if (tok && !h['X-AI8-Takeover-Token']) h['X-AI8-Takeover-Token'] = tok;
  return h;
}

Object.assign(words.sl, {
  profilesAria: 'Preklopnik načina',
  profileGuide: 'Vodnik',
  profileDuel: 'Dvoboj',
  profileCouncilX: 'Zbor X',
  profile8zmm: '8zMM',
  open8zmmStudio: 'Odpri v AI8 Debatnem Studiu →',
  eightZmmPublicDemo: 'Javni vzorčni demo — kurirani podatki',
  eightZmmReady: 'Na voljo',
  eightZmmBusy: 'Zasedeno',
  guideProfileTooltip: 'Hiter vodnik v tem predalu',
  studioProfileTooltip: 'Zaženi večmodelno debato neposredno v tem predalu (brez gesla)',
  councilDegradedTooltip: 'Zbor X: 4/5 — sekundarno vozlišče nedosegljivo',
  fullscreenTooltip: 'Odpri celozaslonski AI8 Debatni Studio',
  takeoverBtn: '🔒 Prevzemi GPU',
  takeoverActiveBtn: '⚡ GPU prevzet · Sprosti',
  ownerTakeoverNotice: 'GPU je trenutno rezerviran za raziskovalno sejo. Poskusite čez nekaj minut.',
  studioBusyNotice: 'Trenutno že teče ena debata. Počakaj na zaključek.',
  backendGroupAria: 'Strežnik za lokalni model',
  backendLabel: 'Stroj:',
  razerBackendBusy: 'Rezervno vozlišče zasedeno',
  omenBackendBusy: 'Glavno vozlišče zasedeno'
});
Object.assign(words.en, {
  profilesAria: 'Mode switcher',
  profileGuide: 'Guide',
  profileDuel: 'Duel',
  profileCouncilX: 'Council X',
  profile8zmm: '8zMM',
  open8zmmStudio: 'Open in AI8 Debate Studio →',
  eightZmmPublicDemo: 'Public sample demo — curated data',
  eightZmmReady: 'Available',
  eightZmmBusy: 'Busy',
  guideProfileTooltip: 'Fast guide in this drawer',
  studioProfileTooltip: 'Run multi-model debate right inside this drawer (no password)',
  councilDegradedTooltip: 'Council X: 4/5 — secondary node unreachable',
  fullscreenTooltip: 'Open fullscreen AI8 Debate Studio',
  takeoverBtn: '🔒 Take GPU',
  takeoverActiveBtn: '⚡ GPU owned · Release',
  ownerTakeoverNotice: 'GPU is currently reserved for an active research session. Please try again in a few minutes.',
  studioBusyNotice: 'Another debate is already running. Please wait for it to finish.',
  backendGroupAria: 'Backend for the local model',
  backendLabel: 'Node:',
  razerBackendBusy: 'Secondary node busy',
  omenBackendBusy: 'Primary node busy'
});

function closeGuideCouncilList() {
  const btn = $('guide-profile-council');
  const lb = $('guide-council-listbox');
  if (btn) btn.setAttribute('aria-expanded', 'false');
  if (lb) lb.hidden = true;
}

function toggleGuideCouncilList() {
  const btn = $('guide-profile-council');
  const lb = $('guide-council-listbox');
  if (!btn || !lb) return;
  const open = lb.hidden;
  lb.hidden = !open;
  btn.setAttribute('aria-expanded', String(open));
}

function updateStudioProfilesUI() {
  const strip = $('guide-profiles');
  if (!strip) return;
  strip.setAttribute('aria-label', w('profilesAria'));
  const secondaryBusy = presenceState.razer_gpu_ready !== true;
  for (const btn of strip.querySelectorAll('button[data-profile]')) {
    const p = btn.dataset.profile;
    const isActive = p === activeProfile;
    btn.classList.toggle('is-active', isActive);
    btn.setAttribute('aria-pressed', String(isActive));
    if (p === 'guide') {
      btn.title = w('guideProfileTooltip');
    } else if (p === 'council_x') {
      btn.textContent = `${w('profileCouncilX')} ${selectedCouncilSize} ▼`;
      btn.classList.toggle('is-razer-busy', secondaryBusy && selectedCouncilSize >= 4);
      btn.title = (secondaryBusy && selectedCouncilSize >= 4) ? w('councilDegradedTooltip') : w('studioProfileTooltip');
    } else if (p === '8zmm') {
      btn.title = '8zMM v0.4';
    } else {
      btn.classList.remove('is-razer-busy');
      btn.title = w('studioProfileTooltip');
    }
  }
  const lb = $('guide-council-listbox');
  if (lb) {
    lb.setAttribute('aria-label', w('profileCouncilX'));
    for (const opt of lb.querySelectorAll('[data-council-size]')) {
      const sz = parseInt(opt.dataset.councilSize || '3', 10);
      opt.textContent = `${w('profileCouncilX')} (${sz})`;
      opt.setAttribute('aria-selected', String(sz === selectedCouncilSize));
    }
  }
  const openLink = $('guide-8zmm-open-studio');
  if (openLink) {
    openLink.href = `${STUDIO_PAGE_URL}?profile=8zmm&lang=${lang()}`;
    openLink.textContent = w('open8zmmStudio');
  }
  const fsBtn = $('guide-fullscreen-btn');
  if (fsBtn) {
    fsBtn.title = w('fullscreenTooltip');
    fsBtn.setAttribute('aria-label', w('fullscreenTooltip'));
  }
  const tkBtn = $('guide-takeover-btn');
  if (tkBtn) {
    const owned = Boolean(getTakeoverToken());
    tkBtn.classList.toggle('is-owner-active', owned);
    tkBtn.textContent = owned ? w('takeoverActiveBtn') : w('takeoverBtn');
  }
  const notice = $('guide-lock-notice');
  if (notice && presenceState.owner_takeover === true && !getTakeoverToken()) {
    notice.textContent = w('ownerTakeoverNotice');
    notice.hidden = false;
  }
}

function updateBackendSwitchUI() {
  const sw = $('guide-backend-switch');
  if (!sw) return;
  sw.setAttribute('aria-label', w('backendGroupAria'));
  const razerBusy = presenceState.razer_gpu_ready !== true;
  const omenBusy = presenceState.omen_gpu_busy === true;
  if (razerBusy && selectedBackendPref === 'razer') {
    selectedBackendPref = 'auto';
    try { sessionStorage.setItem(BACKEND_PREF_KEY, selectedBackendPref); } catch {}
  }
  for (const btn of sw.querySelectorAll('button[data-backend-pref]')) {
    const pref = btn.dataset.backendPref;
    btn.setAttribute('aria-pressed', String(pref === selectedBackendPref));
    if (pref === 'razer') {
      btn.classList.toggle('is-disabled', razerBusy);
      btn.disabled = razerBusy;
      btn.setAttribute('aria-disabled', String(razerBusy));
      if (razerBusy) btn.title = w('razerBackendBusy');
      else btn.removeAttribute('title');
    } else if (pref === 'omen') {
      btn.classList.toggle('is-busy', omenBusy);
      btn.disabled = false;
      btn.removeAttribute('aria-disabled');
      if (omenBusy) btn.title = w('omenBackendBusy');
      else btn.removeAttribute('title');
    } else {
      btn.classList.remove('is-busy');
      btn.removeAttribute('title');
    }
  }
}

async function refreshSidebar8zmmBar() {
  const bar = $('guide-8zmm-bar');
  const stPill = $('guide-8zmm-state');
  const readyPill = $('guide-8zmm-ready');
  const summaryEl = $('guide-8zmm-summary');
  const ownerCtrls = $('guide-8zmm-owner-ctrls');
  if (!bar) return;
  const hasOwnerTok = Boolean(getTakeoverToken());
  if (hasOwnerTok) {
    try {
      const r = await fetch(`${STUDIO_API_BASE}/8zmm/attach`, { headers: studioHeaders(), cache: 'no-store' });
      if (r.ok) {
        const d = await r.json();
        const es = String(d.engine_state || 'STANDBY_PLATEAU');
        if (stPill) { stPill.textContent = es; stPill.setAttribute('data-state', es); }
        if (readyPill) readyPill.textContent = 'R2.2 Faza A · 0-Float';
        if (summaryEl) summaryEl.textContent = (d.findings && d.findings[0] && d.findings[0].body) || '8zMM v0.4';
        if (ownerCtrls) ownerCtrls.hidden = false;
        return;
      }
    } catch {}
  }
  if (ownerCtrls) ownerCtrls.hidden = true;
  if (stPill) { stPill.textContent = w('eightZmmPublicDemo'); stPill.setAttribute('data-state', 'DEMO'); }
  try {
    const pr = await fetch(`${STUDIO_API_BASE}/presence`, { cache: 'no-store' });
    if (pr.ok) {
      publicStudioPresenceCache = await pr.json();
      const ready = Boolean(publicStudioPresenceCache && publicStudioPresenceCache.ok && publicStudioPresenceCache.eight_zmm_demo_available);
      if (readyPill) readyPill.textContent = ready ? w('eightZmmReady') : w('eightZmmBusy');
    }
  } catch {
    if (readyPill) readyPill.textContent = w('eightZmmReady');
  }
  try {
    if (!eightZmmDemoCache) {
      const dr = await fetch(`${STUDIO_API_BASE}/8zmm/demo`, { cache: 'no-store' });
      if (dr.ok) eightZmmDemoCache = await dr.json();
    }
    const loc = (eightZmmDemoCache && (eightZmmDemoCache[lang()] || eightZmmDemoCache.sl)) || null;
    if (summaryEl) summaryEl.textContent = loc ? (loc.origin_story?.body || loc.banner || '') : '';
  } catch {}
}

function selectSidebarProfile(profile) {
  if (!['guide', 'duel', 'council_x', '8zmm'].includes(profile)) return;
  activeProfile = profile;
  const isStudio = profile === 'duel' || profile === 'council_x';
  const is8zmm = profile === '8zmm';
  panel?.classList.toggle('guide-studio-mode', isStudio || is8zmm);
  const stBar = $('guide-studio-bar');
  if (stBar) stBar.hidden = !isStudio;
  const zmmBar = $('guide-8zmm-bar');
  if (zmmBar) zmmBar.hidden = !is8zmm;
  const ai8eCb = $('guide-st-ai8e');
  if (ai8eCb) ai8eCb.checked = (profile === 'council_x');
  if (profile !== 'council_x') closeGuideCouncilList();
  updateStudioProfilesUI();
  if (isStudio) refreshSidebarStudioMeta();
  if (is8zmm) refreshSidebar8zmmBar();
  input?.focus({ preventScroll: true });
}

function openFullscreenStudio() {
  const params = new URLSearchParams();
  let path = '/';
  try { path = snapshot().path || '/'; } catch { path = '/'; }
  params.set('target', path);
  params.set('profile', activeProfile);
  if (activeProfile === 'council_x') params.set('council_size', String(selectedCouncilSize));
  params.set('lang', lang());
  if (activeStudioRunId) {
    params.set('run_id', activeStudioRunId);
  } else {
    const draft = (input?.value || '').trim();
    if (draft.length > 0 && draft.length <= 600) params.set('seed', draft);
  }
  window.open(STUDIO_PAGE_URL + '?' + params.toString(), '_blank', 'noopener,noreferrer');
}

function updateStudioMetaPill(data) {
  const metaEl = $('guide-st-meta');
  if (!metaEl || !data) return;
  if (!data.is_owner) {
    metaEl.textContent = data.active_run ? w('eightZmmBusy') : w('eightZmmReady');
    return;
  }
  const omen = data.omen || {};
  const rz = data.razer || {};
  const parts = [];
  if (omen.vram_used_gib != null) parts.push(`${Number(omen.vram_used_gib).toFixed(1)}/${omen.vram_cap_gib || 21.5}G`);
  if (rz.status) parts.push(`Razer:${rz.status}`);
  if (data.owner_takeover) parts.push('OWNER');
  metaEl.textContent = parts.join(' · ');
}

async function refreshSidebarStudioMeta() {
  try {
    const r = await fetch(`${STUDIO_API_BASE}/telemetry`, { headers: studioHeaders(), cache: 'no-store' });
    if (r.ok) {
      const d = await r.json();
      updateStudioMetaPill(d);
      if (d.owner_takeover && !d.is_owner && getTakeoverToken()) {
        try { sessionStorage.removeItem(TAKEOVER_TOKEN_KEY); } catch {}
        updateStudioProfilesUI();
      }
    }
  } catch {}
}

function stopSidebarStudioPoll() {
  if (studioPollTimer) { clearInterval(studioPollTimer); studioPollTimer = null; }
}

function setSidebarStudioStop(running) {
  const sb = $('guide-st-stop');
  if (sb) { sb.hidden = !running; sb.disabled = !running; }
  if ($('guide-busy')) {
    $('guide-busy').hidden = !running;
    if (running) $('guide-busy').textContent = lang() === 'sl' ? 'AI8 Studio generira debato …' : 'AI8 Studio running debate …';
  }
}

function renderSidebarStudioTurn(runId, rec) {
  if (!log || !rec) return;
  const key = `${runId}|${rec.id || rec.seq}`;
  if (renderedTurnKeys[key]) return;
  if (rec.kind === 'interruption') {
    renderedTurnKeys[key] = true;
    const msg = rec.text || rec.reason || (lang() === 'sl' ? 'Krog je bil prekinjen.' : 'Turn interrupted.');
    addMessage('notice', `⚠ ${msg}`);
    return;
  }
  if (rec.kind !== 'model') return;
  renderedTurnKeys[key] = true;

  const rawText = String((rec.result && rec.result.text) || rec.text || '');
  const thinkParts = [];
  if (rec.result && rec.result.reasoning_text) thinkParts.push(String(rec.result.reasoning_text).trim());
  const thinkRe = /<think>([\s\S]*?)<\/think>|\[THINK\]([\s\S]*?)\[\/THINK\]/gi;
  let bodyTxt = rawText.replace(thinkRe, (_, a, b) => {
    const inner = (a != null ? a : b) || '';
    if (inner.trim()) thinkParts.push(inner.trim());
    return '\n';
  });
  const openM = /<think>|\[THINK\]/i.exec(bodyTxt);
  if (openM) {
    const tailThink = bodyTxt.slice(openM.index + openM[0].length).replace(/<\/think>|\[\/THINK\]/gi, '').trim();
    if (tailThink) thinkParts.push(tailThink);
    bodyTxt = bodyTxt.slice(0, openM.index);
  }
  bodyTxt = bodyTxt.replace(/<\/?think>|\[\/?THINK\]/gi, '').trim();
  const thinkTxt = thinkParts.filter(Boolean).join('\n\n').trim();
  const slug = String(rec.author || 'model').toLowerCase().replace(/[^a-z0-9-]+/g, '-');

  const article = document.createElement('article');
  article.className = `guide-msg guide-msg-model role-${slug}`;
  if (rec.earned_learning || rec.phase === 'ai8e_earned_learning') article.classList.add('guide-final-card');

  const head = document.createElement('header');
  head.className = 'guide-msg-head';
  const roleBadge = document.createElement('span');
  roleBadge.className = 'guide-role-badge';
  roleBadge.textContent = (rec.result && rec.result.alias) || rec.author || 'AI8';
  const roundBadge = document.createElement('span');
  roundBadge.className = 'guide-round-badge';
  roundBadge.textContent = `R${rec.round != null ? rec.round : 1}${rec.phase ? ' · ' + rec.phase : ''}`;
  head.append(roleBadge, roundBadge);
  article.append(head);

  if (thinkTxt) {
    const det = document.createElement('details');
    det.className = 'guide-think';
    const sum = document.createElement('summary');
    sum.textContent = lang() === 'sl' ? 'Razmišljanje' : 'Reasoning';
    const pre = document.createElement('pre');
    pre.textContent = thinkTxt;
    det.append(sum, pre);
    article.append(det);
  }

  const body = document.createElement('div');
  body.className = 'guide-msg-body';
  markdown(body, bodyTxt);
  article.append(body);

  if (rec.result && (rec.result.tok_s != null || rec.result.seconds != null)) {
    const meta = document.createElement('div');
    meta.className = 'guide-msg-meta';
    const parts = [];
    if (rec.result.tok_s != null) parts.push(`${rec.result.tok_s} tok/s`);
    if (rec.result.seconds != null) parts.push(`${rec.result.seconds} s`);
    meta.textContent = parts.join(' · ');
    article.append(meta);
  }

  log.append(article);
  scrollEnd();
}

async function pollSidebarStudioRun(runId) {
  try {
    const r = await fetch(`${STUDIO_API_BASE}/run?id=${encodeURIComponent(runId)}`, { headers: studioHeaders(), cache: 'no-store' });
    if (!r.ok) return;
    const d = await r.json();
    for (const rec of (d.records || [])) renderSidebarStudioTurn(runId, rec);
    const running = /^(RUNNING|PAUSING|STOPPING)$/i.test(String(d.state || ''));
    setSidebarStudioStop(running);
    if (!running) {
      stopSidebarStudioPoll();
      refreshSidebarStudioMeta();
    }
  } catch {}
}

async function runSidebarStudioDebate(text) {
  const clean = (text || '').trim();
  if (!clean) return;
  addMessage('user', clean);
  setSidebarStudioStop(true);
  try {
    if (activeStudioRunId) {
      const cr = await fetch(`${STUDIO_API_BASE}/control`, {
        method: 'POST',
        headers: studioHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ run_id: activeStudioRunId, operation_id: 'sb_' + Date.now(), action: 'continue_debate', text: clean })
      });
      if (cr.status === 423 || cr.status === 429) {
        const d = await cr.json().catch(() => ({}));
        addMessage('notice', d?.error?.message || (cr.status === 423 ? w('ownerTakeoverNotice') : w('studioBusyNotice')));
        setSidebarStudioStop(false);
        return;
      }
      if (cr.ok) {
        stopSidebarStudioPoll();
        studioPollTimer = setInterval(() => pollSidebarStudioRun(activeStudioRunId), 2000);
        pollSidebarStudioRun(activeStudioRunId);
        return;
      }
      activeStudioRunId = null;
    }

    if (activeProfile === '8zmm') {
      if (getTakeoverToken()) {
        const ir = await fetch(`${STUDIO_API_BASE}/8zmm/intent`, {
          method: 'POST',
          headers: studioHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ mode: 'ASK_ONLY', text: clean })
        });
        const idata = await ir.json().catch(() => ({}));
        addMessage('notice', idata.thought || (lang() === 'sl' ? '8zMM v0.4: zabeleženo.' : '8zMM v0.4: logged.'));
        refreshSidebar8zmmBar();
      } else {
        addMessage('notice', lang() === 'sl' ? 'Javni vzorčni demo 8zMM je samo za branje. Odpri polni AI8 Studio ali se prijavi kot lastnik.' : 'Public 8zMM sample demo is read-only. Open full AI8 Studio or sign in as owner.');
      }
      setSidebarStudioStop(false);
      return;
    }

    if (!studioConfigCache) {
      const cfgR = await fetch(`${STUDIO_API_BASE}/config`, { headers: studioHeaders(), cache: 'no-store' });
      if (!cfgR.ok) throw new Error('STUDIO_OFFLINE');
      studioConfigCache = await cfgR.json();
    }
    const backendProfile = activeProfile === 'council_x' ? (selectedCouncilSize <= 3 ? 'triad' : 'council') : activeProfile;
    const prof = studioConfigCache.profiles?.[backendProfile];
    if (!prof) throw new Error('PROFILE_MISSING');
    if (backendProfile === 'council' && prof.available === false) {
      addMessage('notice', w('councilDegradedTooltip'));
      setSidebarStudioStop(false);
      return;
    }

    const useRose = $('guide-st-rose')?.checked !== false;
    const useRhp = $('guide-st-rhp')?.checked !== false;
    const useAi8e = $('guide-st-ai8e')?.checked === true;
    const rounds = Math.max(1, Math.min(4, parseInt($('guide-st-rounds')?.value || '2', 10) || 2));
    let targetPath = '/';
    try { targetPath = snapshot().path || '/'; } catch {}
    let targetSources = '';
    let targetSlug = 'home';
    if (useRose) {
      try {
        const tr = await fetch(`${STUDIO_API_BASE}/target?path=${encodeURIComponent(targetPath)}`, { headers: studioHeaders(), cache: 'no-store' });
        if (tr.ok) {
          const td = await tr.json();
          targetSources = String(td.text || '').slice(0, 7500);
          targetSlug = td.slug || 'home';
        }
      } catch {}
    }

    const models = (activeProfile === 'duel' && prof.alt_pairs?.ai8e_fast?.models) ? prof.alt_pairs.ai8e_fast.models : prof.models;
    const roles = {};
    for (const mk of models) { if (prof.roles?.[mk]) roles[mk] = prof.roles[mk]; }
    const payload = {
      request_id: 'sb_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8),
      mode: useAi8e ? 'ai8e' : 'hmal',
      studio_profile: backendProfile,
      target_path: targetPath,
      target_slug: targetSlug,
      rose_anchor: useRose,
      models,
      roles,
      seed: clean,
      rounds,
      rhp: useRhp,
      question_opening: false,
      synthesis: true,
      web_access: false,
      drive_access: false,
      context: 'recent',
      context_tokens: 16384,
      max_tokens: 0,
      sources: targetSources
    };

    const res = await fetch(`${STUDIO_API_BASE}/create`, {
      method: 'POST',
      headers: studioHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload)
    });
    if (res.status === 423 || res.status === 429) {
      const d = await res.json().catch(() => ({}));
      addMessage('notice', d?.error?.message || (res.status === 423 ? w('ownerTakeoverNotice') : w('studioBusyNotice')));
      setSidebarStudioStop(false);
      return;
    }
    if (!res.ok) throw new Error('STUDIO_CREATE_FAIL');
    const created = await res.json();
    const runId = created?.run?.id;
    if (!runId) throw new Error('NO_RUN_ID');
    activeStudioRunId = runId;
    renderedTurnKeys = {};
    await fetch(`${STUDIO_API_BASE}/control`, {
      method: 'POST',
      headers: studioHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ run_id: runId, operation_id: 'sb_start_' + Date.now(), action: 'start' })
    });
    stopSidebarStudioPoll();
    studioPollTimer = setInterval(() => pollSidebarStudioRun(runId), 2000);
    pollSidebarStudioRun(runId);
  } catch {
    addMessage('notice', lang() === 'sl' ? 'Lokalni AI8 Studio trenutno ni dosegljiv.' : 'Local AI8 Studio is currently unavailable.');
    setSidebarStudioStop(false);
  }
}

document.querySelectorAll('#guide-profiles button[data-profile]').forEach(btn => {
  btn.addEventListener('click', () => {
    const p = btn.dataset.profile;
    if (p === 'council_x') {
      selectSidebarProfile('council_x');
      toggleGuideCouncilList();
    } else {
      selectSidebarProfile(p);
    }
  });
});
$('guide-council-listbox')?.addEventListener('click', e => {
  const opt = e.target.closest?.('[data-council-size]');
  if (!opt) return;
  const sz = parseInt(opt.dataset.councilSize || '3', 10);
  if ([3, 4, 5].includes(sz)) selectedCouncilSize = sz;
  selectSidebarProfile('council_x');
  closeGuideCouncilList();
});
document.addEventListener('click', e => {
  if (!e.target.closest?.('.guide-council-wrap')) closeGuideCouncilList();
});
document.querySelectorAll('#guide-8zmm-owner-ctrls button[data-8zmm-act]').forEach(btn => {
  btn.addEventListener('click', async () => {
    const act = btn.dataset['8zmmAct'];
    if (!act || !getTakeoverToken()) return;
    try {
      await fetch(`${STUDIO_API_BASE}/8zmm/control`, {
        method: 'POST',
        headers: studioHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ action: act, operation_id: 'sb_8zmm_' + Date.now() })
      });
      refreshSidebar8zmmBar();
    } catch {}
  });
});
$('guide-fullscreen-btn')?.addEventListener('click', openFullscreenStudio);
$('guide-st-stop')?.addEventListener('click', async () => {
  if (!activeStudioRunId) return;
  try {
    await fetch(`${STUDIO_API_BASE}/control`, {
      method: 'POST',
      headers: studioHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ run_id: activeStudioRunId, operation_id: 'sb_stop_' + Date.now(), action: 'stop' })
    });
  } catch {}
  stopSidebarStudioPoll();
  setSidebarStudioStop(false);
});
$('guide-takeover-btn')?.addEventListener('click', async () => {
  const tkForm = $('guide-takeover-form');
  const tkErr = $('guide-takeover-err');
  if (getTakeoverToken()) {
    try {
      await fetch(`${STUDIO_API_BASE}/release`, { method: 'POST', headers: studioHeaders({ 'Content-Type': 'application/json' }), body: '{}' });
    } catch {}
    try { sessionStorage.removeItem(TAKEOVER_TOKEN_KEY); } catch {}
    studioConfigCache = null;
    updateStudioProfilesUI();
    pingPresence({ force: true });
    return;
  }
  if (tkForm) {
    tkForm.hidden = !tkForm.hidden;
    if (tkErr) tkErr.hidden = true;
    if (!tkForm.hidden) $('guide-takeover-pw')?.focus();
  }
});
$('guide-takeover-cancel')?.addEventListener('click', () => {
  if ($('guide-takeover-form')) $('guide-takeover-form').hidden = true;
  if ($('guide-takeover-err')) $('guide-takeover-err').hidden = true;
  if ($('guide-takeover-pw')) $('guide-takeover-pw').value = '';
});
$('guide-takeover-form')?.addEventListener('submit', async e => {
  e.preventDefault();
  const pwEl = $('guide-takeover-pw');
  const errEl = $('guide-takeover-err');
  const pw = pwEl?.value || '';
  if (pwEl) pwEl.value = '';
  if (errEl) errEl.hidden = true;
  if (!pw) return;
  try {
    const r = await fetch(`${STUDIO_API_BASE}/takeover`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: pw })
    });
    const d = await r.json().catch(() => ({}));
    if (r.ok && d?.token) {
      try { sessionStorage.setItem(TAKEOVER_TOKEN_KEY, d.token); } catch {}
      if ($('guide-takeover-form')) $('guide-takeover-form').hidden = true;
      studioConfigCache = null;
      updateStudioProfilesUI();
      pingPresence({ force: true });
      refreshSidebarStudioMeta();
    } else if (errEl) {
      errEl.textContent = d?.error?.message || (lang() === 'sl' ? 'Geslo ni pravilno ali je GPU blokiran.' : 'Invalid password or GPU locked.');
      errEl.hidden = false;
    }
  } catch {
    if (errEl) {
      errEl.textContent = lang() === 'sl' ? 'Povezava ni uspela.' : 'Connection failed.';
      errEl.hidden = false;
    }
  }
});
document.querySelectorAll('#guide-backend-switch button[data-backend-pref]').forEach(btn => {
  btn.addEventListener('click', () => {
    if (btn.disabled || btn.getAttribute('aria-disabled') === 'true') return;
    selectedBackendPref = btn.dataset.backendPref;
    try { sessionStorage.setItem(BACKEND_PREF_KEY, selectedBackendPref); } catch {}
    updateBackendSwitchUI();
  });
});

function isProviderBusy(provider) {
  return isLocalProvider(provider) && (
    presenceState.busy_providers.includes(provider) ||
    presenceState.omen_gpu_busy === true
  );
}

function isRazerFailover() {
  return presenceState.active_backend === 'razer';
}

function isRoseFallback() {
  return presenceState.active_backend === 'rose_fallback' || (
    presenceState.omen_gpu_busy === true &&
    presenceState.razer_gpu_ready === false &&
    presenceState.gpu_ready === false
  );
}

function formatBusyTooltip(provider) {
  if (!isLocalProvider(provider)) return '';
  return isRazerFailover() ? w('razerBusyTooltip') : w('roseBusyTooltip');
}

function getLocalFailoverPrefix() {
  if (!isLocalProvider(selectedProvider)) return '';
  if (isRazerFailover()) return 'razer';
  if (isRoseFallback()) return 'rose';
  return '';
}

function updateBackendBadge() {
  const badge = $('guide-backend-badge');
  if (!badge) return;
  let backend = '';
  let label = '';
  let tooltip = '';
  if (isRazerFailover()) {
    backend = 'razer';
    label = w('razerBadge');
    tooltip = w('razerBusyTooltip');
  } else if (isRoseFallback()) {
    backend = 'rose_fallback';
    label = w('roseBadge');
    tooltip = w('roseBusyTooltip');
  }
  if (!backend) {
    badge.hidden = true;
    delete badge.dataset.backend;
    badge.removeAttribute('title');
    if (badge.textContent !== '') badge.textContent = '';
    return;
  }
  badge.dataset.backend = backend;
  badge.title = tooltip;
  if (badge.textContent !== label) badge.textContent = label;
  badge.hidden = false;
}

function showBusyNotice(provider) {
  const notice = $('guide-lock-notice');
  if (!notice || !isProviderBusy(provider)) return;
  busyNoticeProvider = provider;
  lockNoticeDisplayOverride = null;
  notice.classList.add('is-busy-notice');
  const message = formatBusyTooltip(provider);
  if (notice.textContent !== message) notice.textContent = message;
  notice.hidden = false;
}

function applyLocalFailoverCopy() {
  const prefix = getLocalFailoverPrefix();
  if (!prefix) return;
  const subtitle = $('guide-subtitle');
  const privacy = $('guide-privacy');
  if (subtitle) subtitle.textContent = w(`${prefix}Subtitle`);
  if (privacy) privacy.textContent = w(`${prefix}Privacy`);
}

function applyLocalFailoverWelcome() {
  const prefix = getLocalFailoverPrefix();
  if (!prefix) return;
  const welcomeTitle = panel?.querySelector('.guide-welcome h2');
  const nudge = $('guide-mobile-nudge');
  const nudgeText = $('guide-mobile-nudge-text');
  if (welcomeTitle) welcomeTitle.textContent = w(`${prefix}Welcome`);
  if (nudgeText) nudgeText.textContent = w(`${prefix}MobileNudge`);
  if (nudge) nudge.setAttribute('aria-label', w(`${prefix}MobileNudge`));
}

let cardModel = null;
let cardPinned = false;
let cardHideTimer = null;
let lastPointerType = '';

const routes = createPublicRoutes([
  '/', '/index.html', '/index-atlas.html', '/index-demo.html', '/BD/', '/BD/zgodba/', '/BD/story/', '/BDxAI/',
  '/8zC/', '/8zC/results/', '/8zC/Hutter/', '/8zC/DNA/', '/8zC/K/', '/8zC/story/', '/8zC/8zC.html',
  '/tsp/', '/tsp/8ztsp/', '/tsp/race', '/tsp/pi/', '/8zAI/', '/local-ai/', '/hai8/', '/Nara/', '/chess/',
  '/crp/MDLxDCC.html', '/crp/ToE.html', '/crp/AC-WFP.html', '/crp/DGTE.html', '/Trip/demo.html'
]);
const allowed = routes.known;
const publicScenes = new Set(allowed);
const denied = /(?:^\/(?:WL|WD|8zTSP|hmal|OmniCPQ|deepseek-chat)(?:\/|$)|^\/BD\/(?:O(?:\/|$)|BD_kardiolog)|dualframe-lab|(?:^|\/)(?:private|secret)(?:\/|$)|IM3_MentalArena_MALm|\/old\/|\/archive\/)/i;

function sitePath(url) {
  const u = new URL(url, typeof url === 'string' && url.startsWith('/') ? 'https://www.mdlxdcc.org' : root);
  const canonical = ['www.mdlxdcc.org', 'mdlxdcc.org'].includes(u.hostname);
  if (!canonical && (u.origin !== root.origin || !u.pathname.startsWith(root.pathname))) return null;
  const p = canonical ? u.pathname : '/' + u.pathname.slice(root.pathname.length);
  if ((denied.test(decodeURIComponent(p)) && !isPublicTripDemo(new URL(p + u.search, 'https://www.mdlxdcc.org'))) || /[\\\x00-\x1f]/.test(p)) return null;
  return { path: routes.resolve(p), suffix: u.search + u.hash };
}
function localURL(path) { return new URL(path.replace(/^\//, ''), root).href; }
function safeLink(href) { try { const u = new URL(href, typeof href === 'string' && href.startsWith('/') ? 'https://www.mdlxdcc.org' : root); return ['https:', 'http:'].includes(u.protocol) ? u : null; } catch { return null; } }

function scrollEnd() { if (log) log.scrollTop = log.scrollHeight; }

function getActiveDisplayName(overrideDisplay) {
  if (typeof overrideDisplay === 'string' && overrideDisplay.trim()) return overrideDisplay.trim();
  if (typeof presenceState.active_display === 'string' && presenceState.active_display.trim()) return presenceState.active_display.trim();
  return presenceState.active_model_id === 'gams' ? 'GaMS' : 'Cvetka';
}

function formatLockNotice(overrideDisplay) {
  const activeDisplay = getActiveDisplayName(overrideDisplay);
  return lang() === 'sl'
    ? `Trenutno je v uporabi ${activeDisplay}. Medtem lahko vprašaš ta model. Menjava bo na voljo, ko boš na strani sam.`
    : `Currently using ${activeDisplay}. You can ask this model meanwhile. Switching will be available when you are the only visitor on the page.`;
}

function showLockNotice(overrideDisplay) {
  const notice = $('guide-lock-notice');
  if (!notice) return;
  if (isProviderBusy('cvetka') || isProviderBusy('gams')) {
    const provider = isLocalProvider(selectedProvider) ? selectedProvider : presenceState.active_model_id;
    if (isProviderBusy(provider)) showBusyNotice(provider);
    return;
  }
  busyNoticeProvider = null;
  notice.classList.remove('is-busy-notice');
  lockNoticeDisplayOverride = typeof overrideDisplay === 'string' && overrideDisplay.trim() ? overrideDisplay.trim() : null;
  const message = formatLockNotice(lockNoticeDisplayOverride);
  if (notice.textContent !== message) notice.textContent = message;
  notice.hidden = false;
}

function hideLockNotice() {
  const notice = $('guide-lock-notice');
  busyNoticeProvider = null;
  lockNoticeDisplayOverride = null;
  if (!notice) return;
  notice.hidden = true;
  notice.classList.remove('is-busy-notice');
  notice.textContent = '';
}

function isTabLocked(provider) {
  if (!isLocalProvider(provider)) return false;
  if (isProviderBusy(provider)) return false;
  if (presenceState.switch_allowed !== false) return false;
  const activeLocal = presenceState.active_model_id === 'gams' ? 'gams' : 'cvetka';
  return provider !== activeLocal;
}

function updateBusyLockUI() {
  const activeLocal = presenceState.active_model_id === 'gams' ? 'gams' : 'cvetka';
  const hasBusyModels = isProviderBusy('cvetka') || isProviderBusy('gams');
  updateBackendBadge();

  for (const model of ['cvetka', 'gams']) {
    const btn = $(`guide-provider-${model}`);
    if (!btn) continue;
    const wrap = btn.closest('.guide-tab-wrap');
    const lockBadge = wrap?.querySelector('.guide-lock-badge') || btn.querySelector('.guide-lock-badge');
    const modelBusy = isProviderBusy(model);
    const modelLocked = !modelBusy && presenceState.switch_allowed === false && model !== activeLocal;

    wrap?.classList.toggle('is-busy', modelBusy);
    btn.classList.toggle('is-busy', modelBusy);

    if (modelBusy) {
      const tooltip = formatBusyTooltip(model);
      wrap?.classList.remove('is-locked');
      btn.classList.remove('is-locked');
      btn.dataset.busy = 'true';
      btn.title = tooltip;
      if (wrap) wrap.title = tooltip;
      btn.removeAttribute('aria-disabled');
      btn.setAttribute('aria-description', tooltip);
      if (lockBadge) lockBadge.hidden = true;
    } else {
      delete btn.dataset.busy;
      btn.removeAttribute('aria-description');
      btn.removeAttribute('title');
      wrap?.removeAttribute('title');
      if (hasBusyModels) {
        wrap?.classList.toggle('is-locked', modelLocked);
        btn.classList.toggle('is-locked', modelLocked);
        if (modelLocked) btn.setAttribute('aria-disabled', 'true');
        else btn.removeAttribute('aria-disabled');
        if (lockBadge) lockBadge.hidden = !modelLocked;
      }
    }
  }

  if (!hasBusyModels) {
    if (busyNoticeProvider !== null) hideLockNotice();
    return false;
  }

  const notice = $('guide-lock-notice');
  if (busyNoticeProvider !== null) {
    if (isProviderBusy(busyNoticeProvider)) showBusyNotice(busyNoticeProvider);
    else hideLockNotice();
  } else if (notice && !notice.hidden) {
    const provider = isProviderBusy(selectedProvider)
      ? selectedProvider
      : isProviderBusy(activeLocal)
        ? activeLocal
        : ['cvetka', 'gams'].find(isProviderBusy);
    if (provider && isLocalProvider(selectedProvider)) showBusyNotice(provider);
    else hideLockNotice();
  }
  return true;
}

function updateLockUI() {
  if (updateBusyLockUI()) return;
  const locked = presenceState.switch_allowed === false;
  const activeLocal = presenceState.active_model_id === 'gams' ? 'gams' : 'cvetka';

  for (const model of ['cvetka', 'gams']) {
    const modelLocked = locked && model !== activeLocal;
    const wrap = panel?.querySelector(`.guide-tab-wrap[data-model="${model}"]`);
    const btn = $('guide-provider-' + model);
    const badge = wrap?.querySelector('.guide-lock-badge') || btn?.querySelector('.guide-lock-badge');
    if (wrap) wrap.classList.toggle('is-locked', modelLocked);
    if (btn) {
      btn.classList.toggle('is-locked', modelLocked);
      if (modelLocked) btn.setAttribute('aria-disabled', 'true');
      else btn.removeAttribute('aria-disabled');
    }
    if (badge) {
      badge.textContent = '\u{1F512}';
      badge.hidden = !modelLocked;
    }
  }

  for (const cloud of ['gpt', 'claude']) {
    const wrap = panel?.querySelector(`.guide-tab-wrap[data-model="${cloud}"]`);
    const btn = $('guide-provider-' + cloud);
    const badge = wrap?.querySelector('.guide-lock-badge') || btn?.querySelector('.guide-lock-badge');
    if (wrap) wrap.classList.remove('is-locked');
    if (btn) {
      btn.classList.remove('is-locked');
      btn.removeAttribute('aria-disabled');
    }
    if (badge) badge.hidden = true;
  }

  const notice = $('guide-lock-notice');
  if (!locked) {
    hideLockNotice();
  } else if (notice && !notice.hidden) {
    notice.textContent = formatLockNotice(lockNoticeDisplayOverride);
  }

  if (locked && !activeRequest && isLocalProvider(selectedProvider) && selectedProvider !== activeLocal) {
    selectedProvider = activeLocal;
    try { sessionStorage.setItem(providerKey, selectedProvider); } catch {}
    showLockNotice();
    updateProvider();
  }
}

function applyPresencePayload(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return;
  if (data.ok === false) return;

  const previous = presenceState;
  const activeId = (data.active_model_id === 'gams' || data.active_model_id === 'cvetka')
    ? data.active_model_id
    : previous.active_model_id;
  const activeVisitors = typeof data.active_visitors === 'number' && Number.isFinite(data.active_visitors) && data.active_visitors >= 0
    ? Math.floor(data.active_visitors)
    : previous.active_visitors;
  const switchAllowed = typeof data.switch_allowed === 'boolean'
    ? data.switch_allowed
    : (typeof data.active_visitors === 'number' && Number.isFinite(data.active_visitors) && data.active_visitors >= 0)
      ? activeVisitors <= 1
      : previous.switch_allowed;
  const cooldown = typeof data.cooldown_remaining_sec === 'number' && Number.isFinite(data.cooldown_remaining_sec)
    ? Math.max(0, data.cooldown_remaining_sec)
    : previous.cooldown_remaining_sec;

  const explicitBackend = GUIDE_BACKENDS.has(data.active_backend) ? data.active_backend : null;
  const explicitRecovery = explicitBackend === 'omen' || data.omen_gpu_busy === false;
  const readBoolean = key => (typeof data[key] === 'boolean' ? data[key] : previous[key]);

  let omenBusy = readBoolean('omen_gpu_busy');
  const razerReady = readBoolean('razer_gpu_ready');
  const gpuReady = readBoolean('gpu_ready');
  let maintenance = readBoolean('gpu_maintenance');

  if (explicitRecovery && typeof data.omen_gpu_busy !== 'boolean') omenBusy = false;
  if (explicitRecovery && typeof data.gpu_maintenance !== 'boolean') maintenance = false;
  if ((explicitBackend === 'razer' || explicitBackend === 'rose_fallback') && typeof data.omen_gpu_busy !== 'boolean') omenBusy = true;

  let backend = explicitBackend || previous.active_backend;
  if (!explicitBackend) {
    if (explicitRecovery) backend = 'omen';
    else if (omenBusy && razerReady && gpuReady) backend = 'razer';
    else if (omenBusy && !razerReady && !gpuReady) backend = 'rose_fallback';
  }

  let busyProviders;
  if (Array.isArray(data.busy_providers)) {
    busyProviders = [...new Set(data.busy_providers.filter(p => p === 'cvetka' || p === 'gams'))];
  } else if (explicitRecovery) {
    busyProviders = [];
  } else {
    busyProviders = previous.busy_providers.slice();
  }

  let activeDisplay;
  if (typeof data.active_display === 'string' && data.active_display.trim()) {
    activeDisplay = data.active_display.trim();
  } else if (backend === 'razer') {
    activeDisplay = 'AI8 · Razer';
  } else if (backend === 'rose_fallback') {
    activeDisplay = 'RoSE';
  } else if (explicitRecovery || activeId !== previous.active_model_id) {
    activeDisplay = activeId === 'gams' ? 'GaMS' : 'Cvetka';
  } else {
    activeDisplay = previous.active_display;
  }

  presenceState = {
    ...previous,
    active_model_id: activeId,
    active_display: activeDisplay,
    active_visitors: activeVisitors,
    switch_allowed: switchAllowed,
    cooldown_remaining_sec: cooldown,
    gpu_ready: gpuReady,
    omen_gpu_busy: omenBusy,
    razer_gpu_ready: razerReady,
    gpu_maintenance: maintenance,
    owner_takeover: typeof data.owner_takeover === 'boolean' ? data.owner_takeover : previous.owner_takeover,
    active_backend: backend,
    busy_providers: busyProviders,
    razer_model: typeof data.razer_model === 'string' ? data.razer_model.trim() : previous.razer_model
  };
  updateLockUI();
  updateProvider();
  updateBackendSwitchUI();
  updateStudioProfilesUI();
}

function isPageHidden() {
  return document.hidden === true || document.visibilityState === 'hidden';
}

async function pingPresence({ force = false } = {}) {
  if (!force && isPageHidden()) return;
  if (presenceInFlight && !force) return;

  const seq = ++presenceSeq;

  if (presenceController) {
    presenceController.abort();
  }

  const controller = new AbortController();
  presenceController = controller;
  presenceInFlight = true;

  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const visitor_id = getVisitorId();
    const r = await fetch(PRESENCE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ visitor_id, action: 'ping' }),
      cache: 'no-store',
      signal: controller.signal
    });

    if (r.ok) {
      const d = await r.json();
      if (
        d &&
        d.ok !== false &&
        seq === presenceSeq &&
        !controller.signal.aborted &&
        !isPageHidden()
      ) {
        applyPresencePayload(d);
      }
    }
  } catch {
    // Network errors, timeouts and cancellations are handled silently.
  } finally {
    clearTimeout(timeout);

    if (seq === presenceSeq) {
      presenceInFlight = false;
      presenceController = null;
    }
  }
}

function sendPresenceLeave() {
  ++presenceSeq;

  if (presenceController) {
    presenceController.abort();
  }

  presenceController = null;
  presenceInFlight = false;

  try {
    const visitor_id = getVisitorId();
    const payload = JSON.stringify({ visitor_id, action: 'leave' });

    try {
      if (
        typeof navigator.sendBeacon === 'function' &&
        navigator.sendBeacon(PRESENCE_URL, payload)
      ) {
        return;
      }
    } catch {
      // Beacon failure: continue with keepalive fetch.
    }

    fetch(PRESENCE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: payload,
      keepalive: true
    }).catch(() => {});
  } catch {
    // Silent.
  }
}

function clearCardHideTimer() {
  if (cardHideTimer !== null) {
    clearTimeout(cardHideTimer);
    cardHideTimer = null;
  }
}

function syncInfoButtonsAria() {
  const card = $('guide-model-card');
  const openModel = card && !card.hidden ? cardModel : null;
  panel?.querySelectorAll('.guide-info-btn[data-info-model]').forEach(btn => {
    const m = btn.dataset.infoModel;
    const cardData = MODEL_CARDS[m]?.[lang()];
    btn.setAttribute('aria-expanded', String(openModel === m));
    btn.setAttribute('aria-label', cardData ? `${w('modelInfo')}: ${cardData.title}` : w('modelInfo'));
  });
}

function renderModelCard(model) {
  const card = $('guide-model-card');
  const entry = MODEL_CARDS[model]?.[lang()];
  if (!card || !entry) return;
  const titleEl = $('guide-model-card-title');
  const tagEl = $('guide-model-card-tag');
  const bodyEl = $('guide-model-card-body');
  const metaEl = $('guide-model-card-meta');
  const closeEl = $('guide-model-card-close');
  if (titleEl) titleEl.textContent = entry.title;
  if (tagEl) tagEl.textContent = entry.tag;
  if (bodyEl) bodyEl.textContent = entry.body;
  if (metaEl) metaEl.textContent = entry.meta;
  if (closeEl) closeEl.setAttribute('aria-label', w('cardClose'));
  card.dataset.model = model;
}

function openModelCard(model, { pin = false } = {}) {
  if (!MODEL_CARDS[model]) return;
  const card = $('guide-model-card');
  if (!card) return;
  clearCardHideTimer();
  cardModel = model;
  if (pin) cardPinned = true;
  renderModelCard(model);
  card.hidden = false;
  syncInfoButtonsAria();
}

function closeModelCard() {
  clearCardHideTimer();
  cardModel = null;
  cardPinned = false;
  const card = $('guide-model-card');
  if (card) {
    card.hidden = true;
    delete card.dataset.model;
  }
  syncInfoButtonsAria();
}

function scheduleUnpinnedCardClose(relatedTarget) {
  if (cardPinned) return;
  const providerGroup = $('guide-provider');
  const card = $('guide-model-card');
  if (relatedTarget && ((providerGroup && providerGroup.contains(relatedTarget)) || (card && card.contains(relatedTarget)))) {
    return;
  }
  clearCardHideTimer();
  if (!relatedTarget || !relatedTarget.closest?.('.guide-head')) {
    closeModelCard();
    return;
  }
  cardHideTimer = setTimeout(() => {
    cardHideTimer = null;
    if (!cardPinned) closeModelCard();
  }, 90);
}

function isFineDesktopHover() {
  if (lastPointerType === 'touch') return false;
  if (window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches) return false;
  return true;
}

// Small DOM-only Markdown renderer: raw HTML and provider text never become executable markup.
function inline(node, text) {
  const re = /\[([^\]\n]+)\]\(([^\s)]+)\)|\*\*([^*\n]+)\*\*|`([^`\n]+)`/g;
  let at = 0;
  for (const m of text.matchAll(re)) {
    node.append(document.createTextNode(text.slice(at, m.index)));
    if (m[1]) {
      const url = safeLink(m[2]);
      if (url) {
        const a = document.createElement('a');
        a.textContent = m[1];
        a.href = url.href;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        node.append(a);
      } else {
        node.append(document.createTextNode(m[1]));
      }
    } else {
      const el = document.createElement(m[3] ? 'strong' : 'code');
      el.textContent = m[3] || m[4];
      node.append(el);
    }
    at = m.index + m[0].length;
  }
  node.append(document.createTextNode(text.slice(at)));
}

function markdown(node, text) {
  node.replaceChildren();
  let list = null, pre = null;
  const fence = '\x60\x60\x60';
  for (const line of text.split('\n')) {
    if (line.startsWith(fence)) {
      if (pre) pre = null;
      else { pre = document.createElement('pre'); node.append(pre); }
      list = null;
      continue;
    }
    if (pre) { pre.append(document.createTextNode(line + '\n')); continue; }
    if (!line.trim()) { list = null; continue; }
    const item = /^(?:[-*] |\d+\. )(.+)/.exec(line);
    if (item) {
      if (!list) { list = document.createElement('ul'); node.append(list); }
      const li = document.createElement('li');
      inline(li, item[1]);
      list.append(li);
    } else {
      list = null;
      const p = document.createElement('p');
      inline(p, line.replace(/^#{1,6} /, ''));
      node.append(p);
    }
  }
}

function messageProviderName(m) {
  if (m.provider === 'razer_backup' || m.active_backend === 'razer') return 'AI8 · Razer';
  if (m.provider === 'rose_fallback' || m.active_backend === 'rose_fallback') return 'RoSE';
  return providerName(m.provider);
}

function withSavedBackend(message, serialized) {
  if (GUIDE_BACKENDS.has(message.active_backend)) serialized.active_backend = message.active_backend;
  return serialized;
}

function renderMessage(m) {
  const article = document.createElement('article');
  article.className = 'guide-message';
  article.dataset.role = m.role;
  if (m.role !== 'user') {
    const label = document.createElement('div');
    label.className = 'guide-message-label';
    label.textContent = m.role === 'scenario'
      ? w('scenario')
      : m.role === 'notice'
        ? w('subtitle')
        : (ALL_PROVIDERS.includes(m.provider) || m.provider === 'razer_backup' || m.active_backend === 'razer' || m.provider === 'rose_fallback' || m.active_backend === 'rose_fallback')
          ? messageProviderName(m)
          : w('title');
    article.append(label);
  }
  if (ALL_PROVIDERS.includes(m.provider) || m.provider === 'razer_backup' || m.provider === 'rose_fallback') article.dataset.provider = m.provider;
  const body = document.createElement('div');
  body.className = 'guide-message-body';
  if (m.role === 'user') body.textContent = m.content;
  else markdown(body, m.content);
  if (m.role === 'notice') body.classList.add('guide-error');
  article.append(body);

  if (m.next_suggestions?.length) {
    const chips = document.createElement('div');
    chips.className = 'guide-next-chips';
    chips.setAttribute('role', 'group');
    chips.setAttribute('aria-label', w('nextSuggestions'));
    for (const s of m.next_suggestions.slice(0, 4)) {
      const p = sitePath(s?.path || '');
      if (!p || !allowed.has(p.path)) continue;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = String(s.label || (lang() === 'sl' ? s.label_sl : s.label_en) || p.path).slice(0, 80);
      btn.addEventListener('click', () => showPage(p.path + p.suffix).catch(() => addMessage('notice', w('pageError'))));
      chips.append(btn);
    }
    if (chips.childElementCount) article.append(chips);
  }

  if (m.fallbackTour) {
    const chips = document.createElement('div');
    chips.className = 'guide-next-chips';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = w('starter3');
    btn.addEventListener('click', () => submit('glance'));
    chips.append(btn);
    article.append(chips);
  }

  if (m.sources?.length) {
    const details = document.createElement('details');
    details.className = 'guide-source-list';
    const summary = document.createElement('summary');
    summary.textContent = w('sources') + ' · ' + m.sources.length;
    details.append(summary);
    const ul = document.createElement('ul');
    for (const s of m.sources.slice(0, 8)) {
      const u = safeLink(s.url);
      if (!u) continue;
      const li = document.createElement('li'), a = document.createElement('a');
      a.textContent = s.title;
      a.href = u.href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      li.append(a);
      ul.append(li);
    }
    details.append(ul);
    article.append(details);
  }

  m.element = article;
  m.body = body;
  return article;
}

function addMessage(role, content, extra = {}) {
  const m = { role, content, complete: true, ...extra };
  messages.push(m);
  log.append(renderMessage(m));
  save();
  scrollEnd();
  return m;
}

function save() {
  try {
    sessionStorage.setItem(
      storageKey,
      JSON.stringify(messages.slice(-40).map(m => withSavedBackend(m, {
        role: m.role, content: m.content, complete: m.complete, sources: m.sources, next_suggestions: m.next_suggestions, provider: m.provider
      })))
    );
  } catch {}
}

function updateWelcomeCopy() {
  const welcomeHeading = panel?.querySelector('.guide-welcome h2');
  const welcomeIntro = panel?.querySelector('.guide-welcome p');
  if (welcomeHeading) {
    welcomeHeading.textContent = selectedProvider === 'cvetka'
      ? w('welcomeCvetka')
      : selectedProvider === 'gams'
        ? w('welcomeGams')
        : selectedProvider === 'claude'
          ? w('welcomeClaude')
          : w('welcomeGpt');
  }
  if (welcomeIntro) {
    welcomeIntro.textContent = isLocalProvider(selectedProvider) ? w('intro') : w('introCloud');
  }
  const nudge = $('guide-mobile-nudge');
  const nudgeText = $('guide-mobile-nudge-text');
  if (nudgeText) {
    nudgeText.textContent = selectedProvider === 'gams' ? w('mobileNudgeTextGams') : w('mobileNudgeText');
  }
  if (nudge) {
    nudge.setAttribute('aria-label', selectedProvider === 'gams' ? 'AI8 Model Guide · GaMS' : 'AI8 Model Guide · Cvetka');
  }
  applyLocalFailoverWelcome();
}

function updateProvider() {
  const isLocal = isLocalProvider(selectedProvider);
  available = providerAvailable[selectedProvider];
  if ($('guide-title')) $('guide-title').textContent = 'AI8 Model Guide';

  if (panel) {
    panel.classList.toggle('guide-local-mode', isLocal);
    panel.classList.toggle('guide-provider-cvetka-mode', selectedProvider === 'cvetka');
    panel.classList.toggle('guide-provider-gams-mode', selectedProvider === 'gams');
    panel.classList.toggle('guide-provider-gpt-mode', selectedProvider === 'gpt');
    panel.classList.toggle('guide-provider-claude-mode', selectedProvider === 'claude');
  }

  for (const provider of ALL_PROVIDERS) {
    const button = $('guide-provider-' + provider);
    if (!button) continue;
    button.setAttribute('aria-pressed', String(provider === selectedProvider));
    button.disabled = Boolean(activeRequest);
  }

  $('guide-provider')?.setAttribute('aria-label', lang() === 'sl' ? 'Izberi pomočnika za naslednji odgovor' : 'Choose the next assistant');

  const subtitleEl = $('guide-subtitle');
  if (subtitleEl) {
    subtitleEl.textContent = selectedProvider === 'cvetka'
      ? w('cvetkaSubtitle')
      : selectedProvider === 'gams'
        ? w('gamsSubtitle')
        : available === true
          ? `${providerName(selectedProvider)} · ${w('ready')}`
          : available === false
            ? `${providerName(selectedProvider)} · ${w('offline')}`
            : `${providerName(selectedProvider)} · ${w('subtitle')}`;
  }

  const privacyEl = $('guide-privacy');
  if (privacyEl) {
    privacyEl.textContent = selectedProvider === 'cvetka'
      ? w('fineCvetka')
      : selectedProvider === 'gams'
        ? w('fineGams')
        : w('fine').replace('{provider}', selectedProvider === 'claude' ? 'Anthropic' : 'OpenAI');
  }

  updateWelcomeCopy();
  applyLocalFailoverCopy();
  applyLocalFailoverWelcome();
  if (isLocal && $('guide-auth') && !$('guide-auth').hidden) showAuth(false);
  updateAccount();
}

function chooseProvider(provider) {
  if (!ALL_PROVIDERS.includes(provider)) return;
  markGuideActivity();
  if (isProviderBusy(provider)) {
    showBusyNotice(provider);
    return;
  }
  if (busyNoticeProvider !== null) {
    hideLockNotice();
  }
  if (isTabLocked(provider)) {
    showLockNotice();
    return;
  }
  if (activeRequest || provider === selectedProvider) return;
  if (tour) pauseTour();
  selectedProvider = provider;
  try { sessionStorage.setItem(providerKey, provider); } catch {}
  if (isLocalProvider(provider)) hideLockNotice();
  updateProvider();
  if (!isLocalProvider(provider) && !account) showAuth(true);
}

function updateAccount() {
  if (!$('guide-account-label')) return;
  $('guide-account-label').textContent = account?.role === 'owner' ? w('owner') : account ? w('signedIn') : w('signedOut');
  $('guide-account-action').textContent = w(account ? 'logout' : 'login');
  $('guide-account-action').disabled = Boolean(activeRequest) || authBusy;
  $('guide-usage').textContent = account?.role === 'visitor' && usage && !usage.exempt
    ? `${w('pool')}: $${Number(usage.spent + usage.reserved).toFixed(2)} / $${Number(usage.limit).toFixed(0)} · ${usage.month}\n${w('ownUsage')}: ${usage.questions} · $${Number(usage.own_spent).toFixed(4)} (${w('conservative')})`
    : '';
  $('guide-auth-title').textContent = w(authMode === 'register' ? 'registerTitle' : 'loginTitle');
  $('guide-auth-submit').textContent = w(authMode === 'register' ? 'register' : 'login');
  $('guide-auth-mode').textContent = w(authMode === 'register' ? 'loginChoice' : 'registerChoice');
  $('guide-password').autocomplete = authMode === 'register' ? 'new-password' : 'current-password';
  $('guide-password').minLength = authMode === 'register' ? 8 : 1;
}

function showAuth(show) {
  if (show && tour) pauseTour();
  $('guide-auth').hidden = !show;
  panel.classList.toggle('guide-auth-open', show);
  $('guide-auth-error').hidden = true;
  if (!show) {
    $('guide-password').value = '';
    $('guide-email').value = '';
    input.focus({ preventScroll: true });
  } else {
    $('guide-email').focus({ preventScroll: true });
  }
  updateAccount();
}

const authMessage = code => w(({
  INVALID_EMAIL: 'invalidEmail',
  INVALID_PASSWORD: 'invalidPassword',
  INVALID_LOGIN: 'invalidLogin',
  ACCOUNT_EXISTS: 'exists',
  MONTHLY_LIMIT: 'monthlyLimit',
  RATE_LIMITED: 'rate',
  AUTH_REQUIRED: 'loginRequired'
})[code] || 'storageError');

async function refreshAccount() {
  try {
    const r = await fetch(authEndpoint, { cache: 'no-store', signal: AbortSignal.timeout(12000) });
    if (!r.ok) return;
    const d = await r.json();
    account = d.authenticated ? d.account : null;
    usage = d.usage || null;
    updateAccount();
  } catch {}
}

async function sendAuth(action, details = {}) {
  authBusy = true;
  $('guide-auth-submit').disabled = true;
  $('guide-auth-mode').disabled = true;
  updateAccount();
  try {
    const r = await fetch(authEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ...details }),
      signal: AbortSignal.timeout(20000)
    });
    const d = await r.json();
    if (!r.ok) throw Error(d.error?.code || (r.status === 429 ? 'RATE_LIMITED' : 'AUTH_UNAVAILABLE'));
    account = d.authenticated ? d.account : null;
    usage = d.usage || null;
    showAuth(false);
  } catch (e) {
    $('guide-auth-error').textContent = authMessage(e.message);
    $('guide-auth-error').hidden = false;
  } finally {
    $('guide-password').value = '';
    authBusy = false;
    $('guide-auth-submit').disabled = false;
    $('guide-auth-mode').disabled = false;
    updateAccount();
  }
}

function translate() {
  document.querySelectorAll('[data-guide-text]').forEach(el => { el.textContent = w(el.dataset.guideText); });
  if ($('guide-title')) $('guide-title').textContent = 'AI8 Model Guide';
  if (input) {
    input.placeholder = w('placeholder');
    input.setAttribute('aria-label', w('placeholder'));
  }
  $('guide-send')?.setAttribute('aria-label', w('send'));
  $('guide-close')?.setAttribute('aria-label', w('close'));
  $('guide-page-external')?.setAttribute('aria-label', w('external'));
  $('guide-toggle')?.setAttribute('aria-label', lang() === 'sl' ? 'AI — odpri ali skrij vodnika' : 'AI — show or hide the guide');
  $('guide-brand-toggle')?.setAttribute('aria-label', lang() === 'sl' ? 'MDL×DCC — odpri ali skrij vodnika' : 'MDL×DCC — show or hide the guide');
  $('guide-mobile-nudge-close')?.setAttribute('aria-label', w('mobileNudgeClose'));
  if (cardModel && $('guide-model-card') && !$('guide-model-card').hidden) renderModelCard(cardModel);
  syncInfoButtonsAria();
  const notice = $('guide-lock-notice');
  if (notice && !notice.hidden) notice.textContent = formatLockNotice(lockNoticeDisplayOverride);
  updateProvider();
  updateAccount();
  updateTourStatus();
  updateLockUI();
  updateStudioProfilesUI();
  updateBackendSwitchUI();
  applyLocalFailoverCopy();
  applyLocalFailoverWelcome();
}

function topSize() {
  const topbar = document.querySelector('.topbar');
  if (!topbar) return;
  const style = document.documentElement.style, top = topbar.getBoundingClientRect().bottom;
  const viewport = window.visualViewport, height = viewport?.height ?? window.innerHeight, offset = viewport?.offsetTop ?? 0;
  style.setProperty('--guide-top', top + 'px');
  // Keep the phone composer above the on-screen keyboard when only the visual viewport shrinks.
  style.setProperty('--guide-viewport-height', height + 'px');
  style.setProperty('--guide-visible-top', Math.max(0, top - offset) + 'px');
  style.setProperty('--guide-bottom-offset', Math.max(0, window.innerHeight - height - offset) + 'px');
}
if (document.querySelector('.topbar')) new ResizeObserver(topSize).observe(document.querySelector('.topbar'));
window.addEventListener('resize', topSize);
window.addEventListener('scroll', topSize, { passive: true });
window.visualViewport?.addEventListener('resize', topSize);
window.visualViewport?.addEventListener('scroll', topSize, { passive: true });

async function catalog() {
  if (!catalogPromise) {
    catalogPromise = fetch(new URL('site-search-index.json', root))
      .then(r => { if (!r.ok) throw Error(); return r.json(); })
      .then(d => {
        for (const i of d.items || []) {
          const p = sitePath(i.url);
          if (p && !/private|protected|password|zasebn|zaščiten/i.test(i.title + ' ' + i.description)) routes.add(p.path);
        }
      })
      .catch(() => { catalogPromise = null; });
  }
  await catalogPromise;
}

async function manifest() {
  if (!manifestPromise) {
    manifestPromise = fetch(new URL('assets/mdlxdcc-guide/tour.json', root))
      .then(r => { if (!r.ok) throw Error(); return r.json(); })
      .then(d => {
        for (const s of Object.values(d.scenes)) {
          const p = sitePath(s.path);
          if (p) { routes.add(p.path, { prefer: true }); publicScenes.add(p.path); }
        }
        return d;
      })
      .catch(e => { manifestPromise = null; throw e; });
  }
  return manifestPromise;
}

async function probe() {
  try {
    const r = await fetch(endpoint, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
    const d = r.ok ? await r.json() : {};
    const localUp = d.cvetka_public?.available ?? d.local_models?.cvetka?.available ?? d.gams_public?.available ?? true;
    providerAvailable = {
      cvetka: localUp,
      gams: d.gams_public?.available ?? d.local_models?.gams?.available ?? localUp,
      gpt: d.providers?.gpt?.available ?? d.available === true,
      claude: d.providers?.claude?.available === true
    };
  } catch {
    providerAvailable = { cvetka: true, gams: true, gpt: false, claude: false };
  }
  translate();
}

let entryTimer = null, entryCancelled = false;
function hideMobileNudge() { const n = $('guide-mobile-nudge'); if (n) n.hidden = true; }
function markGuideActivity() {
  entryCancelled = true;
  if (entryTimer !== null) { clearTimeout(entryTimer); entryTimer = null; }
  hideMobileNudge();
  try { sessionStorage.setItem(entryKey, 'handled'); } catch {}
  window.removeEventListener('pointerdown', markGuideActivity);
  window.removeEventListener('keydown', markGuideActivity);
  window.removeEventListener('scroll', onEntryScroll);
}
function onEntryScroll() { if (Math.abs(window.scrollY) > 80) markGuideActivity(); }
function initGuideEntry() {
  try { if (sessionStorage.getItem(entryKey)) return; } catch {}
  window.addEventListener('pointerdown', markGuideActivity, { passive: true });
  window.addEventListener('keydown', markGuideActivity);
  window.addEventListener('scroll', onEntryScroll, { passive: true });
  entryTimer = setTimeout(() => {
    entryTimer = null;
    window.removeEventListener('pointerdown', markGuideActivity);
    window.removeEventListener('keydown', markGuideActivity);
    window.removeEventListener('scroll', onEntryScroll);
    try { sessionStorage.setItem(entryKey, 'handled'); } catch {}
    if (entryCancelled || !panel.hidden || document.visibilityState !== 'visible' || Math.abs(window.scrollY) > 80 || !isLocalProvider(selectedProvider)) return;
    if (window.matchMedia('(min-width: 900px)').matches) setOpen(true, { auto: true });
    else { const n = $('guide-mobile-nudge'); if (n) n.hidden = false; }
  }, 5000);
}

function setOpen(open, { auto = false } = {}) {
  if (!auto) markGuideActivity();
  if (!open) {
    if (tour) pauseTour();
    closeModelCard();
  }
  panel.hidden = !open;
  document.body.classList.toggle('guide-open', open);
  $('guide-toggle')?.setAttribute('aria-expanded', String(open));
  $('guide-brand-toggle')?.setAttribute('aria-expanded', String(open));
  topSize();
  if (open) {
    hideMobileNudge();
    catalog();
    probe();
    pingPresence();
    if (!isLocalProvider(selectedProvider)) refreshAccount();
    if (!auto) {
      requestAnimationFrame(() => {
        ($('guide-auth').hidden ? input : $('guide-email')).focus({ preventScroll: true });
        scrollEnd();
      });
    }
  } else if (!auto) {
    $('guide-toggle')?.focus({ preventScroll: true });
  }
}

function snapshot() {
  try {
    const p = sitePath(frame.contentWindow.location.href);
    if ($('guide-stage').hidden || !p || !allowed.has(p.path)) {
      return { path: '/', title: document.title, excerpt: ($('main')?.innerText || '').slice(0, 6000), verified: true };
    }
    const d = frame.contentDocument, title = d.title;
    if ((!publicScenes.has(p.path) && /noindex/i.test(d.querySelector('meta[name=robots]')?.content || '')) || d.querySelector('[data-private],[data-protected]')) {
      return { path: p.path, title: '', excerpt: '', verified: false };
    }
    const text = (d.querySelector('main') || d.body).innerText;
    const missing = /page not found|404[^\n]{0,30}not found/i.test(title + ' ' + (d.querySelector('h1')?.innerText || ''));
    return { path: p.path, title, excerpt: text.slice(0, 6000), verified: d.readyState === 'complete' && text.trim().length > 80 && !missing && d.visibilityState === 'visible' };
  } catch {
    return { path: '/', title: document.title, excerpt: '', verified: false };
  }
}

async function showPage(path, { fromTour = false } = {}) {
  await Promise.all([catalog(), manifest().catch(() => null)]);
  const p = sitePath(path);
  if (!p || !allowed.has(p.path)) throw Error('PAGE_UNAVAILABLE');
  if (!fromTour && tour) pauseTour();
  $('guide-stage').hidden = false;
  document.body.classList.add('guide-viewing');
  topSize();
  $('guide-page-title').textContent = w('loading');
  const target = localURL(p.path + p.suffix);
  $('guide-page-external').href = target;

  // Consecutive travel chapters retain the same isolated demo and computed route.
  try {
    const current = sitePath(frame.contentWindow.location.href), currentURL = new URL(frame.contentWindow.location.href), next = new URL(target);
    if (isPublicTripDemo(new URL(p.path + p.suffix, 'https://www.mdlxdcc.org')) && current?.path === p.path && currentURL.search === next.search && frame.contentDocument.body.dataset.demoReady === 'true') {
      const page = snapshot();
      if (!page.verified) throw Error('PAGE_UNAVAILABLE');
      $('guide-page-title').textContent = page.title;
      return page;
    }
  } catch {}

  const loaded = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => { frame.removeEventListener('load', done); reject(Error('PAGE_TIMEOUT')); }, 16000);
    function done() {
      let current;
      try { current = sitePath(frame.contentWindow.location.href); } catch {}
      if (!current || !allowed.has(current.path)) {
        clearTimeout(timeout);
        frame.removeEventListener('load', done);
        reject(Error('PAGE_UNAVAILABLE'));
        return;
      }
      clearTimeout(timeout);
      frame.removeEventListener('load', done);
      resolve();
    }
    frame.addEventListener('load', done);
  });

  frame.src = target;
  await loaded;

  if (isPublicTripDemo(new URL(p.path + p.suffix, 'https://www.mdlxdcc.org'))) {
    // Dynamic module imports (including the album) may settle after iframe load.
    await new Promise((resolve, reject) => {
      const d = frame.contentDocument, ready = () => d.body?.dataset.demoReady === 'true';
      if (ready()) return resolve();
      const observer = new MutationObserver(() => { if (ready()) { clearTimeout(timeout); observer.disconnect(); resolve(); } });
      const timeout = setTimeout(() => { observer.disconnect(); reject(Error('DEMO_READY_TIMEOUT')); }, 12000);
      observer.observe(d.documentElement, { subtree: true, attributes: true, attributeFilter: ['data-demo-ready'] });
    });
  }

  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  const page = snapshot();
  if (!page.verified) throw Error('PAGE_UNAVAILABLE');
  $('guide-page-title').textContent = page.title;

  try {
    frame.contentDocument.addEventListener('click', event => {
      const a = event.target.closest?.('a[href]');
      if (!a || a.getAttribute('href').startsWith('#')) return;
      const next = sitePath(a.href);
      if (next && allowed.has(next.path)) {
        event.preventDefault();
        showPage(next.path + next.suffix).catch(() => addMessage('notice', w('pageError')));
      }
    }, true);
  } catch {}
  return page;
}

function home() {
  if (tour) pauseTour();
  $('guide-stage').hidden = true;
  document.body.classList.remove('guide-viewing');
  frame.src = 'about:blank';
  topSize();
}

function cancelAnswer() {
  requestNumber++;
  activeRequest?.abort();
  activeRequest = null;
  $('guide-busy').hidden = true;
  $('guide-send').disabled = false;
  log.setAttribute('aria-busy', 'false');
  updateProvider();
}

function mergeLocalFailoverMeta(target, payload) {
  if (!payload || typeof payload !== 'object') return target;
  for (const key of GUIDE_FAILOVER_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(payload, key) && payload[key] !== undefined) {
      target[key] = payload[key];
    }
  }
  return target;
}

function applyAnswerBackend(answer, merged) {
  if (!answer || !merged || typeof merged !== 'object') return;
  if (merged.active_backend === 'razer' || merged.provider === 'razer_backup') {
    answer.active_backend = 'razer';
    answer.provider = 'razer_backup';
    return;
  }
  if (merged.active_backend === 'rose_fallback' || merged.provider === 'rose_fallback') {
    answer.active_backend = 'rose_fallback';
    answer.provider = 'rose_fallback';
    return;
  }
  if (merged.active_backend === 'omen') {
    answer.active_backend = 'omen';
    if (isLocalProvider(merged.active_model_id)) answer.provider = merged.active_model_id;
    else if (isLocalProvider(merged.provider)) answer.provider = merged.provider;
  }
}

async function ask(message, { recordUser = true, tourComment = false } = {}) {
  const requestProvider = selectedProvider;
  const isLocal = isLocalProvider(requestProvider);
  if (!isLocal && !account) {
    if (!tourComment) { input.value = message; showAuth(true); }
    return false;
  }

  const history = messages
    .filter(m => ['user', 'assistant'].includes(m.role) && m.complete)
    .slice(-16)
    .map(m => ({ role: m.role, content: m.content, provider: m.provider }));

  if (recordUser) addMessage('user', message);
  cancelAnswer();
  const number = requestNumber, controller = new AbortController();
  activeRequest = controller;
  const answer = addMessage('assistant', '', { complete: false, provider: requestProvider });
  let done = false;
  let switchLockedSeen = false;
  const actions = [];
  updateProvider();

  const isLocalSwitch = isLocal && !isProviderBusy(requestProvider) && Boolean(presenceState.active_model_id) && requestProvider !== presenceState.active_model_id;
  const initialBusyText = isLocalSwitch
    ? (requestProvider === 'gams' ? w('loadingGams') : w('loadingCvetka'))
    : (isLocal ? w('localBusy') : w('thinking'));

  $('guide-busy').hidden = false;
  $('guide-busy').textContent = initialBusyText;
  $('guide-send').disabled = true;
  log.setAttribute('aria-busy', 'true');

  const deadline = setTimeout(() => controller.abort(), isLocal ? 52000 : 56000);
  const visitor_id = getVisitorId();
  let streamBackend = null;

  function syncLocalStreamMeta(payload) {
    if (!isLocal || !payload || typeof payload !== 'object') return;
    const merged = payload.meta && typeof payload.meta === 'object' ? { ...payload.meta, ...payload } : { ...payload };
    if (payload.meta && typeof payload.meta === 'object') mergeLocalFailoverMeta(merged, payload.meta);
    mergeLocalFailoverMeta(merged, payload);

    const locked = Boolean(merged.switch_locked || merged.mode === 'switch_locked');
    const resolvedModel = isLocalProvider(merged.active_model_id)
      ? merged.active_model_id
      : isLocalProvider(merged.provider)
        ? merged.provider
        : (locked ? presenceState.active_model_id : requestProvider);

    if (isLocalProvider(resolvedModel)) answer.provider = resolvedModel;

    applyPresencePayload(mergeLocalFailoverMeta({
      active_model_id: resolvedModel,
      active_display: merged.active_display || (resolvedModel === 'gams' ? 'GaMS' : 'Cvetka'),
      active_visitors: merged.active_visitors,
      switch_allowed: locked ? false : merged.switch_allowed,
      cooldown_remaining_sec: merged.cooldown_remaining_sec,
      gpu_ready: merged.gpu_ready
    }, merged));

    if (merged.active_backend === 'razer' || merged.provider === 'razer_backup') {
      streamBackend = 'razer';
    } else if (merged.active_backend === 'rose_fallback' || merged.provider === 'rose_fallback') {
      streamBackend = 'rose_fallback';
    } else if (merged.active_backend === 'omen') {
      streamBackend = 'omen';
    }
    if (streamBackend) {
      applyAnswerBackend(answer, { ...merged, active_backend: streamBackend });
    }

    const maintenanceFallback = isLocal && (isRazerFailover() || isRoseFallback());
    if (locked && !maintenanceFallback) {
      switchLockedSeen = true;
      const activeLocal = presenceState.active_model_id === 'gams' ? 'gams' : 'cvetka';
      if (isLocalProvider(selectedProvider) && selectedProvider !== activeLocal) {
        selectedProvider = activeLocal;
        try { sessionStorage.setItem(providerKey, selectedProvider); } catch {}
      }
      showLockNotice(merged.active_display);
      updateLockUI();
    }
  }

  try {
    const reqHeaders = { 'Content-Type': 'application/json', 'X-Guide-Session': guideSessionId };
    const tkTok = getTakeoverToken();
    if (tkTok) reqHeaders['X-AI8-Takeover-Token'] = tkTok;
    const r = await fetch(endpoint, {
      method: 'POST',
      headers: reqHeaders,
      body: JSON.stringify({
        message,
        provider: requestProvider,
        visitor_id,
        history,
        page: snapshot(),
        language: lang(),
        mode: tourComment ? 'tour_comment' : 'chat',
        ...(isLocal ? { backend_preference: selectedBackendPref } : {})
      }),
      signal: controller.signal
    });

    if (!r.ok || !r.headers.get('content-type')?.includes('text/event-stream')) {
      let code;
      try { code = (await r.json()).error?.code; } catch {}
      throw Error(code || (r.status === 429 ? 'RATE_LIMITED' : isLocal ? 'GAMS_OFFLINE' : 'AI_UNAVAILABLE'));
    }

    const reader = r.body.getReader(), decoder = new TextDecoder();
    let buffer = '';
    for (;;) {
      const { value, done: ended } = await reader.read();
      if (ended) break;
      if (number !== requestNumber) { await reader.cancel(); throw Error('INTERRUPTED'); }
      buffer += decoder.decode(value, { stream: true });
      let end;
      while ((end = buffer.indexOf('\n\n')) >= 0) {
        const part = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        if (!part.startsWith('data: ')) continue;
        const e = JSON.parse(part.slice(6));
        if (e.type === 'meta') {
          syncLocalStreamMeta(e);
          const maintenanceFallback = isLocal && (isRazerFailover() || isRoseFallback());
          if (e.switch_locked && !maintenanceFallback && typeof e.text === 'string' && !answer.content) {
            answer.content = e.text;
            markdown(answer.body, answer.content);
            scrollEnd();
          }
        }
        if (e.type === 'delta') {
          if (e.switch_locked) syncLocalStreamMeta(e);
          if (typeof e.text === 'string') {
            answer.content += e.text;
            markdown(answer.body, answer.content);
            scrollEnd();
          }
        }
        if (e.type === 'status') {
          if (!(isLocalSwitch && e.stage === 'reading')) {
            $('guide-busy').textContent = w(e.stage);
          }
        }
        if (e.type === 'action') actions.push(e);
        if (e.type === 'error') throw Error(e.code);
        if (e.type === 'notice') addMessage('notice', w('truncated'));
        if (e.type === 'done') {
          done = true;
          answer.complete = true;
          answer.sources = e.sources;
          answer.next_suggestions = e.next_suggestions;
          providerAvailable[requestProvider] = true;
          if (isLocal) syncLocalStreamMeta(e);
        }
      }
    }

    if (!done) throw Error(isLocal ? 'GAMS_OFFLINE' : 'ANSWER_UNAVAILABLE');

    if (switchLockedSeen && !answer.content.trim()) {
      answer.content = formatLockNotice(lockNoticeDisplayOverride);
    }

    const old = answer.element, fresh = renderMessage(answer);
    old.replaceWith(fresh);
    save();
    translate();

    if (isLocal) {
      pingPresence();
    }

    for (const a of actions) {
      if ((a.action || a.type) === 'show_page') {
        await showPage(a.path).catch(() => addMessage('notice', w('pageError')));
      }
    }
    return true;
  } catch (error) {
    if (error.message === 'AI_UNAVAILABLE') { providerAvailable[requestProvider] = false; translate(); }
    if (!answer.content) {
      answer.element.remove();
      messages = messages.filter(m => m !== answer);
    } else {
      answer.complete = false;
      const note = document.createElement('p');
      note.className = 'guide-error';
      note.textContent = w('interrupted');
      answer.body.append(note);
    }
    if (error.message === 'AUTH_REQUIRED') {
      account = null;
      usage = null;
      if (!tourComment) { input.value = message; showAuth(true); }
    }
    if (number === requestNumber && !tourComment) {
      if (error.message === 'OWNER_TAKEOVER') {
        addMessage('notice', w('ownerTakeoverNotice'));
      } else if ((isLocal && ['GAMS_OFFLINE', 'LOCAL_OFFLINE', 'AI_UNAVAILABLE', 'ANSWER_UNAVAILABLE', 'TIMEOUT'].includes(error.message)) || (isLocal && error.name === 'AbortError')) {
        addMessage('notice', w('localFallback'), { fallbackTour: true });
      } else {
        addMessage(
          'notice',
          ['RATE_LIMITED', 'MONTHLY_LIMIT', 'AUTH_REQUIRED', 'STORAGE_UNAVAILABLE', 'PRICING_MISMATCH', 'UNPRICED_MODEL'].includes(error.message)
            ? authMessage(error.message)
            : error.name === 'AbortError' || error.message === 'TIMEOUT'
              ? w('timeout')
              : w('unavailable')
        );
      }
    }
    save();
    return false;
  } finally {
    clearTimeout(deadline);
    if (number === requestNumber) {
      activeRequest = null;
      $('guide-busy').hidden = true;
      $('guide-send').disabled = false;
      log.setAttribute('aria-busy', 'false');
      updateLockUI();
      updateProvider();
      updateAccount();
      if (!isLocal) refreshAccount();
    }
    scrollEnd();
  }
}

function stopClock() { if (timer) { clearInterval(timer); timer = null; } }
function pauseTour() {
  if (!tour) return;
  if (tour.deadline) tour.remaining = Math.max(0, tour.deadline - performance.now());
  tour.deadline = null;
  tour.paused = true;
  stopClock();
  updateTourStatus();
}
function updateTourStatus() {
  $('guide-tour').hidden = !tour;
  if (!tour) return;
  const position = `${Math.min(tour.cursor + 1, tour.ids.length)} / ${tour.ids.length}`;
  $('guide-tour-status').textContent = tour.finished
    ? w('completed')
    : `${position} · ${tour.loading ? w('loading') : tour.paused ? w('paused') : `${w('wait')} ${Math.ceil(tour.remaining / 1000)} ${w('seconds')}`}`;
  $('guide-pause').textContent = w(tour.paused ? 'resume' : 'pause');
  $('guide-next').disabled = Boolean(tour.finished);
}
function armClock() {
  stopClock();
  if (!tour || tour.paused || tour.finished || tour.loading) return;
  tour.deadline = performance.now() + tour.remaining;
  timer = setInterval(() => {
    if (!tour) return stopClock();
    if (document.hidden || panel.hidden) return pauseTour();
    tour.remaining = Math.max(0, tour.deadline - performance.now());
    updateTourStatus();
    if (tour.remaining === 0) advance();
  }, 250);
  updateTourStatus();
}

async function observeAdapter(scene) {
  const d = frame.contentDocument;
  if (scene.adapter?.startsWith('andaluzija:')) {
    const demo = frame.contentWindow.AndaluzijaGlanceDemo;
    if (!demo || d.body.dataset.demoReady !== 'true') throw Error('DEMO_NOT_READY');
    const result = await demo.show(scene.adapter.split(':')[1]);
    if (!result.verified) throw Error('DEMO_NOT_VERIFIED');
    return 'Verified isolated public demo: ' + result.stage;
  }
  if (scene.adapter === 'curves-eight') {
    const slider = [...d.querySelectorAll('input[type=range]')].find(x => /curves|krivulj/i.test(x.getAttribute('aria-label') || x.closest('label')?.innerText || ''));
    if (!slider) return 'The requested curves control was not found. Describe only the visible default scene.';
    slider.value = slider.min;
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    const output = slider.closest('label')?.querySelector('output')?.value;
    return slider.value === '8' && output === '8' ? 'Verified: the Curves control and its visible output both show 8.' : 'The curves change could not be verified.';
  }
  if (scene.adapter === 'trip-growth') {
    const slider = [...d.querySelectorAll('input[type=range]')].find(x => /stops|postank/i.test(x.getAttribute('aria-label') || x.closest('label')?.innerText || ''));
    if (!slider) return 'The Stops control was not found; show the recorded comparison without claiming an interaction.';
    slider.value = slider.max;
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    return slider.value === slider.max ? `The Stops slider is at its maximum, ${slider.value}. This changes an illustrative estimate, not a solver run.` : 'The slider change could not be verified.';
  }
  return 'This scene is show-only. No game, saved state, account, file or audio control was changed.';
}

async function showScene() {
  if (!tour) return;
  stopClock();
  cancelAnswer();
  const number = ++sceneNumber, active = tour;
  active.loading = true;
  active.remaining = 60000;
  active.deadline = null;
  updateTourStatus();
  try {
    const data = await manifest(), scene = data.scenes[active.ids[active.cursor]];
    const sceneURL = new URL(scene.path, 'https://www.mdlxdcc.org');
    if (sceneURL.searchParams.has('lang')) sceneURL.searchParams.set('lang', lang());
    await showPage(sceneURL.href, { fromTour: true });
    if (number !== sceneNumber || tour !== active) return;
    await observeAdapter(scene);
    const page = snapshot();
    addMessage('notice', `${active.cursor + 1} / ${active.ids.length} · ${scene.title}`);
    // A glance invocation never spends API budget, including signed-in owners.
    if (number !== sceneNumber || tour !== active) return;
    if (!active.silent) addMessage('scenario', (scene.narration[lang()] || scene.narration.en) + (page.verified ? '' : '\n' + w('pageError')));
    // The dwell begins after navigation, bounded action verification AND the full comment.
    active.loading = false;
    active.remaining = 60000;
    armClock();
    updateTourStatus();
  } catch (error) {
    console.warn('Public tour scene unavailable', error.message);
    if (number !== sceneNumber || tour !== active) return;
    active.loading = false;
    active.paused = true;
    addMessage('notice', w('pageError'));
    updateTourStatus();
  }
}

async function startTour(key, silent = false) {
  const data = await manifest();
  const chosen = data.tours[key];
  if (!chosen) { addMessage('notice', w('unknown')); return; }
  sceneNumber++;
  stopClock();
  tour = { key, silent, ids: chosen.scenes, cursor: 0, paused: false, remaining: 60000, loading: true, finished: false };
  setOpen(true);
  await showScene();
}

function advance() {
  if (!tour || tour.finished || tour.loading) return;
  stopClock();
  if (tour.cursor + 1 >= tour.ids.length) {
    tour.finished = true;
    tour.paused = true;
    updateTourStatus();
    addMessage('notice', w('completed'));
    return;
  }
  tour.cursor++;
  tour.paused = false;
  showScene();
}
function resumeTour() { if (!tour || tour.finished) return; tour.paused = false; armClock(); updateTourStatus(); }
function stopTour() { sceneNumber++; stopClock(); cancelAnswer(); tour = null; updateTourStatus(); }

async function submit(text) {
  const clean = text.trim();
  if (!clean) return;
  if (activeProfile !== 'guide') {
    await runSidebarStudioDebate(clean);
    return;
  }
  const command = clean.toLowerCase();
  if (/^(?:glance|help glance)(?:\s|$)/.test(command)) {
    const parsed = parseGlance(clean);
    addMessage('user', clean);
    if (!parsed || parsed.help) {
      if (tour) pauseTour();
      return addMessage('notice', w('unknown') + '\n' + (lang() === 'sl'
        ? 'Po komentarju 60 s; n/next, pause, resume, stop, back, repeat. glance trip: celotni potovalni ogled.'
        : '60 s after each comment; n/next, pause, resume, stop, back, repeat. glance trip: the full travel tour.'));
    }
    try { await startTour(parsed.key, parsed.silent); } catch { addMessage('notice', w('pageError')); }
    return;
  }
  if (tour && ['n', 'next', 'naprej'].includes(command)) return advance();
  if (tour && ['pause', 'pavza'].includes(command)) return pauseTour();
  if (tour && ['resume', 'nadaljuj'].includes(command)) return resumeTour();
  if (tour && ['stop', 'končaj'].includes(command)) return stopTour();
  if (tour && ['back', 'nazaj', 'repeat', 'ponovi'].includes(command)) {
    if (['back', 'nazaj'].includes(command)) tour.cursor = Math.max(0, tour.cursor - 1);
    tour.paused = false;
    return showScene();
  }
  if (tour) {
    pauseTour();
    sceneNumber++;
    tour.loading = false;
    tour.remaining = 60000;
    updateTourStatus();
  }
  await ask(clean);
}

// Pointer modality tracking so mobile taps do not trigger desktop hover/focus cards
document.addEventListener('pointerdown', e => { lastPointerType = e.pointerType || ''; }, true);
document.addEventListener('keydown', e => { if (e.key === 'Tab') lastPointerType = 'keyboard'; }, true);

$('guide-toggle')?.addEventListener('click', () => setOpen(panel.hidden));
$('guide-brand-toggle')?.addEventListener('click', () => setOpen(panel.hidden));

for (const provider of ALL_PROVIDERS) {
  $('guide-provider-' + provider)?.addEventListener('click', () => chooseProvider(provider));
}

panel?.querySelectorAll('.guide-tab-wrap[data-model]').forEach(wrap => {
  const model = wrap.dataset.model;
  wrap.addEventListener('mouseenter', () => {
    clearCardHideTimer();
    if (!isFineDesktopHover()) return;
    if (!cardPinned) openModelCard(model, { pin: false });
  });
  wrap.addEventListener('focusin', () => {
    clearCardHideTimer();
    if (!isFineDesktopHover()) return;
    if (!cardPinned) openModelCard(model, { pin: false });
  });
  wrap.addEventListener('focusout', e => {
    if (!cardPinned) scheduleUnpinnedCardClose(e.relatedTarget);
  });
});

$('guide-provider')?.addEventListener('mouseenter', clearCardHideTimer);
$('guide-provider')?.addEventListener('mouseleave', e => {
  scheduleUnpinnedCardClose(e.relatedTarget);
});

$('guide-model-card')?.addEventListener('mouseenter', clearCardHideTimer);
$('guide-model-card')?.addEventListener('mouseleave', e => {
  scheduleUnpinnedCardClose(e.relatedTarget);
});
$('guide-model-card')?.addEventListener('focusout', e => {
  if (!cardPinned) scheduleUnpinnedCardClose(e.relatedTarget);
});

panel?.querySelectorAll('.guide-info-btn[data-info-model]').forEach(btn => {
  btn.addEventListener('click', e => {
    e.stopPropagation();
    markGuideActivity();
    const model = btn.dataset.infoModel;
    const card = $('guide-model-card');
    if (card && !card.hidden && cardModel === model && cardPinned) {
      closeModelCard();
    } else {
      openModelCard(model, { pin: true });
    }
  });
});

$('guide-model-card-close')?.addEventListener('click', e => {
  e.stopPropagation();
  closeModelCard();
});

document.addEventListener('click', e => {
  const card = $('guide-model-card');
  if (!card || card.hidden) return;
  if (e.target.closest?.('#guide-model-card') || e.target.closest?.('.guide-info-btn')) return;
  closeModelCard();
});

document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const card = $('guide-model-card');
  if (card && !card.hidden) {
    e.preventDefault();
    e.stopPropagation();
    closeModelCard();
  }
}, true);

$('guide-close')?.addEventListener('click', () => setOpen(false));
$('guide-mobile-nudge-open')?.addEventListener('click', () => { markGuideActivity(); setOpen(true); });
$('guide-mobile-nudge-close')?.addEventListener('click', markGuideActivity);
$('guide-account-action')?.addEventListener('click', () => account ? sendAuth('logout') : showAuth(true));
$('guide-auth-cancel')?.addEventListener('click', () => showAuth(false));
$('guide-auth-mode')?.addEventListener('click', () => { authMode = authMode === 'login' ? 'register' : 'login'; $('guide-auth-error').hidden = true; updateAccount(); });
$('guide-auth')?.addEventListener('submit', e => { e.preventDefault(); if (!authBusy) sendAuth(authMode, { email: $('guide-email').value, password: $('guide-password').value }); });
$('guide-lab')?.addEventListener('click', () => $('ai8-vision-open')?.click());
$('guide-home')?.addEventListener('click', home);
$('guide-form')?.addEventListener('submit', e => { e.preventDefault(); const text = input.value; input.value = ''; input.style.height = ''; submit(text); });
input?.addEventListener('input', () => { if (tour && !tour.paused) pauseTour(); input.style.height = ''; input.style.height = Math.min(input.scrollHeight, 140) + 'px'; });
input?.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('guide-form').requestSubmit(); } });
panel?.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); setOpen(false); } });
$('guide-start-tour')?.addEventListener('click', () => submit('glance'));
$('guide-starter-1')?.addEventListener('click', () => submit(w('starter1Query')));
$('guide-starter-2')?.addEventListener('click', () => submit(w('starter2Query')));
$('guide-projects')?.addEventListener('click', () => submit(w('projects')));
$('guide-dgte')?.addEventListener('click', () => submit(lang() === 'sl' ? 'Koliko elektrike v evrih bi ena DGTE naredila na mesec? Pojasni potrebne podatke in predpostavke.' : 'How much electricity in euros would one DGTE produce each month? Explain the required inputs and assumptions.'));
$('guide-next')?.addEventListener('click', advance);
$('guide-pause')?.addEventListener('click', () => tour?.paused ? resumeTour() : pauseTour());
$('guide-back')?.addEventListener('click', () => { if (tour) { tour.cursor = Math.max(0, tour.cursor - 1); tour.paused = false; showScene(); } });
$('guide-stop')?.addEventListener('click', stopTour);
log?.addEventListener('click', e => {
  const a = e.target.closest('a[href]');
  if (!a) return;
  const p = sitePath(a.href);
  if (p && allowed.has(p.path)) {
    e.preventDefault();
    showPage(p.path + p.suffix).catch(() => addMessage('notice', w('pageError')));
  }
});

document.addEventListener('visibilitychange', () => {
  if (isPageHidden()) {
    if (tour) pauseTour();
    sendPresenceLeave();
  } else {
    pingPresence({ force: true });
  }
});
window.addEventListener('pagehide', sendPresenceLeave);
window.addEventListener('beforeunload', sendPresenceLeave);
window.addEventListener('pageshow', (e) => {
  if (e.persisted && !isPageHidden()) {
    pingPresence({ force: true });
  }
});
window.addEventListener('mdlxdcc:language', translate);
new MutationObserver(translate).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

try {
  const provider = sessionStorage.getItem(providerKey);
  if (ALL_PROVIDERS.includes(provider)) selectedProvider = provider;
  const saved = JSON.parse(sessionStorage.getItem(storageKey) || '[]');
  if (Array.isArray(saved)) {
    for (const m of saved.slice(-40)) {
      if (['user', 'assistant', 'notice', 'scenario'].includes(m.role) && typeof m.content === 'string' && m.content.length < 30000) {
        messages.push(m);
        log?.append(renderMessage(m));
      }
    }
  }
} catch {}

updateLockUI();
translate();
topSize();
initGuideEntry();
if (!isPageHidden()) pingPresence();
setInterval(() => {
  if (!isPageHidden()) pingPresence();
}, PRESENCE_INTERVAL_MS);
