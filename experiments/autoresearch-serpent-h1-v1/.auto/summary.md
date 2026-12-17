# Autoresearch Session: serpent-h1

- **Mode:** `scalar` | **Metric:** `gzipBytes` (lower) | **Tie-breaker:** `tokenCount` (lower)
- **Branch:** `auto/serpent-h1` (base: `research/embodied-living-physics`) | **Mutable files:** `law.js`
- **Locks (SHA-256):** baseline `8fa0c6a737ab`, check-law `db2e39b6dcfb`
- **Progress:** 15 iterations (12 kept, 0 discarded, 3 checks_failed, 0 crash)
- **Baseline (Run 0):** `1796` (tokens: `1035`, scale1x: `0.1939`)
- **Current Best (Run #13):** `1072` (delta vs Run 0: `-724` / `-40.31%`, tokens: `701`, drawMs: `0.1`)
- **Cumulative Bottleneck:** `longest: stage5_selective_media_and_guard` (441.3s across session)

## Run Log

| Run | Status | Metric | Delta | Tokens | Draw ms | Total s | Longest Stage | Hypothesis / Failure |
|---:|---|---:|---:|---:|---:|---:|---|---|
| 0 | baseline | 1796 | 0 | 1035 | 0.1 | 13.9 | stage4_render_control_collapse (6.4s) | Run 0 baseline |
| 1 | keep | 1796 | 0 | 1001 | 0.2 | 31.1 | stage5_selective_media_and_guard (18.2s) | Use exact orthonormal identity dot(k,u)*u + dot(k,b)*b === k in RFT bending moment and eliminate add() helper via lin() |
| 2 | keep | 1697 | -99 | 1001 | 0.1 | 27.5 | stage5_selective_media_and_guard (17.9s) | Replace 12-step shadow raymarch with 1-tap sun-plane projection and drop analytic bounding-sphere pre-check |
| 3 | keep | 1621 | -76 | 1001 | 0.2 | 27.5 | stage5_selective_media_and_guard (18.0s) | Unify 2-layer caustics into single phase-interfered caustic field, fuse floor/shadow/fog expressions, sharpen 1-tap shadow penumbra |
| 4 | keep | 1540 | -81 | 1001 | 0.2 | 28.1 | stage5_selective_media_and_guard (18.7s) | Use 3-tap forward normal, inline exact smooth-min identity, drop redundant AO tap, and fuse serpent material/lighting block |
| 5 | checks_failed | 1528 | -12 | 947 | - | 1.5 | stage2_grade1_physics (1.4s) | Use dimension-agnostic vector map/reduce ops, exploit disjoint vertical-yaw/horizontal-binormal frame in RFT bending, and inline stepRFT into draw() — *physics verifier failed checks: aboveFloorIntact* |
| 6 | keep | 1420 | -120 | 816 | 0.1 | 41.8 | stage5_selective_media_and_guard (32.6s) | Collapse 3D cross-product RFT frame into exact planar scalar-curvature Gray & Hancock RFT with sqrt-free tangent projection |
| 7 | keep | 1378 | -42 | 816 | 0.1 | 27.4 | stage5_selective_media_and_guard (18.9s) | Replace 3-tap finite-difference normals with exact analytical blended capsule+fin normal from M(p), return scalar float distance, replace unique sqrt with smoothstep |
| 8 | keep | 1291 | -87 | 816 | 0.1 | 40.0 | stage5_selective_media_and_guard (30.8s) | Unify 2-color J/G palette (drop W), simplify floor grid & seabed sand, streamline fin normal & serpent shading, drop redundant tone-map |
| 9 | keep | 1278 | -13 | 760 | 0.1 | 29.4 | stage5_selective_media_and_guard (20.4s) | Unify JS pair-force operator A(), eliminate u/v/d/Math.exp/Array.from/reduce/flatMap, simplify muscular wave to pure tapered sinusoid + steering |
| 10 | keep | 1194 | -84 | 760 | 0.1 | 28.4 | stage5_selective_media_and_guard (18.6s) | Eliminate fin smooth-min & redundant qb/fp/al/gc vars in GLSL, reuse floor/hit position p, use step() fin mask and fract() grid |
| 11 | keep | 1175 | -19 | 701 | 0.1 | 28.7 | stage5_selective_media_and_guard (19.6s) | Use sqrt-free quadratic elastic potential k*(/e/^2-L0^2)*e and division-free bending lever arm, merge camera tracking into uniform packing loop |
| 12 | keep | 1119 | -56 | 701 | 0.1 | 154.7 | stage5_selective_media_and_guard (143.6s) | Eliminate all smoothstep() calls in GLSL, use break-free 1-line raymarch, fold fin height into (.18-.16*S) and compress caustic/shading math |
| 13 | keep | 1072 | -47 | 701 | 0.1 | 36.4 | stage5_selective_media_and_guard (22.3s) | Eliminate global S/F via geometric /Q/<=0.024 fin identity, unify dorsal-ventral jade/gold gradient via max(N.y,0), and simplify seabed/caustics |
| 14 | checks_failed | 1059 | -13 | 673 | - | 0.2 | stage2_grade1_physics (0.2s) | Unify force buffer F[36], simplify tangent boundary via ??, adopt canonical Gray & Hancock 3:1 ratio and unified 7*(s-T) traveling wave — *physics verifier failed checks: anisoZeroNoPropulsion, impulseZeroFrozen* |
| 15 | checks_failed | 1023 | -49 | 690 | 0.1 | 71.9 | stage5_selective_media_and_guard (61.2s) | Fix camera-packing sync & centered X init, eliminate nested mix(), exp(), and M() h/s vars via index-linear taper + single mix() — *VISUAL_REGRESSION: fixed Run-0 beat candidate 2/2 clear (fwd="A's smooth tapered body with clean jade-gold gradient reads as a living eel across both timescales, while B's visible segmentation gives it a mechanical toy quality that undermines organic motion despite its brighter caustics.", rev="B delivers richer environmental depth with sharper caustic light pools, a more convincing seabed grid shadow, stronger dorsal-ventral shading contrast on the serpent body, and more naturalistic sinusoidal undulation across both timescales, while A's brighter washed-out floor and segmented body coloring reduce spatial believability.")* |

## Dead Ends (Do Not Retry)

- **Run #5 (checks_failed):** Use dimension-agnostic vector map/reduce ops, exploit disjoint vertical-yaw/horizontal-binormal frame in RFT bending, and inline stepRFT into draw() → physics verifier failed checks: aboveFloorIntact
- **Run #14 (checks_failed):** Unify force buffer F[36], simplify tangent boundary via ??, adopt canonical Gray & Hancock 3:1 ratio and unified 7*(s-T) traveling wave → physics verifier failed checks: anisoZeroNoPropulsion, impulseZeroFrozen
- **Run #15 (checks_failed):** Fix camera-packing sync & centered X init, eliminate nested mix(), exp(), and M() h/s vars via index-linear taper + single mix() → VISUAL_REGRESSION: fixed Run-0 beat candidate 2/2 clear (fwd="A's smooth tapered body with clean jade-gold gradient reads as a living eel across both timescales, while B's visible segmentation gives it a mechanical toy quality that undermines organic motion despite its brighter caustics.", rev="B delivers richer environmental depth with sharper caustic light pools, a more convincing seabed grid shadow, stronger dorsal-ventral shading contrast on the serpent body, and more naturalistic sinusoidal undulation across both timescales, while A's brighter washed-out floor and segmented body coloring reduce spatial believability.")
