import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  evaluateComplexityGate,
  evaluateCausalVitalityGate,
  checkControlSwitchInSource,
  scanBallotLeaks,
  interleaveByCategory,
} from './autonomous-loop.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

test('locked complexity gate passes real micro-law (Genesis3D) and rejects pure syntactic minification', () => {
  const passRes = evaluateComplexityGate(
    path.join(ROOT, 'experiments/genesis-3d-f1-v1/v1.js'),
    path.join(ROOT, 'experiments/genesis-3d-f1-v1/kernel48.js')
  );
  assert.equal(passRes.pass, true);
  assert.equal(passRes.comparison.candidate.tier, 'micro-law');
  assert.ok(passRes.comparison.candidate.gzipBytes <= 1800);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'autoloop-test-'));
  const baseFile = path.join(tmpDir, 'base.js');
  const minFile = path.join(tmpDir, 'min.js');
  const readable = `
    // Pure minification trap test
    function computeFieldValue(alphaValue, betaValue, gammaValue) {
      let accumulatorValue = 0;
      for (let indexCounter = 0; indexCounter < 40; indexCounter++) {
        accumulatorValue += Math.sin(alphaValue * indexCounter + betaValue) * Math.cos(gammaValue * indexCounter);
      }
      return accumulatorValue;
    }
    const resultValue = computeFieldValue(0.3, 0.7, 1.1);
  `;
  const minified = `function a(b,c,d){let e=0;for(let f=0;f<40;f++)e+=Math.sin(b*f+c)*Math.cos(d*f);return e}const g=a(.3,.7,1.1);`;
  fs.writeFileSync(baseFile, readable);
  fs.writeFileSync(minFile, minified);

  const minRes = evaluateComplexityGate(baseFile, minFile);
  assert.equal(minRes.pass, false);
  assert.ok(minRes.reasons.some((r) => r.includes('isPureMinification')));
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('locked causal vitality gate rejects fake byte-identical control and uncollapsed control', () => {
  const goodIntact = { pass: true, vetoes: [], warnings: [], motion: { overallL1: 0.05 } };
  const deadCtrl = { pass: false, vetoes: ['DEAD_STATIC'], warnings: ['LATE_FREEZE'], motion: { overallL1: 0.0001 } };
  const liveCtrl = { pass: true, vetoes: [], warnings: [], motion: { overallL1: 0.048 } };

  const ok = evaluateCausalVitalityGate(goodIntact, deadCtrl, 'aaa', 'bbb');
  assert.equal(ok.pass, true);

  const fakeIdentical = evaluateCausalVitalityGate(goodIntact, deadCtrl, 'same', 'same');
  assert.equal(fakeIdentical.pass, false);
  assert.ok(fakeIdentical.reasons.some((r) => r.includes('byte-identical')));

  const uncollapsed = evaluateCausalVitalityGate(goodIntact, liveCtrl, 'aaa', 'bbb');
  assert.equal(uncollapsed.pass, false);
  assert.ok(uncollapsed.reasons.some((r) => r.includes('did not collapse')));

  assert.equal(checkControlSwitchInSource('const C = globalThis.COUPLING ?? 1;', 'COUPLING'), true);
  assert.equal(checkControlSwitchInSource('function draw(){ background(0); }', 'COUPLING'), false);
});

test('ballot leak scanner catches priming words and category interleaver prevents consecutive order-anchoring', () => {
  const cleanHtml = '<h1>Blind Review</h1><p>Watch clip S01 and write 2-8 words.</p>';
  assert.equal(scanBallotLeaks(cleanHtml).leakCount, 0);

  const leakyHtml = '<p>Does this evolved rabbit beat Genesis3D?</p>';
  const scan = scanBallotLeaks(leakyHtml);
  assert.ok(scan.leakCount >= 3);

  const raw = [
    { id: 'r1', category: 'embodied' },
    { id: 'r2', category: 'embodied' },
    { id: 'f1', category: 'field' },
    { id: 'f2', category: 'field' },
    { id: 'o1', category: 'open' },
  ];
  const interleaved = interleaveByCategory(raw);
  assert.equal(interleaved.length, raw.length);
  for (let i = 1; i < interleaved.length; i++) {
    assert.notEqual(interleaved[i].category, interleaved[i - 1].category);
  }
});
