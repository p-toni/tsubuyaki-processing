# Rung 7 — `micro-law` Champion Sprint (`micro-law-champion-v1`) — Honest Kill Report

**Status**: **KILLED AT TITLE BOUT** (preregistered Ship/Kill gate enforced without moving goalposts).  
**Key finding**: Every candidate hit strict `micro-law` bounds (`846–1,540 B` canonical gzip, `0.8–3.7 ms` local draw @ 60 fps) and exact Grade-1 mathematical invariants—**proving the structural budget is fast and achievable**—yet **none defeated reigning `micro-law` baseline [`Suminagashi`](../continuum-flow-v1/README.md) (`1,065 B`) or [`Noctiluca v2`](../predator-prey-wake-v1/README.md) (`2,965 B`)** on blinded dual-family `Swap-Pair` video judgment.

![Portfolio Comparison: Noctiluca v2 vs Nematis M* vs Nematis Control vs Cestum v2 vs Veliger v1](comparison.jpg)

*Rows top to bottom at frames `1, 193, 360, 540, 720`: (1) [`Noctiluca v2`](../predator-prey-wake-v1/v2.js), (2) [`cand-a/nematis.js`](cand-a/nematis.js) (`M*`), (3) `nematis` control (`ACTIVITY=0`), (4) [`cand-b/cestum.js`](cand-b/cestum.js), (5) [`cand-c/veliger.js`](cand-c/veliger.js) (killed at Kill-Gate #1).* [Watch `nematis-m-star.mp4`](nematis-m-star.mp4?raw=1) · [Watch `cestum-v2.mp4`](cestum-v2.mp4?raw=1) · [Frozen brief](brief.md) · [Blinded `Swap-Pair` ledger](selection.md) · [Verification ledger](result.json)

## 3-Way `micro-law` Portfolio Results

| Candidate | Physical Substrate | Tier | Tokens | Gzip | Local `drawMs` | Grade-1 Invariant (`check-candidates.mjs`) | Kill-Gate #1 / Title Bout Outcome |
| --- | --- | --- | ---: | ---: | ---: | --- | --- |
| [`cand-a/nematis.js`](cand-a/nematis.js) | Active Nematic `Q`-tensor + Stokes SOR | `micro-law` | `2,790` | `1,140 B` | `1.5 ms` | `7.702e-17` discrete `∇·u`; `0` control speed | Won Gemini Stage 1 `clear/clear` → **KILLED in Title Bout** (lost `clear/clear` to `Suminagashi`, `Aurelia`, `Noctiluca v2`) |
| [`cand-b/cestum.js`](cand-b/cestum.js) | Kirchhoff-Routh + 3 veined ribbons + 1,350 silk lines | `micro-law` | `3,590` | `1,540 B` | `3.7 ms` | `5.625e-12` div, `7.938e-15` slip, `56.2 px` min spacing | Won Claude Stage 1 `clear/clear`; **lost Gemini `clear/clear`** (`4.6 px` trail segments read as "tube stamps" in 60-fps motion) |
| [`cand-c/veliger.js`](cand-c/veliger.js) | Mass-conserving Flow-Lenia + Phong shading | `micro-law` | `1,790` | `846 B` | `0.8 ms` | `9.976e-6` relative biomass conservation error | **KILLED at Kill-Gate #1** (box-filter kernel + finite differences caused square waffle grid aliasing) |

## What Breaking at `10×` Speed Exposed (The Impossible / Frontier List)

Running 3 divergent `micro-law` worlds through `Swap-Pair` exposed **exactly** what breaks when you enforce `<= 1,800 B` gzip + `<= 16.6 ms` + blind video aesthetics simultaneously:

1. **Box-filter Grid Lenia (`veliger.js`) fails optical isotropy**: Separable `O(N²)` box blurs inside `846 B` create sharp horizontal/vertical grid aliasing once `∇A` drives 3D normal shading. Smooth radial Gaussians or spectral kernels are required to avoid checkerboard crystallization.
2. **Uniformly unstable Active Nematics (`nematis.js`) destroys temporal arc & negative space**: Global instability (`ALPHA = 0.62` everywhere) saturates the entire circular dish with equal-contrast wormy ridges by `00:03`, erasing figure-ground contrast, calm breathing space, and the `00:00 → 00:11` build/resolve narrative that made [`Suminagashi`](../continuum-flow-v1/README.md) beat it `4/4` axes unanimously in **`1,065 B`**.
3. **Stamped Canvas2D vector trails (`cestum.js`) break under native 60-fps video**: Even crisp `400×400` antialiased `lineTo` trails (`NS = 1,350`, `4.6 px` under-glow) look discontinuous ("tube stamps") to native MP4 judges compared to continuous advected pixel silk.
4. **Why `Noctiluca v2` (`2,965 B`) & `Suminagashi` (`1,065 B`) remain undefeated**:
   - **Real bottleneck is NOT code size alone—it is continuous `400×400` smooth scalar advection + asymmetric spatial heterogeneity + figure-ground hierarchy.**
   - **`Suminagashi`** already hits **`micro-law`** (`1,065 B` gzip, `3,508` tokens) cleanly because it focuses 100% of its budget on one smooth heterogeneous `M` continuum advected cleanly over dark negative space.
   - **Next open frontier (`micro-law` <= 1,800 B to beat `Noctiluca v2`)**: Combine **Suminagashi-grade continuous WebGL/GLSL or smooth asymmetric MacCormack fluid silk** (GPU fragment shader or continuous heterogeneous excitation rather than Canvas2D particle stamps or uniform Turing/nematic saturation) with **1–2 luminous articulated skeletal swimmers**—preserving quiet dark abyssal pockets so wakes read as localized organic calligraphy across all 12 seconds.

## Reproduction

```sh
node scripts/check-complexity.mjs experiments/micro-law-champion-v1/cand-a/nematis.js experiments/micro-law-champion-v1/cand-b/cestum.js experiments/micro-law-champion-v1/cand-c/veliger.js
node experiments/micro-law-champion-v1/check-candidates.mjs
node scripts/check-vitality.mjs --strict experiments/micro-law-champion-v1/nematis-m-star.mp4 experiments/micro-law-champion-v1/cestum-v2.mp4
```
