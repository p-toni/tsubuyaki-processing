# Semantic Compression & Promotion Contract

Compression in this repository measures **Kolmogorov / mathematical unification**, never syntactic JS minification. A compact form earns promotion by preserving or sharpening the living physics with genuinely fewer laws, state variables, and rendering passes—not by stripping whitespace, renaming identifiers, and enforcing `maxErr = 0` pixel identity against an unsimplified prototype.

## 0. Form Tiers & Structural Complexity (`scripts/check-complexity.mjs`)

Every candidate is classified by invariant lexical/structural size (`tokenCount` and `gzipBytes` of an identifier-normalized token stream) plus runtime performance:

| Tier | Structural & Length Bounds | Runtime Budget | Intended Role |
| --- | --- | --- | --- |
| **`tweet`** | `xWeightedLength <= 280` (with `#つぶやきProcessing`) | Smooth interactive playback | Classic single-law `#つぶやきProcessing` post |
| **`micro-law`** | `tokenCount <= 4500` and `gzipBytes <= 1800` | `drawMsMedian <= 16.6 ms` (true 60 fps at `400×400`) | Unified living-physics laws in clean readable JS (golfing optional) |
| **`lab-study`** | Exceeds `micro-law` bounds (e.g., `> 4500` tokens or `> 1800` gzip bytes) | Unbounded (offline render permitted) | Exploratory multi-subsystem discovery prototype; **never** a promoted compressed artifact |

Run complexity diagnostics and baseline comparisons with:

```sh
node scripts/check-complexity.mjs candidate.js
node scripts/check-complexity.mjs --compare prototype.js candidate.js
```

`--compare` computes `rawCharReductionPct`, `tokenReductionPct`, `canonicalReductionPct`, and `gzipReductionPct`, and flags **`isPureMinification: true`** whenever `rawCharReductionPct >= 25 && gzipReductionPct < 15`. Pure minification (aliasing `Math.*`, comma-chaining, stripping comments/spaces without removing code structure) does not count as compression.

### Empirical Archive Calibration (`scripts/check-complexity.mjs`)

Calibration across the repository's existing studies established why raw minified character count misled prior runs:

| Study | Readable `tokenCount` / `gzipBytes` | Golfed `attempt` `rawChars` → drop | Golfed `tokenCount` / `gzipBytes` → gzip drop | Tier |
| --- | --- | --- | --- | --- |
| Phase A sketches (`attempt-2`) | — | `276–710` raw | `176–455` / `150–338 B` | `tweet` / `micro-law` |
| **Suminagashi** (`continuum-flow-v1`) | `3,508` / `1,065 B` (`v2.js`) | `3,052` (-75.6%) | `2,389` / `1,001 B` (-6.0%) | **`micro-law`** |
| **Pelagia** (`vortex-medusa-v1`) | `6,123` / `2,310 B` (`v2.js`) | `7,082` (-68.4%) | `5,097` / `2,222 B` (-3.8%) | `lab-study` |
| **Nishikigoi** (`rft-swimmer-v1`) | `6,929` / `2,517 B` (`v1.js`) | `8,535` (-65.4%) | `5,907` / `2,344 B` (-6.9%) | `lab-study` |
| **Opalia** (`flow-lenia-v1`) | `7,256` / `1,972 B` (`v2.js`) | `9,256` (-64.1%) | `6,581` / `1,854 B` (-6.0%) | `lab-study` |
| **Aurelia** (`shared-wake-v1`) | `11,161` / `3,333 B` (`v2.js`) | `13,009` (-66.1%) | `8,928` / `3,147 B` (-5.6%) | `lab-study` |
| **Noctiluca** (`predator-prey-wake-v1`) | `9,120` / `2,965 B` (`v2.js`) | `8,563` (-72.3%) | `6,698` / `2,723 B` (-8.2%) | `lab-study` |

Across all six Rung 0–6 studies, byte-identical JS golfing shrank raw characters by `64%–76%` while shrinking canonical `gzipBytes` by only **`3.8%–8.2%`**. Readable `Suminagashi v2.js` (`1,065 B` gzip) already satisfies `micro-law` without minification, while Rungs 1–6 remained `lab-study` engines.

## Ban on Pixel-Identity (`maxErr = 0`) Compression Gates

Do **not** require `byteIdenticalToV2Frames` or `maxErr = 0` when compressing a discovery prototype:

- Requiring exact pixel identity mathematically forbids changing a formula, merging solver or shading passes, lowering auxiliary grid cost, or simplifying geometry.
- Any real algorithmic simplification moves individual pixels. Blocking those changes leaves only lossless syntactic minification.

Replace pixel-identity equivalence with **three compression-survival gates**:

1. **Grade-1 Causal Survival**: Physical invariants (`∇·u`, boundary slip, conservation, active motility, counterfactual divergence) and causal ablation controls still hold over the frozen horizon `H` ([`references/preservation-contract.md`](preservation-contract.md)).
2. **Blinded `Swap-Pair` Non-Inferiority**: Over full-horizon rendered motion against the uncompressed `lab-study` prototype, the distilled artifact **ties or wins** (zero decisive loss) across the qualified dual-family (`Gemini + Claude`) jury.
3. **Real-Time Budget (`micro-law` tier)**: `drawMsMedian <= 16.6 ms` (60 fps at `400×400`), eliminating offline multi-pass rendering bloat.

## Iterative Mechanism-Deletion & Unification Loop

Compress by **deleting or unifying mechanisms in readable code** before any optional syntactic golf:

```text
expanded discovery (lab-study)
-> Layer-1 temporal vitality veto (scripts/check-vitality.mjs)
-> Layer-2 full-video visual selection (blinded Swap-Pair)
-> freeze horizon H, defining causal relationships, and mechanism inventory
-> round k: delete/unify named mechanisms in readable code
   -> verify invariants, causal control, vitality, runtime (<= 16.6 ms), and check-complexity.mjs (--compare)
   -> evaluate full-horizon video via blinded Swap-Pair against incumbent / prototype
-> if Swap-Pair ties or wins and Grade-1 holds: keep simpler law and repeat next deletion
-> if blinded jury cleanly detects loss of craft or physics: revert that deletion; stop at irreducible core
-> optional final JS golf ONLY when targeting strict 280-char `tweet` export (never counted as structural compression)
```

Every distillation round must record **which specific mechanisms were removed or unified** (e.g., consolidating duplicated grid samplers, uniting glow halo with wing contour, replacing a 2-pass buffer with a closed-form kernel or single-pass solver). Do not filter the initial creative population by character count or compressibility score before discovery.

## Why this gate exists

```text
isPureMinification == true  !=  compressed mathematical law
fits <=280                   !=  defining phenotype survived
```

Syntactic golfing preserves everything trivially at the cost of zero conceptual simplification, while naïve truncation strips the defining mathematical cause. The semantic preflight tests whether **fewer mathematical laws still produce equal or stronger living physics**.

## 1. Rank artistically before applying description pressure

Complete mathematical discovery first in readable code.

Use full-horizon visual + temporal judgment (`Swap-Pair`) to order the strongest brief-adherent candidates. Character count must not distort initial artistic selection.

Keep the uncompressed discovery prototype in the experiment lineage even after distillation so the Pareto tradeoff `(gzipBytes, tokenCount, drawMsMedian) vs. Swap-Pair preference` remains auditable.

## 2. Choose the meaningful temporal horizon before preflight

Compression survival is temporal, not merely a static-frame property.

Before distilling or preflighting the selected candidate, identify a **meaningful behavioral horizon `H`**: long enough to expose the motion, phase relationships, wake accumulation, recurrence drift, or ecological interaction that defines the phenotype.

- Record `H`, sampled verification frames, brief invariants, and the named defining mathematical relationships in the frozen contract.
- Preflight and final verification may use matched sampling within `H`, but must cover the full `H` (`720` frames / `12s` at `60 fps` for standard living-physics studies). Never shorten `H` post hoc to rescue a fragile compact artifact.

## 3. Adaptive distillation and fallback

Start from the current visual elite:

1. inventory its distinct state arrays, solver terms, and rendering passes;
2. state the causal relationships that define its identity;
3. execute a named mechanism-deletion / unification round in clean readable JS;
4. check `scripts/check-complexity.mjs --compare` (`isPureMinification` must be `false`, targeting `micro-law` bounds) and runtime (`drawMsMedian <= 16.6 ms`);
5. verify Grade-1 physical invariants, causal ablation control, and `scripts/check-vitality.mjs --strict` across `H`;
6. judge the resulting full-horizon clip against the prototype using blinded dual-family `Swap-Pair` non-inferiority.

If a strict `<= 280` `tweet` post was explicitly requested and the rank-1 candidate cannot survive `280` with Grade-1 cause intact, keep the `micro-law` / discovery winner as archival evidence and fall back adaptively through the next visually worthwhile candidates. Do not hard-code a fixed shortlist cutoff (`top 2`, `top 3`).

## 4. The preflight is a falsification gate

It answers:

```text
Do fewer unified mechanisms still generate equal or better living physics (Grade-1 + Swap-Pair non-inferiority) at real-time speed?
```

It does **not** answer:

```text
What is the shortest obfuscated string with maxErr = 0 against a 1,000-line prototype?
```

Do not introduce scalar `compressibility` or `descriptionLengthFitness` terms into creative search.

### Preservation grades ([`references/preservation-contract.md`](preservation-contract.md))

- **Grade 0**: Dynamical, temporal, and vitality agreement over `H` (`check-vitality.mjs --strict`, physical invariants, bounded trajectories — **not** byte-identical pixels).
- **Grade 1**: Grade 0 **and** every named defining mathematical relationship remains causal and recoverably defined (verified via counterfactual / ablation control).

Only Grade 1 + blinded `Swap-Pair` non-inferiority may be promoted as a compressed finalist.

## 5. What counts as a defining relationship

Examples:

- recurrence + residue family + transformed projection;
- shared family law + nonlinear deformation;
- true 2D sampling + fold relationship + negative-space structure;
- exact Biot-Savart / Kirchhoff-Routh wake shedding + Newton-3rd-law propulsion + sensory evasion;
- advection-excited mechanoluminescence coupled to organism vorticity.

Helper buffers, redundant contour overlays, and separate static-looking cosmetic passes can often be unified or deleted cleanly. Causal couplings and physical laws cannot. Temporal persistence is part of the relationship: an organism that stalls, muddies, or escapes its basin in late frames has failed Grade 1.

## 6. Relationship to the discovery elite

Keep two concepts distinct without turning them into competing fitness functions:

```text
visual elite (discovery prototype)
= strongest un-distilled artistic discovery (`lab-study` or `micro-law`)

distilled finalist (`micro-law` or `tweet`)
= smallest structural formulation passing Grade-1 survival, 60 fps (`micro-law`), and blinded Swap-Pair non-inferiority
```

If an aggressive deletion round (`d2`) crosses below the irreducible core and loses clearly on blinded `Swap-Pair`, keep the Pareto knee (`d1`) and record the failure boundary honestly.

## 7. Optional post-distillation `tweet` golf

Syntactic JS golfing ([`code-golf-techniques.md`](code-golf-techniques.md)) applies **only after** mechanism distillation succeeds and **only when** exporting to the `280`-character `tweet` tier. For `micro-law` studies, deliver clean, readable JS verified by `scripts/check-complexity.mjs`; never measure progress by Terser-minifying an unsimplified `lab-study`.
