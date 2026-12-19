// Edini vir resnice za nabore. null = NEZNANO; nikoli ne ugibaj.
export const ENGINE_ID = 'gaia3d';
export const ENGINE_VERSION = 'gaia3d-js 0.1.0';
export const PREFIX = 'gaia3d:';
export const LOCAL_ID = 'local';
export const LIMITS = Object.freeze({ solve: 200_000, importPoints: 2_500_000 });

const tx = (sl, en) => ({ sl, en });

function deepFreeze(o) {
  for (const v of Object.values(o)) if (v && typeof v === 'object') deepFreeze(v);
  return Object.freeze(o);
}

// Različna ključa pomenita neprimerljivi dolžini.
export const METRICS = deepFreeze({
  'raw-f64': {
    rounded: false,
    label: tx('raw-f64 3D (brez zaokroževanja)', 'raw-f64 3D (no rounding)')
  },
  'euc3d-0.1pc': {
    rounded: true,
    label: tx('TSPLIB EUC_3D (vsak rob zaokrožen na 0,1 pc)', 'TSPLIB EUC_3D (each edge rounded to 0.1 pc)')
  },
  'euc3d': {
    rounded: true,
    label: tx('TSPLIB EUC_3D (vsak rob zaokrožen na celo enoto)', 'TSPLIB EUC_3D (each edge rounded to an integer)')
  }
});

const DR3 = {
  source: 'ESA Gaia DR3',
  sourceUrl: 'https://gea.esac.esa.int/archive/',
  licence: 'CC BY-SA 3.0 IGO',
  licenceUrl: 'https://creativecommons.org/licenses/by-sa/3.0/igo/',
  credit: 'ESA/Gaia/DPAC'
};

const file = (name, meta = {}) => ({
  url: new URL(`./data/${name}`, import.meta.url).href,
  bytes: null,
  sha256Gz: null,
  sha256Raw: null,
  ...meta
});

const proof = (engine, claim, extra = {}) => ({
  engine, claim, length: null, sha256: null, receiptSha256: null, ...extra
});

const WATERLOO_METRIC = 'euc3d-0.1pc';
const wRun = (label, engine, seconds, claim, extra = {}) =>
  proof(engine, claim, { label, seconds, instance: 'gaia2079471', metric: WATERLOO_METRIC, ...extra });

export const SECTIONS = deepFreeze([
  { id: 'live', title: tx('Živi 3D preizkus · Gaia DR3', 'Live 3D run · Gaia DR3') },
  { id: 'pi3d', title: tx('Nabori π 3D · sintetično', 'π 3D sets · synthetic') },
  { id: 'waterloo', title: tx('Waterloo benchmark · Gaia DR1', 'Waterloo benchmark · Gaia DR1') },
  { id: 'replay', title: tx('Preverjeni posnetki · Gaia DR3', 'Verified replays · Gaia DR3') },
  { id: 'synthetic', title: tx('Sintetični stresni test', 'Synthetic stress test') }
]);

export const DATASETS = deepFreeze([
  {
    id: 'pi3d-s', section: 'pi3d', mode: 'live', stage: null,
    name: tx('Nabor π 3D S · 256 točk', 'π 3D Set S · 256 points'),
    note: tx('Sintetični 3D labirint iz števk π, ne podatki ESA Gaia.', 'Synthetic 3D maze from the digits of π, not ESA Gaia data.'),
    source: 'BD × AI Lab', points: 256, metric: 'euc3d', unit: null, runSeconds: 10,
    optimum: 25600,
    file: file('Pi-3D-S-256.tsp', {
      format: 'tsplib-euc3d', bytes: 4021,
      sha256Raw: 'fd417d478217cdef16305ee70b6c55cc037afbe7ec61f9c6089fe8879875fa1c'
    }),
    tour: null
  },
  {
    id: 'pi3d-m', section: 'pi3d', mode: 'live', stage: null,
    name: tx('Nabor π 3D M · 4.096 točk', 'π 3D Set M · 4,096 points'),
    note: tx('Sintetični 3D labirint iz števk π, ne podatki ESA Gaia.', 'Synthetic 3D maze from the digits of π, not ESA Gaia data.'),
    source: 'BD × AI Lab', points: 4096, metric: 'euc3d', unit: null, runSeconds: 30,
    optimum: 409600,
    file: file('Pi-3D-M-4096.tsp', {
      format: 'tsplib-euc3d', bytes: 73544,
      sha256Raw: '5fa44b2abe2cd2411f0b3e24b362d61d721a89e729b5b17abd8fe2410630c061'
    }),
    tour: null
  },
  {
    id: 'pi3d-l', section: 'pi3d', mode: 'live', stage: null,
    name: tx('Nabor π 3D L · 32.768 točk', 'π 3D Set L · 32,768 points'),
    note: tx('Sintetični 3D labirint iz števk π, ne podatki ESA Gaia.', 'Synthetic 3D maze from the digits of π, not ESA Gaia data.'),
    source: 'BD × AI Lab', points: 32768, metric: 'euc3d', unit: null, runSeconds: 60,
    optimum: 3276800,
    file: file('Pi-3D-L-32768.tsp', {
      format: 'tsplib-euc3d', bytes: 654095,
      sha256Raw: '9076524dd218082e180287a74c366a0871e2a400a699642f755cdf75de1b6f69'
    }),
    tour: null
  },
  {
    ...DR3, id: 'dr3-50k', section: 'live', mode: 'live', stage: 'S1',
    name: tx('Gaia DR3 · 50k', 'Gaia DR3 · 50k'),
    note: tx('Hiter živi preizkus v brskalniku.', 'Quick live run in the browser.'),
    points: 50_000, metric: 'raw-f64', unit: null, runSeconds: 20,
    file: file('gaia-dr3-50k.g3d.gz', {
      bytes: 1145093,
      sha256Gz: '5dbdb334013f38de44b165cdb29fc71b670b607ea7a1878aef674a8360ecd92c',
      sha256Raw: '4fdd274ba630c80f0401369286164849b1d9042a995da252d32f53c7c603effa'
    }),
    tour: null
  },
  {
    ...DR3, id: 'dr3-200k', section: 'live', mode: 'live', stage: 'S3',
    name: tx('Gaia DR3 · 200k', 'Gaia DR3 · 200k'),
    note: tx('Večji živi preizkus; priporočen namizni računalnik.', 'Larger live run; a desktop is recommended.'),
    points: 200_000, metric: 'raw-f64', unit: null, runSeconds: 60,
    file: file('gaia-dr3-200k.g3d.gz', {
      bytes: 4552064,
      sha256Gz: '3c8bfb3eacf21e277838bc50db23bd540ae56b036abbb17929bbbf3b59c15a95',
      sha256Raw: 'f89e665302cd1da15debb8f5cb1bba15664c2dabbbceb2a8697bef8fb8f550a3'
    }),
    tour: null
  },
  {
    id: 'gaia2079471', section: 'waterloo', mode: 'external', stage: null,
    name: tx('Waterloo gaia2079471', 'Waterloo gaia2079471'),
    note: tx(
      'Surovih datotek ne razdeljujemo. Prenesi jih z uradne strani in jih uvozi lokalno.',
      'We do not redistribute the raw files. Download them from the official page and import them locally.'
    ),
    source: 'University of Waterloo · Gaia DR1',
    sourceUrl: 'https://www.math.uwaterloo.ca/tsp/star/gaia1_data.html',
    licence: tx('Pogoji izvirne strani; brez razdeljevanja', 'Terms of the original site; not redistributed'),
    licenceUrl: null, credit: 'W. Cook, University of Waterloo; ESA/Gaia/DPAC',
    links: [
      { label: tx('Uradni podatki', 'Official data'), url: 'https://www.math.uwaterloo.ca/tsp/star/gaia1_data.html' },
      { label: tx('Uradna tura', 'Official tour'), url: 'https://www.math.uwaterloo.ca/tsp/star/gaia1_tour.html' }
    ],
    points: 2_079_471, metric: WATERLOO_METRIC, unit: '0.1 pc',
    sourceSha256: 'd9976f8e5a9bcacb6fb252ed0504d933f91a76f66c54ed0cdce127cb95f935e8',
    reference: { instance: 'gaia2079471', metric: WATERLOO_METRIC, length: 288_843_524, pcPerUnit: 0.1 },
    runs: [
      wRun(tx('R15 (4m 38s iz nič)', 'R15 (4m 38s from scratch)'), '8zTSP R15', 278, 'PASS', {
        length: 304_766_546,
        sha256: '100c800ee657d5acca41f5e59b42e4c6dfed848abb3338958bc2aa443ef23d62',
        receiptSha256: 'f12e82182189e4c4f436b0f48ce4d28bb6b53037d504b81bfe34558dd998d694'
      }),
      wRun(tx('R19 (8m 12s iz nič)', 'R19 (8m 12s from scratch)'), '8zTSP R19', 492, 'PASS', {
        length: 301_784_792,
        sha256: 'f4afce3d786d20068047496ec6664be4d3272584f25d503a8866cc63b2261f1e',
        receiptSha256: 'ba0c024aae1d7ceae7fdb6f6ee109c2746d22116957c47fc0110e77cf82bcc02'
      }),
      wRun(tx('R20 · 10 min', 'R20 · 10 min'), '8zTSP R20', 586, 'PASS', {
        length: 299_594_694,
        sha256: '439a56ba4f1759a8d6c5fea61d7b99aec57ee85d7c7243cf3926965a7841acd9',
        receiptSha256: '752edd4e09b845a59c94bf4f8e7140bcd64e75c0ac8be7373e540557d186f914'
      }),
      wRun(tx('R20 · 30 min', 'R20 · 30 min'), '8zTSP R20', 1786, 'PASS', {
        length: 297_860_529,
        sha256: '777faf841e4437f8c988d0f2c6ca90ef7078d51e059a007aa91c1d59a25f7855',
        receiptSha256: '752edd4e09b845a59c94bf4f8e7140bcd64e75c0ac8be7373e540557d186f914'
      }),
      wRun(tx('R20 · 60 min', 'R20 · 60 min'), '8zTSP R20', 3589, 'PASS', {
        length: 297_600_446,
        sha256: 'e922bcf9a16a767a3ce5f8dc16b935018588f19bd26451e1f724b684e886e1b8',
        receiptSha256: '752edd4e09b845a59c94bf4f8e7140bcd64e75c0ac8be7373e540557d186f914'
      }),
      wRun(tx('10 h (R20b · v teku)', '10 h (R20b · running)'), '8zTSP R20b (octant K=32 + GPX2)', 36000, null)
    ],
    curve: [
      [257, 304_766_546],
      [492, 301_784_792],
      [586, 299_594_694],
      [1786, 297_860_529],
      [3589, 297_600_446]
    ],
    file: null, tour: null
  },
  {
    ...DR3, id: 'dr3-5m', section: 'replay', mode: 'replay', stage: 'R15',
    name: tx('Gaia DR3 · 5M', 'Gaia DR3 · 5M'),
    note: tx(
      'Prikaz je decimiran (8.000 točk). Preverjena dolžina velja za polno 5M turo, ne za prikazano črto.',
      'The display is decimated (8,000 points). The verified length refers to the full 5M tour, not the line shown.'
    ),
    points: 5_000_000, metric: 'raw-f64', unit: null,
    file: file('gaia-dr3-5m-replay.g3d.gz', {
      bytes: 88625,
      sha256Gz: '62c5a3481de8f767104bfade6e2d68396ca5681caa09ff04ef7b04d3d47a9418',
      sha256Raw: '3b659be832e91e08745d2e54e2e84a562adccac1ce7302af80d343bde6e071da'
    }),
    tour: proof('8zTSP median_hier P=4', 'PASS', {
      length: 159_287_600.768,
      sha256: '3bf2e11a90b84c551f9a01ccf10355ad1f757fce37a4fb6f0217a14f9d4586d9',
      receiptSha256: null
    })
  },
  {
    ...DR3, id: 'dr3-20m', section: 'replay', mode: 'replay', stage: 'R15',
    name: tx('Gaia DR3 · 20M', 'Gaia DR3 · 20M'),
    note: tx(
      'Prikaz je decimiran (8.000 točk). Certificirana dolžina velja za polno 20M turo (205,05 MB RAM), ne za prikazano črto.',
      'The display is decimated (8,000 points). The certified length refers to the full 20M tour (205.05 MB RAM), not the line shown.'
    ),
    points: 20_000_000, metric: 'raw-f64', unit: null,
    file: file('gaia-dr3-20m-replay.g3d.gz', {
      bytes: 88800,
      sha256Gz: '686fb89c5f450dadd585a771e3d2b0e627da68ab5806f7d5c2efceb967715c6a',
      sha256Raw: '714a517905202d4d92fd7d2c3c80f0ff86871f719ec69b49b254e8f64000c878'
    }),
    tour: proof('8zTSP R15 (gaia3d_ooc)', 'PASS', {
      length: 383_684_598.021,
      sha256: 'fc8c219b3836e139cb0d08da21c535cda25d638b1d20a81063f39aa7e40ff95a',
      receiptSha256: '4f8926b19f1871183e08350434fbbb8a35d51bbf7d2275916a4b243a9159d49a'
    })
  },
  {
    id: 'synthetic-100m', section: 'synthetic', mode: 'info', stage: null,
    name: tx('Sintetični 100M', 'Synthetic 100M'),
    warning: tx(
      'SINTETIČNI STRESNI TEST (NI PRAVI KATALOG ZVEZD)',
      'SYNTHETIC STRESS TEST (NOT A REAL STAR CATALOGUE)'
    ),
    note: tx(
      '5× prostorsko zamaknjena kopija Gaia DR3 20M za stresni test pomnilnika (215,10 MB RAM). NI primerljivo z Waterloo star100m.',
      '5× spatially shifted copy of Gaia DR3 20M for memory stress testing (215.10 MB RAM). NOT comparable to Waterloo star100m.'
    ),
    source: 'BD × AI Lab (sintetični stresni test)', sourceUrl: null, licence: null, licenceUrl: null, credit: null,
    points: 100_000_000, metric: 'raw-f64', unit: null,
    file: null, tour: proof('8zTSP R9 (gaia3d_ooc stress)', null)
  }
]);

export const getDataset = (id) => DATASETS.find((d) => d.id === id) || null;
export const isHash = (v) => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v);
export const isLoadable = (d) => Boolean(d && d.file && isHash(d.file.sha256Raw));
export const kindOfEngine = (id) => (id === ENGINE_ID ? '3d' : '2d');
export const isStarValue = (v) => String(v).startsWith(PREFIX);

// PASS se pokaže samo z vsemi tremi dokazi.
export function certState(p) {
  if (!p || p.claim !== 'PASS') return 'none';
  return Number.isFinite(p.length) && isHash(p.sha256) && isHash(p.receiptSha256) ? 'pass' : 'claimed';
}

// Razlika do reference obstaja samo za isto instanco IN isto metriko.
export function gapToReference(run, ref) {
  if (!run || !ref || !Number.isFinite(run.length)) return null;
  if (run.instance !== ref.instance || run.metric !== ref.metric) return null;
  return (run.length - ref.length) / ref.length;
}
