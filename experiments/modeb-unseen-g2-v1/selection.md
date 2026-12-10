# Selection & Verification Report — Ladder G Milestone G2: Zero-Rescue `Mode B` Stress Test

## Summary Verdict
**AUTONOMOUS DISCOVERY LOOP ESTABLISHED & HUMAN-VALIDATED — `3/3 (100%)` ZERO-RESCUE ENGINEERING PASS RATE, `2/3 CLEAR` MODE B BLIND HUMAN WINS (`b3-serpent` DETHRONED `Vortica` `CLEAR` IN `G03`; `b2-spinodal` BEAT `Suminagashi` `CLEAR` IN `G04`), AND `3/6 (50.0%)` COMBINED LADDER G PASS GATE CLEARED BLINDLY!**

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

## Unsealed Blind Human Ballot (`ladder-g-manifest.json`: `OK`, `sha256: a03b3c2c...`)
- **`G03` (`G2-B3 · serpent` vs `Vortica`):** **`G2-B3 · serpent` (`clear`)** — a zero-rescue autonomous 3D Resistive Force Theory sea-serpent (`1,796 B`, `0.1 ms`) decisively dethroned our 3D Biot-Savart champion `Vortica` (`1,791 B`) blindly!
- **`G04` (`G2-B2 · spinodal` vs `Suminagashi`):** **`G2-B2 · spinodal` (`clear`)** — zero-rescue Dekker-compensated Cahn-Hilliard (`1,794 B`, `1.597e-8` mass drift) decisively beat `Suminagashi`!
- **`G06` (`G2-B1 · convection` vs `Caustica`):** **`Caustica` (`slight`)** — undefeated optical champion `Caustica` retained its crown by only `slight` against zero-rescue `b1-convection` (`1,788 B`, `maxDiv = 2.22e-16`).
- **Combined Ladder G Pass Gate (`G01–G06`):** **`3/6` (`50.0%`, all 3 `clear`!)** autonomous decisive wins vs human-crafted Ladder B–F champions (`G02` `g1a-labyrinth > Omnis3D gyroid` `clear`, `G03` `g2-b3-serpent > Vortica` `clear`, `G04` `g2-b2-spinodal > Suminagashi` `clear`) — **PASS (`>= 50%` preregistered gate cleared)!**
- Archived proof: [`ladder-g-manifest.json`](./ladder-g-manifest.json), [`ladder-g-manifest.json.sha256`](./ladder-g-manifest.json.sha256), [`ladder-g-ballot.json`](./ladder-g-ballot.json).
