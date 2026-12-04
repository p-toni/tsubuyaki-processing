const N = 104;
const u = new Array(N).fill(0);
const v = new Array(N).fill(0);
const acc = new Array(N).fill(0);

function setup() {
  createCanvas(400, 400);
  strokeWeight(1.8);
}

function draw() {
  background(11, 16, 22);
  const f = frameCount;

  // One smooth local touch at the left edge (i = 0) between frames 40 and 84.
  const contact = f >= 40 && f <= 84 ? sin(PI * (f - 40) / 44) : 0;

  // Local nearest-neighbor elastic coupling + gentle restoring stiffness.
  for (let i = 0; i < N; i++) {
    const left = i > 0 ? u[i - 1] : u[0];
    const right = i < N - 1 ? u[i + 1] : u[N - 1];
    acc[i] = 0.24 * (left + right - 2 * u[i]) - 0.00055 * u[i];
  }
  acc[0] += 3.1 * contact;

  for (let i = 0; i < N; i++) {
    v[i] = (v[i] + acc[i]) * 0.9935;
    u[i] += v[i];
  }

  // Draw the approaching and retreating touch bead at the left edge.
  const edgeX = 62;
  const edgeY = 218;
  if (f <= 135) {
    const phase = (f - 62) / 56;
    const retreat = phase * phase;
    const bx = edgeX - 6 - 72 * retreat;
    const by = edgeY + 12 * phase + u[0] * 0.35;
    const alpha = max(0, 235 * (1 - max(0, (f - 88) / 47)));
    noStroke();
    fill(238, 214, 178, alpha * 0.22);
    circle(bx, by, 20);
    fill(248, 228, 196, alpha);
    circle(bx, by, 7.5);
  }

  // Draw the pleated translucent mantle: N coupled ribs x 108 transverse samples.
  for (let i = 0; i < N; i++) {
    const p = i / (N - 1);
    const env = 0.2 + 0.8 * sin(PI * p) ** 0.72;
    const halfSpan = 74 * env;
    const spineX = 62 + 276 * p;
    const spineY = 218 - 30 * sin(PI * p) + 12 * sin(2 * PI * p);
    const disp = u[i];
    const slope = (i < N - 1 ? u[i + 1] : u[i]) - (i > 0 ? u[i - 1] : u[i]);

    for (let j = 0; j < 108; j++) {
      const s = (j / 107) * 2 - 1;
      const arch = cos(s * 1.48);
      const flute = cos(s * 11 + p * 4);
      const yCross = s * halfSpan;
      const heave = disp * (0.42 + 0.58 * arch) + slope * 1.15 * s * s;
      const x = spineX + yCross * 0.26 - slope * 0.95 * arch - disp * 0.16 * s;
      const y = spineY + yCross * 0.88 - heave - 16 * env * arch + 3.2 * env * flute;

      const light = 76 + 52 * arch + 14 * flute + 3.4 * slope + 1.3 * disp;
      const warm = max(0, 2.2 * slope + 0.8 * disp);
      const edgeFade = 0.35 + 0.65 * (1 - s * s * 0.65);
      stroke(
        min(255, max(16, light + warm * 1.3)),
        min(255, max(24, light + 16 + warm * 0.4)),
        min(255, max(32, light + 30 - warm * 0.5)),
        98 * edgeFade
      );
      point(x, y);
    }
  }
}
