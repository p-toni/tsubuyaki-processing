import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mapToCanonical,
  aggregateSwapPair,
  scoreFamily,
  combineJury,
  scoreHumanAlignment,
} from './score-swap-pair.mjs';

test('mapToCanonical maps forward and reverse orders symmetrically', () => {
  assert.equal(mapToCanonical('clip_1', 'fwd'), 'X');
  assert.equal(mapToCanonical('clip_2', 'fwd'), 'Y');
  assert.equal(mapToCanonical('clip_1', 'rev'), 'Y');
  assert.equal(mapToCanonical('clip_2', 'rev'), 'X');
  assert.equal(mapToCanonical('tie', 'fwd'), 'tie');
  assert.equal(mapToCanonical('tie', 'rev'), 'tie');
});

test('aggregateSwapPair classifies consistent win, consistent tie, partial flip, and hard flip', () => {
  const entry = { id: 'P1', set: 'causal_ablation', clipX: 'a', clipY: 'b', groundTruth: 'X', label: 'test' };
  const ax = (w) => ({ felt_physics: w, temporal_arc: w, materiality: w, visual_poise: w });

  const win = aggregateSwapPair(
    entry,
    { winner: 'clip_1', confidence: 'clear', axes: ax('clip_1') },
    { winner: 'clip_2', confidence: 'clear', axes: ax('clip_2') },
  );
  assert.equal(win.swapStatus, 'consistent_win');
  assert.equal(win.canonicalWinner, 'X');
  assert.equal(win.strength, 'clear');

  const tie = aggregateSwapPair(
    entry,
    { winner: 'tie', confidence: 'tie', axes: ax('tie') },
    { winner: 'tie', confidence: 'tie', axes: ax('tie') },
  );
  assert.equal(tie.swapStatus, 'consistent_tie');
  assert.equal(tie.canonicalWinner, 'tie');

  const partial = aggregateSwapPair(
    entry,
    { winner: 'clip_1', confidence: 'slight', axes: ax('clip_1') },
    { winner: 'tie', confidence: 'tie', axes: ax('tie') },
  );
  assert.equal(partial.swapStatus, 'partial_flip');
  assert.equal(partial.canonicalWinner, 'tie');

  const hardFlip = aggregateSwapPair(
    entry,
    { winner: 'clip_1', confidence: 'clear', axes: ax('clip_1') },
    { winner: 'clip_1', confidence: 'clear', axes: ax('clip_1') },
  );
  assert.equal(hardFlip.swapStatus, 'hard_order_flip');
  assert.equal(hardFlip.canonicalWinner, 'tie');
});

test('scoreFamily rejects always-tie panel and qualifies an accurate order-invariant judge', () => {
  const manifest = [
    ...Array.from({ length: 6 }, (_, i) => ({
      id: `A0${i + 1}`,
      set: 'causal_ablation',
      clipX: 'x',
      clipY: 'y',
      groundTruth: i % 2 === 0 ? 'X' : 'Y',
      label: `A0${i + 1}`,
    })),
    ...Array.from({ length: 3 }, (_, i) => ({
      id: `B0${i + 1}`,
      set: 'invariance',
      clipX: 'x',
      clipY: 'y',
      groundTruth: 'tie',
      label: `B0${i + 1}`,
    })),
  ];

  const alwaysTie = {};
  const goodJudge = {};
  for (const m of manifest) {
    alwaysTie[`${m.id}_fwd`] = { winner: 'tie', confidence: 'tie', axes: {} };
    alwaysTie[`${m.id}_rev`] = { winner: 'tie', confidence: 'tie', axes: {} };
    if (m.groundTruth === 'X') {
      goodJudge[`${m.id}_fwd`] = { winner: 'clip_1', confidence: 'clear', axes: {} };
      goodJudge[`${m.id}_rev`] = { winner: 'clip_2', confidence: 'clear', axes: {} };
    } else if (m.groundTruth === 'Y') {
      goodJudge[`${m.id}_fwd`] = { winner: 'clip_2', confidence: 'clear', axes: {} };
      goodJudge[`${m.id}_rev`] = { winner: 'clip_1', confidence: 'clear', axes: {} };
    } else {
      goodJudge[`${m.id}_fwd`] = { winner: 'tie', confidence: 'tie', axes: {} };
      goodJudge[`${m.id}_rev`] = { winner: 'tie', confidence: 'tie', axes: {} };
    }
  }

  const badRes = scoreFamily(manifest, alwaysTie);
  assert.equal(badRes.summary.gates.causalAblationPass, false);
  assert.equal(badRes.summary.gates.overallQualified, false);

  const goodRes = scoreFamily(manifest, goodJudge);
  assert.equal(goodRes.summary.gates.overallQualified, true);
  assert.equal(goodRes.summary.setA.correctConsistent, 6);
  assert.equal(goodRes.summary.setB.consistentTies, 3);

  const jury = combineJury(goodRes, goodRes);
  assert.equal(jury.exactAgreementRate, 1);
  assert.equal(jury.decisiveAgreements, 6);
  assert.equal(jury.decisiveConflicts, 0);

  const human = scoreHumanAlignment(
    new Map(goodRes.pairs.map((p) => [p.id, p])),
    { ratings: { A01: 'X', A02: 'Y', B01: 'tie' } },
  );
  assert.equal(human.exactThreeWayRate, 1);
  assert.equal(human.decisiveAgreementRate, 1);
});
