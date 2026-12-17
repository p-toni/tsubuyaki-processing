# Ladder H2 — `Pelagios`: Unified 3D Coupled Wave-PDE ↔ Embodied RFT Swimmer (`1,656 B`)

![Pelagios 5-keyframe strip](pelagios-h2-best-keyframes.jpg)

[Watch Pelagios Best (1,656 B)](pelagios-h2-best.mp4?raw=1) · [Watch Run 0 Baseline (1,794 B)](pelagios-h2-run0.mp4?raw=1) · [Watch `BODY_TO_FIELD=0` Ablation](pelagios-h2-no-b2f.mp4?raw=1) · [Watch `IMPULSE=0` Control](pelagios-h2-control.mp4?raw=1) · [Frozen Brief](brief.md) · [Autoresearch Summary](.auto/summary.md)

## Scientific Breakthrough
**Pelagios** bridges the final structural divide in the project — continuous PDE optical fields (`Caustica`, `Genesis3D`) vs. articulated embodied living organisms (`b3-serpent`, `Phyla`) — inside **one `1,656 B` canonical-gzip WebGL2/GLSL `micro-law`** (`1.1 ms` median draw @ `400×400` 60 fps).

An articulated `18`-node inextensible 3D undulating sea-serpent driven by Gray & Hancock Resistive Force Theory (`C_perp = 4 C_par`) with genuine vertical pitch undulation (`y ∈ [0.393, 0.785]`, `ySpan = 0.392`) **bidirectionally exchanges momentum and energy with a live `64×64` Kelvin-Voigt viscous 2D wave PDE**:
- **Body → Field (`BODY_TO_FIELD`):** Each node's lateral sweep curl `(dp × t)_y` and vertical heave `dp_y` injects an adjoint 5-point hydrodynamic wake into the wave heightfield `H1`, launching concentric and Kelvin-V wave trains that propagate across the dark jade lagoon, reflect off the circular boundary wall, and refract sunlight into warm champagne-gold Snell optical caustics across the basin floor and the serpent's back. Zero procedural or fake caustics exist — setting `BODY_TO_FIELD = 0` flattens the entire ocean to exact `0.000000` wave amplitude.
- **Field → Body (`FIELD_TO_BODY`):** The serpent physically feels its own reflected waves via pressure-gradient thrust `-3.2 ∇H` and surface buoyancy `+1.4 H`, deflecting its 3D swimming trajectory by **`11.59 px`** and modulating its 3D vertical pitch envelope by **`0.199`** compared to one-way uncoupled swimming (`FIELD_TO_BODY = 0`).

## Post-`H03` Hardened `pi-autoresearch 2.0` Session (`auto/pelagios-h2`)
Following Ladder H1's `H03` audit (where still-sheet Claude guards favored brighter high-contrast clipping while missing 60 fps 3D pitch loss), [`scripts/run-experiment.mjs`](../../scripts/run-experiment.mjs) and [`scripts/check-vitality.mjs`](../../scripts/check-vitality.mjs) were upgraded before launching Ladder H2 with:
1. **Locked `--run0` kinematic floor (`.auto/run0/physics.json`):** prevents 3D pitch collapse (`ySpan >= 0.75 * run0`), path shrinkage (`totalPath >= 0.80 * run0`), or bidirectional coupling decay.
2. **Deterministic optical anti-clipping & luma-inflation caps:** bounds `highlightClipFrac <= max(run0+0.02, 0.03)`, `meanLuma <= run0+0.07`, and `p95Luma <= run0+0.10`.
3. **Mandatory native-video Gemini MP4 promotion gate (`record-video-guard` + `.auto/verified-best/`):** required before `finalize --merge`.

| Stage / Metric | Readable `v1.js` | Run 0 `law.js` | **Final Best (Run 10 `law.js`)** | Delta vs Run 0 |
|---|---:|---:|---:|---:|
| Canonical `gzipBytes` (`<= 1,800 B`) | `2,586 B` (`lab-study`) | `1,794 B` (`micro-law`) | **`1,656 B` (`micro-law`)** | **`-138 B` (`-7.69%`)** |
| Token count (`<= 4,500`) | `2,379` | `1,535` | **`1,253`** | **`-282` (`-18.37%`)** |
| Canonical bytes | `7,144 B` | `3,672 B` | **`3,245 B`** | **`-427 B` (`-11.63%`)** |
| `isPureMinification` vs `v1.js` | — | `false` | **`false`** | structural unification |
| WebGL2 median draw (`<= 16.6 ms`) | — | `1.0 ms` (`0` errors) | **`1.1 ms` (`0` errors)** | real-time 60 fps |
| `scale1x` / `varianceRetention4xTo1x` | — | `0.0934` / `0.950` | **`0.0928` / `0.949`** | `99.4%` / `99.9%` retained |
| `meanLuma` / `p95Luma` (`H03` lock) | — | `0.1154` / `0.2431` | **`0.1125` / `0.2366`** | zero brightness washout |
| `highlightClipFrac` (`H03` lock) | — | `0.0013` | **`0.0011`** | **less clipping than Run 0** |
| `ySpan` (3D vertical pitch lock) | — | `0.3820` | **`0.3917`** | **`102.5%` retained** |
| `totalPath_px` (3D swim arc lock) | — | `635.96 px` | **`635.85 px`** | **`99.98%` retained** |
| `FIELD_TO_BODY` pitch reciprocity | — | `0.1902` | **`0.1986`** | **`104.4%` retained** |

## Live-Executed 5-Regime Grade-1 Verification (`check-law.mjs`, `16/16` Pass)
All five physical regimes execute the live candidate [`law.js`](law.js) across `720` frames inside `node:vm`:

| Regime | Flags | `totalPath_px` | `maxNodeMotion_px` | `yRange` (`ySpan`) | `maxLenErr` | `maxWaveAmp` | `lateWaveRms` | Physical Meaning |
|---|---|---:|---:|---|---:|---:|---:|---|
| **Intact Coupled** | `1, 1, 1, 1` | **`635.85 px`** | `321.56 px` | `[0.393, 0.785]` (`0.392`) | `0.0418` | `1.008` | `0.1026` | Living 3D RFT swimmer ↔ live wave PDE caustics |
| **No Body→Field** | `BODY_TO_FIELD=0` | `629.73 px` | `321.04 px` | `[0.482, 0.666]` (`0.184`) | `0.0369` | **`0.000`** | **`0.0000`** | Proves 100% of ripples & caustics come from the body |
| **No Field→Body** | `FIELD_TO_BODY=0` | `629.73 px` | `321.04 px` | `[0.482, 0.666]` (`0.184`) | `0.0369` | `1.008` | `0.0998` | Proves `11.59 px` / `0.199` pitch two-way reciprocity |
| **Isotropic Drag** | `ANISO=0` | **`0.00 px`** | `227.27 px` | `[0.411, 0.734]` (`0.323`) | `0.0373` | `1.008` | `0.2254` | Exact Newton 3rd-law zero thrust while undulating |
| **Frozen Control** | `IMPULSE=0` | **`0.00 px`** | **`0.00 px`** | `[0.580, 0.580]` (`0.000`) | `0.0000` | **`0.000`** | **`0.0000`** | Complete dynamical & optical collapse (`DEAD_STATIC`) |

## Blind Native-MP4 Gemini Video Verification (`0` Flips)
- **Mandatory `record-video-guard` (`Run 0` `1,794 B` vs `Run 10 Best` `1,656 B`, `.auto/video-guard.json`):** **`2/2` (`0` flips) in favor of `1,656 B` Best** (`fwd`: `clear` for `1,656 B`; `rev`: `slight` for `1,656 B`) — both blind 60 fps video judges independently noted crisper sweeping concentric ripples and better-sculpted non-clipped caustics at `00:08` compared to Run 0, validating the post-`H03` locks end-to-end.
- **Blind Causal `BODY_TO_FIELD=0` Swap-Pair (`Intact` vs `BODY_TO_FIELD=0`):** **`2/2 clear` (`0` flips)** favoring Intact (`pelagios-h2-best.mp4`).

## Unsealed Blind Human Ballot (`ladder-h2-manifest.json`: `OK`, `sha256: f5910ea1...`)
Archived in [`ladder-h2-ballot.json`](ladder-h2-ballot.json) and [`ladder-h2-manifest.json`](ladder-h2-manifest.json) (`scanBallotLeaks = 0`, cryptographically shuffled order & randomized sides):

| Pair | Left | Right | Blind Vote | Margin | Outcome |
|---|---|---|---|---|---|
| **`H2_01`** | **`Pelagios` (`1,656 B`)** | `Caustica` (`1,795 B`) | Left | **`clear`** | **`Pelagios` dethrones undefeated wave-caustics champion `Caustica`** |
| **`H2_02`** | `Genesis3D · mitosis` (`1,800 B`) | **`Pelagios` (`1,656 B`)** | Right | **`clear`** | **`Pelagios` dethrones `48³` volumetric 3D field champion `Genesis3D · mitosis`** |
| **`H2_03`** | `G2-B3 Serpent Run 0` (`1,796 B`) | **`Pelagios` (`1,656 B`)** | Right | **`clear`** | **`Pelagios` dethrones pure 3D RFT swimmer champion `b3-serpent`** |
| **`H2_04`** | **`Pelagios` (`1,656 B`, Run 10)** | `Pelagios Run 0` (`1,794 B`) | **`tie`** | **`tie`** | **Post-`H03` compression non-regression verified (`-138 B` / `-282` tokens, zero perceptual loss)** |

**Verdict:** **`HUMAN_BLIND_VALIDATED_UNIFIED_OVERALL_CHAMPION_3_OF_3_CLEAR_AND_LOSSLESS_COMPRESSION_TIE`** — `Pelagios` (`1,656 B`) sweeps all three reigning champions (`Caustica`, `Genesis3D · mitosis`, and `G2-B3 Serpent Run 0`) **`3/3 clear`** while tying its own `1,794 B` Run 0 baseline blindly.

## Dual-Timescale Reference Sheet
![Pelagios dual-timescale sheet](pelagios-h2-best-dual.jpg)
