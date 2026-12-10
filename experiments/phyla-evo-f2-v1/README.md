# Ladder F — Milestone F2: `Phyla` (`experiments/phyla-evo-f2-v1/`)

**One immutable `1,800 B` zero-anatomy tapered-capsule RGB-blended Newtonian 3D engine → BOTH a graceful velvet cottontail rabbit (`160 B`, Mammalia) AND a leaping emerald tree frog (`160 B`, Amphibia) plus an open-ended `64 B` alien hopper solely by swapping byte genomes (`0.0 ms/frame`, `FRICTION = 0` exact `0.000000 px` momentum conservation).**

![Phyla 3x5 comparison](./comparison.jpg)
*Rows (top to bottom): `g_open` (`64 B`, open-ended locomotion control with ZERO anatomical/pigment target), `g_rabbit` (`160 B`, Mammalia — tapered velvet cottontail rabbit with zero false pink paw rings), and `g_frog` (`160 B`, Amphibia — leaping emerald tree frog with bulging eyes, ivory belly, and Z-folded hind legs) — all executing on the identical immutable [`engine.js`](./engine.js) (`SHA-256: 58db9c394ff755f4b7afb507fac43a2daebe1261b69be252b866cb668f370925`, ZERO hardcoded species anatomy). Columns: frames 0, 150, 330, 510, 690.*

## Artifacts
- [`brief.md`](./brief.md) — Frozen preregistered problem statement & hard gates
- [`v1.js`](./v1.js) — Readable baseline (`2,174 B` canonical gzip, `lab-study`)
- [`engine.js`](./engine.js) — Final immutable zero-anatomy tapered-capsule RGB-blended 3D micro-law (`1,800 B` canonical gzip, `tier: "micro-law"`, `isPureMinification: false`)
- [`evolve-genomes.mjs`](./evolve-genomes.mjs) — Deterministic offline evolutionary discovery (`seed = 20261211`, starting from random bytes)
- [`genomes.json`](./genomes.json) & [`evolution-log.json`](./evolution-log.json) — Evolved `64 B` (`g_open`) and `160 B` (`g_rabbit`, `g_frog`) genomes + fitness history
- [`check-phyla-law.mjs`](./check-phyla-law.mjs) — Grade-1 physics, momentum conservation (`FRICTION=0`), passive ablation (`IMPULSE=0`), and multi-phyla diversity verifier (`7/7 PASS`)
- [`phyla-open.mp4`](./phyla-open.mp4), [`phyla-rabbit.mp4`](./phyla-rabbit.mp4), [`phyla-frog.mp4`](./phyla-frog.mp4) — 720-frame 60fps WebGL2 renders (`0.0 ms` median draw, `0` errors)
- [`result.json`](./result.json) & [`selection.md`](./selection.md) — Full quantitative metrics, `8/8 clear` (`0` flips) control sweeps, and unanimous zero-hint multi-class AI naming

## Reproduce
```bash
node scripts/check-complexity.mjs --compare experiments/phyla-evo-f2-v1/v1.js experiments/phyla-evo-f2-v1/engine.js
node experiments/phyla-evo-f2-v1/check-phyla-law.mjs
```
