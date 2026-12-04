# Calyx

Two equal, staggered touches at opposite ends of a slender closed spindle send modest ripples inward through 96 coupled pairs of curved filaments. Neither ripple is strong enough to open the body on its own. Where they meet off-center to the right, their combined lift crosses the threshold of a local bistable potential and unfurls the entire form outward into an open leaf. The published black-ink sketch uses **527 X-weighted characters**, including the hashtag. [Watch the 12-second film](calyx.mp4?raw=1) · [Executable sketch](attempt-2.txt) · [Readable source in colour](v2.js)

**Keep, provisional B.** Every interior rib obeys nearest-neighbor elastic coupling plus one cubic golden-ratio potential `0.0024 * d * (d * (3 - d) - 1)`, with resting basin `u = 0`, threshold barrier near `0.382`, and open equilibrium near `2.618`. The left touch (frames 24–72) and right touch (frames 46–94) each peak at `0.75`. The first version showed the same collision and bloom, but steep wave slopes bent the filament tips into right-angle hooks, the right end formed a stiff stub, and lighter damping left stepped ledges across frames 340–420. The revision tapers both ends cleanly, removes the tip hooks, raises damping to `0.986`, and replaces wireframe touch rings with brief tip glints. A small feathered spur still crosses past the far-right base point, and the open leaf remains nearly symmetric across its spine. The authoring agent chose the mechanism and graded both sketches before counting characters. [Brief](brief.md) · [Visual selection](selection.md)

## What the meeting changed

We replayed three surgical controls from the exact sketch: (1) left touch alone (`u[95] = 0`), (2) right touch alone (`u[0] = 0`), and (3) both touches with only the nonlinear potential terms disabled (`-.0024 * d` instead of `+.0024 * d * (d * (3 - d) - 1)`). We also compared the combined state against the exact pointwise linear sum `u_left + u_right`.

![Colour study, published ink, left touch alone, and linearized pair at four matched moments](comparison.jpg)

| Whole-body state `u` | Approach, frame 140 (mean / max) | Meeting, frame 165 (mean / max) | Unfurling, frame 230 (mean / max) | Settled, frame 720 (mean / max) | Interior peak (`i = 5..90`) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Combined nonlinear | 0.188 / 0.592 | 0.185 / 1.069 | 1.085 / 2.297 | **2.209** / 2.638 | **3.093** |
| Left touch alone | 0.091 / 0.516 | 0.066 / 0.416 | -0.008 / 0.159 | -0.001 / 0.004 | 0.732 |
| Right touch alone | 0.097 / 0.592 | 0.089 / 0.507 | 0.008 / 0.238 | -0.000 / 0.001 | 0.732 |
| Linear sum `u_L + u_R` | 0.188 / 0.592 | 0.155 / 0.868 | -0.000 / 0.239 | -0.002 / 0.004 | 0.957 |
| Linearized pair | -0.033 / 0.203 | -0.011 / 0.102 | 0.002 / 0.079 | 0.001 / 0.004 | 0.614 |

Before the ripples met, departure from `u_left + u_right` was `0` on frames 48 and 70 and `0.0007` at frame 140. After collision off-center at `i = 50` (crossing `u > 1.2` on frame 211), maximum departure from linear superposition reached `3.122` at frame 248 and stayed at `2.636` at frame 720, while both single-touch runs and the linearized two-touch run settled back to rest (`|mean| < 0.002`). [Measurements](result.json) · [Collision and geometry check](check-collision.mjs)

## What compression kept

| Version | Raw code points | X-weighted characters | Curves matching readable | Matching PNGs |
| --- | ---: | ---: | ---: | ---: |
| Colour on midnight slate | 704 | 708 | 138,240/138,240 | 718/720 |
| Black ink on paper | 523 | 527 | 138,240/138,240 | 0/720 |

Both attempts matched all 138,240 bezier curves across 720 frames with exact `0` coordinate error and matched their reference frames in ordinary p5.js 1.11.3 playback. Attempt 1 differed from `v2.js` on two endpoint frames (72 and 94) where strict `f < k + 48` yielded exact `0` instead of `sin(PI)^2 ≈ 1.5e-32`, skipping a zero-alpha stroke assignment at the zero-length tip curve. Attempt 2 dropped custom RGBA shading and line weight to black ink on paper, saving 181 weighted characters while preserving the exact physics and curves as a crisp engraving. I published the ink version for the film. Both remain above 280 characters. Two readable sketches and two compact attempts were used. [Colour version](attempt-1.txt)

Run `node experiments/meeting-pulses-v1/check-collision.mjs` from the repository root to repeat the curve comparison and superposition checks. Add `--emit-control=left`, `--emit-control=right`, or `--emit-control=linear` (with optional `--ink`) to print each control sketch for the [p5 frame renderer](../compact-preflight-v1/render.mjs).
