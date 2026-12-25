#!/usr/bin/env node
'use strict';

/**
 * Deterministic Node.js Physics Invariant Unit Test Suite for 3D-WAVe (WH-32)
 * Verifies conservation of mass, momentum, and energy, ASME VIII-2 hull limits,
 * SUCTION-LOCK 0.003-0.14 W vs active hover & shear gating, honest 3.77x R4
 * torpedo drag tax, Reynolds/cavitation bounds, Simulators A/B/C/D, and NaN safety.
 */

const assert = require('assert');
const P = require('./wave-physics.js');

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log('  [PASS]', name);
  } catch (err) {
    failed++;
    console.error('  [FAIL]', name, '->', err.message);
  }
}

function assertAllFinite(obj, pathStr) {
  const path = pathStr || 'root';
  if (typeof obj === 'number') {
    assert(Number.isFinite(obj), `Non-finite number at ${path}: ${obj}`);
  } else if (Array.isArray(obj)) {
    obj.forEach((v, i) => assertAllFinite(v, `${path}[${i}]`));
  } else if (obj && typeof obj === 'object') {
    Object.keys(obj).forEach((k) => assertAllFinite(obj[k], `${path}.${k}`));
  }
}

console.log('=== 3D-WAVe Physics Invariants Deterministic Unit Tests (WH-32) ===');

test('1. Exact 12-model family with honest TRL 1-2 / MODEL_PASS != EXPERIMENT_PASS status', () => {
  assert.strictEqual(P.MODEL_SPECS.length, 12);
  P.MODEL_SPECS.forEach((m) => {
    assert.strictEqual(m.trl, 'TRL 1–2 / MODEL_PASS != EXPERIMENT_PASS');
    assert(m.D_m > 0 && m.dry_mass_kg > 0 && m.battery_kWh > 0 && m.hotel_W > 0, `Invalid spec for ${m.id}`);
  });
  const wv56 = P.getModelSpec('wv56');
  assert(wv56.dry_mass_kg >= 36 && wv56.dry_mass_kg <= 43, 'WV56 dry mass must match audited 36-43 kg ceiling');
  assert(wv56.flooded_water_kg >= 45 && wv56.flooded_water_kg <= 49, 'WV56 flooded plenum water must be tracked separately (~47 kg)');
});

test('2. Honest R4 sphere-vs-torpedo equal-volume transit drag tax (~3.77x)', () => {
  assert(P.SPHERE_TORPEDO_DRAG_TAX >= 3.75 && P.SPHERE_TORPEDO_DRAG_TAX <= 3.79,
    `Expected ~3.77x tax, got ${P.SPHERE_TORPEDO_DRAG_TAX.toFixed(4)}x`);
  const straight = P.compareMission('wv56', 'wv120', {
    depth_m: 30, current_mps: 0.2, transit_km: 20, speed_mps: 1.5, station_h: 0, use_suction_lock: true
  });
  assert(straight.modelA.drag_tax_vs_torpedo >= 3.75 && straight.modelA.drag_tax_vs_torpedo <= 3.79);
  assert(straight.modelA.E_transit_Wh > straight.torpedoRef.E_transit_Wh * 2.0,
    'Sphere must honestly pay large transit energy penalty vs torpedo AUV');
  assert.strictEqual(straight.verdict, 'TORPEDO_R4_WINS_TRANSIT');
});

test('3. 1D BEMT momentum conservation & exact -29.29% static straight-duct limit', () => {
  // Static bollard pull (Va = 0, sigma_d = 1)
  const bollard = P.computeLiftRingBEMT({
    thrust_N: 100, v_inflow_mps: 0, rho: P.CONSTANTS.RHO_SW,
    ring_d_m: 0.12, n_active: 3, sigma_d: 1.0,
    eta_blade: 0.76, eta_duct: 0.72, eta_el: 0.85, couette_base_W: 20, depth_m: 20, is_water: true
  });
  const expectedRatio = 1.0 / Math.SQRT2;
  assert(Math.abs(bollard.duct_vs_open_ratio - expectedRatio) < 1e-9,
    `Static duct/open ratio must be 1/sqrt(2), got ${bollard.duct_vs_open_ratio}`);
  assert(Math.abs(bollard.mass_flow_kg_s * (bollard.v_exit_mps - bollard.v_inflow_mps) - 100) < 1e-9,
    'Momentum conservation mdot*(Ve - Va) == T violated');

  // Sweep forward speeds & thrusts: 0 conservation violations
  for (const T of [0, 5, 50, 250, 2000]) {
    for (const Va of [0, 0.5, 1.5, 3.0, 10.0]) {
      const r = P.computeLiftRingBEMT({
        thrust_N: T, v_inflow_mps: Va, rho: P.CONSTANTS.RHO_SW,
        ring_d_m: 0.12, n_active: 3, sigma_d: 1.0,
        eta_blade: 0.76, eta_duct: 0.72, eta_el: 0.85, couette_base_W: 28, depth_m: 20, is_water: true
      });
      assertAllFinite(r, `bemt(${T},${Va})`);
      assert(r.v_exit_mps >= r.v_inflow_mps - 1e-12, 'Ve must be >= Va');
      assert(Math.abs(r.mass_flow_kg_s * (r.v_exit_mps - r.v_inflow_mps) - T) < 1e-7, 'Momentum error');
      assert(r.eta_froude >= 0 && r.eta_froude <= 1.0 + 1e-12, `Froude eff out of [0,1]: ${r.eta_froude}`);
      assert(r.P_id_duct_W >= r.P_useful_W - 1e-9, 'Ideal power cannot be less than useful power T*Va');
      assert(r.P_el_prop_W >= r.P_id_duct_W - 1e-9, 'Electrical power cannot be less than ideal jet power');
      if (T === 0) {
        assert.strictEqual(r.P_el_prop_W, 0);
        assert.strictEqual(r.P_couette_W, 0);
      }
    }
  }
});

test('4. ASME VIII-2 / Rankine-Merchant pressure hull monotonicity & collapse bounds', () => {
  const wv56 = P.getModelSpec('wv56');
  const h0 = P.computePressureHullASME(wv56, 0);
  const h20 = P.computePressureHullASME(wv56, 20);
  const h300 = P.computePressureHullASME(wv56, 300);
  const h600 = P.computePressureHullASME(wv56, 600);
  const h2000 = P.computePressureHullASME(wv56, 2000);
  [h0, h20, h300, h600, h2000].forEach((r) => assertAllFinite(r, 'hull'));
  assert(h0.sf_hull > h20.sf_hull && h20.sf_hull > h300.sf_hull && h300.sf_hull > h600.sf_hull && h600.sf_hull > h2000.sf_hull,
    'Hull SF must decrease strictly monotonically with depth');
  assert(h300.p_collapse_bar < Math.min(h300.p_yield_bar, h300.p_buckling_knock_bar),
    'Rankine-Merchant collapse pressure must be strictly below min(Py, K*Pcr)');
  assert(h300.sf_hull >= 2.0 && h300.status === 'PASS_MODEL_TARGET', `WV56 at 300 m should pass target SF, got ${h300.sf_hull}`);
  assert.strictEqual(h2000.status, 'COLLAPSE_RISK', 'WV56 at 2000 m must flag COLLAPSE_RISK');

  // Aerial craft must cleanly report AERIAL_ENVELOPE (applicable=false)
  const av90 = P.computePressureHullASME(P.getModelSpec('av90'), 50);
  assert.strictEqual(av90.applicable, false);
  assert.strictEqual(av90.status, 'AERIAL_ENVELOPE');
});

test('5. SUCTION-LOCK 0.003-0.14 W avg re-prime vs active hover & shear slip gating', () => {
  const waterIds = ['wv15', 'wv30', 'wv56', 'wv120', 'wv163'];
  waterIds.forEach((id) => {
    const spec = P.getModelSpec(id);
    const sl = P.computeSuctionLock(spec, 20, 0.85, 300);
    assert.strictEqual(sl.passive_closed_valve_W, 0.0, 'Passive closed-valve hold must be 0 W');
    assert(sl.avg_reprime_W >= 0.003 && sl.avg_reprime_W <= 0.141,
      `${id} avg_reprime_W=${sl.avg_reprime_W} outside [0.003, 0.14] W`);
  });

  // Match canonical 20 m derated working targets (9-11 t/m^2 normal, 3.5-4.5 t/m^2 shear) on WV 120
  const sl120 = P.computeSuctionLock(P.getModelSpec('wv120'), 20, 0.85, 300);
  assert(sl120.normal_tm2 >= 9.0 && sl120.normal_tm2 <= 11.0, `Expected 9-11 t/m^2 normal, got ${sl120.normal_tm2}`);
  assert(sl120.shear_tm2 >= 3.5 && sl120.shear_tm2 <= 4.5, `Expected 3.5-4.5 t/m^2 shear, got ${sl120.shear_tm2}`);
  assert.strictEqual(sl120.can_hold, true);
  assert(sl120.savings_pct > 99.9, 'SUCTION-LOCK savings vs 300 W active hover should exceed 99.9%');

  // Extreme current must fail shear capacity honestly and fall back to active propulsion
  const slip = P.evaluateMission('wv56', {
    depth_m: 1, current_mps: 6.0, transit_km: 1, speed_mps: 1.2, station_h: 2, use_suction_lock: true
  });
  assert.strictEqual(slip.suction.can_hold, false, 'Extreme current must exceed WV56 shear capacity');
  assert.strictEqual(slip.suction_engaged, false);
  assert.strictEqual(slip.P_station_prop_W, slip.P_station_active_prop_W, 'Must fall back to active thrust on slip');
});

test('6. Inspection mission: SUCTION-LOCK overcomes 3.77x transit tax with finite break-even time', () => {
  const insp = P.compareMission('wv56', 'wv120', {
    depth_m: 20, current_mps: 1.0, transit_km: 1.5, speed_mps: 1.3, station_h: 8.0, use_suction_lock: true
  });
  assertAllFinite(insp, 'inspection');
  assert.strictEqual(insp.modelA.suction_engaged, true);
  assert(insp.modelA.E_suction_saved_Wh > 1000, 'Expected >1000 Wh saved via SUCTION-LOCK over 8 h in 1.0 m/s current');
  assert(insp.breakeven_station_h_A_vs_torpedo > 0 && insp.breakeven_station_h_A_vs_torpedo < 8.0,
    `Expected break-even < 8 h, got ${insp.breakeven_station_h_A_vs_torpedo}`);
  assert.strictEqual(insp.verdict, 'WAVe_A_WINS_VIA_SUCTION_LOCK');

  // Turning SUCTION-LOCK OFF must strictly increase mission energy
  const inspOff = P.evaluateMission('wv56', {
    depth_m: 20, current_mps: 1.0, transit_km: 1.5, speed_mps: 1.3, station_h: 8.0, use_suction_lock: false
  });
  assert(inspOff.E_total_Wh > insp.modelA.E_total_Wh, 'Disabling SUCTION-LOCK must increase total mission energy');
});

test('7. Cavitation number increases with depth and flags shallow high-speed risk', () => {
  const shallowDash = P.computeLiftRingBEMT({
    thrust_N: 1200, v_inflow_mps: 2.8, rho: P.CONSTANTS.RHO_SW,
    ring_d_m: 0.12, n_active: 2, sigma_d: 1.0,
    eta_blade: 0.76, eta_duct: 0.72, eta_el: 0.85, couette_base_W: 28, depth_m: 0.5, is_water: true
  });
  const deepDash = P.computeLiftRingBEMT({
    thrust_N: 1200, v_inflow_mps: 2.8, rho: P.CONSTANTS.RHO_SW,
    ring_d_m: 0.12, n_active: 2, sigma_d: 1.0,
    eta_blade: 0.76, eta_duct: 0.72, eta_el: 0.85, couette_base_W: 28, depth_m: 150.0, is_water: true
  });
  assert(deepDash.sigma_cav > shallowDash.sigma_cav * 10, 'Cavitation margin must rise sharply with depth');
  assert.strictEqual(shallowDash.cav_status, 'CAVITATION_RISK');
  assert.strictEqual(deepDash.cav_status, 'CAVITATION_FREE_MODEL');
});

test('8. Simulators A/B/C/D numerical fixes & energy conservation bounds', () => {
  // Sim A: exact 10.68 kW at N=162 (idx=5) and 3.0 kt
  const a162 = P.simCrystal163(5, 3.0);
  assert(Math.abs(a162.pKw - 10.68) < 1e-9, `Expected 10.68 kW @ 3.0 kt, got ${a162.pKw}`);
  const aFast = P.simCrystal163(5, 4.5);
  assert(aFast.pKw > a162.pKw && aFast.hrs < a162.hrs);

  // Sim B: helium D^3 vs D^2 never negative weight or >92% share
  for (let d = 0.30; d <= 3.40; d += 0.31) {
    const b1 = P.simHeliumScaling(d, true);
    const b2 = P.simHeliumScaling(d, false);
    assertAllFinite(b1, 'simB1');
    assertAllFinite(b2, 'simB2');
    assert(b1.he_share_pct <= 92.001 && b1.net_weight_N >= 0 && b1.hover_W > 0);
    assert(b2.he_share_pct <= 92.001 && b2.net_weight_N >= 0 && b2.hover_W > 0);
  }

  // Sim C: 24h average strictly depends on sun angle AND never exceeds 0.5 * instantaneous peak!
  const cLow = P.simSkyLens24h(12, 0.20, 25);
  const cMid = P.simSkyLens24h(50, 0.20, 25);
  const cHi  = P.simSkyLens24h(80, 0.20, 25);
  assert(cLow.avg24_kW < cMid.avg24_kW && cMid.avg24_kW < cHi.avg24_kW,
    'Sim C 24h average must respond monotonically to sun elevation');
  [cLow, cMid, cHi].forEach((c) => {
    assert(c.avg24_kW <= 0.5 * c.pNow_kW, `Energy conservation violated: avg24 (${c.avg24_kW}) > 0.5 * pNow (${c.pNow_kW})`);
  });

  // Sim D: Rayleigh diffraction & winter deficit without hidden sin clamping
  const dVis = P.simStratoEye(3.0, 60, 18, 0.55, true);
  const dIR10 = P.simStratoEye(3.0, 60, 18, 10.0, true);
  const dIR25 = P.simStratoEye(3.0, 60, 18, 25.0, true);
  const dWin = P.simStratoEye(3.0, 15, 18, 10.0, true);
  assert(Math.abs(dVis.rayleigh_arcsec - 0.163) < 0.01);
  assert(Math.abs(dIR10.rayleigh_arcsec - 2.96) < 0.02);
  assert(Math.abs(dIR25.rayleigh_arcsec - 7.40) < 0.02);
  assert(dWin.netDay_kWh < -200, 'Winter 15 deg sun must honestly show severe energy deficit');
});

test('9. All 12 models evaluate cleanly with zero NaN/Infinity under normal & adversarial inputs', () => {
  P.MODEL_SPECS.forEach((m) => {
    const ok = P.evaluateMission(m.id, { depth_m: 20, current_mps: 0.8, transit_km: 2, speed_mps: m.v_cruise_mps, station_h: 4 });
    assertAllFinite(ok, `eval(${m.id})`);
  });

  // Adversarial NaN / Infinity / negative / string inputs
  const evil = P.compareMission('NON_EXISTENT', 'av180', {
    depth_m: NaN, current_mps: -50, transit_km: Infinity, speed_mps: 'bad', station_h: -10
  });
  assertAllFinite(evil, 'evil_compare');
  assertAllFinite(P.simCrystal163(NaN, -5), 'evil_simA');
  assertAllFinite(P.simHeliumScaling(undefined, true), 'evil_simB');
  assertAllFinite(P.simSkyLens24h(NaN, Infinity, -100), 'evil_simC');
  assertAllFinite(P.simStratoEye(-5, NaN, Infinity, 0, false), 'evil_simD');
});

test('10. Bit-for-bit determinism & Markdown export integrity (SL + EN)', () => {
  const m = { depth_m: 25, current_mps: 0.9, transit_km: 2.5, speed_mps: 1.4, station_h: 6, use_suction_lock: true };
  const run1 = JSON.stringify(P.compareMission('wv56', 'wv163', m));
  const run2 = JSON.stringify(P.compareMission('wv56', 'wv163', m));
  assert.strictEqual(run1, run2, 'Physics kernel must be 100% bit-for-bit deterministic');

  const comp = JSON.parse(run1);
  const mdSL = P.formatComparisonMarkdown(comp, 'sl');
  const mdEN = P.formatComparisonMarkdown(comp, 'en');
  assert(mdSL.includes('TRL 1–2 / MODEL_PASS != EXPERIMENT_PASS'));
  assert(mdEN.includes('TRL 1–2 / MODEL_PASS != EXPERIMENT_PASS'));
  assert(mdSL.includes('3D-WV 56') && mdEN.includes('R4 Torpedo AUV'));
});

console.log(`\nRESULT: ${passed} PASS, ${failed} FAIL`);
if (failed > 0) process.exit(1);
