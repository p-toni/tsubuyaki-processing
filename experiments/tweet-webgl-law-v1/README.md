# `Kuroshio` — True `280`-Char Coupled 2D Biot-Savart Fluid (`experiments/tweet-webgl-law-v1/`)

**Frontier:** Pareto Frontier P2 (True `<= 280` X-Weighted-Character `#つぶやきProcessing`, `tier === "tweet"`)  
**Verdict:** **`HUMAN_BLIND_TWEET_CHAMPION`** — Passes exact `280`-weighted-char length, `5/5` Grade-1 Biot-Savart coupling & confinement invariants, `0/0` strict vitality, `4/4` clear blind control sweep, **`2/2` clear all-4-axes sweep over `280`-char `Shoal` on native-video Gemini MP4**, and **defeated `Shoal` clearly (`L04`, `clear`) on the SHA-256-sealed blind human ballot**.

![Kuroshio vs Shoal comparison](comparison.jpg)
*Top row: `Kuroshio` (`280` X-weighted chars / `164 B` gzip, coupled 2D Biot-Savart vortex fluid, frames 1, 180, 360, 540, 720). Bottom row: `Shoal` (`280` X-weighted chars, Vicsek proximity swarm).*

## Exact Tweet (`276` Raw / `280` X-Weighted Characters)
```js
w=400;for(p=[],i=160;i--;)p[i]=[i*9%w,i*i%w,i%2?9:-9];draw=_=>{background(245,238,224,++i?28:createCanvas(w,w));p.map(q=>{[x,y,g]=q;u=.5-x/w;v=.5-y/w;for([a,b,h]of p)h/=(a-=x)*a+(b-=y)*b+49,u+=h*b,v-=h*a;stroke(99-g*9,9,9);line(q[0]+=u,q[1]+=v,x-5*u,y-5*v)})}//#つぶやきProcessing
```

## Verified Metrics
- **Length (`scripts/check-length.mjs`):** `rawCodePoints = 276`, **`xWeightedLength = 280 <= 280`** (`pass: true`)
- **Complexity (`scripts/check-complexity.mjs`):** **`tier === "tweet"`**, `gzipBytes = 164 B` (`-27.75%` vs `v1.js`), `tokenCount = 194` (`-30.71%`), `isPureMinification: false`
- **Performance (`scripts/render-p5-webgl.mjs`):** `720` frames @ `400×400` 60 fps, **`1.7 ms` median draw** (`1.8 ms` p95), `0` errors (`Canvas2D`)
- **Grade-1 Verifier (`check-tweet-law.mjs`):** **`5/5` PASS** — `99.38%` inside `[0, 400]` at Frame 720 (`maxRadius = 282.10 px`, `maxSpeed = 4.248 px/frame`), `swirlCoherenceGain = 0.6241 >= 0.35`, `meanLocalSwirlCoherence = 0.199 >= 0.15`, `meanTrajectoryDeflection = 119.50 px >= 30 px` vs uncoupled control (`zeroCouplingTangSpeed = 0.000000000000`)
- **Vitality (`check-vitality.mjs --strict`):** **`pass: true` (`0` vetoes, `0` warnings)** — `overallL1 = 0.0352`, `lateToPeakRatio = 0.872`, `motionSpikiness = 1.10`, `secondHalfNoveltyL1 = 0.02473`
- **Blind Swap-Pair (`0` flips across 8 trials):**
  - vs `COUPLING = 0` Control: **`4/4` CLEAR (`16/16` subscores)** across Gemini MP4 & Claude strips
  - vs `280`-char `Shoal`: **`2/2` CLEAR (`8/8` subscores) on native-video Gemini MP4**; `0/2` (`slight`/`slight`) on Claude 1-fps strips (with `Kuroshio` taking `dynamics`, `materiality`, and `composition` subscores)
- **Blind Human Face-Off ([`ladder-c-pareto-ballot.json`](../volumetric-vortex-3d-v1/ladder-c-pareto-ballot.json): `OK`):** **`Kuroshio` (`280` weighted / `164 B` gzip) defeated `Shoal` (`280` weighted) clearly (`L04`, `clear`)**, matching native-video Gemini and claiming the undisputed `280`-character `#つぶやきProcessing` crown.

## Files
- Frozen specification: [brief.md](brief.md)
- Exact 280-char post: [post.txt](post.txt) (readable reference: [v1.js](v1.js))
- Grade-1 verifier: [check-tweet-law.mjs](check-tweet-law.mjs)
- Rendered artifact: [kuroshio.mp4](kuroshio.mp4) (`sha256: 373a6e6c7d92bc46ac37e0d5370e0a41eb03336061509a24f9e45f2920ca8cdd`)
- Structured results & selection log: [result.json](result.json), [selection.md](selection.md)
