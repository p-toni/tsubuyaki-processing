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
  u[0] = f >= 24 && f <= 72 ? 0.75 * sin(PI * (f - 24) / 48) ** 2 : 0;
  u[N - 1] = f >= 46 && f <= 94 ? 0.75 * sin(PI * (f - 46) / 48) ** 2 : 0;

  // Nearest-neighbor elastic wave + golden-ratio bistable potential:
  // u = 0 (resting closed pod), u ~ 0.382 (barrier), u ~ 2.618 (open bloom).
  const acc = u.map((d, i) =>
    i && i < N - 1
      ? 0.25 * (u[i - 1] + u[i + 1] - 2 * d) + 0.0024 * d * (d * (3 - d) - 1)
      : 0
  );

  for (let i = 1; i < N - 1; i++) {
    v[i] = (v[i] + acc[i]) * 0.986;
    u[i] += v[i];
  }

  // Luminous filaments along a tapered arched spine; both sides open with u[i].
  strokeWeight(1.1);
  for (let i = 0; i < N; i++) {
    const p = i / (N - 1);
    const env = sin(PI * p);
    const open = max(0, u[i]);
    const slope = (u[i + 1] ?? u[i]) - (u[i - 1] ?? u[i]);
    const bx = 42 + 316 * p;
    const by = 204 - 12 * env;
    const spread = (8 + 54 * open) * env;
    const sweep = (14 + 34 * env) * (1 - 0.16 * open) + 18 * slope;

    const glow = min(1, open / 2.2);
    const crest = min(1, abs(slope) * 2.5);
    stroke(
      106 + 142 * glow + 24 * crest,
      148 + 68 * glow + 18 * crest,
      168 - 28 * glow + 12 * crest,
      88 + 98 * glow + 34 * crest
    );

    // Subtle luminous contact glint at the touched ends while contact lasts.
    if ((i === 0 || i === N - 1) && open > 0) {
      stroke(250, 226, 174, 240 * (open / 0.75));
      strokeWeight(4 + 8 * open);
      point(bx, by);
      strokeWeight(1.1);
    }

    for (const side of [-1, 1]) {
      bezier(
        bx, by,
        bx + sweep * 0.42, by + side * spread * 0.25,
        bx + sweep * 0.86, by + side * spread * 0.94,
        bx + sweep, by + side * spread
      );
    }
  }
}
