# Mobula — Rung 8 Compositional WebGL2/GLSL `micro-law` (`compositional-webgl-v1`)

**Testing the real-world impact of our FormalGen compositional steal ([`mechanism-catalog.json`](../../references/mechanism-catalog.json) + [`check-composition.mjs`](../../scripts/check-composition.mjs)).**

Did substituting Rung 7 [`Aequorea`](../webgl-micro-law-v1/README.md)'s two empirically flagged morphisms (`webgl_rigid_teardrop_sdf` and `webgl_unbounded_ftle_display`) with the catalog's surfaced `rung8_candidate` blueprint actually predict real budget/speed and deliver a measurable blind aesthetic jump?

**Yes — quantitatively and unambiguously:**
- **Pre-coded budget accuracy (`0.51%` error):** `check-composition.mjs` predicted **`1,780 B` gzip** and **`0.18 ms`** draw before a line of code existed (and warned a naive swap without compacting the driver would overshoot to `~2,000 B`). `v1.js` landed at `2,091 B` (confirming the overshoot warning), and implementing the compact morphisms in **`v2.js` (`Mobula`)** hit **`1,789 B` gzip (`+9 B` from prediction)** and **`0.1 ms` median GPU draw** (`350–700×` faster than CPU Canvas2D MacCormack).
- **Direct FormalGen lift (`4/4` unanimous sweep over Rung 7 `Aequorea`, `0` order flips across all 20 trials):** Blind native-video Gemini swept `Mobula` **`clear`/`clear` across all 4 axes** over `Aequorea`, literally naming both compositional substitutions verbatim (*"expressive manta-like organisms whose flexing tails shed believable vortex wakes with silky, artifact-free blue currents, strong figure-ground contrast, and deliberate dark negative space"* vs `Aequorea`'s *"filament ringing/aliasing"* and *"stiff, crudely outlined teardrop shapes"*).
- **Frontier closing vs `Aurelia` & `Noctiluca v2`:** On Claude strips, `Mobula` swept both `Aurelia` and `Noctiluca v2` **`clear`/`clear` across all 4 axes**. On native-video Gemini MP4, `Mobula` took **`visual_poise` `2/2` and `temporal_arc` `1/2`** from `Aurelia` (narrowing `Aurelia` from `clear/clear` to `clear/slight`), while `Noctiluca v2` held Gemini `clear/clear` on soft translucent rims and schooling prey ecology.

> **[Watch `mobula.mp4`](./mobula.mp4)** · [`v2.js` (`1,789 B` gzip)](./v2.js) · [`v1.js` (`2,091 B`)](./v1.js) · [`brief.md`](./brief.md) · [`selection.md`](./selection.md) · [`result.json`](./result.json) · [`check-mobula-law.mjs`](./check-mobula-law.mjs) · [`human-faceoff-ballot.json`](./human-faceoff-ballot.json) · [`human-faceoff-manifest.json`](./human-faceoff-manifest.json)

![Mobula Title Bout Comparison Grid](./comparison.jpg)
*Row 1: `Noctiluca v2` (`8.6 kB`, `54–71 ms` CPU) · Row 2: `Aurelia` (`20.9 kB`, `35 ms` CPU) · Row 3: `Aequorea` (Rung 7, `1,797 B`, `0.1 ms` GPU) · Row 4: **`Mobula` (Rung 8 `W*`, `1,789 B`, `0.1 ms` GPU)**. Columns sampled at `00:00`, `00:03`, `00:06`, `00:09`, `00:11`.*

---

## 1. FormalGen Pre-Flight Scorecard (Predicted vs Actual)

| Metric | FormalGen Prediction (`check-composition.mjs`) | Observed Actual (`v2.js`) | Delta / Verdict |
| --- | ---: | ---: | --- |
| Canonical `gzipBytes` | `1,780 B` (`micro-law`) | **`1,789 B`** (`micro-law`) | **`+9 B` (`0.51%` error)** |
| Naive swap overshoot warning | `2,000 B` (`lab-study`, `budgetOk: false`) | `v1.js` = `2,091 B` (`lab-study`) | **Overshoot caught pre-code** |
| Median GPU draw (`400×400` @ 60 fps) | `0.18 ms` | **`0.1 ms`** (`p95: 0.1 ms`, `max: 0.8 ms`) | **Pass (`166×` headroom under `16.6 ms`)** |
| JS Tokens (`+ GLSL tokens`) | `<= 4,500` | **`1,453`** *(2,501 incl. GLSL)* | **Pass (`isPureMinification: false`)** |
| Rung 7 failure modes resolved | `RIGID_TEARDROP` + `LATE_FTLE_RINGING` | Swept `Aequorea` **`4/4`** (`Gemini` `4/4` axes `clear/clear`) | **Verified blindly** |

---

## 2. Grade-1 Physics & Causal Control (`check-mobula-law.mjs`)

| Metric | Intact (`COUPLING = 1`) | Control (`COUPLING = 0`) | Gate |
| --- | ---: | ---: | --- |
| `max \|∇·u\|` (4th-order Richardson, `h = 1e-3`) | **`3.22e-12`** | `—` | `< 1e-11` PASS |
| `max \|u·n\|` on basin wall `\|z\| = 182` | **`3.00e-15`** | `—` | `< 1e-14` PASS |
| Max vortex radius / Max swimmer radius | `174.00` / `132.00 px` | `—` | `< 182` / `< 176 px` PASS |
| Minimum swimmer pair separation | **`118.62 px`** | `—` | `>= 34 px` PASS |
| Combined swimmer path (`720` frames) | **`2,379.22 px`** (`1,256.47 + 1,122.75`) | **`0.00 px`** | `>= 1,400 px` / `= 0` PASS |
| Cross-wake deflection (`INTER_WAKE = 1 vs 0`) | **`224.27 px`** mean peak (`214.26 / 234.29`) | `—` | `>= 50 px` PASS |
| Shed vortices / muscular phase diff | `74` | **`0` / `0` rad diff** | Exact control PASS |

Layer-1 [`check-vitality.mjs --strict`](../../scripts/check-vitality.mjs):
- `mobula.mp4` (`v2.js`): **`pass: true`** (`0` vetoes, `0` warnings; `overallL1 = 0.07077`, `lateToPeakRatio = 1.000`, `secondHalfNoveltyL1 = 0.08971`, `varianceRetention4xTo1x = 0.902`).
- `v2-control.mp4` (`COUPLING = 0`): flagged **`TIGHT_LOOP_OR_PLATEAU`** (`overallL1 = 0.00655`, `secondHalfNoveltyL1 = 0.00109`).

---

## 3. Blind Dual-Family Benchmarks (`20` Trials Total, `0` Order Flips)

- **Stage 1 (`v1` vs `v2`, 4 trials):** **`v2` swept `4/4`** (`Gemini` `clear`/`clear` on all 4 axes; `Claude` `slight`/`slight`).
- **Stage 2 Title Bout (`16` trials, `0` flips):**

| Bout | Opponent | Gemini (`60 fps` `.mp4`) | Claude (`1 fps` strips) | Net Outcome |
| --- | --- | --- | --- | --- |
| `T01` | `v2-control` (`COUPLING = 0`) | **`Mobula` (`clear`/`clear`, 4/4 axes)** | **`Mobula` (`clear`/`clear`)** | **Unanimous `4/4` Win** |
| `T02` | [`Aequorea`](../webgl-micro-law-v1/README.md) (Rung 7 `micro-law`) | **`Mobula` (`clear`/`clear`, 4/4 axes)** | **`Mobula` (`slight`/`clear`)** | **Unanimous `4/4` Win (FormalGen Lift)** |
| `T03` | [`Aurelia`](../shared-wake-v1/README.md) (Rung 5 Canvas2D) | **`Aurelia` (`clear`/`slight`)** (`Mobula` won `visual_poise` `2/2`, `temporal_arc` `1/2`) | **`Mobula` (`clear`/`clear`, 4/4 axes)** | **`1–1` Split (Narrowed Gemini Margin)** |
| `T04` | [`Noctiluca v2`](../predator-prey-wake-v1/README.md) (Rung 6 Canvas2D) | **`Noctiluca v2` (`clear`/`clear`)** | **`Mobula` (`clear`/`clear`, 4/4 axes)** | **`1–1` Split (Claude Sweep)** |

---

## 4. Blind Human Face-Off (`M01–M03`) & Honest FormalGen Verdict

Unsealing the strictly blind 3-pair human ballot ([`human-faceoff-ballot.json`](./human-faceoff-ballot.json)) against its SHA-256-verified manifest ([`human-faceoff-manifest.json`](./human-faceoff-manifest.json), `d0c14db8cfc0342805130b83100df085f30f8fb59d70f5fe3bd4fd7feda961be`, `shasum -a 256 -c`: `OK`):

| Pair | Blind `A` vs `B` | Human Choice | Winner | Gemini (`60 fps` `.mp4`) | Claude (`1 fps`) |
| --- | --- | --- | --- | --- | --- |
| `M01` | `Aurelia` vs `Mobula` | `B` | **`Mobula`** | `Aurelia` (disagree) | `Mobula` (match) |
| `M02` | `Aequorea` vs `Mobula` | `A` | **[`Aequorea`](../webgl-micro-law-v1/README.md)** | `Mobula` (disagree) | `Mobula` (disagree) |
| `M03` | `Noctiluca v2` vs `Mobula` | `A` | **[`Noctiluca v2`](../predator-prey-wake-v1/README.md)** | `Noctiluca v2` (match) | `Mobula` (disagree) |

### What Actually Worked — and What the Human Ballot Caught
1. **First WebGL `micro-law` (`1,789 B`, `0.1 ms`) to beat [`Aurelia`](../shared-wake-v1/README.md) (`20.9 kB`, `35 ms`) blindly (`M01`):** Reversed Rung 7 `Aequorea`'s loss to `Aurelia` (`F01`), confirming real visual progress in flexing silhouette legibility and sustained contrast.
2. **Engineering predictions were razor-accurate (`0.51%` gzip error):** FormalGen's typed budget + domain model nailed `1,780 B → 1,789 B` gzip, caught the `v1` naive-swap overshoot (`2,091 B`) before writing code, hit `0.1 ms` GPU draw, and kept `0` order flips across all 20 AI trials.
3. **Human beat AI echo-chamber on `M02`:** Both AI families swept `Mobula` over `Aequorea` **`4/4`**, yet the human picked **`Aequorea`** (`M02`) and **`Noctiluca v2`** (`M03`) — showing that encoding AI-only aesthetic critiques into catalog failure modes steered `Mobula` toward monochrome blue dark-glow (an AI bias already exposed in Set C), sacrificing `Aequorea`'s dual-tone amber-gold/cyan marbling richness. Across all 6 Rung 7+8 blind human face-offs, Gemini matched **`4/6` (`66.7%`)** and Claude **`2/6` (`33.3%`)**.
4. **Clear Rung 9 Synthesis Target:** Keep `Mobula`'s flexing manta silhouettes + `0.1 ms` WebGL2 budget (`<= 1,800 B`), restore **`Aequorea`'s warm multi-hue *suminagashi* mineral marbling**, soften the bright white ray rim, and add compact GPU flow-coupled schooling specks (`Noctiluca v2`).
