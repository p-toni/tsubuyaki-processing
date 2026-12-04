# Mantle

A pale bead descends onto the left edge of a resting pleated mantle of 112 curved ribs. Contact depresses only the first rib, and nearest-neighbor elastic coupling carries the fold across the whole body, curling the far tapered tip before a softer echo returns and subsides. The published colour sketch uses **874 X-weighted characters**, including the hashtag. [Watch the 12-second film](mantle.mp4?raw=1) · [Executable sketch](attempt-1.txt) · [Readable source](v2.js)

**Keep, provisional B.** All 112 ribs start at rest for 41 frames before contact (frames 42–86). Each rib accelerates only from the difference with its immediate neighbors plus a gentle restoring spring and damping, and its slope drives both the tilt and warm-to-cool light across the fold. The first version pushed the edge upward while the bead moved downward and broke into dotted rows across the stretched crest at 52.3 ms per frame. The revision aligns the touch downward and draws continuous curved ribs at 1.2 ms per frame. Both tips still end in narrow cuts, the pearl halo is a flat disc, and a faint ripple remains at frame 720 (final whole-body RMS is 3.9 px, or 17.4% of the 22.4 px peak). The authoring agent chose the mechanism and graded both sketches before counting characters. [Brief](brief.md) · [Visual selection](selection.md)

## What carries the disturbance

We pinned one interior rib at the midpoint (`i = 56`, setting its displacement and velocity to zero after each step) while keeping the edge touch, coupling law, rib count, and drawing rule unchanged. The original and interrupted renders stayed byte-identical through frame 143, until the wave reached the midpoint on frame 144. In the interrupted run the fold stacked against rib 56 and reflected inverted back into the near half, raising near-side RMS motion from 12.3 to 14.1 px while every rib beyond rib 56 remained strictly motionless.

![Published colour, monochrome silver, and midpoint-pinned control at four matched moments](comparison.jpg)

| Maximum displacement `|u[i]|` | Touch, frame 64 | Mid-crossing, frame 175 | Far tip, frame 300 | Return, frame 375 | Peak over 720 frames |
| --- | ---: | ---: | ---: | ---: | ---: |
| Original, near side (`0..55`) | 35.8 px | 34.5 px | 10.8 px | 8.8 px | 66.3 px |
| Original, far side (`57..111`) | 0.0 px | 11.5 px | 31.0 px | 15.9 px | 31.0 px |
| Pinned at rib 56, near side (`0..55`) | 35.8 px | 34.2 px | 33.9 px | 25.5 px | 66.3 px |
| Pinned at rib 56, far side (`57..111`) | 0.0 px | 0.0 px | 0.0 px | 0.0 px | 0.0 px |

In the unpinned mantle the disturbance peaked on the far side at frame 299 right at the far tip (`i = 111`, 31.0 px). With rib 56 pinned, maximum vertex displacement across all 55 far-side ribs over all 720 frames was exactly 0 pixels. [Measurements](result.json) · [Control and geometry check](check-transmission.mjs)

## What compression cost

| Version | Raw code points | X-weighted characters | Vertices matching readable | Matching PNGs |
| --- | ---: | ---: | ---: | ---: |
| Published colour | 870 | 874 | 2,016,000/2,016,000 | 720/720 |
| Monochrome silver (no halo) | 710 | 714 | 2,016,000/2,016,000 | 0/720 |

Both attempts matched all 2,016,000 rib vertices across 720 frames within 1.2 × 10⁻¹³ pixels and matched their reference frames in ordinary p5.js 1.11.3 playback. The monochrome attempt dropped the warm-to-cool RGB shading and the flat pearl halo, saving 160 weighted characters while leaving the geometry and physics untouched. Neither fits near 280 characters. I published the colour version because its warm leading ridge against cool slate ribs makes the traveling crest read more clearly across the body. Two readable sketches and two compact attempts were used. [Monochrome version](attempt-2.txt)

Run `node experiments/local-disturbance-v1/check-transmission.mjs` from the repository root to repeat the vertex comparison and interior-pinning measurements. Add `--emit-control` to print the controlled sketch for the [p5 frame renderer](../compact-preflight-v1/render.mjs).
