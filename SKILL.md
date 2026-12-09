---
name: tsubuyaki-processing
description: "Autonomously discover and refine original #つぶやきProcessing p5.js animations, inspect motion, and deliver verified executable sketches aiming for 280 characters."
---

# Tsubuyaki Processing

Autonomously discover a small mathematical cause producing a surprising, coherent animation. Given the brief and a bounded exploration budget, choose a representation, inspect rendered behavior, and use the evidence to revise, change direction, or stop. Resolve routine creative choices without requiring the user to select candidates. If no budget is supplied, choose one proportional to the task.

The capability being developed is discovery across fresh briefs. A finished sketch is evidence of that capability; a single attractive result does not establish reliability. For research priorities and evaluation, see the [research roadmap](references/research-roadmap.md).

## Essential constraints

- Use p5.js global mode unless asked otherwise. Final code must execute.
- **North star**: turn compact mathematical laws into beautiful, sustained physics. Measure compression structurally via [`scripts/check-complexity.mjs`](scripts/check-complexity.mjs) across three Form Tiers rather than minifying an unsimplified engine for `maxErr = 0` pixel identity:
  - **`tweet`**: `<= 280` X-weighted chars including `#つぶやきProcessing` (required only when the brief explicitly asks for a standard post).
  - **`micro-law`**: `tokenCount <= 4500`, canonical `gzipBytes <= 1800`, and real-time `drawMsMedian <= 16.6 ms` (true 60 fps at `400×400`) in readable JS.
  - **`lab-study`**: exceeds `micro-law` bounds — an exploratory discovery prototype, not a compressed delivery.
- Explore in readable code. Prefer shared mathematical causes and reusable generators. Recurrence is one possible representation.
- Compress by **mechanism deletion and unification** (fewer fields, passes, and coupled laws), never by pure syntactic JS minification (`isPureMinification: true`). Preserve Grade-1 causal dynamics and pass blinded dual-family `Swap-Pair` non-inferiority over full-horizon motion instead of enforcing `maxErr = 0` pixel equivalence.
- Create original work; do not reconstruct or lightly mutate a published artist's formula.

## Choose the smallest suitable representation

Load only the references needed for the request:

| Need | Guidance |
| --- | --- |
| WebGL2 / GLSL `micro-law` FBOs, shaders, and human-calibrated materiality | [WebGL2 micro-law playbook](references/webgl-micro-law.md) and [Compositional laws](references/compositional-laws.md) |
| Abstract field, sheet, filament or attractor | [Mathematical patterns](references/mathematical-patterns.md) and [style](references/style-guide.md) |
| Form emerging from dynamics, harmonics or residue families | [Math-first generators](references/math-first-generators.md) |
| Named anatomy, attachment hierarchy or local anatomical editing | [Morphology composition](references/morphology-composition.md) |
| Explicit semantic controls | [Control strategies](references/control-strategies.md), [scopes](references/control-scopes.md) and [effects](references/semantic-effects.md) |

For emergent form, think `kernel → latent fields → family operator → deformation → projection`. An animal-like appearance alone does not require a scene graph.

## Build, inspect, and stop when it is good

Build one viable readable sketch. Render full-horizon motion (not only static stills) and inspect silhouette, material, framing, and temporal arc from start to finish. Repair a broken representation before tuning it.

Record the few constraints that define the brief, such as true 2D sampling for a membrane or conservation/feedback for a fluid or stigmergic medium. A beautiful alternative that violates those constraints is a side discovery.

If the sketch meets the brief and is visually strong, proceed to compression. Search is useful when there is an identifiable shortcoming or a worthwhile alternative to explore; it is not a required ceremony.

When searching or selecting between serious candidates:

- retain the incumbent and promote only a valid, brief-adherent challenger that wins across matched full-horizon video;
- prefer blinded pairwise video comparison in both presentation orders (`Swap-Pair`, ideally across independent model families) rather than same-context absolute letter/numeric self-grading;
- use [discovery-search.md](references/discovery-search.md) for route-specific starting points, broadening within the brief when local changes stop helping;
- treat stage schedules as working heuristics, not proven universal optima;
- use novelty and behavioral diversity to select alternatives for inspection, never as an aesthetic score;
- stop when the budget is exhausted or new candidates cease to offer meaningful improvement. Keeping a good incumbent is a valid result; report failure if none meets the brief.

For resumable searches, branching lineages or experiments requiring reproducibility, use [discovery-state.md](references/discovery-state.md) and `scripts/discovery-state.mjs`. Initialize with the CLI so the grammar is pinned correctly. Once using that state, preserve paired causal changes, exact review evidence and historical stage legality. Ordinary sketch iteration does not require an event ledger.

## Compress and verify

After visual selection, load [compression-promotion.md](references/compression-promotion.md).

Name the defining relationships, inventory the prototype's subsystems/passes, and choose a meaningful behavioral horizon before distillation. Keep that horizon and those causal relationships fixed through preflight and exact verification.

Distill by **deleting or unifying mechanisms in readable code** rather than stripping spaces and aliasing variables (`maxErr = 0` pixel-identity compression gates are banned). For each distillation round, verify:

```sh
node scripts/check-complexity.mjs --compare prototype.js distilled.js
node scripts/check-vitality.mjs --strict distilled.mp4
```

Promote only a distilled law that (1) satisfies Grade-1 causal survival (invariants + ablation control), (2) avoids pure syntactic minification (`isPureMinification: false`) and reaches **`micro-law`** bounds (`tokenCount <= 4500`, `gzipBytes <= 1800`, `drawMsMedian <= 16.6 ms`) or **`tweet`** bounds, and (3) ties or beats the uncompressed discovery prototype on blinded full-horizon `Swap-Pair` video judgment. Keep syntactic JS golfing ([Code golf techniques](references/code-golf-techniques.md)) only as an optional final step when exporting a `<= 280`-char `tweet` post:

```sh
node scripts/check-length.mjs post.txt
```

At the 280-character target, `CODE//#つぶやきProcessing` leaves 259 X-weighted characters for code. Execute and render the exact sketch over the chosen horizon and confirm each named cause survives. [Preservation contract](references/preservation-contract.md)

Use diagnostics only for claims they can test:

| Claim | Tool |
| --- | --- |
| Hardware WebGL2 / Canvas2D 720-frame MP4, keyframes, and draw timing | `scripts/render-p5-webgl.mjs` |
| Compositional compatibility, gzip/ms budget pruning, and mutation impact | `scripts/check-composition.mjs` |
| Structural complexity, Form Tier, and minification detection | `scripts/check-complexity.mjs` |
| Temporal vitality, stalling, looping, and white-noise collapse | `scripts/check-vitality.mjs` |
| Density and framing | `scripts/check-visual.mjs` |
| Repeated-family latent semantics | `scripts/check-family-math.mjs` |
| Rendered control scope | `scripts/check-control-scope.mjs` |
| Declared visible control effect | `scripts/check-control-effect.mjs` |
| Compound morphology survival | `scripts/check-morphology-survival.mjs` |
| Recorded search integrity, when used | `node scripts/discovery-state.mjs validate STATE` |

Diagnostics are Layer-1 vetoes that reveal failures (blank collapse, early freeze, white noise, broken scopes); they never establish artistic quality. Low occupancy can be appropriate for filaments, and chaotic kernel changes need not remain local.

## Deliver

Provide the concept, readable p5.js, the complete executable sketch with its hashtag, both length counts, the runtime, the temporal horizon, and what survived compression. Include useful variation controls when relevant.

Explain consequential observation-led decisions when they help assess the discovery process. Distinguish the readable artistic winner from the deployment candidate if they differ. Report failed attempts and any human intervention when evaluating autonomy; an honest failure is still an unsuccessful discovery. Label model aesthetic judgments as provisional (noting whether they came from single-author review or a blinded `Swap-Pair` video jury) and report anything not actually verified.
