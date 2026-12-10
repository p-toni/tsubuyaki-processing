# Frozen Brief — Ladder E Milestone E2: `Bilateria` (`experiments/bilateral-genome-e2-v1/`)

**Goal:** Empirically bracket the true human semantic recognition threshold **$96\text{ B} < K_{\text{human}}(\text{rabbit}) \le K_{E2}$** exposed by Ladder D2 (`Lagomorph G96` fooled both Gemini and Claude blindly yet read as `"something moving"` to a blind human) **without smuggling a single hardcoded rabbit coordinate or species feature into the runtime physics/rendering engine**.

## Strict Law / Genome Separation (`engine.js <= 1,800 B` Canonical Gzip)
1. **Zero-Anatomy Bilateral 3D Engine (`engine.js`):**
   - Keeps exact Newtonian sagittal-plane soft-body biomechanics (gravity, exact Newton's 3rd Law bone-length springs, exact momentum-conserving 3-body proximal-muscle hinge torques, symmetric Coulomb ground-reaction friction) so **`FRICTION = 0` still guarantees exact `0.000000 px` horizontal center-of-mass conservation**.
   - Extends the generic developmental gene from `6` bytes/node (`Lagomorph`) to **`8` bytes/node**: `[parent, restAngle, restLen, radius, muscleAmp, musclePhase, zLateral, pigmentMat]` — ZERO species assumptions!
   - **Bilateral Mirroring (`q.z = abs(p.z)` in GLSL):** Any node with `zLateral > 0` automatically develops as a symmetric Left/Right 3D pair (`±z`), giving true 3D bilateral ears, eyes, forelimbs, and hindlimbs while `zLateral == 0` stays on the sagittal midline (spine, skull, snout, tail).
   - **Per-Node Pigment/Material Blending (`pigmentMat ∈ [0..255]`):** Smoothly interpolates across a generic 4-stop biological material ramp (obsidian-ink dark gloss → warm fawn/terracotta coat → soft rose-apricot translucent tissue → snowy ivory matte) with tighter smooth-min (`k = 0.016`) and a subtle 3/4 gallery perspective camera so eyes, inner ears, limbs, and tail read crisply in 3D space.
2. **Offline Evolutionary Discovery (`evolve-genomes.mjs`):**
   - Deterministic seeded evolutionary search starting from 100% random bytes on ONE identical immutable `engine.js` SHA-256:
     - **`G64` (`64 B`, `8` nodes × `8 B`):** Open-ended locomotion fitness ONLY (zero anatomical or pigment target — proves zero hardcoded rabbit prior in `engine.js`!).
     - **`G160` (`160 B`, `20` nodes × `8 B`):** Co-evolved 3D bilateral morphology + per-node pigment distribution + sleek horizontal bounding gait (`maxTilt <= 0.42 rad`, forward-reaching leap, crisp ear/eye/tail/limb articulation!).

## Preregistered Hard Gates
1. **Strict Engine Immutability & Complexity:** Single `engine.js` with `tier === "micro-law"`, **`gzipBytes <= 1,800`**, combined JS+GLSL tokens `<= 4,500`, `isPureMinification: false` vs readable `v1.js`. Identical `engine.js` SHA-256 drives BOTH `G64` and `G160`.
2. **Performance:** Hardware WebGL2 via `scripts/render-p5-webgl.mjs`, `720` frames @ `400×400` 60 fps, `0` errors, `drawMsMedian <= 2.0 ms`.
3. **Vitality (`check-vitality.mjs --strict`):** `pass: true`, `0` vetoes, `0` warnings for BOTH `G64` and `G160`; passive `IMPULSE = 0` control fails `--strict` (`DEAD_STATIC` or `LATE_FREEZE`).
4. **Grade-1 Physics, Bilateral Conservation & Evolution Verifier (`check-bilateria-law.mjs`):**
   - Zero `NaN` / non-penetrating ground across full 720-frame rollouts for `G64`, `G160`, `IMPULSE = 0`, and `FRICTION = 0`.
   - **Exact Newtonian Horizontal Momentum Conservation (`FRICTION = 0`, muscles 100%):** `|cmX_final - cmX_init| < 1e-6` (`0.000000 px` drift!).
   - **Sleek Horizontal Ballistic Bounding (`IMPULSE = 1, FRICTION = 1`):** `travelX >= 350 px`, `airborneFrac >= 0.14`, `hops >= 6` for BOTH `G64` and `G160`, plus horizontal posture discipline `maxTilt <= 0.48 rad` on `G160`.
   - **Passive Ablation (`IMPULSE = 0`):** `airborneFrac === 0`, `hops === 0`, `|travelX| < 15 px`.
   - **Bilateral & Multi-Material Diversity Verified:** `G160` contains genuine off-midline `zLateral > 0` nodes AND multi-stop `pigmentMat` span `>= 180` bytes; strictly positive evolution gain logged in `evolution-log.json`.
5. **Blind Dual-Family & Blind Human Semantic Naming Test:**
   - `G160` sweeps `IMPULSE = 0` control **`4/4` clear (`0` flips)** across Gemini MP4 + Claude strips.
   - Zero-hint blind human spontaneous naming test on `S01`/`S02` (`G64` vs `G160` shuffled, zero priming words) — target: literal `"rabbit"` / `"bunny"` / `"hare"` on `G160` (bracketing $96\text{ B} < K_{\text{human}}(\text{rabbit}) \le 160\text{ B}$), plus `G160` vs `Vortica` face-off on the consolidated port-8790 ballot.
