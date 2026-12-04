# tsubuyaki-processing

An Agent Skill and research project for **autonomous discovery of compact mathematical animations**, expressed as original **#つぶやきProcessing**.

Given a fresh visual brief and an attempt budget, can an agent choose the mathematics, inspect what it made, and decide what to keep, revise, or abandon? A successful run turns compact math into beautiful, sustained physical motion without human creative intervention and verifies that its defining behavior survives compression. Treat 280 characters as an elegance benchmark rather than a hard truncation cap: keep a longer verified version whenever extra code preserves materiality or dynamics that 280 would flatten. Report its exact length and whether it fits a standard post.

Across **Pelagia**, **Nishikigoi**, **Physarum**, and **Opalia**, our Embodied & Living-Organism Physics studies verified four distinct zero-scripted-path living physical laws. **Pelagia** sheds Biot-Savart vortex rings propelling a translucent medusa across `547.92 px` (`0.00 px` severed; `7,888` chars, `720/720` PNGs exact). **Nishikigoi** couples 18 Kuramoto CPG oscillators to Gray & Hancock Resistive Force Theory (`C_perp = 8.5 C_par`) and a 2D wave PDE, swimming `626.39 px` (`0.00 px` isotropic; `8,541` chars). **Physarum** solves conserved Kirchhoff / Hagen-Poiseuille shuttle streaming (`kirchRel = 0.0045`) with Tero et al. (2007) superlinear reinforcement (`μ = 1.92`), pruning `79.2%` of capillaries (`Gini = 0.866` vs `0.000` severed; `10,956` chars) and beating **Suminagashi** unanimously on `temporal_arc`. **Opalia** elevates the organism itself to a pure mass-conserving multi-channel Flow-Lenia continuum PDE (`0.0` relative mass error on both species, `128 × 128` FFT, `3 × 3` box reintegration) coupled to organism-generated incompressible fluid vorticity (`max |∇·u| = 1.388e-17`) and `C^1`-smooth `400 × 400` wet-membrane shading (`9,260` chars, `720/720` PNGs exact; severing nonlocal affinity collapses peak core density `10.2×` into thermodynamic dissolution). In blinded `Swap-Pair` video trials (`41/42` consistent pairs across 84 threads, built-in Gemini), all four organisms beat their causal controls unanimously (`4/4` axes); **Opalia** beat **Pelagia** (`clear` / `slight`) and **Physarum** (`slight` / `clear`) unanimously in both orders to become our #1 living organism and first organism to tie **Suminagashi** (`3,259` chars, conserved circular-basin MacCormack marbling) on `materiality`, while **Suminagashi** remained the top overall benchmark. [Watch Suminagashi](experiments/continuum-flow-v1/suminagashi.mp4?raw=1) · [Suminagashi](experiments/continuum-flow-v1/README.md) · [Watch Opalia](experiments/flow-lenia-v1/opalia.mp4?raw=1) · [Opalia](experiments/flow-lenia-v1/README.md) · [Watch Physarum](experiments/physarum-plasmodium-v1/physarum.mp4?raw=1) · [Physarum](experiments/physarum-plasmodium-v1/README.md) · [Watch Pelagia](experiments/vortex-medusa-v1/pelagia.mp4?raw=1) · [Pelagia](experiments/vortex-medusa-v1/README.md)

Organic form, embodied biomechanics, optical materiality, and sustained apparent life are the guiding aesthetic. **Pleated lantern** preserves a traveling fold, **Chorus** locks 200 disordered chords into a rotating caustic ribbon, **Agar** grows 2D Sakaguchi-Kuramoto spiral pinwheels, and **Shoal** gathers 160 off-lattice swimmers by spatial proximity, each in 280 weighted characters. **Spiracle** gathers 333 strokes via a shared clock in 299. **Mantle** carries one edge touch across 112 coupled ribs in 874, **Calyx** ignites a collision bloom in 527, **Thirst** takes 634 to show ink memory on a feather, **Suminagashi** brings conserved circular-basin vortex marbling in 3,259, **Pelagia** brings fluid-coupled vortex-ring organism swimming in 7,888, **Nishikigoi** brings CPG + Gray & Hancock RFT slender-body swimming in 8,541, **Physarum** brings peristaltic Hagen-Poiseuille vascular self-organization in 10,956, and **Opalia** brings fluid-coupled mass-conserving Flow-Lenia continuum morphogenesis in 9,260. Each archive records what survived compression and how the work was judged. [Pleated lantern](experiments/pleated-lantern-v1/README.md) · [Pearl and silk](experiments/pearl-and-silk-v1/README.md) · [Borrowed spin](experiments/borrowed-spin-v1/README.md) · [Thirst](experiments/second-encounter-v1/README.md) · [Spiracle](experiments/breathing-form-v1/README.md) · [Mantle](experiments/local-disturbance-v1/README.md) · [Calyx](experiments/meeting-pulses-v1/README.md) · [Chorus](experiments/local-synchrony-v1/README.md) · [Agar](experiments/planar-spirals-v1/README.md) · [Shoal](experiments/proximity-swarm-v1/README.md) · [Suminagashi](experiments/continuum-flow-v1/README.md) · [Pelagia](experiments/vortex-medusa-v1/README.md) · [Nishikigoi](experiments/rft-swimmer-v1/README.md) · [Physarum](experiments/physarum-plasmodium-v1/README.md) · [Opalia](experiments/flow-lenia-v1/README.md) · [Research roadmap](references/research-roadmap.md)

## Use the skill

Start with [SKILL.md](SKILL.md). The simplest autonomous baseline uses the agent's existing coding, rendering, and inspection tools:

```text
choose a suitable mathematical representation
→ build and inspect a readable sketch
→ use observations to revise or change representation when useful
→ compress while preserving its cause and animation
→ verify the exact post
```

Keep a good incumbent and stop within the budget. More search, a larger archive or a higher diagnostic score does not by itself improve the art. The separate research runtime is optional; autonomy does not depend on adopting it.

When aiming for 280, the executable suffix `//#つぶやきProcessing` leaves **259 X-weighted characters for code**. The checker reports both counts and exits with status 1 when the standard-post size is exceeded.

```sh
node scripts/check-length.mjs post.txt
```

An optional command can produce a first compact draft of a selected arithmetic sketch. Render the exact post over the chosen time span and verify that it preserves the relationships that made the readable sketch work. [Mechanical draft and archive results](experiments/compressibility-forecast-retrospective-v1/README.md)

## Where to look

- [Examples](examples/) and [templates](templates/) provide starting points.
- [Discovery search](references/discovery-search.md) offers route-specific heuristics when iteration is useful.
- [Discovery state](references/discovery-state.md) provides optional reproducible bookkeeping for resumable searches and experiments. Create state with the CLI's `init` command.
- [Compression promotion](references/compression-promotion.md) explains visual selection, compression survival and fallback.
- [Autonomous discovery prototype](prototypes/autonomous-discovery/README.md) is a separate research runtime. It does not implement the final golf boundary and is not required to use the skill.

## Evidence and limits

Pulse vessel produced one provisional B from four readable candidates. Its 336- and 323-weighted-character attempts missed that study's required post size. Their visual equivalence remains unverified. [Pulse vessel archive](experiments/compact-representation-v1/README.md)

The compact-preflight comparison delivered 3/4 briefs with early checking and 1/4 with late checking. Aperture recovered without a clear artistic loss. The delivered Wake was less expressive than the late readable selection, which kept early length checks from becoming the default. All four deliveries passed 720-frame verification and 64 sampled image comparisons (48 unique). The same author knew both arms, and the early arm used more readable candidates. [Compact-preflight comparison](experiments/compact-preflight-v1/README.md)

The [rendered-feedback comparison](experiments/feedback-value-v1/README.md) delivered four of six briefs in each arm: zero adaptive wins, one batch preference, three equivalents, and two both-fail pairs. Adaptive revision improved two additional readable studies, but neither passed the compact boundary within its budget. All eight delivered posts passed 720-frame verification and 128 sampled image comparisons. The same agent authored and graded both arms in shared context; this does not establish broad batch superiority or a clean causal effect. The advancement rule failed; revision remains targeted at concrete observed shortcomings.

The [first complete discovery pilot](experiments/autonomous-discovery-pilot-v1/README.md) delivered three different compact studies from five readable candidates and two observation-led revisions. All final posts passed 600-frame execution and geometry checks; 48 sampled readable/compact image pairs matched exactly. The same agent authored the briefs and gave all three provisional B grades. This establishes feasibility on those tasks, not independent artistic validation, a reliable success rate, or the causal benefit of visual feedback.

The [paired route-search study](experiments/paired-route-search/results.md) suggests useful route-specific starting points. Its aesthetic audit used the same model that produced the experiment, after proxy-based candidate reduction. It supports working heuristics, not a universally optimal stage schedule.

The [description-length study](experiments/description-length-pressure/results.md) found 3/4 deployable winners with late-only compression and 4/4 with preflight. Early filtering also achieved 4/4 but removed 17/48 candidates before visual review. This small study motivates checking compression before committing to a deployment candidate; it does not require every sketch to run a search experiment.

Mechanical gains do not establish artistic gains. The [family projected-spectral review](research-results/family-projected-spectral-artistic-v1/results.md) found 18 equivalent pairs and only six decisive judgments, with two favoring projected-spectral. Artistic support was not demonstrated; that runtime remains opt-in and default-off.

To replace unreliable static-still self-grading, [`video-judge-qualification-v1`](experiments/video-judge-qualification-v1/README.md) pairs a deterministic temporal vitality & multi-scale structure veto ([`scripts/check-vitality.mjs`](scripts/check-vitality.mjs)) with a blinded bidirectional `Swap-Pair` full-video judge across 21 archived MP4 pairs (42 isolated blind threads). On the built-in Gemini half, the judge achieved **6/6 (100%)** on causal physics ablations, **3/3 (100%)** exact ties on horizontal-flip / 90°-rotation invariance, and **21/21 (100%)** both-order consistency with **0% order flips** (`clip_1 = 18`, `clip_2 = 18`, `tie = 6`), with 12 prospective human-calibration predictions SHA-256 sealed before rating; the built-in Claude half (via `/swarm`) and human ballot remain to complete the cross-family jury.

Research protocols, code and results remain in [experiments](experiments/), [research-results](research-results/) and [research-commitments](research-commitments/). Their results apply to their tested surfaces. Model self-assessment is provisional evidence and must not be presented as independent human validation. These records support evaluation and reproduction; they are not prerequisites for running the skill.

## Local checks

The skill's JavaScript tools use Node.js built-ins:

```sh
node scripts/test-discovery-state.mjs
node --test scripts/test-png.mjs
node --test scripts/test-vitality.mjs
node --test experiments/video-judge-qualification-v1/test-score-swap-pair.mjs
```

Python prototype setup and tests are documented in its own README.
