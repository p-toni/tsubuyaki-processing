# Blind Selection & FormalGen Impact Record — `compositional-webgl-v1` (**Mobula**)

## 1. Pre-Flight Prediction vs Actual Build (`v1.js` → `v2.js`)

| Dimension | Pre-Flight (`check-composition.mjs`) | `v1.js` (uncompacted driver + new SDF) | `v2.js` (`W*`, full `rung8_candidate`) |
| --- | --- | --- | --- |
| Complexity (`check-complexity.mjs`) | `1,780 B` (`micro-law`) | `2,091 B` (`lab-study` — confirms `+210 B` naive-swap overshoot!) | **`1,789 B` gzip (`+9 B` / `0.51%` error!), `1,453` JS tokens (`2,501` incl. GLSL)** |
| GPU Draw Time (`ANGLE Metal`) | `0.18 ms` | `0.0 ms` median (`1.2 ms` max) | **`0.1 ms` median (`0.8 ms` max)** |
| Key Visual Observation (`v1 → v2`) | Replace teardrop + unbounded FTLE | Velvety obsidian water already solved late ringing, but quadratic wing-sweep (`-0.0022*ay^2`) pinched rays into 3-prong outlines and clipped rim | Clean single-valued flexing manta-ray wing envelope + undulating whip-tail + radial veins + glowing dorsal spine + `R - 50` rim clearance; unified steering/repulsion (`sp = w < 0 ? -w * 12 : 0`) and bandpass FTLE `S * exp(-0.025 * S^2)` |

## 2. Stage 1 Blind `Swap-Pair` Selection (`v1.js` vs `v2.js`, 4 Trials, `0` Flips)

- **Gemini (`60 fps` `.mp4`):** **`v2` (`Mobula`) `clear`/`clear` across ALL 4 AXES (`felt_physics`, `temporal_arc`, `materiality`, `visual_poise`)** in both orders.
- **Claude (`1-fps` strips):** **`v2` (`Mobula`) `slight`/`slight`** (`2/2` consistent; won `felt_physics`, `temporal_arc`, and `visual_poise` in both orders).
- **Result:** Unanimous **`4/4` sweep (`0` order flips)** promoting **`W* = v2.js` (`1,789 B` `micro-law`)**.

## 3. Stage 2 Blind Title Bout (`16` Trials, `0` Order Flips)

| Bout | Opponent | Gemini (`60 fps` `.mp4`) | Claude (`1 fps` strips) | Change vs Rung 7 `Aequorea` |
| --- | --- | --- | --- | --- |
| `T01` | `v2-control` (`COUPLING = 0`) | **`Mobula` (`clear`/`clear`, 4/4 axes)** | **`Mobula` (`clear`/`clear`)** | Maintained `4/4` unanimous causal gate |
| `T02` | [`Aequorea`](../webgl-micro-law-v1/README.md) (Rung 7, `1,797 B`) | **`Mobula` (`clear`/`clear`, 4/4 axes)** | **`Mobula` (`slight`/`clear`)** | **Direct FormalGen lift: `4/4` unanimous sweep!** |
| `T03` | [`Aurelia`](../shared-wake-v1/README.md) (Rung 5, `20.9 kB` Canvas2D) | **`Aurelia` (`clear`/`slight`)** — `Mobula` won `visual_poise` `2/2` & `temporal_arc` `1/2`! | **`Mobula` (`clear`/`clear`, 4/4 axes)** | Narrowed Gemini from `clear/clear` (`0/8` axes) to `clear/slight` (`3/8` axes); upgraded Claude to `clear/clear` |
| `T04` | [`Noctiluca v2`](../predator-prey-wake-v1/README.md) (Rung 6, `8.6 kB` Canvas2D) | **`Noctiluca v2` (`clear`/`clear`)** | **`Mobula` (`clear`/`clear`, 4/4 axes)** | Upgraded Claude from `slight/slight` to `clear/clear`; Gemini isolated 3 next mechanisms below |

### Diagnostic Critique Feed-Forward into `mechanism-catalog.json`
Native-video Gemini's blind critiques against `Aurelia` and `Noctiluca v2` pinpointed the exact remaining gap cleanly:
1. **Stiff white rim outline:** Soften the Fresnel edge glow (`rm`) into a feathered translucent glass membrane rather than a bright white outline.
2. **Early `atan(X.y, X.x)` center pinch:** Replace the singular polar angle at `X = 0` with a smooth divergence-free initial pattern (`sin(X.x * k) * cos(X.y * k)` or radial rings without `atan` discontinuity).
3. **Secondary fluid-advected ecology / tentacles:** Adding either GPU trailing advected tentacles (`Aurelia`) or a compact instanced schooling layer (`Noctiluca v2`) gives native-video viewers direct multi-scale proof of fluid coupling beyond the dye field.

Staged for strictly blind 3-pair human face-off (`Mobula` vs `Aequorea`, `Aurelia`, `Noctiluca v2`) on port `8789`.

## 4. Blind Human Face-Off Unsealing (`M01–M03`)

After Stage 2 froze `W* = v2.js`, the user completed a strictly blind 3-pair ballot ([`human-faceoff-ballot.json`](./human-faceoff-ballot.json)) verified against its SHA-256-sealed manifest ([`human-faceoff-manifest.json`](./human-faceoff-manifest.json), `d0c14db8cfc0342805130b83100df085f30f8fb59d70f5fe3bd4fd7feda961be`, `shasum -a 256 -c`: `OK`):

| Pair | Blind `A` vs `B` | Human Choice | Human Winner | Gemini (`60 fps` `.mp4`) | Claude (`1 fps`) |
| --- | --- | --- | --- | --- | --- |
| `M01` | `Aurelia` vs `Mobula` | `B` | **`Mobula`** | `Aurelia` (disagree) | `Mobula` (match) |
| `M02` | `Aequorea` vs `Mobula` | `A` | **[`Aequorea`](../webgl-micro-law-v1/README.md)** | `Mobula` (disagree) | `Mobula` (disagree) |
| `M03` | `Noctiluca v2` vs `Mobula` | `A` | **[`Noctiluca v2`](../predator-prey-wake-v1/README.md)** | `Noctiluca v2` (match) | `Mobula` (disagree) |

- **Human breakthrough (`M01`):** **`Mobula` (`1,789 B` gzip, `0.1 ms` WebGL2) defeated [`Aurelia`](../shared-wake-v1/README.md) (`20.9 kB` Canvas2D, `35 ms`) on blind human review** — reversing Rung 7 `Aequorea`'s loss to `Aurelia` (`F01`).
- **Crucial calibration check (`M02`):** Despite `Mobula` sweeping `Aequorea` **`4/4`** across BOTH Gemini (`clear`/`clear` all 4 axes) and Claude (`slight`/`clear`), the human picked **`Aequorea` over `Mobula`** — echoing our Set C calibration finding (`human-calibration-ballot-setC.json`): AI judges systematically reward monochrome blue-on-black dark-glow contrast, whereas human taste values `Aequorea`'s dual-tone amber-gold + cerulean *suminagashi* marbling richness alongside `Noctiluca v2`'s multi-species ecology (`M03`).
- **Cumulative human-vs-AI alignment across Rung 7 + Rung 8 (`6` blind pairs):** Gemini **`4/6` (`66.7%`)**, Claude **`2/6` (`33.3%`)**.
- **Lesson for FormalGen compositional catalogs:** Pre-coded **engineering invariants & budgets** (`1,780 B` predicted → `1,789 B` actual, `0.51%` error; `0.18 ms` → `0.1 ms`) transferred with surgical precision, whereas encoding **AI-only aesthetic complaints** into hard catalog vetoes risks over-optimizing toward AI dark-glow preferences unless anchored by blind human ballots.
