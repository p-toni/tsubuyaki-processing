// Proximity swarm v2: sumi-e ink schooling swifts on a periodic 400x400 torus.
// 160 freely moving swimmers start in stripe-free R2 blue-noise scatter with
// disordered headings and interact strictly within spatial radius R = 54 via
// phase-lagged chiral alignment, wide personal-space separation, and gentle
// cohesion. Clean opaque paper every frame with torus-safe curved brush wakes.

const COUNT = 160;
const SIZE = 400;
const HALF = SIZE / 2;
const SPEED = 2.4;
const SENSE_RADIUS = 54;
const AVOID_RADIUS = 24;
const CHIRAL_LAG = 0.14;
const TRAIL_LEN = 8;

const px = new Array(COUNT);
const py = new Array(COUNT);
const heading = new Array(COUNT);
const nextHeading = new Array(COUNT);
const localAlign = new Array(COUNT);
const trailX = Array.from({ length: COUNT }, () => new Array(TRAIL_LEN));
const trailY = Array.from({ length: COUNT }, () => new Array(TRAIL_LEN));
let trailHead = 0;
let stepCount = 0;

function setup() {
  createCanvas(SIZE, SIZE);
  pixelDensity(1);
  // Plastic-constant R2 sequence eliminates lattice Moire stripes on frame 1.
  const g1 = 0.7548776662466927;
  const g2 = 0.5698402909980532;
  for (let i = 0; i < COUNT; i++) {
    const x0 = (((i + 0.5) * g1) % 1) * SIZE;
    const y0 = (((i + 0.5) * g2) % 1) * SIZE;
    px[i] = x0;
    py[i] = y0;
    heading[i] = i * i;
    localAlign[i] = 0;
    for (let t = 0; t < TRAIL_LEN; t++) {
      trailX[i][t] = x0;
      trailY[i][t] = y0;
    }
  }
}

function wrapDelta(delta) {
  let d = delta;
  if (d > HALF) d -= SIZE;
  if (d < -HALF) d += SIZE;
  return d;
}

function draw() {
  // Fresh warm archival paper each frame: zero alpha-stall ghosting.
  background(245, 241, 232);

  for (let i = 0; i < COUNT; i++) {
    const xi = px[i];
    const yi = py[i];
    const ai = heading[i];
    const ca = cos(ai);
    const sa = sin(ai);

    let alignSum = 0;
    let steerSum = 0;
    let cosAlign = 0;
    let neighbors = 0;

    for (let j = 0; j < COUNT; j++) {
      if (j === i) continue;
      const dx = wrapDelta(px[j] - xi);
      const dy = wrapDelta(py[j] - yi);
      const distSq = dx * dx + dy * dy;
      if (distSq === 0 || distSq >= SENSE_RADIUS * SENSE_RADIUS) continue;

      const d = sqrt(distSq);
      const w = 1 - d / SENSE_RADIUS;
      const cross = (dy * ca - dx * sa) / d;

      alignSum += w * sin(heading[j] - ai - CHIRAL_LAG);
      cosAlign += w * cos(heading[j] - ai);
      if (d < AVOID_RADIUS) {
        steerSum -= 0.22 * (1 - d / AVOID_RADIUS) * cross;
      } else {
        steerSum += 0.018 * w * cross;
      }
      neighbors += w;
    }

    const turn = neighbors > 0 ? (0.085 * alignSum + steerSum) / (1 + 0.45 * neighbors) : 0;
    nextHeading[i] = ai + constrain(turn, -0.15, 0.15);
    localAlign[i] = neighbors > 0 ? max(0, cosAlign / neighbors) : 0;
  }

  trailHead = (trailHead + 1) % TRAIL_LEN;
  stepCount++;
  const activeTail = min(stepCount, TRAIL_LEN - 1);

  strokeCap(ROUND);
  for (let i = 0; i < COUNT; i++) {
    const a = nextHeading[i];
    heading[i] = a;
    const ca = cos(a);
    const sa = sin(a);
    const nx = (px[i] + SPEED * ca + SIZE) % SIZE;
    const ny = (py[i] + SPEED * sa + SIZE) % SIZE;
    px[i] = nx;
    py[i] = ny;
    trailX[i][trailHead] = nx;
    trailY[i][trailHead] = ny;

    const coh = localAlign[i];
    const inkR = 36 - 18 * coh;
    const inkG = 46 - 20 * coh;
    const inkB = 56 - 20 * coh;

    // Tapered curved brush wake broken cleanly across torus wraps.
    for (let s = 0; s < activeTail; s++) {
      const idx0 = (trailHead - s + TRAIL_LEN) % TRAIL_LEN;
      const idx1 = (trailHead - s - 1 + TRAIL_LEN) % TRAIL_LEN;
      const x0 = trailX[i][idx0];
      const y0 = trailY[i][idx0];
      const x1 = trailX[i][idx1];
      const y1 = trailY[i][idx1];
      if (abs(x0 - x1) > HALF || abs(y0 - y1) > HALF) continue;
      const fade = 1 - s / TRAIL_LEN;
      stroke(inkR, inkG, inkB, (70 + 135 * coh) * fade * fade);
      strokeWeight(0.6 + 2.1 * fade * (0.75 + 0.35 * coh));
      line(x0, y0, x1, y1);
    }

    // Crisp calligraphic dart head.
    stroke(inkR, inkG, inkB, 175 + 75 * coh);
    strokeWeight(1.8 + 0.9 * coh);
    line(nx, ny, nx - 6.5 * ca, ny - 6.5 * sa);
    noStroke();
    fill(inkR, inkG, inkB, 215 + 40 * coh);
    circle(nx, ny, 2.5 + 1.0 * coh);
  }
}
