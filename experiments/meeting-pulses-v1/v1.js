const N = 96;
const u = new Array(N).fill(0);
const v = new Array(N).fill(0);

function setup() {
  createCanvas(400, 400);
  noFill();
}

function draw() {
  background(12, 15, 20);
  const f = frameCount;

  // Two equal, slightly staggered local touches at the left (i = 0) and right (i = N - 1) ends.
  u[0] = f >= 24 && f <= 72 ? 0.68 * sin(PI * (f - 24) / 48) ** 2 : 0;
  u[N - 1] = f >= 46 && f <= 94 ? 0.68 * sin(PI * (f - 46) / 48) ** 2 : 0;

  // Local nearest-neighbor wave coupling + golden-ratio bistable potential:
  // u = 0 (closed rest), u ~ 0.382 (threshold barrier), u ~ 2.618 (open bloom).
  const acc = u.map((d, i) => {
    if (i === 0 || i === N - 1) return 0;
    const lap = u[i - 1] + u[i + 1] - 2 * d;
    return 0.25 * lap - 0.0024 * d + 0.0024 * d * d * (3 - d);
  });

  for (let i = 1; i < N - 1; i++) {
    v[i] = (v[i] + acc[i]) * 0.993;
    u[i] += v[i];
  }

  // Draw the two edge touch marks when active.
  for (const [end, sx, sy] of [[0, 44, 208], [N - 1, 356, 192]]) {
    if (u[end] > 0) {
      const a = 240 * (u[end] / 0.68);
      stroke(248, 224, 176, a * 0.65);
      strokeWeight(1.4);
      circle(sx, sy, 6 + 26 * u[end]);
    }
  }

  // Draw N paired curved filaments forming a sleeping pod that unfurls where the pulses meet.
  strokeWeight(1.1);
  for (let i = 0; i < N; i++) {
    const p = i / (N - 1);
    const env = sin(PI * p);
    const open = max(0, u[i]);
    const slope = (u[i + 1] ?? u[i]) - (u[i - 1] ?? u[i]);
    const bx = 44 + 312 * p;
    const by = 208 - 16 * p - 14 * sin(PI * p);
    const flare = (0.16 + 0.42 * open) * (0.28 + 0.72 * env);

    // Closed filaments rest cool slate-teal; unfurling filaments catch warm ivory-gold light.
    const t = min(1, open / 2.2);
    const rim = min(1, abs(slope) * 2.2);
    stroke(
      112 + 134 * t + 32 * rim,
      152 + 64 * t + 20 * rim,
      168 - 22 * t + 14 * rim,
      82 + 92 * t + 38 * rim
    );

    for (const side of [-1, 1]) {
      const reach = 36 + 52 * env + 14 * open * env;
      const angle = side * (0.14 + 0.52 * open * (0.45 + 0.55 * env)) + 0.28 * slope;
      const tx = bx + cos(angle) * reach * (1 - 0.35 * p);
      const ty = by + side * (5 + 48 * flare) + sin(angle) * reach * 0.55;
      const cx1 = bx + reach * 0.36;
      const cy1 = by + side * (2 + 18 * flare);
      const cx2 = tx - reach * 0.24;
      const cy2 = ty + side * (8 * open * env);
      bezier(bx, by, cx1, cy1, cx2, cy2, tx, ty);
    }
  }
}
