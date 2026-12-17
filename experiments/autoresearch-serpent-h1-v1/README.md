# Ladder H1 — Autonomous Semantic Compression of `b3-serpent` (`pi-autoresearch 2.0`)

First live 15-iteration proof session of the unified, tamper-locked [`scripts/run-experiment.mjs`](../../scripts/run-experiment.mjs) autoresearch harness (`scalar` mode, `minimize gzipBytes`, deterministic `--keep-on-tie` on `tokenCount`, isolated branch `auto/serpent-h1`, SHA-256 lock verification, 5-stage fast-fail pipeline, and Fixed-`Run-0` Visual Non-Regression Guard).

## Result Summary

| Metric | `v1.js` Lab Baseline | Run 0 (`b3-serpent`) | Final Champion (Run #13) | Delta vs Run 0 |
|---|---:|---:|---:|---:|
| **Canonical gzip** | `3,977 B` | `1,796 B` | **`1,072 B`** | **`-724 B` (`-40.31%`)** |
| **JS tokens** | `2,353` | `1,035` | **`701`** | **`-334` (`-32.27%`)** |
| **Canonical bytes** | `12,550 B` | `3,523 B` | **`2,022 B`** | **`-1,501 B` (`-42.61%`)** |
| **Non-empty lines** | `459` | `72` | **`51`** | `-21` |
| **`isPureMinification`** | — | `false` | **`false`** (`-73.05%` gzip vs `v1.js`) | Pass |
| **Hardware WebGL2 draw** | — | `0.1 ms` | **`0.1 ms`** (`0` errors, `720 f @ 60 fps`) | Held |
| **Live-VM Physics (`check-law.mjs`)** | — | `11/11` (`641 ms`) | **`11/11` (`179 ms`, `3.6×` faster)** | All locked |
| **Net forward swimming (`ANISO=1`)** | — | `630.42 px` | **`491.62 px`** (`>= 200 px`) | Pass |
| **Max link stretch error** | — | `2.80%` | **`1.98%`** (`< 5%`) | Tighter |
| **Isotropic drag (`ANISO=0`) COM drift** | — | `0.000000 px` | **`0.000000 px`** (exact Newton 3rd law) | Exact zero |
| **Frozen (`IMPULSE=0`) motion** | — | `0.000000 px` | **`0.000000 px`** | Exact zero |
| **Multiscale richness (`scale1x`)** | — | `0.1939` | **`0.2034`** (`+4.9%`, varRet `0.963`) | Higher |
| **Fixed-`Run-0` Visual Guard** | — | Baseline | **Candidate won `2/2 clear` (`0` flips)** | Pass |

- **Stretch Goal Audit (`< 950 B`):** Across the preregistered 15-iteration budget (`12` kept, `3` caught `checks_failed`, `0` crashes), genuine mathematical & geometric compression reached **`1,072 B`** (`-40.31%` vs `1,796 B`, `-73.05%` vs `v1.js`). Attempt #15 reached `1,023 B` (`-49 B`) while passing all physics and vitality gates, but quantizing the body taper (`float(i)*.005`) introduced visible joint segmentation that the **Fixed-`Run-0` Visual Non-Regression Guard** caught (`2/2 clear`, `0` flips) and auto-reverted cleanly to Run #13 (`1,072 B`).

## Key Mathematical & Algorithmic Compressions Kept

1. **Run #1 (`1,796 B`, `1,035 → 1,001` tokens, `--keep-on-tie`):** Exploited the exact orthonormal identity $(k \cdot u)\,u + (k \cdot b)\,b \equiv k$ since $k = u_1 \times u_2 \perp u_1 + u_2$.
2. **Run #2 (`-99 B` → `1,697 B`):** Replaced 12-step shadow raymarching loop with a 1-tap analytical sun-plane projection `M(fp + L * 0.66)` and dropped analytic bounding-sphere pre-check (`33%` faster GPU render).
3. **Run #3 (`-76 B` → `1,621 B`):** Unified 2-layer caustics into one phase-interfered caustic wave field `sin(q + 0.7 * cos(q.yx * 1.3 - 0.2T))` and fused floor/shadow/fog remapping.
4. **Run #4 (`-81 B` → `1,540 B`):** Inlined exact smooth-min identity $k^2 \cdot 6.25$, moved to 3-tap forward normals, dropped redundant convex AO tap, and fused serpent shading.
5. **Run #6 (`-120 B` → `1,420 B`, `816` tokens):** Collapsed 3D cross-product RFT frame into exact planar scalar-curvature Gray & Hancock RFT ($\kappa = (z_1 x_2 - x_1 z_2)/(l_1 l_2)$) with `sqrt`-free tangent projection (`3.3×` faster CPU physics).
6. **Run #7 (`-42 B` → `1,378 B`):** Replaced all finite-difference normal taps with exact analytical blended capsule+fin normals returned via `Q`.
7. **Run #8 (`-87 B` → `1,291 B`):** Unified 2-color jade/gold palette (`J`, `G`), streamlined seabed grid and lighting; first step to beat fixed Run 0 `2/2 clear`.
8. **Run #9–#11 (`-116 B` → `1,175 B`, `701` tokens):** Unified pair-force operator `A()`, eliminated `Math.exp`/`Math.hypot`/`sqrt` via conservative quadratic stretching potential $V = \frac{k}{4}(|e|^2 - L_0^2)^2$ and division-free bending lever arm.
9. **Run #12–#13 (`-103 B` → `1,072 B`):** Eliminated all `smoothstep()` calls, moved to 1-line break-free raymarching, eliminated globals `S`/`F` via geometric `|Q| <= 0.024` fin identity, and unified dorsal-ventral jade/gold gradient.

## Every Safety Gate Proved Live

- **Stage 2 live-VM physics fast-fail (`0.2–1.5 s`, `$0`):** Caught a vertical-axis twist dive (`aboveFloorIntact`, Run #5) and an off-center/camera-sync bug (`anisoZeroNoPropulsion` + `impulseZeroFrozen`, Run #14) before launching WebGL2.
- **Stage 5 Fixed-`Run-0` Visual Non-Regression Guard:** Blocked visual stripping (`1,023 B` mechanical segmentation, Run #15) `2/2 clear` and restored Run #13 (`1,072 B`) safely from `.auto/best/`.

## Blind Human Unsealing (`ladder-h1-manifest.json: OK`, `sha256: 7f72b8fe...`)

Archived ballot & sealed manifest: [`ladder-h1-ballot.json`](ladder-h1-ballot.json) · [`ladder-h1-manifest.json`](ladder-h1-manifest.json) · [`ladder-h1-manifest.json.sha256`](ladder-h1-manifest.json.sha256).

| Pair | Matchup | Left / Right | Blind Human Verdict | Interpretation |
|---|---|---|---|---|
| **H01** | `serpent-h1` (`1,072 B`) vs `Suminagashi` (`1,065 B`) | `Suminagashi` / `serpent-h1` | **Right (`serpent-h1` `1,072 B`) — `clear`** | New `~1 KB` Pareto champion (`+7 B` over `Suminagashi`) |
| **H02** | `serpent-h1` (`1,072 B`) vs `Vortica` (`1,781 B`) | `Vortica` / `serpent-h1` | **`tie`** | `-40%` smaller compressed law holds 3D `Vortica` even |
| **H03** | `serpent-h1` (`1,072 B`) vs Run 0 `b3-serpent` (`1,796 B`) | `serpent-h1` / `Run 0` | **Right (`Run 0` `1,796 B`) — `clear`** | **Critical guard calibration finding (below)** |

### Key Scientific Finding (`H03`: Contact-Sheet Contrast Bias vs. 60 fps Living Motion)
On `H03`, the blind human preferred **Run 0 (`1,796 B`) `clear`** over Run #13 (`1,072 B`) on native 60 fps video, even though Claude (`claude-sonnet-4-6`) on `1-fps + 12-fps` dual-timescale sheets rated Run #13 **`2/2 clear` over Run 0** (praising brighter white-hot caustic highlights). Three real 60 fps losses were invisible to still-sheet contrast preference:
1. Flattening 3D vertical pitch undulation (`y ∈ [0.48, 0.67]`, `630.4 px` travel) into planar `y = 0.58` swimming (`491.6 px`),
2. Replacing the depth-varying 12-step raymarched cast shadow with a single fixed-plane shadow tap, and
3. Replacing Run 0's subtler 2-layer water caustics, smooth-min dorsal fin blend, and micro-scale ripples with higher-contrast single-wave caustic rings.

**Actionable Architecture Lesson:** Single-family still-sheet judges (even dual-timescale `1 fps + 12 fps`) remain vulnerable to still-frame brightness/contrast bias when gating compression; future Fixed-`Run-0` visual guards should pair native-video (`Gemini` MP4) motion evaluation with locked 3D kinematic invariants (e.g., preserving vertical pitch amplitude `ySpan >= 0.12`).

## Artifacts

- [Frozen Brief](brief.md)
- [Live-VM Locked Grade-1 Verifier](check-law.mjs)
- [Final Champion Law (`1,072 B`)](law.js)
- [Full Session Log & Scorecard](.auto/summary.md) | [Final Result JSON](result.json)
- [Blind Ballot](ladder-h1-ballot.json) | [Sealed Manifest](ladder-h1-manifest.json)
- Keyframes (`1,072 B` Champion):

![Ladder H1 Champion Keyframes](serpent-h1-best-keyframes.jpg)
