# Selection & Iteration Log — `Lagomorph` (`experiments/evolved-genome-d2-v1/`)

## Core Hypothesis Tested
Can **one immutable `<= 1,800 B` Newtonian articulated physics + 3D ceramic rendering engine (`engine.js`, ZERO hardcoded rabbit coordinates or scripted hop arcs)** generate a recognizable hopping rabbit solely when paired with a **compact offline-evolved byte genome (`96 B`)**, while an open-ended pure-locomotion genome (`48 B`) on the **exact same engine** evolves an abstract biomorphic hopper?

## Observation-Led Iterations
1. **Physics First-Principles Scaling (`v1` prototype -> proximal-muscle torque law):**
   - Naive torque scaling `(r_i / 11)^2` left slender hind ankles `9×` weaker than the haunch (`hopLift = -0.1 px`).
   - Replacing distal scaling with vertebrate **proximal-distal geometric-mean torque scaling `sqrt(r_p * r_i)`** immediately unlocked explosive ballistic leaps (`+28.8 px` CM lift, `+27.1 px` full foot clearance) while keeping slender ear tips naturally supple and floppy under pure Newtonian inertia — while preserving **exact `0.000000 px` horizontal momentum conservation under `FRICTION = 0`** across all 720 frames.
2. **Evo-Devo Ontogenetic Search (`evolve-genomes.mjs`):**
   - Naive flat 96-byte ES merged twin ears into one triangle wedge (`rawIoU = 0.755`) and only evaluated 480 frames, allowing the gait to slump after `t = 8s`.
   - Introducing **ontogenetic developmental stages** (core `0..5` → limbs `6..11` → twin ears `12..15` → full polish) with `2.2×` negative-space precision penalty + **full 720-frame cyclic gait evolution with metabolic energy regularization (`-28 * sum(amp^2)`)** evolved from 100% random bytes (`Gen 0 rawIoU = 0.290`) to **`rawIoU = 0.885`**, **`925.5 px` forward Newtonian travel**, **`19` ballistic hops**, **`maxTilt = 0.599 rad`** (upright across all 12 seconds), and passive rest balance (`IMPULSE = 0`: `-1.33 px`, `0` hops, `LATE_FREEZE` vitality fail).
3. **Optical Craft (`2.5D` heightfield -> True 3D Sphere-Traced Smooth-Capsule Ceramic):**
   - Inspecting the initial 2.5D medial-axis heightfield revealed sharp origami ridge creases and pale-on-pale figure-ground contrast.
   - Rebuilding the shader as a **bounding-sphere-culled true 3D sphere-traced smooth-union capsule raymarcher** with 4-tap tetrahedron normals, 3D soft ground shadows, 3D backlit ear subsurface translucency, and a cool misty celadon-slate studio horizon elevated the silhouette into a museum-grade 3D porcelain sculpture running at **`0.1 ms` median draw** inside **`1,772 B` canonical gzip** (`-28.61%` vs `v1.js`, `isPureMinification: false`).

## Blind Dual-Family Verification & Zero-Hint Semantic Naming
- **Control Swap-Pair (`G96` vs `IMPULSE = 0`):** **`4/4` clear (`0` flips)** across Gemini native MP4 (`2/2` clear) + Claude 1-fps strips (`2/2` clear).
- **Zero-Hint Blind Semantic Naming (*"What creature, object, or phenomenon does this look like?"*):**
  - **`G48` (`48 B`, zero silhouette target):** Gemini = **`"squirming blob"`**; Claude = **`"Hopping blob"`**
  - **`G96` (`96 B`, Evo-Devo + Newtonian gait):** Gemini = **`"Hopping rabbit"`**; Claude = **`"Hopping bunny"`**

## Unsealed Blind Human Ballot (`ladder-d-ballot.json`, SHA-256 `3183eb78...`: `OK`)
- **Blind Zero-Hint Semantic Naming:**
  - `S01` (`G48`, `48 B`): **`"something moving"`** (matches AI non-species verdict).
  - `S02` (`G96`, `96 B`): **`"something moving"`** (**did NOT trigger spontaneous human rabbit recognition**, reversing both Gemini `"Hopping rabbit"` and Claude `"Hopping bunny"`!).
- **Blind Face-Off (`D03`, `Lagomorph G96` vs `Vortica`):** **`Vortica` (`clear`)** retained its overall 3D `micro-law` crown.

## Verdict
**HONEST `HUMAN_SEMANTIC_BOUNDARY_NOT_REACHED_AT_96B` VERDICT:** The physics factorization (`1,772 B` zero-anatomy Newtonian engine, `0.000000 px` frictionless drift, `925.5 px` / `19` evolved hops, `4/4` clear vs `IMPULSE = 0`) succeeded cleanly, while the blind human ballot established an empirical lower bound: `96 B` of uniform-material smooth metaballs crosses the *AI* rabbit-recognition threshold (`2/2` AI families) yet falls **below** the *human* spontaneous semantic threshold (`K_human(rabbit) > 96 B` or requires richer optical/surface cues such as eyes, fur/ear contrast, and crisper limb articulation).
