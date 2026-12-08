# Compositional Physical Laws (`check-composition.mjs`)

Inspired by **FormalGen** (Marom & Buehler 2026, [`arXiv:2611.41809v1`](https://arxiv.org/abs/2611.41809v1)), this workflow adapts typed mechanism composition, pre-render domain/budget pruning, and mutation-impact tracing into a zero-dependency Node layer for discovering `micro-law` (`<= 1,800 B` gzip, `<= 16.6 ms`/frame) sketches.

## What We Stole — and What We Skipped

| FormalGen Concept | Adaptation in `tsubuyaki-processing` | Deliberately Omitted |
| --- | --- | --- |
| **Typed objects** (interfaces & admissible domains) | [`mechanism-catalog.json`](./mechanism-catalog.json) `objects` (`KirchhoffVortexState`, `KirchhoffVelocityField`, `PeriodicSpectralField`, `SwimmerPoses`, `ScalarContinuum400/200`, `BodyOverlay`, `RenderBufferConfig`, `FrameStream400`) with `basin`, `resolution`, and `backend` (`webgl2` vs `canvas2d`) constraints | Full category-theoretic functor proofs |
| **Morphisms** (reusable physical laws) | Verified mechanisms across Rungs 0–7 plus Rung 8 candidates (`gzipBytesEst`, `drawMsEst`, `requiredInvariants`, `ablationSwitches`, `failureModes`) | Lean 4 theorem prover (`lean` cannot judge perceived life, flexing grace, or negative-space poise) |
| **Mutation operators** (`substitute`, `add`, `delete`) | `mutateComposition()` reports byte/ms deltas, resolved/introduced failure modes, broken interfaces, and `invariantsNeedingReverification` | Evolutionary LLM code synthesis inside Lean |
| **Pre-simulation pruning** (`97%` in FormalGen) | `discoverMicroLawChains()` screens role combinations across domain, gzip/ms budget, empirical failure modes, and champion quality gates before coding or rendering (`99.97%` pruned on the Rung 8 search) | Heavy FEM or autonomous sidecar orchestration |

## CLI Usage

```sh
# Audit a named preset against domain, budget, runtime, and empirical failure modes
node scripts/check-composition.mjs --preset aequorea_v2

# Preview what a mechanism swap costs before writing shader/JS code
node scripts/check-composition.mjs --preset aequorea_v2 \
  --mutate substitute \
  --target webgl_rigid_teardrop_sdf \
  --with webgl_flexing_winged_or_medusa_sdf

# Verify the Rung 8 blueprint under strict constraints (exits non-zero on failure)
node scripts/check-composition.mjs --preset rung8_candidate --strict

# Search and prune incompatible/over-budget Rung 8 micro-law chains
node scripts/check-composition.mjs --discover --tier micro-law
```

## Surfaced Rung 8 Blueprint (`1,780 B` gzip, `0.18 ms`/frame)

Running `--discover --tier micro-law` evaluates **`3,200`** combinations (`driver × medium × advection × display × body × shell`), prunes **`3,199` (`99.97%`)** — `3,130` domain/interface mismatches (such as `torus_128` vs `disk(R=182)`, `canvas2d` vs `webgl2` backend splices, and passive vortices lacking `SwimmerPoses`), `55` budget/runtime overflows, `13` fatal failure modes, and `1` warning — leaving **1 strict `micro-law` champion candidate**:

1. `kirchhoff_pulsing_pair_compact` (`460 B`, `0.05 ms`) — unified potential steering + pair repulsion (`COUPLING`, `INTER_WAKE`)
2. `kirchhoff_basin_medium` (`140 B`, `0.01 ms`) — circular basin (`R = 182 px`) with exact circle-theorem image vortices (`max |∇·u| < 1e-11`, `max |u·n| < 1e-14`)
3. `webgl_refmap_compact_advection` (`340 B`, `0.03 ms`) — `400×400` GPU RK2 Lagrangian Reference-Map advection + shear luminescence
4. `webgl_damped_obsidian_ftle_display` (`230 B`, `0.02 ms`) — bounded FTLE ridge mapping preserving deep dark negative space
5. `webgl_flexing_winged_or_medusa_sdf` (`420 B`, `0.06 ms`) — articulated flexing body/wing/tentacle SDF in curvilinear frame (`articulatedSilhouette`)
6. `shell_webgl_p5_scaffolding` (`190 B`, `0.01 ms`) — WebGL2 `FLOAT`/`HALF_FLOAT` FBO ping-pong loop (`60 fps`)

All code verification still flows through the real downstream gates: [`check-complexity.mjs`](../scripts/check-complexity.mjs), [`check-vitality.mjs`](../scripts/check-vitality.mjs), physical invariant checks, native-video Gemini `Swap-Pair`, and blind human face-offs.

## Empirical Calibration from Rung 8 ([`Mobula`](../experiments/compositional-webgl-v1/README.md))

Executing `rung8_candidate` end-to-end in [`experiments/compositional-webgl-v1/`](../experiments/compositional-webgl-v1/README.md) tested the catalog's real-world accuracy:
- **Engineering predictions succeeded tightly:** Predicted **`1,780 B`** gzip vs **`1,789 B`** actual (`+9 B` / `0.51%` error), caught `v1.js`'s naive-swap overshoot (`2,091 B` vs `2,000 B` predicted), predicted `0.18 ms` vs `0.1 ms` actual GPU draw, and swept Rung 7 `Aequorea` **`4/4`** across AI judges (`0` order flips in `20` trials).
- **Blind human ballot ([`human-faceoff-ballot.json`](../experiments/compositional-webgl-v1/human-faceoff-ballot.json)) revealed an essential guardrail:** `Mobula` became the **first WebGL `micro-law` (`1,789 B`, `0.1 ms`) to beat [`Aurelia`](../experiments/shared-wake-v1/README.md) (`20.9 kB`, `35 ms`) blindly (`M01`)**, while the human preferred **`Aequorea` over `Mobula` (`M02`)** and **`Noctiluca v2` over `Mobula` (`M03`)**. Lesson: treat `mechanism-catalog.json` as an exact **engineering/domain/budget** compiler, and ground aesthetic failure modes in **blind human ballots** rather than AI judge critiques alone (to avoid optimizing into AI monochrome dark-glow bias).
