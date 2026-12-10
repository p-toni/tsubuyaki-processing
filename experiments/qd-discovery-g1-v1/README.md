# Ladder G — Milestone G1: Unattended `Mode A` MAP-Elites Discovery (`experiments/qd-discovery-g1-v1/`)

**Zero hand-picked genomes, zero hand-authored `ORGANS`, zero inner-loop VLMs: pure-physics Quality-Diversity autonomously discovers two unseen `48³` self-advecting 3D worlds (`g1a-cleave`, `g1a-labyrinth`) and two distinct `8.312 rad/s` Newtonian creatures (`g1b-hopper`, `g1b-sprinter`).**

![Ladder G1 4x5 comparison](./comparison.jpg)
*Rows (top to bottom): `g1a-cleave` (`48³` unseen splitting copper-sapphire shell, `distF1 = 6.770`), `g1a-labyrinth` (`48³` unseen labyrinthine curl relief, `curl3D = 18,703`), `g1b-hopper` (`96 B` zero-`ORGANS` upright vaulting creature, `OMEGA = 8.312`), and `g1b-sprinter` (`96 B` zero-`ORGANS` low-slung twin-fin sprinter, `OMEGA = 8.312`). Columns: frames 0, 180, 360, 540, 719.*

## Artifacts
- [`brief.md`](./brief.md) — Frozen preregistered brief & hard gates
- [`qd-genesis3d.mjs`](./qd-genesis3d.mjs) & [`g1a-archive.json`](./g1a-archive.json) — Unattended `400`-rollout 10D MAP-Elites on immutable `Genesis3D` `kernel48.js` (`6/6` GPU survivors)
- [`v1-qd.js`](./v1-qd.js), [`engine-qd.js`](./engine-qd.js) (`1,799 B` `micro-law`, evolvable `OMEGA`), [`qd-phyla.mjs`](./qd-phyla.mjs), & [`g1b-archive.json`](./g1b-archive.json) — Unattended `1,800`-rollout zero-`ORGANS` biomechanical MAP-Elites (`14/16` niches)
- [`check-g1-qd-law.mjs`](./check-g1-qd-law.mjs) — Standalone Grade-1 verifier (`7/7 PASS`)
- [`g1a-cleave.mp4`](./g1a-cleave.mp4), [`g1a-labyrinth.mp4`](./g1a-labyrinth.mp4), [`g1b-hopper.mp4`](./g1b-hopper.mp4), [`g1b-sprinter.mp4`](./g1b-sprinter.mp4) — Verified 720-frame 60fps renders (`0.0–0.1 ms` draw, `0` errors)
- [`result.json`](./result.json) & [`selection.md`](./selection.md) — Full quantitative & `16/16 clear` dual-timescale causal verification

## Reproduce
```bash
node scripts/check-complexity.mjs --compare experiments/qd-discovery-g1-v1/v1-qd.js experiments/qd-discovery-g1-v1/engine-qd.js
node experiments/qd-discovery-g1-v1/check-g1-qd-law.mjs
```
