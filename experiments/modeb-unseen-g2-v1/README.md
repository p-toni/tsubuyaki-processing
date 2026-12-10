# Ladder G — Milestone G2: Zero-Rescue `Mode B` Fresh-Brief Stress Test (`experiments/modeb-unseen-g2-v1/`)

**`3/3 (100%)` brand-new unseen physical briefs synthesized, compressed (`<= 1,800 B`), verified via the locked read-only harness [`scripts/autonomous-loop.mjs`](../../scripts/autonomous-loop.mjs), visually self-refined, and causally cleared (`12/12 clear`, `0` flips) with ZERO parent rescues.**

![Ladder G2 3x5 comparison](./comparison.jpg)
*Rows (top to bottom): `b1-convection` (`1,788 B`, `0.1 ms`, 2D incompressible Boussinesq amber/celadon thermal plumes, Attempt 2/4), `b2-spinodal` (`1,794 B`, `0.2 ms`, Dekker hi+lo fp16 mass-conserving Cahn-Hilliard gold/indigo phase coarsening, Attempt 3/4), and `b3-serpent` (`1,796 B`, `0.1 ms`, 3D Resistive Force Theory jade-gold sea-serpent over turquoise seabed caustics, Attempt 4/4). Columns: frames 0, 180, 360, 540, 719.*

## Artifacts
- [`brief.md`](./brief.md) — Frozen preregistered stress-test brief & pass/kill gates
- [`b1-convection/`](./b1-convection/law.js) — `v1.js`, `law.js` (`1,788 B`), `check-law.mjs`, `b1-convection.mp4`, `attempts.json`, `summary.json`, `verify/`
- [`b2-spinodal/`](./b2-spinodal/law.js) — `v1.js`, `law.js` (`1,794 B`), `check-law.mjs`, `b2-spinodal.mp4`, `attempts.json`, `summary.json`, `verify/`
- [`b3-serpent/`](./b3-serpent/law.js) — `v1.js`, `law.js` (`1,796 B`), `check-law.mjs`, `b3-serpent.mp4`, `attempts.json`, `summary.json`, `verify/`
- [`result.json`](./result.json) & [`selection.md`](./selection.md) — Consolidated zero-rescue autonomous audit report

## Reproduce
```bash
node experiments/modeb-unseen-g2-v1/b1-convection/check-law.mjs
node experiments/modeb-unseen-g2-v1/b2-spinodal/check-law.mjs
node experiments/modeb-unseen-g2-v1/b3-serpent/check-law.mjs
```
