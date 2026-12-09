# Frozen Brief — Ladder D Milestone D1: `Unimorph` (`experiments/universal-kernel-d1-v1/`)

**Goal:** Prove genuine mathematical unification inside `<= 1,800 B` canonical gzip: **ONE immutable WebGL2/GLSL physical-field kernel (`kernel.js`, `0` code edits between worlds)** parameterized solely by an **`8`-float (`32 B`) symmetry/coupling genome `G = [Du, Dv, Dx, mu, om, al, be, ga]`** instantiates **four distinct physical universes** with zero `if/else` equation switches.

## Unified Mathematical Law (2-Component Universal Complex/Coupled Field PDE)
On a `200×200` `HALF_FLOAT` ping-pong FBO inside a circular stoneware basin (`r < 0.45`), the immutable kernel integrates the exact 2-component symmetry PDE via 2nd-order midpoint Runge-Kutta (`RK2`, 9-point isotropic Laplacian $\Delta$):
$$\partial_t u = \text{COUPLING} \cdot \Big(D_u \Delta u - D_\times \Delta v + \mu u - \omega v - (\alpha u - \beta v)(u^2 + v^2)\Big)$$
$$\partial_t v = \text{COUPLING} \cdot \Big(D_\times \Delta u + D_v \Delta v + \omega u + \gamma v - (\beta u + \alpha v)(u^2 + v^2)\Big)$$
The **same immutable optical renderer** transforms `(u, v)` via 3D heightfield surface normals, Fresnel sheen, dual-tone mineral absorption, and Snell refraction caustics (`max(exp(-lap * k) - c, 0)`), with zero per-world code branches.

## Four Universes (`<= 32 B` Genome Each, Identical `kernel.js` SHA-256)
1. **`quanta` (Quantum BEC / Gross-Pitaevskii Superfluid):** $D_u \approx D_v \approx 0$, $D_\times > 0$, $\beta > 0$ — defocusing Nonlinear Schrödinger equation ($i\partial_t \psi = -D_\times \Delta\psi + \beta|\psi|^2\psi$) conserving quantum probability norm $\int|\psi|^2\,dA$ while nucleating quantized vortices and interference fringes.
2. **`spira` (Complex Ginzburg-Landau Spiral-Defect Turbulence):** $D_u = D_v > 0$, $D_\times \neq 0$, $\mu = \gamma > 0$, $\alpha > 0$, $\beta > 0$ — Benjamin-Feir/Eckhaus spiral-wave medium generating continuously meandering, colliding Archimedean spirals.
3. **`morpho` (Turing Coral Morphogenesis):** $0 < D_u \ll D_v$, $D_\times = 0$, $\mu > 0 > \gamma$, $\text{tr}\,J(0) < 0 < \det J(0)$ with $\det J(k^*) < 0$ — exact finite-wavelength Turing instability growing branching mineralized coral ridges from a localized central seed.
4. **`unda` (Dispersive Optical Wave Tank & Caustics):** $D_u \approx 0$, $D_\times > 0$, $\omega \neq 0$, $\alpha = \beta = 0$, $\gamma < 0$ — linear dispersive wave PDE with dissipative decay sculpting shimmering Snell refraction caustics across open water.

## Preregistered Hard Gates
1. **Strict Kernel Immutability & Complexity:**
   - Single `kernel.js` with `tier === "micro-law"`, **`gzipBytes <= 1,800`**, combined JS+GLSL tokens `<= 4,500`, `isPureMinification: false` vs readable `v1.js`.
   - Each of the 4 universe runners supplies **ONLY `G` (8 floats = `32 B`)** + optional seed symmetry (`<= 4` floats or identical universal seed); `kernel.js` SHA-256 is **100% identical** across all 4 worlds.
2. **Performance:** Hardware WebGL2 via `scripts/render-p5-webgl.mjs`, `720` frames @ `400×400` 60 fps, `0` errors, `drawMsMedian <= 2.0 ms` on all 4 worlds.
3. **Vitality (`check-vitality.mjs --strict`):** `pass: true`, `0` vetoes, `0` warnings on ALL 4 worlds (`COUPLING = 0` control fails with `DEAD_STATIC`).
4. **Unified Grade-1 Multi-Universe Verifier (`check-unimorph-law.mjs`):**
   - Zero `NaN` / blowup across all 4 regimes; exact `COUPLING = 0` static control (`maxDelta === 0`).
   - `quanta`: unitary probability norm conservation (`normDriftPct < 5%` in lossless limit, quantized phase winding / vorticity `> 0`, active dynamics).
   - `spira`: sustained spiral cross-product `|\nabla u \times \nabla v|` and late flux (`lateFlux >= 0.005`).
   - `morpho`: exact analytical Turing instability proved (`trJ0 < 0`, `detJ0 > 0`, `minDetJk < 0`) + non-trivial morphogenetic growth (`growthRatio >= 3.0x`).
   - `unda`: dissipative wave energy decay (`finalEnergy < initialEnergy`, `decayRatio in (0.05, 0.90)`) + active spatial wave interference.
5. **Blind Dual-Family Swap-Pair:**
   - Every universe MUST sweep its own `COUPLING = 0` control **`4/4` clear** (`0` flips).
   - Tested head-to-head against `Suminagashi` (`1,065 B`) on the consolidated blind human ballot (target `>= 3/4` human wins without diluting poise into `L01`-style visual mud).
