# WebGL2 / GLSL `micro-law` Playbook

Battle-tested engineering, numerical, and human-calibrated visual patterns distilled from Rungs 7–9 ([`Aequorea`](../experiments/webgl-micro-law-v1/README.md), [`Mobula`](../experiments/compositional-webgl-v1/README.md), [`Glaucus`](../experiments/rung9-ecology-webgl-v1/README.md)) and Ladder B Worlds 1–3 ([`Lichena`](../experiments/morpho-coral-webgl-v1/README.md), [`Chiralis`](../experiments/chiral-dipolar-webgl-v1/README.md), [`Caustica`](../experiments/wave-caustics-webgl-v1/README.md)).

## 1. Hardware Rendering (`scripts/render-p5-webgl.mjs`)

Render deterministic 720-frame (12 s, 400×400 @ 60 fps) hardware WebGL2 (or Canvas2D) clips, 1-fps contact strips, keyframes, and per-frame timing stats in one command:

```sh
node scripts/render-p5-webgl.mjs sketch.js \
  --out out.mp4 \
  --strip out-strip.jpg \
  --keyframes-dir out-kf \
  --stats-out out-stats.json
```

All four Next-Ladder WebGL2 worlds run at **`0.1–0.4 ms` median draw** at `400×400` 60 fps (`40×–178×` faster than `400×400` CPU advection).

## 2. Critical p5.js WebGL2 Pitfalls (Avoid Every Time)

| Pitfall | Failure Mode | Exact Fix |
| --- | --- | --- |
| `createShader(VERT, FRAG)` with `plane(W, W)` | Quadrant clipping or upside-down FBO mapping | Use **`createFilterShader(FRAG)`** + full-screen `quad(-1,-1,1,-1,1,1,-1,1)` or `rect(-W/2,-W/2,W,W)` |
| `vTexCoord` with `1. - v.y` inside ping-pong FBOs | Vertical Rorschach flip on every ping-pong swap | Always compute **`vec2 uv = gl_FragCoord.xy / W;`** inside offscreen FBO passes |
| Writing `gl_FragColor.a < 1.0` to offscreen FBOs | p5 enables `gl.BLEND` by default; `alpha < 1` silently corrupts ping-pong PDE state | Always write **`gl_FragColor = vec4(state.rgb, 1.0);`** to state FBOs (or call `noBlend()` / `gl.disable(gl.BLEND)`) |
| `Float32Array` force/vortex sums | Pairwise antisymmetry drifts to `~5e-6` instead of `< 1e-12` | Accumulate CPU conservation/force sums in **`Float64Array`** before uploading compact `Float32` uniforms |
| Strictly one-sided wave forcing (`>= 0` or `<= 0`) | DC height offset accumulates and breaks free dissipation (`decay > 1.0`) | Use **zero-mean oscillating forcing** plus gentle restoring gravity (`-k * h`) |
| Explicit PDE CFL violations | Checkerboard blowup or `NaN` | Enforce **`maxLambda <= 0.25`** (normalized 9-point diffusion) and **`C2 <= 0.45`** (9-point 2D wave PDE) |
| `atan(y, x)` radial stripe phase | Harsh polar pinch/discontinuity at origin | Use smooth Cartesian/dual-frequency fields or non-singular gradient/curvature maps |

## 3. Human-Calibrated Aesthetic Principles (`24` Sealed Ballots: `C01`–`N06`)

Blind human face-offs (`F01`–`F03`, `M01`–`M03`, `N01`–`N06`) proved two rules that separate AI-only over-optimization from genuine visual craft:
1. **Use AI dual-family Swap-Pair strictly as a causal & regression kill-gate:** It catches severed controls (`100%`), rigid hexagonal grid lockups (`Chiralis v2`), clipped bright churn (`Caustica v2`), and cluttered regressions (`Glaucus v3`).
2. **Design materiality for human eyes, not AI monochrome/frame biases:**
   - Prefer **warm/cool dual-tone mineral palettes** (e.g., cobalt + amber-ochre, volcanic slate + coral-ivory, sapphire + molten bronze, deep jade-teal + champagne gold) over monochrome neon cyan-on-black (`M02`).
   - Add **tactile 3D surface craft**: heightfield normal gradients, directional specular lighting, Fresnel rim sheen, Snell refraction caustics, or age-stratified mineralization.
   - Preserve **breathing negative space** and a **calm awakening ramp** (`00:00` → `00:03`) so motion unfolds organically instead of saturating into uniform clutter.
   - Keep silhouettes **soft and feathered** rather than stiff crisp vector outlines.

## 4. Pre-Render Pruning & Budget Discipline

1. Screen mechanism chains first with [`scripts/check-composition.mjs`](../scripts/check-composition.mjs) (`--preset` / `--discover --tier micro-law`) to prevent cross-domain splices and gzip overflows before coding.
2. Check both JS and combined JS+GLSL tokens (`<= 4,500`), canonical `gzipBytes <= 1,800`, and `isPureMinification: false` via [`scripts/check-complexity.mjs`](../scripts/check-complexity.mjs).
3. Gate every render with `node scripts/check-vitality.mjs --strict out.mp4` (`0` vetoes, `0` warnings) and a domain-specific **Grade-1 numerical + `COUPLING = 0` counterfactual verifier**.
