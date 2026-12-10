# Selection & Iteration Log — `Unimorph` (`experiments/universal-kernel-d1-v1/`)

## Core Hypothesis Tested
Can **one immutable `<= 1,800 B` WebGL2/GLSL field kernel** (`0` code edits, `0` `if/else` equation switches, one identical Frame-1 initial condition, one unified optical renderer) instantiate **four mathematically distinct physical worlds** purely by varying an **`8`-float (`32 B`)** symmetry/coupling genome `G = [Du, Dv, Dx, mu, om, al, be, ga]`?

## Observation-Led Iterations
1. **Baseline (`v1.js`, `1,896 B` gzip, `lab-study`):**
   - Implemented explicit RK2 integration of the 2-component universal PDE + exponential Snell caustic highlight.
   - **Observed defects:** (a) explicit RK2 drifted quantum norm too fast on `quanta`; (b) `exp(-lap * 4.2)` clipped crests to flat `#ffffff`; (c) asymmetric boundary damping (`Du*u` vs `Dv*v`) depleted inhibitor `v` at `morpho`'s rim, creating rim blobs; (d) `unda` with `Dx = 0.88` propagated too slowly.
2. **Kernel Compression & Symplectic Unitary Reformulation (`kernel.js`, `1,266 B` gzip, `micro-law`, `isPureMinification: false`):**
   - Replaced explicit RK2 with a **2-pass symplectic split-step + exact local unitary phase rotation** `exp(-i * DT * (be * |psi|^2 + trap * Dx))` — cutting quantum norm drift on `quanta` to **`0.048%`** across 900 steps while staying 100% branch-free across all 4 regimes!
   - Replaced exponential caustic blowup with rational saturation `gd * pow(clamp(-lh * 0.5, 0., 1.), 1.6) * 0.55` and symmetric rim damping `0.5 * (Du + Dv)`.
3. **Genome Calibration (`genomes.json`, `kernel.js` untouched — identical SHA-256 `a55deee6...`):**
   - Visual inspection of `spira` at `[0.62, 0.62, -0.60, 1.5, 0.85, 1.05, 3.3, 1.5]` caught high-frequency Benjamin-Feir short-wavelength grain breakdown (`varianceRetention4xTo1x = 0.695`) after `t = 3s`.
   - Applying the exact CGL Newell/Benjamin-Feir stability relation $1 + (D_\times/D_u)(\beta/\alpha) > 0$ with additive phase frequency ($\omega = -1.15$, same sign as $-\beta|\psi|^2$) produced `[1.35, 1.35, -0.78, 0.92, -1.15, 0.88, 1.48, 0.92]`: macro-scale variance retention leaped from `0.695` to **`0.961`**, transforming `spira` into wide, liquid molten-copper & mercury-sapphire spiral waves while passing `7/7` Grade-1 checks (`lateFlux = 0.00843`, `crossProduct = 233.54`).

## Blind Dual-Family Verification (16/16 Clear, 0 Flips)
Every universe was tested blindly in both left/right orders against the shared `COUPLING = 0` static control (`k2_ctrl.mp4`) across **Gemini native MP4** and **Claude 1-fps strips**:
- **`quanta` vs control:** `4/4` clear (`0` flips)
- **`spira` vs control:** `4/4` clear (`0` flips)
- **`morpho` vs control:** `4/4` clear (`0` flips)
- **`unda` vs control:** `4/4` clear (`0` flips)

## Unsealed Blind Human Ballot (`ladder-d-ballot.json`, SHA-256 `3183eb78...`: `OK`)
- **`D01` (`morpho` vs `Suminagashi`):** **`Unimorph · morpho` (`slight`)**
- **`D02` (`quanta` vs `Suminagashi`):** **`Unimorph · quanta` (`clear`)**
- **`D04` (`unda` vs `Suminagashi`):** **`Unimorph · unda` (`clear`)**
- **`D05` (`spira` vs `Suminagashi`):** **`Unimorph · spira` (`clear`)**
- **Score:** **`4/4` sweep over `Suminagashi` (`3` clear, `1` slight)** — exceeding the preregistered `>= 3/4` human gate from one immutable `1,266 B` kernel + four `32 B` genomes.

## Verdict
**PROMOTED (HUMAN-VALIDATED `4/4` SWEEP OVER `Suminagashi`).**
