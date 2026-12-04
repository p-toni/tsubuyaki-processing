# Pelagia — Fluid-Coupled Living Medusa (`vortex-medusa-v1`)

The first study under our **Embodied & Living-Organism Physics** pivot: a complete, translucent deep-sea medusa whose swimming propulsion, turning trajectory, tentacle curl, and glowing fluid wake emerge causally from **real 2D fluid-structure interaction** — zero scripted swimming path (`y -= speed`).

[Watch the 12-second film](pelagia.mp4?raw=1) · [Frozen brief](brief.md) · [Blind visual selection](selection.md) · [Readable winner](v2.js) · [Published compact sketch](attempt-1.txt) · [Verification ledger](result.json)

![Intact Pelagia vs Severed-Coupling Control across 720 frames](comparison.jpg)

## Embodied Biomechanics & Fluid Physics

- **Physiological asymmetric bell cycle (`128` frames = `2.13s`, ~`5.6` strokes in 12s)**: A brisk `33%` muscular power contraction narrows the bell margin (`48 → 30 px`) while elongating bell height (`31 → 44.5 px`), followed by a slower `49%` elastic mesoglea recoil and an `18%` calm coast.
- **Krasny-regularized Lamb-Oseen Biot-Savart vortex-ring shedding**: Every power contraction sheds counter-rotating starting vortex pairs (`±g`) off the bell margins; recoil sheds gentler opposite-sign stopping pairs (Gemmell et al. 2013 passive energy recapture). Shed vortices mutually advect via RK2 Biot-Savart while diffusing viscously (`g *= 0.994`, `d^2 += 0.30`).
- **Newton's 3rd Law propulsion & rhopalia steering**: Hydrodynamic vortex-ring impulse (`F_T ∝ (g_L + g_R) R_b`) propels the bell forward against added mass (`m_eff = 1 + 0.0012 R_b^2`) and anisotropic quadratic drag. Mild biological left/right contraction asymmetry (`g_L ≠ g_R`) produces genuine hydrodynamic yaw torque (`τ ∝ (g_L - g_R) R_b`) ONLY during active pulses, curving the organism along a serene clockwise pelagic arc cleanly framed inside `x ∈ [108.9, 329.9]`, `y ∈ [142.9, 276.0]` for all 720 frames.
- **Trailing elastic appendages in the real wake**: 4 fluted rose-amber oral arms (26–28 Verlet nodes each) and 12 gossamer marginal tentacles (26–32 nodes each) are pulled passively by the exact Biot-Savart velocity field of the vortex rings the bell just shed, while curved-path Lagrangian bioluminescent fluid wisps roll into visible twin mushroom spirals.

## Observation-Led Iteration (`v1` → `v2`) & Published Compact Sketch

In [`v1.js`](v1.js), an ~14× oversized thrust constant launched the medusa off the top-right border within one second, leaving over half the video empty and pulling the tentacles taut like straight sticks. Dimensional force balancing in [`v2.js`](v2.js) calibrated swimming speed to realistic marine pulse-and-glide (`0.232–1.605 px/frame`, mean `0.761 px/frame`), letting the shed vortex rings overtake and curl the tentacles while adding curved fluid wisps and elastic velarium skirt lag — winning unanimous `clear` blind `Swap-Pair` selection over `v1` on all four axes.

| Candidate | Raw / X-Weighted Length | Fits 280? | Fidelity vs `v2.js` (720 frames) | Median Draw (Chrome) | Status |
| --- | --- | --- | --- | --- | --- |
| [`attempt-1.txt`](attempt-1.txt) | `7884` / **`7888`** | No | **720/720 PNGs 100% byte-identical** (`0` px bell err, `2.14e-7` px max tentacle err) | **`5.1 ms`** | **Published** |
| [`attempt-2.txt`](attempt-2.txt) | `7082` / `7086` | No | `0` px bell err all 720 frames; chaotic late wake tentacle drift (`~5.9 px` at frame 720) | `4.9 ms` | Retained alternative |

Ordinary p5.js playback of [`attempt-1.txt`](attempt-1.txt) matched all 6 sampled reference frames (`1, 97, 193, 360, 540, 720`) byte-for-byte with zero errors.

## Causal Ablation Control (`COUPLING = 0`)

Severing **only** fluid-structure coupling (`J = 0` in [`attempt-1.txt`](attempt-1.txt)) preserves the exact same rhythmic muscular bell contraction waveform, elastic skirt lag, initial pose, and optical rendering while zeroing shed-vortex thrust/torque and wake advection ([`check-medusa.mjs`](check-medusa.mjs)):

| Metric (720 frames / 12s) | Intact **Pelagia** (`COUPLING = 1`) | Severed Control (`COUPLING = 0`) |
| --- | --- | --- |
| Frame 1 exact PNG comparison | Identical (`meanRgbL1 = 0.00000`) | Identical (`meanRgbL1 = 0.00000`) |
| Cumulative swim path length | **`547.92 px`** | **`0.00 px`** |
| Pulse-and-glide speed (`min / mean / peak`) | **`0.232 / 0.761 / 1.605 px/frame`** (`6.9×` surge ratio) | **`0.000 / 0.000 / 0.000 px/frame`** |
| Total hydrodynamic heading turn | **`4.49 rad` (`257°`)** | **`0.000 rad`** |
| Peak mean tentacle wake-curl bending | **`4.788 rad` (`274°`)** | **`0.755 rad`** (`6.3×` drop) |
| Layer-1 vitality (`scripts/check-vitality.mjs`) | `overallL1 = 0.0239`, `nov2 = 0.0264` (**clean PASS**) | `overallL1 = 0.0057`, `nov2 = 0.0013` (**flagged `TIGHT_LOOP_OR_PLATEAU`**) |

## Blinded `Swap-Pair` Full-Video Evaluation (8 Isolated Threads, 0 Flips)

Every comparison ran in both orders (`_fwd`, `_rev`) across fresh isolated read-only `blind-physics-video-judge` threads (built-in Gemini family; single-family pending `/swarm` built-in Claude audit):

| Pairwise Comparison | `_fwd` Verdict | `_rev` Verdict | Per-Axis Consensus (`phys / arc / mat / poise`) |
| --- | --- | --- | --- |
| Selection: `v2` vs `v1` | `v2` (clear) | `v2` (clear) | **`v2`** (`v2 / v2 / v2 / v2`) |
| Causal ablation: **Pelagia** vs Severed Control | Intact (clear) | Intact (clear) | **Intact** (`Intact / Intact / Intact / Intact`) |
| Archive benchmark #1: **Pelagia** vs **Thirst** (`634`) | **Pelagia** (clear) | **Pelagia** (clear) | **Pelagia** (`Pelagia / Pelagia / Pelagia / tie`) |
| Archive benchmark #2: **Pelagia** vs **Suminagashi** (`3259`) | Suminagashi (clear) | Suminagashi (clear) | **Suminagashi** (`Sumi / split(Pelagia,tie) / Sumi / Sumi`) |

## Honest Critique & Engineering Lessons for Rung 2

Both independent blind threads in `Pelagia vs Suminagashi` praised Pelagia's living propulsion arc and tentacle drag (giving Pelagia `temporal_arc` in `_fwd` and `tie` in `_rev`), while pinpointing **three specific optical flaws** that held it behind Suminagashi on materiality and visual poise:
1. **Flat circular bokeh discs** (`circle()` vortex-core halos read as stamped geometric discs rather than continuous dissolved fluid).
2. **Globally flaring background snow dots** (marine snow near contractions flashed too sharply together).
3. **Angular corner crease along the bell margin** where the dome curve met the scalloped velarium skirt during tight turns.

We preserve these exact critiques cleanly (without tampering with the spent study budget) and carry all three directly into **Rung 2: Neuromuscular Slender-Body Swimmer**.

## Reproduction

```sh
node scripts/check-length.mjs experiments/vortex-medusa-v1/attempt-1.txt
node experiments/vortex-medusa-v1/check-medusa.mjs
node scripts/check-vitality.mjs experiments/vortex-medusa-v1/pelagia.mp4
```
