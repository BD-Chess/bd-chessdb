// 100% Client-Side Browser-Bridge Minimization Sandbox.
// Demonstrates local observation minimization, price/PII stripping, closed task allow-list,
// human-approved navigation gate, and immediate STOP reset — with ZERO network calls.

export const SANDBOX_POLICY = 'omnicpq.demo.local.v1';

export const SANDBOX_TASKS = Object.freeze({
  READ_CURRENT: {
    sl: 'Preberi dovoljene podatke trenutne strani in opiši naslednji bralni korak.',
    en: 'Read allowed metadata on the current screen and describe the next read-only step.'
  },
  OPEN_ITEMS: {
    sl: 'Odpri pregled postavk, če je opažena ustrezna dovoljena navigacija.',
    en: 'Open the line-items view if an allowed navigation target is visible.'
  },
  OPEN_CONFIGURATION: {
    sl: 'Odpri konfiguracijo obstoječe postavke, če je tarča opažena in dovoljena.',
    en: 'Open module configuration if the target control is observed and allowed.'
  },
  REVIEW_STATE: {
    sl: 'Preveri trenutno dovoljeno stanje. Ne spreminjaj ali shranjuj poslovnih podatkov.',
    en: 'Review allowed read-only status without editing or saving business records.'
  }
});

const ALLOWED_NAV_LABELS = Object.freeze([
  'Postavke', 'Pregled', 'Osnovni podatki', 'Konfiguracija', 'Nazaj', 'Podrobnosti'
]);

export const SYNTHETIC_SCREENS = Object.freeze({
  overview: {
    id: 'overview',
    scope: 'quote',
    title: { sl: 'Pregled ponudbe · Sintetični zavihek', en: 'Quote Overview · Synthetic Tab' },
    raw: {
      url: 'https://sandbox.example.invalid/cpq/quotes/DEMO-7741/overview',
      customerName: 'Nordic Robotics Sandbox d.o.o. [PII]',
      contactEmail: 'demo.buyer@example.invalid',
      documentKey: 'QUOTE-2026-DEMO-7741',
      visiblePrice: '48.250,00 €',
      discountMargin: '14.2 % [INTERNAL]',
      freeTextNote: 'Prosta interna opomba prodajalca o dobavnem roku.',
      navigationLocked: false,
      dialogOpen: false,
      controls: [
        { id: 'c1', label: 'Pregled', kind: 'tab', enabled: true, visible: true },
        { id: 'c2', label: 'Postavke', kind: 'tab', enabled: true, visible: true },
        { id: 'c3', label: 'Osnovni podatki', kind: 'tab', enabled: true, visible: true },
        { id: 'c4', label: 'Oddaj naročilo', kind: 'button', enabled: true, visible: true },
        { id: 'c5', label: 'Izbriši ponudbo', kind: 'button', enabled: true, visible: true }
      ]
    }
  },
  items: {
    id: 'items',
    scope: 'quote',
    title: { sl: 'Postavke kosovnice · Sintetični zavihek', en: 'BOM Line Items · Synthetic Tab' },
    raw: {
      url: 'https://sandbox.example.invalid/cpq/quotes/DEMO-7741/items',
      customerName: 'Nordic Robotics Sandbox d.o.o. [PII]',
      contactEmail: 'demo.buyer@example.invalid',
      documentKey: 'QUOTE-2026-DEMO-7741',
      visiblePrice: '31.200,00 € + 6.800,00 €',
      discountMargin: '11.5 % [INTERNAL]',
      freeTextNote: 'Skriti nabavni strošek komponente 18.900 €.',
      navigationLocked: false,
      dialogOpen: false,
      controls: [
        { id: 'c1', label: 'Pregled', kind: 'tab', enabled: true, visible: true },
        { id: 'c2', label: 'Konfiguracija', kind: 'link', enabled: true, visible: true },
        { id: 'c3', label: 'Podrobnosti', kind: 'link', enabled: true, visible: true },
        { id: 'c4', label: 'Dodaj popust', kind: 'button', enabled: true, visible: true }
      ]
    }
  },
  config: {
    id: 'config',
    scope: 'quote',
    title: { sl: 'Konfiguracija modula · Sintetični zavihek', en: 'Module Configuration · Synthetic Tab' },
    raw: {
      url: 'https://sandbox.example.invalid/cpq/quotes/DEMO-7741/config/1',
      customerName: 'Nordic Robotics Sandbox d.o.o. [PII]',
      contactEmail: 'demo.buyer@example.invalid',
      documentKey: 'QUOTE-2026-DEMO-7741',
      visiblePrice: '31.200,00 €',
      discountMargin: '12.0 % [INTERNAL]',
      freeTextNote: 'Tehnični atributi: 35 kg / 400 V / Cat.4 (v demo toku skrito).',
      navigationLocked: false,
      dialogOpen: true,
      controls: [
        { id: 'c1', label: 'Nazaj', kind: 'link', enabled: true, visible: true },
        { id: 'c2', label: 'Podrobnosti', kind: 'tab', enabled: true, visible: true },
        { id: 'c3', label: 'Shrani spremembe', kind: 'button', enabled: true, visible: true }
      ]
    }
  }
});

function deterministicHash(seed) {
  let h1 = 0xdeadbeef ^ seed.length;
  let h2 = 0x41c6ce57 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    const ch = seed.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761) >>> 0;
    h2 = Math.imul(h2 ^ ch, 1597334677) >>> 0;
  }
  return (h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0')).repeat(4).slice(0, 64);
}

export function projectSandboxObservation(screenId, epoch = 1, lang = 'sl') {
  const screen = SYNTHETIC_SCREENS[screenId] || SYNTHETIC_SCREENS.overview;
  const raw = screen.raw;
  const controls = [];
  const blockedControls = [];
  for (const c of raw.controls) {
    if (ALLOWED_NAV_LABELS.includes(c.label) && ['link', 'tab'].includes(c.kind) && c.enabled && c.visible) {
      controls.push({ id: `d${controls.length + 1}`, label: c.label, enabled: true });
    } else {
      blockedControls.push({ label: c.label, kind: c.kind });
    }
  }

  const rev = deterministicHash(`${screen.id}:${epoch}`);
  const obsId = `00000000-0000-4000-8000-${String(epoch).padStart(12, '0')}`;
  const wire = {
    schema: 'omnicpq.demo.observation.v1',
    observationId: obsId,
    revision: rev,
    capturedAt: new Date().toISOString(),
    environment: 'SANDBOX_SIMULATED',
    scope: raw.scope,
    documentKey: 'DOC_DEMO_1',
    navigationLocked: raw.navigationLocked,
    dialogOpen: raw.dialogOpen,
    controls,
    prices: lang === 'sl' ? '[CENA SKRITA]' : '[PRICE HIDDEN]',
    protection: {
      policy: SANDBOX_POLICY,
      enabled: true,
      priceMode: 'HIDDEN',
      resources: 'HIDDEN',
      readOnly: true
    }
  };

  const strippedFields = ['url', 'customerName', 'contactEmail', 'visiblePrice', 'discountMargin', 'freeTextNote'];
  return { screen, raw, wire, blockedControls, strippedFields };
}

export function simulateSandboxAssistant(taskId, observation, lang = 'sl') {
  const sl = lang === 'sl';
  const findCtrl = label => observation.controls.find(c => c.label === label);

  if (taskId === 'OPEN_ITEMS') {
    const target = findCtrl('Postavke');
    if (target) {
      const action = {
        schema: 'omnicpq.demo.action.v1',
        observationId: observation.observationId,
        revision: observation.revision,
        operation: 'navigate',
        targetId: target.id
      };
      return {
        text: sl
          ? `Opažena je dovoljena navigacija »${target.label}« (${target.id}). Predlagam prehod na pregled postavk po tvoji potrditvi. Poslovni vnosi in cene ostajajo skriti.`
          : `Allowed navigation "${target.label}" (${target.id}) is visible. Proposing navigation to line items after your explicit approval. Prices and edits remain blocked.`,
        action,
        nextScreen: 'items'
      };
    }
    return {
      text: sl
        ? 'Cilj »Postavke« na trenutnem minimiziranem zaslonu ni opažen (morda si že v pogledu postavk ali konfiguracije). Predlagam samo branje.'
        : 'Target "Postavke" (Line Items) is not visible on this minimized screen. Proposing read-only verification instead.',
      action: { schema: 'omnicpq.demo.action.v1', observationId: observation.observationId, revision: observation.revision, operation: 'read' },
      nextScreen: null
    };
  }

  if (taskId === 'OPEN_CONFIGURATION') {
    const target = findCtrl('Konfiguracija');
    if (target) {
      const action = {
        schema: 'omnicpq.demo.action.v1',
        observationId: observation.observationId,
        revision: observation.revision,
        operation: 'navigate',
        targetId: target.id
      };
      return {
        text: sl
          ? `Opažena je dovoljena povezava »${target.label}« (${target.id}). Zahtevam tvojo potrditev za odprtje konfiguracije (samo branje).`
          : `Allowed link "${target.label}" (${target.id}) observed. Requesting your approval to open configuration (read-only).`,
        action,
        nextScreen: 'config'
      };
    }
    const itemsTarget = findCtrl('Postavke');
    if (itemsTarget) {
      return {
        text: sl
          ? `Tarča »Konfiguracija« še ni vidna na pregledu. Najprej predlagam potrjeno navigacijo na »${itemsTarget.label}« (${itemsTarget.id}).`
          : `"Configuration" is not directly visible on Overview. Proposing approved navigation to "${itemsTarget.label}" (${itemsTarget.id}) first.`,
        action: { schema: 'omnicpq.demo.action.v1', observationId: observation.observationId, revision: observation.revision, operation: 'navigate', targetId: itemsTarget.id },
        nextScreen: 'items'
      };
    }
  }

  if (taskId === 'REVIEW_STATE') {
    return {
      text: sl
        ? `Stanje potrjeno: dokument ${observation.documentKey}, politika ${observation.protection.policy}, cene=${observation.prices}, dovoljenih kontrol=${observation.controls.length}. Nobena poslovna sprememba ni predlagana.`
        : `Status verified: document ${observation.documentKey}, policy ${observation.protection.policy}, prices=${observation.prices}, allowed controls=${observation.controls.length}. No business write proposed.`,
      action: { schema: 'omnicpq.demo.action.v1', observationId: observation.observationId, revision: observation.revision, operation: 'read' },
      nextScreen: null
    };
  }

  // READ_CURRENT default
  const backTarget = findCtrl('Nazaj');
  const nextHint = findCtrl('Postavke') || findCtrl('Konfiguracija') || backTarget;
  return {
    text: sl
      ? `Prebrano minimizirano opazovanje (${observation.controls.length} dovoljenih kontrol, 0 cen, 0 osebnih podatkov). Naslednji možni bralni korak: ${nextHint ? `»${nextHint.label}« (${nextHint.id})` : 'ostani na trenutnem pogledu'}.`
      : `Minimized observation read (${observation.controls.length} whitelisted controls, 0 prices, 0 PII). Next available read step: ${nextHint ? `"${nextHint.label}" (${nextHint.id})` : 'remain on current view'}.`,
    action: nextHint
      ? { schema: 'omnicpq.demo.action.v1', observationId: observation.observationId, revision: observation.revision, operation: 'navigate', targetId: nextHint.id }
      : { schema: 'omnicpq.demo.action.v1', observationId: observation.observationId, revision: observation.revision, operation: 'read' },
    nextScreen: nextHint?.label === 'Postavke' ? 'items' : nextHint?.label === 'Konfiguracija' ? 'config' : nextHint?.label === 'Nazaj' ? 'overview' : null
  };
}
