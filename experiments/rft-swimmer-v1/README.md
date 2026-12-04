# Nishikigoi — Neuromuscular Slender-Body Swimmer (`rft-swimmer-v1`)

Rung 2 of our **Embodied & Living-Organism Physics** pivot: a complete, articulated *Kohaku/Sanke* koi whose forward propulsion, banked turning, and pond-wide surface ripples emerge strictly from **coupled Central Pattern Generator (CPG) oscillators + Gray & Hancock (1955) Resistive Force Theory** — zero scripted swimming path — coupled directly to a continuous `100 × 100` 2D damped water-surface wave PDE.

[Watch the 12-second film](nishikigoi.mp4?raw=1) · [Frozen brief](brief.md) · [Blind visual selection](selection.md) · [Readable winner](v1.js) · [Published compact sketch](attempt-2.txt) · [Verification ledger](result.json)

![Intact Nishikigoi vs Isotropic-Drag Control across 720 frames](comparison.jpg)

## Embodied Biomechanics & Fluid Physics

- **Coupled Kuramoto CPG along an 18-segment articulated spine (`124 px`)**: Nearest-neighbor phase oscillators ($\omega_0 = 0.148$, $K = 0.24$, rostro-caudal lag `0.31 rad/seg`, locking to `0.310016 rad/seg` with traveling wave speed $v_{\text{wave}} = 3.482\text{ px/frame}$) drive elastic muscle relaxation toward an amplitude-graded spinal bending wave (`0.032 + 0.245 s^{1.55}`). Sensory foraging steers **only** internal anterior spinal curvature bias (`turnBias`), never adding external thrust or scripted yaw.
- **Exact linear Gray & Hancock (1955) Resistive Force Theory**: Every segment experiences anisotropic hydrodynamic drag $\vec{f}_i = -a_i(C_\parallel v_{\parallel,i}\hat{t}_i + C_\perp v_{\perp,i}\hat{n}_i)$ with $C_\parallel = 0.016$ and $C_\perp = 0.136 = 8.5\,C_\parallel$, integrated across 4 substeps per frame (`dt = 0.25`) over area-centered body-frame deformations ($\sum_i a_i \vec{r}_i = \vec{0}$). The resulting net force and torque propel the koi across **`626.39 px`** in a full clockwise pond circuit (`0.524–1.305 px/frame`, mean **`0.870 px/frame`**, mean slip ratio $U / v_{\text{wave}} = \mathbf{0.250}$, net turn `+5.404 rad` / `310°`), keeping the entire 18-segment spine cleanly inside `x ∈ [51.1, 356.5]`, `y ∈ [111.1, 339.9]`.
- **Two-way water-surface wave PDE & floating camellia petals**: Forward bow speed and alternating lateral tail beats excite a continuous `100 × 100` damped 2D wave PDE (`c^2 = 0.21`, absorbing rim damping) composited smoothly over the submerged koi via directional sky-light reflection normals. Three floating blush camellia petals ride the live surface wave gradient $\nabla h$, drifting a combined **`296.92 px`** (`121.19`, `14.64`, `161.10 px`) as the koi arcs past them.

## Blind Candidate Selection (`v1` Kept Over `v2`) & Published Compact Sketch

Unlike Pelagia and Suminagashi where `v2` won, blinded `Swap-Pair` review **kept [`v1.js`](v1.js) over [`v2.js`](v2.js)** (`clear` in both presentation orders): `v2`'s weakened dipole impulse damped the `160 × 160` water ripples too heavily, leaving the pond reading flat and pinning the petals nearly motionless even when the fish swam directly beneath them.

| Candidate | Raw / X-Weighted Length | Fits 280? | Fidelity vs `v1.js` (720 frames) | Median Draw (Chrome) | Status |
| --- | --- | --- | --- | --- | --- |
| [`attempt-1.txt`](attempt-1.txt) | `8535` / `8539` | No | Failed at runtime (`ReferenceError: SG is not defined` in top-level comma chain) | — | Failed attempt (preserved) |
| [`attempt-2.txt`](attempt-2.txt) | `8537` / **`8541`** | No | **720/720 PNGs 100% byte-identical** (`3.56e-13` px max COM err, `0` wave/petal err) | **`1.4 ms`** | **Published** |

Ordinary p5.js playback of [`attempt-2.txt`](attempt-2.txt) matched all 6 sampled reference frames (`1, 97, 193, 360, 540, 720`) byte-for-byte with zero errors.

## Causal Ablation Control (`ANISOTROPY = 0`, Isotropic Drag)

Severing **only** hydrodynamic drag anisotropy (`J = 0` in [`attempt-2.txt`](attempt-2.txt), setting $C_\perp = C_\parallel = 0.016$ — exact Purcell / Gray & Hancock RFT propulsion ablation) keeps the **exact same** coupled Kuramoto CPG phase wave (`maxCpgPhaseDiff = 0`), elastic curvature, sensory turn bias, initial pose, 2D wave PDE, petals, and optical rendering ([`check-swimmer.mjs`](check-swimmer.mjs)):

| Metric (720 frames / 12s) | Intact **Nishikigoi** (`C_perp = 8.5 C_par`) | Isotropic Control (`C_perp = C_par`) |
| --- | --- | --- |
| Frame 1 exact PNG comparison | Identical (`meanRgbL1 = 0.00000`) | Identical (`meanRgbL1 = 0.00000`) |
| CPG oscillator phase wave (`phi[i]`) | `0.310016 rad/seg` | Identical (`0.000000` max diff) |
| Cumulative COM swim path length | **`626.39 px`** | **`0.00 px`** |
| Swimming speed (`min / mean / peak`) | **`0.524 / 0.870 / 1.305 px/frame`** (`U/v_wave = 0.250`) | **`0.000 / 0.000 / 0.000 px/frame`** |
| Net heading rotation | **`+5.404 rad` (`+310°`)** | **`+0.346 rad` (`+20°` in-place recoil)** |
| Floating petal cumulative drift (3 petals) | **`296.92 px`** | **`64.98 px`** (`4.6×` drop) |
| Layer-1 vitality (`scripts/check-vitality.mjs`) | `overallL1 = 0.0249`, `nov2 = 0.0262` (PASS) | `overallL1 = 0.0359`, `nov2 = 0.0194` (PASS — higher raw local pixel flux from stationary thrashing!) |

Notably, the isotropic control actually has **higher** raw pixel-flux L1 (`0.0359` vs `0.0249`) because the trapped koi continuously hammers standing ripples at `(112, 278)` — proving that Layer-1 vitality alone cannot detect severed propulsion, while Layer-2 blind full-video judgment separates genuine swimming physics from trapped thrashing cleanly.

## Blinded `Swap-Pair` Full-Video Evaluation (8 Isolated Threads, 0 Flips)

Every comparison ran in both orders (`_fwd`, `_rev`) across fresh isolated read-only `blind-physics-video-judge` threads (built-in Gemini family; single-family pending `/swarm` built-in Claude audit — extending the session record to **33 / 33 pairs, 66 / 66 blind threads, 0.0% flips**):

| Pairwise Comparison | `_fwd` Verdict | `_rev` Verdict | Per-Axis Consensus (`phys / arc / mat / poise`) |
| --- | --- | --- | --- |
| Selection: `v1` vs `v2` | `v1` (clear) | `v1` (clear) | **`v1`** (`v1 / v1 / split(tie,v1) / v1`) |
| Causal ablation: **Nishikigoi** vs Isotropic Control | Intact (clear) | Intact (clear) | **Intact** (`Intact / Intact / Intact / Intact`) |
| Archive benchmark #1: **Nishikigoi** vs **Pelagia** (`7888`) | **Pelagia** (slight) | **Pelagia** (clear) | **Pelagia** (`Pel / Pel / Pel / split(Nishikigoi,tie)`) |
| Archive benchmark #2: **Nishikigoi** vs **Suminagashi** (`3259`) | **Suminagashi** (clear) | **Suminagashi** (clear) | **Suminagashi** (`Sumi / Sumi / Sumi / Sumi`) |

## Honest Scientific Findings & Design Implications for Rung 3

1. **Pelagia's visual-poise flaws were genuinely fixed**: Without knowing the brief, `r3_fwd` gave **Nishikigoi** `visual_poise` over Pelagia (and `r3_rev` tied poise), explicitly praising Nishikigoi's spotless $C^1$ kinematic smoothness and clean negative space while noting Pelagia's brief bell crease and uneven particle flashes.
2. **Yet cleaner vector poise alone lost clearly to both Pelagia and Suminagashi on `felt_physics`, `temporal_arc`, and `materiality`**:
   - **Flat graphic figure vs luminous continuum depth**: Solid opaque vector fills on a mostly empty dark pond read more like a stylized sprite than Pelagia's translucent glowing bell + fluid-curled tentacles or Suminagashi's continuous 400 × 400 marbled fluid field.
   - **Hazy low-res bow glow**: The positive bow-wave impulse on the `100 × 100` surface grid created a distracting milky white glare ahead of the snout.
   - **Steady loop vs morphogenetic arc**: Even though Nishikigoi's `626.39 px` trajectory is 100% real RFT physics, a constant-frequency clockwise circuit exhibits far less visible tension-and-release or structural transformation than Pelagia's two-stroke vortex-entraining pulses or Suminagashi's full-canvas vortex roll-up.
3. **Direct lesson for Rung 3 (Amorphous Self-Organizing *Physarum* Vascular Plasmodium)**: To challenge **Pelagia** and **Suminagashi**, an organism study must combine **causal organism biomechanics** with **full-canvas morphogenetic structural transformation** (growing, branching, foraging, and pruning a living network over 12 seconds) and **pixel-level translucent/volumetric optical materiality** rather than opaque vector polygons looping over dark empty space.

## Reproduction

```sh
node scripts/check-length.mjs experiments/rft-swimmer-v1/attempt-2.txt
node experiments/rft-swimmer-v1/check-swimmer.mjs
node scripts/check-vitality.mjs --strict experiments/rft-swimmer-v1/nishikigoi.mp4
```
