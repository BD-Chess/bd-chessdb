# 8zTrade Morning Judge — hosted live observer

BD requested a Judge beside R1 and R2, reading their paper-trading results. The canonical route is `/8zt/judge/`; the requested `/8zT/Judge/index.html` is subject to the site's normal canonicalization.

## Scope and accounting

The calculator preserves the standalone Morning Judge's SL/EN audit, CSV/TSV/JSON input, hidden-tail checks, explicit cost scenarios, exposure normalization, Student/HAC diagnostics, Holm correction and paper-test decision gates. Each accounting metric can now remain visible when unrelated live fields are unavailable. Missing fields still prevent PASS; unknown turnover never becomes zero.

The live bridge observes an unlocked arena in the same browser profile and origin. R1 uses its existing JS leaderboard snapshot; R2 observes existing Worker responses without changing arguments, transfer lists or commands. The bridge sends no broker command, starts no arena, resets no account and never reloads a running page.

Only PRIMARY R2 accounts are imported. Per-row lanes are decoded independently, including C2's default LANE_0 while other slots can use LANE_1. N_closed comes from the R2 TimeGrid campaign count. Realized gross, funding, fees, cash, equity and unrealized MTM are separate quantities.

R1 per-strategy capital and leverage overrides are respected. R1's LANE_0 is a legacy table label, not a claim of execution parity with R2. R1 run start is unavailable. R2 wall duration comes from the documented session timestamp and includes setup/warmup; it does not prove uninterrupted market coverage.

Current telemetry lacks complete fill turnover, mean gross exposure, per-leg gross losses and the full equity time series. Those inputs remain unknown. The source f* column is explicitly arena-reported, separate from the Judge's independently calculated f*. Scalar TimeGrid LCB and repeated telemetry snapshots are never converted into invented independent statistical samples.

## Trust boundary and operation

`arena-bridge.js` is loaded before the protected bootstrap in both arena shells. It publishes only after `__8Z_SHIELD_BOOT_STATUS__` confirms unlock and WASM hash verification. Existing encrypted envelopes, salts, AAD, wraps and cipher text remain unchanged. No engine implementation, password, key or WASM bytes are published by the bridge.

Communication uses the origin-scoped BroadcastChannel `8ztrade-morning-judge-v1`, with client/instance IDs, bounded packets and monotonic transport/epoch checks. This is a same-origin browser capability, not a remote authenticated data API. Different browser profiles, origins or devices do not share results. A separate public server does not collect the account data.

Live data remains in memory. Selecting **Freeze snapshot for audit** stops the Judge's updates and allows manual completion; neither arena receives a freeze command. Frozen/manual reviews use the disclosed browser-local storage and can be exported. A second same-release tab is listed separately and cannot silently replace the selected source. Source age and event age are separate; frozen/background/stopped telemetry is marked stale.

Already-open tabs from before deployment do not acquire the bridge retroactively. Preserve the running overnight test, export its results, and use manual import. Native R1 Audit JSON and exported Judge source snapshots are accepted; use LEADERBOARD CSV for R2 because its session Audit JSON does not contain final open MTM. R1 export capital is explicitly derived from the ledger, and absent per-slot leverage/duration remain unknown. The bridge is active after the arena's next ordinary load and unlock. A new arena tab starts its own session.

## Files and validation

- `public/8ZT/judge/index.html`: calculator and live panel.
- `public/8ZT/judge/live-judge.js`: bounded receiver and snapshot controls.
- `public/8ZT/judge/arena-bridge.js`: passive ABI adapters and arena link.
- `public/8ZT/r1/index.html`, `public/8ZT/r2/index.html`: one observer reference each; protected content unchanged.
- `public/8ZT/index.html`: Judge link beside arena versions.
- `tests/test_8zt_morning_judge_live.cjs`: 93 deterministic Node tests, including the original 51 mathematical/import tests.

Run from the repository root:

```bash
node tests/test_8zt_morning_judge_live.cjs
node --check public/8ZT/judge/arena-bridge.js
node --check public/8ZT/judge/live-judge.js
```

Tests cover numerical reference values, no false PASS from incomplete evidence, protected-envelope identity, locked non-publication, Worker pass-through, unchanged buffers, per-engine capital, R2 lane/campaign mapping, replay labels, stale/duplicate messages, profile/reset epochs, separate tabs, freeze semantics and string escaping. The harness uses Node VM and controlled browser-object models. It is not a real-browser or actual overnight-profit acceptance test.

The page is noindex, matching the research-arena navigation scope. Publication uses the existing main → GitHub Actions → prebuilt Netlify publisher. Native Netlify builds remain Stopped. Production acceptance is separate from local tests and requires the current READY deployment, its release marker and live asset checks.

Authorship: concept and mandate Bojan Dobrečevič (BD); implementation and review OpenAI assistant, 2026-12-11. Baseline main: `1bf77e627516c36ab0b5a0dc09a099260c6f84c4`.
