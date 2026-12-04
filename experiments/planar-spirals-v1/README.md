# Agar

A circular colony of 32 × 32 cells starts in 2D phase disorder (`p[i] = i * i`) with zero horizontal and vertical correlation. Purely local Sakaguchi-Kuramoto coupling across horizontal (`±1`) and vertical (`±32`) neighbors (`0.14 * sum sin(neighbor - q - 0.65)`) nucleates counter-rotating spiral pinwheels that sweep continuously across the dish, driving both each cell's diameter and its orbital displacement. The published bubble-cell sketch fits a standard post at **280 X-weighted characters (276 raw)**, including the hashtag. [Watch the 12-second film](agar.mp4?raw=1) · [Executable 280-char post](attempt-2.txt) · [Readable source in dark glow](v2.js)

**Keep, provisional B.** Unlike 1D ring coupling in Chorus, the 2D phase lag (`-0.65`) sustains stable topological vortices that continually radiate curved spiral arms without annihilating into a uniform flash. The first sketch used straight strokes on a 25 × 25 square grid, leaving a rigid box outline and spiky 45° chevrons. The revision expanded to 32 × 32 inside a soft circular taper and drew orbit-shifted overlapping discs so advancing spiral fronts bunch into luminous ridges. The 4-neighbor square lattice still occasionally flattens tight turns into orthogonal elbows, and individual discs remain visible at full size. The authoring agent chose the mechanism and graded both sketches before counting characters. [Brief](brief.md) · [Visual selection](selection.md)

## What makes the spirals two-dimensional

We severed only the vertical neighbor links (`[-1, 1, -32, 32]` → `[-1, 1]` in the 280-character sketch, and removing the `±32` terms in the dark study) while keeping horizontal coupling, starting phases, cell count, circular taper, and drawing law unchanged. Frame 1 was byte-identical between full 2D and the vertical-cut control. With vertical links intact, both horizontal and vertical neighbor coherence climbed past `0.83`, sustaining rotating 2D spiral waves across all 720 frames. Severing vertical links left horizontal rows tightly synchronized (`0.997`) while vertical coherence collapsed (`-0.250`), shattering all spiral arms into uncoordinated horizontal stripes.

![Dark colony study, published 280-char bubble colony, and vertical-axis-cut control at four matched moments](comparison.jpg)

| Coherence `(horizontal / vertical)` | Initial, frame 1 | Nucleation, frame 210 | Pinwheels, frame 540 | Final, frame 720 |
| --- | ---: | ---: | ---: | ---: |
| Dark colony (`attempt-1`, 358 weighted) | 0.00 / 0.00 | 0.84 / 0.83 | 0.85 / 0.87 | **0.84 / 0.84** (`6` vortices) |
| Published 280-char (`attempt-2`, 280 weighted) | 0.00 / 0.00 | 0.83 / 0.83 | 0.83 / 0.85 | **0.84 / 0.86** (`12` vortices) |
| Vertical axis cut (`[-1, 1]` only) | 0.00 / 0.00 | 1.00 / -0.23 | 1.00 / -0.24 | **1.00 / -0.25** (horizontal bars) |

[Measurements](result.json) · [2D coherence and axis-cut check](check-spirals.mjs)

## What compression kept

| Version | Raw code points | X-weighted characters | Fits 280 | Matching PNGs vs readable |
| --- | ---: | ---: | --- | ---: |
| Dark translucent colony (`attempt-1`) | 354 | 358 | No | 720/720 |
| White-paper bubble colony (`attempt-2`) | 276 | **280** | **Yes** | 0/720 |

Attempt 1 matched `v2.js` byte for byte on all 720 frames (`567,360` drawn circles with exact `0` coordinate/diameter error). Attempt 2 reached the exact 280-character limit by wrapping the 4 neighbors on a helical 2D torus (`[-1, 1, -32, 32]` with `p.at((i + k) % N)`), replacing the squared fade with `max(0, 8 - mag(a, b) / 2)`, dropping the `*.7` seed factor (`p[i] = i * i`), and using default white-filled black-stroked `circle()` bubbles on white paper `background(w)` (saving 78 weighted characters). Both versions preserved the exact 32 × 32 grid, exact Sakaguchi-Kuramoto coupling (`0.14`, lag `-0.65`), and exact orbital shift, and both matched their reference frames in ordinary p5.js 1.11.3 playback. I published the 280-character bubble colony for the film because its crisp overlapping vesicles read cleanly at every scale while fitting a standard post. Two readable sketches and two compact attempts were used. [Dark colony version](attempt-1.txt)

Run these commands from the repository root to verify the 280-character limit and repeat the 2D coherence checks. Add `--emit-control` (and optional `--dark`) to print the vertical-axis-severed control for the [p5 frame renderer](../compact-preflight-v1/render.mjs).

```sh
node scripts/check-length.mjs experiments/planar-spirals-v1/attempt-2.txt
node experiments/planar-spirals-v1/check-spirals.mjs
```
