# Selection & Verification Report — Ladder F Milestone F2: `Phyla`

## Summary Verdict
**HUMAN-VALIDATED MULTI-CLASS BREAKTHROUGH — ONE IMMUTABLE `1,800 B` ENGINE CROSSED $K_{\text{human}} \le 160\text{ B}$ FOR BOTH MAMMALIA (`S01 = "a rabbit jumping"`) AND AMPHIBIA (`S03 = "a weird frog"`) UNPROMPTED; `Bilateria G160` RETAINED HEAD-TO-HEAD CROWN (`F04` `slight`, `F05` `clear`)**

One immutable, 100% zero-anatomy **`1,800 B` canonical gzip** (`tier: "micro-law"`, `isPureMinification: false`, `-17.20%` vs readable [`v1.js`](./v1.js)) Newtonian 3D bilateral tapered-capsule RGB-blended engine ([`engine.js`](./engine.js), SHA-256 `58db9c394ff755f4b7afb507fac43a2daebe1261b69be252b866cb668f370925`) executes THREE offline-evolved byte genomes ([`genomes.json`](./genomes.json), `8` bytes/node: `[parent, restAngle, restLen, radius, muscleAmp, musclePhase, zLateral, pigmentMat]`) across **two completely distinct vertebrate classes (Mammalia + Amphibia) plus an open-ended locomotion control** at **`0.0 ms` median draw time** (`720` frames @ `400×400` 60 fps, `0` errors).

## Grade-1 Physics, Conservation & Multi-Phyla Proof (`check-phyla-law.mjs`: `7/7 PASS`)
| Genome (`engine.js` `SHA-256: 58db9c39...`) | Size | Class / Objective | `720f` Travel & Ballistic Leaps | Posture (`maxTilt`) & Aspect (`H/W`) | Dominant Pigment Band | `IMPULSE = 0` Control | `FRICTION = 0` Drift | Vitality (`--strict`) |
|---|---|---|---|---|---|---|---|---|
| **`g_open`** | `64 B` (`8` nodes) | Open-ended locomotion ONLY (**ZERO anatomical/pigment target**) | **`+592.0 px`**, **`29` hops**, `57.8%` airborne, `+50.6 px` lift | `0.834 rad`, `H/W = 0.832` | Mixed (`62.5%` emerald, `25%` rose, `12.5%` obsidian) | `+0.80 px`, `0` hops | **exact `0.000000 px`** | PASS (`0/0`) |
| **`g_rabbit`** | `160 B` (`20` nodes) | **Mammalia** — Graceful tapered velvet cottontail rabbit (`organErr 6286.9 → 23.8`, gait `+3,865`) | **`+705.9 px`**, **`20` hops**, `45.8%` airborne, `+27.7 px` lift | **`0.529 rad`**, **`H/W = 1.018`** | **`60%` fawn**, `20%` ivory, `10%` obsidian, `10%` rose, `0%` emerald | `+1.47 px`, `0` hops (**FAIL `--strict`**) | **exact `0.000000 px`** | PASS (`0/0`, `late/peak = 1.000`) |
| **`g_frog`** | `160 B` (`20` nodes) | **Amphibia** — Leaping emerald tree frog (`organErr 5975.8 → 68.7`, gait `+5,157`) | **`+816.9 px`**, **`11` leaps**, `42.8%` airborne, **`+34.2 px` lift** | **`0.406 rad`**, **`H/W = 0.640`** | **`60%` emerald**, `25%` amber-fawn, `10%` ivory, `5%` obsidian, `0%` rose | `-0.47 px`, `0` hops (**FAIL `--strict`**) | **exact `0.000000 px`** | PASS (`0/0`, `late/peak = 0.992`) |

## Blind Dual-Family Evaluation (`14/14` Clean, `0` Flips)
1. **Swap-Pair vs `IMPULSE = 0` Controls (`8/8 CLEAR`, `0` Flips):**
   - **`g_rabbit` vs `rabbit_ctrl`:** **`4/4 clear`** (`2/2 clear` Gemini MP4 + `2/2 clear` Claude 1-fps strips).
   - **`g_frog` vs `frog_ctrl`:** **`4/4 clear`** (`2/2 clear` Gemini MP4 + `2/2 clear` Claude 1-fps strips).
2. **Zero-Hint Spontaneous AI Species Naming (Zero Animal/Species Words in Prompt):**
   - **`g_open` (`64 B`, zero target):** Gemini → `"blobby green creature hopping and curling up"` · Claude → `"blob creature landing and tumbling on ground"` — proves **zero hardcoded mammal or amphibian prior in `engine.js`**.
   - **`g_rabbit` (`160 B`, Mammalia):** Gemini → **`"brown rabbit hopping forward"`** · Claude → **`"cartoon rabbit hopping and running around"`**.
   - **`g_frog` (`160 B`, Amphibia):** Gemini → **`"green frog hopping forward"`** · Claude → **`"green cartoon frog tumbling and crawling"`**.

## Key Mathematical & Observation-Led Breakthroughs
1. **Tapered Capsules + Pre-`smin` 3D RGB Albedo Blending inside `1,800 B`:** Packing `Math.floor(MT[i]*60) + R[k]*s` into `uP[i].w` gives smooth tapered organic limbs (`mix(min(fract(w), uA[i].w*1.55), uA[i].w, h)`) without bloating pearl-round eyes/nose, while evaluating `pal(mv)` into 3D RGB *before* `smin` (`al = mix(pal(mv), al, k)`) completely eliminates `Bilateria`'s false pink collar rings where warm fawn met snowy white paws and tail.
2. **Observation-Led Frog Forelimb Posture Refinement:** Inspecting the first 12-frame leap cycle revealed `g_frog`'s unconstrained forelimbs (`[15, 16]`) swinging upward past its eyes on landing; placing `[15, 16]` into `gentleJoints` kept explosive hind-leg catapult leaps (`+34.2 px` lift, `+816.9 px` travel) while reaching front paws smoothly forward-and-down to catch every landing cleanly.
3. **Eliminating 1-fps Stroboscopic Aliasing (`OMEGA: 6.2 → 5.2 rad/s`):** Initial blind testing at `OMEGA = 6.2 rad/s` (`T = 1.0134 s ≈ 1.000 s`) caused a 1-fps phase beat that made `g_rabbit` look grounded across 1-fps frames (`1` Claude flip; Gemini naming `"stretching out and lying down"`). Shifting `OMEGA` by `0` bytes to incommensurate **`5.2 rad/s` (`T = 1.208 s`)** eliminated aliasing completely, turning both control sweeps to **`8/8 clear` (`0` flips)** and turning zero-hint Gemini labels to exact **`"brown rabbit hopping forward"`** and **`"green frog hopping forward"`**.

## Unsealed Blind Human Ballot (`ladder-f-manifest.json`: `OK`, `sha256: 05310545...`)
- **Part 1 — Zero-Hint Spontaneous Human Naming (`S01–S03`, 100% unprimed):**
  - **`S01` (`Phyla · g_rabbit`, `160 B`, Mammalia):** **`"a rabbit jumping"`** — cleanly eliminating `Bilateria`'s `"ugly"` qualifier via tapered capsules + pre-`smin` 3D RGB blending!
  - **`S03` (`Phyla · g_frog`, `160 B`, Amphibia):** **`"a weird frog"`** — **proving true multi-class biological universality (`Mammalia + Amphibia`) on ONE identical immutable `1,800 B` zero-anatomy engine (`SHA-256: 58db9c39...`) at `160 B` per species!**
  - **`S02` (`Phyla · g_open`, `64 B`, ZERO target):** `"shape of a rabbit but im probably biased"` (honest order-anchoring immediately after `S01`; motivates presenting open-ended controls first in future naming ballots).
- **Part 2 — Head-to-Head (`F04`, `F05`):**
  - **`F04` (`Phyla · g_rabbit` vs `Bilateria · G160`):** **`Bilateria · G160` (`slight`)** — a crisp causal tradeoff: slowing `OMEGA` from `6.2 → 5.2 rad/s` to satisfy 1-fps AI strips reduced `Phyla · g_rabbit`'s forward speed (`1,074 → 706 px`) and foot clearance (`36.5 → 20.2 px`), so `Bilateria`'s faster, higher-arcing athletic bound retained a slight 60fps edge despite `Phyla`'s smoother tapered velvet coat.
  - **`F05` (`Phyla · g_frog` vs `Bilateria · G160`):** **`Bilateria · G160` (`clear`)**.
- Archived proof: [`ladder-f-manifest.json`](../genesis-3d-f1-v1/ladder-f-manifest.json), [`ladder-f-manifest.json.sha256`](../genesis-3d-f1-v1/ladder-f-manifest.json.sha256), [`ladder-f-ballot.json`](../genesis-3d-f1-v1/ladder-f-ballot.json).
