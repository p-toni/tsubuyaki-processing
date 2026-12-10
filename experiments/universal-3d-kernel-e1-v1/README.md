# Ladder E — Milestone E1: `Omnis3D` (`experiments/universal-3d-kernel-e1-v1/`)

**One immutable `1,797 B` WebGL2/GLSL 3D volumetric field kernel → three distinct 3D physical universes from 32-byte symmetry genomes, rendered with live 3D refracted floor caustics at `0.1 ms/frame`.**

![Omnis3D 3x5 comparison](./comparison.jpg)
*Rows (top to bottom): `soliton` (3D Gross-Pitaevskii quantum superfluid condensate), `helix` (3D Complex Ginzburg-Landau scroll-wave filaments), and `gyroid` (3D Turing bicontinuous coral morphogenesis) — all starting from the exact same Frame-1 3D seed on the identical immutable [`kernel3d.js`](./kernel3d.js) (`SHA-256: bda3403a29dc1e25857c8fc61dacb3cfa40a2c7a01fbe8c6ea4cb4bd5bc1ebcf`). Columns: frames 0, 180, 360, 540, 719.*

## Artifacts
- [`brief.md`](./brief.md) — Frozen preregistered problem statement & hard gates
- [`v1.js`](./v1.js) — Readable baseline (`2,890 B` canonical gzip, `lab-study`)
- [`kernel3d.js`](./kernel3d.js) — Final immutable 3D volumetric micro-law (`1,797 B` canonical gzip, `tier: "micro-law"`, `isPureMinification: false`)
- [`genomes.json`](./genomes.json) — Three 8-float (`32 B`) 3D symmetry genomes (`soliton`, `helix`, `gyroid`)
- [`check-omnis3d-law.mjs`](./check-omnis3d-law.mjs) — Exact `32×32×32` 3D lattice Grade-1 verifier (`6/6 PASS`)
- [`soliton.mp4`](./soliton.mp4), [`helix.mp4`](./helix.mp4), [`gyroid.mp4`](./gyroid.mp4) — 720-frame 60fps WebGL2 renders (`0.1 ms` median draw, `0` errors)
- [`result.json`](./result.json) & [`selection.md`](./selection.md) — Full quantitative metrics and blind dual-family control sweep (`12/12`, `0` flips)

## Reproduce
```bash
node scripts/check-complexity.mjs --compare experiments/universal-3d-kernel-e1-v1/v1.js experiments/universal-3d-kernel-e1-v1/kernel3d.js
node experiments/universal-3d-kernel-e1-v1/check-omnis3d-law.mjs
```
