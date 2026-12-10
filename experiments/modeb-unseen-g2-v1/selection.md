# Selection & Verification Report — Ladder G Milestone G2: Zero-Rescue `Mode B` Stress Test

## Summary Verdict
**ZERO-RESCUE AUTONOMOUS BREAKTHROUGH — `3/3 (100%)` UNSEEN PHYSICAL BRIEFS PASSED ALL LOCKED GATES UNATTENDED (`0` PARENT RESCUES, `12/12 CLEAR` CAUSAL SWEEP, `0` FLIPS) — AWAITING BLIND HUMAN BALLOT**

Three independent isolated autonomous coding workers received brand-new physical briefs NEVER built before in this repository, capped strictly at `<= 4` attempts each, verified exclusively through the locked read-only harness [`scripts/autonomous-loop.mjs`](../../scripts/autonomous-loop.mjs) (`0` external edits, `0` parent rescues). **All three passed 100% unattended** — clearing the preregistered `>= 2/3` autonomous pass gate.

| Unseen Brief | Attempts | `micro-law` Size (`isPureMinification: false`) | GPU Draw | Independent Grade-1 Proof | Locked Vitality & Causal Collapse | Dual-Family Causal Kill-Gate (`0` Flips) |
|---|---|---|---|---|---|---|
| **[`b1-convection`](./b1-convection/law.js)** (*Boussinesq Thermal-Buoyancy Plumes*) | `2 / 4` | **`1,788 B`** (`-24.8%` vs `v1.js`, `351` tok) | **`0.1 ms`** | `7/7 PASS`: exact streamfunction `maxDiv = 2.22e-16`, `plumeRiseY = 0.688`, `BUOY=0` & `COUPLING=0` exact `0` | PASS (`0/0`; ctrl fails `DEAD_STATIC`, `2000×` collapse) | **4/4 clear** (Gemini `2/2`, Claude dual `2/2`) |
| **[`b2-spinodal`](./b2-spinodal/law.js)** (*Conserved Cahn-Hilliard Spinodal Coarsening*) | `3 / 4` | **`1,794 B`** (`-21.2%` vs `v1.js`, `359` tok) | **`0.2 ms`** | `10/10 PASS`: Dekker hi+lo fp16 mass conservation **`1.597e-8`** (`< 1e-3`), `maxDivU = 4.34e-19`, `std` `21.15×`, `COUPLING=0` exact `0` | PASS (`0/0`; ctrl fails `DEAD_STATIC`, `1250×` collapse) | **4/4 clear** (Gemini `2/2`, Claude dual `2/2`) |
| **[`b3-serpent`](./b3-serpent/law.js)** (*3D Viscous RFT Undulating Sea-Serpent*) | `4 / 4` | **`1,796 B`** (`-54.8%` vs `v1.js`, `1,035` tok) | **`0.1 ms`** | `10/10 PASS`: `630.4 px` net swimming, `maxInternalForceSum = 8.51e-15`, **`ANISO = 0` exact `0.000000 px`** thrust while undulating `115.7 px`, `IMPULSE = 0` exact `0` | PASS (`0/0`, `late/peak = 1.000`; ctrl fails `DEAD_STATIC`, `556×` collapse) | **4/4 clear** (Gemini `2/2`, Claude dual `2/2`) |

## Autonomous Visual Self-Correction Observed (Zero Human Rescue)
Every single worker used visual inspection of locked dual-timescale renders (`intact_dual.jpg` & `intact_keyframes_5x1.jpg`) to fix real physical/optical defects unattended:
- **B1 (`Attempt 1 → 2`):** Caught `128×128` rim stair-stepping on Frame 1; upgraded to `144×144` with boundary normal damping (`edgeSoft`) and unified signed-temperature backlit amber/celadon relief.
- **B2 (`Attempt 1 → 2 → 3`):** Autonomously invented Dekker hi+lo (`round(1024φ)/1024`) compensated fp16 storage to achieve `1.597e-8` mass conservation, then caught wide-tap contour echoes on 1:1 visual review and replaced them with $C^1$-smooth cubic texel interpolation + 9-point isotropic Sobel normals.
- **B3 (`Attempt 1 → 2 → 3 → 4`):** Caught shadow cutoff halos, joint beads, tail-tip hook, snout pinch, and shadow-march underflow (`d=9.` darkening seabed) across 4 self-directed iterations, delivering graceful 18-node sunlit seabed swimming.

## Next Step: Consolidated Blind Human Ballot
Each autonomous G2 world faces a human-crafted Ladder B–F champion head-to-head alongside G1's autonomous MAP-Elites discoveries (`G01–G06`, interleaved and SHA-256-sealed).
