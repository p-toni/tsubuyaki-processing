const M = 32;
const N = M * M;
let phases = Array.from({ length: N }, (_, i) => i * i * 0.7);

function setup() {
  createCanvas(400, 400);
  noStroke();
  fill(236, 224, 198, 92);
}

function draw() {
  background(11, 15, 20);

  for (let i = 0; i < N; i++) {
    const dx = (i % M) - 15.5;
    const dy = ((i / M) | 0) - 15.5;
    const fade = max(0, 1 - (dx * dx + dy * dy) / 248);
    const q = phases[i];
    const diam = fade * (8 + 8 * sin(q));
    if (diam > 0) {
      circle(200 + dx * 10 + 4 * cos(q), 200 + dy * 10 + 4 * sin(q), diam);
    }
  }

  // Local 2D Sakaguchi-Kuramoto coupling across immediate horizontal and vertical neighbors.
  phases = phases.map((q, i) => {
    const gx = i % M;
    const gy = (i / M) | 0;
    let pull = 0;
    if (gx > 0) pull += sin(phases[i - 1] - q - 0.65);
    if (gx < M - 1) pull += sin(phases[i + 1] - q - 0.65);
    if (gy > 0) pull += sin(phases[i - M] - q - 0.65);
    if (gy < M - 1) pull += sin(phases[i + M] - q - 0.65);
    return q + 0.05 + 0.14 * pull;
  });
}
