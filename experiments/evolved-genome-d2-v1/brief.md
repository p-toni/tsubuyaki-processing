# Frozen Brief — Ladder D Milestone D2: `Lagomorph` (`experiments/evolved-genome-d2-v1/`)

**Goal:** Honestly answer the user's falsification challenge — *"What if I want to see a rabbit — is pure math capable of generating it?"* — by proving the exact factorization **Universe = Fixed Physics Law (`<= 1,800 B`) × Compact Evolved Genome (`K(Genome)`)** without smuggling a single hardcoded rabbit coordinate or scripted hopping path into the runtime engine.

## Strict Law / Genome Separation
1. **Immutable Fixed Physics & Optical Engine (`engine.js`, `<= 1,800 B` canonical gzip):**
   - Knows **zero** species anatomy (no hardcoded rabbit head, ears, tail, limbs, or scripted hop arcs).
   - Decodes ANY external quantized developmental genome `G` consisting of `M` articulated modules (`6` uint8 bytes per node: `[parent, restAngle, restLen, radius, muscleAmp, musclePhase]`) into a generic soft-body articulated tree of mass nodes connected by elastic bone rods and 3-body angular muscle springs.
   - Integrates real Newtonian mechanics (`dt = 1/300 s`, 5 substeps/frame): gravity `-g`, exact Newton's 3rd Law pairwise bone elasticity + damping, exact momentum-conserving 3-body hinge muscle torques driven by a global CPG oscillator (`IMPULSE` switch), ground normal restitution (`y >= r`), and **symmetric Coulomb ground-reaction friction** (`FRICTION` switch).
   - Renders the articulated soft body in hardware WebGL2 via a smooth-minimum (`smin`) capsule metaball heightfield with 2.5D porcelain/clay shading, backlit subsurface scattering through thin appendages, live soft ground contact shadow, and smoothly tracked studio floor.
2. **Offline Evolutionary Discovery (`evolve-genomes.mjs`):**
   - Deterministic seeded `(μ + λ)` evolutionary strategy evaluated directly against the exact Newtonian physics step of `engine.js`, logging generation-by-generation fitness in `evolution-log.json`.
   - **`G48` (`48 B`, `8` nodes):** Open-ended locomotion fitness only (forward hopping travel + airborne phase + upright stability) — discovers an emergent physical hopper with zero anatomical target.
   - **`G96` (`96 B`, `16` nodes):** Co-evolved locomotion + lagomorph silhouette fitness — discovers a compact `96`-byte developmental genome whose embodied bounding body plan is recognizable as a hopping rabbit while obeying 100% Newtonian ground-reaction physics.

## Preregistered Hard Gates
1. **Strict Engine Immutability & Complexity:**
   - Single `engine.js` with `tier === "micro-law"`, **`gzipBytes <= 1,800`**, combined JS+GLSL tokens `<= 4,500`, `isPureMinification: false` vs readable `v1.js`.
   - Identical `engine.js` SHA-256 drives BOTH `G48` (`48 B`) and `G96` (`96 B`) with zero code edits.
2. **Performance:** Hardware WebGL2 via `scripts/render-p5-webgl.mjs`, `720` frames @ `400×400` 60 fps, `0` errors, `drawMsMedian <= 2.0 ms`.
3. **Vitality (`check-vitality.mjs --strict`):** `pass: true`, `0` vetoes, `0` warnings for BOTH `G48` and `G96`; passive `IMPULSE = 0` control fails vitality (`DEAD_STATIC` or `LATE_FREEZE`).
4. **Grade-1 Physics, Conservation & Evolution Verifier (`check-lagomorph-law.mjs`):**
   - Zero `NaN` / blowup across full 720-frame rollouts for `G48`, `G96`, `IMPULSE = 0`, and `FRICTION = 0`.
   - **Exact Newtonian Horizontal Momentum Conservation (`FRICTION = 0`, muscles firing at 100%):** `|cmX_final - cmX_init| < 1e-6` (`0.00 px` scripted translation — proves 100% of forward locomotion comes from real ground-reaction forces).
   - **Genuine Ballistic Hopping (`IMPULSE = 1, FRICTION = 1`):** `travelX >= 300 px`, `airborneFrac >= 0.12`, and `hopCount >= 4` for BOTH `G48` and `G96`.
   - **Passive Ablation (`IMPULSE = 0`):** `airborneFrac === 0` and `|travelX| < 20 px`.
   - **Verified Evolution:** Strictly positive evolutionary fitness gain from Gen 0 to final Gen logged in `evolution-log.json` for BOTH `G48` and `G96`.
5. **Blind Dual-Family Swap-Pair & Blind Semantic Naming:**
   - `G96` MUST sweep its `IMPULSE = 0` control **`4/4` clear (`0` flips)** across Gemini native MP4 + Claude 1-fps strips.
   - Both `G48` and `G96` undergo a **blind semantic naming test** (*"What creature, object, or phenomenon does this look like?"*) with zero hints, plus `G96` faces `Vortica` (`1,791 B`) blindly on the consolidated human ballot.
