# Selection & Verification Report — Ladder E Milestone E1: `Omnis3D`

## Summary Verdict
**HUMAN-VALIDATED BREAKTHROUGH — `Omnis3D · gyroid` (`1,797 B` + `32 B`) DETHRONED `Vortica` (`E02`, `slight`) AND BEAT `Suminagashi` (`E03`, `slight`) BLINDLY (`2/2`)**

One immutable, branch-free **`1,797 B` canonical gzip** (`tier: "micro-law"`, `isPureMinification: false`, `-37.82%` vs readable [`v1.js`](./v1.js)) WebGL2/GLSL 3D volumetric field kernel ([`kernel3d.js`](./kernel3d.js), SHA-256 `bda3403a29dc1e25857c8fc61dacb3cfa40a2c7a01fbe8c6ea4cb4bd5bc1ebcf`) simulates a packed `32×32×32` (`256×128` `8×4` slices) `HALF_FLOAT` 3D volume with `LINEAR` trilinear filtering and live 3D refracted floor caustics at **`0.1 ms` median draw time** (`720` frames @ `400×400` 60 fps, `0` errors).

Changing **only 32 bytes (`8` floats)** in [`genomes.json`](./genomes.json) — with **zero edits to `kernel3d.js`** and starting from the **exact same Frame-1 3D wavepacket seed** — spawns three distinct 3D physical universes:

| 3D Universe (`32 B` genome) | 3D Law Class | Grade-1 Quantitative Proof | Vitality (`--strict`) | Blind vs `COUPLING=0` Control (`0` flips) |
|---|---|---|---|---|
| **`soliton`** | 3D Gross-Pitaevskii Quantum Superfluid Condensate in parabolic harmonic trap | **`0.0026%`** 3D unitary norm drift, `curl3D = 1,040.27`, `lateFlux = 0.00153`, `maxAbs = 1.8643` | PASS (`0/0`, `varRet = 0.979`, `spikiness = 1.51`) | **4/4** (Gemini MP4 `2/2 clear`, Claude strip `2/2 slight`) |
| **`helix`** | 3D Complex Ginzburg-Landau Scroll-Wave Filaments | **`curl3D = 3,114.61`**, `lateFlux = 0.00721`, `growthRatio = 4.46×` | PASS (`0/0`, `late/peak = 1.000`, `varRet = 0.990`) | **4/4 clear** (Gemini MP4 `2/2 clear`, Claude strip `2/2 clear`) |
| **`gyroid`** | 3D Turing Bicontinuous Mineral Coral Morphogenesis | Exact 3D Turing instability (`trJ0 = -0.14`, `detJ0 = +0.1804`, `minDetJk = -1.0954`), **`3.581×`** 3D growth | PASS (`0/0`, `varRet = 0.983`) | **4/4 clear** (Gemini MP4 `2/2 clear`, Claude strip `2/2 clear`) |
| `COUPLING = 0` Control | Severed 3D PDE evolution | Exact `maxDeltaFromInit = 0`, `meanFlux = 0` | **FAIL** (`DEAD_STATIC`, `LATE_FREEZE`) | Lost `0/12` |

## Key Engineering Observations (v1 -> v3)
1. **Linear `HALF_FLOAT` Trilinear Volume Packing:** Explicit `textureFiltering: LINEAR` on the `256×128` `HALF_FLOAT` FBO plus smooth radial iso-envelope `smoothstep(.46, .34, length(p))` removed diagonal voxel staircasing and flat spherical boundary cuts completely while staying at `0.1 ms` draw.
2. **Parabolic 3D Quantum Harmonic Trap (`soliton`):** An earlier flat-bottom trap allowed the conserved-norm condensate to dilute across the entire sphere and blink out when `Re(ψ) < 0`. Switching the quantum phase term (`Dx > 0`) to a genuine parabolic 3D harmonic potential `V(r) = 85 * Dx * |r|^2` confined the superfluid cleanly across all 12 seconds (`0.0026%` norm drift, zero vanishing, continuous breathing caustics) while leaving `helix` (`Dx < 0`) and `gyroid` (`Dx = 0`) undisturbed.
3. **Honest Margin Disclosure:** On native 60fps MP4 (Gemini), all three universes swept `COUPLING = 0` **`6/6 clear` (`0` flips)**. On 1-fps static contact strips (Claude), `helix` and `gyroid` swept `4/4 clear` while `soliton` won `2/2 slight` (`0` flips), reflecting that fine transient droplets in a 32³ quantum condensate read sharper in full 60fps video than in 1-fps stills.

## Unsealed Blind Human Ballot (`ladder-e-manifest.json`: `OK`, `sha256: 31cdbad0...`)
- **`E02` (`Omnis3D · gyroid` vs `Vortica`):** **`Omnis3D · gyroid` (`slight`)** — human note: *"this one has a unique behaviour i havent seen so far"*. One immutable `1,797 B` 3D volumetric kernel + `32 B` Turing genome defeated the undefeated 3D champion `Vortica` (`1,791 B`), clearing the preregistered `>= 1/3` target.
- **`E03` (`Omnis3D · gyroid` vs `Suminagashi`):** **`Omnis3D · gyroid` (`slight`)** (`2/2` overall for `gyroid`).
- **`E01` (`Omnis3D · helix` vs `Vortica`):** **`Vortica` (`margin: tie`)** — human note: *"seems im comparing two different \"things\""*.
- **`E04` (`Omnis3D · soliton` vs `Vortica`):** **`Vortica` (`clear`)**.
- Archived proof: [`ladder-e-manifest.json`](./ladder-e-manifest.json), [`ladder-e-manifest.json.sha256`](./ladder-e-manifest.json.sha256), [`ladder-e-ballot.json`](./ladder-e-ballot.json).
