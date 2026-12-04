# Aurelia — Shared-Wake Pelagic Ecosystem (`shared-wake-v1`)

Rung 5 of our **Embodied & Living-Organism Physics** pivot: fusing embodied living agency with full-basin marbled continuum hydrodynamics inside a crisp circular marine glass dish (`R = 182 px`) — **zero scripted paths, zero stamped bokeh circles, zero globally flaring snow dots, zero static empty quadrants**. Four distinct, soft-bodied translucent pelagic medusae (`rRest = 24.5–28.0 px`, staggered muscular bell cycles `98–112` frames) share ONE exact Kirchhoff-Routh circular-basin Lamb-Oseen Biot-Savart fluid medium (`∇·u = 0`, exact wall-normal slip `u·n = 0`). Each organism's muscular bell pulse sheds starting and stopping vortex pairs that propel and turn it via Newton's 3rd law while its companions' wakes advect, deflect, yaw, and curl its trailing oral arms and gossamer tentacles — simultaneously braiding native `400 × 400` clamped 2nd-order MacCormack (BFECC) nocturnal pelagic jewel bands across all four quadrants from `00:00` to `00:11`.

[Watch the 12-second film](aurelia.mp4?raw=1) · [Frozen brief](brief.md) · [Cross-family visual selection](selection.md) · [Readable winner](v2.js) · [Published compact sketch](attempt-1.txt) · [Verification ledger](result.json)

![Intact Aurelia vs Severed-Coupling Control across 720 frames](comparison.jpg)

## Shared-Wake Hydrodynamics & Marbled Continuum Physics

- **Exact Kirchhoff-Routh circular-basin Lamb-Oseen Biot-Savart fluid (`R = 182 px`, `MAX_VORTICES = 36`, `d2_start = 820`)**: Every shed vortex `(x_k, y_k, g_k, d2_k)` pairs with its exact circular-basin hydrodynamic mirror image `z* = (R^2 / |z_k|^2) z_k` with opposite circulation `-g_k` and scaled squared core `(R^2 / |z_k|^2) d2_k`, keeping the streamfunction strictly constant on `|z| = R`. Across all 720 frames (two RK2 half-steps/frame with Lamb-Oseen viscous core spreading `d2 += 0.50` and attenuation `g *= 0.9968`), [`check-ecosystem.mjs`](check-ecosystem.mjs) verifies **`max |∇·u| = 2.172e-12`** (4th-order `h = 1e-3`), **`max |u·n| = 9.992e-16`** on `|z| = 182`, and **`maxVortexRadius = 179.041 px < 182`** (zero escapes).
- **Two-way fluid-structure propulsion & genuine cross-organism wake deflection (zero scripted paths)**: Muscular bell contractions shed starting/stopping vortex dipoles whose Newton 3rd-law impulse and differential-circulation yaw torque propel the four medusae across **`1,850.36 px`** total path length (`428.02 / 509.25 / 450.27 / 462.84 px`, net rotations `1.90–9.10 rad`, zero wall cushion hits, `minInterOrganismDist = 42.41 px`). Each bell samples ambient fluid velocity and 2D rotational vorticity `(u_amb, ω_fluid)` across its span from companions' wakes (`INTER_WAKE = 1` vs solo self-wake `INTER_WAKE = 0`), deflecting trajectories by **`40.93–147.15 px` final** (**`51.20–178.98 px` peak**, mean peak **`103.63 px`**, heading divergence **`0.92–3.12 rad`**) while curling 4 ruffled coral-silk oral arms and 8 gossamer marginal tentacles per medusa (`5.06–7.95 rad` peak mean turning vs `0.65–0.79 rad` when severed).
- **Native `400 × 400` clamped 2nd-order MacCormack (BFECC) marbling & volumetric wet-glass optics**: The exact organism-generated velocity field (cached on a `64 × 64` grid, step `6.35 px << δ = 28.6 px`) advects 11 analogous nocturnal pelagic jewel bands (abyssal ink-indigo, royal sapphire, cerulean-jade, sea-glass pearl) with strict 4-neighbor monotonicity clamping. Warm coral-amber horseshoe gonads and peach-rose ruffled oral arms sit inside volumetric refractive deep-indigo `C^1`-smooth translucent bells, preserving clean warm-on-cool separation and crisp silk filaments through `00:11`.

## Observation-Led Iteration (`v1` → `v2`) & Published Compact Sketch

In [`v1.js`](v1.js), 14 narrower teal-and-ochre bands at higher basin shear (`MAX_VORTICES = 40`, `d2 = 720`, `meanFluidSp = 0.92–1.17 px/frame`), thin wireframe bell strokes, and a `cos(2.5 π u)` velarium scallop caused late ochre+teal muddying (`00:09–00:11`), a central velarium pinch during contraction, and slight late right-edge crowding. Observation-led [`v2.js`](v2.js) widened to 11 analogous jewel-ocean bands at calibrated Suminagashi-scale shear (`d2 = 820`, `meanFluidSp = 0.66–0.83 px/frame`), added volumetric refractive bell interiors and `C^1`-smooth elliptical velarium lips, and rebalanced 4-quadrant counter-rotating choreography — winning built-in Gemini native-video blind `Swap-Pair` selection unanimously (**`v2` `clear`/`clear`, 4/4 axes in both orders**) while built-in Claude 12-frame contact strips slightly preferred `v1`'s warm copper tracer band (`v1` `slight`/`slight`, tying `visual_poise` in both orders); `v2.js` was promoted on decisive full-motion consensus, strict `< 1e-11` divergence, smoother bell geometry, and stronger Layer-1 vitality (`overallL1 = 0.09050`, `secondHalfNoveltyL1 = 0.06179`, `spikiness = 1.42`, `varRet4x = 0.919`, zero warnings).

| Candidate | Raw / X-Weighted Length | Fits 280? | Fidelity vs `v2.js` (720 frames) | Median Draw (Chrome) | Status |
| --- | --- | --- | --- | --- | --- |
| [`attempt-1.txt`](attempt-1.txt) | `13009` / **`13013`** | No | **720/720 PNGs 100% byte-identical** (`0` max error on organisms, vortices, pigment) | **`35.0 ms`** (`v2.js`) / `58.2 ms` (`attempt-1.txt`) | **Published** (1/2 compact slots used) |

Ordinary p5.js playback of [`attempt-1.txt`](attempt-1.txt) matched all 6 sampled reference frames (`1, 97, 193, 360, 540, 720`) byte-for-byte with zero errors.

## Causal Ablation Control (`COUPLING = 0`, Severed Fluid & Wake Coupling)

Severing **only** fluid-structure and inter-organism wake coupling (`J = 0` in [`attempt-1.txt`](attempt-1.txt), emitted by `node experiments/shared-wake-v1/check-ecosystem.mjs --emit-control`) preserves exact Frame 1 PNG byte-identity, 100% identical muscular bell contraction cycles (`maxBellRadiusDiffVsIntact = 0`), identical initial concentric jewel bands, and identical `400 × 400` rendering while zeroing vortex shedding, propulsion impulse, companion-wake deflection, and MacCormack fluid advection:

| Metric (720 frames / 12s) | Intact **Aurelia** (`J = 1`) | Severed Control (`J = 0`) |
| --- | --- | --- |
| Frame 1 exact PNG comparison | Identical (`meanRgbL1 = 0.00000`) | Identical (`meanRgbL1 = 0.00000`) |
| Muscular bell cycle difference (`max |Δr_bell|`) | Reference | **`0.000000 px`** (100% identical) |
| Total 4-organism swim path (`∑ pathLen`) | **`1,850.36 px`** (`428–509 px` each) | **`0.00 px`** (`0, 0, 0, 0`) |
| Net organism rotation (`|Δθ|` at `f = 720`) | **`1.903–9.097 rad`** | **`0.000 rad`** |
| Peak mean tentacle wake turning | **`5.062–7.947 rad`** (`8.4×` control) | **`0.647–0.786 rad`** |
| Cross-organism wake deflection (`INTER_WAKE = 1` vs `0`) | **`51.20–178.98 px`** peak (mean **`103.63 px`**) | `0.00 px` (zero wakes) |
| Shared fluid invariants (`max |∇·u|`, `max |u·n|`) | **`2.172e-12`**, **`9.992e-16`** (`36` vortices) | `0` (`0` vortices, `0.000` pigment drift) |
| Matched full-frame RGB L1 (`f = 1 / 97 / 360 / 720`) | `0.00000 / 0.13722 / 0.15320 / 0.15174` | Baseline |
| Layer-1 vitality (`scripts/check-vitality.mjs`) | `overallL1 = 0.09050`, `nov2 = 0.06179`, `varRet4x = 0.919` (0 warnings) | `overallL1 = 0.00625` (`14.5×` drop), `nov2 = 0.00114` (`54.2×` drop, **`TIGHT_LOOP_OR_PLATEAU`**) |

## Cross-Family Blinded `Swap-Pair` Evaluation (16 Isolated Threads: Gemini + Claude, 0 Flips)

Every comparison ran in both presentation orders (`_fwd`, `_rev`) across **both** qualified independent model families: built-in Gemini (watching native `.mp4` `00:00–00:11`) and built-in Claude `claude-sonnet-5-5-medium` (inspecting deterministic 12-frame 1 fps `00:00–00:11` contact strips via `@claude-jury`). Across all 16 threads, **neither family produced a single order flip (0/8 pairs flipped)**:

| Pairwise Comparison | Built-in Gemini (`_fwd` / `_rev`, native MP4) | Built-in Claude (`_fwd` / `_rev`, 1 fps strips) | Cross-Family Consensus |
| --- | --- | --- | --- |
| Selection: `v2` vs `v1` | **`v2`** (`clear` / `clear`, 4/4 axes) | **`v1`** (`slight` / `slight`, poise tie) | Inter-family split (`v2` promoted on decisive full-motion + physics/vitality) |
| Causal ablation: **Aurelia** vs Severed Control | **Aurelia** (`clear` / `clear`, 4/4 axes) | **Aurelia** (`clear` / `clear`, 3.5/4 axes) | **Unanimous Aurelia** (`clear` both families) |
| Benchmark #1: **Aurelia** vs **Opalia** (`flow-lenia-v1`) | **Aurelia** (`clear` / `clear`, 4/4 axes) | **Aurelia** (`slight` / `slight`, phys+arc Aurelia) | **Unanimous Aurelia** (4/4 threads, both families) |
| Benchmark #2: **Aurelia** vs **Suminagashi** (`continuum-flow-v1`) | **Aurelia** (`clear` / `clear`, 3.5/4 axes) | **Aurelia** (`clear` / `slight`, 3.5/4 axes) | **Unanimous Aurelia** (4/4 threads, both families) |

## Breakthrough Summary

**Aurelia** validates the Rung 5 synthesis hypothesis across both independent frontier model families: by uniting four free-swimming fluid-coupled living medusae with an exact Kirchhoff-Routh circular-basin fluid medium (`max |∇·u| = 2.172e-12`, `max |u·n| = 9.992e-16`) that continuously braids native `400 × 400` clamped MacCormack marbling across all four quadrants, **Aurelia** passes its severed-coupling causal ablation unanimously (`clear`/`clear` on Gemini & Claude), defeats reigning #1 living organism **Opalia** unanimously in both orders on both Gemini (`clear`/`clear`) and Claude (`slight`/`slight`), and becomes the **first living-organism study in the repository to defeat Suminagashi unanimously in both presentation orders across both Gemini (`clear`/`clear`) and Claude (`clear`/`slight`)**.

## Reproduction

```sh
node scripts/check-length.mjs experiments/shared-wake-v1/attempt-1.txt
node experiments/shared-wake-v1/check-ecosystem.mjs
node scripts/check-vitality.mjs --strict experiments/shared-wake-v1/aurelia.mp4
```
