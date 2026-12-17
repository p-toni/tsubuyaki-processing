# Ladder H2 — `Pelagios`: Unified 3D Coupled Wave-PDE ↔ Embodied RFT Swimmer (`<= 1,800 B`)

**Status:** Frozen before `v1.js` / `Run 0`. Never edit post hoc.

## Scientific Objective
Bridge the final structural divide in the project — continuous PDE optical fields (`Caustica`, `Genesis3D`) vs. articulated embodied living organisms (`b3-serpent`, `Phyla`) — inside **ONE `<= 1,800 B` WebGL2/GLSL `micro-law`** where an articulated 3D undulating sea-serpent (`18` inextensible spine nodes, 3D Gray & Hancock RFT with true vertical pitch undulation) **bidirectionally exchanges momentum and energy with a live 2D damped wave PDE (`64 × 64` grid)** whose refracted Snell optical caustics and surface ripples are **100% causally born from the living body** (zero procedural fake caustics).

Then run an unattended `8–10` iteration `scripts/run-experiment.mjs` `scalar` autoresearch session hardened with our post-`H03` locks (`--run0` relative kinematic retention, deterministic optical anti-clipping / luminance-inflation floor, throttled structural-glitch veto, and mandatory Gemini native-MP4 `record-video-guard` promotion gate).

## Visual & Aesthetic Guardrails (Calibrated to `M02`, `L01 Atoll`, `G03`, `H03`)
- **Calm negative space (`Atoll L01` fix):** The tidal pool begins completely still and dark slate-jade at `t = 0`; luminous champagne-gold Snell optical caustics and gentle surface ripples erupt *only* where the swimming serpent's Kelvin wakes propagate and reflect off the circular rim.
- **Full 3D living craft (`H03` fix):** Preserve genuine 3D vertical pitch undulation (`ySpan >= 0.12`), smooth-min jade/gold dorsal-fin silhouette, true multi-step 3D raymarched cast shadow onto the seabed, and soft roll-off tonemapping (`highlightClipFrac <= 0.03`, no white-hot clipping blowout).

## Locked Hard Gates (SHA-256 Verified Every Run)
1. **Complexity:** `tier ∈ {micro-law, tweet}`, `gzipBytes <= 1,800 B`, `tokenCount <= 4,500`, `isPureMinification: false` vs `v1.js`.
2. **Live-Executed 5-Regime Grade-1 Verifier (`check-law.mjs`, SHA-256 locked + `--run0` relative locks):**
   Executes the actual candidate `law.js` inside `node:vm` across `720` frames × `5` physical regimes:
   - `(IMPULSE=1, ANISO=1, BODY_TO_FIELD=1, FIELD_TO_BODY=1)` (**intact coupled**):
     - `N >= 16` articulated 3D spine nodes, `bodyLen >= 1.8`, `0` NaN/Inf
     - Inextensible links (`maxLenErr < 0.05`), above floor (`minY > 0.2`), inside basin (`maxR < 2.25`)
     - Genuine 3D vertical pitch (`ySpan >= 0.10`, and relative `--run0`: `ySpan >= 0.75 * run0.intact.ySpan`)
     - Substantial swimming arc (`totalPath_px >= 350 px`, and relative `--run0`: `totalPath_px >= 0.80 * run0.intact.totalPath_px`)
     - Non-trivial live PDE wave excitation (`maxWaveAmp >= 0.05`, `lateWaveRms >= 0.004`, finite bounded energy `maxWaveAmp < 4.0`)
   - `(IMPULSE=1, ANISO=1, BODY_TO_FIELD=0, FIELD_TO_BODY=1)` (**severed body→field ablation**):
     - Wave PDE remains exact flat zero (`maxWaveAmp === 0`, `lateWaveRms === 0`) — proving 100% of waves & caustics originate causally from the body.
   - `(IMPULSE=1, ANISO=1, BODY_TO_FIELD=1, FIELD_TO_BODY=0)` (**severed field→body ablation**):
     - Wave PDE still excites (`maxWaveAmp >= 0.05`), AND intact coupled trajectory diverges measurably from one-way uncoupled trajectory (`fieldFeedbackDisp_px >= 12 px` OR `fieldFeedbackPitchDelta >= 0.012`) — proving true two-way hydrodynamic reciprocity.
   - `(IMPULSE=1, ANISO=0, BODY_TO_FIELD=1, FIELD_TO_BODY=0)` (**isotropic drag / Newton's 3rd Law test**):
     - Exact zero propulsion (`netDisp3D_px < 1e-4 px`) while still genuinely undulating (`maxNodeMotion_px > 20 px`).
   - `(IMPULSE=0, ANISO=1, BODY_TO_FIELD=1, FIELD_TO_BODY=1)` (**frozen muscular wave**):
     - Exact zero body motion (`0.000000 px`) AND exact zero wave excitation (`maxWaveAmp === 0`).
3. **Hardware WebGL2, Strict Vitality & `H03` Optical Anti-Clipping Locks:**
   - `720` frames @ `60` fps, `0` errors, `drawMsMedian <= 16.6 ms`; `--strict` vitality `0/0` intact and collapses under `IMPULSE=0`.
   - `H03` optical locks vs Run 0 (`highlightClipFrac <= max(run0+0.02, 0.03)`, `meanLuma <= run0+0.07`, `p95Luma <= run0+0.10`, `scale1x >= 0.75*run0`, `varianceRetention4xTo1x >= 0.92`).
4. **Native-Video Gemini MP4 Promotion Gate (`record-video-guard`):** Required before `finalize --merge` against Run 0.
5. **Human Exit Gate:** SHA-256-sealed blind human ballot pitting Ladder H2 **`Pelagios`** against **Run 0 `b3-serpent` (`1,796 B`)**, **`Caustica` (`1,795 B`)**, and **`Genesis3D · mitosis` (`1,800 B`)**.
