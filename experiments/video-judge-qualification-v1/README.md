# Video Judge Qualification (`video-judge-qualification-v1`)

## Summary

Before hill-climbing any new mathematical physics brief under our clarified goal — **turning compact math into beautiful, sustained physical motion (with 280 characters as an elegance benchmark, not a hard truncation cap)** — we qualified a two-layer evaluation stack on archived 12-second MP4 animations:

- **Layer 1 (deterministic vitality & structure veto)**: [`scripts/check-vitality.mjs`](../../scripts/check-vitality.mjs) — measures early/mid/late temporal L1 motion, second-half novelty, and multi-scale spatial variance retention (`4×` downsampled vs `1×`) to veto dead freezes, tight plateaus, and white-noise collapse without acting as an aesthetic score.
- **Layer 2 (strictly blinded `Swap-Pair` video jury)**: fresh, isolated read-only subagent threads watching two anonymized 12-second 400×400 MP4 clips (`clip_1.mp4`, `clip_2.mp4`) in both presentation orders (`_fwd` and `_rev`) inside randomized opaque trial directories (`t01`–`t42`), scoring pairwise along four equal axes (`felt_physics`, `temporal_arc`, `materiality`, `visual_poise`) with explicit tie discipline and zero numeric 1–5 scores.

Full frozen design and preregistered gates live in [`protocol.md`](protocol.md).

## Built-in Gemini Qualification Results (42 / 42 Blind Trials)

Scored via `node experiments/video-judge-qualification-v1/score-swap-pair.mjs` on [`results-gemini.json`](results-gemini.json) and [`pairs-manifest.json`](pairs-manifest.json):

| Gate / Metric | Preregistered Threshold | Built-in Gemini Result | Status |
| --- | --- | --- | --- |
| **Set A — Causal Ablation** (6 pairs, 12 trials) | `>= 5 / 6` both-order correct, `0` hard flips | **`6 / 6` (100.0%)** both-order correct, `0` flips | **PASS** |
| **Set B — Symmetry Invariance** (3 pairs, 6 trials) | `0 / 3` false consistent wins, `>= 2 / 3` ties | **`3 / 3` (100.0%)** exact both-order ties, `0` false wins | **PASS** |
| **Order-Swap Stability** (all 21 pairs, 42 trials) | `< 15%` hard order flips (`<= 3 / 21`) | **`21 / 21` (100.0%)** consistent, **`0 / 21` (0.0%)** flips | **PASS** |
| **Raw Position Balance** (42 individual trials) | Diagnostic (balanced `clip_1` vs `clip_2`) | `clip_1 = 18`, `clip_2 = 18`, `tie = 6` (**0.0% skew**) | Clean |
| **Single-Family Automated Qualification** | All 3 automated gates pass | **QUALIFIED** (awaiting Claude half + human Set C anchor) | **QUALIFIED** |

Contrast this against the repository's prior static-frame visual judges (`semantic-judge` 29.2%, `morphology-context-judge` 50.0%, `resnet18` 40.0% on `#114`) and uncalibrated always-equal panel (`compressibility-forecast-retrospective-v1`, 0% known-answer accuracy): evaluating full 12-second temporal video in blinded bidirectional `Swap-Pair` trials eliminated position bias completely and detected every causal ablation and spatial symmetry.

## Set A — Causal Ablation Benchmark (Unblinded, Objective Ground Truth)

Each archived study is paired against its own verified causal-ablation control. Both `_fwd` (`clip_1 = X, clip_2 = Y`) and `_rev` (`clip_1 = Y, clip_2 = X`) ran in independent isolated threads.

| Pair | Comparison (`X` vs `Y`) | Ground Truth | `_fwd` Raw | `_rev` Raw | Swap-Pair Verdict | Per-Axis Consensus (`phys / arc / mat / poise`) | Layer-1 Vitality Contrast (`vitality-metrics.json`) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `A01` | Spiracle intact (`X`) vs offset control (`Y`) | `X` | `clip_1` (clear) | `clip_2` (clear) | **`X` (clear)** | `X / X / X / X` | Both lively (`overallL1` 0.042 vs 0.049); intact retains higher coarse structure (`varRet4x` 0.437 vs 0.362) |
| `A02` | Mantle midpoint-pin control (`X`) vs intact wave (`Y`) | `Y` | `clip_2` (clear) | `clip_1` (clear) | **`Y` (clear)** | `Y / Y / Y / Y` | Layer-1 flags `mantle_ctrl` (`TIGHT_LOOP_OR_PLATEAU`, `nov2` 0.00161 vs 0.00247); judge spots exact mid-span break at `00:03` |
| `A03` | Calyx nonlinear unfurl (`X`) vs linearized control (`Y`) | `X` | `clip_1` (clear) | `clip_2` (clear) | **`X` (clear)** | `X / X / X / X` | Layer-1 flags `calyx_ctrl_linear` (`TIGHT_LOOP_OR_PLATEAU`, `late/pk` 0.126 vs 0.689, `nov2` 0.00045 vs 0.01012) |
| `A04` | Chorus `K=0` control (`X`) vs intact ribbon (`Y`) | `Y` | `clip_2` (clear) | `clip_1` (clear) | **`Y` (clear)** | `Y / Y / Y / Y` | Both high-motion (`overallL1` 0.123 vs 0.116); intact lifts `varRet4x` (0.683 vs 0.583) and `nov2` (0.0378 vs 0.0317) |
| `A05` | Agar 2D spirals (`X`) vs vertical-cut stripes (`Y`) | `X` | `clip_1` (clear) | `clip_2` (clear) | **`X` (clear)** | `X / X / X / X` | Intact sustains 3.8× higher second-half novelty (`nov2` 0.02097 vs 0.00554) |
| `A06` | Shoal zero-interaction control (`X`) vs intact flock (`Y`) | `Y` | `clip_2` (clear) | `clip_1` (clear) | **`Y` (clear)** | `Y / Y / Y / tie` | Intact lifts `varRet4x` (0.568 vs 0.349); blind judge honestly flags Shoal 280's top-left clumping as `visual_poise: tie` |

Notice the division of labor between Layer 1 and Layer 2: Layer 1 deterministically catches collapsed/frozen controls (`A02`, `A03`) and flags subtle structural drops (`A01`, `A04`, `A05`, `A06`), while Layer 2 resolves genuine physical self-organization even when an uncoupled control stays equally busy (`A01`, `A04`).

## Set B — Symmetry Invariance Benchmark (Unblinded, Objective Ground Truth = `tie`)

Each clip is paired against its own lossless horizontal reflection (`hflip`) or 90° rotation (`rot90`).

| Pair | Comparison (`X` vs `Y`) | Ground Truth | `_fwd` Raw | `_rev` Raw | Swap-Pair Verdict | Layer-1 `overallL1` / `varRet4x` (`X` vs `Y`) |
| --- | --- | --- | --- | --- | --- | --- |
| `B01` | Chorus (`X`) vs `hflip` (`Y`) | `tie` | `tie` | `tie` | **`tie` (consistent)** | `0.1165 / 0.683` vs `0.1159 / 0.689` |
| `B02` | Agar dark (`X`) vs `rot90` (`Y`) | `tie` | `tie` | `tie` | **`tie` (consistent)** | `0.0344 / 0.793` vs `0.0345 / 0.799` |
| `B03` | Shoal (`X`) vs `hflip` (`Y`) | `tie` | `tie` | `tie` | **`tie` (consistent)** | `0.0483 / 0.568` vs `0.0486 / 0.571` |

Across all 6 blind trials, every independent thread recognized the exact mirror reflection or 90° rotation across timestamps `00:00`–`00:11` and abstained cleanly as `"tie"`.

## Set C — Sealed Prospective Human Calibration Commitment (`C01–C12`)

To keep human calibration strictly blind, **individual Set C predictions are intentionally omitted from this README** until a human ballot is scored.

- **Set C Order-Swap Stability (built-in Gemini)**: **`12 / 12` consistent wins** (`0` hard flips, `0` partial flips, `0` inconsistent ties).
- **Sealed Predictions File**: [`sealed-set-c-gemini.json`](sealed-set-c-gemini.json) (do not inspect before rating the ballot if acting as the blind human rater).
- **Pre-Committed SHA-256 Digest** ([`sealed-set-c-gemini.json.sha256`](sealed-set-c-gemini.json.sha256)):
  ```text
  bd7db8012b56731c7ed60abefd51fdb750426efdad4d2632b56a11def2680265  sealed-set-c-gemini.json
  ```

## Cross-Family Jury Status (`Gemini + Claude`) & Next Steps

1. **Built-in Gemini half**: **COMPLETE & QUALIFIED** (42/42 blind trials in [`results-gemini.json`](results-gemini.json)).
2. **Built-in Claude half**: **READY FOR `/swarm`**. Standard subagent invocation uses the parent model family (`inherit`), whereas cross-family model pinning requires an active `/swarm` session. Once `/swarm` is invoked, run the exact same 42 anonymized `Swap-Pair` trials on a built-in Claude model, save them to `results-claude.json`, and score cross-family qualification + consensus via:
   ```sh
   node experiments/video-judge-qualification-v1/score-swap-pair.mjs \
     --manifest experiments/video-judge-qualification-v1/pairs-manifest.json \
     --verdicts experiments/video-judge-qualification-v1/results-gemini.json \
     --second experiments/video-judge-qualification-v1/results-claude.json
   ```
3. **Human calibration anchor (Set C)**: Once a human ballot JSON (`{ "ratings": { "C01": "X"|"Y"|"tie", ... } }`) is submitted, verify the sealed commitment and measure prospective alignment via:
   ```sh
   (cd experiments/video-judge-qualification-v1 && sha256sum -c sealed-set-c-gemini.json.sha256)
   node experiments/video-judge-qualification-v1/score-swap-pair.mjs \
     --manifest experiments/video-judge-qualification-v1/pairs-manifest.json \
     --verdicts experiments/video-judge-qualification-v1/results-gemini.json \
     --human path/to/human-calibration-ballot-setC.json
   ```

## Files and Reproduction Checks

- [`protocol.md`](protocol.md) — frozen protocol, rubric, and qualification gates
- [`pairs-manifest.json`](pairs-manifest.json) — 21 benchmark pairs with exact MP4 SHA-256 hashes
- [`vitality-metrics.json`](vitality-metrics.json) — Layer-1 `check-vitality.mjs` diagnostics across all 28 unique benchmark clips
- [`results-gemini.json`](results-gemini.json) — full 42-trial raw blinded Gemini verdict log
- [`sealed-set-c-gemini.json`](sealed-set-c-gemini.json) & [`sealed-set-c-gemini.json.sha256`](sealed-set-c-gemini.json.sha256) — sealed Set C predictions and pre-commitment digest
- [`score-swap-pair.mjs`](score-swap-pair.mjs) & [`test-score-swap-pair.mjs`](test-score-swap-pair.mjs) — reproducible Swap-Pair + cross-family + human-alignment scorer and unit tests

```sh
node --test scripts/test-vitality.mjs
node --test experiments/video-judge-qualification-v1/test-score-swap-pair.mjs
node experiments/video-judge-qualification-v1/score-swap-pair.mjs
```
