# Blind Selection Record — `webgl-micro-law-v1` (**Aequorea**)

## 1. Architectural Shift (`v1.js` → `v2.js`)

| Dimension | `v1.js` (`lab-study` baseline) | `v2.js` (`W*`, `micro-law`) |
| --- | --- | --- |
| Complexity (`check-complexity.mjs`) | `3,866` tokens / `3,207 B` gzip (`lab-study`) | **`1,626` tokens / `1,797 B` gzip (`micro-law`)** |
| Combined JS + GLSL token count | `—` | **`2,599` tokens** (still well below `4,500`) |
| GPU Field Representation | 4-pass Eulerian MacCormack (`HALF_FLOAT` `RGBA`) + 2D Canvas overlay | **Single unified `FRAG` pass (`uP = 0,1,2`)** with **Lagrangian Reference-Map Advection (`X_0` in `RG`)** + **Jacobian FTLE shear luminescence (`S`)** + **veined 2-swimmer SDF inside the same fragment pass** |
| Plankton Mechanism | 48 CPU motes (`NP = 48`, `SENSORY`) drawn with `beginShape(POINTS)` | **Deleted cleanly** (Option 1 — principled mechanism deletion, keeping [`brief.md`](./brief.md) untouched as frozen) |

Why Reference-Map Advection instead of repeating multi-pass MacCormack:
Advecting initial material coordinates $\mathbf{X}_0$ backward via one RK2 step (`f = fld(p); pv = texture2D(uA, p - fld(p - f * 0.18) * 0.36)`) evaluates sharp continuous mineral-ink folds at display time without multi-stage pigment diffusion or blur, while `length(∂X_0/∂x) + length(∂X_0/∂y)` yields analytical finite-time Lyapunov exponent (FTLE) ridges that braid into fine gold/cerulean filaments over all 12 seconds.

**Scope deletion audit:** `brief.md` originally specified a `64`-mote CPU plankton school with bow-wake sensory clearance alongside GPU fluid advection. Carrying that separate CPU particle pass and extra Canvas2D overlay pushed candidate sketches to `1,890–2,258 B` gzip (`lab-study`) without contributing cohesive beauty. Per [`references/compression-promotion.md`](../../references/compression-promotion.md), we exercised **Option 1** — deleting the CPU plankton mechanism cleanly so `v2.js` embodies one pure `micro-law` (`1,797 B` gzip, `0.1 ms` median frame draw) while leaving [`brief.md`](./brief.md) unmodified as frozen.

## 2. Stage 1 Blind `Swap-Pair` Selection (`v1.js` vs `v2.js`, 4 Trials)

Strictly blinded judges viewed anonymized pairs (`s1_t01`: `1 = v1, 2 = v2`; `s1_t02`: `1 = v2, 2 = v1`):
- **Gemini (native `60 fps` `.mp4`)**:
  - `s1_t01`: **`2` (`v2`) `clear`** — praised continuous marbled filaments and teardrop cohesion over `v1`'s dotted particles and lower-left clustering (`visual_poise: tie`).
  - `s1_t02`: **`2` (`v1`) `clear`** — preferred `v1`'s dark negative space over `v2`'s late FTLE density/ringing (`4/4` axes).
  - **Gemini Swap-Pair Verdict:** **`tie`** (`order_flip` — position `2` picked in both orders).
- **Claude (1-fps `4×3` strip `.jpg`)**:
  - `s1_t01`: **`1` (`v1`) `slight`** — `v1` won `felt_physics` and `visual_poise`, while **`v2` won `temporal_arc` and `materiality`**.
  - `s1_t02`: **`2` (`v1`) `slight`** — `v1` won `felt_physics`, `temporal_arc`, and `visual_poise`, while **`v2` won `materiality`**.
  - **Claude Swap-Pair Verdict:** **`v1` `slight`** (NOT decisive `clear`, while `v2` swept `materiality` `2/2`).

Under our preregistered Stage 1 selection rule (*promote `W* = v2` unless `v1` wins decisively across both families*), **`v2.js` (`Aequorea`)** advances as `W*` to preserve the `micro-law` budget (`1,797 B` vs `3,207 B`).

## 3. Stage 2 Blind Title Bout (`16` Trials, `0` Order Flips)

Every opponent (`v2-control`, [`Suminagashi`](../continuum-flow-v1/README.md), [`Aurelia`](../shared-wake-v1/README.md), [`Noctiluca v2`](../predator-prey-wake-v1/README.md)) produced **100% order-consistent Swap-Pair verdicts (`0` flips across all 16 trials)**:

| Bout | Opponent | Gemini (`.mp4`) | Claude (`1 fps` strips) | Gate Outcome |
| --- | --- | --- | --- | --- |
| `T01` | `v2-control` (`COUPLING = 0`) | **`Aequorea` (`clear`/`clear`)** | **`Aequorea` (`clear`/`clear`)** | **PASSED** (`4/4` unanimous) |
| `T02` | [`Suminagashi`](../continuum-flow-v1/README.md) (`1,065 B`) | **`Aequorea` (`slight`/`slight`)** | **`Aequorea` (`slight`/`clear`)** | **PASSED — Unanimous `4/4` Win** |
| `T03` | [`Aurelia`](../shared-wake-v1/README.md) (`micro-law`, `20.9 kB` Canvas2D) | **`Aurelia` (`clear`/`clear`)** | **`Aequorea` (`slight`/`clear`)** | **1–1 Family Split** |
| `T04` | [`Noctiluca v2`](../predator-prey-wake-v1/README.md) (`lab-study`, `8.6 kB` Canvas2D) | **`Noctiluca` (`clear`/`clear`)** | **`Aequorea` (`slight`/`slight`)** | **1–1 Family Split** |

Across families, judges diagnosed an unmistakable aesthetic trade-off:
- **`Aequorea` (`W*`)** swept [`Suminagashi`](../continuum-flow-v1/README.md) `4/4` and beat both Canvas2D champions on Claude strips via crisp, sustained Lagrangian FTLE marbling that stays vivid through `00:11`.
- **`Aurelia` & `Noctiluca v2`** beat `Aequorea` on native-video Gemini (`clear`/`clear`) because their articulated flexing jellyfish/rays and generous dark negative space preserve figure-ground legibility and smooth motion better than rigid 36-px teardrop outlines and dense late-frame FTLE aliasing.

See [human-calibration-ballot-setC.json](../video-judge-qualification-v1/human-calibration-ballot-setC.json) and the upcoming 3-pair blind human face-off on port `8788` for final human calibration against these two AI judge families.
