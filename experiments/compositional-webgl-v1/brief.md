# Frozen Brief — Rung 8 Compositional WebGL2/GLSL `micro-law` (**Mobula**, `compositional-webgl-v1`)

**Frozen before writing `v1.js`.**

## 1. Experimental Hypothesis (Testing the FormalGen Steal)
Can our lightweight FormalGen compositional mechanism registry ([`mechanism-catalog.json`](../../references/mechanism-catalog.json) + [`check-composition.mjs`](../../scripts/check-composition.mjs)) directly steer a **first-draft `micro-law` WebGL2/GLSL synthesis** (`<= 1,800 B` canonical gzip, `<= 4,500` tokens, `<= 16.6 ms` @ `60 fps`) that eliminates Rung 7 [`Aequorea`](../webgl-micro-law-v1/README.md)'s two empirically logged failure modes (`RIGID_TEARDROP_LOSES_TO_ARTICULATED` and `LATE_FTLE_RINGING_AND_CROWDING`) and climbs past `Aequorea` — and onto competitive footing with [`Aurelia`](../shared-wake-v1/README.md) (`20.9 kB`) and [`Noctiluca v2`](../predator-prey-wake-v1/README.md) (`8.6 kB`) — across blind native-video Gemini, Claude strips, and a 3-pair blind human face-off?

## 2. Compositional Pre-Flight Predictions (`check-composition.mjs --preset rung8_candidate --strict`)
- **Composed Morphisms (`6`):**
  1. `kirchhoff_pulsing_pair_compact` (`460 B`, `0.05 ms`)
  2. `kirchhoff_basin_medium` (`140 B`, `0.01 ms`)
  3. `webgl_refmap_compact_advection` (`340 B`, `0.03 ms`)
  4. `webgl_damped_obsidian_ftle_display` (`230 B`, `0.02 ms`)
  5. `webgl_flexing_winged_or_medusa_sdf` (`420 B`, `0.06 ms`)
  6. `shell_webgl_p5_scaffolding` (`190 B`, `0.01 ms`)
- **Pre-Coded Estimates:** `totalGzipBytes = 1,780 B` (`micro-law`, `<= 1,800 B`), `totalDrawMs = 0.18 ms` (`<= 16.6 ms`), `0` fatal failures, `0` warnings, `championReady: true`.
- **Resolved Rung 7 Failure Modes:** `RIGID_TEARDROP_LOSES_TO_ARTICULATED`, `LATE_FTLE_RINGING_AND_CROWDING`.
- **Auto-Synthesized Ablation Switches:** `COUPLING`, `INTER_WAKE`.

## 3. Physical & Visual System (**Mobula**)
- **Exact Circular-Basin Kirchhoff-Routh Medium (`R = 182 px`, `MV = 20`):** Two asymmetric pelagic manta-rays shed reverse-von-Kármán Lamb-Oseen vortex pairs with circle-theorem image vortices $z^* = (R^2/|z|^2) z$ and scaled cores $(R^2/|z|^2)\delta^2$, propelled purely by Newton's 3rd-law impulse, yaw torque, vortex advection, ambient vorticity, and hydro-repulsion (zero scripted trajectories).
- **Band-Limited GPU `400×400` Reference-Map & Decaying Shear Bioluminescence:** Floating-point ping-pong FBO stores gently relaxed material coordinates $\mathbf{X}_0$ (`RG`) and shear-excited cerulean mechanoluminescence (`B`). Display applies analytical Nyquist band-limiting (`exp(-k * S * S)`) to slender midnight-teal ribbons and soft-bounded wake luminescence over deep obsidian-indigo negative space, eliminating late high-frequency stair-stepping and figure-ground crowding.
- **Articulated Flexing Crescent-Winged Pelagic Rays (GLSL Curvilinear SDF):** Two `~74–82 px` translucent swimmers (warm sunlit amber-gold and coral-rose) rendered in curved body coordinates combining traveling muscular spine waves AND live turning curvature (`steer`), sweeping flapping crescent pectoral wings, slender undulating whip-tails, delicate radial anatomical veins, glowing spines, and soft Fresnel glass rims.

## 4. Hard Structural, Runtime & Grade-1 Gates
- **Tier Ceiling (`scripts/check-complexity.mjs`):** `tier === "micro-law"` (`tokenCount <= 4,500`, `gzipBytes <= 1,800`, `isPureMinification: false` vs `v1` baseline / `Aequorea v1`). Combined JS + GLSL token count logged transparently.
- **Real-Time Ceiling:** `drawMsMedian <= 16.6 ms` across 720 frames (`400×400` @ 60 fps).
- **Layer-1 Vitality (`scripts/check-vitality.mjs --strict`):** `pass: true`, `0` vetoes, `0` warnings.
- **Grade-1 Physics & Counterfactual Invariants (`check-mobula-law.mjs`):**
  - `max |∇·u| < 1e-11`, `max |u·n| < 1e-14` on `|z| = 182`, `maxVortexR < 182`, `maxSwimR < 176`.
  - Intact (`COUPLING = 1`): `minPairDist >= 34 px`, `combinedPath >= 1,400 px`, `meanPeakWakeDiv >= 50 px` (`INTER_WAKE = 1` vs `0`).
  - Severed control (`COUPLING = 0`): `0.00 px` combined swim, `0` vortices, `0` muscular phase diff vs intact.

## 5. Preregistered Selection, Title Bout & Human Face-Off
1. Author `v1.js` targeting `micro-law` directly -> render & inspect full 12s keyframes/strip -> author observation-led `v2.js` (`micro-law`) -> blind dual-family Stage 1 (`4` trials, `Gemini` MP4 + `Claude` strips) selects `W*`.
2. **Stage 2 Title Bout (`16` blind dual-family `Swap-Pair` trials):**
   - `T01`: `W*` vs `W*_control` (`COUPLING = 0`) — MUST win unanimously `4/4` `clear`.
   - `T02`: `W*` vs [`Aequorea`](../webgl-micro-law-v1/README.md) (Rung 7) — direct before/after test of the FormalGen compositional upgrade.
   - `T03`: `W*` vs [`Aurelia`](../shared-wake-v1/README.md) (Rung 5 Canvas2D).
   - `T04`: `W*` vs [`Noctiluca v2`](../predator-prey-wake-v1/README.md) (Rung 6 Canvas2D).
3. Stage a **3-pair blind human face-off** (`http://127.0.0.1:8789/`: `Mobula` vs `Aequorea`, `Aurelia`, `Noctiluca v2`) with SHA-256-sealed manifest.
