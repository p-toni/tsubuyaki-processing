function setup() {
  createCanvas(400, 400);
  stroke(145, 219, 201, 176);
  strokeWeight(1.6);
}

function draw() {
  background(13, 24, 31);
  const frame = frameCount;
  const breath = 0.72 + 0.48 * sin(frame / 31);
  const scatter = 3.2 * max(0, cos(frame * PI / 360)) ** 2;

  for (let mark = 0; mark < 333; mark++) {
    const radius = 88 + 22 * cos(mark * 0.44);
    const angle = mark * 2.4 + frame / 81;
    const lag = breath + scatter * sin(mark * 1.7);
    const onOrbit = phase => [
      200 + radius * cos(phase),
      200 + radius * sin(phase + lag + 0.37 * sin(phase)),
    ];
    // A mark is the short chord between two phases of the same orbit.
    line(...onOrbit(angle), ...onOrbit(angle + 0.095));
  }
}
