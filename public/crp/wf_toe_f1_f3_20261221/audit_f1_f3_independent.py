#!/usr/bin/env python3
"""
Independent equation, control, gauge-resolution, and JSON-output audit for
WF-ToE / AC-WFP F1-F3 (run_wf_toe_f1_f3.py -> wf_toe_f1_f3_results_20261221.json).
"""
import hashlib
import json
import math
from pathlib import Path

import numpy as np
from scipy import integrate

BASE = Path(__file__).resolve().parent
RES_PATH = BASE / "results" / "wf_toe_f1_f3_results_20261221.json"
SCRIPT_PATH = BASE / "run_wf_toe_f1_f3.py"


def k_cross_metrics(r, a=50.0, half_w=90):
    xs = np.arange(-half_w, half_w + 1, dtype=np.float64)
    X, Y = xs[:, None], xs[None, :]
    b = r * a
    def g2(sign):
        cov = np.array([[a, sign * b], [sign * b, a]], dtype=np.float64)
        ic = np.linalg.inv(cov)
        G = np.exp(-0.5 * (ic[0, 0] * X * X + 2 * ic[0, 1] * X * Y + ic[1, 1] * Y * Y))
        return G / np.sum(G)
    P = 0.5 * (g2(+1.0) + g2(-1.0))
    # 45 deg excess kurtosis
    U = (X + Y) / math.sqrt(2.0)
    m2 = float(np.sum(P * U * U))
    m4 = float(np.sum(P * (U ** 4)))
    k45 = m4 / (3.0 * m2 * m2) - 1.0
    # 2x2 filter + E_Gauss_full (== E_Gauss_iso since Cov = (a+0.25) I_2)
    Pp = np.pad(P, ((1, 1), (1, 1)))
    Pt = 0.25 * (Pp[:-1, :-1] + Pp[1:, :-1] + Pp[:-1, 1:] + Pp[1:, 1:])
    x_pad = np.concatenate([[xs[0] - 1.0], xs, [xs[-1] + 1.0]])
    xt = 0.5 * (x_pad[:-1] + x_pad[1:])
    Xt, Yt = xt[:, None], xt[None, :]
    s2 = float(np.sum(Pt * Xt * Xt))
    Giso = np.exp(-0.5 * (Xt * Xt + Yt * Yt) / s2)
    Giso /= np.sum(Giso)
    e_full = 0.5 * float(np.sum(np.abs(Pt - Giso)))
    return k45, e_full


def main():
    d = json.loads(RES_PATH.read_text(encoding="utf-8"))
    res_sha = hashlib.sha256(RES_PATH.read_bytes()).hexdigest()
    scr_sha = hashlib.sha256(SCRIPT_PATH.read_bytes()).hexdigest()
    checks = []

    # 1. F1 independent equation audit
    f1 = d["F1"]
    for row in f1["rows"]:
        p = row["p"]
        exact_ratio = 2.0 ** (1.0 / p - 0.5)
        assert abs(row["norm_ratio_45_num"] - exact_ratio) < 1e-14
        assert row["eps_p90_signed_perm"] < 1e-14
    # Exact Laplace MI via scipy.integrate.quad
    H_S_exact, _ = integrate.quad(lambda s: -0.5 * (1 + s) * math.exp(-s) * math.log(0.25 * (1 + s) * math.exp(-s)), 0, 50, epsabs=1e-13, epsrel=1e-13)
    I_p1_exact = 2.0 * (H_S_exact - 0.5 * math.log(2.0)) - 2.0 * (math.log(2.0) + 1.0)
    p1_rel = abs(f1["rows"][0]["I_45_nats"] - I_p1_exact) / I_p1_exact
    assert p1_rel < 1e-6, f"p=1 MI rel err {p1_rel}"
    assert f1["summary"]["p2_eps_norm_45"] < 1e-14
    assert abs(f1["summary"]["p2_I_45_nats"]) < 1e-12
    checks.append(("F1_EQUATIONS_AND_CONTROLS", "PASS", f"p2_norm={f1['summary']['p2_eps_norm_45']:.2e}, p2_MI={f1['summary']['p2_I_45_nats']:.2e}, p1_MI_rel_err={p1_rel:.2e}, P90_max={f1['summary']['max_p90_signed_perm_err_all_p']:.2e}"))

    # 2. F2 independent cell-area & expander audit
    f2 = d["F2"]
    assert abs(f2["triangular_isotropic"]["120"]["A_cell"] - math.sqrt(3.0) / 2.0) < 1e-14
    assert abs(f2["triangular_isotropic"]["120"]["pi_hat"] - math.pi) / math.pi < 1e-4
    # Verify without A_cell gives (2/sqrt(3)) * pi
    ratio_unnorm = f2["triangular_isotropic"]["120"]["pi_hat_without_Acell"] / f2["triangular_isotropic"]["120"]["pi_hat"]
    assert abs(ratio_unnorm - 2.0 / math.sqrt(3.0)) < 1e-12
    aniso_eta = f2["square_anisotropic_ellipse"]["120"]["eta_D"]
    assert abs(aniso_eta - 3.0) < 1e-6, f"aniso_eta={aniso_eta}"
    # Check expander d_s increases strictly before mixing (t=2..20)
    ds_exp = [r["d_s"] for r in f2["expander_k4_control"]["pre_mixing_trajectory"] if r["before_mixing"]]
    assert all(ds_exp[i] < ds_exp[i + 1] for i in range(len(ds_exp) - 1)), "Expander d_s not strictly increasing"
    checks.append(("F2_DIFFUSION_CELL_AREA_EXPANDER", "PASS", f"sq_pi={f2['square_isotropic']['120']['pi_hat']:.6f}, tri_pi={f2['triangular_isotropic']['120']['pi_hat']:.6f}, aniso_eta=3.000, exp_t_mix={f2['expander_k4_control']['t_mix_TV_le_025']}, exp_ds_t20={ds_exp[-1]:.3f}"))

    # 3. F3 unit tests, 3a factorization, 3b analytic zero
    u = d["F3"]["unit_tests_and_ir_uv"]
    assert u["max_full_dm_vs_renewal_err_t1_to_6"] < 1e-15
    assert u["max_mirror_sym_err_t1_to_6"] < 1e-15
    assert u["gap_err_at_k0"] == 0.0 and u["kx_ky_diff_iso_at_1e-5"] == 0.0
    for row in d["F3"]["arm3_axb_3a_3b"]["arm_3a"]:
        for st in row["steps"]:
            assert abs(st["delta_W4_pos_spin"] - st["delta_w"] * st["TV_pos_spin"]) < 1e-14
            assert abs(st["delta_W4_pos"] - st["delta_w"] * st["TV_pos"]) < 1e-14
    for row in d["F3"]["arm3_axb_3a_3b"]["arm_3b"]:
        assert row["rigorous_riesz_thorin"]["analytic_zero_pass"]
        assert row["empirical_tight"]["analytic_zero_pass"]
    checks.append(("F3_UNIT_ARMS_1_2_3", "PASS", f"dm_vs_ren={u['max_full_dm_vs_renewal_err_t1_to_6']:.2e}, 3a_fact_err<1e-14, 3b_analytic_zero=PASS"))

    # 4. Exact K_cross(r) gauge resolution limit scan
    r_grid = [0.05, 0.10, 0.15, 0.1983, 0.2236, 0.25, 0.30, 0.3162, 0.35, 0.38, 0.40, 0.45, 0.50, 0.55]
    scan = []
    for r in r_grid:
        k45, ef = k_cross_metrics(r)
        scan.append({"r": r, "theory_r2": round(r * r, 6), "meas_k45": round(k45, 6), "E_Gauss_full": round(ef, 6)})

    # Binary search exact r thresholds where E_Gauss_full hits 0.035 and 0.070
    def solve_r_for_e(target):
        lo, hi = 0.0, 0.9
        for _ in range(35):
            mid = 0.5 * (lo + hi)
            _, ef = k_cross_metrics(mid)
            if ef < target:
                lo = mid
            else:
                hi = mid
        return 0.5 * (lo + hi)

    r_tv_035 = solve_r_for_e(0.035)
    r_tv_070 = solve_r_for_e(0.070)
    r_kurt_005 = math.sqrt(0.05)
    r_kurt_010 = math.sqrt(0.10)

    # 5. Apply resolution-limit classification rule to 4b across all gammas & windows
    arm4_verdicts = {}
    for g in ("0.1", "0.2", "0.4"):
        blk = d["F3"]["arm4_quantum_split_step"]["isotropic_4a_4b"][g]
        arm4_verdicts[g] = {}
        for wname, kc_key in (("primary_40_60_90", "gauge_emp_90_K_cross"), ("extended_64_96_144", "gauge_emp_144_K_cross")):
            w = blk[wname]
            kc = blk[kc_key]
            b4 = w["4b_mix"]
            a4 = w["4a_plus"]
            if not b4["stationary_pass"]:
                v_4b = "INCONCLUSIVE_NONSTATIONARY"
            else:
                # Check if locked gauge can distinguish K_cross(r_*) from single Gaussian
                can_resolve_kurt = (kc["kurt_gate"] == "KURTOSIS_FAIL")
                can_resolve_tv = (kc["gauss_full_gate"] == "2D_GAUSS_FAIL")
                if not (can_resolve_kurt or can_resolve_tv):
                    v_4b = "INCONCLUSIVE_BELOW_GAUGE_RESOLUTION_LIMIT"
                else:
                    v_4b = "RESOLVED"
            arm4_verdicts[g][wname] = {
                "4a_rho_xy": round(a4["rho_xy_t_end"], 4),
                "4a_eta_D": round(a4["eta_D_t_end"], 4),
                "4a_verdict": "INCONCLUSIVE_NONSTATIONARY" if not a4["stationary_pass"] else f"{a4['gates']['isotropy']} + {a4['gates']['gauss_full']}",
                "4b_eta_D": round(b4["eta_D_t_end"], 6),
                "4b_k45_meas": round(b4["kurt_by_angle_t_end"]["45"], 4),
                "4b_k45_cross_floor_r2": round(kc["theory_kappa_45"], 4),
                "4b_E_full": round(b4["E_Gauss_full_t_end"], 5),
                "K_cross_emp_E_full": round(kc["E_Gauss_full"], 5),
                "4b_single_gauss_vs_cross_verdict": v_4b,
            }

    audit_out = {
        "results_json_sha256": res_sha,
        "script_sha256": scr_sha,
        "audit_checks": checks,
        "k_cross_resolution_limits": {
            "r_kurt_pass_ceiling_0.05": round(r_kurt_005, 5),
            "r_kurt_fail_floor_0.10": round(r_kurt_010, 5),
            "r_E_full_pass_ceiling_0.035": round(r_tv_035, 5),
            "r_E_full_fail_floor_0.070": round(r_tv_070, 5),
            "scan": scan,
        },
        "arm4_final_verdicts": arm4_verdicts,
    }
    out_p = BASE / "results" / "wf_toe_f1_f3_independent_audit_20261221.json"
    out_p.write_text(json.dumps(audit_out, indent=2), encoding="utf-8")
    print(json.dumps(audit_out, indent=2))
    print(f"AUDIT SAVED: {out_p} (SHA-256={hashlib.sha256(out_p.read_bytes()).hexdigest()})")


if __name__ == "__main__":
    main()
