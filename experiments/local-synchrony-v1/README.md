# Chorus

200 straight ink chords start disordered in phase around a ring (`p[i] = i * i`), each advancing at its own intrinsic pace (`0.04 + sin(i * 2.3) / 200`). With no shared clock and no external trigger, purely local Kuramoto coupling to each chord's two immediate neighbors knits the chaos into local curved fans, unwinds its phase defects, and locks the entire ring into a single rotating metachronal ribbon. The published black-ink sketch fits a standard post at **280 X-weighted characters (276 raw)**, including the hashtag. [Watch the 12-second film](chorus.mp4?raw=1) · [Executable 280-char post](attempt-2.txt) · [Readable source in dark silk](v2.js)

**Keep, provisional B.** Each oscillator's phase drives both ends of its chord — inner radius, outer radius, and tangent sweep — so coherent neighborhoods automatically form dense caustic ridges around an organic central hollow. The first sketch used 180 chords and weaker coupling (`0.05`), leaving a lingering crease past frame 480 and sparser rays on the outer flare. The revision raised density to 240 chords, strengthened coupling to `0.12`, widened the tangent sweep, softened stroke opacity, and drew before stepping so frame 1 shows exact initial disorder. Even after synchronization, the widest trailing arc still shows individual rays and slight dents from heterogeneous paces. The authoring agent chose the mechanism and graded both sketches before counting characters. [Brief](brief.md) · [Visual selection](selection.md)

## What builds the wave

We zeroed only the nearest-neighbor coupling gain (`+.12*(` → `+0*(`) in the exact sketch while keeping every chord's starting phase, intrinsic pace, count, and drawing law identical. Frame 1 was byte-identical between the coupled run and the control (`localCoherence = 0.0008`). Without neighbor coupling, every chord continued at its own pace in permanent disorder (`max |localCoherence| = 0.0175` across all 720 frames). With local coupling, neighbor phase coherence climbed past `0.997` and locked into a continuous `q = 1` rotating metachronal wave.

![Dark silk study, published 280-char ink post, and uncoupled K=0 control at four matched moments](comparison.jpg)

| Nearest-neighbor coherence `mean cos(Δp)` | Initial, frame 1 | Domains, frame 80 | Unwinding, frame 230 | Metachronal, frame 540 | Final, frame 720 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Dark silk (`attempt-1`, 240 chords) | 0.005 | 0.964 | 0.993 | 0.996 | **0.997** (`q = 1`) |
| Published ink (`attempt-2`, 200 chords) | 0.001 | 0.967 | 0.995 | 0.997 | **0.997** (`q = 1`) |
| Coupling zeroed (`K = 0`, 200 chords) | 0.001 | 0.010 | 0.014 | -0.017 | -0.008 |

Unlike a shared-clock unison (`R → 1`), the synchronized state has topological winding number `q = 1`, so global order `R` remains modest (`0.05` in 240 chords, `0.31` in 200 chords) while local coherence approaches `1` and a wave continuously travels around the body. [Measurements](result.json) · [Synchrony and control check](check-synchrony.mjs)

## What compression kept

| Version | Raw code points | X-weighted characters | Fits 280 | Matching PNGs vs readable |
| --- | ---: | ---: | --- | ---: |
| Dark silk (`attempt-1`, 240 chords) | 303 | 307 | No | 720/720 |
| Black ink on white (`attempt-2`, 200 chords) | 276 | **280** | **Yes** | 0/720 |

Attempt 1 reproduced `v2.js` pixel for pixel across all 720 frames (`172,800` segments matched within `1.45 × 10⁻⁷` px from the 1-ULP difference between `* 0.005` and `/ 200`). Attempt 2 reached the exact 280-character standard-post limit by unifying oscillator count `N`, canvas center, and frequency divisor `1 / 200` into one constant `k = 200`, switching to default black ink on white paper `background(w)`, and rounding the chord sweep constants `.95 + .55 * c` to `1 + .5 * c` while keeping the exact local Kuramoto coupling gain (`0.12`), initial quadratic disorder (`i * i`), heterogeneous paces (`0.04 + sin(i * 2.3) / 200`), and `q = 1` metachronal ribbon intact. Both versions matched their reference frames in ordinary p5.js 1.11.3 playback (`0.2 ms` median draw). I published the 280-character ink post for the film. Two readable sketches and two compact attempts were used. [Dark silk version](attempt-1.txt)

Run these commands from the repository root to verify the 280-character limit and repeat the synchrony measurements. Add `--emit-control` (and optional `--dark`) to print the uncoupled control for the [p5 frame renderer](../compact-preflight-v1/render.mjs).

```sh
node scripts/check-length.mjs experiments/local-synchrony-v1/attempt-2.txt
node experiments/local-synchrony-v1/check-synchrony.mjs
```
