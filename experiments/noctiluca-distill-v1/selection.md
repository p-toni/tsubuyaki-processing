# Cross-Family Blinded `Swap-Pair` Selection (`noctiluca-distill-v1`)

Sixteen strictly blinded trials (`4` pairs × `2` orders `_fwd`/`_rev` × `2` model families: Gemini native `.mp4` and Claude `claude -p Read` 1-fps 4×3 JPEG contact strips) evaluated the mechanism-deleted distillations (`d1`, `d2`) against original [`Noctiluca v2`](../predator-prey-wake-v1/v2.js) ([`noctiluca.mp4`](../predator-prey-wake-v1/noctiluca.mp4)) and `d2`'s severed-coupling control (`COUPLING = 0`).

## Order-Swap Stability

- **Gemini native MP4 (`8` threads)**: `4 / 4` consistent pairs, **`0` hard order flips**, `0` partial flips (`4 clip_1`, `4 clip_2`, `0 tie`).
- **Claude 1-fps contact strips (`8` CLI runs)**: `4 / 4` consistent pairs, **`0` hard order flips**, `0` partial flips (`4 clip_1`, `4 clip_2`, `0 tie`).

## Pairwise Consensus Matrix (`score-swap-pair.mjs`)

| Pair | Gemini (Native MP4) | Claude (1-fps Strips) | Jury Consensus | Key Blind Rationale |
| --- | --- | --- | --- | --- |
| **`d1` vs `Noctiluca v2`** | **`noctiluca_v2`** (`clear` / `clear`, 4/4 axes) | **`noctiluca_v2`** (`slight` / `slight`, physics + materiality) | **Unanimous `noctiluca_v2`** | Native `400×400` silk crispness + translucent veined skeletal rays beat `200×200` upscaling and simplified solid wings |
| **`d2` vs `Noctiluca v2`** | **`noctiluca_v2`** (`clear` / `clear`, 4/4 axes) | **`noctiluca_v2`** (`slight` / `slight`, physics + materiality) | **Unanimous `noctiluca_v2`** | Flat Bezier wings, darker peripheral patches from omitting `L`, ray touch at `00:11`, and fragmented prey lines lose to `v2` |
| **`d2` vs `d1`** | **`d1`** (`clear` / `clear`, 4/4 axes) | **`d2`** (`slight` / `slight`, physics + arc + materiality; `d1` poise) | **`tie` (`inter_family_conflict`)** | Gemini penalizes `d2`'s ray overlap at `00:11` & dim patches; Claude favors `d2`'s crisp `\|∇M\|·\|ω\|` ink filaments over `d1`'s thicker `200×200` MacCormack blur |
| **`d2` vs `d2_control` (`COUPLING = 0`)** | **`d2`** (`clear` / `clear`, physics/arc/mat) | **`d2`** (`clear` / `clear`, physics/arc/mat; ctrl poise) | **Unanimous `d2`** | Confirms Grade-1 hydrodynamic & ecological causality survives full `micro-law` distillation cleanly |

## Outcome Under Frozen Promotion Rule

1. **Technical `micro-law` breakthrough**: `d2.js` satisfied every technical and Grade-1 causal gate (`4,410` tokens `-51.64%`, `1,799` canonical gzip bytes `-39.33%`, `3.3 ms` median draw vs `7.8 ms` local / `53.8–71.3 ms` remote, `isPureMinification: false`, `max |∇·u| = 4.108e-12`, `max |u·n| = 4.663e-15`, `9.0×` vacuole clearance, unanimous `Swap-Pair` ablation pass).
2. **Honest aesthetic gate verdict**: Neither `d1` nor `d2` passed `Swap-Pair` non-inferiority against `Noctiluca v2`. In strict keeping with [`compression-promotion.md`](../../references/compression-promotion.md), **`Noctiluca v2` remains the artistic elite** (`lab-study`), while `d2.js` is preserved as the verified **`micro-law`** distillation benchmark showing *exactly* which visual details (`400×400` silk crispness, veined skeletal ray membranes, and late-frame ray separation) cannot yet be deleted cheaply inside this procedural 4-subsystem architecture.
