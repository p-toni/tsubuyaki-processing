# Frozen Brief — Ladder C World C2: `Atoll` (`experiments/reef-caustics-hybrid-v1/`)

**Domain:** FormalGen Cross-Domain Multi-Physics Hybrid — Anisotropic Gray-Scott Coral Morphogenesis (World 1) Bidirectionally Coupled to 2D Shallow-Water Capillary Wave Optical Caustics (World 3).  
**Format:** Full-bleed `400×400` 60 fps (`720` frames, `12 s`) sunlit shallow-lagoon WebGL2/GLSL render (NO Kirchhoff-Routh circular dish, NO point vortices).

## Physical Law (Two-Way Multi-Physics PDE Coupling)
Two distinct continuum PDEs evolve concurrently and interact bidirectionally across the basin:
1. **Morphogenetic Coral Reef PDE $(u, v)$ (Monotone 9-Point Gray-Scott Reaction-Diffusion, $\lambda_{\max} \le 0.25$):**
   $$\partial_t u = D_u \Delta_9 u + \text{COUPLING}\left(-u v^2 + F_{\text{eff}}(1 - u)\right), \quad \partial_t v = D_v \Delta_9 v + \text{COUPLING}\left(u v^2 - (F_{\text{eff}} + k) v\right)$$
   - **Wave $\to$ Coral Coupling (Hydrodynamic Nutrient Delivery):** Local wave slope $|\nabla h|$ enhances dissolved nutrient mass transfer along the growing reef margin:
     $$F_{\text{eff}}(\mathbf{x}, t) = F_0 + \text{REEF\_WAVE} \cdot \beta_F \min(|\nabla h(\mathbf{x}, t)|, 0.25)$$
2. **Shallow-Water Capillary Wave PDE $h(\mathbf{x}, t)$ (CFL-Stable 9-Point Wave Equation, $c_{\text{eff}}^2 \le 0.42 < 0.5$):**
   $$h^{n+1} = (2 - \gamma_{\text{eff}}) h^n - (1 - \gamma_{\text{eff}}) h^{n-1} + c_{\text{eff}}^2(\mathbf{x}) \Delta_9 h^n - \omega_0^2 h^n + \text{COUPLING} \cdot S_{\text{swell}}(\mathbf{x}, t)$$
   - **Coral $\to$ Wave Coupling (Shallow-Water Bathymetry Refraction & Reef Friction):** Growing coral height $v(\mathbf{x}, t)$ reduces local wave phase speed $c_{\text{eff}}^2 = c_0^2 (1 - \text{REEF\_WAVE} \cdot 0.62\,\text{smoothstep}(0.15, 0.55, v))$ and adds reef drag $\gamma_{\text{eff}} = \gamma_0 + \text{REEF\_WAVE} \cdot 0.045\, v$, physically bending, slowing, and diffracting incoming swells around emerging coral lobes.
- **Counterfactuals:**
  - `REEF_WAVE = 0`: Runs both PDEs independently with cross-domain coupling severed, proving measurable bidirectional divergence in BOTH coral morphology (`coralCouplingDelta >= 0.015`) AND wave scattering (`waveCouplingDelta >= 0.025`).
  - `COUPLING = 0`: Severs both reaction-diffusion autocatalysis and wave forcing, collapsing coral growth and wave energy identically to `0`.

## Materiality & Palette (Human-Calibrated Sunlit Reef Lagoon)
- **Dual-Tone Mineral Coral + Refracted Golden Caustics:** Deep **prussian-teal & slate-jade lagoon water** reveals a growing **warm terracotta, ivory-limestone, and rose-amber coral atoll** sculpted with 3D heightfield normal relief and soft underwater drop shadows, overlaid with sunlit **champagne-gold Fresnel & Snell-refraction optical caustics** that visibly warp around the living coral branches.

## Preregistered Hard Gates
1. **Complexity:** `tier === "micro-law"`, `gzipBytes <= 1800`, `tokenCount <= 4500` (log combined JS+GLSL tokens), `isPureMinification: false`.
2. **Performance:** Hardware WebGL2 render via `scripts/render-p5-webgl.mjs`, `720` frames, `0` errors, `drawMsMedian <= 16.6 ms` (target `<= 2.0 ms`).
3. **Vitality (`check-vitality.mjs --strict`):** `pass: true`, `0` vetoes, `0` warnings (`COUPLING = 0` control fails with `DEAD_STATIC`).
4. **Grade-1 Hybrid Verifier (`check-hybrid-law.mjs`):**
   - Exact diffusion monotonicity (`maxLambda <= 0.25`) AND wave CFL stability (`C2 <= 0.45`), strict finite bounds (`[0, 1]` on `u, v`, `maxAbsH < 3.0`, zero `NaN`).
   - True coral morphogenesis (`growthRatio >= 6.0`, `finalCov` in `[0.15, 0.72]`) AND live wave dissipation (`freeDecayRatio < 0.5`, `meanWaveEnergy >= 0.5`).
   - Bidirectional cross-domain causal proof (`REEF_WAVE = 1` vs `0`): BOTH `coralCouplingDelta >= 0.015` AND `waveCouplingDelta >= 0.025`.
   - Severed control (`COUPLING = 0`): exact `0` coral growth delta AND exact `0` wave energy.
5. **Blind Dual-Family Swap-Pair (Gemini MP4 + Claude 1-fps strips, 0 flips target):**
   - MUST sweep `COUPLING = 0` control `4/4` clear (`0` flips).
   - MUST avoid unanimous `clear/clear` loss against `Suminagashi` (`1,065 B`).
   - Up to 2 honest kill-and-replace retries if any gate fails.
