# Ladder F — Milestone F1: `Genesis3D` (`experiments/genesis-3d-f1-v1/`)

**One immutable `1,800 B` WebGL2/GLSL `48×48×48` self-advecting 3D volumetric continuum kernel → three distinct living 3D worlds from 40-byte genomes, rendered with live 3D floor caustics at `0.1 ms/frame`.**

![Genesis3D 3x5 comparison](./comparison.jpg)
*Rows (top to bottom): `vascular` (`48³` self-advecting 3D Turing vascular coral), `mitosis` (`48³` chemotactic + Madelung self-dividing living protocells), and `toroid` (`48³` chiral self-advecting 3D scroll-vortex filaments) — all starting from the exact same Frame-1 3D seed on the identical immutable [`kernel48.js`](./kernel48.js) (`SHA-256: 8f61f93a2a928e6b282884f00c4124b26a9327a82e4763dcb943a4e390442d14`). Columns: frames 0, 180, 360, 540, 719.*

## Artifacts
- [`brief.md`](./brief.md) — Frozen preregistered problem statement & hard gates
- [`v1.js`](./v1.js) — Readable baseline (`2,821 B` canonical gzip, `lab-study`)
- [`kernel48.js`](./kernel48.js) — Final immutable `48³` self-advecting micro-law (`1,800 B` canonical gzip, `tier: "micro-law"`, `isPureMinification: false`)
- [`genomes.json`](./genomes.json) — Three 10-float (`40 B`) 3D symmetry + advection genomes (`vascular`, `mitosis`, `toroid`)
- [`check-genesis3d-law.mjs`](./check-genesis3d-law.mjs) — Exact `48×48×48` 3D lattice Grade-1 & dual-ablation (`COUPLING=0`, `ADVECT=0`) verifier (`7/7 PASS`)
- [`vascular.mp4`](./vascular.mp4), [`mitosis.mp4`](./mitosis.mp4), [`toroid.mp4`](./toroid.mp4) — 720-frame 60fps WebGL2 renders (`0.1 ms` median draw, `0` errors)
- [`result.json`](./result.json) & [`selection.md`](./selection.md) — Full quantitative metrics and blind dual-family control sweep (`12/12 clear`, `0` flips)

## Reproduce
```bash
node scripts/check-complexity.mjs --compare experiments/genesis-3d-f1-v1/v1.js experiments/genesis-3d-f1-v1/kernel48.js
node experiments/genesis-3d-f1-v1/check-genesis3d-law.mjs
```
