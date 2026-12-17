# Ladder H1 — Autonomous Semantic Compression of `b3-serpent` (`pi-autoresearch 2.0`)

**Status:** Frozen before Run 0. Never edit post hoc.

## Objective
Run 15 unattended iterations of the unified `scripts/run-experiment.mjs` loop in `scalar` mode (`minimize gzipBytes`, deterministic `--keep-on-tie` on `tokenCount`) starting from our Ladder G (`G03`, `Vortica`-dethroning) champion [`b3-serpent/law.js`](../modeb-unseen-g2-v1/b3-serpent/law.js) (`1,796 B`, `1,035` tokens).

- **Target:** Push canonical gzip from **`1,796 B` → `< 950 B`** (`~50%` genuine mathematical/algorithmic compression, `isPureMinification: false`) with zero weakening of locked physical invariants, strict vitality, or visual richness.

## Locked Hard Gates (SHA-256 Verified Every Run)
1. **Complexity & Anti-Minification:** `tier ∈ {micro-law, tweet}`, `gzipBytes <= 1,800`, `tokenCount <= 4,500`, `isPureMinification: false` vs `v1.js`.
2. **Live-Executed Grade-1 RFT Verifier (`check-law.mjs`, SHA-256 locked):** Executes the actual candidate `law.js` inside `node:vm` across 720 frames × 3 regimes (`(IMPULSE=1, ANISO=1)`, `(IMPULSE=1, ANISO=0)`, `(IMPULSE=0, ANISO=1)`), enforcing:
   - Both `globalThis.IMPULSE` and `globalThis.ANISO` switches present
   - `N >= 16` articulated 3D spine nodes and rest body length `>= 1.8` world units
   - Zero NaN/Inf across all frames and regimes
   - Link inextensibility `< 5%` max relative stretch error (intact & isotropic)
   - Body stays above seabed floor (`minY > 0.2`)
   - Substantial forward swimming (`netDispXZ_px >= 200 px`, `totalPath_px >= 250 px`)
   - Exact Newton's 3rd Law / isotropic drag cancellation (`ANISO=0`: `netDisp3D_px < 1e-4 px` AND `< 1%` of intact) while still genuinely undulating in place (`maxNodeMotion_px > 20 px`)
   - Frozen muscular wave (`IMPULSE=0`: exact `0.000000 px` COM & node motion)
   - Camera `C` smoothly tracks serpent COM (`|C_final - COM_xz_final| < 0.5`, `|C_final| >= 1.2`)
3. **Hardware WebGL2 & Strict Vitality:** `720` frames @ `60` fps, `0` errors, `drawMsMedian <= 16.6 ms`; `check-vitality.mjs --strict` passes (`0` vetoes, `0` warnings) on intact and collapses under `IMPULSE=0`.
4. **Fixed-`Run-0` Visual Non-Regression Guard (No AI Hill-Climbing):**
   - Deterministic multiscale floor: `scale1x >= 0.75 × run0.scale1x` and `varianceRetention4xTo1x >= 0.92`.
   - Blind bidirectional dual-timescale (`1 fps + 12 fps`) `Swap-Pair` pinned to **stationary `Run 0`**: reject as `checks_failed (VISUAL_REGRESSION)` ONLY if `Run 0` beats the candidate `2/2 clear` (`0` flips). Ties and `slight` pass.
5. **Human Exit Gate:** SHA-256-sealed blind human ballot comparing **Compressed Serpent** vs **Original `b3-serpent` (`1,796 B`)** and **Compressed Serpent** vs **`Vortica`**.
