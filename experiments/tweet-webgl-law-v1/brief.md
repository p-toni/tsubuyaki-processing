# Frozen Brief — Pareto Frontier P2: `Kuroshio` (`experiments/tweet-webgl-law-v1/`)

**Domain:** True **`<= 280` X-Weighted-Character `#つぶやきProcessing`** Coupled Vortex-Advected Swarm / Chiral Biot-Savart Fluid Law (`tier === "tweet"`, executable p5.js including `//#つぶやきProcessing`).  
**Format:** Full-bleed `400×400` 60 fps (`720` frames, `12 s`) rendered via `scripts/render-p5-webgl.mjs` (`<= 280` X-weighted chars verified by `scripts/check-length.mjs`).

## Physical Law (True Tweet-Scale Coupled Hydrodynamic / Kuramoto-Vortex Law)
Inside **259 characters of executable p5.js code** (+ 21 weighted chars for `//#つぶやきProcessing` = `<= 280`), a coupled **2D Biot-Savart / Chiral-Swarm Vortex Field** mutually advects $N$ particles and coherent vortex cores:
- Every particle/swimmer responds strictly to the **mutual Biot-Savart / chiral velocity induced by all peers**, spontaneously organizing from an initially scattered cloud into swirling multi-vortex filaments, curved tidal eddies, and dark-on-cream sumi-e ink currents over 12 seconds.
- **Counterfactual `COUPLING = 0` Ablation:** Zeroing the mutual interaction term (`0` instead of the coupling factor) keeps Frame 1 identical while collapsing vortex roll-up, angular momentum transport, and filament clustering identically (`controlVorticityGain === 0`).

## Preregistered Hard Gates
1. **True Tweet Length (`check-length.mjs` + `check-complexity.mjs`):** `xWeightedLength <= 280` (with `//#つぶやきProcessing`), `tier === "tweet"`.
2. **Performance:** Deterministic 720-frame render via `scripts/render-p5-webgl.mjs`, `0` errors, `drawMsMedian <= 16.6 ms`.
3. **Vitality (`check-vitality.mjs --strict`):** `pass: true`, `0` vetoes, `0` warnings.
4. **Grade-1 Verifier (`check-tweet-law.mjs`):**
   - Exact numerical proof of mutual physical coupling: finite bounded trajectories, non-trivial emergent coherent vortex/swirl organization (`swirlCoherenceGain >= 0.35`, `meanTrajectoryDeflection >= 30 px` vs uncoupled control), and `0` mutual coupling perturbation when severed.
5. **Blind Dual-Family Swap-Pair:**
   - MUST sweep its uncoupled control **`4/4` clear** (`0` flips) across Gemini MP4 & Claude strips.
   - Evaluated head-to-head against our prior `280`-char benchmark **`Shoal`** (`experiments/proximity-swarm-v1/shoal.mp4` or `Suminagashi`) in the consolidated blind human ballot!
