# Frozen Brief — Rung 9 Ladder A Boss Fight (**Glaucus**, `rung9-ecology-webgl-v1`)

**Frozen before writing `v1.js`.**

## 1. Thesis & Objective
Synthesize ONE strict **`micro-law`** (`<= 1,800 B` canonical gzip, `<= 4,500` tokens, `isPureMinification: false`, `drawMsMedian <= 2.0 ms` @ `400×400` 60 fps WebGL2/GLSL) living-physics ecosystem that unites all three blind-human-validated pillars from Rungs 6–8:
1. **Dual-tone warm/cool band-limited *suminagashi* marbling** — restoring Rung 7 [`Aequorea`](../webgl-micro-law-v1/README.md)'s sunlit amber-ochre + deep cerulean calligraphic richness without Nyquist stair-stepping and without the `atan(y,x)` origin pinch.
2. **Soft-rimmed, flexing translucent pelagic rays** — Rung 8 [`Mobula`](../compositional-webgl-v1/README.md)'s curvilinear wings, radial veins, and undulating whip-tails with feathered translucent edges instead of harsh bright white outlines.
3. **True third-scale GPU schooling ecology (`72` glowing lanternfish)** — flow-advected champagne-ivory micro-prey with live bow-wake sensory vacuole evasion (`SENSORY = 1` vs `0`) around both swimming predators.

## 2. Compositional Pre-Flight (`check-composition.mjs --preset rung9_candidate --strict`)
- **Composed Morphisms (`6`):** `rung9_kirchhoff_ecology_driver` (`550 B`) + `kirchhoff_basin_medium` (`140 B`) + `webgl_refmap_compact_advection` (`340 B`) + `webgl_dualtone_obsidian_refmap_display` (`240 B`) + `webgl_soft_feathered_manta_sdf` (`330 B`) + `shell_webgl_p5_scaffolding` (`190 B`) = **`1,790 B`** predicted gzip (`0.40 ms` draw).
- **Auto-Synthesized Ablation Switches:** `COUPLING`, `INTER_WAKE`, `SENSORY`.

## 3. Hard Structural, Runtime & Grade-1 Gates
- **Complexity (`scripts/check-complexity.mjs`):** `tier === "micro-law"`, `gzipBytes <= 1,800`, `tokenCount <= 4,500`, `isPureMinification: false` (combined JS + GLSL token count logged transparently).
- **Runtime (`render-p5-webgl.mjs`, 720 frames @ 60 fps):** `drawMsMedian <= 2.0 ms`, `errors: []`.
- **Layer-1 Vitality (`scripts/check-vitality.mjs --strict`):** `pass: true`, `0` vetoes, `0` warnings (`COUPLING = 0` control flagged as static/plateau).
- **Grade-1 Physics & Counterfactuals (`check-rung9-law.mjs`):**
  - `max |∇·u| < 1e-11`, `max |u·n| < 1e-14` on `|z| = 182`, `maxVortexR < 182`, `maxSwimR < 176`, `minPairDist >= 34 px`.
  - Intact (`COUPLING = 1`): `combinedPath >= 1,400 px`, `meanPeakWakeDiv >= 50 px` (`INTER_WAKE = 1` vs `0`), **`SENSORY` vacuole clearance ratio `>= 3.0×`** (`minPreyRayDist(SENSORY=1) / minPreyRayDist(SENSORY=0)`).
  - Control (`COUPLING = 0`): `0.00 px` combined swim, `0` vortices, `0.00 px` prey drift, `0` muscular phase diff vs intact.

## 4. Preregistered Selection, Title Bout & Ship/Boundary Rule
- Up to 3 observation-led iterations (`v1 -> v2 [-> v3]`) strictly inside `micro-law`, selecting `W*` via blind dual-family `Swap-Pair`.
- **Title Bout (`16` blind trials, Gemini MP4 + Claude 1-fps strips):** `T01` vs `control` (MUST win `4/4` clear), `T02` vs `Aequorea`, `T03` vs `Aurelia`, `T04` vs `Noctiluca v2`.
- Target: beat/tie `Aequorea` & `Aurelia` and reach parity/victory vs `Noctiluca v2` on native-video Gemini. If `Noctiluca v2` still beats `W*` cleanly on Gemini after 3 honest attempts, archive with explicit `BOUNDARY_REACHED` verdict without relaxing `1,800 B`.
- Consolidated blind human face-off staged on port `8790` (`Rung 9` vs `Noctiluca v2`, `Aequorea`, `Aurelia`).
