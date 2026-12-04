#!/usr/bin/env node
/**
 * Swap-Pair video judge qualification & cross-family consensus scorer.
 *
 * Implements bidirectional order-swap aggregation (Swap-Pair, 2026) and
 * causal-ablation + symmetry-invariance qualification gates (CodingVBench / Jury Duty, 2026).
 *
 * Usage:
 *   node experiments/video-judge-qualification-v1/score-swap-pair.mjs \
 *     --manifest <manifest.json> \
 *     --verdicts <verdicts.json> \
 *     [--second <second_family_verdicts.json>] \
 *     [--human <human_ballot.json>] \
 *     [--seal-out <sealed-predictions.json>] \
 *     [--json]
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Map a raw clip_1 / clip_2 / tie verdict onto canonical clip X / Y / tie.
 * @param {'clip_1'|'clip_2'|'tie'} raw
 * @param {'fwd'|'rev'} order
 * @returns {'X'|'Y'|'tie'}
 */
export function mapToCanonical(raw, order) {
  if (raw === 'tie') return 'tie';
  if (order === 'fwd') {
    if (raw === 'clip_1') return 'X';
    if (raw === 'clip_2') return 'Y';
  } else if (order === 'rev') {
    if (raw === 'clip_1') return 'Y';
    if (raw === 'clip_2') return 'X';
  }
  throw new Error(`Invalid raw verdict "${raw}" for order "${order}"`);
}

/**
 * Aggregate a forward and reverse blind trial under strict Swap-Pair rules.
 */
export function aggregateSwapPair(entry, fwdRecord, revRecord) {
  const fwdV = fwdRecord?.verdict ?? fwdRecord;
  const revV = revRecord?.verdict ?? revRecord;
  if (!fwdV || !revV) {
    return {
      id: entry.id,
      set: entry.set,
      label: entry.label,
      status: 'missing',
      canonicalWinner: null,
    };
  }

  const fwdCanon = mapToCanonical(fwdV.winner, 'fwd');
  const revCanon = mapToCanonical(revV.winner, 'rev');

  let swapStatus;
  let canonicalWinner;
  let strength;
  if (fwdCanon === revCanon && fwdCanon !== 'tie') {
    swapStatus = 'consistent_win';
    canonicalWinner = fwdCanon;
    strength = (fwdV.confidence === 'clear' && revV.confidence === 'clear') ? 'clear' : 'slight';
  } else if (fwdCanon === 'tie' && revCanon === 'tie') {
    swapStatus = 'consistent_tie';
    canonicalWinner = 'tie';
    strength = 'tie';
  } else if (fwdCanon === 'tie' || revCanon === 'tie') {
    swapStatus = 'partial_flip';
    canonicalWinner = 'tie';
    strength = 'ambiguous';
  } else {
    swapStatus = 'hard_order_flip';
    canonicalWinner = 'tie';
    strength = 'conflict';
  }

  const axesNames = ['felt_physics', 'temporal_arc', 'materiality', 'visual_poise'];
  const canonicalAxes = {};
  for (const ax of axesNames) {
    const fa = mapToCanonical(fwdV.axes?.[ax] ?? 'tie', 'fwd');
    const ra = mapToCanonical(revV.axes?.[ax] ?? 'tie', 'rev');
    canonicalAxes[ax] = fa === ra ? fa : 'conflict';
  }

  return {
    id: entry.id,
    set: entry.set,
    label: entry.label,
    clipX: entry.clipX,
    clipY: entry.clipY,
    groundTruth: entry.groundTruth,
    fwdRaw: fwdV.winner,
    fwdConfidence: fwdV.confidence,
    fwdCanonical: fwdCanon,
    revRaw: revV.winner,
    revConfidence: revV.confidence,
    revCanonical: revCanon,
    swapStatus,
    canonicalWinner,
    strength,
    canonicalAxes,
  };
}

/**
 * Score a single model family across the full qualification manifest.
 */
export function scoreFamily(manifest, verdicts) {
  const pairs = manifest.map((entry) =>
    aggregateSwapPair(entry, verdicts[`${entry.id}_fwd`], verdicts[`${entry.id}_rev`]),
  );

  const complete = pairs.filter((p) => p.status !== 'missing');
  const setA = complete.filter((p) => p.set === 'causal_ablation');
  const setB = complete.filter((p) => p.set === 'invariance');
  const setC = complete.filter((p) => p.set.startsWith('calibration_'));

  // Raw position bias across all evaluated trials
  let clip1Count = 0;
  let clip2Count = 0;
  let tieCount = 0;
  for (const p of complete) {
    for (const raw of [p.fwdRaw, p.revRaw]) {
      if (raw === 'clip_1') clip1Count++;
      else if (raw === 'clip_2') clip2Count++;
      else tieCount++;
    }
  }

  // Gate 1: Set A causal ablation accuracy (both-order consistent)
  const setACorrect = setA.filter(
    (p) => p.swapStatus === 'consistent_win' && p.canonicalWinner === p.groundTruth,
  ).length;
  const setAHardFlips = setA.filter((p) => p.swapStatus === 'hard_order_flip').length;
  const setAWrong = setA.filter(
    (p) => p.swapStatus === 'consistent_win' && p.canonicalWinner !== p.groundTruth,
  ).length;

  // Gate 2: Set B symmetry invariance
  const setBExplicitTies = setB.filter((p) => p.swapStatus === 'consistent_tie').length;
  const setBFalseWins = setB.filter((p) => p.swapStatus === 'consistent_win').length;
  const setBHardFlips = setB.filter((p) => p.swapStatus === 'hard_order_flip').length;

  // Gate 3: Overall order-swap stability
  const totalHardFlips = complete.filter((p) => p.swapStatus === 'hard_order_flip').length;
  const totalPartialFlips = complete.filter((p) => p.swapStatus === 'partial_flip').length;
  const totalConsistent = complete.filter(
    (p) => p.swapStatus === 'consistent_win' || p.swapStatus === 'consistent_tie',
  ).length;
  const hardFlipRate = complete.length > 0 ? totalHardFlips / complete.length : 0;

  const gates = {
    causalAblationPass: setA.length === 6 && setACorrect >= 5 && setAHardFlips === 0,
    invariancePass: setB.length === 3 && setBFalseWins === 0 && setBExplicitTies >= 2,
    orderStabilityPass: complete.length > 0 && hardFlipRate < 0.15,
  };
  gates.overallQualified =
    gates.causalAblationPass && gates.invariancePass && gates.orderStabilityPass;

  const summary = {
    totalPairs: manifest.length,
    evaluatedPairs: complete.length,
    positionCounts: { clip_1: clip1Count, clip_2: clip2Count, tie: tieCount },
    setA: {
      total: setA.length,
      correctConsistent: setACorrect,
      wrongConsistent: setAWrong,
      hardFlips: setAHardFlips,
      partialOrTie: setA.length - setACorrect - setAWrong - setAHardFlips,
      accuracy: setA.length > 0 ? +(setACorrect / setA.length).toFixed(4) : null,
    },
    setB: {
      total: setB.length,
      consistentTies: setBExplicitTies,
      falseConsistentWins: setBFalseWins,
      hardFlips: setBHardFlips,
      partialFlips: setB.length - setBExplicitTies - setBFalseWins - setBHardFlips,
    },
    stability: {
      consistentPairs: totalConsistent,
      partialFlips: totalPartialFlips,
      hardOrderFlips: totalHardFlips,
      hardFlipRate: +hardFlipRate.toFixed(4),
      exactAgreementRate: complete.length > 0 ? +(totalConsistent / complete.length).toFixed(4) : null,
    },
    setC: {
      total: setC.length,
      consistentWins: setC.filter((p) => p.swapStatus === 'consistent_win').length,
      consistentTies: setC.filter((p) => p.swapStatus === 'consistent_tie').length,
      partialFlips: setC.filter((p) => p.swapStatus === 'partial_flip').length,
      hardFlips: setC.filter((p) => p.swapStatus === 'hard_order_flip').length,
    },
    gates,
  };

  return { summary, pairs };
}

/**
 * Combine two independent model families into a strict cross-family jury.
 */
export function combineJury(familyA, familyB) {
  const byIdB = new Map(familyB.pairs.map((p) => [p.id, p]));
  const combined = [];
  let exactAgree = 0;
  let decisiveAgree = 0;
  let decisiveOppose = 0;

  for (const pa of familyA.pairs) {
    const pb = byIdB.get(pa.id);
    if (!pb || pa.status === 'missing' || pb.status === 'missing') continue;
    let juryWinner = 'tie';
    let juryStatus = 'split_or_uncertain';
    if (pa.canonicalWinner === pb.canonicalWinner) {
      exactAgree++;
      juryWinner = pa.canonicalWinner;
      juryStatus = juryWinner === 'tie' ? 'consensus_tie' : 'consensus_win';
      if (juryWinner !== 'tie') decisiveAgree++;
    } else if (pa.canonicalWinner !== 'tie' && pb.canonicalWinner !== 'tie') {
      juryStatus = 'inter_family_conflict';
      decisiveOppose++;
    }
    combined.push({
      id: pa.id,
      set: pa.set,
      label: pa.label,
      groundTruth: pa.groundTruth,
      familyA: pa.canonicalWinner,
      familyB: pb.canonicalWinner,
      juryWinner,
      juryStatus,
    });
  }

  return {
    totalPairs: combined.length,
    exactAgreementRate: combined.length > 0 ? +(exactAgree / combined.length).toFixed(4) : null,
    decisiveAgreements: decisiveAgree,
    decisiveConflicts: decisiveOppose,
    pairs: combined,
  };
}

/**
 * Score prospective human calibration ballot against canonical model/jury predictions on Set C.
 * Human ballot schema: { ratings: { C01: "X"|"Y"|"tie", ... } }
 */
export function scoreHumanAlignment(predictionsById, humanBallot) {
  const ratings = humanBallot.ratings ?? humanBallot;
  const rows = [];
  let decisiveBoth = 0;
  let decisiveAgree = 0;
  let exactThreeWay = 0;

  for (const [id, humanChoice] of Object.entries(ratings)) {
    const pred = predictionsById.get(id);
    if (!pred) continue;
    const modelChoice = pred.canonicalWinner ?? pred.juryWinner;
    const exact = modelChoice === humanChoice;
    if (exact) exactThreeWay++;
    if (humanChoice !== 'tie' && modelChoice !== 'tie') {
      decisiveBoth++;
      if (humanChoice === modelChoice) decisiveAgree++;
    }
    rows.push({ id, label: pred.label, modelChoice, humanChoice, exact });
  }

  return {
    ratedPairs: rows.length,
    exactThreeWayMatches: exactThreeWay,
    exactThreeWayRate: rows.length > 0 ? +(exactThreeWay / rows.length).toFixed(4) : null,
    decisiveOverlapCount: decisiveBoth,
    decisiveAgreementCount: decisiveAgree,
    decisiveAgreementRate: decisiveBoth > 0 ? +(decisiveAgree / decisiveBoth).toFixed(4) : null,
    rows,
  };
}

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--json') out.json = true;
    else if (arg.startsWith('--')) {
      const key = arg.slice(2);
      out[key] = argv[++i];
    }
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = parseArgs(process.argv.slice(2));
  const here = path.dirname(fileURLToPath(import.meta.url));
  const manifestPath = args.manifest ?? path.join(here, 'pairs-manifest.json');
  const verdictsPath = args.verdicts ?? path.join(here, 'results-gemini.json');

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const rawVerdicts = JSON.parse(fs.readFileSync(verdictsPath, 'utf8'));
  const verdicts = rawVerdicts.trials ?? rawVerdicts;

  const primary = scoreFamily(manifest, verdicts);
  const output = { primary };

  if (args['seal-out']) {
    const setCPredictions = primary.pairs
      .filter((p) => p.set.startsWith('calibration_'))
      .map((p) => ({
        id: p.id,
        set: p.set,
        label: p.label,
        clipX: p.clipX,
        clipY: p.clipY,
        canonicalWinner: p.canonicalWinner,
        swapStatus: p.swapStatus,
        strength: p.strength,
        canonicalAxes: p.canonicalAxes,
      }));
    const sealedPayload = JSON.stringify({
      schema: 'swap-pair-sealed-predictions-v1',
      family: rawVerdicts.family ?? 'gemini',
      predictions: setCPredictions,
    }, null, 2) + '\n';
    const sha256 = crypto.createHash('sha256').update(sealedPayload).digest('hex');
    fs.writeFileSync(args['seal-out'], sealedPayload, 'utf8');
    fs.writeFileSync(`${args['seal-out']}.sha256`, `${sha256}  ${path.basename(args['seal-out'])}\n`, 'utf8');
    output.sealedSetC = { file: args['seal-out'], sha256 };
  }

  if (args.second) {
    const secondRaw = JSON.parse(fs.readFileSync(args.second, 'utf8'));
    const second = scoreFamily(manifest, secondRaw.trials ?? secondRaw);
    output.second = second;
    output.jury = combineJury(primary, second);
  }

  if (args.human) {
    const humanBallot = JSON.parse(fs.readFileSync(args.human, 'utf8'));
    const sourcePairs = output.jury ? output.jury.pairs : primary.pairs;
    const byId = new Map(sourcePairs.map((p) => [p.id, p]));
    output.humanAlignment = scoreHumanAlignment(byId, humanBallot);
  }

  if (args.json) {
    console.log(JSON.stringify(output, null, 2));
  } else {
    const s = primary.summary;
    console.log(`Swap-Pair Qualification (${s.evaluatedPairs}/${s.totalPairs} pairs evaluated)`);
    console.log(`  Set A Causal Ablation : ${s.setA.correctConsistent}/${s.setA.total} consistent correct, ${s.setA.hardFlips} hard flips -> ${s.gates.causalAblationPass ? 'PASS' : 'FAIL'}`);
    console.log(`  Set B Invariance      : ${s.setB.consistentTies}/${s.setB.total} explicit ties, ${s.setB.falseConsistentWins} false wins -> ${s.gates.invariancePass ? 'PASS' : 'FAIL'}`);
    console.log(`  Order-Swap Stability  : ${s.stability.consistentPairs}/${s.evaluatedPairs} consistent, ${s.stability.hardOrderFlips} hard flips (${(s.stability.hardFlipRate * 100).toFixed(1)}%) -> ${s.gates.orderStabilityPass ? 'PASS' : 'FAIL'}`);
    console.log(`  Position counts (raw) : clip_1=${s.positionCounts.clip_1}, clip_2=${s.positionCounts.clip_2}, tie=${s.positionCounts.tie}`);
    console.log(`  Overall Qualified     : ${s.gates.overallQualified ? 'QUALIFIED' : 'NOT QUALIFIED'}`);
    if (output.sealedSetC) {
      console.log(`  Sealed Set C SHA-256  : ${output.sealedSetC.sha256}`);
    }
    if (output.jury) {
      console.log(`  2-Family Jury Agree   : ${(output.jury.exactAgreementRate * 100).toFixed(1)}% (${output.jury.decisiveAgreements} decisive agree, ${output.jury.decisiveConflicts} decisive conflict)`);
    }
    if (output.humanAlignment) {
      const h = output.humanAlignment;
      console.log(`  Human Alignment (C)   : ${h.decisiveAgreementCount}/${h.decisiveOverlapCount} decisive (${((h.decisiveAgreementRate ?? 0) * 100).toFixed(1)}%), ${h.exactThreeWayMatches}/${h.ratedPairs} 3-way`);
    }
  }
}
