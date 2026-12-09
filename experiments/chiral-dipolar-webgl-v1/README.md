# Ladder B World 2 — `Chiralis` (`experiments/chiral-dipolar-webgl-v1/`)

**Non-Kirchhoff WebGL2/GLSL chiral active-matter micro-law: 64 bipolar self-assembling magnetic dipoles with exact Newton-3rd-law odd-viscosity forces sculpting a 3D specular advected molten-bronze & sapphire ferrofluid relief.**

![Comparison Sheet: Suminagashi vs Chiralis](comparison.jpg)
*(Top: `Suminagashi` (1,065 B Kirchhoff fluid benchmark); Bottom: `Chiralis v3` (1,762 B bipolar chiral active dipoles + 3D ferrofluid relief); frames 1, 180, 360, 540, 720.)*

## Headline Metrics (`v3.js` → `chiralis.mp4`)

- **Complexity (`check-complexity.mjs`):** `1,762 B` canonical gzip (`tier: "micro-law"`, `isPureMinification: false` vs `v1.js`), `1,150` JS tokens / `2,246` combined JS+GLSL tokens.
- **Performance (`WebGL 2.0`, 400×400 @ 60 fps, 720 frames):** `0.1 ms` median draw (`0.2 ms` p95), `0` errors.
- **Grade-1 Verifier (`check-chiral-law.mjs`):** 7/7 pass — exact internal force antisymmetry (`maxForceSum = 6.73e-15 < 1e-12`), steric non-overlap (`minPairDist = 8.99 >= 3.5`), emergent chain alignment gain **`+0.508`** (`0.6961` vs `0.1881`), chiral swirl order `0.7346`, pairwise trajectory divergence `139.26 px`, and exact `0` internal force & torque perturbation under `COUPLING = 0`.
- **Vitality (`check-vitality.mjs --strict`):** `pass: true`, `0` vetoes, `0` warnings (`lateToPeakRatio = 1.0`, `secondHalfNoveltyL1 = 0.05901`, `varianceRetention4xTo1x = 0.881`); `COUPLING = 0` uncoupled control triggers `TIGHT_LOOP_OR_PLATEAU` (`secondHalfNoveltyL1 = 0.00193`).
- **Blind Dual-Family Swap-Pair (`selection.md`):** After honestly killing `v2.js` (`0–4` clear/clear loss vs `Suminagashi`), Retry #1 (`v3.js`) swept `COUPLING = 0` control **4/4 clear** (`0` flips) and broke unanimous clear/clear loss against `Suminagashi` (Claude `sumi_b` `slight`).
- **Sealed Blind Human Face-Off ([`next-ladder-ballot.json`](../rung9-ecology-webgl-v1/next-ladder-ballot.json), `N04`):** **`Chiralis` beat `Suminagashi` (`clear`, A > B)**.

## Files

- [brief.md](brief.md) — Frozen design brief.
- [v3.js](v3.js) — Promoted `1,762 B` `micro-law` winner (`chiralis.mp4`).
- [v1.js](v1.js), [v2.js](v2.js) — Archived baseline and honestly killed iteration.
- [check-chiral-law.mjs](check-chiral-law.mjs) — Grade-1 Newton-3rd-law antisymmetry, chain-order, and ablation verifier.
- [selection.md](selection.md) — Complete kill/retry and blind evaluation log.
- [result.json](result.json) — Structured metrics and SHA-256 hashes.
- [chiralis.mp4](chiralis.mp4) — 720-frame hardware WebGL2 render.
- [comparison.jpg](comparison.jpg) — 2×5 comparison sheet against `Suminagashi`.
