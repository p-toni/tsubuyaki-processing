const M = 25;
const N = M * M;
let phases = Array.from({ length: N }, (_, i) => i * i * 0.7);

function setup() {
  createCanvas(400, 400);
  stroke(236, 224, 198, 175);
}

function draw() {
  background(13, 16, 22);

  for (let i = 0; i < N; i++) {
    const gx = i % M;
    const gy = (i / M) | 0;
    const q = phases[i];
    const x = 44 + gx * 13;
    const y = 44 + gy * 13;
    const len = 11 + 8 * sin(q);
    strokeWeight(0.8 + 0.9 * (0.5 + 0.5 * sin(q)));
    line(x, y, x + len * cos(q), y + len * sin(q));
  }

  // Local 2D Sakaguchi-Kuramoto coupling across horizontal and vertical neighbors.
  phases = phases.map((q, i) => {
    const gx = i % M;
    const gy = (i / M) | 0;
    let pull = 0;
    if (gx > 0) pull += sin(phases[i - 1] - q - 0.68);
    if (gx < M - 1) pull += sin(phases[i + 1] - q - 0.68);
    if (gy > 0) pull += sin(phases[i - M] - q - 0.68);
    if (gy < M - 1) pull += sin(phases[i + M] - q - 0.68);
    return q + 0.04 + 0.12 * pull;
  });
}
