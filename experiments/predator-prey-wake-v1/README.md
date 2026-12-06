# Noctiluca — Asymmetric Pelagic Predator–Prey & Mechanoluminescent Wake Ecosystem (`predator-prey-wake-v1`)

Rung 6 of our **Embodied & Living-Organism Physics** pivot: introducing **asymmetric two-species ecological interaction** inside a shared exact circular-basin fluid medium (`R = 182 px`) while tightening compact code size by **`34.2%`** relative to **Aurelia** (`8,567` vs `13,013` X-weighted chars) with **zero scripted paths** and **zero pixel regression**. Two soft-bodied translucent pelagic manta-rays (molten amber-gold and luminous coral-rose, `16`-segment traveling muscular waves, `C^1` quadratic-spline swept crescent wings) actively herd and pursue a hydrodynamically coupled school of `108` champagne-pearl lanternfish inside ONE exact Kirchhoff-Routh circular-basin Lamb-Oseen Biot-Savart fluid (`∇·u = 0`, exact wall-normal slip `u·n = 0`). Each ray's tail-beat reversals shed alternating reverse-von-Kármán thrust vortex dipoles that propel and steer it via Newton's 3rd law and prey-density sensory pursuit, while the schooling prey part into crisp living **baitball vacuoles and fountain streams** around each lunging hunter. Simultaneously, the exact organism-generated velocity and analytic vorticity field `(u, ω)` drives native `400 × 400` clamped 2nd-order MacCormack (BFECC) advection of velvety abyssal mineral-silk currents (`M`) and tone-mapped electric-cerulean dinoflagellate mechanoluminescence (`L`) across all four quadrants from `00:00` through `00:11`.

[Watch the 12-second film](noctiluca.mp4?raw=1) · [Frozen brief](brief.md) · [Cross-family visual selection](selection.md) · [Readable winner](v2.js) · [Published compact sketch](attempt-2.txt) · [Compact baseline](attempt-1.txt) · [Verification ledger](result.json)

![Intact Noctiluca vs Severed-Coupling Control across 720 frames](comparison.jpg)

## Shared-Wake Hydrodynamics, Asymmetric Ecology & Mechanoluminescent Fluid

- **Exact Kirchhoff-Routh circular-basin Lamb-Oseen Biot-Savart fluid (`R = 182 px`, `MAX_VORTICES = 42`, `d2_start = 490`)**: Every shed reverse-von-Kármán tail vortex `(x_k, y_k, g_k, d2_k)` pairs with its exact circular-basin mirror image `z* = (R^2 / |z_k|^2) z_k` with circulation `-g_k` and scaled squared core `(R^2 / |z_k|^2) d2_k`, keeping the streamfunction strictly constant on `|z| = R`. Across all 720 frames (two RK2 half-steps/frame, Lamb-Oseen viscous spreading `d2 += 0.44`, attenuation `g *= 0.9964`), [`check-ecology.mjs`](check-ecology.mjs) verifies **`max |∇·u| = 4.478e-12`** (4th-order `h = 1e-3`), **`max |u·n| = 4.330e-15`** on `|z| = 182`, and **`maxVortexRadius = 175.000 px < 182`** (zero escapes).
- **Asymmetric two-species sensory pursuit & baitball vacuole dynamics (zero scripted paths)**: The two fluid-coupled manta-rays swim **`2,571.01 px`** combined (`1,274.58 / 1,296.43 px`, `maxHunterRadius = 136.00 px`, `minHunterDist = 52.07 px`, zero hunter overlap), steering via real prey-cluster sensory pursuit with opposing flank-herding biases (`±0.28 rad`). The `108` lanternfish combine continuous-space local separation, alignment, cohesion, exact Kirchhoff-Routh wake advection (`0.76 u`), and predatory fountain-evasion. Turning off **only** cross-species sensory coupling (`SENSORY = 0` with hydrodynamics active) proves genuine ecological causality: hunter trajectories diverge by **`268.45 px` mean peak** (`268.52 / 268.37 px`), prey mean positions diverge by **`156.95 px` peak**, minimum prey-to-hunter vacuole clearance collapses **`51.84×`** (`7.48 px` intact vs `0.14 px` without sensory evasion), and close encounters (`< 45 px`) double **`2.12×`** (`12,647` → `26,782`).
- **Native `400 × 400` 2-channel clamped MacCormack mineral silk (`M`) + mechanoluminescence (`L`)**: Advecting a continuous 1D abyssal mineral-silk scalar (`M`) alongside shear/vorticity-excited dinoflagellate bioluminescence (`∂L/∂t + u·∇L = S(|ω|) - λ L`, tone-mapped via `l / (0.62 + l)`) eliminates late-stage RGB muddying while preserving crisp glowing cerulean vortex spirals and high figure-ground contrast through `00:11` (`lateToPeakRatio = 0.956`, `secondHalfNoveltyL1 = 0.07556`, `varRet4x = 0.903`).

## Observation-Led Iteration (`v1` → `v2`) & Published Compact Sketch

In [`v1.js`](v1.js), uncapped white-cyan vorticity glow (`maxL = 1.0`) clipped into bright glare that washed out the fish school, antisymmetric head-on headings caused ray overlap at `00:01` and `00:06`, polygonal `lineTo` wing corners read kite-like, and unclipped drawing let tails poke outside the glass rim. Observation-led [`v2.js`](v2.js) introduced tone-mapped electric-cerulean mechanoluminescence, smooth `C^1` quadratic-spline swept crescent manta-ray membranes with wake-bent tail streamers, non-overlapping pincer-herding choreography (`minHunterDist = 52.07 px`), flowing curved lanternfish schooling, and circular-dish containment — winning built-in Gemini native-video blind `Swap-Pair` selection unanimously (**`v2` `clear`/`clear`, 4/4 axes in both orders, 0 flips**; built-in Claude 1 fps contact strips split on overall position `v1 slight / v2 slight -> tie` while awarding `v2` unanimous `2/2` wins on both `materiality` and `visual_poise`).

| Candidate | Raw / X-Weighted Length | Fits 280? | Fidelity vs `v2.js` (720 frames) | Median Draw (Chrome) | Status |
| --- | --- | --- | --- | --- | --- |
| [`attempt-1.txt`](attempt-1.txt) | `9085` / `9089` | No | **720/720 PNGs 100% byte-identical** (`0` max error on hunters, prey, vortices, `M`, `L`) | `36.3 ms` | Verified baseline (`1/2`) |
| [`attempt-2.txt`](attempt-2.txt) | `8563` / **`8567`** | No | **720/720 PNGs 100% byte-identical** (`0` max error on hunters, prey, vortices, `M`, `L`) | `71.3 ms` (`v2.js`: `53.8 ms`) | **Published** (`2/2` compact slots) |

Ordinary p5.js playback of [`attempt-2.txt`](attempt-2.txt) matched all 6 sampled reference frames (`1, 97, 193, 360, 540, 720`) byte-for-byte with zero errors. Compactness note: [`attempt-2.txt`](attempt-2.txt) (`8,567` X-weighted chars) cuts **`4,446` chars (`-34.2%`)** below **Aurelia** (`13,013`) and is smaller than **Opalia** (`9,260`) and **Physarum** (`10,956`) using clean zero-`eval` JS without a single pixel regression, while honestly remaining above the aspirational `<= 6,000` stretch target due to the combined footprint of four exact coupled physical/optical subsystems.

## Causal Ablation Control (`COUPLING = 0`, Severed Hydrodynamic & Ecological Coupling)

Severing **only** hydrodynamic & cross-species ecological coupling (`J = 0` in [`attempt-2.txt`](attempt-2.txt), exact single-character diff emitted by `node experiments/predator-prey-wake-v1/check-ecology.mjs --emit-control`) keeps Frame 1 PNG 100% byte-identical, both hunters' internal muscular traveling body waves 100% identical (`0` diff), prey's intrinsic local schooling intact, initial ocean strata identical, and `400 × 400` rendering fixed while zeroing vortex shedding, hunter propulsion/pursuit, predator evasion, wake advection, and mechanoluminescence:

| Metric (720 frames / 12s) | Intact **Noctiluca** (`J = 1`) | Severed Control (`J = 0`) |
| --- | --- | --- |
| Frame 1 exact PNG comparison | Identical (`meanRgbL1 = 0.00000`) | Identical (`meanRgbL1 = 0.00000`) |
| Hunter muscular wave phase diff | Reference | **`0.000000`** (100% identical) |
| Total 2-hunter swim path (`∑ pathLen`) | **`2,571.01 px`** (`1,274.6 / 1,296.4 px`) | **`0.00 px`** (`0, 0`) |
| Fluid invariants (`max |∇·u|`, `max |u·n|`) | **`4.478e-12`**, **`4.330e-15`** (`42` vortices) | `0` (`0` vortices, `0.000` drift & glow) |
| Sensory ecological divergence (`SN = 1` vs `0`) | **`268.45 px`** mean peak hunter divergence, **`51.84×`** vacuole clearance (`7.48` vs `0.14 px`) | `0` cross-species coupling |
| Matched full-frame RGB L1 (`f = 1 / 97 / 360 / 720`) | `0.00000 / 0.09058 / 0.10693 / 0.11545` | Baseline |
| Layer-1 vitality (`scripts/check-vitality.mjs`) | `overallL1 = 0.08196`, `lateToPeak = 0.956`, `nov2 = 0.07556`, `varRet4x = 0.903` (0 warnings) | `overallL1 = 0.01052` (`7.8×` drop), `nov2 = 0.01065` (`7.1×` drop) |

## Cross-Family Blinded `Swap-Pair` Evaluation (16 Isolated Threads: Gemini + Claude)

Every comparison ran in both presentation orders (`_fwd`, `_rev`) across **both** qualified built-in model families: built-in Gemini watching native `.mp4` (`00:00–00:11`, `0/4` pairs flipped) and built-in Claude `claude-sonnet-5-5-medium` inspecting deterministic 12-frame 1 fps `00:00–00:11` JPEG contact strips:

| Pairwise Comparison | Built-in Gemini (`_fwd` / `_rev`, native MP4) | Built-in Claude (`_fwd` / `_rev`, 1 fps strips) | Cross-Family Consensus |
| --- | --- | --- | --- |
| Selection: `v2` vs `v1` | **`v2`** (`clear` / `clear`, 4/4 axes, 0 flips) | `tie` (`clip_1` flip `v1 slight / v2 slight`; `v2` 2/2 materiality & poise) | **`v2` promoted** (Gemini unanimous clear + Claude materiality/poise) |
| Causal ablation: **Noctiluca** vs Severed Control | **Noctiluca** (`clear` / `clear`, 4/4 axes) | **Noctiluca** (`clear` / `clear`, 3.5/4 axes) | **Unanimous Noctiluca** (`clear` both families, 0 flips) |
| Benchmark #1: **Noctiluca** vs **Aurelia** (`shared-wake-v1`) | **Noctiluca** (`clear` 4/4 / `slight` arc+mat, 0 flips) | `tie` (`clip_2` flip `Aurelia slight / Noctiluca slight`; **Noctiluca** 2/2 poise) | **Gemini unanimous Noctiluca + Claude tie** (`3/4` threads Noctiluca, 0 inter-family decisive conflicts) |
| Benchmark #2: **Noctiluca** vs **Suminagashi** (`continuum-flow-v1`) | **Noctiluca** (`clear` / `slight`, phys+arc both orders) | **Noctiluca** (`slight` / `slight`, phys+arc both orders, mat tie) | **Unanimous Noctiluca** (`4/4` threads both families, 0 flips) |

## Breakthrough Summary

**Noctiluca** advances the Embodied & Living-Organism Physics frontier to Rung 6 (**asymmetric multi-species hydrodynamic ecology + tighter compactness**): uniting two fluid-coupled translucent manta-ray hunters, `108` hydrodynamically coupled evasive lanternfish, an exact Kirchhoff-Routh circular basin (`max |∇·u| = 4.478e-12`, `max |u·n| = 4.330e-15`), and native `400 × 400` 2-channel MacCormack mineral-silk + mechanoluminescence in **`8,567` X-weighted characters (`34.2%` more compact than Aurelia's `13,013`, 720/720 PNGs exact)**. Under strictly blinded dual-family `Swap-Pair` evaluation, **Noctiluca** passes its severed-coupling causal ablation unanimously (`clear`/`clear` both families), **defeats Suminagashi unanimously across both Gemini and Claude (`4/4` threads, 0 flips)**, and **defeats reigning Rung 5 champion Aurelia unanimously on native-video Gemini (`clear`/`slight`, 0 flips) while tying Aurelia head-to-head on Claude 1 fps contact strips (winning `visual_poise` in both orders)**.

## Reproduction

```sh
node scripts/check-length.mjs experiments/predator-prey-wake-v1/attempt-2.txt
node experiments/predator-prey-wake-v1/check-ecology.mjs
node scripts/check-vitality.mjs --strict experiments/predator-prey-wake-v1/noctiluca.mp4
```
