# Autoresearch Session: pelagios-h2

- **Mode:** `scalar` | **Metric:** `gzipBytes` (lower) | **Tie-breaker:** `tokenCount` (lower)
- **Branch:** `auto/pelagios-h2` (base: `research/embodied-living-physics`) | **Mutable files:** `law.js`
- **Locks (SHA-256):** baseline `ce13346d9e02`, check-law `067aca1ee437`
- **Progress:** 10 iterations (8 kept, 1 discarded, 1 checks_failed, 0 crash)
- **Baseline (Run 0):** `1794` (tokens: `1535`, scale1x: `0.0934`)
- **Current Best (Run #10):** `1656` (delta vs Run 0: `-138` / `-7.69%`, tokens: `1253`, drawMs: `1.1`)
- **Cumulative Bottleneck:** `longest: stage3_render_intact_vitality` (98.8s across session)

## Run Log

| Run | Status | Metric | Delta | Tokens | Draw ms | Total s | Longest Stage | Hypothesis / Failure |
|---:|---|---:|---:|---:|---:|---:|---|---|
| 0 | baseline | 1794 | 0 | 1535 | 1 | 26.8 | stage3_render_intact_vitality (10.3s) | Run 0 baseline |
| 1 | discard | 1795 | 1 | 1484 | - | 7.2 | stage2_grade1_physics (7.1s) | Run 1: fuse FIELD_TO_BODY into RFT integration loop, unify grid index & central-diff helpers, reuse nrm/hypot, drop redundant loadPixels — *metric gzipBytes=1795 did not beat best=1794 (fast-discard before WebGL2)* |
| 2 | checks_failed | 1803 | 9 | 1491 | - | 0.0 | stage1_complexity_and_locks (0.0s) | Run 2: fuse FIELD_TO_BODY loop, inline single-use dot, add GLSL D() specular/diffuse helper and scale-invariant water normal, drop redundant loadPixels — *tier=lab-study exceeds micro-law; gzipBytes=1803 > 1800* |
| 3 | keep | 1787 | -7 | 1469 | 1.1 | 26.5 | stage3_render_intact_vitality (12.4s) | Run 3: exact unit-tangent Hooke & curvature torque (eliminate d1/d2/e1/dot), reuse cr(dp,tan)[1], fuse FIELD_TO_BODY loop, scale-invariant water normal, drop redundant loadPixels |
| 4 | keep | 1762 | -25 | 1422 | 1 | 24.4 | stage3_render_intact_vitality (10.7s) | Run 4: 5-point Kelvin-Voigt viscous Laplacian L5 (stronger Nyquist damping), linearity-factored curvature torque 6.2*w/l, phase reuse, dot(p.xz,p.xz) floor radius, exact (3.-td) fog |
| 5 | keep | 1734 | -28 | 1376 | 1.1 | 26.7 | stage3_render_intact_vitality (12.2s) | Run 5: direct gi(p) grid index, exact 3*ANISO RFT factorization, combined 0.228*l1-0.028*L5(H0,k) viscous PDE, drop dead nrm guard and setup updatePixels |
| 6 | keep | 1704 | -30 | 1376 | 1 | 31.1 | stage3_render_intact_vitality (11.1s) | Run 6: GLSL algebraic unification (bg=J*.12, reuse d in shadow loop & wt on water plane, squared water radius, fold positive scalar products) |
| 7 | keep | 1694 | -10 | 1343 | 1 | 24.8 | stage3_render_intact_vitality (10.1s) | Run 7: 5-point adjoint wake splat matching L5 stencil, pull rm out of curvature moment lin(), inline single-use st and img.pixels |
| 8 | keep | 1676 | -18 | 1272 | 1 | 24.8 | stage3_render_intact_vitality (10.1s) | Run 8: fuse BODY_TO_FIELD and FIELD_TO_BODY into one unified per-node bidirectional coupling loop, eliminating prev copy, duplicate loop, gi() and tan() helpers |
| 9 | keep | 1662 | -14 | 1262 | 1.1 | 25.9 | stage3_render_intact_vitality (12.1s) | Run 9: normal mobility constant R=DT/(1+ANISO*3), single-loop adjoint wake kernel [0,0,-64,-1,1,64], exact max(sv,.24) shadow clamp, reuse t for water plane |
| 10 | keep | 1656 | -6 | 1253 | 1.1 | 29.4 | stage3_render_intact_vitality (9.8s) | Run 10: unify FIELD_TO_BODY hydrodynamic force into single lin() vector call and eliminate redundant GLSL floor-depth variable tf |

## Dead Ends (Do Not Retry)

- **Run #1 (discard):** Run 1: fuse FIELD_TO_BODY into RFT integration loop, unify grid index & central-diff helpers, reuse nrm/hypot, drop redundant loadPixels → metric gzipBytes=1795 did not beat best=1794 (fast-discard before WebGL2)
- **Run #2 (checks_failed):** Run 2: fuse FIELD_TO_BODY loop, inline single-use dot, add GLSL D() specular/diffuse helper and scale-invariant water normal, drop redundant loadPixels → tier=lab-study exceeds micro-law; gzipBytes=1803 > 1800
