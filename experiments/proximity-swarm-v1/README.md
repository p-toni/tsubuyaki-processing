# Shoal

One hundred sixty freely moving ink swimmers start scattered across a periodic 400 × 400 torus with disordered headings and no fixed index neighbors (`i ± 1`, `i ± 32`) or global attractor. Interacting strictly with whichever peers wander within 54 pixels via chiral phase-lagged alignment (`sin(b - a - 0.1) / 45`), they sweep out of straight ballistic chaos into feathery, continuously wheeling sumi-e flocks while spontaneously condensing to 4.5× their initial local density. The published ink-wake sketch fits a standard post at **280 X-weighted characters (276 raw)**, including the hashtag. [Watch the 12-second film](shoal.mp4?raw=1) · [Executable 280-char post](attempt-2.txt) · [Readable source in warm sumi-e](v2.js)

**Keep, provisional B.** Unlike Mantle, Calyx, Chorus, and Agar — which all coupled fixed array indices on 1D rings or a 2D lattice — every interaction here depends strictly on dynamic Euclidean distance in continuous 2D space. The first sketch used dark-water alpha-wash trails and isotropic zero-lag alignment, which left five Moiré stripes on frame 1, murky gray ghost tangles across the dark background, and a rigid straight diagonal brick by frame 540. The revision introduced stripe-free R2 blue-noise scatter, chiral phase-lagged alignment (`-0.14`) with wider 24-pixel avoidance so the unified school stays spacious and banks continuously across all compass directions, and fresh warm archival paper with torus-safe 8-point brush wakes. Because there is no global center attractor, flocks naturally roam off-center and cross periodic borders freely; in the 280-character reduction, dropping explicit avoidance lets denser chiral clusters tighten as they wheel while lone scouts continue gliding straight across the margins. The authoring agent chose the mechanism and graded both sketches before counting characters. [Brief](brief.md) · [Visual selection](selection.md)

## What makes the flocks self-organize in space

We zeroed only the pairwise proximity turn (`t += sin(b - a - 0.1) / 45` → `t += 0` in the 280-character post, and `B[i] = a` in the faithful sketch) while keeping initial positions, headings, self-propulsion speed, periodic wrapping, and drawing law unchanged. Frame 1 was byte-identical between the full 280-character swarm and its zero-interaction control. With local proximity intact, local neighborhood alignment (`d < 54 px`) jumped from `-0.027` to `0.997` by frame 360 and held at `0.987` through frame 720, while spontaneous chiral clustering raised mean neighbors within 54 px from `8.1` to `36.4` (mean nearest-neighbor distance dropping from `16.8` to `6.5` px) and global polarization peaked at `0.892` before oscillating to `0.579` as two spatially separated flocks wheeled out of phase. Zeroing the proximity term left every mark gliding straight forever (`globalPolarization` frozen at `0.013`, `max |localAlignment| = 0.075`, mean neighbors `7.9`, mean nearest-neighbor spacing `16.8` px).

![Faithful sumi-e study, published 280-char chiral flock, and zero-interaction control at four matched moments](comparison.jpg)

| Metric `(local align / global pol / mean peers)` | Initial, frame 1 | Emerging, frame 90 | Wheeling, frame 360 | Final, frame 720 |
| --- | ---: | ---: | ---: | ---: |
| Faithful sumi-e (`attempt-1`, 1133 weighted) | -0.02 / 0.08 / 7.3 | 0.75 / 0.48 / 19.1 | 1.00 / 0.99 / 29.8 | **1.00 / 1.00 / 29.0** |
| Published 280-char (`attempt-2`, 280 weighted) | -0.03 / 0.01 / 8.1 | 0.92 / 0.29 / 16.6 | 1.00 / 0.89 / 29.7 | **0.99 / 0.58 / 36.4** |
| Zero interaction (`t += 0`) | -0.03 / 0.01 / 8.1 | 0.02 / 0.01 / 7.8 | -0.04 / 0.01 / 8.8 | **-0.04 / 0.01 / 7.9** |

[Measurements](result.json) · [Off-lattice alignment and zero-interaction check](check-swarm.mjs)

## What compression kept

| Version | Raw code points | X-weighted characters | Fits 280 | Matching PNGs vs readable |
| --- | ---: | ---: | --- | ---: |
| Faithful warm sumi-e (`attempt-1`) | 1129 | 1133 | No | 720/720 |
| Ink-wake chiral flock (`attempt-2`) | 276 | **280** | **Yes** | 0/720 |

Attempt 1 matched `v2.js` byte for byte on all 720 frames (`909,694` drawn line segments and `115,200` circles with exact `0` coordinate error). Attempt 2 reached the exact 280-character limit by keeping the 160 freely moving swimmers, continuous periodic 400 × 400 arena, and 54-pixel local chiral alignment (`sin(b - a - 0.1) / 45`), while distilling the avoidance/cohesion terms and 8-point ring-buffer tail into pure chiral Vicsek alignment on direct Euclidean distance (`mag(u - x, v - y) < 54`) with translucent white paper (`background(w, ++i ? 50 : (createCanvas(w, w), w))`) so curved wakes emerge naturally behind 10-pixel black ink strokes (saving 853 weighted characters). Both versions matched their reference frames in ordinary p5.js 1.11.3 playback. I published the 280-character ink-wake flock for the film because its feathery wheeling flocks visually separate coupled curves from straight lone scouts while fitting a standard post. Two readable sketches and two compact attempts were used. [Faithful sumi-e version](attempt-1.txt)

Run these commands from the repository root to verify the 280-character limit and repeat the off-lattice alignment and clustering checks. Add `--emit-control` (and optional `--faithful`) to print the zero-interaction control for the [p5 frame renderer](../compact-preflight-v1/render.mjs).

```sh
node scripts/check-length.mjs experiments/proximity-swarm-v1/attempt-2.txt
node experiments/proximity-swarm-v1/check-swarm.mjs
```
