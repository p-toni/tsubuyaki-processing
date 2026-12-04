# Physarum — Peristaltic Vascular Plasmodium (`physarum-plasmodium-v1`)

Rung 3 of our **Embodied & Living-Organism Physics** pivot: a complete amorphous self-organizing living organism (*Physarum polycephalum*) growing across a circular dark-field wet nutrient agar plate over twelve seconds — zero scripted vein graph. Real diffusing chemotaxis, conserved Kirchhoff / Hagen-Poiseuille shuttle streaming, and superlinear Tero et al. (2007) conductivity reinforcement self-assemble, prune, and pulse an adaptive golden arterial network linking five hydrated oat-flake nutrient hubs.

[Watch the 12-second film](physarum.mp4?raw=1) · [Frozen brief](brief.md) · [Blind visual selection](selection.md) · [Readable winner](v2.js) · [Published compact sketch](attempt-1.txt) · [Verification ledger](result.json)

![Intact Physarum vs Severed-Feedback Control across 720 frames](comparison.jpg)

## Embodied Biomechanics & Vascular Physics

- **Crossing-free irregular planar vascular mesh (`1,950` nodes, `5,688` curved organic edges inside a crisp `R = 183 px` circular Petri dish)**: Perturbed triangular lattice with deterministic organic perpendicular midpoint bends eliminates 90° Manhattan grid bias while keeping exact sparse planar connectivity.
- **Conserved Kirchhoff / Hagen-Poiseuille shuttle-streaming solver**: Five asymmetric hydrated oat-flake droplets diffuse a live chemoattractant field $C_i(t)$ across the wet agar. Once contacted by the advancing ruffled protoplasmic lamellipodium (`200 × 200` continuous Shepard-interpolated dark-field sheet), the inoculum and engulfed nutrient hubs oscillate with incommensurate peristaltic phases ($\omega \approx 3.05\text{ rad/s}$, ~`2.06s` shuttle reversal period, strictly balanced $\sum_i S_i \equiv 0$). Each frame solves $\sum_j (D_{ij}/L_{ij})(p_i - p_j) = S_i$ via 84 sweeps of guaranteed-convergent in-place CSR Gauss-Seidel SOR (`ω_sor = 1.68`), achieving `0.00446` final relative Kirchhoff conservation error (`max sampled 0.02517`).
- **Tero, Kobayashi & Nakagaki (2007) Murray-law reinforcement & pruning**: Every active edge adapts via $\frac{dD_{ij}}{dt} = \alpha\,\frac{|Q_{ij}|^\mu}{Q_0^\mu + |Q_{ij}|^\mu} - \gamma\,D_{ij}$ ($\mu = 1.92$, $Q_0 = 0.36$, $\gamma = 1.08$). Superlinear competition thickens `849` nutrient-transport arteries (`maxD = 3.247`, Hagen-Poiseuille visual radius $r \propto D^{0.44}$) while pruning **`79.18%`** (`4,504 / 5,688`) of redundant capillaries (`Gini = 0.8659`, **`84.71%`** of total flux carried by the top 10% arteries, peaking at `87.70%` at `f=480`). Retracting peripheral cytoplasm leaves translucent wet extracellular slime trails on the dark agar while `520` tangent-aligned glowing streaks visibly shuttle forward and reverse at exact Poiseuille velocity $v_e \propto Q_e / \sqrt{D_e}$.

## Observation-Led Iteration (`v1` → `v2`) & Published Compact Sketch

In [`v1.js`](v1.js) (`1,247` nodes, `3,607` edges, `120 × 120` agar buffer, milder pruning $\mu = 1.55$), nascent high-conductance frontier edges exposed triangular wireframe borders, mild decay (`0.58`) saturated the interior into a congested yellow mat (`43.3%` pruned, `Gini = 0.690`), and the `120 × 120` rim appeared pixelated. Upgrading to [`v2.js`](v2.js) (`1,950` nodes, `200 × 200` continuous ruffled fan-sheet, crisp `400 × 400` anti-aliased glass Petri rim, sharper $\mu = 1.92$ pruning, tangent-aligned flow streaks) won unanimous `clear` blind `Swap-Pair` selection on **all 4 axes in both presentation orders**.

| Candidate | Raw / X-Weighted Length | Fits 280? | Fidelity vs `v2.js` (720 frames) | Median Draw (Chrome) | Status |
| --- | --- | --- | --- | --- | --- |
| [`attempt-1.txt`](attempt-1.txt) | `10952` / **`10956`** | No | **720/720 PNGs 100% byte-identical** (`0` max error on `eD`, `eQ`, `nM`, `nC`) | **`38.8 ms`** | **Published** (1/2 compact slots used) |

Ordinary p5.js playback of [`attempt-1.txt`](attempt-1.txt) matched all 6 sampled reference frames (`1, 97, 193, 360, 540, 720`) byte-for-byte with zero errors.

## Causal Ablation Control (`FEEDBACK = 0`)

Severing **only** two-way Hagen-Poiseuille flux-conductivity feedback and chemotactic nutrient guidance (`J = 0` in [`attempt-1.txt`](attempt-1.txt)) keeps the exact same irregular mesh, initial inoculum, five diffusing oat droplets, peristaltic clock, conserved Kirchhoff pressure solve, isotropic spreading, and optical rendering ([`check-physarum.mjs`](check-physarum.mjs)):

| Metric (720 frames / 12s) | Intact **Physarum** (`FEEDBACK = 1`) | Severed Control (`FEEDBACK = 0`) |
| --- | --- | --- |
| Frame 1 exact PNG comparison | Identical (`meanRgbL1 = 0.00000`) | Identical (`meanRgbL1 = 0.00000`) |
| Conductivity Gini inequality (`f=1 → f=720`) | `0.1403 →` **`0.8659`** | `0.1403 →` **`0.0000`** |
| Pruned capillaries (`eD < 0.045`) | **`4,504 / 5,688` (`79.18%`)** | **`0 / 5,688` (`0.00%`)** |
| Thickened arterial trunks (`eD > 0.6` / `maxD`) | **`849` / `3.247`** | **`0` / `0.200`** |
| Top-10% arterial flux concentration | **`84.71%`** (peak **`87.70%`**) | **`37.44%`** |
| Staggered discovery of 5 oat hubs (frames) | **`[131, 136, 172, 257, 328]`** (`2.2–5.5s`) | `[154, 166, 224, 313, 359]` (`2.6–6.0s`) |
| Kirchhoff conservation relative residual (`f=720`) | **`0.00446`** | **`0.00492`** |
| Layer-1 vitality (`scripts/check-vitality.mjs`) | `overallL1 = 0.0381`, `varRet4x = 0.839` (PASS) | `overallL1 = 0.0311`, `varRet4x = 0.762` (PASS) |

## Blinded `Swap-Pair` Full-Video Evaluation (8 Isolated Threads)

Every comparison ran in both orders (`_fwd`, `_rev`) across fresh isolated read-only `blind-physics-video-judge` threads (built-in Gemini family; single-family pending `/swarm` built-in Claude audit — cumulative session record **36 / 37 consistent pairs, `2.7%` order-split rate across 74 threads**):

| Pairwise Comparison | `_fwd` Verdict | `_rev` Verdict | Per-Axis Consensus (`phys / arc / mat / poise`) |
| --- | --- | --- | --- |
| Selection: `v2` vs `v1` | `v2` (clear) | `v2` (clear) | **`v2`** (`v2 / v2 / v2 / v2`) |
| Causal ablation: **Physarum** vs Severed Control | Intact (clear) | Intact (clear) | **Intact** (`Intact / Intact / Intact / Intact`) |
| Archive benchmark #1: **Physarum** vs **Pelagia** (`7888`) | **Physarum** (clear) | **Pelagia** (slight) | **Split (`conflict`)** — **`Phys / Phys / split(tie,Pel) / split(Phys,Pel)`** |
| Archive benchmark #2: **Physarum** vs **Suminagashi** (`3259`) | **Suminagashi** (clear) | **Suminagashi** (clear) | **Suminagashi** (`Sumi / Phys / Sumi / Sumi`) |

## Honest Scientific Breakthrough & Design Implications for Rung 4

1. **First organism to outscore Pelagia on both `felt_physics` and `temporal_arc` unanimously — and first study to beat Suminagashi unanimously on `temporal_arc`!** Across both presentation orders, independent blind judges ranked **Physarum** strictly ahead of **Pelagia** on felt physical causality and 12-second developmental arc (driving a razor-close overall split: `Physarum clear` in `_fwd` vs `Pelagia slight` in `_rev`), and strictly ahead of **Suminagashi** on `temporal_arc` in both orders (`p4_fwd` + `p4_rev` 4/4 identical per-axis votes!).
2. **Exact structural bottleneck diagnosed across three independent blind threads (`p3_rev`, `p4_fwd`, `p4_rev`)**:
   - **Discrete mesh parallel-striping & jagged polylines**: Bundled arteries running across parallel edges of an underlying irregular triangulation create visible parallel-stripe corridors and subtle angular bends instead of smooth, coalesced biological trunks.
   - **Murky mottled residual haze**: The low-contrast amber-brown `nTrail` glow after `00:06` muddied the dark-field agar contrast compared to Suminagashi's pristine fluid gradients.
   - **Residual frontier mesh facets**: Faint triangular lattice edges still peeked through the expanding margin during early growth.
3. **Direct synthesis for Rung 4 (Continuum Self-Organizing Organism — Mass-Conserving Flow-Lenia / Continuum Chemotactic Morphogenesis)**: Discrete meshes gave us winning living morphogenesis (`temporal_arc` > Suminagashi), while pixel-level `400 × 400` continuum PDEs gave Suminagashi unbeaten `materiality` and `visual_poise`. Moving the organism itself onto a **pure continuous `400 × 400` / `200 × 200` mass-conserving PDE field** (zero discrete mesh edges, zero parallel striping, zero faceted fronts) directly fuses both strengths to challenge **Suminagashi** across all four axes.

## Reproduction

```sh
node scripts/check-length.mjs experiments/physarum-plasmodium-v1/attempt-1.txt
node experiments/physarum-plasmodium-v1/check-physarum.mjs
node scripts/check-vitality.mjs --strict experiments/physarum-plasmodium-v1/physarum.mp4
```
