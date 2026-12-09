# Ladder B World 1 — `Lichena` (`experiments/morpho-coral-webgl-v1/`)

**Non-Kirchhoff WebGL2/GLSL morphogenetic reaction-diffusion micro-law: anisotropic Gray-Scott coral-lichen growth with mineralization age stratification and 3D heightfield specular relief.**

![Comparison Sheet: Suminagashi vs Lichena](comparison.jpg)
*(Top: `Suminagashi` (1,065 B Kirchhoff fluid benchmark); Bottom: `Lichena v2` (1,133 B anisotropic Gray-Scott morphogenesis); frames 1, 180, 360, 540, 720.)*

## Headline Metrics (`v2.js` → `lichena.mp4`)

- **Complexity (`check-complexity.mjs`):** `1,133 B` canonical gzip (`tier: "micro-law"`, `isPureMinification: false` vs `v1.js`), `271` JS tokens / `1,426` combined JS+GLSL tokens.
- **Performance (`WebGL 2.0`, 400×400 @ 60 fps, 720 frames):** `0.1 ms` median draw (`0.2 ms` p95), `0` errors.
- **Grade-1 Verifier (`check-morpho-law.mjs`):** 8/8 pass — monotone 9-point anisotropic stencil (`maxLambda = 0.22848 <= 0.25`), strict `[0, 1]` bounds, `45.37×` area expansion (`1.14% → 51.72%`, preserving ~48% dark volcanic negative space), crisp ridge gradient `meanGradV = 0.0348`, and `controlMaxDelta = 0` under `COUPLING = 0`.
- **Vitality (`check-vitality.mjs --strict`):** `pass: true`, `0` vetoes, `0` warnings (`lateToPeakRatio = 0.912`, `secondHalfNoveltyL1 = 0.07863`, `varianceRetention4xTo1x = 0.913`); `COUPLING = 0` control fails with `DEAD_STATIC`.
- **Blind Dual-Family Swap-Pair (`selection.md`):** Swept `COUPLING = 0` control **4/4 clear** (`0` flips); **tied `Suminagashi` 1–1 on Claude strips** and **won `materiality` 2/2 on Gemini** (Suminagashi 2/2 clear overall) — passes all Ladder B gates.
- **Sealed Blind Human Face-Off ([`next-ladder-ballot.json`](../rung9-ecology-webgl-v1/next-ladder-ballot.json), `N03`):** **`Lichena` beat `Suminagashi` (`clear`, A > B)**.

## Files

- [brief.md](brief.md) — Frozen design brief.
- [v2.js](v2.js) — Promoted `1,133 B` `micro-law` winner (`lichena.mp4`).
- [v1.js](v1.js) — Readable baseline prototype (`1,460 B`).
- [check-morpho-law.mjs](check-morpho-law.mjs) — Grade-1 PDE CFL/bounds/growth/ablation verifier.
- [selection.md](selection.md) — Blind dual-family evaluation log.
- [result.json](result.json) — Structured metrics and SHA-256 hashes.
- [lichena.mp4](lichena.mp4) — 720-frame hardware WebGL2 render.
- [comparison.jpg](comparison.jpg) — 2×5 comparison sheet against `Suminagashi`.
