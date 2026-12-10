# Frozen Brief — Ladder G Milestone G2: Zero-Rescue `Mode B` Fresh-Brief Autonomous Stress Test (`experiments/modeb-unseen-g2-v1/`)

**Goal:** Measure our **TRUE, UNEDITED zero-rescue autonomous discovery rate** when isolated coding agents receive three brand-new physical/visual briefs NEVER built before in this repository, verified strictly through the **locked, non-editable** harness [`scripts/autonomous-loop.mjs`](../../scripts/autonomous-loop.mjs) (enforcing Coder–Verifier Separation).

## Protocol & Autonomy Rules
1. Three independent isolated autonomous workers (`b1-convection`, `b2-spinodal`, `b3-serpent`) run with **ZERO parent rescue**, **ZERO human parameter hints**, and a strict budget of **`<= 4` attempts** per brief (every attempt logged honestly in `attempts.json`, including killed attempts).
2. Workers MUST NOT edit `scripts/autonomous-loop.mjs`, `scripts/check-complexity.mjs`, `scripts/check-vitality.mjs`, or `scripts/render-p5-webgl.mjs`.
3. Every promoted candidate MUST pass **all locked gates**:
   - `scripts/autonomous-loop.mjs verify`: `tier === "micro-law"`, `gzipBytes <= 1800`, `tokenCount <= 4500`, `isPureMinification === false` vs readable `v1.js`, hardware WebGL2 `720` frames @ `400×400` 60 fps (`0` errors, `drawMsMedian <= 16.6 ms`), `check-vitality.mjs --strict` `0/0` intact AND ablated control fails `--strict` (or collapses `>= 4×`).
   - Brief-specific Grade-1 physical conservation / ablation check (`check-law.mjs`), verified independently by the coordinator against the actual source.
   - Dual-timescale (`1 fps × 12s` macro + `12 fps × 1s` micro) blind dual-family causal-control sweep (`4/4`, `0` flips).

## Three Brand-New Unseen Briefs
1. **`b1-convection` (Optical / Fluid — *Boussinesq Thermal-Buoyancy Convection Plumes*):** Coupled 2D Boussinesq thermal-buoyancy fluid (`T` driving buoyancy vorticity/velocity plumes, incompressible flow advecting heat & refractive mineral-amber/obsidian/celadon optical relief inside a circular or framed vessel; `COUPLING = 0` zeroes buoyancy & advection identically).
2. **`b2-spinodal` (Morphogenetic / Active — *Conserved Cahn-Hilliard Spinodal Coarsening with Active Shear*):** Mass-conserving 2D Cahn-Hilliard phase separation (`∂t φ = ∇²(φ³ - φ - κ∇²φ) - u·∇φ`) conserving mean order parameter `|mean(φ)_final - mean(φ)_0| < 1e-3` while sculpting lustrous warm-copper/porcelain vs deep-indigo mineral relief under gentle active shear (`COUPLING = 0` zeroes evolution identically).
3. **`b3-serpent` (Embodied / 3D — *3D Viscous Resistive Force Theory Undulating Sea-Serpent*):** True 3D articulated multi-link elastic ribbon/serpent with traveling muscular wave propelled strictly by anisotropic viscous drag (`C_perp > C_par`) rendered via smooth tapered 3D raymarching over a sunlit caustic floor (`ANISO = 0` isotropic drag yields exact `0.00 px` forward thrust; `IMPULSE = 0` yields `0` motion!).

## Preregistered Pass / Kill Gate
- **Autonomous Pass Gate:** `>= 2/3` unseen briefs pass ALL locked gates unattended (`0` parent rescues) **AND** the combined Ladder G (`G1 + G2`) autonomous discoveries win or tie **`>= 50%`** against matched human-crafted Ladder B–F champions on the consolidated SHA-256-sealed blind human ballot.
- **Honest Kill Gate:** Any brief failing within `4` attempts is archived honestly as `KILLED` with exact stage failure diagnosis (`synthesis`, `compression`, `stability`, `vitality`, or `causal-ablation`) — NEVER rescued manually.
