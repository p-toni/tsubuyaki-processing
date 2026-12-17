import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import {
  validateMode,
  compareMetric,
  evaluateVisualFloor,
  evaluateFixedRun0GuardVerdict,
  scanBallotLeaks,
  computeArchiveCell,
  initSession,
  runIteration,
  recordVideoGuard,
  getStatus,
  pauseSession,
  resumeSession,
  finalizeSession,
} from './run-experiment.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

test('validateMode enforces scalar/archive only and explicitly bans pairwise AI hill-climbing', () => {
  assert.equal(validateMode('scalar'), 'scalar');
  assert.equal(validateMode('archive'), 'archive');
  assert.throws(() => validateMode('pairwise'), /banned/i);
  assert.throws(() => validateMode('unknown'), /Invalid mode/);
});

test('compareMetric handles lower/higher direction and deterministic --keep-on-tie', () => {
  const better = compareMetric({ candidate: 1400, best: 1500, direction: 'lower' });
  assert.equal(better.improved, true);
  assert.equal(better.accept, true);

  const worse = compareMetric({ candidate: 1520, best: 1500, direction: 'lower' });
  assert.equal(worse.accept, false);

  const tieNoFlag = compareMetric({
    candidate: 1500, best: 1500, direction: 'lower',
    tieCandidate: 800, tieBest: 900, tieDirection: 'lower', keepOnTie: false,
  });
  assert.equal(tieNoFlag.tied, true);
  assert.equal(tieNoFlag.accept, false);

  const tieWithFlagBetter = compareMetric({
    candidate: 1500, best: 1500, direction: 'lower',
    tieCandidate: 800, tieBest: 900, tieDirection: 'lower', keepOnTie: true,
  });
  assert.equal(tieWithFlagBetter.tieImproved, true);
  assert.equal(tieWithFlagBetter.accept, true);

  const tieWithFlagWorse = compareMetric({
    candidate: 1500, best: 1500, direction: 'lower',
    tieCandidate: 950, tieBest: 900, tieDirection: 'lower', keepOnTie: true,
  });
  assert.equal(tieWithFlagWorse.accept, false);
});

test('evaluateVisualFloor and Fixed-Run-0 visual guard catch stripping without enabling AI hill-climbing', () => {
  const okFloor = evaluateVisualFloor({ multiscaleComplexity: { scale1x: 0.16, varianceRetention4xTo1x: 0.96 } }, 0.20);
  assert.equal(okFloor.pass, true);

  const strippedFloor = evaluateVisualFloor({ multiscaleComplexity: { scale1x: 0.12, varianceRetention4xTo1x: 0.96 } }, 0.20);
  assert.equal(strippedFloor.pass, false);
  assert.ok(strippedFloor.reasons.some((r) => r.includes('scale1x')));

  const badVar = evaluateVisualFloor({ multiscaleComplexity: { scale1x: 0.19, varianceRetention4xTo1x: 0.85 } }, 0.20);
  assert.equal(badVar.pass, false);

  const clearReg = evaluateFixedRun0GuardVerdict(
    { winner: 'A', margin: 'clear', reason: 'Run 0 richer' },
    { winner: 'B', margin: 'clear', reason: 'Run 0 richer' }
  );
  assert.equal(clearReg.pass, false);
  assert.equal(clearReg.visualRegression, true);

  const slightOnly = evaluateFixedRun0GuardVerdict(
    { winner: 'A', margin: 'slight', reason: 'slightly brighter' },
    { winner: 'B', margin: 'clear', reason: 'richer' }
  );
  assert.equal(slightOnly.pass, true);

  const tiePass = evaluateFixedRun0GuardVerdict(
    { winner: 'tie', margin: 'tie', reason: 'equivalent' },
    { winner: 'tie', margin: 'tie', reason: 'equivalent' }
  );
  assert.equal(tiePass.pass, true);

  const flipPass = evaluateFixedRun0GuardVerdict(
    { winner: 'A', margin: 'clear', reason: 'pos bias' },
    { winner: 'A', margin: 'clear', reason: 'pos bias' }
  );
  assert.equal(flipPass.pass, true);
  assert.equal(flipPass.flips, 1);
});

test('scanBallotLeaks ignores HTML attributes like <video controls> while catching visible leaks', () => {
  const cleanHtml = `
    <style>.control-bar { color: #fff; }</style>
    <script>const baseline = 1;</script>
    <video controls src="clip1.mp4"></video>
    <p>Watch clip H01 and pick the stronger motion.</p>
  `;
  assert.equal(scanBallotLeaks(cleanHtml).leakCount, 0);

  const leakyHtml = `<video controls src="x.mp4"></video><p>Compare compressed serpent vs original.</p>`;
  const scan = scanBallotLeaks(leakyHtml);
  assert.ok(scan.leakCount >= 3);
});

test('end-to-end git-isolated scalar session: init, keep, safe revert, tamper lock, pause/resume, and squash finalize', () => {
  const tmpRepo = fs.mkdtempSync(path.join(os.tmpdir(), 'autoresearch-git-test-'));
  try {
    const git = (...args) => execFileSync('git', args, { cwd: tmpRepo, encoding: 'utf8' }).trim();
    git('init', '-b', 'main');
    git('config', 'user.email', 'test@example.com');
    git('config', 'user.name', 'Test User');

    const expDir = path.join(tmpRepo, 'exp');
    fs.mkdirSync(expDir, { recursive: true });

    const baselineSrc = Array.from({ length: 45 }, (_, i) =>
      `function redundantHelperStage_${i}(alphaInput_${i}, betaInput_${i}) { const tempVal_${i} = Math.sin(alphaInput_${i} * ${(i + 1) * 0.13}) + Math.cos(betaInput_${i} * ${(i + 2) * 0.17}); return tempVal_${i} * ${i + 1.5}; }`
    ).join('\n') + '\nconst COUPLING = globalThis.COUPLING ?? 1;\n';

    const lawRun0 = [
      'const COUPLING = globalThis.COUPLING ?? 1;',
      'const stateVector = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6];',
      'function stepSystem(t) {',
      '  let acc = 0;',
      '  for (let i = 0; i < stateVector.length; i++) {',
      '    acc += Math.sin(t + stateVector[i] * 3.14159) * COUPLING + Math.cos(i * 0.77 + t * 0.5);',
      '  }',
      '  return acc + Math.sin(t * 2.3) * 0.4 + Math.cos(t * 1.9) * 0.3 + Math.sin(t * 4.1) * 0.2;',
      '}',
      'globalThis.__TEST_OUT = stepSystem(1.0);',
    ].join('\n');

    const checkLawSrc = `
      import fs from 'node:fs';
      const candPath = process.argv[2];
      const src = fs.readFileSync(candPath, 'utf8');
      const ok = src.includes('COUPLING') && !src.includes('BROKEN_PHYSICS');
      console.log(JSON.stringify({ pass: ok, checks: { valid: ok }, intact: { disp: ok ? 300 : 0 } }));
      if (!ok) process.exit(1);
    `;

    fs.writeFileSync(path.join(expDir, 'v1.js'), baselineSrc);
    fs.writeFileSync(path.join(expDir, 'law.js'), lawRun0);
    fs.writeFileSync(path.join(expDir, 'check-law.mjs'), checkLawSrc);
    fs.writeFileSync(path.join(tmpRepo, 'UNRELATED_NOTE.txt'), 'do not touch me\n');
    git('add', '.');
    git('commit', '-m', 'initial commit');

    const initRes = initSession({
      expDir,
      name: 'demo',
      mode: 'scalar',
      metric: 'gzipBytes',
      direction: 'lower',
      tieBreaker: 'tokenCount',
      mutableFiles: ['law.js'],
      baselinePath: 'v1.js',
      checkLawPath: 'check-law.mjs',
      controlVar: 'COUPLING',
      skipRender: true,
      gitEnabled: true,
    });
    assert.equal(git('rev-parse', '--abbrev-ref', 'HEAD'), 'auto/demo');
    assert.equal(initRes.entry.status, 'baseline');
    const run0Bytes = initRes.entry.gzipBytes;

    fs.writeFileSync(path.join(tmpRepo, 'UNRELATED_NOTE.txt'), 'local uncommitted edit preserved\n');

    const lawBetter = [
      'const COUPLING = globalThis.COUPLING ?? 1;',
      'function stepSystem(t) {',
      '  return Math.sin(t) * COUPLING;',
      '}',
      'globalThis.__TEST_OUT = stepSystem(1.0);',
    ].join('\n');
    fs.writeFileSync(path.join(expDir, 'law.js'), lawBetter);
    const r1 = runIteration({ expDir, hypothesis: 'remove redundant terms', skipRender: true });
    assert.equal(r1.status, 'keep');
    assert.ok(r1.gzipBytes < run0Bytes);
    assert.equal(fs.readFileSync(path.join(expDir, 'law.js'), 'utf8'), lawBetter);

    fs.writeFileSync(path.join(expDir, 'law.js'), lawRun0 + '\n// extra\nconst extra = Math.tan(1.23) + Math.atan2(3.1, 4.2);\n');
    const r2 = runIteration({ expDir, hypothesis: 'bloated experiment', skipRender: true });
    assert.equal(r2.status, 'discard');
    assert.equal(fs.readFileSync(path.join(expDir, 'law.js'), 'utf8'), lawBetter);
    assert.equal(fs.readFileSync(path.join(tmpRepo, 'UNRELATED_NOTE.txt'), 'utf8'), 'local uncommitted edit preserved\n');

    fs.writeFileSync(path.join(expDir, 'law.js'), 'const COUPLING = 1; // BROKEN_PHYSICS\n');
    const r3 = runIteration({ expDir, hypothesis: 'break physics', skipRender: true });
    assert.equal(r3.status, 'checks_failed');
    assert.equal(fs.readFileSync(path.join(expDir, 'law.js'), 'utf8'), lawBetter);

    fs.writeFileSync(path.join(expDir, 'check-law.mjs'), checkLawSrc + '\n// tampered\n');
    const r4 = runIteration({ expDir, hypothesis: 'try tampering verifier', skipRender: true });
    assert.equal(r4.status, 'checks_failed');
    assert.ok(r4.reasons.some((r) => r.includes('TAMPER_DETECTED')));
    fs.writeFileSync(path.join(expDir, 'check-law.mjs'), checkLawSrc);

    pauseSession(expDir, 'check pause');
    assert.throws(() => runIteration({ expDir, hypothesis: 'should fail while paused', skipRender: true }), /paused/i);
    const resumed = resumeSession(expDir);
    assert.equal(resumed.resumed, true);
    assert.ok(resumed.summary.includes('Dead Ends'));
    assert.equal(getStatus(expDir).kept, 1);

    git('checkout', '--', 'UNRELATED_NOTE.txt');

    const fin = finalizeSession({ expDir, merge: true });
    assert.equal(git('rev-parse', '--abbrev-ref', 'HEAD'), 'main');
    assert.ok(fin.squashCommit);
    assert.equal(fin.result.counts.kept, 1);
    assert.ok(fin.result.improvement.absolute < 0);
    assert.equal(computeArchiveCell({ a: 5, b: 20 }, [{ path: 'a', bins: [1, 4, 10] }, { path: 'b', bins: [10, 15] }]), 'b2_b2');
  } finally {
    fs.rmSync(tmpRepo, { recursive: true, force: true });
  }
});

test('H03 empirical regression: optical anti-clipping & luma-inflation floor catches serpent-h1 1072B against Run 0 b3-serpent', () => {
  const run0Vit = JSON.parse(
    execFileSync(
      'node',
      [path.join(ROOT, 'scripts/check-vitality.mjs'), path.join(ROOT, 'experiments/modeb-unseen-g2-v1/b3-serpent/b3-serpent.mp4')],
      { encoding: 'utf8' }
    )
  );
  const h1Vit = JSON.parse(
    execFileSync(
      'node',
      [path.join(ROOT, 'scripts/check-vitality.mjs'), path.join(ROOT, 'experiments/autoresearch-serpent-h1-v1/serpent-h1-best.mp4')],
      { encoding: 'utf8' }
    )
  );
  assert.ok(run0Vit.optical && h1Vit.optical);
  // Run 0 passes against itself
  const selfCheck = evaluateVisualFloor(run0Vit, run0Vit.multiscaleComplexity.scale1x, {}, run0Vit.optical);
  assert.equal(selfCheck.pass, true);
  // H1 1072B trips highlight clip + meanLuma + p95Luma inflation guards
  const h03Check = evaluateVisualFloor(h1Vit, run0Vit.multiscaleComplexity.scale1x, {}, run0Vit.optical);
  assert.equal(h03Check.pass, false);
  assert.ok(h03Check.reasons.some((r) => r.includes('OPTICAL_CLIP')));
  assert.ok(h03Check.reasons.some((r) => r.includes('OPTICAL_LUMA')));
  assert.ok(h03Check.reasons.some((r) => r.includes('OPTICAL_P95')));
});

test('--run0 physics lock catches 3D collapse & tampering; recordVideoGuard enforces promotion gate & verified-best rollback', () => {
  const tmpRepo = fs.mkdtempSync(path.join(os.tmpdir(), 'autoresearch-h03-test-'));
  try {
    const git = (...args) => execFileSync('git', args, { cwd: tmpRepo, encoding: 'utf8' }).trim();
    git('init', '-b', 'main');
    git('config', 'user.email', 'test@example.com');
    git('config', 'user.name', 'Test User');

    const expDir = path.join(tmpRepo, 'exp');
    fs.mkdirSync(expDir, { recursive: true });

    const baselineSrc = Array.from({ length: 45 }, (_, i) =>
      `function fillerStage_${i}(a_${i}, b_${i}) { return Math.sin(a_${i} * ${(i + 1) * 0.11}) + Math.cos(b_${i} * ${(i + 2) * 0.19}); }`
    ).join('\n') + '\nconst COUPLING = globalThis.COUPLING ?? 1;\n';

    const law3D = [
      'const COUPLING = globalThis.COUPLING ?? 1;',
      'const Y_SPAN = 0.20;',
      'const DISP = 620;',
      'function run() { return Math.sin(Y_SPAN + DISP) * COUPLING + Math.cos(1.23) + Math.sin(4.56) + Math.tan(0.11); }',
      'globalThis.__OUT = run();',
    ].join('\n');

    const checkLawSrc = `
      import fs from 'node:fs';
      const candPath = process.argv[2];
      const run0Idx = process.argv.indexOf('--run0');
      const run0 = run0Idx >= 0 ? JSON.parse(fs.readFileSync(process.argv[run0Idx + 1], 'utf8')) : null;
      const src = fs.readFileSync(candPath, 'utf8');
      const ySpan = Number((src.match(/Y_SPAN\\s*=\\s*([0-9.]+)/) || [0, 0])[1]);
      const disp = Number((src.match(/DISP\\s*=\\s*([0-9.]+)/) || [0, 0])[1]);
      const checks = {
        hasCoupling: src.includes('COUPLING'),
        ySpanRetained: !run0 || ySpan >= 0.75 * run0.intact.ySpan,
        dispRetained: !run0 || disp >= 0.80 * run0.intact.disp,
      };
      const pass = Object.values(checks).every(Boolean);
      console.log(JSON.stringify({ pass, checks, intact: { ySpan, disp } }));
      if (!pass) process.exit(1);
    `;

    fs.writeFileSync(path.join(expDir, 'v1.js'), baselineSrc);
    fs.writeFileSync(path.join(expDir, 'law.js'), law3D);
    fs.writeFileSync(path.join(expDir, 'check-law.mjs'), checkLawSrc);
    git('add', '.');
    git('commit', '-m', 'init');

    const initOut = initSession({
      expDir,
      name: 'h03lock',
      mode: 'scalar',
      metric: 'gzipBytes',
      direction: 'lower',
      baselinePath: 'v1.js',
      checkLawPath: 'check-law.mjs',
      controlVar: 'COUPLING',
      requireVideoGuard: true,
      skipRender: true,
      gitEnabled: true,
    });
    assert.ok(initOut.config.locks.run0PhysicsSha256);

    // Candidate collapsing 3D Y_SPAN to 0.00 must fail Stage 2 via --run0 physics.json!
    fs.writeFileSync(path.join(expDir, 'law.js'), 'const COUPLING=1,Y_SPAN=0.0,DISP=600;\n');
    const collapsed = runIteration({ expDir, hypothesis: 'collapse 3D to planar 2D', skipRender: true });
    assert.equal(collapsed.status, 'checks_failed');
    assert.ok(collapsed.reasons.some((r) => r.includes('ySpanRetained')));

    // Genuine 3D-preserving compression passes Stage 2!
    const lawSmaller3D = 'const COUPLING=globalThis.COUPLING??1,Y_SPAN=0.18,DISP=590;\n';
    fs.writeFileSync(path.join(expDir, 'law.js'), lawSmaller3D);
    const kept = runIteration({ expDir, hypothesis: 'preserve 3D pitch while compressing', skipRender: true });
    assert.equal(kept.status, 'keep');

    // finalize --merge must BLOCK without video-guard verdict when requireVideoGuard=true
    assert.throws(() => finalizeSession({ expDir, merge: true }), /missing native-video promotion verdict/i);

    // Recording a 2/2 clear Run-0 video regression must roll back to verified-best (Run 0)!
    const regRec = recordVideoGuard({
      expDir,
      fwd: { winner: 'A', margin: 'clear', reason: 'Run 0 smoother at 60fps' },
      rev: { winner: 'B', margin: 'clear', reason: 'Run 0 richer at 60fps' },
    });
    assert.equal(regRec.verdict.pass, false);
    assert.equal(regRec.rolledBack, true);
    assert.equal(fs.readFileSync(path.join(expDir, 'law.js'), 'utf8'), law3D);

    // Now make another valid keep, pass video guard, and finalize --merge cleanly!
    fs.writeFileSync(path.join(expDir, 'law.js'), lawSmaller3D);
    const kept2 = runIteration({ expDir, hypothesis: 'clean 3D compression verified', skipRender: true });
    assert.equal(kept2.status, 'keep');
    const okRec = recordVideoGuard({
      expDir,
      fwd: { winner: 'tie', margin: 'tie', reason: 'matched at 60fps' },
      rev: { winner: 'tie', margin: 'tie', reason: 'matched at 60fps' },
    });
    assert.equal(okRec.verdict.pass, true);
    const fin = finalizeSession({ expDir, merge: true });
    assert.ok(fin.squashCommit);
    assert.equal(git('rev-parse', '--abbrev-ref', 'HEAD'), 'main');
  } finally {
    fs.rmSync(tmpRepo, { recursive: true, force: true });
  }
});
