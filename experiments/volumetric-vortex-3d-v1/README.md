# Ladder C World C1 — `Vortica` (`experiments/volumetric-vortex-3d-v1/`)

**True 3D WebGL2/GLSL vortex-filament hydrodynamics micro-law: two closed 3D vortex rings evolving strictly under the regularized Rosenhead-Moore Biot-Savart law (exact solenoidal closure, `< 1%` 3D impulse drift, double Helmholtz leapfrogging), raymarched as a $C^\infty$ smooth translucent glass/ceramic isosurface casting live 3D colored caustic shadows onto a sunlit studio floor.**

![Comparison Sheet: Suminagashi vs Vortica](comparison.jpg)
*(Top: `Suminagashi` (1,065 B 2D fluid); Bottom: `Vortica v5` (1,791 B true 3D Biot-Savart raymarching); frames 1, 180, 360, 540, 720.)*

## Headline Metrics (`v5.js` → `vortica.mp4`)

- **Complexity (`check-complexity.mjs`):** `1,791 B` canonical gzip (`tier: "micro-law"`, `isPureMinification: false` vs `v1.js`: `-24.65%` gzip), `1,208` JS tokens / `2,374` combined JS+GLSL tokens.
- **Performance (`WebGL 2.0`, 400×400 @ 60 fps, 720 frames):** `0.2 ms` median draw (`0.3 ms` p95) for 60-step 3D raymarching + colored shadow projection, `0` errors.
- **Grade-1 3D Verifier (`check-vortex3d-law.mjs`):** 8/8 pass — exact closed-loop vorticity closure (`1.01e-15`), exact 3D incompressibility (`maxDiv3D = 7.37e-12 < 1e-11`), 3D fluid linear impulse conservation (**`0.971%` drift** across 720 frames), active 3D self-propulsion (`centroidTravel = 3.5432` radii), mutual 3D leapfrog/braiding deflection (`1.9981` radii under `INTER_RING = 1` vs `0`), and exact `0` travel & divergence under `COUPLING = 0`.
- **Vitality (`check-vitality.mjs --strict`):** `pass: true`, `0` vetoes, `0` warnings (`lateToPeakRatio = 0.964`, `varianceRetention4xTo1x = 0.975`); `COUPLING = 0` control fails with `DEAD_STATIC`.
- **Blind Dual-Family Swap-Pair (`selection.md`):** After honestly killing `v3.js` and `v4.js`, Retry #2 (`v5.js`) swept `COUPLING = 0` control **4/4 clear** (`0` flips) and broke unanimous clear/clear loss vs `Suminagashi` (Claude `sumi_b` `slight` with `composition` win; Gemini `sumi_b` `dynamics` tie).
- **Blind Human Face-Off ([`ladder-c-pareto-ballot.json`](ladder-c-pareto-ballot.json), [`ladder-c-pareto-manifest.json`](ladder-c-pareto-manifest.json): `OK`):** **`Vortica` (`1,791 B`, `0.2 ms`) defeated Rung 9 Champion `Glaucus` (`1,799 B`, `0.4 ms`) clearly (`L02`, `clear`)**, becoming the **new overall `micro-law` champion** of the repository.

## Files

- [brief.md](brief.md) — Frozen design brief.
- [v5.js](v5.js) — Promoted `1,791 B` `micro-law` winner (`vortica.mp4`).
- [v1.js](v1.js), [v2.js](v2.js), [v3.js](v3.js), [v4.js](v4.js) — Archived baseline and honestly killed iterations.
- [check-vortex3d-law.mjs](check-vortex3d-law.mjs) — Grade-1 3D Biot-Savart closure, 3D divergence, linear impulse, and ablation verifier.
- [selection.md](selection.md) — Complete kill/retry and blind evaluation log.
- [result.json](result.json) — Structured metrics and SHA-256 hashes.
- [vortica.mp4](vortica.mp4) — 720-frame hardware WebGL2 3D render.
- [comparison.jpg](comparison.jpg) — 2×5 comparison sheet against `Suminagashi`.
- [ladder-c-pareto-manifest.json](ladder-c-pareto-manifest.json), [ladder-c-pareto-manifest.json.sha256](ladder-c-pareto-manifest.json.sha256), [ladder-c-pareto-ballot.json](ladder-c-pareto-ballot.json) — SHA-256-sealed blind human ballot (`L01–L04`, `3/4` new frontier wins).
