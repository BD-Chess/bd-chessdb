/**
 * 3D-WAVe Deterministic Coupled First-Order Physics Kernel (R4+ / WH-32)
 * - 1D BEMT + Straight-Duct Momentum Theory (LIFT-RING CR)
 * - Hydrostatic + ASME VIII-2 / Rankine-Merchant Spherical External Pressure Hull
 * - SUCTION-LOCK Passive vs. Re-Prime Duty Cycle (0.003–0.14 W vs. ~300 W active hover)
 * - Honest R4 Public SOTA Torpedo AUV Baseline (3.77x equal-volume sphere drag penalty)
 * - Reynolds, Cavitation Inception, Buoyancy & Simulators A/B/C/D (12-Model Family)
 *
 * EPISTEMIC STATUS: TRL 1–2 / MODEL_PASS != EXPERIMENT_PASS (Pre-Bench Targets Only)
 * Zero external dependencies. UMD export for Browser (window.WAVePhysics) & Node.js.
 */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.WAVePhysics = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var TRL_STATUS = 'TRL 1–2 / MODEL_PASS != EXPERIMENT_PASS';

  var CONSTANTS = Object.freeze({
    RHO_SW: 1025.0,        // Seawater density @ 15 C [kg/m^3]
    MU_SW: 1.22e-3,        // Seawater dynamic viscosity @ 15 C [Pa*s]
    P_VAP_SW: 1705.0,      // Water vapor pressure @ 15 C [Pa]
    RHO_AIR: 1.225,        // ISA sea-level air density [kg/m^3]
    MU_AIR: 1.81e-5,       // ISA sea-level air viscosity [Pa*s]
    RHO_HE: 0.1664,        // Helium density @ 1 atm, 15 C [kg/m^3]
    RHO_STRATO: 0.0757,    // ISA 21 km stratosphere air density [kg/m^3]
    MU_STRATO: 1.42e-5,    // ISA 21 km air viscosity [Pa*s]
    P_ATM: 101325.0,       // Standard atmospheric pressure [Pa]
    G: 9.80665,            // Standard gravity [m/s^2]
    KNOT_TO_MPS: 0.514444, // Exact international knot [m/s]
    SPHERE_CD_A: 0.42,     // Flushed S-VEKA sphere frontal C_D (sub/trans-critical hull)
    TORPEDO_CD_V: 0.1347,  // Outfitted torpedo AUV volumetric C_D,V (L/D=7, fins+sensors)
    TORPEDO_ETA_PROP: 0.68,// Reference torpedo stern propeller total efficiency
    CAVITATION_INCEPTION_SIGMA: 0.50,
    CAVITATION_CAUTION_SIGMA: 1.00,
    SUCTION_MU_WET: 0.40,  // Conservative wet steel/painted shear friction coeff (SF>=3 target)
    SUCTION_SF: 3.0
  });

  // Exact sphere volumetric drag coefficient: C_D,V = C_D,A * (pi/4) / (pi/6)^(2/3)
  var SPHERE_CD_V = CONSTANTS.SPHERE_CD_A * (Math.PI / 4.0) / Math.pow(Math.PI / 6.0, 2.0 / 3.0);
  // Honest R4 sphere-to-torpedo equal-volume transit drag tax (~3.77x)
  var SPHERE_TORPEDO_DRAG_TAX = SPHERE_CD_V / CONSTANTS.TORPEDO_CD_V;

  // Material library for ASME VIII-2 / Rankine-Merchant spherical shell collapse check
  var HULL_MATERIALS = Object.freeze({
    'Ti-6Al-4V':  { name: 'Ti-6Al-4V Gr.5', E_MPa: 114000, nu: 0.34, sigma_y_MPa: 880,  k_imp: 0.28, rho: 4430, sf_req: 2.0 },
    'Al-7075':    { name: 'Al 7075-T6',     E_MPa: 71700,  nu: 0.33, sigma_y_MPa: 503,  k_imp: 0.28, rho: 2810, sf_req: 2.0 },
    'CFRP-QI':    { name: 'CFRP Quasi-Iso', E_MPa: 65000,  nu: 0.30, sigma_y_MPa: 550,  k_imp: 0.24, rho: 1580, sf_req: 2.5 },
    'Boro-PVHO1': { name: 'Borosilicate PVHO-1 Target', E_MPa: 64000, nu: 0.20, sigma_y_MPa: 280, k_imp: 0.25, rho: 2230, sf_req: 3.0 },
    'Film-He':    { name: 'BoPET / TPU Envelope (Aerial)', E_MPa: 3200, nu: 0.38, sigma_y_MPa: 55, k_imp: 0.20, rho: 1380, sf_req: 1.5 }
  });

  /**
   * Strict finite number guard — prevents NaN / Infinity propagation on all inputs.
   */
  function clampFinite(val, min, max, fallback) {
    var n = typeof val === 'number' ? val : parseFloat(val);
    if (!Number.isFinite(n)) n = fallback;
    if (n < min) return min;
    if (n > max) return max;
    return n;
  }

  /**
   * Canonical 12-Model Engineering Parameter Set (reconciled with Technical Audit T0–T4 & R4+ verifier).
   */
  var MODEL_SPECS = [
    {
      id: 'wv15', code: '3D-WV 15', name_sl: 'Pocket Eye', name_en: 'Pocket Eye',
      medium: 'water', track: 'A', trl: TRL_STATUS,
      D_m: 0.15, H_m: 0.15, core_Do_m: 0.112, core_t_m: 0.0028, hull_mat: 'Al-7075',
      depth_target_m: 50, dry_mass_kg: 0.78, core_displ_L: 0.74, flooded_water_kg: 0.95,
      battery_kWh: 0.045, hotel_W: 4.0,
      n_rings_total: 11, n_rings_active: 3, ring_d_m: 0.032,
      eta_blade: 0.70, eta_duct: 0.68, eta_el: 0.80, couette_base_W: 1.8,
      cd_frontal: 0.44, v_cruise_mps: 0.60, v_max_mps: 1.20,
      has_suction: true, suction_stage: 1, pad_area_m2: 0.0028,
      suction_struct_cap_kPa: 37.0, suction_reprime_W: 8.0, suction_duty_s: 0.25, suction_cycle_s: 600.0
    },
    {
      id: 'wv30', code: '3D-WV 30', name_sl: 'Scout / Demo-0', name_en: 'Scout / Demo-0',
      medium: 'water', track: 'A', trl: TRL_STATUS,
      D_m: 0.30, H_m: 0.30, core_Do_m: 0.228, core_t_m: 0.0040, hull_mat: 'Al-7075',
      depth_target_m: 150, dry_mass_kg: 7.52, core_displ_L: 6.21, flooded_water_kg: 7.40,
      battery_kWh: 0.35, hotel_W: 12.0,
      n_rings_total: 11, n_rings_active: 3, ring_d_m: 0.060,
      eta_blade: 0.73, eta_duct: 0.70, eta_el: 0.83, couette_base_W: 8.0,
      cd_frontal: 0.43, v_cruise_mps: 0.80, v_max_mps: 1.60,
      has_suction: true, suction_stage: 1, pad_area_m2: 0.0050,
      suction_struct_cap_kPa: 37.0, suction_reprime_W: 12.0, suction_duty_s: 0.30, suction_cycle_s: 450.0
    },
    {
      id: 'wv56', code: '3D-WV 56 ★', name_sl: 'Explorer / XR Avatar / Zibelka', name_en: 'Explorer / XR Avatar / Soft Cradle',
      medium: 'water', track: 'A', trl: TRL_STATUS,
      // Audited T0–T4 geometry: outer Ø 560 mm, sealed dry core Ø 424 mm (39.91 L), dry mass ~36-43 kg open BOM
      D_m: 0.56, H_m: 0.56, core_Do_m: 0.424, core_t_m: 0.0055, hull_mat: 'Ti-6Al-4V',
      depth_target_m: 300, dry_mass_kg: 39.5, core_displ_L: 39.91, flooded_water_kg: 47.0,
      battery_kWh: 3.20, hotel_W: 35.0,
      n_rings_total: 11, n_rings_active: 3, ring_d_m: 0.120,
      eta_blade: 0.76, eta_duct: 0.72, eta_el: 0.85, couette_base_W: 28.0,
      cd_frontal: 0.42, v_cruise_mps: 1.50, v_max_mps: 2.40,
      has_suction: true, suction_stage: 2, pad_area_m2: 0.0113,
      suction_struct_cap_kPa: 320.0, suction_reprime_W: 24.0, suction_duty_s: 0.45, suction_cycle_s: 300.0
    },
    {
      id: 'wv120', code: '3D-WV 120', name_sl: 'Titan-Limpet Salvage', name_en: 'Titan-Limpet Salvage',
      medium: 'water', track: 'A/B', trl: TRL_STATUS,
      D_m: 1.20, H_m: 1.20, core_Do_m: 0.94, core_t_m: 0.0125, hull_mat: 'Ti-6Al-4V',
      depth_target_m: 500, dry_mass_kg: 420.0, core_displ_L: 434.9, flooded_water_kg: 455.0,
      battery_kWh: 18.0, hotel_W: 85.0,
      n_rings_total: 11, n_rings_active: 3, ring_d_m: 0.240,
      eta_blade: 0.78, eta_duct: 0.74, eta_el: 0.86, couette_base_W: 65.0,
      cd_frontal: 0.42, v_cruise_mps: 1.50, v_max_mps: 2.50,
      has_suction: true, suction_stage: 2, pad_area_m2: 0.385,
      suction_struct_cap_kPa: 900.0, suction_reprime_W: 70.0, suction_duty_s: 0.60, suction_cycle_s: 300.0
    },
    {
      id: 'wv163', code: '3D-WV 163', name_sl: 'Crystal-162 Exoskin', name_en: 'Crystal-162 Exoskin',
      medium: 'water', track: 'C', trl: TRL_STATUS,
      D_m: 2.50, H_m: 2.50, core_Do_m: 2.10, core_t_m: 0.048, hull_mat: 'Boro-PVHO1',
      depth_target_m: 500, dry_mass_kg: 5800.0, core_displ_L: 4849.0, flooded_water_kg: 3350.0,
      battery_kWh: 80.0, hotel_W: 550.0,
      n_rings_total: 12, n_rings_active: 4, ring_d_m: 0.420,
      eta_blade: 0.79, eta_duct: 0.75, eta_el: 0.87, couette_base_W: 190.0,
      cd_frontal: 0.42, v_cruise_mps: 1.543, v_max_mps: 2.80,
      has_suction: true, suction_stage: 2, pad_area_m2: 0.50,
      suction_struct_cap_kPa: 900.0, suction_reprime_W: 65.0, suction_duty_s: 0.55, suction_cycle_s: 300.0
    },
    {
      id: 'av90', code: '3D-AV 90', name_sl: 'Room Mini-Zepp', name_en: 'Room Mini-Zepp',
      medium: 'air', track: 'B', trl: TRL_STATUS,
      D_m: 0.95, H_m: 0.95, core_Do_m: 0.95, core_t_m: 0.0001, hull_mat: 'Film-He',
      depth_target_m: 0, dry_mass_kg: 0.455, he_vol_m3: 0.449,
      battery_kWh: 0.018, hotel_W: 2.2,
      n_rings_total: 6, n_rings_active: 2, ring_d_m: 0.10,
      eta_blade: 0.68, eta_duct: 0.70, eta_el: 0.80, couette_base_W: 0.5,
      cd_frontal: 0.45, v_cruise_mps: 1.20, v_max_mps: 2.50,
      has_suction: true, suction_stage: 'air', pad_area_m2: 0.0020,
      suction_struct_cap_kPa: 25.0, suction_reprime_W: 3.0, suction_duty_s: 0.50, suction_cycle_s: 300.0
    },
    {
      id: 'av180', code: '3D-AV 180', name_sl: 'Aero-Rescue Lens', name_en: 'Aero-Rescue Lens',
      medium: 'air', track: 'C', trl: TRL_STATUS,
      D_m: 1.80, H_m: 0.65, core_Do_m: 1.80, core_t_m: 0.003, hull_mat: 'CFRP-QI',
      depth_target_m: 0, dry_mass_kg: 220.0, he_vol_m3: 0.0,
      battery_kWh: 80.0, hotel_W: 450.0,
      n_rings_total: 6, n_rings_active: 4, ring_d_m: 0.35,
      eta_blade: 0.76, eta_duct: 0.74, eta_el: 0.88, couette_base_W: 12.0,
      cd_frontal: 0.22, v_cruise_mps: 55.0, v_max_mps: 70.0,
      has_suction: false, suction_stage: 'none', pad_area_m2: 0.0,
      suction_struct_cap_kPa: 0.0, suction_reprime_W: 0.0, suction_duty_s: 0.0, suction_cycle_s: 300.0
    },
    {
      id: 'av320', code: '3D-AV 320', name_sl: 'Silent Event Orb', name_en: 'Silent Event Orb',
      medium: 'air', track: 'B', trl: TRL_STATUS,
      D_m: 3.20, H_m: 3.20, core_Do_m: 3.20, core_t_m: 0.0002, hull_mat: 'Film-He',
      depth_target_m: 0, dry_mass_kg: 16.48, he_vol_m3: 17.16,
      battery_kWh: 0.55, hotel_W: 18.0,
      n_rings_total: 12, n_rings_active: 4, ring_d_m: 0.22,
      eta_blade: 0.72, eta_duct: 0.72, eta_el: 0.84, couette_base_W: 2.0,
      cd_frontal: 0.44, v_cruise_mps: 2.00, v_max_mps: 4.50,
      has_suction: true, suction_stage: 'air', pad_area_m2: 0.14,
      suction_struct_cap_kPa: 28.0, suction_reprime_W: 15.0, suction_duty_s: 0.80, suction_cycle_s: 300.0
    },
    {
      id: 'av28m', code: '3D-AV 28M', name_sl: 'Sky-Lens & Solar-Kite', name_en: 'Sky-Lens & Solar-Kite',
      medium: 'air', track: 'B', trl: TRL_STATUS,
      D_m: 28.0, H_m: 12.0, core_Do_m: 28.0, core_t_m: 0.0004, hull_mat: 'Film-He',
      depth_target_m: 0, dry_mass_kg: 2645.0, he_vol_m3: 4926.0,
      battery_kWh: 120.0, hotel_W: 4200.0,
      n_rings_total: 12, n_rings_active: 6, ring_d_m: 1.40,
      eta_blade: 0.78, eta_duct: 0.75, eta_el: 0.88, couette_base_W: 85.0,
      cd_frontal: 0.14, v_cruise_mps: 7.08, v_max_mps: 15.0,
      has_suction: true, suction_stage: 'air', pad_area_m2: 1.60,
      suction_struct_cap_kPa: 28.3, suction_reprime_W: 45.0, suction_duty_s: 0.80, suction_cycle_s: 300.0
    },
    {
      id: 'avStrato', code: '3D-AV Strato-Eye ★', name_sl: 'Stratosferska IR opazovalnica', name_en: 'Stratospheric IR Observatory',
      medium: 'air', track: 'C', trl: TRL_STATUS,
      D_m: 56.0, H_m: 22.0, core_Do_m: 56.0, core_t_m: 0.0005, hull_mat: 'Film-He',
      depth_target_m: 0, dry_mass_kg: 1850.0, he_vol_m3: 36120.0, is_strato: true,
      battery_kWh: 260.0, hotel_W: 12000.0,
      n_rings_total: 8, n_rings_active: 4, ring_d_m: 2.20,
      eta_blade: 0.78, eta_duct: 0.74, eta_el: 0.88, couette_base_W: 40.0,
      cd_frontal: 0.14, v_cruise_mps: 8.0, v_max_mps: 18.0,
      has_suction: false, suction_stage: 'none', pad_area_m2: 0.0,
      suction_struct_cap_kPa: 0.0, suction_reprime_W: 0.0, suction_duty_s: 0.0, suction_cycle_s: 300.0
    },
    {
      id: 'wavMatr', code: '3D-WAVe Matrjoška', name_sl: 'Simbiotska nosilka 28M / 38M', name_en: 'Symbiotic Carrier 28M / 38M',
      medium: 'dual', track: 'B/C', trl: TRL_STATUS,
      D_m: 28.0, H_m: 12.0, core_Do_m: 0.94, core_t_m: 0.0125, hull_mat: 'Ti-6Al-4V',
      depth_target_m: 500, dry_mass_kg: 3065.0, he_vol_m3: 4926.0, core_displ_L: 434.9, flooded_water_kg: 455.0,
      battery_kWh: 138.0, hotel_W: 4285.0,
      n_rings_total: 12, n_rings_active: 6, ring_d_m: 1.40,
      eta_blade: 0.78, eta_duct: 0.75, eta_el: 0.88, couette_base_W: 85.0,
      cd_frontal: 0.14, v_cruise_mps: 7.08, v_max_mps: 14.0,
      has_suction: true, suction_stage: 2, pad_area_m2: 0.385,
      suction_struct_cap_kPa: 900.0, suction_reprime_W: 70.0, suction_duty_s: 0.60, suction_cycle_s: 300.0
    },
    {
      id: 'wavProteus', code: '3D-WAVe Proteus', name_sl: 'Fazna amfibija DGTE (H₂O / NH₃)', name_en: 'DGTE Phase Amphibian (H₂O / NH₃)',
      medium: 'dual', track: 'C', trl: TRL_STATUS,
      D_m: 1.80, H_m: 1.80, core_Do_m: 1.50, core_t_m: 0.020, hull_mat: 'Ti-6Al-4V',
      depth_target_m: 500, dry_mass_kg: 1400.0, core_displ_L: 1767.0, flooded_water_kg: 1250.0,
      battery_kWh: 260.0, hotel_W: 120.0,
      n_rings_total: 11, n_rings_active: 3, ring_d_m: 0.320,
      eta_blade: 0.77, eta_duct: 0.73, eta_el: 0.86, couette_base_W: 95.0,
      cd_frontal: 0.43, v_cruise_mps: 1.50, v_max_mps: 2.60,
      has_suction: true, suction_stage: 2, pad_area_m2: 0.25,
      suction_struct_cap_kPa: 900.0, suction_reprime_W: 55.0, suction_duty_s: 0.55, suction_cycle_s: 300.0
    }
  ];

  function getModelSpec(id) {
    for (var i = 0; i < MODEL_SPECS.length; i++) {
      if (MODEL_SPECS[i].id === id || MODEL_SPECS[i].code === id) return MODEL_SPECS[i];
    }
    return MODEL_SPECS[2]; // default 3D-WV 56
  }

  function computeGeometry(spec) {
    var a = spec.D_m / 2.0;
    var c = (spec.H_m || spec.D_m) / 2.0;
    var isLens = Math.abs(a - c) > 1e-4;
    var volume_m3 = (4.0 / 3.0) * Math.PI * a * a * c;
    var frontal_area_m2 = isLens ? (Math.PI * a * c) : (Math.PI * a * a);
    var plan_area_m2 = Math.PI * a * a;
    return {
      isLens: isLens,
      volume_m3: volume_m3,
      frontal_area_m2: frontal_area_m2,
      plan_area_m2: plan_area_m2
    };
  }

  /**
   * 1. ASME VIII-2 / Rankine-Merchant External Pressure Spherical Hull Calculator
   */
  function computePressureHullASME(spec, depth_m) {
    var h = clampFinite(depth_m, 0.0, 2000.0, 20.0);
    if (spec.medium === 'air') {
      return {
        applicable: false,
        depth_m: 0,
        p_abs_bar: spec.is_strato ? 0.055 : 1.01325,
        delta_p_bar: 0,
        sigma_lame_MPa: 0,
        p_yield_bar: 0,
        p_buckling_knock_bar: 0,
        p_collapse_bar: 0,
        sf_hull: null,
        sf_required: null,
        material: HULL_MATERIALS[spec.hull_mat] ? HULL_MATERIALS[spec.hull_mat].name : spec.hull_mat,
        status: 'AERIAL_ENVELOPE'
      };
    }

    var mat = HULL_MATERIALS[spec.hull_mat] || HULL_MATERIALS['Ti-6Al-4V'];
    var Ro = clampFinite(spec.core_Do_m, 0.05, 5.0, 0.424) / 2.0;
    var t = clampFinite(spec.core_t_m, 0.001, Ro * 0.45, 0.0055);
    var Ri = Ro - t;
    var Rm = (Ro + Ri) / 2.0;

    var p_abs_Pa = CONSTANTS.P_ATM + CONSTANTS.RHO_SW * CONSTANTS.G * h;
    var delta_p_Pa = CONSTANTS.RHO_SW * CONSTANTS.G * h;
    var delta_p_MPa = delta_p_Pa / 1e6;

    // Thick-wall Lamé peak inner compressive stress
    var vol_ratio = 1.0 - Math.pow(Ri / Ro, 3.0);
    var sigma_lame_MPa = delta_p_MPa * 1.5 / vol_ratio;

    // Yield collapse pressure (von Mises / Lamé inner yield)
    var p_yield_MPa = (2.0 / 3.0) * mat.sigma_y_MPa * vol_ratio;

    // Zoelly classical elastic buckling pressure with ASME VIII-2 / SP-8032 imperfection knockdown
    var p_el_MPa = (2.0 * mat.E_MPa / Math.sqrt(3.0 * (1.0 - mat.nu * mat.nu))) * Math.pow(t / Rm, 2.0);
    var p_buck_knock_MPa = mat.k_imp * p_el_MPa;

    // Rankine-Merchant inelastic collapse interaction
    var p_coll_MPa = (p_yield_MPa * p_buck_knock_MPa) / (p_yield_MPa + p_buck_knock_MPa);
    var p_coll_bar = p_coll_MPa * 10.0;
    var delta_p_bar = delta_p_Pa / 1e5;

    var sf_hull = delta_p_bar > 1e-4 ? (p_coll_bar / delta_p_bar) : 999.0;
    var status = 'PASS_MODEL_TARGET';
    if (sf_hull < 1.0) {
      status = 'COLLAPSE_RISK';
    } else if (sf_hull < mat.sf_req) {
      status = 'BELOW_TARGET_SF';
    } else if (h > spec.depth_target_m) {
      status = 'ABOVE_RATED_TARGET';
    }

    return {
      applicable: true,
      depth_m: h,
      p_abs_bar: p_abs_Pa / 1e5,
      delta_p_bar: delta_p_bar,
      sigma_lame_MPa: sigma_lame_MPa,
      p_yield_bar: p_yield_MPa * 10.0,
      p_buckling_knock_bar: p_buck_knock_MPa * 10.0,
      p_collapse_bar: p_coll_bar,
      collapse_depth_m: (p_coll_MPa * 1e6) / (CONSTANTS.RHO_SW * CONSTANTS.G),
      sf_hull: sf_hull,
      sf_required: mat.sf_req,
      material: mat.name,
      status: status
    };
  }

  /**
   * 2. 1D BEMT + Straight-Duct Momentum Theory (LIFT-RING CR)
   *    Guarantees conservation of mass, momentum & energy:
   *      V_e >= V_a, 0 <= eta_p <= 1, P_el >= P_id_duct >= T * V_a
   *    At static bollard pull (V_a = 0, sigma_d = 1):
   *      P_id_duct / P_id_open = 1/sqrt(2) = 0.707107 (-29.29% idealized limit).
   */
  function computeLiftRingBEMT(opts) {
    var T = clampFinite(opts.thrust_N, 0.0, 1e7, 0.0);
    var Va = clampFinite(opts.v_inflow_mps, 0.0, 120.0, 0.0);
    var rho = clampFinite(opts.rho, 0.01, 2000.0, CONSTANTS.RHO_SW);
    var ringD = clampFinite(opts.ring_d_m, 0.01, 10.0, 0.12);
    var nAct = Math.max(1, Math.round(clampFinite(opts.n_active, 1, 24, 3)));
    var sigma_d = clampFinite(opts.sigma_d, 0.70, 1.30, 1.0);
    var eta_blade = clampFinite(opts.eta_blade, 0.30, 0.95, 0.76);
    var eta_duct = clampFinite(opts.eta_duct, 0.30, 0.98, 0.72);
    var eta_el = clampFinite(opts.eta_el, 0.40, 0.98, 0.85);
    var couette_base_W = clampFinite(opts.couette_base_W, 0.0, 5000.0, 0.0);
    var depth_m = clampFinite(opts.depth_m, 0.0, 2000.0, 10.0);
    var is_water = opts.is_water !== false;

    var A_tot = nAct * (Math.PI / 4.0) * ringD * ringD * sigma_d;
    var Ve = (Va + Math.sqrt(Va * Va + (4.0 * T) / (rho * A_tot))) / 2.0;
    var mdot = rho * A_tot * Ve;
    var P_useful_W = T * Va;
    var P_id_duct_W = 0.5 * T * (Ve + Va);

    // Open-propeller static hover reference of equal area (for -29.3% check at Va=0)
    var P_id_open_static_W = T > 0 ? Math.pow(T, 1.5) / Math.sqrt(2.0 * rho * A_tot) : 0.0;
    var duct_vs_open_ratio = P_id_open_static_W > 1e-12 ? (P_id_duct_W / P_id_open_static_W) : 1.0;

    var eta_froude = P_id_duct_W > 1e-12 ? (P_useful_W / P_id_duct_W) : 0.0;
    var eta_chain = eta_blade * eta_duct * eta_el;

    // Couette bearing friction scales smoothly with active rotor speed (0 when thrust == 0)
    var speedRatio = T > 1e-6 ? Math.min(2.5, Math.max(0.25, Ve / 2.2)) : 0.0;
    var P_couette_W = T > 1e-6 ? (couette_base_W * speedRatio * speedRatio) : 0.0;

    var P_el_prop_W = (P_id_duct_W / eta_chain) + P_couette_W;

    // Rim-drive tip speed & cavitation inception number (water only)
    var tsr = 2.6;
    var v_tip_mps = T > 1e-6 ? Math.max(0.5, tsr * Ve) : 0.0;
    var sigma_cav = null;
    var cav_status = 'N/A_AIR';
    if (is_water) {
      if (v_tip_mps < 1e-6) {
        sigma_cav = 999.0;
        cav_status = 'IDLE';
      } else {
        var p_abs_Pa = CONSTANTS.P_ATM + CONSTANTS.RHO_SW * CONSTANTS.G * depth_m;
        var q_tip = 0.5 * CONSTANTS.RHO_SW * v_tip_mps * v_tip_mps;
        sigma_cav = Math.max(0.0, (p_abs_Pa - CONSTANTS.P_VAP_SW) / q_tip);
        if (sigma_cav < CONSTANTS.CAVITATION_INCEPTION_SIGMA) {
          cav_status = 'CAVITATION_RISK';
        } else if (sigma_cav < CONSTANTS.CAVITATION_CAUTION_SIGMA) {
          cav_status = 'CAVITATION_CAUTION';
        } else {
          cav_status = 'CAVITATION_FREE_MODEL';
        }
      }
    }

    return {
      thrust_N: T,
      v_inflow_mps: Va,
      v_exit_mps: Ve,
      mass_flow_kg_s: mdot,
      area_tot_m2: A_tot,
      P_useful_W: P_useful_W,
      P_id_duct_W: P_id_duct_W,
      P_id_open_static_W: P_id_open_static_W,
      duct_vs_open_ratio: duct_vs_open_ratio,
      eta_froude: eta_froude,
      eta_chain: eta_chain,
      P_couette_W: P_couette_W,
      P_el_prop_W: P_el_prop_W,
      v_tip_mps: v_tip_mps,
      sigma_cav: sigma_cav,
      cav_status: cav_status
    };
  }

  /**
   * 3. SUCTION-LOCK Anchoring & Passive vs. Active Station-Keeping Power
   *    - Passive closed-valve hold: 0 W (strictly zero-leak check-valve phase)
   *    - Realistic periodic re-prime duty-cycle average: 0.003–0.14 W (underwater family)
   *    - Derated working normal & shear capacity at depth h (SF >= 3, mu_wet = 0.40)
   */
  function computeSuctionLock(spec, depth_m, current_mps, active_hover_prop_W) {
    var h = clampFinite(depth_m, 0.0, 2000.0, 20.0);
    var vc = clampFinite(current_mps, 0.0, 30.0, 0.85);
    var pActiveProp = clampFinite(active_hover_prop_W, 0.0, 1e7, 300.0);
    var geom = computeGeometry(spec);
    var isWater = spec.medium !== 'air';
    var rho = isWater ? CONSTANTS.RHO_SW : (spec.is_strato ? CONSTANTS.RHO_STRATO : CONSTANTS.RHO_AIR);

    var drag_current_N = 0.5 * rho * spec.cd_frontal * geom.frontal_area_m2 * vc * vc;

    if (!spec.has_suction || spec.pad_area_m2 <= 0) {
      return {
        available: false,
        can_hold: false,
        drag_current_N: drag_current_N,
        normal_capacity_N: 0,
        shear_capacity_N: 0,
        normal_tm2: 0,
        shear_tm2: 0,
        passive_closed_valve_W: 0,
        avg_reprime_W: 0,
        active_prop_W: pActiveProp,
        savings_W: 0,
        savings_pct: 0,
        status: 'NO_SUCTION_MODULE'
      };
    }

    var p_abs_Pa = isWater
      ? (CONSTANTS.P_ATM + CONSTANTS.RHO_SW * CONSTANTS.G * h)
      : CONSTANTS.P_ATM;
    var p_ideal_vac_kPa = isWater
      ? Math.max(0.0, (p_abs_Pa - CONSTANTS.P_VAP_SW) / 1000.0)
      : (0.85 * CONSTANTS.P_ATM / 1000.0);

    // Derated working normal pressure (95% achievable dP / SF=3, capped by pump stage & seal struct cap)
    var working_normal_kPa = Math.min(
      (0.95 * p_ideal_vac_kPa) / CONSTANTS.SUCTION_SF,
      spec.suction_struct_cap_kPa
    );
    var working_shear_kPa = working_normal_kPa * CONSTANTS.SUCTION_MU_WET;

    var normal_cap_N = working_normal_kPa * 1000.0 * spec.pad_area_m2;
    var shear_cap_N = working_shear_kPa * 1000.0 * spec.pad_area_m2;

    var avg_reprime_W = spec.suction_cycle_s > 0
      ? (spec.suction_reprime_W * (spec.suction_duty_s / spec.suction_cycle_s))
      : 0.0;

    var can_hold = drag_current_N <= shear_cap_N;
    var eff_hold_prop_W = can_hold ? avg_reprime_W : pActiveProp;
    var savings_W = Math.max(0.0, pActiveProp - eff_hold_prop_W);
    var savings_pct = pActiveProp > 1e-6 ? (savings_W / pActiveProp) * 100.0 : 0.0;

    return {
      available: true,
      can_hold: can_hold,
      stage: spec.suction_stage,
      drag_current_N: drag_current_N,
      normal_capacity_N: normal_cap_N,
      shear_capacity_N: shear_cap_N,
      shear_sf_actual: drag_current_N > 1e-6 ? (shear_cap_N / drag_current_N) : 999.0,
      normal_tm2: (working_normal_kPa * 1000.0) / (CONSTANTS.G * 1000.0),
      shear_tm2: (working_shear_kPa * 1000.0) / (CONSTANTS.G * 1000.0),
      passive_closed_valve_W: 0.0,
      avg_reprime_W: avg_reprime_W,
      active_prop_W: pActiveProp,
      savings_W: savings_W,
      savings_pct: savings_pct,
      power_reduction_x: (can_hold && avg_reprime_W > 1e-9 && pActiveProp > 0) ? (pActiveProp / avg_reprime_W) : 1.0,
      status: can_hold ? 'SUCTION_HOLD_OK' : 'SHEAR_EXCEEDED_ACTIVE_ASSIST'
    };
  }

  /**
   * 4. Reynolds Number & Buoyancy Equilibrium Audit
   */
  function computeFlowAndBuoyancy(spec, speed_mps) {
    var v = clampFinite(speed_mps, 0.0, 120.0, spec.v_cruise_mps);
    var isWater = spec.medium !== 'air';
    var rho = isWater ? CONSTANTS.RHO_SW : (spec.is_strato ? CONSTANTS.RHO_STRATO : CONSTANTS.RHO_AIR);
    var mu = isWater ? CONSTANTS.MU_SW : (spec.is_strato ? CONSTANTS.MU_STRATO : CONSTANTS.MU_AIR);
    var Re = (rho * v * spec.D_m) / mu;

    var regime = 'STILL';
    if (Re > 0 && Re < 1e3) regime = 'LAMINAR';
    else if (Re < 2.5e5) regime = 'SUBCRITICAL';
    else if (Re < 5.0e5) regime = 'DRAG_CRISIS_TRANSITION';
    else if (Re >= 5.0e5) regime = 'SUPERCRITICAL_TURBULENT';

    var buoyancy = {};
    if (isWater) {
      var coreDispl_kg = (spec.core_displ_L || 0) * (CONSTANTS.RHO_SW / 1000.0);
      var trim_margin_kg = coreDispl_kg - spec.dry_mass_kg;
      buoyancy = {
        mode: 'HYDROSTATIC_CORE_PLUS_FOAM',
        core_displ_kg: coreDispl_kg,
        dry_mass_kg: spec.dry_mass_kg,
        flooded_plenum_water_kg: spec.flooded_water_kg || 0,
        net_core_margin_kg: trim_margin_kg,
        status: Math.abs(trim_margin_kg) <= Math.max(5.0, spec.dry_mass_kg * 0.25)
          ? 'NEUTRAL_TRIM_TARGET'
          : (trim_margin_kg < 0 ? 'NEEDS_SYNTACTIC_FOAM_OR_VBS' : 'POSITIVE_RESERVE_VBS')
      };
    } else if (spec.he_vol_m3 > 0) {
      var gasDensityDiff = spec.is_strato ? (CONSTANTS.RHO_STRATO * 0.86) : (CONSTANTS.RHO_AIR - CONSTANTS.RHO_HE);
      var grossHe_kg = 0.90 * spec.he_vol_m3 * gasDensityDiff;
      var heShare_pct = spec.dry_mass_kg > 0 ? Math.min(100.0, (grossHe_kg / spec.dry_mass_kg) * 100.0) : 0;
      buoyancy = {
        mode: 'HELIUM_AEROSTATIC',
        gross_he_lift_kg: grossHe_kg,
        dry_mass_kg: spec.dry_mass_kg,
        payload_or_trim_kg: grossHe_kg - spec.dry_mass_kg,
        he_share_pct: heShare_pct,
        status: grossHe_kg >= spec.dry_mass_kg * 0.88 ? 'HELIUM_BUOYANT_MODEL' : 'HEAVY_ACTIVE_LIFT_NEEDED'
      };
    } else {
      buoyancy = {
        mode: 'AERODYNAMIC_LIFT_HE_FREE',
        dry_mass_kg: spec.dry_mass_kg,
        status: 'DYNAMIC_WING_LIFT_ONLY'
      };
    }

    return {
      reynolds: Re,
      regime: regime,
      buoyancy: buoyancy
    };
  }

  /**
   * 5. Honest R4 Public SOTA Reference: Equal-Displacement Torpedo AUV (Myring / REMUS class)
   *    - Pays 1/3.77x of sphere transit drag (C_D,V = 0.1347 vs sphere 0.5078)
   *    - Has NO SUCTION-LOCK: must station-keep dynamically (active hover/loiter) in current
   */
  function computeTorpedoAUVBaseline(refSpec, mission) {
    var depth_m = clampFinite(mission.depth_m, 0.0, 2000.0, 20.0);
    var current_mps = clampFinite(mission.current_mps, 0.0, 5.0, 0.85);
    var transit_km = clampFinite(mission.transit_km, 0.0, 200.0, 2.0);
    var speed_mps = clampFinite(mission.speed_mps, 0.2, 5.0, 1.50);
    var station_h = clampFinite(mission.station_h, 0.0, 72.0, 6.0);

    var geom = computeGeometry(refSpec);
    var V_ref = refSpec.medium === 'air' ? 0.09195 : geom.volume_m3; // fallback 3D-WV 56 volume if aerial selected
    var V_pow_23 = Math.pow(V_ref, 2.0 / 3.0);

    // Torpedo geometry L/D = 7, Cp = 0.70 -> D_t = (2*V / (pi*0.70*7/2))^(1/3) = (4*V/(pi*4.9))^(1/3)
    var D_torp = Math.pow((4.0 * V_ref) / (Math.PI * 4.9), 1.0 / 3.0);
    var L_torp = 7.0 * D_torp;

    var F_drag_transit_N = 0.5 * CONSTANTS.RHO_SW * CONSTANTS.TORPEDO_CD_V * V_pow_23 * speed_mps * speed_mps;
    var P_transit_prop_W = (F_drag_transit_N * speed_mps) / CONSTANTS.TORPEDO_ETA_PROP;
    var hotel_W = refSpec.medium === 'water' ? refSpec.hotel_W : 35.0;
    var batt_kWh = refSpec.medium === 'water' ? refSpec.battery_kWh : 3.20;
    var P_transit_total_W = P_transit_prop_W + hotel_W;

    var t_transit_h = (transit_km * 1000.0) / (speed_mps * 3600.0);
    var E_transit_Wh = P_transit_total_W * t_transit_h;

    // Torpedo AUV cannot perch passively: in current v_c it must either hold heading with stern+tunnel thrusters
    // or fly minimum steerageway loiter speed (>= max(current, 0.9 m/s) for control fin authority)
    var v_loiter = Math.max(current_mps, 0.85);
    var F_loiter_N = 0.5 * CONSTANTS.RHO_SW * CONSTANTS.TORPEDO_CD_V * V_pow_23 * v_loiter * v_loiter;
    // Hovering-AUV / loiter control penalty (tunnel thrusters / turning drag ~1.45x straight-line)
    var P_station_prop_W = (F_loiter_N * v_loiter) * 1.45 / 0.55;
    var P_station_total_W = P_station_prop_W + hotel_W;
    var E_station_Wh = P_station_total_W * station_h;

    var E_total_Wh = E_transit_Wh + E_station_Wh;
    var batt_Wh = batt_kWh * 1000.0;
    var soc_rem_pct = ((batt_Wh - E_total_Wh) / batt_Wh) * 100.0;
    var range_km = P_transit_total_W > 1e-6 ? ((batt_Wh / P_transit_total_W) * speed_mps * 3.6) : 0.0;

    // Reference Titanium cylindrical/hemispherical torpedo hull (similar depth class)
    var hullSpec = {
      medium: 'water',
      core_Do_m: D_torp,
      core_t_m: Math.max(0.004, D_torp * 0.024),
      hull_mat: 'Ti-6Al-4V',
      depth_target_m: Math.max(300, refSpec.depth_target_m || 300)
    };
    var hull = computePressureHullASME(hullSpec, depth_m);

    return {
      code: 'R4 Torpedo AUV (Ref)',
      D_torp_m: D_torp,
      L_torp_m: L_torp,
      volume_m3: V_ref,
      cd_v: CONSTANTS.TORPEDO_CD_V,
      F_drag_transit_N: F_drag_transit_N,
      P_transit_prop_W: P_transit_prop_W,
      P_transit_total_W: P_transit_total_W,
      P_station_prop_W: P_station_prop_W,
      P_station_total_W: P_station_total_W,
      t_transit_h: t_transit_h,
      E_transit_Wh: E_transit_Wh,
      E_station_Wh: E_station_Wh,
      E_total_Wh: E_total_Wh,
      battery_Wh: batt_Wh,
      soc_remaining_pct: soc_rem_pct,
      range_km: range_km,
      hull: hull,
      trl: 'TRL 9 (Public SOTA Baseline)'
    };
  }

  /**
   * 6. Full Mission Evaluator for any of the 12 3D-WAVe Models
   */
  function evaluateMission(modelId, mission) {
    var spec = getModelSpec(modelId);
    var depth_m = clampFinite(mission.depth_m, 0.0, 2000.0, 20.0);
    var current_mps = clampFinite(mission.current_mps, 0.0, 20.0, 0.85);
    var transit_km = clampFinite(mission.transit_km, 0.0, 200.0, 2.0);
    var speed_mps = clampFinite(mission.speed_mps, 0.2, 70.0, spec.v_cruise_mps);
    var station_h = clampFinite(mission.station_h, 0.0, 72.0, 6.0);
    var use_suction = mission.use_suction_lock !== false;

    var isWater = spec.medium !== 'air';
    var rho = isWater ? CONSTANTS.RHO_SW : (spec.is_strato ? CONSTANTS.RHO_STRATO : CONSTANTS.RHO_AIR);
    var geom = computeGeometry(spec);

    // Transit hydrodynamic/aerodynamic drag & 1D BEMT propulsion
    var effSpeed = isWater ? Math.min(speed_mps, spec.v_max_mps * 1.25) : Math.max(speed_mps, spec.v_cruise_mps * 0.5);
    var F_drag_transit_N = 0.5 * rho * spec.cd_frontal * geom.frontal_area_m2 * effSpeed * effSpeed;

    var bemtTransit = computeLiftRingBEMT({
      thrust_N: F_drag_transit_N,
      v_inflow_mps: effSpeed,
      rho: rho,
      ring_d_m: spec.ring_d_m,
      n_active: spec.n_rings_active,
      sigma_d: 1.0,
      eta_blade: spec.eta_blade,
      eta_duct: spec.eta_duct,
      eta_el: spec.eta_el,
      couette_base_W: spec.couette_base_W,
      depth_m: isWater ? depth_m : 0,
      is_water: isWater
    });

    // Active station-keeping against current / relative wind (plus residual buoyancy trim if aerial)
    var F_drag_curr_N = 0.5 * rho * spec.cd_frontal * geom.frontal_area_m2 * current_mps * current_mps;
    var F_trim_N = isWater ? (0.015 * spec.dry_mass_kg * CONSTANTS.G) : (spec.he_vol_m3 > 0 ? Math.max(0, 0.08 * spec.dry_mass_kg * CONSTANTS.G) : (spec.dry_mass_kg * CONSTANTS.G * 0.25));
    var T_hover_active_N = Math.hypot(F_drag_curr_N, F_trim_N);

    var bemtHover = computeLiftRingBEMT({
      thrust_N: T_hover_active_N,
      v_inflow_mps: current_mps,
      rho: rho,
      ring_d_m: spec.ring_d_m,
      n_active: spec.n_rings_active,
      sigma_d: 1.0,
      eta_blade: spec.eta_blade,
      eta_duct: spec.eta_duct,
      eta_el: spec.eta_el,
      couette_base_W: spec.couette_base_W,
      depth_m: isWater ? depth_m : 0,
      is_water: isWater
    });

    var suction = computeSuctionLock(spec, isWater ? depth_m : 0, current_mps, bemtHover.P_el_prop_W);
    var suctionActive = use_suction && suction.available && suction.can_hold;

    var P_transit_total_W = bemtTransit.P_el_prop_W + spec.hotel_W;
    var P_station_prop_W = suctionActive ? suction.avg_reprime_W : bemtHover.P_el_prop_W;
    var P_station_total_W = P_station_prop_W + spec.hotel_W;

    var t_transit_h = (transit_km * 1000.0) / (effSpeed * 3600.0);
    var E_transit_Wh = P_transit_total_W * t_transit_h;
    var E_station_Wh = P_station_total_W * station_h;
    var E_station_no_suction_Wh = (bemtHover.P_el_prop_W + spec.hotel_W) * station_h;
    var E_suction_saved_Wh = Math.max(0.0, E_station_no_suction_Wh - E_station_Wh);
    var E_total_Wh = E_transit_Wh + E_station_Wh;

    var batt_Wh = spec.battery_kWh * 1000.0;
    var soc_rem_pct = ((batt_Wh - E_total_Wh) / batt_Wh) * 100.0;
    var range_km = P_transit_total_W > 1e-6 ? ((batt_Wh / P_transit_total_W) * effSpeed * 3.6) : 0.0;
    var endurance_station_h = P_station_total_W > 1e-6 ? (batt_Wh / P_station_total_W) : 0.0;

    var hull = computePressureHullASME(spec, depth_m);
    var flowBuoy = computeFlowAndBuoyancy(spec, effSpeed);

    // Honest R4 volumetric drag comparison vs equal-volume Torpedo AUV (for water/dual spheres)
    var V_pow_23 = Math.pow(geom.volume_m3, 2.0 / 3.0);
    var cd_v_model = (spec.cd_frontal * geom.frontal_area_m2) / V_pow_23;
    var drag_tax_vs_torpedo = cd_v_model / CONSTANTS.TORPEDO_CD_V;

    return {
      spec: spec,
      trl: TRL_STATUS,
      geometry: geom,
      inputs: {
        depth_m: depth_m,
        current_mps: current_mps,
        transit_km: transit_km,
        speed_mps: effSpeed,
        station_h: station_h,
        use_suction_lock: use_suction
      },
      bemtTransit: bemtTransit,
      bemtHover: bemtHover,
      suction: suction,
      suction_engaged: suctionActive,
      hull: hull,
      reynolds: flowBuoy.reynolds,
      flow_regime: flowBuoy.regime,
      buoyancy: flowBuoy.buoyancy,
      cd_v_model: cd_v_model,
      drag_tax_vs_torpedo: drag_tax_vs_torpedo,
      P_transit_prop_W: bemtTransit.P_el_prop_W,
      P_transit_total_W: P_transit_total_W,
      P_station_prop_W: P_station_prop_W,
      P_station_active_prop_W: bemtHover.P_el_prop_W,
      P_station_total_W: P_station_total_W,
      t_transit_h: t_transit_h,
      E_transit_Wh: E_transit_Wh,
      E_station_Wh: E_station_Wh,
      E_suction_saved_Wh: E_suction_saved_Wh,
      E_total_Wh: E_total_Wh,
      battery_Wh: batt_Wh,
      soc_remaining_pct: soc_rem_pct,
      mission_feasible_energy: soc_rem_pct >= 15.0,
      range_km: range_km,
      endurance_station_h: endurance_station_h
    };
  }

  /**
   * 7. Side-by-Side Mission Comparator (Model A vs Model B vs R4 Torpedo AUV Baseline)
   */
  function compareMission(modelAId, modelBId, mission) {
    var resA = evaluateMission(modelAId, mission);
    var resB = evaluateMission(modelBId, mission);
    var torpedoRef = computeTorpedoAUVBaseline(resA.spec, mission);

    // Break-even perched station hours for Model A to offset its transit penalty vs Torpedo AUV
    var transitDelta_Wh = resA.E_transit_Wh - torpedoRef.E_transit_Wh;
    var stationPowerAdvantage_W = torpedoRef.P_station_total_W - resA.P_station_total_W;
    var breakeven_h = null;
    if (transitDelta_Wh <= 0) {
      breakeven_h = 0.0;
    } else if (stationPowerAdvantage_W > 1e-6) {
      breakeven_h = transitDelta_Wh / stationPowerAdvantage_W;
    }

    var winner = 'TORPEDO_R4_WINS_TRANSIT';
    if (resA.spec.medium === 'air') {
      winner = 'AERIAL_DOMAIN_NOT_SUBSEA_TORPEDO';
    } else if (resA.E_total_Wh < torpedoRef.E_total_Wh) {
      winner = 'WAVe_A_WINS_VIA_SUCTION_LOCK';
    } else if (resB.spec.medium !== 'air' && resB.E_total_Wh < torpedoRef.E_total_Wh) {
      winner = 'WAVe_B_WINS_VIA_SUCTION_LOCK';
    }

    return {
      schema: 'ai8.3dwave.mission_comparison/1.0',
      trl_disclaimer: TRL_STATUS,
      sphere_torpedo_drag_tax_nominal: SPHERE_TORPEDO_DRAG_TAX,
      mission: resA.inputs,
      modelA: resA,
      modelB: resB,
      torpedoRef: torpedoRef,
      breakeven_station_h_A_vs_torpedo: breakeven_h,
      verdict: winner
    };
  }

  /* =========================================================================
     8. REFACTORED SIMULATORS A, B, C, D (PURE DETERMINISTIC FUNCTIONS)
     ========================================================================= */
  var GEO_ROWS = Object.freeze([
    { n: 12,  d: 1443, sag: 229.2, mAdd: 143.8, p3: 28.20, glass: 92.0, blc: false },
    { n: 20,  d: 1118, sag: 131.8, mAdd: 66.8,  p3: 22.40, glass: 91.6, blc: false },
    { n: 32,  d: 884,  sag: 80.7,  mAdd: 33.0,  p3: 17.30, glass: 91.3, blc: false },
    { n: 42,  d: 772,  sag: 61.1,  mAdd: 22.0,  p3: 14.70, glass: 91.0, blc: false },
    { n: 92,  d: 521,  sag: 27.5,  mAdd: 6.8,   p3: 11.50, glass: 89.9, blc: true  },
    { n: 162, d: 393,  sag: 15.5,  mAdd: 2.9,   p3: 10.68, glass: 90.6, blc: true  },
    { n: 252, d: 315,  sag: 10.0,  mAdd: 1.5,   p3: 11.10, glass: 87.9, blc: true  },
    { n: 362, d: 263,  sag: 6.9,   mAdd: 0.9,   p3: 12.05, glass: 86.7, blc: true  },
    { n: 642, d: 197,  sag: 3.9,   mAdd: 0.4,   p3: 13.90, glass: 84.8, blc: true  }
  ]);

  function simCrystal163(nIdx, ktInput) {
    var idx = Math.round(clampFinite(nIdx, 0, GEO_ROWS.length - 1, 5));
    var row = GEO_ROWS[idx];
    var kt = clampFinite(ktInput, 0.5, 6.0, 3.0);
    var mps = kt * CONSTANTS.KNOT_TO_MPS;
    var refMps = 3.0 * CONSTANTS.KNOT_TO_MPS; // FIXED: p3 is at exact 3.0 kt (1.5433 m/s), not 1.50 m/s!
    var hotelKw = 0.55;
    var pKw = (row.p3 - hotelKw) * Math.pow(mps / refMps, 3.0) + hotelKw;
    var hrs = Math.min(48.0, 80.0 / pKw);
    var re = (CONSTANTS.RHO_SW * mps * 2.50) / CONSTANTS.MU_SW;
    return {
      n: row.n, d_mm: row.d, sag_mm: row.sag, mAdd_kg: row.mAdd,
      glass_pct: row.glass, blc: row.blc,
      kt: kt, mps: mps, pKw: pKw, hrs: hrs, reynolds: re
    };
  }

  function simHeliumScaling(D_input, isSingle) {
    var D = clampFinite(D_input, 0.30, 3.40, isSingle ? 0.95 : 3.20);
    var single = Boolean(isSingle);
    var vol = (Math.PI / 6.0) * Math.pow(D, 3.0);
    var area = Math.PI * D * D;
    var heKg = vol * (single ? 0.97 : 0.86);
    var structKg = single ? (0.038 * area + 0.235) : (0.34 * area + 1.95);
    var totKg = Math.max(structKg, heKg / 0.92);
    var payloadMarginKg = Math.max(0.0, (heKg / 0.92) - structKg);
    var sharePct = totKg > 1e-9 ? (heKg / totKg) * 100.0 : 0.0;
    var netN = Math.max(0.0, (totKg - heKg) * CONSTANTS.G);
    var aEff = single ? Math.max(0.012, 0.028 * D * D) : Math.max(0.025, 0.045 * D * D);
    var pW = Math.pow(netN, 1.5) / (0.48 * Math.sqrt(2.0 * 1.204 * aEff)) + (single ? 2.2 : 8.5);
    return {
      D_m: D, isSingle: single, vol_m3: vol, area_m2: area,
      he_kg: heKg, struct_kg: structKg, total_kg: totKg,
      payload_margin_kg: payloadMarginKg, he_share_pct: sharePct,
      net_weight_N: netN, hover_W: pW,
      gate_b1_ok: !single || (totKg <= 0.440 || D >= 1.15)
    };
  }

  function simSkyLens24h(sunDegInput, albInput, spdKmhInput) {
    var sun = clampFinite(sunDegInput, 5.0, 90.0, 50.0);
    var alb = clampFinite(albInput, 0.05, 0.85, 0.20);
    var spd = clampFinite(spdKmhInput, 0.0, 60.0, 25.0);
    var rad = sun * Math.PI / 180.0;
    var sinSun = Math.sin(rad);
    var cosSun = Math.cos(rad);
    var dni = 1040.0 * Math.pow(Math.max(0.05, sinSun), 0.18);
    var ghi = dni * sinSun + 95.0;
    var pNow = (
      689.3 * 0.24 * 0.88 * (dni * (0.84 * sinSun + 0.23 * cosSun) + 75.0) +
      287.1 * 0.11 * 0.88 * (dni * 0.34 * cosSun + ghi * alb * 0.45 + 65.0) +
      628.4 * 0.22 * 0.88 * (ghi * alb * 0.88 + 22.0)
    ) / 1000.0;
    var pDem = 35.8 * Math.pow(spd / 30.0, 3.0) + 4.2;
    // FIXED conservation bug: 24h average scales physically with noon sun angle (sin(sun)/sin(50°))
    // and is strictly bounded by the 12h sine-day integral (1/pi) * pNow <= 0.5 * pNow!
    var rawAvg24 = (35.0 + (alb - 0.20) * 18.0) * (sinSun / Math.sin(50.0 * Math.PI / 180.0));
    var avg24 = Math.min(rawAvg24, (1.0 / Math.PI) * pNow * 1.05);
    var net24 = avg24 - pDem;
    return {
      sun_deg: sun, albedo: alb, spd_kmh: spd,
      pNow_kW: pNow, pDem_kW: pDem, avg24_kW: avg24, net24_kW: net24
    };
  }

  function simStratoEye(effPctInput, sunDegInput, loadKwInput, wavUmInput, isHelium) {
    var effPct = clampFinite(effPctInput, 0.5, 25.0, 3.0);
    var sunDeg = clampFinite(sunDegInput, 5.0, 90.0, 60.0);
    var loadKw = clampFinite(loadKwInput, 5.0, 60.0, 18.0);
    var wavUm = clampFinite(wavUmInput, 0.40, 30.0, 10.0);
    var he = isHelium !== false;
    var aProj = he ? (Math.PI * 28.0 * 28.0) : (Math.PI * 42.0 * 42.0);
    var rawKw = (aProj * 1361.0 * (effPct / 100.0)) / 1000.0;
    var sinSun = Math.sin(sunDeg * Math.PI / 180.0);
    var peakNoonKw = rawKw * 0.80 * sinSun * 0.88;
    var need24h = loadKw * 24.0;
    var solarDayKwh = (2.0 / Math.PI) * peakNoonKw * 12.0;
    var netDayKwh = solarDayKwh - need24h;
    var nightDefKwh = loadKw * 12.0;
    var thetaArcsec = 1.22 * (wavUm * 1e-6 / 0.85) * 206264.806247;
    return {
      isHelium: he, effPct: effPct, sunDeg: sunDeg, loadKw: loadKw, wavUm: wavUm,
      aProj_m2: aProj, rawKw: rawKw, peakNoonKw: peakNoonKw,
      need24h_kWh: need24h, solarDay_kWh: solarDayKwh,
      netDay_kWh: netDayKwh, nightDef_kWh: nightDefKwh,
      rayleigh_arcsec: thetaArcsec
    };
  }

  /**
   * Export Mission Comparison as clean deterministic Markdown engineering report.
   */
  function formatComparisonMarkdown(comp, lang) {
    var en = lang === 'en';
    var a = comp.modelA;
    var b = comp.modelB;
    var t = comp.torpedoRef;
    var m = comp.mission;
    var f = function (x, d) {
      if (x == null || !Number.isFinite(x)) return 'N/A';
      return x.toFixed(d);
    };
    var lines = [];
    lines.push(en ? '# 3D-WAVe Mission Comparison Report (R4+ Pre-Bench Model)' : '# 3D-WAVe Primerjava misije (R4+ model pred klopno meritvijo)');
    lines.push('');
    lines.push('- **Status:** `' + comp.trl_disclaimer + '`');
    lines.push('- **' + (en ? 'Mission Profile' : 'Profil misije') + ':** ' +
      (en ? 'Depth' : 'Globina') + ' `' + f(m.depth_m, 0) + ' m`, ' +
      (en ? 'Current' : 'Tok') + ' `' + f(m.current_mps, 2) + ' m/s`, ' +
      (en ? 'Transit' : 'Tranzit') + ' `' + f(m.transit_km, 1) + ' km @ ' + f(m.speed_mps, 2) + ' m/s`, ' +
      (en ? 'Station Hold' : 'Postanek') + ' `' + f(m.station_h, 1) + ' h`, ' +
      'SUCTION-LOCK: `' + (m.use_suction_lock ? 'ON' : 'OFF') + '`');
    lines.push('');
    lines.push('| ' + (en ? 'Metric' : 'Metrika') + ' | ' + a.spec.code + ' | ' + b.spec.code + ' | ' + t.code + ' |');
    lines.push('|---|---:|---:|---:|');
    lines.push('| ' + (en ? 'Transit Drag Tax vs Torpedo (R4)' : 'Tranzitni davek upora proti torpedu (R4)') + ' | ' + f(a.drag_tax_vs_torpedo, 2) + '× | ' + f(b.drag_tax_vs_torpedo, 2) + '× | 1.00× |');
    lines.push('| ' + (en ? 'Transit Power (Total)' : 'Moč tranzita (skupaj)') + ' | ' + f(a.P_transit_total_W, 1) + ' W | ' + f(b.P_transit_total_W, 1) + ' W | ' + f(t.P_transit_total_W, 1) + ' W |');
    lines.push('| ' + (en ? 'Station-Keep Prop Power' : 'Pogonska moč postanka') + ' | ' + f(a.P_station_prop_W, 3) + ' W | ' + f(b.P_station_prop_W, 3) + ' W | ' + f(t.P_station_prop_W, 1) + ' W |');
    lines.push('| ' + (en ? 'Active Hover (No Suction)' : 'Aktivno lebdenje (brez priseska)') + ' | ' + f(a.P_station_active_prop_W, 1) + ' W | ' + f(b.P_station_active_prop_W, 1) + ' W | ' + f(t.P_station_prop_W, 1) + ' W |');
    lines.push('| ' + (en ? 'Total Mission Energy' : 'Skupna energija misije') + ' | ' + f(a.E_total_Wh, 1) + ' Wh | ' + f(b.E_total_Wh, 1) + ' Wh | ' + f(t.E_total_Wh, 1) + ' Wh |');
    lines.push('| ' + (en ? 'SUCTION-LOCK Energy Saved' : 'Prihranek energije SUCTION-LOCK') + ' | ' + f(a.E_suction_saved_Wh, 1) + ' Wh | ' + f(b.E_suction_saved_Wh, 1) + ' Wh | 0.0 Wh |');
    lines.push('| ' + (en ? 'Battery Remaining (SoC)' : 'Preostanek baterije (SoC)') + ' | ' + f(a.soc_remaining_pct, 1) + ' % | ' + f(b.soc_remaining_pct, 1) + ' % | ' + f(t.soc_remaining_pct, 1) + ' % |');
    lines.push('| ' + (en ? 'Max Cruise Range' : 'Največji domet') + ' | ' + f(a.range_km, 1) + ' km | ' + f(b.range_km, 1) + ' km | ' + f(t.range_km, 1) + ' km |');
    lines.push('| ' + (en ? 'ASME VIII-2 Hull SF' : 'Varnostni faktor lupine ASME VIII-2') + ' | ' + (a.hull.sf_hull != null ? f(a.hull.sf_hull, 2) + '×' : 'N/A') + ' | ' + (b.hull.sf_hull != null ? f(b.hull.sf_hull, 2) + '×' : 'N/A') + ' | ' + (t.hull.sf_hull != null ? f(t.hull.sf_hull, 2) + '×' : 'N/A') + ' |');
    lines.push('| ' + (en ? 'Cavitation σ_cav' : 'Kavitacijsko število σ_cav') + ' | ' + (a.bemtTransit.sigma_cav != null ? f(a.bemtTransit.sigma_cav, 2) : 'N/A') + ' | ' + (b.bemtTransit.sigma_cav != null ? f(b.bemtTransit.sigma_cav, 2) : 'N/A') + ' | N/A |');
    lines.push('| Reynolds Re | ' + Math.round(a.reynolds).toLocaleString('en-US') + ' | ' + Math.round(b.reynolds).toLocaleString('en-US') + ' | N/A |');
    lines.push('');
    lines.push('- **' + (en ? 'R4 Break-Even Perch Time (Model A vs Torpedo)' : 'R4 točka preloma postanka (Model A proti torpedu)') + ':** ' +
      (comp.breakeven_station_h_A_vs_torpedo != null ? '`' + f(comp.breakeven_station_h_A_vs_torpedo, 2) + ' h`' : 'N/A'));
    lines.push('- **Verdict:** `' + comp.verdict + '`');
    lines.push('');
    lines.push('> ' + (en
      ? 'Disclaimer: All 3D-WAVe values are pre-bench first-order model targets (TRL 1–2 / MODEL_PASS != EXPERIMENT_PASS). 0 W SUCTION-LOCK applies strictly during closed check-valve passive hold; 0.003–0.14 W reflects periodic re-prime duty cycles.'
      : 'Opozorilo: Vse vrednosti 3D-WAVe so modelne tarče prvega reda pred klopno meritvijo (TRL 1–2 / MODEL_PASS != EXPERIMENT_PASS). 0 W pri SUCTION-LOCK velja izključno med pasivnim držanjem zaprtega ventila; 0,003–0,14 W je povprečje periodičnega dopolnjevanja podtlaka.'));
    return lines.join('\n');
  }

  return {
    TRL_STATUS: TRL_STATUS,
    CONSTANTS: CONSTANTS,
    SPHERE_CD_V: SPHERE_CD_V,
    SPHERE_TORPEDO_DRAG_TAX: SPHERE_TORPEDO_DRAG_TAX,
    HULL_MATERIALS: HULL_MATERIALS,
    MODEL_SPECS: MODEL_SPECS,
    GEO_ROWS: GEO_ROWS,
    clampFinite: clampFinite,
    getModelSpec: getModelSpec,
    computeGeometry: computeGeometry,
    computePressureHullASME: computePressureHullASME,
    computeLiftRingBEMT: computeLiftRingBEMT,
    computeSuctionLock: computeSuctionLock,
    computeFlowAndBuoyancy: computeFlowAndBuoyancy,
    computeTorpedoAUVBaseline: computeTorpedoAUVBaseline,
    evaluateMission: evaluateMission,
    compareMission: compareMission,
    simCrystal163: simCrystal163,
    simHeliumScaling: simHeliumScaling,
    simSkyLens24h: simSkyLens24h,
    simStratoEye: simStratoEye,
    formatComparisonMarkdown: formatComparisonMarkdown
  };
}));
