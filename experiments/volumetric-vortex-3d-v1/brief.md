# Frozen Brief — Ladder C World C1: `Vortica` (`experiments/volumetric-vortex-3d-v1/`)

**Domain:** True 3D Inviscid Vortex-Filament Hydrodynamics & Volumetric Glass Raymarching (3D Rosenhead-Moore Biot-Savart Law + Beer-Lambert Volumetric Translucency).  
**Format:** Full-bleed `400×400` 60 fps (`720` frames, `12 s`) true 3D perspective raymarched WebGL2/GLSL render (NO 2D Kirchhoff-Routh dish, NO 2D heightfield plane).

## Physical Law
Two closed, obliquely perturbed 3D vortex filaments ($\mathcal{C}_1, \mathcal{C}_2$, each discretized into $N = 18$ closed segments, $36$ nodes total) evolve strictly under the **3D regularized Rosenhead-Moore Biot-Savart law** integrated via RK2 midpoint stepping:
$$\frac{d\mathbf{x}_i}{dt} = \text{COUPLING} \cdot \frac{1}{4\pi} \sum_{j=1}^{36} \Gamma_j \frac{\mathbf{s}_j \times (\mathbf{x}_i - \mathbf{r}_j)}{\left(|\mathbf{x}_i - \mathbf{r}_j|^2 + \delta^2\right)^{3/2}}$$
where $\mathbf{r}_j = \frac{1}{2}(\mathbf{x}_j + \mathbf{x}_{j+1})$ and $\mathbf{s}_j = \mathbf{x}_{j+1} - \mathbf{x}_j$ are exact closed-loop filament vectors ($\sum_{j \in \mathcal{C}_k} \mathbf{s}_j = \mathbf{0}$ identically, guaranteeing $\nabla \cdot \boldsymbol{\omega} = 0$ and $\nabla \cdot \mathbf{u} = 0$ everywhere in $\mathbb{R}^3$).
- **Emergent 3D Motion:** Mutual induction drives classic 3D Helmholtz leapfrogging, oblique tilting, Kelvin-wave braiding, and vortex stretching (where segment elongation thins the core and amplifies local vorticity by Helmholtz's law).
- **Zero Artificial Camera Motion:** An oblique 3/4 3D perspective camera translates strictly with the exact instantaneous filament centroid $\bar{\mathbf{x}}(t)$ (so `COUPLING = 0` yields zero motion across all 720 frames).
- **Counterfactuals:**
  - `INTER_RING = 0` removes cross-ring Biot-Savart induction while keeping self-induction active, isolating true 3D mutual leapfrog/braiding deflection.
  - `COUPLING = 0` severs Biot-Savart evolution completely, collapsing 3D filament translation, stretching, and frame motion identically to `0`.

## Materiality & Palette (Human-Calibrated 3D Optics)
- **Volumetric Raymarching with Beer-Lambert Translucency:** True 3D raymarcher tracing camera rays through smooth-blended (`smin`) 3D tubular vortex cores with real front-over-back occlusion, stretching-driven luminous inner filaments, Fresnel glass rim refraction, directional 3D specular highlights, and depth-attenuated volumetric glow.
- **Warm/Cool Dual-Tone Mineral Palette:** Molten **amber-coral glass** (Ring 1) braiding with translucent **deep cerulean-jade glass** (Ring 2) suspended in a dark abyssal indigo-slate 3D void with generous breathing negative space.

## Preregistered Hard Gates
1. **Complexity:** `tier === "micro-law"`, `gzipBytes <= 1800`, `tokenCount <= 4500` (log combined JS+GLSL tokens), `isPureMinification: false`.
2. **Performance:** Hardware WebGL2 render via `scripts/render-p5-webgl.mjs`, `720` frames, `0` errors, `drawMsMedian <= 16.6 ms` (target `<= 2.0 ms`).
3. **Vitality (`check-vitality.mjs --strict`):** `pass: true`, `0` vetoes, `0` warnings (`COUPLING = 0` control fails with `DEAD_STATIC`).
4. **Grade-1 3D Verifier (`check-vortex3d-law.mjs`):**
   - Exact closed-loop vorticity closure (`maxLoopClosureErr < 1e-13`).
   - Exact 3D velocity incompressibility (`maxDiv3D < 1e-11` via finite-difference probe across 3D volume).
   - 3D fluid impulse conservation (`impulseDriftPct < 3.0%` over 720 frames of RK2 stepping).
   - Active 3D leapfrog/propulsion (`centroidTravel >= 1.5` radii) AND mutual ring interaction (`interRingDeflection >= 0.35` radii under `INTER_RING = 1` vs `0`).
   - Bounded finite 3D coordinates (`hasNaN === false`, zero blowup) and exact `0` travel/deformation under `COUPLING = 0`.
5. **Blind Dual-Family Swap-Pair (Gemini MP4 + Claude 1-fps strips, 0 flips target):**
   - MUST sweep `COUPLING = 0` control `4/4` clear (`0` flips).
   - MUST avoid unanimous `clear/clear` loss against `Suminagashi` (`1,065 B`) and be evaluated head-to-head against reigning champion `Glaucus` (`1,799 B`).
   - Up to 2 honest kill-and-replace retries if any gate fails or visual craft falls short.
