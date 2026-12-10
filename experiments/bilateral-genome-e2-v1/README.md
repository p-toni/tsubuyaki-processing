# Ladder E — Milestone E2: `Bilateria` (`experiments/bilateral-genome-e2-v1/`)

**One immutable `1,783 B` zero-anatomy Newtonian 3D bilateral multi-material engine (`engine.js`) × evolved compact byte genomes (`64 B` alien hopper & `160 B` bilateral hopping lagomorph) testing $96\text{ B} < K_{\text{human}}(\text{rabbit}) \le 160\text{ B}$.**

![Bilateria 3x5 comparison](./comparison.jpg)
*Rows (top to bottom) driven by the **exact same immutable [`engine.js`](./engine.js)** (`SHA-256: 26986ae5e48830f4e532c92d3286fe9e6deab266a96fbc3a95c3e73cfaad3446`, zero hardcoded rabbit anatomy): Row 1 = `G64` (`64 B`, open-ended hopper with ZERO anatomical target); Row 2 = `G160` (`160 B`, co-evolved bilateral multi-material bounding lagomorph, `+1,073.7 px`, `16` hops, `36.7 px` lift); Row 3 = `G160` with `IMPULSE = 0` passive ablation. Columns: non-aliased frames `0, 150, 330, 510, 690`.*

## Artifacts
- [`brief.md`](./brief.md) — Frozen preregistered problem statement & hard gates
- [`v1.js`](./v1.js) — Readable baseline (`2,611 B` canonical gzip, `lab-study`)
- [`engine.js`](./engine.js) — Final immutable zero-anatomy 3D engine (`1,783 B` canonical gzip, `tier: "micro-law"`, `isPureMinification: false`, `0.0 ms` median draw)
- [`evolve-genomes.mjs`](./evolve-genomes.mjs) — Deterministic seeded (`seed = 20261210`) offline evolutionary discovery for `G64` and `G160`
- [`genomes.json`](./genomes.json) & [`evolution-log.json`](./evolution-log.json) — Evolved byte genomes and full generation telemetry
- [`check-bilateria-law.mjs`](./check-bilateria-law.mjs) — Grade-1 Newtonian conservation, bilateral diversity & locomotion verifier (`7/7 PASS`)
- [`bilateria-g64.mp4`](./bilateria-g64.mp4) & [`bilateria-g160.mp4`](./bilateria-g160.mp4) — 720-frame 60fps WebGL2 renders
- [`result.json`](./result.json) & [`selection.md`](./selection.md) — Quantitative proof, blind control sweep (`4/4`, `0` flips), and zero-hint blind AI naming

## Reproduce
```bash
node scripts/check-complexity.mjs --compare experiments/bilateral-genome-e2-v1/v1.js experiments/bilateral-genome-e2-v1/engine.js
node experiments/bilateral-genome-e2-v1/check-bilateria-law.mjs
```
