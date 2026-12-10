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

## Next-Ladder Calibration: Rung 9 (`Glaucus`) & Cross-Domain Generalization (Ladder B Worlds 1–3)

After separating engineering/budget constraints from human-verified aesthetics (`calibrationPolicy` in [`mechanism-catalog.json`](./mechanism-catalog.json)) and adding typed non-Kirchhoff domains (`morpho_disk`, `active_disk`, `wave_disk`, verified to block cross-domain splicing in [`scripts/test-composition.mjs`](../scripts/test-composition.mjs)), we tested the methodology on one Ladder A unification fight and three completely non-Kirchhoff physical worlds:

| Preset / World | Domain | Predicted Gzip | Actual Gzip (`micro-law`) | Draw Median | Grade-1 Gate | Blind Dual-Family Result |
| --- | --- | ---: | ---: | ---: | --- | --- |
| [`rung9_candidate` / **Glaucus**](../experiments/rung9-ecology-webgl-v1/README.md) | 3-scale Kirchhoff + warm/cool FTLE + 64 GPU prey | `1,790 B` | **`1,799 B`** (`+0.50%`) | `0.4 ms` | 12/12 (`65.81×` vacuole) | Swept control `4/4` clear; beat `Aequorea` & `Aurelia` `2/2` clear on Gemini MP4; tied `Noctiluca v2` `1–1` Claude / lost `0–2` clear Gemini (`BOUNDARY_REACHED` vs `lab-study`) |
| [`world1_morphogenesis_candidate` / **Lichena**](../experiments/morpho-coral-webgl-v1/README.md) | Anisotropic Gray-Scott coral-lichen morphogenesis | `1,670 B` | **`1,133 B`** | `0.1 ms` | 8/8 (`45.37×` growth, `0` ablated) | Swept control `4/4` clear; `1–1` tie on Claude + `2/2` `materiality` win on Gemini vs `Suminagashi` |
| [`world2_active_matter_candidate` / **Chiralis**](../experiments/chiral-dipolar-webgl-v1/README.md) | 64 bipolar chiral dipoles + 3D ferrofluid relief | `1,710 B` | **`1,762 B`** (`+3.04%`) | `0.1 ms` | 7/7 (`maxForceSum 6.73e-15`, `+0.508` chain) | Honestly killed `v2` (`0–4` vs `Suminagashi`); Retry #1 (`v3`) swept control `4/4` clear & broke unanimous loss vs `Suminagashi` |
| [`world3_wave_caustics_candidate` / **Caustica**](../experiments/wave-caustics-webgl-v1/README.md) | 2D damped wave PDE + 6 pilot-wave walkers + Snell caustics | `1,720 B` | **`1,795 B`** (`+4.36%`) | `0.1 ms` | 9/9 (`C2=0.36`, `decay=0.38`, `534 px` path) | Honestly killed `v2` (`0–4` vs `Suminagashi`); Retry #1 (`v3`) swept control `4/4` clear & tied `Suminagashi` **`1–1`** on Gemini MP4 (`sumi_a` clear win, `2/2` `life`) |

**Key empirical findings:**
1. **Tight pre-render budget accuracy across 4 distinct domains:** Even outside Kirchhoff fluids, `mechanism-catalog.json` predicted `micro-law` gzip budgets within `0.5%–4.4%` (`Glaucus` `+9 B`, `Chiralis` `+52 B`, `Caustica` `+75 B`; `Lichena`'s pure-GPU shader came in `537 B` under estimate at `1,133 B`).
2. **Honest kill-gates work cross-domain:** Two initial `micro-law` builds (`Chiralis v2` rigid hexagonal grids + neon trails; `Caustica v2` fast early churn + clipped crescents) swept their own controls `4/4` yet failed the non-unanimous `Suminagashi` aesthetic bar (`0–4` clear/clear). Killing them honestly and replacing them with higher-craft physical regimes (3D specular advected ferrofluid relief; high-memory Faraday awakening caustics) turned both into verified passing worlds within the `<= 1,800 B` ceiling.
3. **Human-calibrated aesthetics beat AI predictions (`6/6` blind human sweep, [`next-ladder-ballot.json`](../experiments/rung9-ecology-webgl-v1/next-ladder-ballot.json): `OK`):** On the SHA-256-sealed 6-pair blind human ballot (`N01–N06`), **`Glaucus` (`1,799 B`, `0.4 ms`) swept Ladder A `3/3` (`clear`)** — defeating `Noctiluca v2` (`N01`), `Aurelia` (`N05`), and `Aequorea` (`N06`) to become the first `micro-law` to dethrone the `lab-study` champion — while **`Lichena` (`N03`), `Chiralis` (`N04`), and `Caustica` (`N02`) swept `Suminagashi` `3/3` (`clear`)**. Calibrating FormalGen to `M02` (warm/cool dual-tone mineral materiality, 3D specular craft, feathered silhouettes, 3-scale ecology) while using AI judges strictly as causal/kill gates drove a `6/6` human sweep even where AI judges remained conservative (`Gemini 2/5` decisive, `Claude 0/4` decisive on `N01–N06`).

## Ladder C (3D Volumetric & Multi-Physics Hybrids) and Pareto Frontier (Sub-`600 B` & `280`-Char Tweet)

Extending the typed registry with 3D volumetric (`biot_savart_3d`), bidirectional multi-physics (`morpho_wave_hybrid_disk`), and ultra-compact Pareto (`bz_disk`, `vortex_dish_2d`) domains verified four new physical worlds and unsealed them on a SHA-256-sealed blind human face-off ([`ladder-c-pareto-ballot.json`](../experiments/volumetric-vortex-3d-v1/ladder-c-pareto-ballot.json): `OK`, **`3/4` frontier wins**, crowning **`Vortica`**, **`Nacre`**, and **`Kuroshio`**):

| Preset / World | Domain & Tier | Predicted Gzip | Actual Size | Draw Median | Grade-1 Gate | Blind Dual-Family Result |
| --- | --- | ---: | ---: | ---: | --- | --- |
| [`vortica_3d_candidate` / **Vortica**](../experiments/volumetric-vortex-3d-v1/README.md) | 3D leapfrogging Biot-Savart rings + $C^\infty$ glass caustic raymarching (`micro-law`) | `1,790 B` | **`1,791 B`** (`+0.06%`) | `0.2 ms` | 8/8 (`maxDiv3D 7.37e-12`, `0.971%` impulse drift) | Honestly killed `v3`, `v4`; Retry #2 (`v5`) swept control `4/4` clear & broke unanimous loss vs `Suminagashi` (Claude `sumi_b` `slight` + `composition` win; Gemini `dynamics` tie) |
| [`atoll_hybrid_candidate` / **Atoll**](../experiments/reef-caustics-hybrid-v1/README.md) | Two-way Gray-Scott coral morphogenesis × 2D capillary-wave caustics (`micro-law`) | `1,740 B` | **`1,742 B`** (`+0.11%`) | `0.1 ms` | 9/9 (`38.56×` growth, two-way deltas `0.044` & `0.177`) | Swept control `4/4` clear & broke unanimous loss vs `Suminagashi` (Claude `sumi_a` `slight` + **`2/2` `materiality` wins**; Gemini `life` tie) |
| [`nacre_sub600_candidate` / **Nacre**](../experiments/sub600-webgl-pareto-v1/README.md) | Pure-GPU Barkley BZ porcelain spiral waves (`<= 600 B` Pareto `micro-law`) | `599 B` | **`599 B`** (`56%` of `Suminagashi`) | `0.0 ms` | 5/5 (`cfl 0.13`, `spiralCross 41.77`, `0` ablated) | Swept control `4/4` clear & won **`2/2` Claude `materiality`** + Gemini `materiality` tie vs `Suminagashi`; honest **`PARETO_BOUNDARY_REACHED`** on 12s temporal evolution after 3 retries without relaxing `600 B` |
| [`kuroshio_tweet_candidate` / **Kuroshio**](../experiments/tweet-webgl-law-v1/README.md) | Coupled 2D Biot-Savart 160-vortex sumi-e fluid (`tweet`, `<= 280` X-weighted) | `164 B` | **`280` weighted** (`276` raw, `164 B` gzip) | `1.7 ms` | 5/5 (`99.4%` inside, `swirlGain 0.624`, `119.5 px` defl.) | Swept control **`4/4` clear** & swept prior `280`-char champion **`Shoal` `2/2` clear (`8/8` axes)** on native-video Gemini MP4 (`0` flips) |

**Unsealed Blind Human Face-Off (`L01–L04`, `manifestSha256: f95013fd...`, `OK`):**
- **`L02` (`Vortica` vs `Glaucus`):** **`Vortica` (`clear`)** — 3D Biot-Savart glass & caustic raymarching (`1,791 B`, `0.2 ms`) dethroned Rung 9 champion `Glaucus` (`1,799 B`) to become the new overall `micro-law` champion.
- **`L03` (`Nacre` vs `Suminagashi`):** **`Nacre` (`clear`)** — `599 B` pure-GPU Barkley BZ porcelain relief defeated `1,065 B` `Suminagashi` (`56%` of its budget), overturning `0–4` AI overall verdicts while validating Claude's `2/2` `materiality` preference.
- **`L04` (`Kuroshio` vs `Shoal`):** **`Kuroshio` (`clear`)** — `280`-weighted-char (`164 B` gzip) coupled 2D Biot-Savart fluid dethroned `280`-char `Shoal`, matching native-video Gemini (`2/2 clear`).
- **`L01` (`Atoll` vs `Caustica`):** **`Caustica` (`clear`)** — focused single-domain pilot-wave optical caustics (`1,795 B`) held its crown over the denser `Atoll` two-PDE hybrid (`1,742 B`), isolating optical breathing room as a hard composition constraint when merging domains.

## Ladder D — Law vs. Genome (`Unimorph` D1 & `Lagomorph` D2)

Testing the factorization **`Universe = K(Law) × K(Genome)`** directly inside the `<= 1,800 B` `micro-law` boundary produced two verified architectures unsealed on a SHA-256-verified blind human ballot ([`ladder-d-ballot.json`](../experiments/universal-kernel-d1-v1/ladder-d-ballot.json): `OK`, `sha256: 3183eb78...`):

| Preset / World | Domain & Factorization | Actual Size | Draw Median | Grade-1 Gate | Blind Dual-Family & Zero-Hint Semantic Result |
| --- | --- | ---: | ---: | --- | --- |
| [`unimorph_d1_candidate` / **Unimorph**](../experiments/universal-kernel-d1-v1/README.md) | **1 immutable symplectic-unitary WebGL2 kernel** × four `32 B` (`8`-float) symmetry genomes (`quanta`, `spira`, `morpho`, `unda`) | **`1,266 B`** (`micro-law`, `0` code edits) | `0.1 ms` | 7/7 (`quanta 0.048%` norm drift, `spira 233.5` cross / `0.961` macro retention, `morpho` Turing `3.14×`, `unda 0.852` decay, `ctrl 0`) | **`16/16` clear (`4/4` per universe, `0` flips)** vs control; **unsealed blind human sweep `4/4` vs `Suminagashi`** (`quanta`, `spira`, `unda` clear; `morpho` slight) |
| [`lagomorph_d2_candidate` / **Lagomorph**](../experiments/evolved-genome-d2-v1/README.md) | **1 immutable 3D raymarched Newtonian soft-body engine (`0` species anatomy)** × offline-evolved byte genomes (`G48` `48 B` open hopper vs `G96` `96 B` Evo-Devo lagomorph) | **`1,772 B`** (`micro-law`, `0` rabbit code) | `0.1 ms` | 7/7 (`FRICTION = 0` exact `0.000000 px` horizontal drift; `G48` `528.7 px` / `43` hops; `G96` `925.5 px` / `19` hops / `+28.8 px` lift / `0.885` IoU; `IMPULSE = 0` `0` hops & `LATE_FREEZE`) | **`4/4` clear** vs `IMPULSE = 0`; zero-hint AI naming `G96` → `"Hopping rabbit"` / `"Hopping bunny"`, **yet blind human labeled both `G48` and `G96` `"something moving"`** (`HUMAN_SEMANTIC_BOUNDARY_NOT_REACHED_AT_96B`) and **`Vortica` retained the crown (`D03`, `clear`)** |

## Ladder E — Volumetric 3D Universality (`Omnis3D` E1) & Bilateral Multi-Material Semantics (`Bilateria` E2)

Directly addressing both Ladder D empirical frontiers inside `<= 1,800 B` `micro-law`, unsealed on a SHA-256-verified blind human ballot ([`ladder-e-ballot.json`](../experiments/universal-3d-kernel-e1-v1/ladder-e-ballot.json): `OK`, `sha256: 31cdbad0...`):

| Preset / World | Domain & Factorization | Actual Size | Draw Median | Grade-1 Gate | Blind Dual-Family & Unsealed Human Result |
| --- | --- | ---: | ---: | --- | --- |
| [`omnis3d_e1_candidate` / **Omnis3D**](../experiments/universal-3d-kernel-e1-v1/README.md) | **1 immutable `32×32×32` (`256×128` `HALF_FLOAT` `LINEAR`) 3D volumetric WebGL2 kernel + trilinear glass raymarcher & live 3D caustics** × three `32 B` symmetry genomes (`soliton`, `helix`, `gyroid`) | **`1,797 B`** (`micro-law`, `0` code edits) | `0.1 ms` | 6/6 (`soliton` `0.0026%` 3D norm drift, `helix` `curl3D 3,114.6` / `lateFlux 0.00721`, `gyroid` 3D Turing `3.581×`, `ctrl 0`) | **`12/12` sweep (`0` flips)** vs control; **unsealed blind human: `gyroid` went `2/2` — defeating `Vortica` (`E02`, `slight`) & `Suminagashi` (`E03`, `slight`)** (`Vortica` held `E01` `helix` at `margin: tie` & beat `E04` `soliton` `clear`) |
| [`bilateria_e2_candidate` / **Bilateria**](../experiments/bilateral-genome-e2-v1/README.md) | **1 immutable 720 Hz zero-anatomy bilateral (`q.z = abs(p.z)`) multi-material 3D Newtonian engine** × offline-evolved byte genomes (`G64` `64 B` alien hopper vs `G160` `160 B` bilateral lagomorph) | **`1,783 B`** (`micro-law`, `0` rabbit code) | `0.0 ms` | 7/7 (`FRICTION = 0` exact `0.000000 px` horizontal drift; `G64` `+746.2 px` / `24` hops; `G160` `+1,073.7 px` / `16` hops / `+36.7 px` lift / `0.970` IoU / `0.0067` matMAE / `maxTilt 0.412`; `IMPULSE = 0` `0` hops & `LATE_FREEZE`) | **`4/4` (`0` flips)** vs control; **unsealed blind human crossed $K_{\text{human}}(\text{rabbit})$ (`S01 G64` → `"two little salsiches jumping"`, `S02 G160` → `"an ugly rabbit"`) AND `Bilateria G160` dethroned `Vortica` `clear` (`E05`)!** |
| [`genesis3d_f1_candidate` / **Genesis3D**](../experiments/genesis-3d-f1-v1/README.md) | **1 immutable `48×48×48` (`384×288` `8×6` `HALF_FLOAT` `LINEAR`) self-advecting 3D volumetric field kernel** (`u(ψ) = χ Re(ψ*∇ψ) + η Im(ψ*∇ψ)`) + **3 × `40 B` genomes** (`vascular`, `mitosis`, `toroid`) + live 3D floor caustics | **`1,800 B`** (`micro-law`, `0` edits across 3 worlds) | `0.1 ms` | 7/7 (`vascular` 3D Turing `2.676×` / `advectDeltaL2 = 0.075`; `mitosis` `curl3D = 4,681.9` / `advectDeltaL2 = 0.407`; `toroid` `curl3D = 6,710.5` / `advectDeltaL2 = 0.641`; `ADVECT = 0` exact `0` speed; `COUPLING = 0` exact `0` delta) | **`12/12 clear` (`0` flips)** vs control; **unsealed blind human swept `Omnis3D · gyroid` `2/2` (`mitosis` `F01` `clear`, `vascular` `F03` `slight`); `Vortica` held `toroid` (`F02` `clear`)!** |
| [`phyla_f2_candidate` / **Phyla**](../experiments/phyla-evo-f2-v1/README.md) | **1 immutable 720 Hz zero-anatomy tapered-capsule pre-`smin` RGB-blended 3D Newtonian engine** (`OMEGA = 5.2`) × offline-evolved multi-class byte genomes (`g_open` `64 B`, `g_rabbit` `160 B` Mammalia, `g_frog` `160 B` Amphibia) | **`1,800 B`** (`micro-law`, `0` species code) | `0.0 ms` | 7/7 (`FRICTION = 0` exact `0.000000 px` all 3; `g_open` `+592.0 px` / `29` hops; `g_rabbit` `+705.9 px` / `20` hops / `60%` fawn; `g_frog` `+816.9 px` / `11` leaps / `60%` emerald; `IMPULSE = 0` `0` hops & `LATE_FREEZE`) | **`8/8 clear` (`0` flips)** vs controls; **unsealed blind human crossed $K_{\text{human}} \le 160\text{ B}$ for BOTH classes (`S01 g_rabbit` → `"a rabbit jumping"`, `S03 g_frog` → `"a weird frog"`) on one engine!** `Bilateria G160` held head-to-head (`F04` `slight`, `F05` `clear`) on faster `6.2 rad/s` athleticism |
| [**Ladder G1 MAP-Elites**](../experiments/qd-discovery-g1-v1/README.md) | Unattended `Mode A` pure-physics Quality-Diversity (`0` hand-picked genomes, `0` `ORGANS`, `0` VLM): `400`-rollout `48³` `Genesis3D` (`g1a-cleave`, `g1a-labyrinth`) + `1,800`-rollout `Phyla` evolvable-`OMEGA` (`g1b-hopper`, `g1b-sprinter`) | **`1,800 B` / `1,799 B`** (`micro-law`) | `0.0–0.1 ms` | 7/7 (`distF1 = 6.770 / 2.123`; `advectDeltaL2 = 0.565 / 0.578`; evolved `OMEGA = 8.312 rad/s`, `FRICTION = 0` exact `0.000000 px`) | **`16/16 clear` (`0` flips)** dual-timescale causal kill-gate; **unsealed blind human: `g1a-labyrinth` dethroned `Omnis3D · gyroid` `clear` (`G02`)**, `Genesis3D · mitosis` held `G05` `slight`, `Bilateria G160` held `G01` `clear` |
| [`g2_b1_convection_candidate` / **G2-B1 Convection**](../experiments/modeb-unseen-g2-v1/README.md) | **Zero-rescue autonomous Mode B** (Attempt `2/4`): 2D incompressible Boussinesq vorticity-streamfunction thermal plumes + Schlieren amber/celadon relief | **`1,788 B`** (`micro-law`, `0` rescues) | `0.1 ms` | 7/7 (`maxDiv = 2.22e-16`, `plumeRiseY = 0.688`, `BUOY=0` & `COUPLING=0` exact `0`) | **`4/4 clear` (`0` flips)** dual-timescale causal kill-gate; **unsealed blind human:** undefeated `Caustica` held `G06` by only `slight` |
| [`g2_b2_spinodal_candidate` / **G2-B2 Spinodal**](../experiments/modeb-unseen-g2-v1/README.md) | **Zero-rescue autonomous Mode B** (Attempt `3/4`): 2D mass-conserving Cahn-Hilliard spinodal coarsening (Dekker hi+lo fp16) + 4-mode divergence-free shear | **`1,794 B`** (`micro-law`, `0` rescues) | `0.2 ms` | 10/10 (mass conservation drift **`1.597e-8`**, `maxDivU = 4.34e-19`, `std` `21.15×`, `COUPLING=0` exact `0`) | **`4/4 clear` (`0` flips)** dual-timescale causal kill-gate; **unsealed blind human: beat `Suminagashi` `clear` (`G04`)!** |
| [`g2_b3_serpent_candidate` / **G2-B3 Serpent**](../experiments/modeb-unseen-g2-v1/README.md) | **Zero-rescue autonomous Mode B** (Attempt `4/4`): 18-node overdamped 3D Gray & Hancock Resistive Force Theory sea-serpent over sunlit caustic seabed | **`1,796 B`** (`micro-law`, `0` rescues) | `0.1 ms` | 10/10 (`630.4 px` propulsion, `maxInternalForceSum = 8.51e-15`, **`ANISO = 0` exact `0.000000 px`** thrust while undulating `115.7 px`, `IMPULSE = 0` exact `0`) | **`4/4 clear` (`0` flips)** dual-timescale causal kill-gate; **unsealed blind human: dethroned `Vortica` `clear` (`G03`)!** |
