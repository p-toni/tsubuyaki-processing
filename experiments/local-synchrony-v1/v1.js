const N = 180;
let phases = Array.from({ length: N }, (_, i) => i * i);

function setup() {
  createCanvas(400, 400);
  stroke(235, 115);
}

function draw() {
  background(12);

  // Each oscillator advances at its own intrinsic pace and pulls toward its
  // two immediate neighbors on the ring (no shared clock, no global mean).
  phases = phases.map((phase, i) => {
    const pace = 0.04 + 0.005 * sin(i * 2.3);
    const left = phases[(i + N - 1) % N];
    const right = phases[(i + 1) % N];
    return phase + pace + 0.05 * (sin(left - phase) + sin(right - phase));
  });

  for (let i = 0; i < N; i++) {
    const angle = (i * TAU) / N;
    const phase = phases[i];
    const innerR = 68 + 26 * cos(phase);
    const outerR = 132 + 34 * sin(phase);
    const sweep = angle + 0.72 + 0.45 * cos(phase);
    line(
      200 + innerR * cos(angle),
      200 + innerR * sin(angle),
      200 + outerR * cos(sweep),
      200 + outerR * sin(sweep)
    );
  }
}
