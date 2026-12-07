# Aequorea — Rung 7 WebGL2/GLSL `micro-law` (`webgl-micro-law-v1`)

Can GPU continuum scalar advection (`400×400` `FLOAT` / `HALF_FLOAT` ping-pong framebuffers in WebGL2/GLSL) achieve high-resolution *suminagashi* marbling, real-time **`60 fps`** execution (`0.1 ms` median draw), **AND** strict **`micro-law`** source compression (`<= 4,500` tokens, `<= 1,800 B` gzip, `isPureMinification: false`) in one coupled living-physics sketch?

**Yes — with a clear, falsifiable boundary:** **`Aequorea` (`v2.js`)** hits `1,797 B` gzip (`1,626` JS tokens, `2,599` combined JS+GLSL tokens, `0.1 ms` median draw — `350–500×` faster than CPU Canvas2D MacCormack), sweeps passive [`Suminagashi`](../continuum-flow-v1/README.md) **`4/4`** across both blind AI judge families **and wins `F02` under strictly blind human evaluation**, while [`Aurelia`](../shared-wake-v1/README.md) (`F01`) and [`Noctiluca v2`](../predator-prey-wake-v1/README.md) (`F03`) retain human and Gemini (`3/3` agreement) preference over Claude's `1-fps` strip preference (`1/3`) due to articulated swimmer morphology and cleaner late negative space.

> **[Watch `aequorea.mp4`](./aequorea.mp4)** · [`v2.js` (`1,797 B` gzip)](./v2.js) · [`v1.js` (`3,207 B` baseline)](./v1.js) · [`brief.md`](./brief.md) · [`selection.md`](./selection.md) · [`result.json`](./result.json) · [`check-webgl-law.mjs`](./check-webgl-law.mjs) · [`human-faceoff-ballot.json`](./human-faceoff-ballot.json) · [`human-faceoff-manifest.json`](./human-faceoff-manifest.json)

![Aequorea Title Bout Comparison Grid](./comparison.jpg)
*Row 1: `Noctiluca v2` · Row 2: `Suminagashi` · Row 3: **`Aequorea` (`W* = v2.js`, `1,797 B` gzip, `0.1 ms`/frame)** · Row 4: `Aequorea` causal control (`COUPLING = 0`). Columns sampled at `00:00`, `00:03`, `00:06`, `00:09`, `00:11`.*

---

## 1. Architecture: Kirchhoff-Routh + Lagrangian Reference-Map FTLE in GLSL

`v1.js` tested a multi-pass Eulerian MacCormack shader alongside CPU micro-plankton (`3,866` tokens, `3,207 B` gzip, `lab-study`). Distilling to `micro-law` (`v2.js`, Option-1 deletion of the CPU plankton layer documented in [`selection.md`](./selection.md)) unifies GPU physics display into a single 3-mode WebGL2 shader (`uP = 0, 1, 2`) backed by `20` Kirchhoff-Routh basin vortices:

1. **Exact Circular-Basin Kirchhoff-Routh Fluid (`R = 182 px`)**:
   - Two translucent, veined asymmetric swimmers shed reverse-von-Kármán thrust vortex pairs on muscular tail reversals into a circular buffer (`MV = 20` point vortices with Lamb-Oseen core viscosity growth and exact circle-theorem image vortices $z^* = (R^2 / |z|^2) z$ with scaled core $(R^2 / |z|^2)\,\delta^2$).
   - Swimmers experience Newton's 3rd-law shedding kick, differential yaw torque, vortex advection + ambient vorticity turning, and near-field hydro-collision repulsion (`minPairDist = 53.97 px`), with zero scripted trajectories.
2. **GPU `400×400` Lagrangian Reference-Map Advection (`RG`) + Mechanoluminescence (`B`)**:
   - Pass `uP = 0` initializes material reference coordinates $\mathbf{X}_0 = \mathbf{p}/200$ inside floating-point FBO `fb[0]`.
   - Pass `uP = 1` performs an RK2 semi-Lagrangian backward lookup along the exact GLSL Biot-Savart image-vortex velocity field (`fld`) and accumulates shear-excited cerulean luminescence in `B`.
   - Pass `uP = 2` evaluates *suminagashi* mineral bands directly on distorted $\mathbf{X}_0$, computes **analytical Finite-Time Lyapunov Exponent (FTLE)** stretching magnitude $S = |\nabla_x \mathbf{X}_0|_1$ for crisp gold transport ridges, and composites both veined swimmer SDFs in one GPU pass.

---

## 2. Structural Budget & Compression Verification

Measured with [`check-complexity.mjs`](../../scripts/check-complexity.mjs):

| Artifact | Tier | Non-empty lines | Tokens | Canonical bytes | Gzip bytes | Reduction vs `v1` | `isPureMinification` |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| [`v1.js`](./v1.js) | `lab-study` | `365` | `3,866` | `9,535 B` | `3,207 B` | `—` | `—` |
| [`v2.js` (`W*`)](./v2.js) | **`micro-law`** | **`76`** | **`1,626`** *(2,599 incl. GLSL tokens)* | **`3,822 B`** | **`1,797 B`** | **`-57.9%` tokens / `-44.0%` gzip** | **`false`** |

Deterministic Chromium ANGLE Metal WebGL2 rendering (`400×400`, `720` frames @ `60 fps`):
- `glVersion`: `WebGL 2.0 (OpenGL ES 3.0 Chromium)` (`EXT_color_buffer_float` + `OES_texture_float_linear`)
- `drawMsMedian`: **`0.1 ms`** (`p95: 0.1 ms`, `max: 0.7 ms`, `errors: []`)

---

## 3. Grade-1 Physics & Causal Control (`check-webgl-law.mjs`)

| Metric | Intact (`COUPLING = 1`) | Control (`COUPLING = 0`) | Threshold / Note |
| --- | ---: | ---: | --- |
| `max \|∇·u\|` (4th-order Richardson, `h = 1e-3`) | **`2.19e-12`** | `—` | `< 1e-11` PASS |
| `max \|u·n\|` on basin wall `\|z\| = 182` | **`3.66e-15`** | `—` | `< 1e-14` PASS |
| Max vortex radius / Max swimmer radius | `175.00` / `144.00 px` | `—` | `< 182` / `< 176 px` PASS |
| Minimum swimmer pair separation | **`53.97 px`** | `—` | `>= 34 px` PASS |
| Combined swimmer path (`720` frames) | **`3,355.54 px`** (`1,583.87 + 1,771.67`) | **`0.00 px`** | `>= 1,400 px` intact / `= 0` control PASS |
| Inter-organism cross-wake deflection (`INTER_WAKE = 1 vs 0`) | **`241.24 px`** mean peak (`277.13 / 205.34`) | `—` | `>= 50 px` PASS |
| Total shed vortices / muscular phase diff vs intact | `80` | **`0` / `0` rad diff** | `0` vortices, `0` phase diff PASS |

Layer-1 [`check-vitality.mjs --strict`](../../scripts/check-vitality.mjs):
- `aequorea.mp4` (`v2.js`): **`pass: true`** (`0` vetoes, `0` warnings; `overallL1 = 0.09177`, `lateToPeakRatio = 0.981`, `secondHalfNoveltyL1 = 0.13633`, `varianceRetention4xTo1x = 0.924`).
- `v2-control.mp4` (`COUPLING = 0`): flagged **`TIGHT_LOOP_OR_PLATEAU`** (`overallL1 = 0.00082`, `secondHalfNoveltyL1 = 0.00030`).

---

## 4. Blinded Dual-Family Title Bout (`16` Trials, `0` Order Flips)

Every head-to-head matchup ran across both swapped presentation orders `(A,B)` and `(B,A)` on **Gemini** (native `60 fps` `.mp4`) and isolated **Claude** (`1-fps` `4×3` `.jpg` strips):

| Bout | Opponent | Gemini Verdict (`.mp4`) | Claude Verdict (`1 fps` strips) | Net Outcome |
| --- | --- | --- | --- | --- |
| `T01` | `v2-control` (`COUPLING = 0`) | **`Aequorea` (`clear`/`clear`)** | **`Aequorea` (`clear`/`clear`)** | **Unanimous `4/4` Win** |
| `T02` | [`Suminagashi`](../continuum-flow-v1/README.md) (`1,065 B`) | **`Aequorea` (`slight`/`slight`)** | **`Aequorea` (`slight`/`clear`)** | **Unanimous `4/4` Win** |
| `T03` | [`Aurelia`](../shared-wake-v1/README.md) (`micro-law`, `20.9 kB` Canvas2D) | **`Aurelia` (`clear`/`clear`)** | **`Aequorea` (`slight`/`clear`)** | **`1–1` Family Split** |
| `T04` | [`Noctiluca v2`](../predator-prey-wake-v1/README.md) (`lab-study`, `8.6 kB` Canvas2D) | **`Noctiluca` (`clear`/`clear`)** | **`Aequorea` (`slight`/`slight`)** | **`1–1` Family Split** |

### 5. Blind Human Face-Off (`F01–F03`) & Honest Synthesis

Unsealing the strictly blind 3-pair human ballot ([`human-faceoff-ballot.json`](./human-faceoff-ballot.json)) against its SHA-256-verified manifest ([`human-faceoff-manifest.json`](./human-faceoff-manifest.json), `136949d29ae6113c78f803fe1a9df5a656acd675a51509124339bbf1bb3cd830`):

| Pair | Matchup (`A` vs `B`) | Human Choice | Winner | Gemini (`.mp4`) | Claude (`1 fps`) |
| --- | --- | --- | --- | --- | --- |
| `F01` | `Aequorea` vs `Aurelia` | `B` | **[`Aurelia`](../shared-wake-v1/README.md)** | `Aurelia` (match) | `Aequorea` (disagree) |
| `F02` | `Suminagashi` vs `Aequorea` | `B` | **`Aequorea`** | `Aequorea` (match) | `Aequorea` (match) |
| `F03` | `Aequorea` vs `Noctiluca v2` | `B` | **[`Noctiluca v2`](../predator-prey-wake-v1/README.md)** | `Noctiluca v2` (match) | `Aequorea` (disagree) |

1. **Throughput, Compression & `Suminagashi` Dethroned:** Moving advection to GPU WebGL2 (`v2.js`) hit **`0.1 ms`/frame** inside **`1,797 B` gzip** (`micro-law`) and **defeated passive [`Suminagashi`](../continuum-flow-v1/README.md) across Gemini, Claude, AND blind human evaluation (`F02`)** while proving exact Kirchhoff-Routh physics and `INTER_WAKE` causality.
2. **Gemini (`3/3`) Beat Claude Strips (`1/3`) on Human Alignment:** Blind human evaluation matched native-video **Gemini `3/3` (`100%`)** and disagreed with Claude `1-fps` contact strips on both articulated-organism comparisons (`1/3` = `33.3%`). Just as Gemini flagged, [`Aurelia`](../shared-wake-v1/README.md) (`F01`) and [`Noctiluca v2`](../predator-prey-wake-v1/README.md) (`F03`) win in motion because flexing multi-segment bells/wings and deliberate dark negative space read more organically than `36`-px teardrop SDFs inside dense late-frame FTLE marbling.
3. **Clear Next Architectural Target:** Rung 7 solved GPU speed (`0.1 ms`) and `micro-law` budget (`1,797 B`); the remaining gap to beat `Noctiluca v2` (`8.6 kB`) and `Aurelia` (`20.9 kB`) on human preference is **multi-segment flexing silhouette shaders + bounded FTLE density** inside `1,800 B`.
