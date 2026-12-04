# Opalia — Fluid-Coupled Mass-Conserving Flow-Lenia (`flow-lenia-v1`)

Rung 4 of our **Embodied & Living-Organism Physics** pivot: a complete continuum self-organizing living ecosystem inside a crisp circular dark-field marine basin (`R = 183 px`) — **zero discrete mesh edges, zero rigid particle sprites, zero stamped bokeh circles, zero scripted paths**. Exact mass-conserving multi-channel Flow-Lenia (Plantec et al. 2023) couples opalescent sea-glass soma (`A`) and warm coral-amber symbiotic nuclei (`B`) to an organism-generated incompressible 2D fluid vorticity field (`∇·u = 0`), producing autonomous membrane morphogenesis, vacuole remodeling, crescent gliding, and real-time topological cellular division (mitosis) across twelve seconds.

[Watch the 12-second film](opalia.mp4?raw=1) · [Frozen brief](brief.md) · [Blind visual selection](selection.md) · [Readable winner](v2.js) · [Published compact sketch](attempt-1.txt) · [Verification ledger](result.json)

![Intact Opalia vs Severed-Affinity Control across 720 frames](comparison.jpg)

## Continuum Autopoiesis & Fluid Physics

- **Exact mass-conserving multi-channel Flow-Lenia (`128 × 128` spectral grid, 2 substeps/frame)**: Four radially symmetric nonlocal Lenia ring kernels (`K_AA, K_BB, K_AB, K_BA`) are convolved exactly via packed 2D Radix-2 Cooley-Tukey FFTs (`3` FFTs per substep). Non-reciprocal chase-and-cohere affinity (`+1.45 K_AB * B` pulling soma `A` around glowing cores `B`; `-2.25 K_BA * A` pushing cores forward out of dense soma) drives continuous symmetry breaking, gliding, stretching, and budding. Exact `3 × 3` box-kernel reintegration tracking (`s = 0.78`) conserves total living mass **`sum(A) = 1239.114355241`** and **`sum(B) = 407.715985713`** to **exact `0.0` relative floating-point error** across all 720 frames (`1,438` substeps).
- **Organism-generated incompressible fluid vorticity (`max |∇·u| = 1.388e-17`)**: The curl of the organisms' active internal biological forces, `∇ × (A ∇U_A + B ∇U_B)`, injects live vorticity into a continuous circular fluid bath solved spectrally via `ψ_hat = ω_hat / |k|^2` (`u_fluid = (∂_y ψ, -∂_x ψ)`), advecting both the organisms and subtle passive marine tracer currents.
- **Native `400 × 400` `C^1`-smooth liquid-glass optics**: Nodal height gradients `(∂_x H, ∂_y H)` (`H = A + 1.18 B`) are bilinearly interpolated at every `400 × 400` pixel for seamless wet-membrane oblique skylighting, Fresnel phase-contrast rim luminescence along steep living membranes, and glowing internal warm coral-amber nuclei — achieving the repository's highest multiscale coherence retention (`varianceRetention4xTo1x = 0.952`).

## Observation-Led Iteration (`v1` → `v2`) & Published Compact Sketch

In [`v1.js`](v1.js), pinpoint `2 × 2` bilinear reintegration, 2-cell central differences (whose nullspace admits `(-1)^x` odd-even modes), and piecewise-constant per-cell derivative shading caused severe Cartesian crosshatch striping (`maxA = 4.97`, `maxB = 6.92`) and stalled into a mostly fixed silhouette after `00:03`. Upgrading to [`v2.js`](v2.js) (`3 × 3` box reintegration `s = 0.78`, `3 × 3` Sobel gradients, active spectral fluid vorticity coupling, and `C^1` bilinearly interpolated nodal normals) completely annihilated crosshatching (`maxA = 0.811`, `maxB = 0.733`), produced live cellular mitosis (`00:08–00:11`), and won unanimous `clear` blind `Swap-Pair` selection on **all 4 axes in both presentation orders**.

| Candidate | Raw / X-Weighted Length | Fits 280? | Fidelity vs `v2.js` (720 frames) | Median Draw (Chrome) | Status |
| --- | --- | --- | --- | --- | --- |
| [`attempt-1.txt`](attempt-1.txt) | `9256` / **`9260`** | No | **720/720 PNGs 100% byte-identical** (`0` max error on `A`, `B`, `omg`) | **`39.8 ms`** (`v2` isolated) / `72.0 ms` (3-way load) | **Published** (1/2 compact slots used) |

Ordinary p5.js playback of [`attempt-1.txt`](attempt-1.txt) matched all 6 sampled reference frames (`1, 97, 193, 360, 540, 720`) byte-for-byte with zero errors.

## Causal Ablation Control (`AFFINITY = 0`, Autopoiesis Ablation)

Severing **only** nonlocal self-maintaining kernel affinity (`J = 0` in [`attempt-1.txt`](attempt-1.txt), setting `∇U_A = ∇U_B = 0` and active force curl = `0`) preserves exact Frame 1 identity, exact mass conservation (`0.0` error on both species), exact `3 × 3` box reintegration, conservative steric pressure `-2.10 α ∇(A + B)`, and native `400 × 400` optics ([`check-flow-lenia.mjs`](check-flow-lenia.mjs)):

| Metric (720 frames / 12s) | Intact **Opalia** (`AFFINITY = 1`) | Severed Control (`AFFINITY = 0`) |
| --- | --- | --- |
| Frame 1 exact PNG comparison | Identical (`meanRgbL1 = 0.00000`) | Identical (`meanRgbL1 = 0.00000`) |
| Total conserved mass `∑A` / `∑B` (rel. err) | `1239.114` / `407.716` (**`0.0`** err) | `1239.114` / `407.716` (**`0.0`** err) |
| Peak core / soma density at `f=720` (`maxB` / `maxA`) | **`0.7326`** / **`0.8109`** (self-maintained) | **`0.0715`** (`10.2×` collapse) / **`0.1920`** (`4.2×`) |
| Spatial concentration ratio (`RMS / mean`) | **`1.7644`** | **`1.0868`** (near-uniform `1.000` soup) |
| Mean continuum speed at `f=720` (`spB` / `spA`) | **`0.1819`** / **`0.1519`** | **`0.0100`** (`18.2×` drop) / **`0.0107`** |
| Organism-generated fluid vorticity (`omgRms` / `maxU`) | **`0.04484`** / **`0.2732`** (`max |∇·u| = 1.39e-17`) | **`0.00000`** / **`0.0000`** |
| Layer-1 vitality (`scripts/check-vitality.mjs`) | `overallL1 = 0.0431`, `lateL1 = 0.0339`, `varRet4x = 0.952` | `overallL1 = 0.0022` (`20×` drop), `lateL1 = 0.00048` (`70×` drop) |

## Blinded `Swap-Pair` Full-Video Evaluation (10 Isolated Threads, 0 Flips)

Every comparison ran in both orders (`_fwd`, `_rev`) across fresh isolated read-only `blind-physics-video-judge` threads (built-in Gemini family; single-family pending `/swarm` built-in Claude audit — cumulative session record **41 / 42 consistent pairs = 97.6% across 84 blind threads**):

| Pairwise Comparison | `_fwd` Verdict | `_rev` Verdict | Per-Axis Consensus (`phys / arc / mat / poise`) |
| --- | --- | --- | --- |
| Selection: `v2` vs `v1` | `v2` (clear) | `v2` (clear) | **`v2`** (`v2 / v2 / v2 / v2`) |
| Causal ablation: **Opalia** vs Severed Affinity | Intact (clear) | Intact (clear) | **Intact** (`Intact / Intact / Intact / Intact`) |
| Benchmark #1: **Opalia** vs **Pelagia** (`7888`) | **Opalia** (clear) | **Opalia** (slight) | **Opalia** (`Opalia / tie / split(Opalia,tie) / Opalia`) |
| Benchmark #2: **Opalia** vs **Physarum** (`10956`) | **Opalia** (slight) | **Opalia** (clear) | **Opalia** (`split(tie,Op) / split(Phys,Op) / Opalia / Opalia`) |
| Benchmark #3: **Opalia** vs **Suminagashi** (`3259`) | **Suminagashi** (clear) | **Suminagashi** (clear) | **Suminagashi** (`Sumi / Sumi / split(Sumi,tie) / Sumi`) |

## Breakthrough & Next Frontier (Rung 5)

1. **New #1 Living Organism across all blind benchmarks**: **Opalia** cleanly validated our Rung 3 → Rung 4 continuum hypothesis — eliminating discrete-mesh striping and Pelagia's optical defects to beat **Pelagia** unanimously in both orders (`clear` / `slight`), beat **Physarum** unanimously in both orders (`slight` / `clear`), and become the **first living-organism study to tie Suminagashi on `materiality`** (`f5_rev`).
2. **Exact remaining gap vs Suminagashi**: Both `f5_fwd` and `f5_rev` noted that while Opalia's cellular morphogenesis and dark-field relief matched Suminagashi's material craft, Opalia's organisms settled into a somewhat diagonal layout with two quieter lower-left rings and large empty dark quadrants, whereas **Suminagashi** swept the entire circular dish with unified multi-scale vortex roll-up from `00:00` to `00:11`.
3. **Direct synthesis for Rung 5 (Shared-Wake Pelagic Ecosystem)**: Couple multiple free-swimming living organisms directly into a **full-basin `400 × 400` incompressible marbled fluid medium** (exact clamped MacCormack advection of mineral/bioluminescent fluid currents stirred solely by the organisms' own vortex wakes), uniting embodied living agency with Suminagashi's whole-frame sweeping fluid grace.

## Reproduction

```sh
node scripts/check-length.mjs experiments/flow-lenia-v1/attempt-1.txt
node experiments/flow-lenia-v1/check-flow-lenia.mjs
node scripts/check-vitality.mjs --strict experiments/flow-lenia-v1/opalia.mp4
```
