# Frozen Brief — Pareto Frontier P1: `Nacre` (`experiments/sub600-webgl-pareto-v1/`)

**Domain:** Sub-`600 B` Pure-GPU WebGL2 Excitable Chemical Spiral-Wave PDE (Barkley Belousov-Zhabotinsky Excitable Medium + 3D Mother-of-Pearl Optical Relief).  
**Format:** Full-bleed `400×400` 60 fps (`720` frames, `12 s`) WebGL2/GLSL render in **`<= 600 B` canonical gzip** (`1/3` of `micro-law` budget, `< 1/2` of `Suminagashi`, `isPureMinification: false`).

## Physical Law
A two-species Barkley (1991) Belousov-Zhabotinsky excitable reaction-diffusion PDE evolves on a `200×200` `HALF_FLOAT` ping-pong FBO from a broken symmetry-seed wavefront:
$$\partial_t u = D \Delta u + \text{COUPLING} \cdot \frac{1}{\varepsilon} u (1 - u)\!\left(u - \frac{v + b}{a}\right), \qquad \partial_t v = \text{COUPLING} \cdot (u - v)$$
- **Emergent Self-Organization:** The free broken-wavefront tip spontaneously curls into rotating Archimedes spiral waves and colliding annihilation fronts that sweep continuously across the medium without external forcing or scripted paths.
- **Counterfactual `COUPLING = 0` Ablation:** Severs nonlinear excitability and inhibitor recovery, collapsing spiral-wave propagation identically to static rest (`controlMaxDelta === 0`).

## Materiality & Palette (Human-Calibrated Mother-of-Pearl Relief)
- **3D Specular Heightfield + Dual-Tone Iridescence:** Compute exact wavefront slope normals from `u` and inhibitor trail `v` to sculpt glossy **warm rose-ivory & burnished bronze** excitable ridges gliding across a **deep obsidian-teal** refractive substrate.

## Preregistered Hard Gates
1. **Ultra-Compact Complexity:** `tier === "micro-law"`, **`gzipBytes <= 600`**, `tokenCount <= 1500` (log combined JS+GLSL tokens), `isPureMinification: false` (compared to readable `v1.js`).
2. **Performance:** Hardware WebGL2 render via `scripts/render-p5-webgl.mjs`, `720` frames, `0` errors, `drawMsMedian <= 1.0 ms`.
3. **Vitality (`check-vitality.mjs --strict`):** `pass: true`, `0` vetoes, `0` warnings (`COUPLING = 0` control fails with `DEAD_STATIC`).
4. **Grade-1 Verifier (`check-bz-law.mjs`):**
   - Exact diffusion stability (`DT * D <= 0.25`), strict `[0, 1]` bounded concentrations, zero `NaN`.
   - True sustained spiral-wave activity (`meanFlux >= 0.015`, late wavefront activity `>= 0.010`, non-trivial 2D phase winding / spiral core vorticity, coverage in `[0.10, 0.80]`).
   - Exact `COUPLING = 0` ablation: zero excitation (`controlMaxDelta === 0`).
5. **Blind Dual-Family Swap-Pair:**
   - MUST sweep `COUPLING = 0` control `4/4` clear (`0` flips).
   - MUST avoid unanimous `clear/clear` loss against `Suminagashi` (`1,065 B`).
