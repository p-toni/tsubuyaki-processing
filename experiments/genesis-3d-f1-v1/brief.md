# Frozen Brief — Ladder F Milestone F1: `Genesis3D` (`experiments/genesis-3d-f1-v1/`)

**Goal:** Elevate Ladder E1 `Omnis3D` (`32³`, `1,797 B`, whose `gyroid` beat `Vortica` blindly with the human note *"this one has a unique behaviour i havent seen so far"*) into a **high-resolution `48×48×48` self-advecting 3D living continuum** inside `<= 1,800 B` canonical gzip: **ONE immutable branch-free WebGL2/GLSL 3D field kernel (`kernel48.js`, `0` code edits)** packed as a `48×48×48` (`384×288` tiled `8×6`, `3.375×` more voxels than `Omnis3D`) `HALF_FLOAT` `LINEAR` 3D volume, coupling reaction-diffusion/dispersion to **self-generated 3D velocity advection** ($\mathbf{u}(\psi) = \chi \nabla_{3D}|\psi|^2 + \eta (\nabla_{3D} u \times \nabla_{3D} v)$), parameterized strictly by a **`40 B` (`10`-float) symmetry/transport genome** `G = [Du, Dv, Dx, mu, om, al, be, ga, chi, eta]`.

## Unified `48³` Self-Advecting Mathematical Law
On a `48×48×48` 3D lattice inside a spherical confinement region, the immutable kernel integrates the coupled complex/chemical field PDE with **semi-Lagrangian / upwind self-advection** by the field's own chemotactic + chiral-curl velocity:
$$\mathbf{u}(\psi) = \text{ADVECT}\cdot\Big(\chi\,\nabla_{3D}(u^2+v^2) + \eta\,(\nabla_{3D} u \times \nabla_{3D} v)\Big)$$
$$\partial_t u + (\mathbf{u}\cdot\nabla_{3D})u = \text{COUPLING}\cdot\big(D_u \nabla^2_{3D} u - D_\times \nabla^2_{3D} v + \mu u - \omega v - \alpha u|\psi|^2\big)$$
$$\partial_t v + (\mathbf{u}\cdot\nabla_{3D})v = \text{COUPLING}\cdot\big(D_\times \nabla^2_{3D} u + D_v \nabla^2_{3D} v + \omega u + \gamma v - \alpha v|\psi|^2\big)$$
followed by exact local unitary Kerr + parabolic-harmonic phase rotation $\theta = \Delta t (\beta |\psi|^2 + V_{3D}(r))$. Starting from **one identical Frame-1 3D seed**, the same immutable raymarcher renders silky-smooth `48³` trilinear translucent porcelain/mineral iso-surfaces casting live 3D colored floor caustics.

## Three `48³` Self-Advecting Universes (`40 B` Genome Each, Identical `kernel48.js` SHA-256)
1. **`vascular` (`48³` Self-Advecting 3D Turing Vascular Coral):** Analytical 3D Turing instability (`trJ0 < 0, detJ0 > 0, minDetJk < 0`, `growthRatio >= 2.5×`) sculpted by live chemotactic/chiral self-advection (`ADVECT = 1` vs `0`) into smooth, intricate, high-resolution living 3D bicontinuous coral architecture (directly challenging `Omnis3D · gyroid`!).
2. **`mitosis` (`48³` Self-Dividing / Budding 3D Living Protocell Field):** Chemotactic aggregation + chiral curl advection (`chi, eta != 0`) driving continuous budding, splitting, and orbiting 3D field-emergent living blobs with zero discrete particles/skeletons.
3. **`toroid` (`48³` Self-Knotting 3D Chiral Scroll Filaments):** Complex Ginzburg-Landau + chiral $\nabla u \times \nabla v$ self-advection braiding silky-smooth `48³` sapphire/copper 3D vortex tubes over live rainbow floor caustics (directly challenging `Vortica`!).

## Preregistered Hard Gates
1. **Strict Immutability & Complexity:** Single `kernel48.js` with `tier === "micro-law"`, **`gzipBytes <= 1,800`**, combined JS+GLSL tokens `<= 4,500`, `isPureMinification: false` vs readable `v1.js`. Identical `kernel48.js` SHA-256 across all 3 universes.
2. **Performance:** Hardware WebGL2 via `scripts/render-p5-webgl.mjs`, `720` frames @ `400×400` 60 fps, `0` errors, `drawMsMedian <= 2.0 ms`.
3. **Vitality (`check-vitality.mjs --strict`):** `pass: true`, `0` vetoes, `0` warnings on ALL 3 universes; `COUPLING = 0` static control fails `--strict` (`DEAD_STATIC`).
4. **Grade-1 `48³` Physics & Dual-Ablation Verifier (`check-genesis3d-law.mjs`):**
   - Zero `NaN` / finite bounded `48×48×48` integration across all 3 universes; exact `COUPLING = 0` zero delta (`maxDeltaFromInit === 0`).
   - **Self-Advection Causal Proof (`ADVECT = 1` vs `ADVECT = 0`):** Every active advecting universe exhibits measurable non-zero 3D field-generated velocity `meanSpeed3D > 0` AND significant structural departure from `ADVECT = 0` (`advectDeltaL2 >= 0.04`), while `ADVECT = 0` zeroes the velocity term identically (`0`).
   - `vascular`: exact 3D analytical Turing instability (`trJ0 < 0, detJ0 > 0, minDetJk < 0`) + 3D volumetric growth `>= 2.5×`.
   - `mitosis` & `toroid`: sustained 3D curl (`curl3D >= 150`) and non-trivial late dynamics (`lateFlux >= 0.001`).
5. **Blind Dual-Family & Blind Human Evaluation:**
   - Every universe sweeps `COUPLING = 0` control `4/4` (`0` flips) across Gemini MP4 + Claude 1-fps strips.
   - Consolidated blind human ballot tests `Genesis3D · vascular` vs `Omnis3D · gyroid`, `Genesis3D · mitosis` vs `Omnis3D · gyroid`, and `Genesis3D · toroid` vs `Vortica`.
