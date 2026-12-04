# Video Judge Qualification (`video-judge-qualification-v1`)

## Summary

Before hill-climbing any new mathematical physics brief under our clarified goal — **turning compact math into beautiful, sustained physical motion (with 280 characters as an elegance benchmark, not a hard truncation cap)** — we qualified a two-layer evaluation stack on archived 12-second MP4 animations:

- **Layer 1 (deterministic vitality & structure veto)**: [`scripts/check-vitality.mjs`](../../scripts/check-vitality.mjs) — measures early/mid/late temporal L1 motion, second-half novelty, and multi-scale spatial variance retention (`4×` downsampled vs `1×`) to veto dead freezes, tight plateaus, and white-noise collapse without acting as an aesthetic score.
- **Layer 2 (strictly blinded `Swap-Pair` video jury)**: fresh, isolated read-only subagent threads watching two anonymized 12-second 400×400 MP4 clips (`clip_1.mp4`, `clip_2.mp4`) in both presentation orders (`_fwd` and `_rev`) inside randomized opaque trial directories (`t01`–`t42`), scoring pairwise along four equal axes (`felt_physics`, `temporal_arc`, `materiality`, `visual_poise`) with explicit tie discipline and zero numeric 1–5 scores.

Full frozen design and preregistered gates live in [`protocol.md`](protocol.md).

## Dual-Family Qualification Results (`Gemini` + `Claude`, 84 Blind Trials)

Scored via `node experiments/video-judge-qualification-v1/score-swap-pair.mjs` across [`pairs-manifest.json`](pairs-manifest.json), [`results-gemini.json`](results-gemini.json) (native 12 s MP4 video via `view_file`), and [`results-claude.json`](results-claude.json) (built-in `claude-sonnet-5-5-medium` via deterministic 12-frame 1 fps `00:00`–`00:11` timestamped JPEG contact strips after a direct MP4 probe confirmed `video/mp4` is unsupported by Claude's `view_file`):

| Gate / Metric | Preregistered Threshold | Built-in Gemini (MP4) | Built-in Claude (`claude-sonnet-5-5-medium`, 1 fps strips) | Status |
| --- | --- | --- | --- | --- |
| **Set A — Causal Ablation** (6 pairs, 12 trials) | `>= 5 / 6` both-order correct, `0` hard flips | **`6 / 6` (100.0%)**, `0` flips | **`6 / 6` (100.0%)**, `0` flips | **PASS / PASS** |
| **Set B — Symmetry Invariance** (3 pairs, 6 trials) | `0 / 3` false consistent wins, `>= 2 / 3` ties | **`3 / 3` (100.0%)** ties, `0` false wins | **`3 / 3` (100.0%)** ties, `0` false wins | **PASS / PASS** |
| **Order-Swap Stability** (all 21 pairs, 42 trials) | `< 15%` hard order flips (`<= 3 / 21`) | **`21 / 21` (100.0%)** consistent, **`0` flips (0.0%)** | **`19 / 21` (90.5%)** consistent, **`2` flips (9.5%)** | **PASS / PASS** |
| **Raw Position Balance** (42 individual trials) | Diagnostic (`clip_1` vs `clip_2`) | `clip_1 = 18`, `clip_2 = 18`, `tie = 6` (`0.0%` skew) | `clip_1 = 16`, `clip_2 = 20`, `tie = 6` (mild `clip_2` recency skew on Set C) | Clean |
| **Automated Qualification** | All 3 automated gates pass | **QUALIFIED** | **QUALIFIED** | **BOTH QUALIFIED** |

**Cross-Family Consensus (`Gemini + Claude`, 21 pairs):**
- **Objective Ground-Truth Agreement (Set A + Set B)**: **`9 / 9` (100.0%)** — both families independently recovered all 6 causal ablations and abstained cleanly on all 3 spatial symmetries.
- **Overall Exact Agreement (All 21 pairs)**: **`76.2%` (`16 / 21`)** — `13` decisive agreements (`6` Set A + `7` Set C), `3` consensus ties (`3` Set B), `3` genuine inter-family aesthetic conflicts (all on Set C), and `2` split/uncertain pairs (Claude's 2 Set C hard order flips, resolved conservatively to `tie` by `Swap-Pair`).

Contrast this against the repository's prior static-frame visual judges (`semantic-judge` 29.2%, `morphology-context-judge` 50.0%, `resnet18` 40.0% on `#114`) and uncalibrated always-equal panel (`compressibility-forecast-retrospective-v1`, 0% known-answer accuracy): evaluating full 12-second temporal progressions (`00:00`–`00:11`) in strictly blinded bidirectional `Swap-Pair` trials qualified both model families independently and eliminated single-order position hallucinations.

## Set A — Causal Ablation Benchmark (Unblinded, Objective Ground Truth)

Each archived study is paired against its own verified causal-ablation control. Both `_fwd` (`clip_1 = X, clip_2 = Y`) and `_rev` (`clip_1 = Y, clip_2 = X`) ran in independent isolated threads on both families.

| Pair | Comparison (`X` vs `Y`) | Ground Truth | Gemini Swap-Pair (`fwd / rev`) | Claude Swap-Pair (`fwd / rev`) | 2-Family Jury | Layer-1 Vitality Contrast (`vitality-metrics.json`) |
| --- | --- | --- | --- | --- | --- | --- |
| `A01` | Spiracle intact (`X`) vs offset control (`Y`) | `X` | **`X` (clear)** (`clip_1` / `clip_2`) | **`X` (clear)** (`clip_1` / `clip_2`) | **`X` consensus** | Both lively (`overallL1` 0.042 vs 0.049); intact lifts `varRet4x` (0.437 vs 0.362) |
| `A02` | Mantle midpoint-pin control (`X`) vs intact wave (`Y`) | `Y` | **`Y` (clear)** (`clip_2` / `clip_1`) | **`Y` (slight)** (`clip_2` / `clip_1`) | **`Y` consensus** | Layer-1 flags `mantle_ctrl` (`nov2` 0.00161 vs 0.00247); both families spot mid-span crease at `00:03` |
| `A03` | Calyx nonlinear unfurl (`X`) vs linearized control (`Y`) | `X` | **`X` (clear)** (`clip_1` / `clip_2`) | **`X` (clear)** (`clip_1` / `clip_2`) | **`X` consensus** | Layer-1 flags `calyx_ctrl_linear` (`late/pk` 0.126 vs 0.689, `nov2` 0.00045 vs 0.01012) |
| `A04` | Chorus `K=0` control (`X`) vs intact ribbon (`Y`) | `Y` | **`Y` (clear)** (`clip_2` / `clip_1`) | **`Y` (clear)** (`clip_2` / `clip_1`) | **`Y` consensus** | Both high-motion (`overallL1` 0.123 vs 0.116); intact lifts `varRet4x` (0.683 vs 0.583) |
| `A05` | Agar 2D spirals (`X`) vs vertical-cut stripes (`Y`) | `X` | **`X` (clear)** (`clip_1` / `clip_2`) | **`X` (slight)** (`clip_1` / `clip_2`) | **`X` consensus** | Intact sustains 3.8× higher second-half novelty (`nov2` 0.02097 vs 0.00554) |
| `A06` | Shoal zero-interaction control (`X`) vs intact flock (`Y`) | `Y` | **`Y` (clear)** (`clip_2` / `clip_1`) | **`Y` (clear)** (`clip_2` / `clip_1`) | **`Y` consensus** | Intact lifts `varRet4x` (0.568 vs 0.349); **both** families independently flag Shoal 280's corner clumping as `visual_poise: tie` |

Notice the division of labor between Layer 1 and Layer 2: Layer 1 deterministically catches collapsed/frozen controls (`A02`, `A03`) and flags subtle structural drops (`A01`, `A04`, `A05`, `A06`), while Layer 2 resolves genuine physical self-organization across both model families even when an uncoupled control stays equally busy (`A01`, `A04`).

## Set B — Symmetry Invariance Benchmark (Unblinded, Objective Ground Truth = `tie`)

Each clip is paired against its own lossless horizontal reflection (`hflip`) or 90° rotation (`rot90`).

| Pair | Comparison (`X` vs `Y`) | Ground Truth | Gemini (`fwd / rev`) | Claude (`fwd / rev`) | 2-Family Jury | Layer-1 `overallL1` / `varRet4x` (`X` vs `Y`) |
| --- | --- | --- | --- | --- | --- | --- |
| `B01` | Chorus (`X`) vs `hflip` (`Y`) | `tie` | `tie` / `tie` | `tie` / `tie` | **`tie` consensus** | `0.1165 / 0.683` vs `0.1159 / 0.689` |
| `B02` | Agar dark (`X`) vs `rot90` (`Y`) | `tie` | `tie` / `tie` | `tie` / `tie` | **`tie` consensus** | `0.0344 / 0.793` vs `0.0345 / 0.799` |
| `B03` | Shoal (`X`) vs `hflip` (`Y`) | `tie` | `tie` / `tie` | `tie` / `tie` | **`tie` consensus** | `0.0483 / 0.568` vs `0.0486 / 0.571` |

Across all 12 blind symmetry trials (6 Gemini + 6 Claude), every independent thread recognized the exact mirror reflection or 90° rotation across timestamps `00:00`–`00:11` and abstained cleanly as `"tie"`.

## Set C — Sealed Prospective Human Calibration Commitment (`C01–C12`)

To keep human calibration strictly blind, **individual Set C predictions for both families are intentionally omitted from this README** until a human ballot is scored.

- **Set C Order-Swap Stability (Gemini)**: **`12 / 12` consistent wins** (`0` hard flips).
- **Set C Order-Swap Stability (Claude)**: **`10 / 12` consistent wins**, **`2 / 12` hard order flips** (resolved conservatively to `tie`).
- **Set C Cross-Family Status Breakdown (blind)**: `7` decisive agreements, `3` inter-family conflicts, `2` split/uncertain.
- **Sealed Gemini Digest** ([`sealed-set-c-gemini.json.sha256`](sealed-set-c-gemini.json.sha256)):
  ```text
  bd7db8012b56731c7ed60abefd51fdb750426efdad4d2632b56a11def2680265  sealed-set-c-gemini.json
  ```
- **Sealed Claude Digest** ([`sealed-set-c-claude.json.sha256`](sealed-set-c-claude.json.sha256)):
  ```text
  a7f5831c8e00d16cac0aeeeb28a37f4ca37b0c978a728e31151bf53516ffd9c6  sealed-set-c-claude.json
  ```

## Modern Championship Ladder Cross-Family Audit (`modern-ladder-claude.json`)

To audit our modern post-qualification studies (Opalia, Pelagia, Physarum, Suminagashi) across both model families, we ran 10 strictly blinded Claude `Swap-Pair` trials (5 pairs × `_fwd`/`_rev`, 1 fps timestamped strips) and compared them against Gemini's published verdicts in [`modern-ladder-claude.json`](modern-ladder-claude.json):

| Pair | Comparison (`X` vs `Y`) | Gemini Verdict | Claude Verdict (`fwd / rev`) | 2-Family Jury |
| --- | --- | --- | --- | --- |
| `M01` | Opalia intact (`X`) vs severed-affinity control (`Y`) | **`opalia`** (clear) | **`opalia`** (clear: `clip_1` / `clip_2`) | **`opalia` consensus** |
| `M02` | Opalia (`X`) vs Pelagia (`Y`) | **`opalia`** (slight) | `hard_order_flip` → `tie` (`clip_2` / `clip_2`) | `split_or_uncertain` (`tie`) |
| `M03` | Opalia (`X`) vs Physarum (`Y`) | **`opalia`** (slight) | `hard_order_flip` → `tie` (`clip_2` / `clip_2`) | `split_or_uncertain` (`tie`) |
| `M04` | Physarum (`X`) vs Pelagia (`Y`) | `hard_order_flip` → `tie` | **`pelagia`** (slight: `clip_2` / `clip_1`) | `split_or_uncertain` (`tie`) |
| `M05` | Opalia (`X`) vs Suminagashi (`Y`) | **`suminagashi`** (clear) | `hard_order_flip` → `tie` (`clip_2` / `clip_2`) | `split_or_uncertain` (`tie`) |

**Key empirical finding**: Claude achieved **`7 / 7` (100%)** consistent accuracy with `0` order flips across every causal-ablation pair (`A01–A06` + `M01`) and `3 / 3` on symmetries (`B01–B03`), and consistently favored `Pelagia` over `Physarum` (`M04`, penalizing Physarum's late-frame saturation at `00:08–00:11`). However, on the 3 near-peer modern matchups involving `Opalia` (`M02`, `M03`, `M05`), Claude showed a `clip_2` recency skew (`clip_1 = 2`, `clip_2 = 8` across the 10 modern trials) that produced 3 hard order flips—confirming why bidirectional `Swap-Pair` is essential to prevent single-order hallucinations and why cross-family consensus yields `0` decisive conflicts on the modern ladder.

## Cross-Family Jury Status & Next Steps

1. **Built-in Gemini half**: **COMPLETE & QUALIFIED** (42/42 blind MP4 trials in [`results-gemini.json`](results-gemini.json)).
2. **Built-in Claude half**: **COMPLETE & QUALIFIED** (42/42 blind 1 fps contact-strip trials in [`results-claude.json`](results-claude.json) + 10/10 modern-ladder trials in [`modern-ladder-claude.json`](modern-ladder-claude.json)).
3. **Human calibration anchor (Set C)**: Once a human ballot JSON (`{ "ratings": { "C01": "X"|"Y"|"tie", ... } }`) is submitted, verify both sealed commitments and measure prospective alignment via:
   ```sh
   (cd experiments/video-judge-qualification-v1 && sha256sum -c sealed-set-c-gemini.json.sha256 sealed-set-c-claude.json.sha256)
   node experiments/video-judge-qualification-v1/score-swap-pair.mjs \
     --manifest experiments/video-judge-qualification-v1/pairs-manifest.json \
     --verdicts experiments/video-judge-qualification-v1/results-gemini.json \
     --second experiments/video-judge-qualification-v1/results-claude.json \
     --human path/to/human-calibration-ballot-setC.json
   ```

## Files and Reproduction Checks

- [`protocol.md`](protocol.md) — frozen protocol, rubric, and qualification gates
- [`pairs-manifest.json`](pairs-manifest.json) — 21 benchmark pairs with exact MP4 SHA-256 hashes
- [`vitality-metrics.json`](vitality-metrics.json) — Layer-1 `check-vitality.mjs` diagnostics across all 28 unique benchmark clips
- [`results-gemini.json`](results-gemini.json) — full 42-trial raw blinded Gemini MP4 verdict log
- [`results-claude.json`](results-claude.json) — full 42-trial raw blinded Claude (`claude-sonnet-5-5-medium`, 1 fps contact strips) verdict log
- [`sealed-set-c-gemini.json`](sealed-set-c-gemini.json) & [`sealed-set-c-gemini.json.sha256`](sealed-set-c-gemini.json.sha256) — sealed Gemini Set C predictions and pre-commitment digest
- [`sealed-set-c-claude.json`](sealed-set-c-claude.json) & [`sealed-set-c-claude.json.sha256`](sealed-set-c-claude.json.sha256) — sealed Claude Set C predictions and pre-commitment digest
- [`modern-ladder-claude.json`](modern-ladder-claude.json) — 10-trial blinded Claude modern championship ladder audit and Gemini cross-family comparison
- [`score-swap-pair.mjs`](score-swap-pair.mjs) & [`test-score-swap-pair.mjs`](test-score-swap-pair.mjs) — reproducible Swap-Pair + cross-family + human-alignment scorer and unit tests

```sh
node --test scripts/test-vitality.mjs
node --test experiments/video-judge-qualification-v1/test-score-swap-pair.mjs
(cd experiments/video-judge-qualification-v1 && sha256sum -c sealed-set-c-gemini.json.sha256 sealed-set-c-claude.json.sha256)
node experiments/video-judge-qualification-v1/score-swap-pair.mjs \
  --manifest experiments/video-judge-qualification-v1/pairs-manifest.json \
  --verdicts experiments/video-judge-qualification-v1/results-gemini.json \
  --second experiments/video-judge-qualification-v1/results-claude.json
```
