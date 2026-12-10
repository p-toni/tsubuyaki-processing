# Frozen Brief — Ladder E Milestone E1: `Omnis3D` (`experiments/universal-3d-kernel-e1-v1/`)

**Goal:** Elevate Ladder D1 `Unimorph`'s `4/4` universal-field breakthrough into **true 3D volumetric physics** inside `<= 1,800 B` canonical gzip to challenge our undefeated 3D overall champion **`Vortica` (`1,791 B`)**: **ONE immutable branch-free 3D WebGL2/GLSL field kernel (`kernel3d.js`, `0` code edits)** packed as a `32×32×32` (`256×128` tiled `8×4`) `HALF_FLOAT` 3D volume, parameterized solely by an **`8`-float (`32 B`) symmetry genome `G = [Du, Dv, Dx, mu, om, al, be, ga]`**, instantiating **three distinct 3D physical universes** rendered via crisp trilinear 3D iso-surface raymarching with open gallery negative space, translucent porcelain/glass Fresnel lighting, and **live 3D projected floor caustics**.

## Unified 3D Mathematical Law
On a `32×32×32` 3D lattice packed into a `256×128` (`8×4` slices) `HALF_FLOAT` FBO inside a spherical harmonic trap (`|p| < 0.45`), the immutable kernel integrates the exact 3D complex/coupled field PDE via 2-pass symplectic split-step + exact local unitary phase rotation:
$$\partial_t u = \text{COUPLING}\cdot\big(D_u \nabla^2_{3D} u - D_\times \nabla^2_{3D} v + \mu u - \omega v - (\alpha u - \beta v)(u^2+v^2)\big)$$
$$\partial_t v = \text{COUPLING}\cdot\big(D_\times \nabla^2_{3D} u + D_v \nabla^2_{3D} v + \omega u + \gamma v - (\beta u + \alpha v)(u^2+v^2)\big)$$
Starting from **one identical 3D Frame-1 vortex-dipole wavepacket seed**, the **same immutable 3D raymarcher** renders smooth trilinear iso-surfaces of $|\psi|$ / $u$ hovering above a sunlit limestone studio floor catching live refracted colored floor caustics.

## Three 3D Universes (`32 B` Genome Each, Identical `kernel3d.js` SHA-256)
1. **`soliton` (3D Gross-Pitaevskii Quantum Superfluid Condensate):** $D_u = D_v = 0, D_\times > 0, \beta > 0$ — unitary 3D Nonlinear Schrödinger equation conserving 3D probability norm (`normDriftPct < 5%`) while sculpting colliding 3D interference shells and quantized vortex rings.
2. **`helix` (3D Complex Ginzburg-Landau Scroll-Wave Filaments):** $D_u = D_v > 0, D_\times \neq 0, \mu = \gamma > 0, \alpha > 0, \beta > 0$ — self-organizing 3D twisted scroll ribbons and meandering vortex filaments.
3. **`gyroid` (3D Turing Bicontinuous Mineral Coral Sculpture):** $0 < D_u \ll D_v, D_\times = 0, \mu > 0 > \gamma$ — exact 3D analytical Turing instability (`trJ0 < 0, detJ0 > 0, minDetJk < 0`) growing a floating 3D bicontinuous mineralized coral lattice (`growthRatio3D >= 2.5x`).

## Preregistered Hard Gates
1. **Strict Immutability & Complexity:** Single `kernel3d.js` with `tier === "micro-law"`, **`gzipBytes <= 1,800`**, combined JS+GLSL tokens `<= 4,500`, `isPureMinification: false` vs readable `v1.js`. Identical `kernel3d.js` SHA-256 across all 3 universes.
2. **Performance:** Hardware WebGL2 via `scripts/render-p5-webgl.mjs`, `720` frames @ `400×400` 60 fps, `0` errors, `drawMsMedian <= 2.0 ms`.
3. **Vitality (`check-vitality.mjs --strict`):** `pass: true`, `0` vetoes, `0` warnings on ALL 3 universes (`COUPLING = 0` static control fails `DEAD_STATIC` or `LATE_FREEZE` when camera orbit is also gated by `COUPLING` — wait: keep camera static on `COUPLING = 0` OR keep identical turntable camera and verify static 3D volume in Grade-1; better: **keep camera fixed** or slow-phase tied to physics so `COUPLING = 0` is 100% static and fails `DEAD_STATIC` cleanly!).
4. **Grade-1 3D Multi-Universe Verifier (`check-omnis3d-law.mjs`):**
   - Zero `NaN` / blowup across all 3 3D regimes (`32×32×32` exact 3D lattice); exact `COUPLING = 0` zero field delta (`maxDelta === 0`).
   - `soliton`: 3D unitary probability norm conservation (`normDriftPct < 5.0%`), 3D vortex curl `curl3D >= 20`, active late flux.
   - `helix`: sustained 3D scroll-wave curl `curl3D >= 80` and `lateFlux >= 0.004`.
   - `gyroid`: exact 3D analytical Turing instability proved (`trJ0 < 0, detJ0 > 0, minDetJk < 0`) + non-trivial 3D volumetric growth (`growthRatio >= 2.5x`).
5. **Blind Evaluation:**
   - Every 3D universe sweeps `COUPLING = 0` control **`4/4` clear (`0` flips)** across Gemini native MP4 + Claude 1-fps strips.
   - Blind human ballot tests ALL 3 `Omnis3D` universes head-to-head directly against 3D champion **`Vortica` (`1,791 B`)** (target: match or beat `Vortica` on `>= 1/3` universes) plus `Omnis3D · gyroid` vs `Suminagashi`.
