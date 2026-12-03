# Spiracle

333 short strokes gather around a hollow. The outer rim rolls past the inner one as the opening narrows, opens, and narrows again. Then the strokes draw apart. The published ink version uses **299 X-weighted characters**, including the hashtag. [Watch the 12-second film](spiracle.mp4?raw=1) · [Executable sketch](attempt-2.txt) · [Readable source in colour](v2.js)

**Keep, provisional B.** Each stroke joins two nearby points on an orbit. While their phase offsets differ, the marks stay short and scattered. As the offsets converge, the marks lengthen and line up. The orbit radius also sets the timing of each layer's breath. The first version closed all its layers at once and resembled a tilting disc. The revision gives the opening depth. The square boundary of the scattered field is still conspicuous. The authoring agent chose the mechanism and graded both sketches before counting characters. [Brief](brief.md) · [Visual selection](selection.md)

## What makes the rim

We restored each stroke's dispersed phase offset when computing its vertical centre. On every frame we moved the whole stroke there, retaining its horizontal position, length, orientation, and ink. Across 720 frames the largest difference in a stroke's end-to-end vector was under 1e-9 pixels. Some diagonal motion remained visible in the control. The strokes ceased to enclose a breathing rim.

![Colour, published ink, and displaced ink at four matched moments](comparison.jpg)

| Distance from canvas centre to nearest stroke centreline | Narrow, frame 242 | Open, frame 340 | Narrow again, frame 437 |
| --- | ---: | ---: | ---: |
| Published ink | 0.2 px | 34.4 px | 0.4 px |
| Dispersed offsets restored | 3.4 px | 3.1 px | 3.6 px |

Across the entire assembled interval, frames 180–540, the largest clear radius about the canvas centre was 41.8 pixels in the original and 12.9 in the control. At the narrow moments a smaller opening remains off-centre. The clock supplies the coordination in this sketch. [Measurements](result.json) · [Control and geometry check](check-phase.mjs)

## What compression kept

| Version | Raw code points | X-weighted characters | Lines matching the readable sketch | Matching PNGs |
| --- | ---: | ---: | ---: | ---: |
| Translucent green on dark ground | 343 | 347 | 239,760/239,760 | 720/720 |
| Black ink on paper | 295 | 299 | 239,760/239,760 | 0/720 |

The first attempt reproduced the selected artwork pixel for pixel. The second dropped the custom stroke colour and weight, saving 48 weighted characters. It loses the glow where strokes cross. In motion the fine black lines still gather into a continuous rim, and the separate layers remain visible near closure. I chose it for the film. Two readable sketches and two compact attempts were used. Both complete sketches matched their respective reference frames in ordinary p5 playback. [Colour version](attempt-1.txt)

Run `node experiments/breathing-form-v1/check-phase.mjs` from the repository root to repeat the segment comparison and measurements. Add `--emit-control` to print the controlled sketch for the [p5 frame renderer](../compact-preflight-v1/render.mjs).
