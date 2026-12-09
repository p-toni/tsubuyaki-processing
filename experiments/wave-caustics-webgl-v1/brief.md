# Frozen Brief — World 3: `Caustica` (`experiments/wave-caustics-webgl-v1/`)

**Domain:** Non-Kirchhoff Wave-Particle Pilot-Wave Hydrodynamics & Refractive Optical Caustics (2D Damped Wave PDE Bidirectionally Coupled to Active Wave-Riding Walkers).  
**Format:** Full-bleed `400×400` 60 fps (`720` frames, `12 s`) reflective square stone basin WebGL2/GLSL render (NO circular Kirchhoff-Routh dish, NO point vortices, NO reaction-diffusion PDE, NO chiral dipoles).

## Physical Law
A continuous 2D damped capillary-gravity wave heightfield $h(\mathbf{x}, t)$ on a `128×128` reflective Neumann basin is bidirectionally coupled to $M = 14$ bouncing pilot-wave droplets ("walkers") $(\mathbf{x}_k, \mathbf{v}_k, \phi_k)$:
- **Wave PDE (CFL-stable 9-point isotropic Laplacian, $c^2 \le 0.45 < 0.5$):**
  $$h^{n+1} = (2 - \gamma) h^n - (1 - \gamma) h^{n-1} + c^2 \Delta_9 h^n + \text{COUPLING} \cdot \sum_{k=1}^{M} A \sin_+(\phi_k)\, e^{-|\mathbf{x} - \mathbf{x}_k|^2 / 2\sigma^2}$$
- **Reciprocal Wave-Slope Propulsion (Couder-Fort Pilot-Wave Force):**
  $$\mathbf{v}_k^{n+1} = \mu \mathbf{v}_k^n - \text{COUPLING} \cdot \beta \nabla h(\mathbf{x}_k, t) + \mathbf{F}_{\text{rep}}(\mathbf{x}_k)$$
  Each walker bounces periodically, sculpting circular and standing interference waves in the basin, and is propelled by the local slope $-\nabla h$ of its own and its neighbors' wave field — generating emergent quantized wave-bound orbits, standing interference lattices, and smooth wall-echo rebounds.
- **Counterfactual `COUPLING = 0` Ablation:** Severs both wave emission and wave-slope propulsion, collapsing wave energy and walker displacement identically to `0`.

## Materiality & Palette (Human-Calibrated)
- **Refractive Sunlight Optical Caustics:** Snell-law refracted light convergence (`1 / (1 + \alpha \nabla^2 h)`) with subtle RGB chromatic dispersion renders sunlit **champagne-gold & warm amber caustic webs** refracting across a **deep marine-teal & dark slate stone basin floor**, preserving calm shadowed negative space in wave troughs and quiet water, with crisp glossy pearl-amber bouncing walkers gliding on the surface.

## Preregistered Hard Gates
1. **Complexity:** `tier === "micro-law"`, `gzipBytes <= 1800`, `tokenCount <= 4500` (log combined JS+GLSL tokens), `isPureMinification: false`.
2. **Performance:** Hardware WebGL2 render via `render-p5-webgl.mjs`, `720` frames, `0` errors, `drawMsMedian <= 16.6 ms`.
3. **Vitality (`check-vitality.mjs --strict`):** `pass: true`, `0` vetoes, `0` warnings (`COUPLING = 0` control fails with `DEAD_STATIC`).
4. **Grade-1 Verifier (`check-wave-law.mjs`):**
   - Exact 2D wave CFL stability (`c2 <= 0.45`), finite bounded amplitudes (`maxAbsH < 5.0`), zero `NaN`/`Infinity`.
   - True physical wave dissipation: free wave energy decays monotonically (`freeDecayRatio < 0.5`) when forcing ceases.
   - Bidirectional reciprocity: intact wave energy `meanWaveEnergy >= 0.5` AND wave-driven walker motion `meanWalkerPath >= 120 px`, while one-way ablation (`WAVE_FORCE = 0`) eliminates wave-driven walker travel (`noWaveForcePath < 5 px`) and full ablation (`COUPLING = 0`) yields exact `0` wave energy and `0` walker displacement.
5. **Blind Dual-Family Swap-Pair (Gemini MP4 + Claude 1-fps strips, 0 flips target):**
   - MUST sweep `COUPLING = 0` control `4/4` clear (`0` flips).
   - MUST avoid unanimous `clear/clear` loss against `Suminagashi` (`1,065 B`).
   - Up to 2 honest kill-and-replace retries if any gate fails or output looks noisy/muddy.
