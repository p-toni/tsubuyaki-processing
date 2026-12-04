# Video Judge Qualification Protocol (`video-judge-qualification-v1`)

## Decision this experiment can change

Can a strictly blinded, video-native pairwise judge (`Swap-Pair` both-order protocol over full 12-second 400×400 MP4 clips) replace ad-hoc static-still self-grading as **Layer 2** of our evaluation stack — paired with [`scripts/check-vitality.mjs`](../../scripts/check-vitality.mjs) as Layer 1 — before we hill-climb any new mathematical physics brief?

Historical negative evidence in this repository established that generic static-frame visual judges (`semantic-judge` 29.2%, `morphology-context-judge` 50.0%, `resnet18` 40% on `#114`) and uncalibrated panel rules (`compressibility-forecast-retrospective-v1`, where an always-equal panel qualified with zero known-answer accuracy) are unreliable artistic authorities. Literature from 1946–2026 (`CodingVBench`, `Swap-Pair`, `Jury Duty`, Panickssery et al. NeurIPS 2024) identifies four root causes:

1. Judging 4 static frames instead of temporal video streams misses kinetic life, damping, stalling, and looping.
2. Absolute 1–5 or A–C scoring suffers from severe positivity floor and scale drift.
3. Single-order pairwise comparison suffers from position bias (`clip_1` vs `clip_2`).
4. Same-family self-judging suffers from self-preference bias; cross-family consensus (`Gemini + Claude`) mitigates correlated errors.

## Protocol design

### Blinding and anti-leakage hygiene

- Every trial presents **only two anonymized 12-second H.264 MP4 files** (`clip_1.mp4`, `clip_2.mp4`) inside an opaque randomized folder (`blind/t01` .. `blind/t42`).
- Each trial runs in a **fresh, isolated read-only subagent thread** with no shell, no write tools, and strict instructions never to read source code, READMEs, or filenames outside the two given MP4s.
- Each pair `(X, Y)` is judged **twice in opposite orders** (`_fwd`: `clip_1 = X, clip_2 = Y`; `_rev`: `clip_1 = Y, clip_2 = X`) in independent threads.

### Pairwise rubric (4 equal axes, zero numeric scores)

1. **`felt_physics`** — Visceral physical causality and emergent coherence vs uncoordinated scatter, severed structure, or rigid mechanical motion.
2. **`temporal_arc`** — 12-second aliveness and development from `00:00` to `00:11` without dying out early, stalling statically, or degenerating into noise.
3. **`materiality`** — Tactile and optical craft (ink, silk, membrane, bioluminescence) vs bare primitives, harsh clutter, or murky residue.
4. **`visual_poise`** — Framing, balance, kinematic smoothness, and freedom from distracting artifacts (striping, corner clumping, abrupt pops, harsh box borders).

Judges must output `"winner": "tie"` and `"confidence": "tie"` when two clips are mirror reflections, rotations, or genuinely indistinguishable.

### `Swap-Pair` aggregation rule

Map each trial back to canonical `{X, Y, tie}`:

- Both orders agree on `X` (or both on `Y`) → `consistent_win` (`X` or `Y`).
- Both orders output `tie` → `consistent_tie` (`tie`).
- One order outputs `tie` and the other outputs `X`/`Y` → `partial_flip` (resolved conservatively to `tie`).
- Forward picks `X` and reverse picks `Y` (or vice versa) → `hard_order_flip` (resolved to `tie` and penalized as pure position bias).

### Benchmark population (21 pairs = 42 blind trials)

- **Set A (`A01–A06`, 6 pairs — Causal Ablation)**: Each published study paired against its own verified causal-ablation control (Spiracle vs offset control, Mantle vs midpoint pin, Calyx vs linearized control, Chorus vs `K=0`, Agar vs vertical-cut stripes, Shoal vs zero-interaction control). Ground truth is the intact physical system.
- **Set B (`B01–B03`, 3 pairs — Symmetry Invariance)**: Identical clip paired against a lossless `hflip` or `rot90` transform (`chorus_pub`, `agar_c1_dark`, `shoal_pub`). Ground truth is `"tie"` (testing both order immunity and the ability to abstain cleanly without hallucinating differences).
- **Set C (`C01–C12`, 12 pairs — Prospective Human Calibration)**:
  - `C01–C04`: Materiality vs 280-character tradeoffs (Agar 358 vs 280, Shoal 280 vs 1133, Calyx 708 vs 527, Chorus 280 vs 307).
  - `C05–C08`: Readable `v1` vs `v2` observation-led revisions (Mantle, Agar, Shoal, Chorus).
  - `C09–C12`: Cross-study archive comparisons (Spiracle vs Chorus, Mantle vs Calyx, Thirst vs Calyx, Agar-dark vs Shoal-sumi).
  - Model predictions on Set C are **sealed with a SHA-256 hash before any human ratings are collected**.

## Preregistered qualification gates

A model family qualifies as a reliable Layer-2 jury member **only if all three automated gates pass**:

1. **Causal Ablation Gate (Set A)**: `>= 5 / 6` (`>= 83.3%`) both-order consistent correct, with **0 hard order flips** on Set A.
2. **Symmetry Invariance Gate (Set B)**: **0 / 3** both-order consistent false wins, and `>= 2 / 3` explicit both-order ties.
3. **Order-Swap Stability Gate (All 21 pairs)**: hard order-flip rate `< 15%` (`<= 3 / 21`).

Prospective human calibration (Set C) is evaluated after unsealing against the human ballot using [`score-swap-pair.mjs`](score-swap-pair.mjs). For cross-family deployment (`Gemini + Claude`), a candidate promotion requires both families to qualify independently and agree (non-conflicting consensus) on the pairwise comparison.
