# Frozen Brief — Ladder F Milestone F2: `Phyla` (`experiments/phyla-evo-f2-v1/`)

**Goal:** Answer both human findings from Ladder E2 `Bilateria` (`S02 = "an ugly rabbit"` beating `Vortica` `clear`, vs `S01 = "two little salsiches jumping"`): prove that **ONE immutable `<= 1,800 B` zero-anatomy Newtonian 3D bilateral engine (`engine.js`)** can generate **BOTH sculptural organic beauty AND true multi-species biological universality across two completely distinct vertebrate phyla/classes** solely by swapping compact `<= 160 B` offline-evolved byte genomes — with ZERO hardcoded species anatomy in `engine.js`.

## Two Targeted Mathematical Upgrades Inside `<= 1,800 B` (Diagnosed Directly from `Bilateria`)
1. **Tapered Organic Capsules (`mix(min(rP, uA[i].w * 1.55), uA[i].w, h)`):** Pack BOTH parent radius `rP` (`fract(uP[i].w)`) and discrete pigment index `mv` (`floor(uP[i].w) / 63.0`) into `uP[i].w` — replacing blunt cylindrical pipe-stub limbs and hotdog-link ears with smooth, tapered organic anatomy while clamping `min(rP, r_i * 1.55)` so small surface organs (glossy eyes, dark nose) remain crisp pearls without cone bloat.
2. **Pre-`smin` 3D RGB Albedo Blending + Velvet Surface Shading:** Map `mv` through a generic 5-stop natural biological RGB pigment spectrum (`obsidian gloss → warm fawn/ochre → botanical emerald-jade → soft rose-coral → snowy ivory matte`) **before** polynomial `smin`, blending **3D RGB `al = mix(pal(mv), al, k)`** instead of a 1D scalar index — eliminating the false pink collar rings caused by 1D brown-to-white interpolation, paired with soft velvet Fresnel rim shading (`pow(1 - N·V, 3)`) and clean gallery ground contact.

## Three Distinct Genomes on ONE Identical Immutable `engine.js` SHA-256 (`0` Species Code)
1. **`G_rabbit` (`160 B`, 20 nodes × 8 B):** Graceful, smooth-tapered, velvet-shaded bounding cottontail rabbit (`0` false pink rings, sleek tapered ears & paws, joyful athletic hops) — directly challenging Ladder E's `Bilateria G160` (`"an ugly rabbit"`) head-to-head!
2. **`G_frog` (`160 B`, 20 nodes × 8 B):** **Leaping Emerald Tree Frog** — a completely distinct amphibian class on the EXACT same `engine.js` (`0` ears, `0` tail, wide tapered emerald head, bulging top-mounted golden-ringed dark eyes, snowy-ivory throat/underbelly, powerful Z-folded synchronized bilateral leaping emerald hind legs & webbed toes)!
3. **`G_open` (`64 B`, 8 nodes × 8 B):** Open-ended locomotion-only control (ZERO anatomical or pigment target) proving zero hardcoded mammal/amphibian prior in `engine.js`!

## Preregistered Hard Gates
1. **Strict Engine Immutability & Complexity:** Single `engine.js` with `tier === "micro-law"`, **`gzipBytes <= 1,800`**, combined JS+GLSL tokens `<= 4,500`, `isPureMinification: false` vs readable `v1.js`. Identical `engine.js` SHA-256 drives ALL THREE genomes (`G_rabbit`, `G_frog`, `G_open`).
2. **Performance:** Hardware WebGL2 via `scripts/render-p5-webgl.mjs`, `720` frames @ `400×400` 60 fps, `0` errors, `drawMsMedian <= 2.0 ms`.
3. **Vitality (`check-vitality.mjs --strict`):** `pass: true`, `0` vetoes, `0` warnings on ALL THREE genomes (`G_rabbit`, `G_frog`, `G_open`); passive `IMPULSE = 0` controls fail `--strict` (`DEAD_STATIC` or `LATE_FREEZE`).
4. **Grade-1 Physics, Conservation, Multi-Phyla Diversity & Evolution Verifier (`check-phyla-law.mjs`):**
   - Zero `NaN` / non-penetrating ground across all 720-frame rollouts (`G_rabbit`, `G_frog`, `G_open`, `IMPULSE = 0`, `FRICTION = 0`).
   - **Exact Newtonian Horizontal Momentum Conservation (`FRICTION = 0`, muscles 100%):** `|cmX_final - cmX_init| < 1e-6` (`0.000000 px` drift on ALL THREE genomes!).
   - **Sustained Ballistic Locomotion (`IMPULSE = 1, FRICTION = 1`):** `travelX >= 350 px`, `airborneFrac >= 0.14`, `hops >= 6` on ALL THREE genomes, plus posture discipline `maxTilt <= 0.55 rad` on `G_rabbit` and `G_frog`.
   - **Passive Ablation (`IMPULSE = 0`):** `hops === 0`, `airborneFrac === 0`, `|travelX| < 15 px` on all three.
   - **Quantitative Multi-Phyla Divergence Proof:** `G_rabbit` and `G_frog` genomes differ strongly in bilateral/pigment/morphological distributions (different dominant coat pigment bands: warm fawn vs emerald-jade; distinct aspect/height profiles; strictly positive evolution gain logged in `evolution-log.json`).
5. **Blind Dual-Family & Blind Human Evaluation:**
   - Both `G_rabbit` and `G_frog` sweep their `IMPULSE = 0` controls `4/4` (`0` flips) across Gemini MP4 + Claude strips, and earn independent zero-hint blind AI species naming (`rabbit` vs `frog` vs non-species `G_open`).
   - Consolidated blind human ballot tests zero-hint spontaneous naming on `S01`/`S02`/`S03` (`G_rabbit`, `G_frog`, `G_open` shuffled, zero priming) AND tests `Phyla · G_rabbit` vs `Bilateria · G160` and `Phyla · G_frog` vs `Bilateria · G160`.
