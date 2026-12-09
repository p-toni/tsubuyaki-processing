# `Nacre` — Sub-`600 B` WebGL2 Excitable Spiral-Wave PDE (`experiments/sub600-webgl-pareto-v1/`)

**Frontier:** Pareto Frontier P1 (`<= 600 B` canonical gzip WebGL2 `micro-law`)  
**Verdict:** **`HUMAN_BLIND_PARETO_CHAMPION`** (All physical, complexity, vitality, and `COUPLING = 0` ablation gates PASS; `2/2` Claude `materiality` wins vs `1,065 B` `Suminagashi` despite `0–4` overall AI prediction; **defeated `Suminagashi` clearly (`L03`, `clear`) on the SHA-256-sealed blind human ballot** in **`599 B`** — `56%` of `Suminagashi`'s size).

![Nacre v5 vs Suminagashi comparison](comparison.jpg)
*Top row: `Nacre v5` (`599 B` gzip, `0.0 ms` draw, frames 1, 180, 360, 540, 720). Bottom row: `Suminagashi` (`1,065 B` gzip).*

## Verified Metrics (`v5.js`)
- **Canonical Gzip:** **`599 B`** (`<= 600 B`, `56.2%` of `Suminagashi`, `-48.8%` vs `v1.js`, `isPureMinification: false`)
- **Tokens:** `226` JS / `646` combined JS+GLSL (`<= 1,500`)
- **Performance:** `0.0 ms` median draw (`0.1 ms` p95, `1.8 ms` max), `720` frames @ `400×400` 60 fps, `0` errors (`WebGL 2.0 Chromium`)
- **Grade-1 Verifier (`check-bz-law.mjs`):** **`5/5` PASS** — `cflLambda = 0.130 <= 0.25`, `[u, v] ∈ [0, 1]` finite, `meanFlux = 0.02509`, `lateFlux = 0.03072`, `coverage = 0.337`, `spiralCrossProduct = 41.771`, `COUPLING = 0` control exact `0`
- **Vitality (`check-vitality.mjs --strict`):** **`pass: true` (`0` vetoes, `0` warnings)** — `earlyL1 = 0.115` → `midL1 = 0.191` → `lateL1 = 0.209` (`lateToPeakRatio = 1.0`, `motionSpikiness = 1.05`); `COUPLING = 0` control fails `DEAD_STATIC` + `LATE_FREEZE`
- **Blind Swap-Pair:**
  - vs `COUPLING = 0` control: **`4/4` clear (`0` flips)** across Gemini MP4 & Claude strips
  - vs `Suminagashi` (`1,065 B`): **`2/2` unanimous Claude `materiality` wins + Gemini `materiality` tie**; `0/4` overall clear (`Suminagashi` wins 12s temporal evolution)
- **Blind Human Face-Off ([`ladder-c-pareto-ballot.json`](../volumetric-vortex-3d-v1/ladder-c-pareto-ballot.json): `OK`):** **`Nacre` (`599 B`, `0.0 ms`) defeated `Suminagashi` (`1,065 B`) clearly (`L03`, `clear`)**, overriding the `0–4` AI overall prediction and establishing a verified sub-`600 B` WebGL2 Pareto champion.

## Files
- Frozen specification: [brief.md](brief.md)
- Winner candidate (`599 B`): [v5.js](v5.js) (readable baseline: [v1.js](v1.js))
- Grade-1 verifier: [check-bz-law.mjs](check-bz-law.mjs)
- Rendered artifact: [nacre.mp4](nacre.mp4) (`sha256: a2c21f7ac6d4db0c74e302127ed494dbad224046dac98d3db893e04f95f25c09`)
- Structured results & selection log: [result.json](result.json), [selection.md](selection.md)
