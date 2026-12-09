# Rung 9 (`Glaucus`) — Blind Dual-Family Selection & Title Bout Log

## Candidate Pool (3 Observation-Led Iterations)

| Version | Canonical Gzip | Combined JS+GLSL Tokens | Tier | Draw Median (400×400 WebGL2) | Vitality (`--strict`) | Grade-1 (`check-rung9-law.mjs`) | Outcome |
|---|---:|---:|---|---:|---|---|---|
| `v1.js` | 2,053 B | — | `lab-study` | 0.3 ms | Pass (0/0) | 12/12 (`vacuoleRatio = 317.5×`) | Eliminated in Stage 1 (`v2` 2/2 clear on Gemini; over budget) |
| **`v2.js` (`W*`)** | **1,799 B** | **2,833** | **`micro-law`** | **0.4 ms** | **Pass (0/0)** | **12/12 (`vacuoleRatio = 65.81×`)** | **Promoted `W*` (`glaucus.mp4`)** |
| `v3.js` | 1,798 B | 2,842 | `micro-law` | 0.3 ms | Pass (0/0) | 12/12 (`vacuoleRatio = 240.74×`) | Eliminated in Stage 1 (`v2` swept `v3` 4/4, 0 flips) |

## Stage 1 — Blind Candidate Selection

### `v2.js` vs `v1.js`
- **Gemini Native-Video MP4 (2 swapped trials, 0 flips):** **`v2` 2/2 clear** (4/4 criteria in both orders). Judges highlighted that `v2` kept a coherently spaced, reactive school parting cleanly around both rays and preserved unclipped amber/cobalt depth, while `v1`'s school collapsed into rim-pinned clumps and its cyan highlights washed out both rays.
- **Claude 1-fps Storyboard Strips (2 swapped trials):** 1–1 slight order split (`s1_t01` chose `v2`, `s1_t02` chose `v1`).

### `v2.js` vs `v3.js`
- **Gemini Native-Video MP4 (2 swapped trials, 0 flips):** **`v2` 2/2 clear** (4/4 criteria in both orders). Judges preferred `v2`'s cohesive hydrodynamic shoal parting cleanly in a bow vacuole and settling around the central vortex over `v3`'s perimeter-fragmenting dash arcs, and preferred `v2`'s lush glossy marbling over `v3`'s busier high-frequency striations.
- **Claude 1-fps Storyboard Strips (2 swapped trials, 0 flips):** **`v2` 2/2 slight**. Both orders noted `v2`'s thicker glossy eddies and clearer central cohesion over `v3`'s busier thin strands.
- **Decision:** Unanimous 4/4 cross-family sweep promotes **`v2.js`** as **`W* = Glaucus`**.

## Stage 2 — Title Bout (`W* = Glaucus v2`, 16 Blind Trials)

| Opponent | Budget / Engine | Gemini Native MP4 (2 swapped trials) | Claude 1-fps Strip (2 swapped trials) | Order Flips | Verdict |
|---|---|---|---:|---:|---|
| `v2-control` (`COUPLING=0`) | 1,799 B / WebGL2 | **`Glaucus` 2/2 clear** | **`Glaucus` 2/2 clear** | 0 | **4/4 CLEAR SWEEP** |
| `Aequorea` (Rung 7) | 1,797 B / WebGL2 | **`Glaucus` 2/2 clear** | `Aequorea` 2/2 slight (`Glaucus` won `visual_poise` 2/2) | 0 | **Gemini clear sweep / cross-family split** |
| `Aurelia` (Rung 5) | 1,355 B / Canvas2D | **`Glaucus` 2/2 clear** | `Aurelia` 2/2 slight (`Glaucus` won `materiality` 2/2) | 0 | **Gemini clear sweep / cross-family split** |
| `Noctiluca v2` (Rung 6) | 2,175 B / Canvas2D | `Noctiluca v2` 2/2 clear | **1–1 slight tie** (`s2_t07` Noctiluca, `s2_t08` `Glaucus`) | 0 | **`BOUNDARY_REACHED` vs lab-study** |

### Why `BOUNDARY_REACHED` vs `Noctiluca v2` Is Honest and Informative
Across 3 honest iterations (`v1 -> v2 -> v3`) without ever relaxing the `1,800 B` micro-law ceiling:
- `Glaucus v2` (`1,799 B`, `0.4 ms`) becomes the **new `micro-law` native-video champion**, defeating both `Aequorea` (2/2 clear) and `Aurelia` (2/2 clear) on native-video Gemini and running **~37× faster** than `Noctiluca v2` (`0.4 ms` vs `~14.9 ms`).
- Against `Noctiluca v2` (`2,175 B` lab-study, `+376 B` extra gzip budget), `Glaucus v2` ties Claude strips 1–1 (`s2_t08` praised `Glaucus v2`'s folding liquid materiality over `Noctiluca`'s vortex blobs) while losing 0–2 on native-video Gemini because `Noctiluca v2`'s extra `376 B` pays for tapered fish bodies, deeper navy negative-space separation, and multi-pod baitball pursuit geometry.
- Rather than gaming or inflating the `1,800 B` ceiling, we archive `Glaucus v2` honestly and submit all three Ladder A matchups (`Glaucus` vs `Noctiluca v2`, `Aequorea`, `Aurelia`) to blind human voting.
