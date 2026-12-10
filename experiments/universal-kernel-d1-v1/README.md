# Unimorph — Ladder D Milestone D1 (`experiments/universal-kernel-d1-v1/`)

**One immutable `1,266 B` WebGL2/GLSL field kernel → four distinct physical universes from `32 B` (`8`-float) symmetry genomes.**

![Unimorph 4-universe bifurcation strip from identical Frame-1 seed](comparison.jpg)

*Rows from top to bottom (frames 1, 180, 360, 540, 720 — all starting from the exact same Frame-1 seed and identical `kernel.js` SHA-256 `a55deee63894e67e...`):*
1. **`quanta`** ([quanta.mp4](quanta.mp4)) — Gross-Pitaevskii / Quantum BEC Superfluid (`0.048%` probability-norm drift)
2. **`spira`** ([spira.mp4](spira.mp4)) — Complex Ginzburg-Landau Spiral-Defect Turbulence (`varianceRetention4xTo1x = 0.961`)
3. **`morpho`** ([morpho.mp4](morpho.mp4)) — Turing Reaction-Diffusion Coral Morphogenesis (`trJ0 = -0.16, detJ0 = +0.1792, minDetJk = -1.053`, `3.138×` growth)
4. **`unda`** ([unda.mp4](unda.mp4)) — Linear Dispersive Wave Tank & Snell Caustics (`al = be = 0`, `decayRatio = 0.8517`)

## Files
- [brief.md](brief.md) — Preregistered frozen brief & hard gates
- [v1.js](v1.js) — Readable RK2 baseline (`1,896 B` gzip, `lab-study`)
- [kernel.js](kernel.js) — Immutable symplectic-unitary WebGL2 micro-law (`1,266 B` gzip, `0.1 ms` median draw @ `400×400` 60 fps, `-33.23%` gzip vs `v1.js`, `isPureMinification: false`)
- [genomes.json](genomes.json) — Four `8`-float (`32 B`) symmetry/coupling genomes `[Du, Dv, Dx, mu, om, al, be, ga]`
- [check-unimorph-law.mjs](check-unimorph-law.mjs) — Unified Grade-1 multi-universe verifier (`7/7` pass)
- [result.json](result.json) — Consolidated metrics & SHA-256 digests
- [selection.md](selection.md) — Iteration log, `16/16` blind dual-family control verdicts, & unsealed `4/4` blind human sweep over `Suminagashi`
- [ladder-d-manifest.json](ladder-d-manifest.json) / [ladder-d-manifest.json.sha256](ladder-d-manifest.json.sha256) / [ladder-d-ballot.json](ladder-d-ballot.json) — Verified SHA-256-sealed Ladder D blind human ballot (`3183eb78...`: `OK`; `Unimorph` swept `Suminagashi` **`4/4`** — `quanta` clear, `spira` clear, `unda` clear, `morpho` slight)

## Reproducibility
```bash
node scripts/check-complexity.mjs --compare experiments/universal-kernel-d1-v1/v1.js experiments/universal-kernel-d1-v1/kernel.js
node experiments/universal-kernel-d1-v1/check-unimorph-law.mjs
for w in quanta spira morpho unda; do
  node scripts/check-vitality.mjs experiments/universal-kernel-d1-v1/${w}.mp4 --strict
done
```
