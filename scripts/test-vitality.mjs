import assert from 'node:assert/strict';
import test from 'node:test';
import { analyzeFrames } from './check-vitality.mjs';

function makeFrame(w, h, fn) {
  const luma = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      luma[y * w + x] = Math.max(0, Math.min(255, Math.round(fn(x, y))));
    }
  }
  return { w, h, luma };
}

test('vetoes collapsed blank sequence', () => {
  const frames = Array.from({ length: 12 }, () => makeFrame(64, 64, () => 255));
  const res = analyzeFrames(frames);
  assert.equal(res.pass, false);
  assert.ok(res.vetoes.some(v => v.startsWith('COLLAPSED_BLANK')));
  assert.ok(res.vetoes.some(v => v.startsWith('DEAD_STATIC')));
});

test('vetoes dead static structured sequence', () => {
  const frames = Array.from({ length: 12 }, () =>
    makeFrame(64, 64, (x, y) => 128 + 100 * Math.sin(x * 0.25) * Math.cos(y * 0.25)),
  );
  const res = analyzeFrames(frames);
  assert.equal(res.pass, false);
  assert.ok(res.vetoes.some(v => v.startsWith('DEAD_STATIC')));
});

test('vetoes incompressible high-entropy white noise', () => {
  let s = 1234567;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const frames = Array.from({ length: 12 }, () => makeFrame(64, 64, () => rand() * 255));
  const res = analyzeFrames(frames);
  assert.equal(res.pass, false);
  assert.ok(res.vetoes.some(v => v.startsWith('HIGH_ENTROPY_NOISE')));
});

test('warns on late freeze when motion stops in final third', () => {
  const frames = Array.from({ length: 15 }, (_, t) => {
    const phase = t < 8 ? t * 0.6 : 8 * 0.6;
    return makeFrame(64, 64, (x, y) => 128 + 110 * Math.sin(x * 0.2 + phase) * Math.cos(y * 0.2));
  });
  const res = analyzeFrames(frames);
  assert.equal(res.pass, true);
  assert.ok(res.warnings.some(w => w.startsWith('LATE_FREEZE')));
});

test('passes sustained evolving coherent wave dynamics', () => {
  const frames = Array.from({ length: 15 }, (_, t) =>
    makeFrame(64, 64, (x, y) => {
      const r = Math.hypot(x - 32 - 8 * Math.cos(t * 0.25), y - 32 - 8 * Math.sin(t * 0.25));
      return 128 + 120 * Math.sin(r * 0.35 - t * 0.7);
    }),
  );
  const res = analyzeFrames(frames);
  assert.equal(res.pass, true);
  assert.equal(res.vetoes.length, 0);
  assert.ok(res.motion.lateToPeakRatio > 0.5);
  assert.ok(res.multiscaleComplexity.scaleRetention4xTo1x > 0.5);
});
