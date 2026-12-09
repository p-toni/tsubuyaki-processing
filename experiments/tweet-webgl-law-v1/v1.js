// Readable reference implementation of P2: Kuroshio
// Exact 2D regularized Biot-Savart coupled point-vortex fluid in a soft harmonic dish.
// Compressed to 280 X-weighted chars (276 raw code points) in post.txt.
const W = 400;
const N = 160;
const CORE2 = 49;
const BOWL = 1 / W;
const COUPLING = 1;

let vortices = [];

function setup() {
  createCanvas(W, W);
  background(245, 238, 224);
  for (let i = N; i--; ) {
    vortices[i] = [
      (i * 9) % W,
      (i * i) % W,
      i % 2 ? 9 : -9,
    ];
  }
}

function draw() {
  if (frameCount > 1) {
    background(245, 238, 224, 28);
  }
  for (const q of vortices) {
    const [x, y, g] = q;
    let u = 0.5 - x * BOWL;
    let v = 0.5 - y * BOWL;
    if (COUPLING) {
      for (const [ax, ay, h] of vortices) {
        const dx = ax - x;
        const dy = ay - y;
        const k = h / (dx * dx + dy * dy + CORE2);
        u += k * dy;
        v -= k * dx;
      }
    }
    stroke(99 - g * 9, 9, 9);
    q[0] += u;
    q[1] += v;
    line(q[0], q[1], x - 5 * u, y - 5 * v);
  }
}
