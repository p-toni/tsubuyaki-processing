# Suminagashi — Conserved Incompressible Continuum Flow (`continuum-flow-v1`)

Sixteen regularized point vortices evolve under exact **Kirchhoff-Routh circular-basin incompressible Euler dynamics** inside a ceramic marbling bath (`R = 182 px`), continuously advecting 14 concentric Japanese *suminagashi* pigment bands (Prussian sumi, charcoal ink, slate indigo, mist celadon, warm archival water, and terracotta-ochre core ribbons) across native `400 × 400` pixels via **clamped 2nd-order MacCormack (BFECC) semi-Lagrangian transport**.

[Watch the 12-second film](suminagashi.mp4?raw=1) · [Frozen brief](brief.md) · [Blind visual selection](selection.md) · [Readable winner](v2.js) · [Published compact sketch](attempt-1.txt) · [Verification ledger](result.json)

![Intact Suminagashi vs Frozen-Vortex Control across 720 frames](comparison.jpg)

## Physics & Mathematical Law

- **Exact incompressibility (`∇·u ≡ 0`) & exact circular no-penetration (`u·n ≡ 0` on `|z| = R`)**: Each vortex $(x_k, y_k)$ with conserved circulation $\Gamma_k$ and Krasny core $\delta = 28\text{ px}$ is paired with its exact hydrodynamic mirror image at $z_k^* = (R^2 / |z_k|^2)\, z_k$ with circulation $-\Gamma_k$ and scaled core $\delta_*^2 = (R^2 / |z_k|^2)\, \delta^2$. On the circular basin wall $|z| = R$, $|z - z_k^*|^2 + \delta_*^2 = (R^2/|z_k|^2)(|z - z_k|^2 + \delta^2)$, making the streamfunction $\psi$ identically constant on the rim even with finite Krasny smoothing.
- **Measured conservation & invariants (`node experiments/continuum-flow-v1/check-flow.mjs`)**:
  - Total circulation: $\sum \Gamma_k = +6.200609$ (conserved across all 720 frames).
  - Worst boundary normal velocity $\max_{|z|=182} |\mathbf{u}\cdot\mathbf{n}| = 4.996 \times 10^{-16}$ (IEEE-754 machine zero across 128 boundary probes over all 720 frames).
  - Worst interior divergence $\max |\partial_x u + \partial_y v| = 3.33 \times 10^{-12}$.
  - Maximum vortex radius across 720 frames: `181.304 px < 182 px` (zero escapes).
- **Optical marbling without polygon fracture**: In `v1.js`, forward Lagrangian polygon rings hit the `1600`-vertex subdivision cap around `00:04.5` under exponential Lyapunov stretching and fractured into straight chords. In `v2.js` (selected unanimously `clear` in both blind `Swap-Pair` orders across all four axes), native `400 × 400` clamped MacCormack/BFECC RGB advection eliminates polygon tearing completely while softly feathering sub-pixel tendrils like real ink floating on water.

## Published Compact Sketch & Length Honesty

Under our clarified north star — **turning compact math into beautiful, sustained physics; 280 characters as an elegance benchmark, not a truncation axe** — both compact attempts preserved the full 16-vortex circular-basin Kirchhoff-Routh physics and 400 × 400 clamped MacCormack optics rather than stripping optical marbling into bare primitives:

| Candidate | Raw / X-Weighted Length | Fits 280? | Pixel Fidelity vs `v2.js` (720 frames) | Median Draw (Chrome) | Status |
| --- | --- | --- | --- | --- | --- |
| [`attempt-1.txt`](attempt-1.txt) | `3255` / **`3259`** | No | **720/720 PNGs 100% byte-identical** (`0` px vortex err) | **`59.8 ms`** | **Published** |
| [`attempt-2.txt`](attempt-2.txt) | `3052` / `3056` | No | `6/7` exact sampled (`<= 1/255` on 1 byte at frame 540) | `250.1 ms` (4.2× slower via p5 `min/max/mag`) | Retained alternative |

Ordinary p5.js playback of [`attempt-1.txt`](attempt-1.txt) matched all 6 sampled reference frames (`1, 97, 193, 360, 540, 720`) byte-for-byte with zero errors.

## Causal Ablation Control (Frozen `t = 0` Vortices)

Severing **only** nonlinear mutual vortex self-advection (`K(.5),K(.5)` removed, holding all 16 vortices fixed at their exact `t = 0` coordinates while preserving the exact `t = 0` divergence-free circular-basin velocity field, clamped MacCormack pigment advection, initial concentric rings, and rendering):

| Frame (`s`) | Intact RMS Vortex Disp (`px`) | Intact Velocity Field Shift (`L2`) | Control Vortex Disp / Field Shift | Matched RGB `L1` (Intact vs Control) |
| --- | --- | --- | --- | --- |
| `1` (`0.02s`) | `0.00` | `0.0000` | `0.00` / `0.0000` | **`0.00000`** (byte-identical) |
| `97` (`1.62s`) | `50.93` | `0.6186` | `0.00` / `0.0000` | `0.12376` |
| `289` (`4.82s`) | `130.89` | `0.9145` | `0.00` / `0.0000` | `0.17264` |
| `480` (`8.00s`) | `163.93` | `1.0066` | `0.00` / `0.0000` | `0.16459` |
| `720` (`12.00s`) | `187.31` (max `304.72`) | `0.9620` | `0.00` / `0.0000` | `0.15583` |

- **Layer-1 vitality contrast (`scripts/check-vitality.mjs`)**: Intact Suminagashi sustains unbroken kinetic energy from start to finish (`early/mid/late = 0.0893 / 0.0910 / 0.0913`, **`lateToPeakRatio = 1.000`**, `secondHalfNoveltyL1 = 0.0880`, `spikiness = 1.06`, `varRet4x = 0.928`), whereas the frozen-vortex control winds monotonically into two pinned horizontal bullseyes and steadily slows down (`early/mid/late = 0.0714 / 0.0539 / 0.0405`, **`lateToPeakRatio = 0.567`**, `secondHalfNoveltyL1 = 0.0545`, `spikiness = 1.53`).

## Blinded `Swap-Pair` Full-Video Evaluation (8 Isolated Threads, 0 Flips)

Every pairwise comparison ran in both presentation orders (`_fwd` and `_rev`) in fresh isolated read-only `blind-physics-video-judge` threads (built-in Gemini family, previously qualified `21/21` consistent in [`video-judge-qualification-v1`](../video-judge-qualification-v1/README.md); single-family pending `/swarm` built-in Claude audit):

| Pairwise Comparison | `_fwd` Verdict | `_rev` Verdict | Consensus (`felt_physics / temporal_arc / materiality / visual_poise`) |
| --- | --- | --- | --- |
| Readable selection: `v2` vs `v1` | `v2` (clear) | `v2` (clear) | **`v2`** (`v2 / v2 / v2 / v2`) |
| Causal ablation: **Suminagashi** vs Frozen-Vortex Control | Intact (clear) | Intact (clear) | **Intact** (`Intact / Intact / Intact / Intact`) |
| Archive benchmark #1: **Suminagashi** vs **Thirst** (`634`) | Suminagashi (clear) | Suminagashi (clear) | **Suminagashi** (`4/4` axes) |
| Archive benchmark #2: **Suminagashi** vs **Shoal warm sumi-e** (`1133`) | Suminagashi (clear) | Suminagashi (clear) | **Suminagashi** (`4/4` axes) |

## Honest Limits

- At `3,259` weighted characters, the native `400 × 400` MacCormack pixel solver is much longer than a standard 280-character post (though structurally compact for a complete circular-basin Biot-Savart + 2nd-order BFECC pigment renderer).
- Blinded video verdicts come from the single qualified built-in Gemini family (awaiting a `/swarm` run to add the independent built-in Claude second seat and human Set C calibration).
- Repeated semi-Lagrangian resampling gently feathers the sub-pixel filaments in the final three seconds (`00:09`–`00:11`).

## Reproduction

```sh
node scripts/check-length.mjs experiments/continuum-flow-v1/attempt-1.txt
node experiments/continuum-flow-v1/check-flow.mjs
node scripts/check-vitality.mjs experiments/continuum-flow-v1/suminagashi.mp4
```
