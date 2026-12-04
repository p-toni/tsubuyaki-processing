const N = 112;
const u = new Array(N).fill(0);
const v = new Array(N).fill(0);
const acc = new Array(N).fill(0);

function setup() {
  createCanvas(400, 400);
  noFill();
}

function draw() {
  background(12, 17, 24);
  const f = frameCount;

  // One smooth downward touch at the left edge (i = 0) between frames 42 and 86.
  const contact = f >= 42 && f <= 86 ? sin(PI * (f - 42) / 44) ** 2 : 0;

  // Local nearest-neighbor elastic coupling + gentle restoring stiffness.
  for (let i = 0; i < N; i++) {
    const left = i > 0 ? u[i - 1] : u[0];
    const right = i < N - 1 ? u[i + 1] : u[N - 1];
    acc[i] = 0.24 * (left + right - 2 * u[i]) - 0.0005 * u[i];
  }
  acc[0] += 1.65 * contact;

  for (let i = 0; i < N; i++) {
    v[i] = (v[i] + acc[i]) * 0.9942;
    u[i] += v[i];
  }

  // Draw the approaching and retreating bead touching the left tip from above.
  const edgeX = 56;
  const edgeY = 216;
  if (f <= 140) {
    const t = (f - 64) / 52;
    const gap = 82 * t * t;
    const bx = edgeX - 18 * t - 0.12 * gap;
    const by = edgeY + u[0] - 4.5 - gap;
    const alpha = 240 * max(0, 1 - max(0, (f - 92) / 48));
    noStroke();
    fill(245, 224, 188, alpha * 0.2);
    circle(bx, by, 22);
    fill(252, 236, 206, alpha);
    circle(bx, by, 7.5);
    noFill();
  }

  // Draw N coupled continuous arched ribs forming a pleated translucent veil.
  strokeWeight(1.15);
  for (let i = 0; i < N; i++) {
    const p = i / (N - 1);
    const env = sin(PI * (0.03 + 0.94 * p)) ** 0.78;
    const span = 76 * env;
    const spineX = 56 + 288 * p;
    const spineY = 216 - 26 * sin(PI * p) + 12 * sin(2 * PI * p);
    const disp = u[i];
    const slope = (i < N - 1 ? u[i + 1] : u[i]) - (i > 0 ? u[i - 1] : u[i]);

    // Lighting responds directly to local wave slope and elevation.
    const glow = max(-35, min(95, -5.8 * slope + 1.15 * disp));
    const r = min(255, max(52, 138 + glow * 1.18));
    const g = min(255, max(68, 162 + glow * 0.86));
    const b = min(255, max(82, 188 + glow * 0.34));
    const a = min(230, max(54, 86 + abs(slope) * 4.5 + env * 28));
    stroke(r, g, b, a);

    beginShape();
    for (let j = 0; j <= 24; j++) {
      const s = (j / 24) * 2 - 1;
      const arch = cos(s * 1.5);
      const flute = cos(s * 9.5 + p * 3.5);
      const heave = disp * (0.35 + 0.65 * arch) - slope * 0.85 * s * s;
      const x = spineX + s * span * 0.32 + slope * 1.15 * arch + disp * 0.14 * s;
      const y = spineY + s * span * 0.86 + heave - 22 * env * arch + 3.8 * env * flute;
      vertex(x, y);
    }
    endShape();
  }
}
