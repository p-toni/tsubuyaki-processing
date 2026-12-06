# Noctiluca Semantic Distillation Experiment (`noctiluca-distill-v1`)

## Decision this experiment can change

Can **mechanism deletion and mathematical unification** distill the `lab-study` **Noctiluca** ecosystem ([`predator-prey-wake-v1/v2.js`](../predator-prey-wake-v1/v2.js): `9,120` tokens, `2,965` canonical gzip bytes, `867` non-empty lines; golfed `attempt-2.txt`: `6,698` tokens, `2,723` gzip bytes, `8,567` weighted chars) into a real-time **`micro-law`** (`tokenCount <= 4500`, canonical `gzipBytes <= 1800`, `isPureMinification: false`) in clean readable JS **without losing Grade-1 ecological/fluid causality or blinded dual-family `Swap-Pair` preference against `Noctiluca v2`**?

## Frozen Inventory of `Noctiluca v2.js` (9 Mechanisms)

1. Precomputed circular pixel mask (`basinMaskInit`, `maskIdx`).
2. Initial radial-harmonic ocean-silk strata (`initFields`: `M0`, `M1`, `L0`, `L1`, `tmpM`, `tmpL`).
3. Exact circular-basin Kirchhoff-Routh Lamb-Oseen Biot-Savart vortex sheet (`MAX_VORTICES = 42`, exact image vortices `z* = (R^2/|z|^2) z`, scaled core `(R^2/|z|^2) d2`, RK2 integration).
4. `64×64` fluid velocity/vorticity cache grid (`updateFluidGrid` + 3 duplicated bilinear grid samplers).
5. `2` fluid-coupled pelagic manta-ray hunters (`stepHunters`: 16-segment traveling muscular wave, sensory prey-centroid steering, peer-hunter spacing, wall arc, reverse-von-Kármán thrust vortex shedding, anisotropic drag).
6. `108` hydrodynamically coupled lanternfish prey (`stepPrey`: short-range repulsion, alignment, cohesion, orbital confinement, swirl, sensory fountain evasion, wake advection).
7. Native `400×400` 2-pass clamped MacCormack (`BFECC`) advection of abyssal mineral silk (`M`) + shear/vorticity-excited mechanoluminescence (`L`) + `5×5` panicked-prey spark splat (`advectFields`).
8. Per-pixel software shader + refractive marine-glass dish rim (`renderFluidToPixels`: `400×400` RGB tone-mapping + `Math.hypot` / `Math.exp` meniscus glint).
9. Multi-layer procedural vector anatomy (`drawPrey`: tail filament, curved body, cephalic lantern; `drawHunters`: outer halo spline, swept crescent-wing membrane + rim, 18 radial fin-ribs, inner visceral mantle spline, wake-bent pelvic streamers, dorsal notochord + caudal filament, 8 photophores).

## Preregistered Distillation Rounds & Stopping Rule

- **Horizon**: `720` frames (`12` seconds @ `60` fps, `400×400` canvas, `p5.js 1.11.3`).
- **Round 1 (`d1.js` — Scaffold & Pass Pruning; remained `lab-study` at `6,267` tokens / `2,451` gzip bytes)**: Preserve **all defining causal physics** (exact circular Kirchhoff-Routh vortices, `2` fluid-coupled manta-rays with zero scripted paths, `108` schooling/evasive prey, `40×40` fluid grid cache, 2-channel clamped MacCormack `M+L` advection). Delete/unify redundant scaffolding:
  1. Unify `400×400` software pixel field + `maskIdx` into a `200×200` offscreen canvas scaled smoothly onto `400×400`, moving the marine-glass dish rim to native `400×400` Canvas2D stroke (eliminating `maskIdx` and per-pixel `Math.hypot`/`Math.exp` rim math).
  2. Shrink velocity cache `64×64` → `40×40`, share **one** bilinear sampler helper, and unify angle wrapping via body-frame bearing.
  3. Delete the separate `5×5` panic-spark loop in `advectFields`.
  4. Unify hunter drawing to crescent-wing membrane with subtle shadow-glow + dorsal notochord/caudal filament + wake-bent pelvic streamers (deleting outer aura spline array, inner mantle spline array, 18 radial fin-ribs, and 8 photophores).
  *Empirical finding*: Simply pruning cosmetic render passes left `d1.js` at `6,267` tokens / `2,451 B` gzip (`lab-study`), motivating genuine law-level unification in Round 2.
- **Round 2 (`d2.js` — Mathematical Law Unification into `micro-law`: `4,394` tokens / `1,797` gzip bytes)**:
  1. Delete the `40×40` velocity cache (`gx/gy/gw`) so organisms query exact `evalFluid` directly while `advectSilk` caches local vorticity `|ω|` in `W0` at `128×128`.
  2. Replace the separate advected `L0/L1` mechanoluminescence PDE and 2-pass BFECC buffers (`tmpM/tmpL`) with 1-pass semi-Lagrangian silk advection (`M0/M1`) + stretched-silk shear luminescence (`|∇M| · |ω|` cached from single-pass `evalFluid` in `W0`).
  3. Superpose hunter sensory, peer-spacing, and wall-return vectors into a single bearing torque, replace orthogonal basis reconstruction with exact anisotropic vector projection (`0.78 v + 0.162 (v·u) u`), and use a single-step exact Kirchhoff-Routh vortex integrator.
  4. Replace 16-vertex hunter wing spline loops and pelvic streamers with a spine-anchored Bezier crescent wing + dorsal filament, and unify prey to a curved bioluminescent dart.

## Mandatory Gates & Promotion Rule

A distilled candidate promotes only if ALL hold:
1. `node scripts/check-complexity.mjs --compare ../predator-prey-wake-v1/v2.js <cand>` reports `tier === "micro-law"` (`tokenCount <= 4500`, `gzipBytes <= 1800`) and `isPureMinification === false`.
2. `check-distill.mjs` confirms exact circular-basin invariants (`max |∇·u| < 1e-11`, `max |u·n| < 1e-12`, `maxVortexRadius < 182`), active swimming (`> 800 px` per hunter), strong sensory ecological coupling (`SENSORY = 1` vs `0` vacuole clearance ratio `> 5×`), and clean severed-coupling ablation (`COUPLING = 0`: Frame 1 identical, muscular wave `0` diff, `0` swim/vortices/drift/glow).
3. `drawMsMedian <= 16.6 ms` (verified on the same local Chromium harness as `v2.js`).
4. `node scripts/check-vitality.mjs --strict` passes with `0` vetoes.
5. Strictly blinded dual-family `Swap-Pair` (`Gemini` native `.mp4` + `Claude` 1 fps 4×3 `.jpg` strips) shows **non-inferiority** against original [`Noctiluca v2`](../predator-prey-wake-v1/noctiluca.mp4) (ties or wins; if `d2` loses clearly while `d1` holds, promote `d1` as the irreducible-core Pareto knee).
