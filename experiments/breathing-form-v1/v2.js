function setup() {
  createCanvas(400, 400);
  stroke(145, 219, 201, 176);
  strokeWeight(1.6);
}

function draw() {
  background(13, 24, 31);
  const time = frameCount / 31;
  const scatter = 3.2 * max(0, cos(frameCount * PI / 360)) ** 2;

  for (let mark = 0; mark < 333; mark++) {
    const layer = cos(mark * 0.44);
    const radius = 88 + 22 * layer;
    const angle = mark * 2.4 + time / 3;
    const slip = scatter * sin(mark * 1.7);
    const lag = 0.72 + 0.48 * sin(time + layer) + slip;
    const reach = 0.23 / (1 + abs(slip));
    const onOrbit = phase => [
      200 + radius * cos(phase),
      200 + radius * sin(phase + lag + 0.37 * sin(phase)),
    ];
    // The same phase slip displaces the orbit and shortens its visible chord.
    line(...onOrbit(angle), ...onOrbit(angle + reach));
  }
}
