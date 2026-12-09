# Frozen Brief — World 2: `Chiralis` (`experiments/chiral-dipolar-webgl-v1/`)

**Domain:** Non-Kirchhoff Chiral Active Matter — Bipolar Self-Assembling Dipolar Micro-Swimmers with Odd-Viscosity Transverse Forces & Head-to-Tail Magnetic Chain Alignment.  
**Format:** Open dark optical-trap `400×400` 60 fps (`720` frames, `12 s`) WebGL2/GLSL arena (NO circular Kirchhoff-Routh dish, NO point vortices, NO reaction-diffusion PDE).

## Physical Law
$N = 64$ active chiral magnetic dipoles $(\mathbf{x}_i, \theta_i, \sigma_i)$ — 32 dextral ($\sigma_i = +1$, warm burnished copper-gold) and 32 sinistral ($\sigma_i = -1$, cool mineral cobalt-cerulean) — evolve inside a soft quadratic optical trap $-\kappa \mathbf{x}_i$:
- **Exact Newton's-Third-Law Antisymmetric Pairwise Forces ($\mathbf{F}_{ij} = -\mathbf{F}_{ji}$):**
  - Short-range steric repulsion + dipolar attraction modulated by relative orientation $\cos(\theta_i - \theta_j)$ so dipoles self-assemble head-to-tail into flexible undulating chains.
  - Odd-viscosity chiral transverse force $\mathbf{F}_{ij}^\perp = \chi \frac{\sigma_i + \sigma_j}{r_{ij}^2 + r_0^2} \hat{\mathbf{r}}_{ij}^\perp$ (exact antisymmetry $\mathbf{F}_{ji}^\perp = -\mathbf{F}_{ij}^\perp$), driving same-chirality clusters into counter-rotating spiral gears while letting opposite chiralities braid along shared boundaries.
- **Orientation & Active Propulsion:**
  - $\dot{\theta}_i = \omega_0 \sigma_i + \text{COUPLING} \cdot \sum_{j \ne i} \frac{J_a \sin(\theta_j - \theta_i) + J_c \sin(2\phi_{ij} - \theta_i - \theta_j)}{r_{ij}^2 + r_0^2}$
  - $\dot{\mathbf{x}}_i = v_0 \hat{\mathbf{p}}(\theta_i) - \kappa \mathbf{x}_i + \text{COUPLING} \cdot \sum_{j \ne i} \mathbf{F}_{ij}$
  - Under `COUPLING = 0`, each dipole retains its intrinsic chiral rotation and self-propulsion, executing trivial uncoupled periodic orbits with zero chain assembly, zero collective vorticity, and zero inter-dipole force.

## Materiality & Negative Space (Human-Calibrated)
- **Preserved negative space (`>= 50%` deep obsidian velvet):** Explicitly avoids coarse uniform turbulence saturation (`nematis` failure mode).
- **Dual-tone warm/cool palette:** Articulated luminous micro-spindles (warm copper-gold with pearl-ivory polar tip for $\sigma = +1$; luminous cobalt-sapphire with ice-pearl tip for $\sigma = -1$) trailing silky, exponentially decaying calligraphic silk ribbons rendered in a `400×400` FP16 WebGL2 persistence FBO, with incandescent champagne accents where opposite-chirality wakes braid.

## Preregistered Hard Gates
1. **Complexity:** `tier === "micro-law"`, `gzipBytes <= 1800`, `tokenCount <= 4500` (log combined JS+GLSL tokens), `isPureMinification: false`.
2. **Performance:** Hardware WebGL2 render via `render-p5-webgl.mjs`, `720` frames, `0` errors, `drawMsMedian <= 16.6 ms`.
3. **Vitality (`check-vitality.mjs --strict`):** `pass: true`, `0` vetoes, `0` warnings (`COUPLING = 0` uncoupled control must trigger `TIGHT_LOOP_OR_PLATEAU` or veto).
4. **Grade-1 Verifier (`check-chiral-law.mjs`):**
   - Exact internal force antisymmetry: `maxForceSum < 1e-12` (Newton's 3rd law on all internal pairwise forces).
   - Bounded optical-trap containment: `maxRadius < 192`, zero `NaN`/`Infinity`, `minPairDist >= 3.5` (steric non-overlap).
   - Emergent dipolar chain/alignment order: local head-to-tail polar order significantly exceeds uncoupled control (`chainOrderGain >= 0.25`) AND collective trajectory divergence vs `COUPLING = 0` (`meanPairwiseDivergence >= 40 px`).
   - Counterfactual `COUPLING = 0` yields exact `0` internal pairwise force and exact `0` angular-velocity perturbation from $\omega_0 \sigma_i$.
5. **Blind Dual-Family Swap-Pair (Gemini MP4 + Claude 1-fps strips, 0 flips target):**
   - MUST sweep `COUPLING = 0` control `4/4` clear (`0` flips).
   - MUST avoid unanimous `clear/clear` loss against `Suminagashi` (`1,065 B`).
   - Up to 2 honest kill-and-replace retries if any gate fails or output looks noisy/muddy.
