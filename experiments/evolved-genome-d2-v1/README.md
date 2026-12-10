# Lagomorph — Ladder D Milestone D2 (`experiments/evolved-genome-d2-v1/`)

**One immutable `1,772 B` Newtonian 3D physics + ceramic raymarcher (`ZERO` species anatomy) × offline-evolved byte genomes (`48 B` vs `96 B`).**

![Lagomorph 3-row comparison: G48 open hopper vs G96 evolved rabbit vs IMPULSE=0 control](comparison.jpg)

*Rows from top to bottom (frames 1, 151, 331, 511, 691 — all running the exact same immutable `engine.js` SHA-256 `e25a90e70b5ceec8...`):*
1. **`G48` (`48 B`, 8 nodes, ZERO anatomical target)** ([lagomorph-g48.mp4](lagomorph-g48.mp4)) — Open-ended locomotion evolution discovers a biomorphic hopper (`528.7 px` travel, `43` hops, `46.1%` airborne; blind AI labels: `"squirming blob"` / `"Hopping blob"`).
2. **`G96` (`96 B`, 16 nodes, Evo-Devo + Gait)** ([lagomorph-g96.mp4](lagomorph-g96.mp4)) — Ontogenetic Evo-Devo + 720-frame Newtonian gait evolution from 100% random bytes discovers an upright bounding lagomorph (`925.5 px` travel, `19` hops, `+28.8 px` lift, `0.599 rad` max tilt; zero-hint blind AI labels: **`"Hopping rabbit"`** / **`"Hopping bunny"`**).
3. **`IMPULSE = 0` Control (bottom row)** — Passive ablation collapses to `0` hops, `-1.33 px` settle drift, and `LATE_FREEZE` in strict vitality (swept `4/4` clear by `G96`). Under `FRICTION = 0` (muscles firing at 100% on frictionless ground), horizontal center-of-mass travel is **identically `0.000000 px`** on both `G48` and `G96`, proving 100% of forward locomotion comes from Newtonian ground-reaction impulse.

## Files
- [brief.md](brief.md) — Preregistered frozen brief & hard gates
- [v1.js](v1.js) — Readable baseline (`2,482 B` gzip, `lab-study`)
- [engine.js](engine.js) — Immutable Newtonian biomechanics + 3D raymarched smooth-capsule ceramic micro-law (`1,772 B` gzip, `0.1 ms` median draw @ `400×400` 60 fps, `-28.61%` vs `v1.js`, `isPureMinification: false`)
- [evolve-genomes.mjs](evolve-genomes.mjs) — Deterministic seeded offline evolutionary search (`seed = 20261209`)
- [genomes.json](genomes.json) — Evolved `G48` (`48 B`) and `G96` (`96 B`) uint8 developmental genomes
- [evolution-log.json](evolution-log.json) — Logged generation-by-generation fitness progression
- [check-lagomorph-law.mjs](check-lagomorph-law.mjs) — Grade-1 physics, exact Newtonian conservation, ablation & evolution verifier (`7/7` pass)
- [result.json](result.json) — Consolidated metrics, blind semantic naming verdicts (AI vs human) & SHA-256 digests
- [selection.md](selection.md) — Iteration log, blind AI verification, & unsealed blind human verdict (`HUMAN_SEMANTIC_BOUNDARY_NOT_REACHED_AT_96B`: human labeled both `S01`/`S02` `"something moving"` and preferred `Vortica` `clear` on `D03`; archived in [`ladder-d-ballot.json`](../universal-kernel-d1-v1/ladder-d-ballot.json))

## Reproducibility
```bash
node scripts/check-complexity.mjs --compare experiments/evolved-genome-d2-v1/v1.js experiments/evolved-genome-d2-v1/engine.js
node experiments/evolved-genome-d2-v1/check-lagomorph-law.mjs
node scripts/check-vitality.mjs experiments/evolved-genome-d2-v1/lagomorph-g48.mp4 --strict
node scripts/check-vitality.mjs experiments/evolved-genome-d2-v1/lagomorph-g96.mp4 --strict
```
