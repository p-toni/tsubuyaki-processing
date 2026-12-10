#!/usr/bin/env node
// Locked Coder-Verifier Separated Autonomous Discovery Harness (Ladder G)
// Enforces non-editable complexity, hardware WebGL2 runtime, strict vitality,
// causal ablation collapse, dual-timescale (1-fps macro + 12-fps micro) media,
// causal-only AI kill-gating, and leak-checked SHA-256-sealed blind human ballots.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

export const LOCKED_BOUNDS = Object.freeze({
  maxGzipBytes: 1800,
  maxTokenCount: 4500,
  maxDrawMsMedian: 16.6,
  requiredFrames: 720,
  requiredFps: 60,
  maxControlToIntactMotionRatio: 0.25,
});

export const DEFAULT_FORBIDDEN_BALLOT_TERMS = Object.freeze([
  'rabbit', 'bunny', 'frog', 'toad', 'amphib', 'mammal', 'species', 'animal',
  'creature', 'serpent', 'snake', 'eel', 'worm', 'dragon', 'coral', 'plume',
  'convection', 'spinodal', 'phyla', 'genesis', 'omnis', 'bilateria', 'vortica',
  'caustica', 'suminagashi', 'lichena', 'chiralis', 'glaucus', 'vascular',
  'mitosis', 'toroid', 'gyroid', 'genome', 'evolved', 'autonomous', 'human-crafted',
  'map-elites', 'champion', 'baseline', 'control', 'ablation',
]);

export function sha256File(p) {
  return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
}

export function sha256Text(txt) {
  return crypto.createHash('sha256').update(txt).digest('hex');
}

export function checkControlSwitchInSource(src, controlVar = 'COUPLING') {
  const re = new RegExp(`(?:globalThis\\.${controlVar}|\\b${controlVar}\\b)`);
  return re.test(src);
}

export function evaluateComplexityGate(baselinePath, candidatePath) {
  const raw = execFileSync(
    'node',
    [path.join(ROOT, 'scripts/check-complexity.mjs'), '--compare', baselinePath, candidatePath],
    { encoding: 'utf8' }
  );
  const cmp = JSON.parse(raw);
  const c = cmp.candidate;
  const d = cmp.deltas;
  const reasons = [];
  if (c.tier !== 'micro-law') reasons.push(`tier=${c.tier} !== micro-law`);
  if (c.gzipBytes > LOCKED_BOUNDS.maxGzipBytes) reasons.push(`gzipBytes=${c.gzipBytes} > ${LOCKED_BOUNDS.maxGzipBytes}`);
  if (c.tokenCount > LOCKED_BOUNDS.maxTokenCount) reasons.push(`tokenCount=${c.tokenCount} > ${LOCKED_BOUNDS.maxTokenCount}`);
  if (d.isPureMinification !== false) reasons.push('isPureMinification=true (banned)');
  return { pass: reasons.length === 0, reasons, comparison: cmp };
}

export function evaluateCausalVitalityGate(intactVit, controlVit, intactSha, controlSha) {
  const reasons = [];
  if (!intactVit.pass || (intactVit.vetoes || []).length > 0 || (intactVit.warnings || []).length > 0) {
    reasons.push(`intact failed strict vitality: vetoes=${JSON.stringify(intactVit.vetoes)} warnings=${JSON.stringify(intactVit.warnings)}`);
  }
  if (intactSha && controlSha && intactSha === controlSha) {
    reasons.push('control MP4 is byte-identical to intact MP4 (dead/fake ablation switch)');
  }
  const ctrlFailedStrict =
    !controlVit.pass || (controlVit.vetoes || []).length > 0 || (controlVit.warnings || []).length > 0;
  const intactL1 = intactVit.motion?.overallL1 ?? 0;
  const ctrlL1 = controlVit.motion?.overallL1 ?? 0;
  const motionRatio = intactL1 > 0 ? ctrlL1 / intactL1 : 1;
  if (!ctrlFailedStrict && motionRatio > LOCKED_BOUNDS.maxControlToIntactMotionRatio) {
    reasons.push(`control did not collapse under ablation (strictPass=true, ratio=${motionRatio.toFixed(3)})`);
  }
  return {
    pass: reasons.length === 0,
    reasons,
    ctrlFailedStrict,
    motionRatio: +motionRatio.toFixed(4),
  };
}

export function scanBallotLeaks(html, extraTerms = []) {
  const terms = [...DEFAULT_FORBIDDEN_BALLOT_TERMS, ...extraTerms].filter(Boolean);
  const escaped = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const re = new RegExp(`(${escaped.join('|')})`, 'gi');
  const matches = html.match(re) || [];
  return { leakCount: matches.length, matches: [...new Set(matches.map((m) => m.toLowerCase()))] };
}

export function interleaveByCategory(items) {
  // Ensures no two consecutive items share the same category when mathematically possible
  // (directly fixes Ladder F S02 order-anchoring bias).
  const buckets = new Map();
  for (const item of items) {
    const cat = item.category || 'default';
    if (!buckets.has(cat)) buckets.set(cat, []);
    buckets.get(cat).push(item);
  }
  const result = [];
  let lastCat = null;
  while (result.length < items.length) {
    const candidates = [...buckets.entries()]
      .filter(([, arr]) => arr.length > 0)
      .sort((a, b) => b[1].length - a[1].length);
    const chosen = candidates.find(([cat]) => cat !== lastCat) || candidates[0];
    result.push(chosen[1].shift());
    lastCat = chosen[0];
  }
  return result;
}

export function buildDualTimescaleMedia(mp4Path, prefixPath) {
  const macroPath = `${prefixPath}_macro_1fps.jpg`;
  const microPath = `${prefixPath}_micro_12fps.jpg`;
  const dualPath = `${prefixPath}_dual.jpg`;
  const rowPath = `${prefixPath}_keyframes_5x1.jpg`;

  execFileSync('ffmpeg', [
    '-y', '-i', mp4Path, '-vf', 'fps=1,tile=4x3', '-frames:v', '1', macroPath,
  ], { stdio: 'ignore' });
  execFileSync('ffmpeg', [
    '-y', '-ss', '4.0', '-t', '1.0', '-i', mp4Path, '-vf', 'fps=12,tile=4x3', '-frames:v', '1', microPath,
  ], { stdio: 'ignore' });
  execFileSync('ffmpeg', [
    '-y', '-i', macroPath, '-i', microPath, '-filter_complex', 'vstack=inputs=2', dualPath,
  ], { stdio: 'ignore' });
  execFileSync('ffmpeg', [
    '-y', '-i', mp4Path,
    '-vf', "select='eq(n,0)+eq(n,180)+eq(n,360)+eq(n,540)+eq(n,719)',tile=5x1",
    '-fps_mode', 'vfr', '-frames:v', '1', rowPath,
  ], { stdio: 'ignore' });

  return { macroPath, microPath, dualPath, rowPath };
}

function runVitalityJson(mp4Path) {
  const res = spawnSync(
    'node',
    [path.join(ROOT, 'scripts/check-vitality.mjs'), mp4Path, '--strict'],
    { encoding: 'utf8' }
  );
  const out = (res.stdout || '').trim();
  if (!out) throw new Error(`check-vitality produced empty output for ${mp4Path}: ${res.stderr}`);
  return JSON.parse(out);
}

function renderSketch(sketchPath, outMp4) {
  const raw = execFileSync(
    'node',
    [
      path.join(ROOT, 'scripts/render-p5-webgl.mjs'),
      sketchPath,
      '--frames', String(LOCKED_BOUNDS.requiredFrames),
      '--fps', String(LOCKED_BOUNDS.requiredFps),
      '--out', outMp4,
    ],
    { encoding: 'utf8' }
  );
  return JSON.parse(raw);
}

export function verifyCandidate({
  baselinePath,
  candidatePath,
  outDir,
  controlVar = 'COUPLING',
  preambleJs = '',
  skipRender = false,
}) {
  fs.mkdirSync(outDir, { recursive: true });
  const candSrc = fs.readFileSync(candidatePath, 'utf8');
  const complexity = evaluateComplexityGate(baselinePath, candidatePath);
  const hasControlSwitch = checkControlSwitchInSource(candSrc, controlVar);

  const report = {
    schema: 'autonomous-loop-verify-v1',
    verifiedAt: new Date().toISOString(),
    baselinePath: path.resolve(baselinePath),
    candidatePath: path.resolve(candidatePath),
    candidateSha256: sha256File(candidatePath),
    controlVar,
    gates: {
      complexityOk: complexity.pass,
      controlSwitchPresentOk: hasControlSwitch,
      renderIntactOk: null,
      renderControlOk: null,
      vitalityAndCausalCollapseOk: null,
    },
    reasons: [
      ...complexity.reasons,
      ...(hasControlSwitch ? [] : [`missing ablation switch ${controlVar} in candidate source`]),
    ],
    complexity: complexity.comparison,
    render: null,
    vitality: null,
    media: null,
    pass: false,
  };

  if (skipRender || !complexity.pass || !hasControlSwitch) {
    report.pass = complexity.pass && hasControlSwitch && skipRender;
    fs.writeFileSync(path.join(outDir, 'verify-report.json'), JSON.stringify(report, null, 2) + '\n');
    return report;
  }

  const runIntact = path.join(outDir, '_run_intact.js');
  const runCtrl = path.join(outDir, '_run_control.js');
  const mp4Intact = path.join(outDir, 'intact.mp4');
  const mp4Ctrl = path.join(outDir, 'control.mp4');

  fs.writeFileSync(runIntact, `${preambleJs}\nglobalThis.${controlVar}=1;\n${candSrc}`);
  fs.writeFileSync(runCtrl, `${preambleJs}\nglobalThis.${controlVar}=0;\n${candSrc}`);

  const rIntact = renderSketch(runIntact, mp4Intact);
  const rCtrl = renderSketch(runCtrl, mp4Ctrl);
  report.render = { intact: rIntact, control: rCtrl };

  const intactRenderOk =
    (rIntact.errors || []).length === 0 &&
    rIntact.framesWritten === LOCKED_BOUNDS.requiredFrames &&
    rIntact.drawMsMedian <= LOCKED_BOUNDS.maxDrawMsMedian;
  const ctrlRenderOk =
    (rCtrl.errors || []).length === 0 &&
    rCtrl.framesWritten === LOCKED_BOUNDS.requiredFrames;

  report.gates.renderIntactOk = intactRenderOk;
  report.gates.renderControlOk = ctrlRenderOk;
  if (!intactRenderOk) report.reasons.push(`intact render failed: errors=${JSON.stringify(rIntact.errors)} drawMsMedian=${rIntact.drawMsMedian}`);
  if (!ctrlRenderOk) report.reasons.push(`control render failed: errors=${JSON.stringify(rCtrl.errors)}`);

  const vIntact = runVitalityJson(mp4Intact);
  const vCtrl = runVitalityJson(mp4Ctrl);
  const causal = evaluateCausalVitalityGate(vIntact, vCtrl, rIntact.mp4Sha256, rCtrl.mp4Sha256);
  report.vitality = { intact: vIntact, control: vCtrl, causal };
  report.gates.vitalityAndCausalCollapseOk = causal.pass;
  if (!causal.pass) report.reasons.push(...causal.reasons);

  const mIntact = buildDualTimescaleMedia(mp4Intact, path.join(outDir, 'intact'));
  const mCtrl = buildDualTimescaleMedia(mp4Ctrl, path.join(outDir, 'control'));
  report.media = { intact: mIntact, control: mCtrl };

  report.pass =
    report.gates.complexityOk &&
    report.gates.controlSwitchPresentOk &&
    report.gates.renderIntactOk &&
    report.gates.renderControlOk &&
    report.gates.vitalityAndCausalCollapseOk;

  fs.writeFileSync(path.join(outDir, 'verify-report.json'), JSON.stringify(report, null, 2) + '\n');
  return report;
}

export function runClaudeDualCausalKillGate(outDir) {
  const intactDual = path.join(outDir, 'intact_dual.jpg');
  const ctrlDual = path.join(outDir, 'control_dual.jpg');
  const blindDir = path.join(outDir, '_blind_causal');
  fs.rmSync(blindDir, { recursive: true, force: true });
  fs.mkdirSync(blindDir, { recursive: true });
  fs.copyFileSync(intactDual, path.join(blindDir, 'fwd_A.jpg'));
  fs.copyFileSync(ctrlDual, path.join(blindDir, 'fwd_B.jpg'));
  fs.copyFileSync(ctrlDual, path.join(blindDir, 'rev_A.jpg'));
  fs.copyFileSync(intactDual, path.join(blindDir, 'rev_B.jpg'));

  function ask(order) {
    const a = path.join(blindDir, `${order}_A.jpg`);
    const b = path.join(blindDir, `${order}_B.jpg`);
    const prompt =
      `Inspect BOTH dual-timescale contact sheets using Read:\n` +
      `- Sheet A: ${a}\n` +
      `- Sheet B: ${b}\n` +
      `Each sheet stacks a 12-second 1-fps macro arc (top 3 rows) above a 1-second 12-fps native burst (bottom 3 rows).\n` +
      `Causal & pathology kill-gate ONLY: which sheet shows genuine sustained physical evolution/motion without collapsing static, clipping, or noisy static?\n` +
      `Ignore filenames. Reply in strict JSON ONLY: {"winner":"A"|"B"|"tie","margin":"clear"|"slight"|"tie","reason":"one concise sentence"}\n`;
    const res = spawnSync(
      'claude',
      ['-p', '--model', 'claude-sonnet-4-6', '--allowedTools', 'Read', '--output-format', 'text'],
      { input: prompt, encoding: 'utf8', timeout: 90000 }
    );
    const txt = (res.stdout || '').trim();
    const m = txt.match(/\{[\s\S]*\}/);
    if (!m) return { winner: 'error', margin: 'error', reason: txt.slice(0, 200) };
    return JSON.parse(m[0]);
  }

  const fwd = ask('fwd');
  const rev = ask('rev');
  const fwdWin = fwd.winner === 'A';
  const revWin = rev.winner === 'B';
  const wins = (fwdWin ? 1 : 0) + (revWin ? 1 : 0);
  const flips = (fwdWin && !revWin) || (!fwdWin && revWin) ? 1 : 0;
  const result = {
    pass: wins === 2 && flips === 0,
    wins,
    flips,
    fwd,
    rev,
  };
  fs.writeFileSync(path.join(outDir, 'claude-causal.json'), JSON.stringify(result, null, 2) + '\n');
  return result;
}

function parseCliArgs(argv) {
  const cmd = argv[2];
  const args = {};
  for (let i = 3; i < argv.length; i++) {
    if (argv[i].startsWith('--')) {
      const k = argv[i].slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) args[k] = true;
      else { args[k] = next; i++; }
    }
  }
  return { cmd, args };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const { cmd, args } = parseCliArgs(process.argv);
  if (cmd === 'verify') {
    const rep = verifyCandidate({
      baselinePath: args.baseline,
      candidatePath: args.candidate,
      outDir: args['out-dir'],
      controlVar: args['control-var'] || 'COUPLING',
      preambleJs: args['preamble-js'] || '',
      skipRender: Boolean(args['skip-render']),
    });
    console.log(JSON.stringify(rep, null, 2));
    if (!rep.pass) process.exit(1);
  } else if (cmd === 'claude-causal') {
    const rep = runClaudeDualCausalKillGate(args['out-dir'] || args.dir);
    console.log(JSON.stringify(rep, null, 2));
    if (!rep.pass) process.exit(1);
  } else {
    console.error('Usage: node scripts/autonomous-loop.mjs verify --baseline <v1.js> --candidate <v2.js> --out-dir <dir> [--control-var COUPLING] [--preamble-js "..."]');
    console.error('       node scripts/autonomous-loop.mjs claude-causal --out-dir <dir>');
    process.exit(2);
  }
}
