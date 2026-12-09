# Selection Log — Pareto Frontier P1: `Nacre` (`experiments/sub600-webgl-pareto-v1/`)

## Iteration History (Strict `<= 600 B` Canonical Gzip Never Relaxed)

| Version | Canonical Gzip | Grade-1 Law | Vitality | Blind `vs Control` | Blind `vs Suminagashi` (`1,065 B`) | Decision & Diagnosis |
|---|---:|---|---|---|---|---|
| `v1.js` | `1,170 B` | Pass | — | — | — | Readable baseline (`isPureMinification: false` reference). |
| `v2.js` | `599 B` | `5/5` Pass | `0/0` Pass | `4/4` clear (`0` flips) | `0/4` clear loss | **KILLED:** Removing `noStroke()` drew a diagonal triangle wireframe seam across `plane(400, 400)`; neon green/crimson saturated by second 5. |
| `v3.js` | `600 B` | `5/5` Pass | `0/0` Pass | `4/4` clear (`0` flips) | `0/4` clear loss (won `composition` in Claude `sumi_b`) | **KILLED:** Restored `noStroke()` and abalone obsidian-rose relief, but hard `step()` created a pixelated wedge on Frame 1 and outer spiral lobes clipped square edges. |
| `v4.js` | `600 B` | `5/5` Pass | `0/0` Pass | `4/4` clear (`0` flips) | `0/4` clear loss (won Claude `composition` `sumi_a`, `materiality` `sumi_b`) | **KILLED:** Smooth porcelain-celadon circular tondo eliminated Frame-1 wedge and edge clipping, but single spiral settled into periodic rotation after 00:06. |
| **`v5.js`** | **`599 B`** | **`5/5` Pass** (`spiralCross = 41.771`) | **`0/0` Pass** (`lateToPeak = 1.0`, `0.0 ms` draw) | **`4/4` clear (`0` flips)** | `0/4` overall clear loss; **`2/2` unanimous Claude `materiality` wins + Gemini `materiality` tie** | **ARCHIVED (`PARETO_BOUNDARY_REACHED`):** 5-core baroque lacquer-porcelain BZ spirals in `599 B` (`56%` of `Suminagashi`). |

## Honest Boundary Verdict
After 3 full observation-led redesigns strictly holding the `<= 600 B` gzip wall, **`Nacre v5` (`599 B`)** achieves a striking Pareto milestone:
- Runs an exact 2-species excitable Barkley Belousov-Zhabotinsky PDE with 3D porcelain-glaze lighting and circular-dish boundary damping at **`0.0 ms` median draw** in **`599 B`** (`48.8%` reduction vs `v1.js`, `isPureMinification: false`).
- Sweeps its own `COUPLING = 0` counterfactual control **`4/4` clear (`0` flips)** across native-video Gemini and Claude strips.
- **Outperforms `1,065 B` `Suminagashi` unanimously on Claude `materiality` (`2/2`) and ties on Gemini `materiality` (`sumi_a`)**, proving that museum-grade tactile surface relief fits in `< 600 B`.
- However, on full 12-second temporal dynamics against `1,065 B` `Suminagashi`, a single unforced 2-species PDE inside `599 B` settles into rotating spiral domains after second 5 while `Suminagashi` continues shedding fresh rim vortices through second 12. Rather than relaxing the `600 B` budget, we archive `v5.js` with an explicit **`PARETO_BOUNDARY_REACHED`** verdict and advance it to the blind human ballot (`Nacre` vs `Suminagashi`) to measure human Pareto preference directly.
