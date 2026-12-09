# Frozen Brief — World 1: `Lichena` (`experiments/morpho-coral-webgl-v1/`)

**Domain:** Non-Kirchhoff Morphogenetic Reaction-Diffusion Growth (2D Anisotropic Gray-Scott PDE with Vascular Orientation Field & Mineralization Age History).  
**Format:** Full-bleed `400×400` 60 fps (`720` frames, `12 s`) WebGL2/GLSL specimen plate (explicitly NO circular Kirchhoff-Routh dish, NO point vortices, NO marine ray/jellyfish agents).

## Physical Law
Two coupled chemical/morphogen fields — nutrient substrate $u(\mathbf{x}, t) \in [0, 1]$ and living tissue morphogen $v(\mathbf{x}, t) \in [0, 1]$ — plus a cumulative calcification/mineral-age trace $h(\mathbf{x}, t) \in [0, 1]$ evolve on a `400×400` WebGL2 FP16 ping-pong lattice:
- $\partial_t u = \text{COUPLING} \cdot \left[\nabla \cdot (\mathbf{D}_u(\mathbf{x}) \nabla u) - u v^2 + F(\mathbf{x})(1 - u)\right]$
- $\partial_t v = \text{COUPLING} \cdot \left[\nabla \cdot (\mathbf{D}_v(\mathbf{x}) \nabla v) + u v^2 - (F(\mathbf{x}) + k(\mathbf{x})) v\right]$
- Anisotropic diffusion tensor $\mathbf{D}(\mathbf{x}) = D\left[(1 - \alpha)\mathbf{I} + \alpha \hat{\mathbf{e}}(\mathbf{x})\hat{\mathbf{e}}(\mathbf{x})^\top\right]$ aligned with a smooth botanical swirl-radial orientation field $\hat{\mathbf{e}}(\mathbf{x})$, producing realistic dendritic coral-lichen bifurcations rather than uniform isotropic maze noise.
- Spatial feed/kill modulation $(F(\mathbf{x}), k(\mathbf{x}))$ keeps the outer frontier actively tip-splitting across the full 12-second arc while preserving calm dark mineral negative space around the colony.

## Materiality & Palette (Human-Calibrated)
- **Non-monochrome mineral-botanical palette:** Deep volcanic charcoal-obsidian negative space, oxidized jade-verdigris mature ridges, burnished ochre-terracotta mineral interior, and luminous warm ivory-coral active growth tips driven by real-time $\partial_t v$ and 3D heightfield normal shading $\nabla v$.
- **Negative space & temporal arc:** Emerges from asymmetric mineral seed nuclei at `00:00`, branches into dendritic coral fronds through `00:06`, and continues active tip bifurcation & interior breathing through `00:12` without filling the canvas into noisy uniform wallpaper.

## Preregistered Hard Gates
1. **Complexity:** `tier === "micro-law"`, `gzipBytes <= 1800`, `tokenCount <= 4500` (log combined JS+GLSL tokens), `isPureMinification: false`.
2. **Performance:** Hardware WebGL2 render via `render-p5-webgl.mjs`, `720` frames, `0` errors, `drawMsMedian <= 16.6 ms`.
3. **Vitality (`check-vitality.mjs --strict`):** `pass: true`, `0` vetoes, `0` warnings (`COUPLING = 0` control must fail vitality / trigger static veto or plateau warning).
4. **Grade-1 Verifier (`check-morpho-law.mjs`):**
   - Exact von Neumann CFL stability margin (`maxLambda <= 0.25`).
   - Strict field bounds `0 <= u, v <= 1`, zero `NaN`/`Infinity`.
   - Non-trivial morphogenetic area expansion (`growthRatio >= 4.0`) with preserved negative space (`0.10 <= finalCoverage <= 0.78`).
   - Crisp ridge structure (`meanGradV >= 0.012`).
   - Counterfactual `COUPLING = 0` ablation yields exact `0.000` field change (`controlMaxDelta === 0`).
5. **Blind Dual-Family Swap-Pair (Gemini MP4 + Claude 1-fps strips, 0 flips target):**
   - MUST sweep its own `COUPLING = 0` control `4/4` clear (`0` flips).
   - MUST avoid unanimous `clear/clear` loss against `Suminagashi` (`1,065 B`).
   - Up to 2 honest kill-and-replace retries if any gate fails or visual inspection shows muddy/noisy output.
