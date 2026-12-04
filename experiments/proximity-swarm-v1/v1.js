// Proximity swarm v1: dark-water glowing shoal on a periodic 400x400 torus.
// 144 freely moving swimmers interact strictly with whichever neighbors fall
// within local spatial radius R = 52 (alignment + short-range avoidance +
// mid-range cohesion). No fixed index topology and no global attractor.

const COUNT = 144;
const SIZE = 400;
const HALF = SIZE / 2;
const SPEED = 2.2;
const SENSE_RADIUS = 52;
const AVOID_RADIUS = 18;

const px = new Array(COUNT);
const py = new Array(COUNT);
const heading = new Array(COUNT);
const nextHeading = new Array(COUNT);
const localDensity = new Array(COUNT);

function setup() {
  createCanvas(SIZE, SIZE);
  pixelDensity(1);
  background(10, 14, 20);
  for (let i = 0; i < COUNT; i++) {
    px[i] = (i * 151.31 + 19) % SIZE;
    py[i] = (i * 239.73 + 37) % SIZE;
    heading[i] = i * i;
    localDensity[i] = 0;
  }
}

function wrapDelta(delta) {
  let d = delta;
  if (d > HALF) d -= SIZE;
  if (d < -HALF) d += SIZE;
  return d;
}

function draw() {
  // Translucent dark wash leaves organic curved wakes behind moving schools.
  noStroke();
  fill(10, 14, 20, 30);
  rect(0, 0, SIZE, SIZE);

  for (let i = 0; i < COUNT; i++) {
    const xi = px[i];
    const yi = py[i];
    const ai = heading[i];
    const ca = cos(ai);
    const sa = sin(ai);

    let alignSum = 0;
    let steerSum = 0;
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

      alignSum += w * sin(heading[j] - ai);
      if (d < AVOID_RADIUS) {
        steerSum -= 0.24 * (1 - d / AVOID_RADIUS) * cross;
      } else {
        steerSum += 0.032 * w * cross;
      }
      neighbors += w;
    }

    const turn = neighbors > 0 ? (0.095 * alignSum + steerSum) / (1 + 0.35 * neighbors) : 0;
    nextHeading[i] = ai + constrain(turn, -0.16, 0.16);
    localDensity[i] = neighbors;
  }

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

    const glow = min(1, localDensity[i] / 6);
    const tailLen = 9 + 7 * glow;
    const r = 155 + 95 * glow;
    const g = 195 + 48 * glow;
    const b = 225 - 25 * glow;

    stroke(r, g, b, 150 + 95 * glow);
    strokeWeight(1.4 + 1.2 * glow);
    line(nx, ny, nx - tailLen * ca, ny - tailLen * sa);

    noStroke();
    fill(245, 240, 222, 180 + 70 * glow);
    circle(nx, ny, 2.2 + 1.5 * glow);
  }
}
