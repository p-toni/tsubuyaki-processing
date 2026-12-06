# Noctiluca Semantic Law Distillation (`noctiluca-distill-v1`)

This experiment pressure-tests the **Semantic Compression & Promotion Contract** ([`references/compression-promotion.md`](../../references/compression-promotion.md)): replacing byte-identical JS minification (`maxErr = 0`) with **iterative mechanism deletion and mathematical law unification**, measured by invariant lexical complexity ([`scripts/check-complexity.mjs`](../../scripts/check-complexity.mjs)), Grade-1 physical/ecological causality ([`check-distill.mjs`](check-distill.mjs)), Layer-1 vitality ([`scripts/check-vitality.mjs`](../../scripts/check-vitality.mjs)), real-time `60 fps` frame budget (`<= 16.6 ms`), and blinded bidirectional dual-family `Swap-Pair` judgment (`Gemini` native MP4 + `Claude` 1-fps strips) against [`Noctiluca v2`](../predator-prey-wake-v1/v2.js).

![Pareto Comparison: v2 vs d1 vs d2 vs d2_control](comparison.jpg)

*Rows top to bottom at frames `1, 193, 360, 540, 720`: (1) [`Noctiluca v2`](../predator-prey-wake-v1/v2.js), (2) [`d1.js`](d1.js), (3) [`d2.js`](d2.js), (4) `d2` severed-coupling control (`COUPLING = 0`).* [Watch `micro-law` `noctiluca-d2.mp4`](noctiluca-d2.mp4?raw=1) · [Frozen brief](brief.md) · [Blinded `Swap-Pair` selection](selection.md) · [Verification ledger](result.json)

## Verified Pareto Frontier (Complexity vs. Speed vs. Blind Craft)

| Artifact | Tier | Non-empty Lines | Raw Chars | Tokens | Canonical Gzip | Minification Flag | Local `drawMs` (med / max) | Fluid / Sensory Invariants | Blind Jury vs `v2` |
| --- | --- | ---: | ---: | ---: | ---: | --- | --- | --- | --- |
| [`v2.js`](../predator-prey-wake-v1/v2.js) (Prototype) | `lab-study` | `867` | `30,924` | `9,120` | `2,965 B` | Baseline | `7.8 / 13.8 ms` | `4.478e-12` div, `51.84×` vac | Reference elite |
| [`attempt-2.txt`](../predator-prey-wake-v1/attempt-2.txt) (Prior Golf) | `lab-study` | `3` | `8,563` (-72.3%) | `6,698` (-26.6%) | `2,723 B` (-8.2%) | **`isPureMinification: true`** | `71.3 / 175.2 ms`* | Byte-identical `720/720` PNG | — |
| [`d1.js`](d1.js) (Round 1: Pass Pruning) | `lab-study` | `313` | `16,314` (-47.2%) | `6,267` (-31.3%) | `2,451 B` (-17.3%) | `false` | `3.6 / 13.7 ms` | `6.698e-12` div, `48.6×` vac | Lost unanimously (`clear` Gem / `slight` Cl) |
| [`d2.js`](d2.js) (Round 2: Law Unification) | **`micro-law`** | **`227`** | **`11,562`** (-62.6%) | **`4,410`** (-51.6%) | **`1,799 B`** (-39.3%) | **`false`** | **`3.3 / 8.9 ms`** | **`4.108e-12` div, `9.0×` vac** | Lost unanimously (`clear` Gem / `slight` Cl); **Tied `d1`** |

*\*`attempt-2.txt` runtime recorded on the remote sandbox in [`predator-prey-wake-v1/result.json`](../predator-prey-wake-v1/result.json); `v2.js`, `d1.js`, and `d2.js` were timed head-to-head on identical Apple Silicon headless Chromium (`p5@1.11.3`).*

## What Each Distillation Round Tested

### Round 1 ([`d1.js`](d1.js)) — Cosmetic & Buffer Pruning Is Not Enough for `micro-law`
- Deleted `basinMaskInit`/`maskIdx`, per-pixel rim `Math.hypot`/`Math.exp`, `5×5` prey panic sparks, duplicated grid samplers, outer aura splines, inner visceral mantle splines, 18 radial fin-ribs, and 8 photophores; unified fluid advection to `200×200` + `40×40` velocity cache.
- **Finding #1**: Even after cutting `867 → 313` lines (`-63.9%`), pruning scaffolding alone left `d1.js` at `6,267` tokens / `2,451 B` gzip — still **`lab-study`**, because all four underlying explicit subsystems remained separate.

### Round 2 ([`d2.js`](d2.js)) — Crossing into `micro-law` via Mathematical Unification
- Deleted the `40×40` velocity cache (`gx/gy/gw`); organisms query exact `evalFluid` directly while `advectSilk` stores `|ω|` in `W0` (`128×128`).
- Replaced the separate advected `L0/L1` PDE and 2-pass MacCormack buffers with 1-pass semi-Lagrangian mineral silk (`M`) + **stretched-silk shear luminescence (`l = clamp(|∇M|₁ · |ω| · 3.0, 0, 0.94)`)** — automatically zeroing Frame 1 and `COUPLING = 0` luminescence without an extra advection field.
- Superposed hunter sensory pursuit, peer spacing, and wall return into a single steering vector + bearing call, applied the exact anisotropic projection identity (`0.78 v + 0.162 (v·u) u`), and unified Bezier wings & prey darts.
- **Finding #2**: `d2.js` crossed cleanly into **`micro-law`** (`4,410 <= 4,500` tokens, `1,799 <= 1,800 B` gzip, `3.3 ms` @ 60 fps) with zero minification hacks (`isPureMinification: false`), exact incompressibility (`max |∇·u| = 4.108e-12`, `max |u·n| = 6.661e-15`), `9.0×` sensory vacuole clearance, clean `check-vitality.mjs --strict` pass (`overallL1 = 0.07987`, `0` warnings), and unanimous (`clear`/`clear`) dual-family `Swap-Pair` ablation pass.

### Honest Lesson from the Blinded Dual-Family Jury
- **Where the irreducible aesthetic floor actually lies**: Both blind judge families independently caught that (a) `200×200` upscaling softened `v2`'s delicate `400×400` silk spirals (`d1` vs `v2`), and (b) solid Bezier wings + `|∇M|·|ω|` omission in calm pockets + late-frame `00:11` ray proximity cost `d2` against `v2`, even as **Claude preferred `d2`'s crisp ink filaments over `d1`'s thicker `200×200` MacCormack blur** (`d2` vs `d1` inter-family conflict tie).
- This confirms **why** Rung 7's true breakthrough requires an intrinsically unified continuum/implicit-organism substrate (`<= 1,800 B` from first principles) rather than refactoring a 4-subsystem explicit engine (`v2.js`) piece by piece — **while establishing that structural `micro-law` distillation eliminates 74% of code volume (`867 → 227` lines) and cuts `maxErr = 0` minification completely**.

## Reproduction

```sh
node scripts/check-complexity.mjs --compare experiments/predator-prey-wake-v1/v2.js experiments/noctiluca-distill-v1/d2.js
node experiments/noctiluca-distill-v1/check-distill.mjs
node scripts/check-vitality.mjs --strict experiments/noctiluca-distill-v1/noctiluca-d2.mp4
```
