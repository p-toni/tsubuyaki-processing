# Ladder C World C2 — `Atoll` (`experiments/reef-caustics-hybrid-v1/`)

**FormalGen cross-domain two-way multi-physics WebGL2/GLSL micro-law: anisotropic Gray-Scott coral morphogenesis (World 1) bidirectionally coupled to 2D shallow-water capillary wave optical caustics (World 3) inside a single 4-mode shader at `0.1 ms` / frame.**

![Comparison Sheet: Suminagashi vs Atoll](comparison.jpg)
*(Top: `Suminagashi` (1,065 B); Bottom: `Atoll v2` (1,742 B coupled coral morphogenesis + shallow-water optical caustics); frames 1, 180, 360, 540, 720.)*

## Headline Metrics (`v2.js` → `atoll.mp4`)

- **Complexity (`check-complexity.mjs`):** `1,742 B` canonical gzip (`tier: "micro-law"`, `isPureMinification: false` vs `v1.js`: `-23.33%` gzip, `-22.84%` JS tokens), `456` JS tokens / `2,144` combined JS+GLSL tokens.
- **Performance (`WebGL 2.0`, 400×400 @ 60 fps, 720 frames):** `0.1 ms` median draw (`0.2 ms` p95) for `11` coupled GPU PDE substeps + optical refraction composite, `0` errors.
- **Grade-1 Bidirectional Hybrid Verifier (`check-hybrid-law.mjs`):** 9/9 pass — monotone diffusion (`maxLambda = 0.192 <= 0.25`), wave CFL stability (`C2 = 0.36 <= 0.45`), `38.56×` coral expansion (`1.69% → 65.06%`), true wave dissipation (`freeDecayRatio = 0.0786 < 0.5`), verified **two-way cross-domain coupling** (`REEF_WAVE = 1` vs `0`: `coralCouplingDelta = 0.04372 >= 0.015`, `waveCouplingDelta = 0.17733 >= 0.025`), and exact `0` coral growth & `0` wave energy under `COUPLING = 0`.
- **Vitality (`check-vitality.mjs --strict`):** `pass: true`, `0` vetoes, `0` warnings (`secondHalfNoveltyL1 = 0.07374`, `varianceRetention4xTo1x = 0.894`); `COUPLING = 0` control fails with `DEAD_STATIC`.
- **Blind Dual-Family Swap-Pair (`selection.md`):** Swept `COUPLING = 0` control **4/4 clear** (`0` flips) and passed vs `Suminagashi` cleanly (Claude `sumi_a` `slight` + unanimous **`2/2` `materiality` wins**; Gemini `sumi_b` `life` tie).
- **Blind Human Face-Off ([`ladder-c-pareto-ballot.json`](../volumetric-vortex-3d-v1/ladder-c-pareto-ballot.json): `OK`):** In `L01` (`Atoll` vs World 3 `Caustica`), human judgment preferred **`Caustica` (`clear`)** — confirming that focused high-memory single-domain caustics with open water beat denser two-PDE hybrids unless optical breathing room is preserved.

## Files

- [brief.md](brief.md) — Frozen design brief.
- [v2.js](v2.js) — Promoted `1,742 B` `micro-law` winner (`atoll.mp4`).
- [v1.js](v1.js) — Readable baseline `lab-study` (`2,272 B`).
- [check-hybrid-law.mjs](check-hybrid-law.mjs) — Grade-1 dual-PDE CFL, dissipation, bidirectional `REEF_WAVE` coupling, and `COUPLING = 0` ablation verifier.
- [selection.md](selection.md) — Blind evaluation log.
- [result.json](result.json) — Structured metrics and SHA-256 hashes.
- [atoll.mp4](atoll.mp4) — 720-frame hardware WebGL2 render.
- [comparison.jpg](comparison.jpg) — 2×5 comparison sheet against `Suminagashi`.
