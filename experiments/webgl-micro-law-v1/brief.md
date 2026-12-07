# Frozen Brief — Rung 7 WebGL/GLSL `micro-law` (**Aequorea**, `webgl-micro-law-v1`)

**Frozen before writing `v1.js`.**

## 1. Mathematical & Visual Thesis
Can moving continuum scalar advection to **`400×400` GPU WebGL2 (`HALF_FLOAT` ping-pong framebuffers)** unlock full-resolution silky filament sharpness, glass refraction, and real-time `60 fps` (`<= 16.6 ms`) *simultaneously* inside strict **`micro-law`** structural complexity bounds (`tokenCount <= 4,500`, `gzipBytes <= 1,800`, `isPureMinification: false`) — winning against both [`Suminagashi`](../continuum-flow-v1/README.md) (`1,065 B`) and [`Noctiluca v2`](../predator-prey-wake-v1/README.md) (`2,965 B`)?

## 2. Physical System (**Aequorea**)
- **Shared Incompressible Medium**: Exact circular-basin Kirchhoff-Routh Lamb-Oseen Biot-Savart flow (`R = 182 px`, `MAX_VORTICES = 36`, exact hydrodynamic mirrors `z* = (R^2/|z|^2) z` and scaled core `(R^2/|z|^2) d2`), integrated with RK2 vortex advection and viscous core expansion.
- **Two Asymmetric Veined Pelagic Swimmers**: Translucent crescent-winged organisms (`14`-segment traveling muscular undulation, zero scripted trajectories) shedding alternating reverse-von-Kármán thrust vortex pairs on peak wingbeat reversals, steered by Newton's 3rd-law impulse, differential yaw torque, ambient wake vorticity, and inter-organism orbit/pursuit.
- **Plankton School (`64` motes)**: Hydrodynamically advected champagne-ivory micro-plankton darts with subtle bow-wake sensory evasion and vortex spiral entrainment.
- **GPU `400×400` Clamped 2nd-Order MacCormack + Etched Gradient Optical Field**:
  - `HALF_FLOAT` ping-pong texture storing conserved asymmetric *suminagashi* mineral silk (`M`), shear-excited mechanoluminescence (`L`), fine wingtip wake tracer (`P`), and etched Lagrangian shear accumulation (`S`).
  - Final display pass renders **crisp graphic fine-line shear calligraphy**, **quiet deep obsidian negative space** preserved across `00:00 → 00:11` (avoiding uniform turbulence saturation or muddy dark-neon glare), subtle translucent refractive tint through the 2D skeletal organism overlay, and a crisp circular Petri rim (`R = 182 px`).

## 3. Hard Structural, Runtime & Grade-1 Gates
- **Tier Ceiling (`scripts/check-complexity.mjs`)**: `tier === "micro-law"` (`tokenCount <= 4500`, `canonical gzipBytes <= 1800`, `isPureMinification: false`). Combined JS + GLSL token count is also logged transparently.
- **Real-Time Ceiling**: `drawMsMedian <= 16.6 ms` across 720 frames (`400×400` @ 60 fps).
- **Layer-1 Vitality (`scripts/check-vitality.mjs --strict`)**: `pass: true`, `0` vetoes, `0` warnings.
- **Grade-1 Physics & Counterfactual Invariants (`check-webgl-law.mjs`)**:
  - Exact basin & flow invariants: `max |∇·u| < 1e-11`, `max |u·n| < 1e-14` on `|z| = 182`, `maxVortexRadius < 182`, `maxSwimmerRadius < 176`.
  - Intact (`COUPLING = 1`): combined swimmer path `>= 1,400 px`, `minSwimmerDist >= 34 px`, cross-wake deflection (`INTER_WAKE = 1` vs `0`) `>= 50 px` mean peak, plankton sensory vacuole clearance ratio (`SENSORY = 1` vs `0`) `>= 4.0×`.
  - Severed causal control (`COUPLING = 0`): muscular wingbeat phase `0` diff vs intact, swimmer displacement `= 0.00 px`, `vCount = 0`, fluid velocity `= 0`.

## 4. Preregistered Selection, Ship/Kill Gate & Human Sign-Off
1. Author `v1.js` -> inspect full 12-second video/keyframes -> author observation-led `v2.js` -> select `W*` via blinded dual-family `Swap-Pair` (`Gemini` MP4 + `Claude` 1-fps timestamped strips, 4 trials).
2. Run **Title Bout** (`16` blind dual-family `Swap-Pair` trials, zero order flips tolerated on causal control):
   - `T01`: `W*` vs `W*_control` (`COUPLING = 0`) — **MUST** win unanimously (`clear`/`clear`) on both families.
   - `T02`: `W*` vs `Suminagashi` (`micro-law` baseline) — **MUST NOT** lose unanimously (`Kill` if loses `clear`/`clear` or unanimously across both families).
   - `T03`: `W*` vs `Aurelia` (Rung 5 champion).
   - `T04`: `W*` vs `Noctiluca v2` (Rung 6 champion).
3. Stage a **3-pair blind human face-off ballot** (`W*` vs `Suminagashi`, `Aurelia`, `Noctiluca v2`) per our Set C calibration finding (`human-calibration-ballot-setC.json`) for final human aesthetic sign-off.
