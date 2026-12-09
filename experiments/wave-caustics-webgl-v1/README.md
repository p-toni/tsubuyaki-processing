# Ladder B World 3 — `Caustica` (`experiments/wave-caustics-webgl-v1/`)

**Non-Kirchhoff WebGL2/GLSL pilot-wave optical caustics micro-law: a 2D CFL-stable damped capillary-gravity wave PDE bidirectionally coupled to six bouncing oil-droplet "walkers" sculpting sunlit champagne-gold Snell-refraction caustics across deep jade-teal water.**

![Comparison Sheet: Suminagashi vs Caustica](comparison.jpg)
*(Top: `Suminagashi` (1,065 B Kirchhoff fluid benchmark); Bottom: `Caustica v3` (1,795 B Couder-Fort pilot-wave PDE + optical refraction caustics); frames 1, 180, 360, 540, 720.)*

## Headline Metrics (`v3.js` → `caustica.mp4`)

- **Complexity (`check-complexity.mjs`):** `1,795 B` canonical gzip (`tier: "micro-law"`, `isPureMinification: false` vs `v1.js`: `-19.65%` gzip, `-17.95%` tokens), `1,678` JS tokens / `2,570` combined JS+GLSL tokens.
- **Performance (`WebGL 2.0`, 400×400 @ 60 fps, 720 frames):** `0.1 ms` median draw (`0.2 ms` p95), `0` errors.
- **Grade-1 Verifier (`check-wave-law.mjs`):** 9/9 pass — exact CFL stability (`C2 = 0.36 <= 0.45`), finite bounded wave amplitudes (`maxAbsH = 0.6267`, `hasNaN = false`), true free dissipation (`freeDecayRatio = 0.3801 < 0.5`), sustained wave energy (`meanWaveEnergy = 96.1325`) & wave-propelled walker travel (`meanWalkerPath = 534.09 px`), one-way reciprocity proof (`WAVE_FORCE = 0` gives `0.00 px` walker path with `136.40` wave energy), and exact `0` wave energy & `0` walker displacement under `COUPLING = 0`.
- **Vitality (`check-vitality.mjs --strict`):** `pass: true`, `0` vetoes, `0` warnings (`earlyL1 = 0.03168 → midL1 = 0.08615 → lateL1 = 0.09927`, `lateToPeakRatio = 1.0`, `secondHalfNoveltyL1 = 0.05949`, `varianceRetention4xTo1x = 0.937`); `COUPLING = 0` control flags `TIGHT_LOOP_OR_PLATEAU` (`overallL1 = 0.00056`, `secondHalfNoveltyL1 = 0.00033`).
- **Blind Dual-Family Swap-Pair (`selection.md`):** After honestly killing `v2.js` (`0–4` clear/clear loss vs `Suminagashi`), Retry #1 (`v3.js`) swept `COUPLING = 0` control **4/4 clear** (`0` flips) and earned a **`1–1` tie on native-video Gemini against `Suminagashi`** (including a `clear` win in `sumi_a` across `life`, `dynamics`, and `materiality`, and `2/2` unanimous `life` wins on Gemini).
- **Sealed Blind Human Face-Off ([`next-ladder-ballot.json`](../rung9-ecology-webgl-v1/next-ladder-ballot.json), `N02`):** **`Caustica` beat `Suminagashi` (`clear`, B > A)**.

## Files

- [brief.md](brief.md) — Frozen design brief.
- [v3.js](v3.js) — Promoted `1,795 B` `micro-law` winner (`caustica.mp4`).
- [v1.js](v1.js), [v2.js](v2.js) — Archived baseline and honestly killed iteration.
- [check-wave-law.mjs](check-wave-law.mjs) — Grade-1 CFL, dissipation, and bidirectional reciprocity verifier.
- [selection.md](selection.md) — Complete kill/retry and blind evaluation log.
- [result.json](result.json) — Structured metrics and SHA-256 hashes.
- [caustica.mp4](caustica.mp4) — 720-frame hardware WebGL2 render.
- [comparison.jpg](comparison.jpg) — 2×5 comparison sheet against `Suminagashi`.
