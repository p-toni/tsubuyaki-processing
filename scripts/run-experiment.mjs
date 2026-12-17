#!/usr/bin/env node
// Unified Autoresearch & Locked Coder-Verifier Harness (pi-autoresearch 2.0 + Antigravity x Carbon)
// Enforces:
//   - Only deterministic `scalar` or `archive` (MAP-Elites) inner-loop rules (`pairwise` AI hill-climbing banned)
//   - Non-editable complexity (<= 1,800 B gzip, <= 4,500 tokens, isPureMinification: false)
//   - SHA-256 tamper verification of locked baseline, check-law verifier, and Run-0 visual reference
//   - Safe `.auto/best/` snapshots on isolated branch `auto/<name>` (never `git reset --hard`)
//   - 5-stage fast-fail pipeline with per-stage timing and `longest:` bottleneck surfacing
//   - Fixed-Run-0 visual non-regression veto for scalar compression (rejects only 2/2 clear Run-0 wins)
//   - Leak-checked, category-interleaved, SHA-256-sealed blind human ballot utilities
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
  minScale1xRetention: 0.75,
  minVarianceRetention4xTo1x: 0.92,
  maxHighlightClipDelta: 0.02,
  minHighlightClipCeiling: 0.03,
  maxMeanLumaIncrease: 0.07,
  maxP95LumaIncrease: 0.10,
});

export const ALLOWED_MODES = Object.freeze(['scalar', 'archive']);

export const DEFAULT_FORBIDDEN_BALLOT_TERMS = Object.freeze([
  'rabbit', 'bunny', 'frog', 'toad', 'amphib', 'mammal', 'species', 'animal',
  'creature', 'serpent', 'snake', 'eel', 'worm', 'dragon', 'coral', 'plume',
  'convection', 'spinodal', 'phyla', 'genesis', 'omnis', 'bilateria', 'vortica',
  'caustica', 'suminagashi', 'lichena', 'chiralis', 'glaucus', 'vascular',
  'mitosis', 'toroid', 'gyroid', 'genome', 'evolved', 'autonomous', 'human-crafted',
  'map-elites', 'champion', 'baseline', 'control', 'ablation', 'compressed',
  'original', 'autoresearch', 'run0',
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
  if (c.tier !== 'micro-law' && c.tier !== 'tweet') reasons.push(`tier=${c.tier} exceeds micro-law`);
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

export function evaluateVisualFloor(intactVit, run0Scale1x, opts = {}, run0Optical = null) {
  const minScaleRet = opts.minScale1xRetention ?? LOCKED_BOUNDS.minScale1xRetention;
  const minVarRet = opts.minVarianceRetention4xTo1x ?? LOCKED_BOUNDS.minVarianceRetention4xTo1x;
  const maxClipDelta = opts.maxHighlightClipDelta ?? LOCKED_BOUNDS.maxHighlightClipDelta;
  const minClipCeil = opts.minHighlightClipCeiling ?? LOCKED_BOUNDS.minHighlightClipCeiling;
  const maxMeanInc = opts.maxMeanLumaIncrease ?? LOCKED_BOUNDS.maxMeanLumaIncrease;
  const maxP95Inc = opts.maxP95LumaIncrease ?? LOCKED_BOUNDS.maxP95LumaIncrease;

  const reasons = [];
  const mc = intactVit?.multiscaleComplexity || {};
  const scale1x = mc.scale1x ?? 0;
  const varRet = mc.varianceRetention4xTo1x ?? 0;
  if (run0Scale1x != null && run0Scale1x > 0 && scale1x < minScaleRet * run0Scale1x) {
    reasons.push(
      `VISUAL_FLOOR: scale1x=${scale1x.toFixed(4)} < ${(minScaleRet * run0Scale1x).toFixed(4)} (${(minScaleRet * 100).toFixed(0)}% of run0 ${run0Scale1x.toFixed(4)})`
    );
  }
  if (varRet < minVarRet) {
    reasons.push(`VISUAL_FLOOR: varianceRetention4xTo1x=${varRet.toFixed(4)} < ${minVarRet}`);
  }

  const opt = intactVit?.optical || null;
  if (opt && run0Optical) {
    const clipCeil = Math.max((run0Optical.highlightClipFrac ?? 0) + maxClipDelta, minClipCeil);
    if (opt.highlightClipFrac > clipCeil) {
      reasons.push(
        `OPTICAL_CLIP: highlightClipFrac=${opt.highlightClipFrac.toFixed(4)} > ${clipCeil.toFixed(4)} (run0=${(run0Optical.highlightClipFrac ?? 0).toFixed(4)})`
      );
    }
    if (run0Optical.meanLuma != null && opt.meanLuma - run0Optical.meanLuma > maxMeanInc) {
      reasons.push(
        `OPTICAL_LUMA: meanLuma=${opt.meanLuma.toFixed(4)} exceeds run0=${run0Optical.meanLuma.toFixed(4)} by +${(opt.meanLuma - run0Optical.meanLuma).toFixed(4)} (> +${maxMeanInc})`
      );
    }
    if (run0Optical.p95Luma != null && opt.p95Luma - run0Optical.p95Luma > maxP95Inc) {
      reasons.push(
        `OPTICAL_P95: p95Luma=${opt.p95Luma.toFixed(4)} exceeds run0=${run0Optical.p95Luma.toFixed(4)} by +${(opt.p95Luma - run0Optical.p95Luma).toFixed(4)} (> +${maxP95Inc})`
      );
    }
  }
  return { pass: reasons.length === 0, reasons, scale1x, varianceRetention4xTo1x: varRet, optical: opt };
}

export function stripHtmlToVisibleText(html) {
  return String(html || '')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function scanBallotLeaks(html, extraTerms = []) {
  const visible = stripHtmlToVisibleText(html);
  const terms = [...DEFAULT_FORBIDDEN_BALLOT_TERMS, ...extraTerms].filter(Boolean);
  const escaped = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const re = new RegExp(`(${escaped.join('|')})`, 'gi');
  const matches = visible.match(re) || [];
  return { leakCount: matches.length, matches: [...new Set(matches.map((m) => m.toLowerCase()))] };
}

export function interleaveByCategory(items) {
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

export function validateMode(mode) {
  if (mode === 'pairwise') {
    throw new Error(
      "Mode 'pairwise' is banned: inner-loop AI aesthetic hill-climbing causes compounding bias (0.75^15 = 1.3% drift-free). Use 'scalar' or 'archive'."
    );
  }
  if (!ALLOWED_MODES.includes(mode)) {
    throw new Error(`Invalid mode '${mode}'. Allowed modes: ${ALLOWED_MODES.join(', ')}.`);
  }
  return mode;
}

export function compareMetric({
  candidate,
  best,
  direction = 'lower',
  tieCandidate = null,
  tieBest = null,
  tieDirection = 'lower',
  keepOnTie = false,
}) {
  if (candidate == null || !Number.isFinite(candidate)) {
    return { improved: false, tied: false, tieImproved: false, accept: false, delta: null };
  }
  if (best == null || !Number.isFinite(best)) {
    return { improved: true, tied: false, tieImproved: false, accept: true, delta: 0 };
  }
  const delta = +(candidate - best).toFixed(6);
  const improved = direction === 'lower' ? candidate < best : candidate > best;
  const tied = candidate === best;
  let tieImproved = false;
  if (tied && keepOnTie && tieCandidate != null && tieBest != null) {
    tieImproved = tieDirection === 'lower' ? tieCandidate < tieBest : tieCandidate > tieBest;
  }
  return {
    improved,
    tied,
    tieImproved,
    accept: improved || tieImproved,
    delta,
  };
}

export function getNestedValue(obj, fieldPath) {
  if (!obj || !fieldPath) return undefined;
  const shorthand = {
    gzipBytes: 'complexity.gzipBytes',
    tokenCount: 'complexity.tokenCount',
    canonicalBytes: 'complexity.canonicalBytes',
    rawCodePoints: 'complexity.rawCodePoints',
    drawMsMedian: 'render.intact.drawMsMedian',
    scale1x: 'vitality.intact.multiscaleComplexity.scale1x',
    overallL1: 'vitality.intact.motion.overallL1',
  };
  const resolved = shorthand[fieldPath] || fieldPath;
  return resolved.split('.').reduce((acc, k) => (acc != null ? acc[k] : undefined), obj);
}

export function computeArchiveCell(data, axes = []) {
  const coords = axes.map((ax) => {
    const val = getNestedValue(data, ax.path);
    if (val == null || !Number.isFinite(val)) return 'na';
    const bins = ax.bins || [];
    let idx = 0;
    for (let i = 0; i < bins.length; i++) {
      if (val >= bins[i]) idx = i + 1;
    }
    return `b${idx}`;
  });
  return coords.join('_');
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

function askClaudePair(aPath, bPath, promptBody) {
  const prompt =
    `Inspect BOTH dual-timescale contact sheets using Read:\n` +
    `- Sheet A: ${aPath}\n` +
    `- Sheet B: ${bPath}\n` +
    `Each sheet stacks a 12-second 1-fps macro arc (top 3 rows) above a 1-second 12-fps native burst (bottom 3 rows).\n` +
    `${promptBody}\n` +
    `Ignore filenames. Reply in strict JSON ONLY: {"winner":"A"|"B"|"tie","margin":"clear"|"slight"|"tie","reason":"one concise sentence"}\n`;
  const res = spawnSync(
    'claude',
    ['-p', '--model', 'claude-sonnet-4-6', '--allowedTools', 'Read', '--output-format', 'text'],
    { input: prompt, encoding: 'utf8', timeout: 120000 }
  );
  const txt = (res.stdout || '').trim();
  const m = txt.match(/\{[\s\S]*\}/);
  if (!m) return { winner: 'error', margin: 'error', reason: (txt || res.stderr || 'no output').slice(0, 200) };
  try {
    return JSON.parse(m[0]);
  } catch {
    return { winner: 'error', margin: 'error', reason: m[0].slice(0, 200) };
  }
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

  const q = 'Causal & pathology kill-gate ONLY: which sheet shows genuine sustained physical evolution/motion without collapsing static, clipping, or noisy static?';
  const fwd = askClaudePair(path.join(blindDir, 'fwd_A.jpg'), path.join(blindDir, 'fwd_B.jpg'), q);
  const rev = askClaudePair(path.join(blindDir, 'rev_A.jpg'), path.join(blindDir, 'rev_B.jpg'), q);
  const fwdWin = fwd.winner === 'A';
  const revWin = rev.winner === 'B';
  const wins = (fwdWin ? 1 : 0) + (revWin ? 1 : 0);
  const flips = (fwdWin && !revWin) || (!fwdWin && revWin) ? 1 : 0;
  const result = { pass: wins === 2 && flips === 0, wins, flips, fwd, rev };
  fs.writeFileSync(path.join(outDir, 'claude-causal.json'), JSON.stringify(result, null, 2) + '\n');
  return result;
}

export function evaluateFixedRun0GuardVerdict(fwd, rev) {
  const run0ClearFwd = fwd?.winner === 'A' && fwd?.margin === 'clear';
  const run0ClearRev = rev?.winner === 'B' && rev?.margin === 'clear';
  const run0Wins = (fwd?.winner === 'A' ? 1 : 0) + (rev?.winner === 'B' ? 1 : 0);
  const candWins = (fwd?.winner === 'B' ? 1 : 0) + (rev?.winner === 'A' ? 1 : 0);
  const flips =
    (fwd?.winner === 'A' && rev?.winner === 'A') || (fwd?.winner === 'B' && rev?.winner === 'B') ? 1 : 0;
  const visualRegression = run0ClearFwd && run0ClearRev && flips === 0;
  return {
    pass: !visualRegression,
    visualRegression,
    run0Wins,
    candWins,
    flips,
    fwd,
    rev,
  };
}

export function runFixedRun0VisualGuard(run0DualPath, candDualPath, outDir) {
  const blindDir = path.join(outDir, '_blind_visual_guard');
  fs.rmSync(blindDir, { recursive: true, force: true });
  fs.mkdirSync(blindDir, { recursive: true });
  fs.copyFileSync(run0DualPath, path.join(blindDir, 'fwd_A.jpg'));
  fs.copyFileSync(candDualPath, path.join(blindDir, 'fwd_B.jpg'));
  fs.copyFileSync(candDualPath, path.join(blindDir, 'rev_A.jpg'));
  fs.copyFileSync(run0DualPath, path.join(blindDir, 'rev_B.jpg'));

  const q =
    'Structural glitch & pathology veto ONLY (explicitly DISCOUNT global brightness, saturation, or caustic intensity). Compare form continuity, geometry smoothness, absence of mechanical segmentation/tearing/clipping blowout, and sustained organic motion. Pick a winner ONLY if one sheet has a clear structural or motion defect; otherwise reply tie.';
  const fwd = askClaudePair(path.join(blindDir, 'fwd_A.jpg'), path.join(blindDir, 'fwd_B.jpg'), q);
  const rev = askClaudePair(path.join(blindDir, 'rev_A.jpg'), path.join(blindDir, 'rev_B.jpg'), q);
  const result = evaluateFixedRun0GuardVerdict(fwd, rev);
  fs.writeFileSync(path.join(outDir, 'visual-guard.json'), JSON.stringify(result, null, 2) + '\n');
  return result;
}

function resolveExpDir(expDir) {
  const abs = path.resolve(expDir);
  return fs.existsSync(abs) ? fs.realpathSync(abs) : abs;
}

function autoDirOf(expDir) {
  return path.join(resolveExpDir(expDir), '.auto');
}

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function writeJson(p, obj) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(obj, null, 2) + '\n');
}

export function readLogEntries(expDir) {
  const logPath = path.join(autoDirOf(expDir), 'log.jsonl');
  if (!fs.existsSync(logPath)) return [];
  return fs
    .readFileSync(logPath, 'utf8')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => JSON.parse(l));
}

function appendLogEntry(expDir, entry) {
  const logPath = path.join(autoDirOf(expDir), 'log.jsonl');
  fs.mkdirSync(path.dirname(logPath), { recursive: true });
  fs.appendFileSync(logPath, JSON.stringify(entry) + '\n');
}

function copyMutableFiles(expDir, mutableFiles, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  for (const rel of mutableFiles) {
    const src = path.join(expDir, rel);
    const dst = path.join(destDir, rel);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
  }
}

function restoreMutableFiles(expDir, mutableFiles, srcDir) {
  for (const rel of mutableFiles) {
    const src = path.join(srcDir, rel);
    const dst = path.join(expDir, rel);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
  }
}

function gitRun(cwd, args, opts = {}) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: opts.stdio || 'pipe' }).trim();
}

function findGitRoot(dir) {
  try {
    return gitRun(dir, ['rev-parse', '--show-toplevel']);
  } catch {
    return null;
  }
}

function commitPathsIfChanged(gitRoot, relPaths, message) {
  gitRun(gitRoot, ['add', '--', ...relPaths]);
  const status = gitRun(gitRoot, ['status', '--porcelain', '--', ...relPaths]);
  if (!status) return null;
  gitRun(gitRoot, ['commit', '-m', message]);
  return gitRun(gitRoot, ['rev-parse', '--short', 'HEAD']);
}

export function verifyLocks(expDir, config) {
  const reasons = [];
  const check = (label, relOrAbs, expected) => {
    if (!expected || !relOrAbs) return;
    const p = path.isAbsolute(relOrAbs) ? relOrAbs : path.join(expDir, relOrAbs);
    if (!fs.existsSync(p)) {
      reasons.push(`TAMPER_DETECTED: locked ${label} missing (${relOrAbs})`);
      return;
    }
    const actual = sha256File(p);
    if (actual !== expected) {
      reasons.push(`TAMPER_DETECTED: locked ${label} SHA-256 mismatch (expected ${expected.slice(0, 12)}, got ${actual.slice(0, 12)})`);
    }
  };
  check('baseline', config.baselinePath, config.locks?.baselineSha256);
  check('check-law', config.checkLawPath, config.locks?.checkLawSha256);
  if (config.locks?.run0PhysicsSha256) {
    check('run0_physics', path.join('.auto', 'run0', 'physics.json'), config.locks.run0PhysicsSha256);
  }
  if (config.locks?.run0DualSha256) {
    check('run0_dual', path.join('.auto', 'run0', 'intact_dual.jpg'), config.locks.run0DualSha256);
  }
  return { pass: reasons.length === 0, reasons };
}

function findLongestStage(stagesMs) {
  let bestKey = null;
  let bestVal = -1;
  for (const [k, v] of Object.entries(stagesMs || {})) {
    if (typeof v === 'number' && v > bestVal) {
      bestVal = v;
      bestKey = k;
    }
  }
  return bestKey ? { stage: bestKey, ms: bestVal } : { stage: 'none', ms: 0 };
}

export function buildSummaryMarkdown(config, entries) {
  const run0 = entries.find((e) => e.run === 0) || null;
  const kept = entries.filter((e) => e.status === 'keep' || e.status === 'baseline');
  const latestBest = kept[kept.length - 1] || run0;
  const counts = {
    total: entries.length,
    baseline: entries.filter((e) => e.status === 'baseline').length,
    keep: entries.filter((e) => e.status === 'keep').length,
    discard: entries.filter((e) => e.status === 'discard').length,
    checks_failed: entries.filter((e) => e.status === 'checks_failed').length,
    crash: entries.filter((e) => e.status === 'crash').length,
  };

  const stageTotals = {};
  for (const e of entries) {
    for (const [k, v] of Object.entries(e.stagesMs || {})) {
      if (typeof v === 'number') stageTotals[k] = (stageTotals[k] || 0) + v;
    }
  }
  const cumLongest = findLongestStage(stageTotals);

  const lines = [
    `# Autoresearch Session: ${config.name}`,
    '',
    `- **Mode:** \`${config.mode}\` | **Metric:** \`${config.metric}\` (${config.direction}) | **Tie-breaker:** \`${config.tieBreaker || 'none'}\` (${config.tieDirection || 'lower'})`,
    `- **Branch:** \`${config.branch || 'no-git'}\` (base: \`${config.baseBranch || 'n/a'}\`) | **Mutable files:** ${config.mutableFiles.map((f) => `\`${f}\``).join(', ')}`,
    `- **Locks (SHA-256):** baseline \`${(config.locks?.baselineSha256 || '').slice(0, 12)}\`, check-law \`${(config.locks?.checkLawSha256 || '').slice(0, 12)}\``,
    `- **Progress:** ${counts.total - counts.baseline} iterations (${counts.keep} kept, ${counts.discard} discarded, ${counts.checks_failed} checks_failed, ${counts.crash} crash)`,
  ];

  if (run0 && latestBest) {
    const deltaRun0 =
      run0.metricValue != null && latestBest.metricValue != null
        ? +(latestBest.metricValue - run0.metricValue).toFixed(4)
        : null;
    const pct =
      run0.metricValue && latestBest.metricValue != null
        ? +(((latestBest.metricValue - run0.metricValue) / run0.metricValue) * 100).toFixed(2)
        : null;
    lines.push(
      `- **Baseline (Run 0):** \`${run0.metricValue}\` (tokens: \`${run0.tokenCount ?? 'n/a'}\`, scale1x: \`${run0.scale1x ?? 'n/a'}\`)`,
      `- **Current Best (Run #${latestBest.run}):** \`${latestBest.metricValue}\` (delta vs Run 0: \`${deltaRun0}\` / \`${pct}%\`, tokens: \`${latestBest.tokenCount ?? 'n/a'}\`, drawMs: \`${latestBest.drawMsMedian ?? 'n/a'}\`)`,
      `- **Cumulative Bottleneck:** \`longest: ${cumLongest.stage}\` (${(cumLongest.ms / 1000).toFixed(1)}s across session)`
    );
  }

  lines.push(
    '',
    '## Run Log',
    '',
    '| Run | Status | Metric | Delta | Tokens | Draw ms | Total s | Longest Stage | Hypothesis / Failure |',
    '|---:|---|---:|---:|---:|---:|---:|---|---|'
  );

  for (const e of entries) {
    const ls = e.longestStage ? `${e.longestStage.stage} (${(e.longestStage.ms / 1000).toFixed(1)}s)` : '-';
    const note =
      e.status === 'keep' || e.status === 'baseline'
        ? (e.hypothesis || '').replace(/\|/g, '/')
        : `${(e.hypothesis || '').replace(/\|/g, '/')} — *${(e.reasons || []).slice(0, 2).join('; ').replace(/\|/g, '/')}*`;
    lines.push(
      `| ${e.run} | ${e.status} | ${e.metricValue ?? '-'} | ${e.deltaFromBest ?? '-'} | ${e.tokenCount ?? '-'} | ${e.drawMsMedian ?? '-'} | ${e.totalMs != null ? (e.totalMs / 1000).toFixed(1) : '-'} | ${ls} | ${note} |`
    );
  }

  const deadEnds = entries.filter((e) => e.status === 'discard' || e.status === 'checks_failed' || e.status === 'crash');
  if (deadEnds.length > 0) {
    lines.push('', '## Dead Ends (Do Not Retry)', '');
    for (const d of deadEnds.slice(-12)) {
      lines.push(`- **Run #${d.run} (${d.status}):** ${d.hypothesis || '(no hypothesis)'} → ${(d.reasons || []).join('; ')}`);
    }
  }

  return lines.join('\n') + '\n';
}

function getBestFromLog(entries) {
  const active = entries.filter((e) => e.status === 'keep' || e.status === 'baseline' || e.status === 'rollback');
  return active[active.length - 1] || null;
}

function runPhysicsVerifier(expDir, checkLawPath, candidatePath, run0PhysicsPath = null) {
  const absCheck = path.isAbsolute(checkLawPath) ? checkLawPath : path.join(expDir, checkLawPath);
  const absCand = path.isAbsolute(candidatePath) ? candidatePath : path.join(expDir, candidatePath);
  const cliArgs = [absCheck, absCand];
  if (run0PhysicsPath && fs.existsSync(run0PhysicsPath)) {
    cliArgs.push('--run0', run0PhysicsPath);
  }
  const res = spawnSync('node', cliArgs, {
    cwd: expDir,
    encoding: 'utf8',
    timeout: 60000,
  });
  const stdout = (res.stdout || '').trim();
  let parsed = null;
  if (stdout) {
    const m = stdout.match(/\{[\s\S]*\}/);
    if (m) {
      try { parsed = JSON.parse(m[0]); } catch { parsed = null; }
    }
  }
  const pass = res.status === 0 && parsed?.pass === true;
  const reasons = [];
  if (!pass) {
    if (parsed?.checks) {
      const failed = Object.entries(parsed.checks).filter(([, ok]) => !ok).map(([k]) => k);
      reasons.push(`physics verifier failed checks: ${failed.join(', ') || 'unknown'}`);
    } else {
      reasons.push(`physics verifier exited ${res.status}: ${(res.stderr || stdout).slice(0, 220)}`);
    }
  }
  return { pass, reasons, result: parsed };
}

function shouldRunClaudeStructuralVeto(entries, candidateMetric, config) {
  const everyN = config.visualGuard?.claudeEveryNKeeps ?? 4;
  const minPct = config.visualGuard?.claudeMinPctDelta ?? 5;
  if (everyN <= 1 && minPct <= 0) return true;
  let lastIdx = -1;
  for (let i = entries.length - 1; i >= 0; i--) {
    if (entries[i].visualGuard) { lastIdx = i; break; }
  }
  const refEntry = lastIdx >= 0 ? entries[lastIdx] : entries.find((e) => e.run === 0);
  const keepsSince = entries.slice(lastIdx + 1).filter((e) => e.status === 'keep').length + 1;
  if (keepsSince >= everyN) return true;
  if (refEntry?.metricValue && candidateMetric != null) {
    const pct = (Math.abs(candidateMetric - refEntry.metricValue) / Math.abs(refEntry.metricValue)) * 100;
    if (pct >= minPct) return true;
  }
  return false;
}

function pruneRunDir(runDir, keepDualJpg = false) {
  if (!runDir || !fs.existsSync(runDir)) return;
  for (const name of fs.readdirSync(runDir)) {
    const p = path.join(runDir, name);
    const st = fs.statSync(p);
    if (st.isDirectory() && name.startsWith('_blind_')) {
      fs.rmSync(p, { recursive: true, force: true });
    } else if (st.isFile()) {
      const drop =
        name.endsWith('.mp4') ||
        name.startsWith('_run_') ||
        name.endsWith('_macro_1fps.jpg') ||
        name.endsWith('_micro_12fps.jpg') ||
        (!keepDualJpg && name.endsWith('.jpg'));
      if (drop) fs.unlinkSync(p);
    }
  }
}

function pruneAllRunsMedia(autoDir) {
  const runsRoot = path.join(autoDir, 'runs');
  if (!fs.existsSync(runsRoot)) return;
  for (const d of fs.readdirSync(runsRoot)) {
    const p = path.join(runsRoot, d);
    if (fs.statSync(p).isDirectory()) pruneRunDir(p, false);
  }
}

function copyTreeSync(srcDir, dstDir) {
  if (!fs.existsSync(srcDir)) return;
  fs.rmSync(dstDir, { recursive: true, force: true });
  fs.cpSync(srcDir, dstDir, { recursive: true });
}

function executeFiveStages({
  expDir,
  config,
  runIndex,
  entries = [],
  isBaseline = false,
  bestEntry = null,
  keepOnTie = false,
  skipRender = false,
  skipAiGuard = false,
}) {
  const autoDir = autoDirOf(expDir);
  const runDir = path.join(autoDir, 'runs', `run-${String(runIndex).padStart(3, '0')}`);
  fs.mkdirSync(runDir, { recursive: true });
  const primaryRel = config.mutableFiles[0];
  const candidatePath = path.join(expDir, primaryRel);
  const baselinePath = path.isAbsolute(config.baselinePath)
    ? config.baselinePath
    : path.join(expDir, config.baselinePath);

  const stagesMs = {};
  const data = { complexity: null, physics: null, render: null, vitality: null, visualGuard: null, causalGate: null };
  const reasons = [];
  const timed = (name, fn) => {
    const t0 = Date.now();
    try {
      return fn();
    } finally {
      stagesMs[name] = Date.now() - t0;
    }
  };

  let stage1Ok = false;
  timed('stage1_complexity_and_locks', () => {
    const lockCheck = verifyLocks(expDir, config);
    if (!lockCheck.pass) {
      reasons.push(...lockCheck.reasons);
      return;
    }
    const candSrc = fs.readFileSync(candidatePath, 'utf8');
    if (config.controlVar && !checkControlSwitchInSource(candSrc, config.controlVar)) {
      reasons.push(`missing ablation switch ${config.controlVar} in ${primaryRel}`);
      return;
    }
    const comp = evaluateComplexityGate(baselinePath, candidatePath);
    data.complexity = comp.comparison.candidate;
    data.complexityFull = comp.comparison;
    if (!comp.pass) {
      reasons.push(...comp.reasons);
      return;
    }
    stage1Ok = true;
  });

  if (!stage1Ok) {
    return { status: 'checks_failed', stagesMs, data, reasons, runDir };
  }

  let stage2Ok = true;
  if (config.checkLawPath) {
    timed('stage2_grade1_physics', () => {
      const run0PhysPath = isBaseline ? null : path.join(autoDir, 'run0', 'physics.json');
      const phys = runPhysicsVerifier(expDir, config.checkLawPath, candidatePath, run0PhysPath);
      data.physics = phys.result;
      if (!phys.pass) {
        stage2Ok = false;
        reasons.push(...phys.reasons);
      }
    });
  }
  if (!stage2Ok) {
    return { status: 'checks_failed', stagesMs, data, reasons, runDir };
  }

  const metricValEarly = getNestedValue(data, config.metric);
  const tieValEarly = config.tieBreaker ? getNestedValue(data, config.tieBreaker) : null;
  if (!isBaseline && config.mode === 'scalar' && metricValEarly != null) {
    const cmp = compareMetric({
      candidate: metricValEarly,
      best: bestEntry?.metricValue,
      direction: config.direction,
      tieCandidate: tieValEarly,
      tieBest: bestEntry?.tieValue,
      tieDirection: config.tieDirection,
      keepOnTie,
    });
    if (!cmp.accept) {
      const tieMsg = cmp.tied ? (keepOnTie ? ` (tied, tie-breaker ${tieValEarly} not better than ${bestEntry?.tieValue})` : ' (tied, --keep-on-tie not set)') : '';
      reasons.push(`metric ${config.metric}=${metricValEarly} did not beat best=${bestEntry?.metricValue}${tieMsg} (fast-discard before WebGL2)`);
      return { status: 'discard', stagesMs, data, reasons, runDir, cmp };
    }
  }

  if (skipRender) {
    return { status: isBaseline ? 'baseline' : 'keep', stagesMs, data, reasons, runDir };
  }

  const candSrc = fs.readFileSync(candidatePath, 'utf8');
  const preamble = config.controlPreamble || '';
  const runIntactJs = path.join(runDir, '_run_intact.js');
  const mp4Intact = path.join(runDir, 'intact.mp4');
  fs.writeFileSync(runIntactJs, `${preamble}\nglobalThis.${config.controlVar}=1;\n${candSrc}`);

  let stage3Ok = false;
  timed('stage3_render_intact_vitality', () => {
    const rIntact = renderSketch(runIntactJs, mp4Intact);
    data.render = { intact: rIntact, control: null };
    if ((rIntact.errors || []).length > 0 || rIntact.framesWritten !== LOCKED_BOUNDS.requiredFrames) {
      reasons.push(`intact render failed: errors=${JSON.stringify(rIntact.errors)} frames=${rIntact.framesWritten}`);
      return;
    }
    if (rIntact.drawMsMedian > LOCKED_BOUNDS.maxDrawMsMedian) {
      reasons.push(`drawMsMedian=${rIntact.drawMsMedian} > ${LOCKED_BOUNDS.maxDrawMsMedian}`);
      return;
    }
    const vIntact = runVitalityJson(mp4Intact);
    data.vitality = { intact: vIntact, control: null, causal: null };
    if (!vIntact.pass || (vIntact.vetoes || []).length > 0 || (vIntact.warnings || []).length > 0) {
      reasons.push(`intact strict vitality failed: vetoes=${JSON.stringify(vIntact.vetoes)} warnings=${JSON.stringify(vIntact.warnings)}`);
      return;
    }
    if (!isBaseline && config.visualGuard?.enabled) {
      const vf = evaluateVisualFloor(
        vIntact,
        config.locks?.run0Scale1x,
        config.visualGuard,
        config.locks?.run0Optical || null
      );
      data.visualFloor = vf;
      if (!vf.pass) {
        reasons.push(...vf.reasons);
        return;
      }
    }
    stage3Ok = true;
  });

  if (!stage3Ok) {
    return { status: 'checks_failed', stagesMs, data, reasons, runDir };
  }

  const runCtrlJs = path.join(runDir, '_run_control.js');
  const mp4Ctrl = path.join(runDir, 'control.mp4');
  fs.writeFileSync(runCtrlJs, `${preamble}\nglobalThis.${config.controlVar}=0;\n${candSrc}`);

  let stage4Ok = false;
  timed('stage4_render_control_collapse', () => {
    const rCtrl = renderSketch(runCtrlJs, mp4Ctrl);
    data.render.control = rCtrl;
    if ((rCtrl.errors || []).length > 0 || rCtrl.framesWritten !== LOCKED_BOUNDS.requiredFrames) {
      reasons.push(`control render failed: errors=${JSON.stringify(rCtrl.errors)} frames=${rCtrl.framesWritten}`);
      return;
    }
    const vCtrl = runVitalityJson(mp4Ctrl);
    const causal = evaluateCausalVitalityGate(
      data.vitality.intact,
      vCtrl,
      data.render.intact.mp4Sha256,
      rCtrl.mp4Sha256
    );
    data.vitality.control = vCtrl;
    data.vitality.causal = causal;
    if (!causal.pass) {
      reasons.push(...causal.reasons);
      return;
    }
    stage4Ok = true;
  });

  if (!stage4Ok) {
    return { status: 'checks_failed', stagesMs, data, reasons, runDir };
  }

  let cmp = null;
  let archiveCell = null;
  if (!isBaseline) {
    if (config.mode === 'scalar') {
      const mVal = getNestedValue(data, config.metric);
      const tVal = config.tieBreaker ? getNestedValue(data, config.tieBreaker) : null;
      cmp = compareMetric({
        candidate: mVal,
        best: bestEntry?.metricValue,
        direction: config.direction,
        tieCandidate: tVal,
        tieBest: bestEntry?.tieValue,
        tieDirection: config.tieDirection,
        keepOnTie,
      });
      if (!cmp.accept) {
        reasons.push(`metric ${config.metric}=${mVal} did not beat best=${bestEntry?.metricValue}`);
        return { status: 'discard', stagesMs, data, reasons, runDir, cmp };
      }
    } else if (config.mode === 'archive') {
      const cellsPath = path.join(autoDir, 'archive', 'cells.json');
      const cells = fs.existsSync(cellsPath) ? readJson(cellsPath) : {};
      archiveCell = computeArchiveCell(data, config.archive?.axes || []);
      const qVal = getNestedValue(data, config.archive?.qualityPath || config.metric);
      const existing = cells[archiveCell];
      cmp = compareMetric({
        candidate: qVal,
        best: existing?.quality,
        direction: config.archive?.qualityDirection || config.direction,
      });
      if (existing && !cmp.improved) {
        reasons.push(`archive cell ${archiveCell} quality=${qVal} did not beat elite=${existing.quality}`);
        return { status: 'discard', stagesMs, data, reasons, runDir, cmp, archiveCell };
      }
    }
  }

  let stage5Ok = true;
  timed('stage5_selective_media_and_guard', () => {
    const mIntact = buildDualTimescaleMedia(mp4Intact, path.join(runDir, 'intact'));
    const mCtrl = buildDualTimescaleMedia(mp4Ctrl, path.join(runDir, 'control'));
    data.media = { intact: mIntact, control: mCtrl };

    if (!isBaseline && !skipAiGuard && config.visualGuard?.enabled && config.visualGuard?.useFixedRun0SwapPair) {
      const mValCur = getNestedValue(data, config.metric);
      const run0Dual = path.join(autoDir, 'run0', 'intact_dual.jpg');
      if (fs.existsSync(run0Dual) && shouldRunClaudeStructuralVeto(entries, mValCur, config)) {
        const vg = runFixedRun0VisualGuard(run0Dual, mIntact.dualPath, runDir);
        data.visualGuard = vg;
        if (!vg.pass) {
          stage5Ok = false;
          reasons.push(
            `VISUAL_REGRESSION: fixed Run-0 beat candidate 2/2 clear (fwd="${vg.fwd?.reason || ''}", rev="${vg.rev?.reason || ''}")`
          );
        }
      }
    }

    if (stage5Ok && !isBaseline && !skipAiGuard && config.claudeCausalKillGate) {
      const cg = runClaudeDualCausalKillGate(runDir);
      data.causalGate = cg;
      if (!cg.pass) {
        stage5Ok = false;
        reasons.push(`CLAUDE_CAUSAL_KILL: wins=${cg.wins}/2 flips=${cg.flips}`);
      }
    }
  });

  if (!stage5Ok) {
    return { status: 'checks_failed', stagesMs, data, reasons, runDir, cmp, archiveCell };
  }

  return { status: isBaseline ? 'baseline' : 'keep', stagesMs, data, reasons, runDir, cmp, archiveCell };
}

export function initSession({
  expDir,
  name,
  mode = 'scalar',
  metric = 'gzipBytes',
  direction = 'lower',
  tieBreaker = 'tokenCount',
  tieDirection = 'lower',
  mutableFiles = ['law.js'],
  baselinePath = 'v1.js',
  checkLawPath = 'check-law.mjs',
  controlVar = 'IMPULSE',
  controlPreamble = '',
  visualGuard = true,
  useFixedRun0SwapPair = true,
  requireVideoGuard = false,
  claudeEveryNKeeps = 4,
  claudeMinPctDelta = 5,
  claudeCausalKillGate = false,
  archive = null,
  gitEnabled = true,
  skipRender = false,
}) {
  validateMode(mode);
  const absExp = resolveExpDir(expDir);
  const autoDir = autoDirOf(absExp);
  if (fs.existsSync(path.join(autoDir, 'config.json'))) {
    throw new Error(`Autoresearch session already initialized in ${autoDir}`);
  }
  const absBase = path.isAbsolute(baselinePath) ? baselinePath : path.join(absExp, baselinePath);
  const absCheck = checkLawPath
    ? (path.isAbsolute(checkLawPath) ? checkLawPath : path.join(absExp, checkLawPath))
    : null;
  const absPrimary = path.join(absExp, mutableFiles[0]);
  if (!fs.existsSync(absPrimary)) throw new Error(`Mutable file missing: ${absPrimary}`);
  if (!fs.existsSync(absBase)) throw new Error(`Baseline file missing: ${absBase}`);
  if (absCheck && !fs.existsSync(absCheck)) throw new Error(`check-law file missing: ${absCheck}`);

  let gitRoot = null;
  let baseBranch = null;
  let branch = null;
  if (gitEnabled) {
    gitRoot = findGitRoot(absExp);
    if (gitRoot) {
      baseBranch = gitRun(gitRoot, ['rev-parse', '--abbrev-ref', 'HEAD']);
      branch = baseBranch.startsWith('auto/') ? baseBranch : `auto/${name}`;
      if (baseBranch !== branch) {
        const exists = spawnSync('git', ['show-ref', '--verify', '--quiet', `refs/heads/${branch}`], { cwd: gitRoot }).status === 0;
        gitRun(gitRoot, exists ? ['checkout', branch] : ['checkout', '-b', branch]);
      }
    }
  }

  fs.mkdirSync(autoDir, { recursive: true });
  const config = {
    schema: 'autoresearch-config-v2',
    name,
    createdAt: new Date().toISOString(),
    expDir: absExp,
    gitEnabled: Boolean(gitRoot),
    baseBranch,
    branch,
    mode,
    metric,
    direction,
    tieBreaker,
    tieDirection,
    mutableFiles,
    baselinePath,
    checkLawPath,
    controlVar,
    controlPreamble,
    claudeCausalKillGate,
    visualGuard: {
      enabled: Boolean(visualGuard),
      minScale1xRetention: LOCKED_BOUNDS.minScale1xRetention,
      minVarianceRetention4xTo1x: LOCKED_BOUNDS.minVarianceRetention4xTo1x,
      maxHighlightClipDelta: LOCKED_BOUNDS.maxHighlightClipDelta,
      minHighlightClipCeiling: LOCKED_BOUNDS.minHighlightClipCeiling,
      maxMeanLumaIncrease: LOCKED_BOUNDS.maxMeanLumaIncrease,
      maxP95LumaIncrease: LOCKED_BOUNDS.maxP95LumaIncrease,
      useFixedRun0SwapPair: Boolean(useFixedRun0SwapPair),
      requireVideoGuard: Boolean(requireVideoGuard),
      claudeEveryNKeeps,
      claudeMinPctDelta,
    },
    archive: archive || null,
    locks: {
      baselineSha256: sha256File(absBase),
      checkLawSha256: absCheck ? sha256File(absCheck) : null,
      run0LawSha256: sha256File(absPrimary),
      run0PhysicsSha256: null,
      run0DualSha256: null,
      run0Scale1x: null,
      run0Optical: null,
    },
  };

  copyMutableFiles(absExp, mutableFiles, path.join(autoDir, 'run0'));
  copyMutableFiles(absExp, mutableFiles, path.join(autoDir, 'best'));
  copyMutableFiles(absExp, mutableFiles, path.join(autoDir, 'verified-best'));
  writeJson(path.join(autoDir, 'config.json'), config);

  const res = executeFiveStages({
    expDir: absExp,
    config,
    runIndex: 0,
    entries: [],
    isBaseline: true,
    skipRender,
    skipAiGuard: true,
  });

  if (res.status !== 'baseline') {
    throw new Error(`Run 0 baseline failed verification: ${res.reasons.join('; ')}`);
  }

  if (res.data.physics) {
    const physPath = path.join(autoDir, 'run0', 'physics.json');
    writeJson(physPath, res.data.physics);
    config.locks.run0PhysicsSha256 = sha256File(physPath);
  }

  if (!skipRender && res.data.media?.intact?.dualPath) {
    fs.copyFileSync(res.data.media.intact.dualPath, path.join(autoDir, 'run0', 'intact_dual.jpg'));
    fs.copyFileSync(path.join(res.runDir, 'intact.mp4'), path.join(autoDir, 'run0', 'intact.mp4'));
    fs.copyFileSync(res.data.media.intact.rowPath, path.join(autoDir, 'run0', 'intact_keyframes_5x1.jpg'));
    fs.mkdirSync(path.join(autoDir, 'best', 'media'), { recursive: true });
    fs.copyFileSync(path.join(res.runDir, 'intact.mp4'), path.join(autoDir, 'best', 'media', 'intact.mp4'));
    fs.copyFileSync(path.join(res.runDir, 'control.mp4'), path.join(autoDir, 'best', 'media', 'control.mp4'));
    fs.copyFileSync(res.data.media.intact.dualPath, path.join(autoDir, 'best', 'media', 'intact_dual.jpg'));
    fs.copyFileSync(res.data.media.intact.rowPath, path.join(autoDir, 'best', 'media', 'intact_keyframes_5x1.jpg'));
    copyTreeSync(path.join(autoDir, 'best'), path.join(autoDir, 'verified-best'));
    config.locks.run0DualSha256 = sha256File(path.join(autoDir, 'run0', 'intact_dual.jpg'));
    config.locks.run0Scale1x = res.data.vitality?.intact?.multiscaleComplexity?.scale1x ?? null;
    config.locks.run0Optical = res.data.vitality?.intact?.optical ?? null;
    pruneRunDir(res.runDir, false);
  }
  writeJson(path.join(autoDir, 'config.json'), config);

  const totalMs = Object.values(res.stagesMs).reduce((a, b) => a + b, 0);
  const entry = {
    run: 0,
    timestamp: new Date().toISOString(),
    status: 'baseline',
    hypothesis: 'Run 0 baseline',
    metricValue: getNestedValue(res.data, config.metric) ?? null,
    tieValue: config.tieBreaker ? (getNestedValue(res.data, config.tieBreaker) ?? null) : null,
    deltaFromBest: 0,
    deltaFromRun0: 0,
    gzipBytes: res.data.complexity?.gzipBytes ?? null,
    tokenCount: res.data.complexity?.tokenCount ?? null,
    canonicalBytes: res.data.complexity?.canonicalBytes ?? null,
    drawMsMedian: res.data.render?.intact?.drawMsMedian ?? null,
    scale1x: res.data.vitality?.intact?.multiscaleComplexity?.scale1x ?? null,
    varianceRetention4xTo1x: res.data.vitality?.intact?.multiscaleComplexity?.varianceRetention4xTo1x ?? null,
    candidateSha256: sha256File(absPrimary),
    stagesMs: res.stagesMs,
    longestStage: findLongestStage(res.stagesMs),
    totalMs,
    reasons: [],
  };

  if (config.mode === 'archive') {
    const cell = computeArchiveCell(res.data, config.archive?.axes || []);
    const cells = { [cell]: { run: 0, quality: entry.metricValue, sha256: entry.candidateSha256 } };
    writeJson(path.join(autoDir, 'archive', 'cells.json'), cells);
    copyMutableFiles(absExp, mutableFiles, path.join(autoDir, 'archive', cell));
    entry.archiveCell = cell;
  }

  appendLogEntry(absExp, entry);
  fs.writeFileSync(path.join(autoDir, 'summary.md'), buildSummaryMarkdown(config, [entry]));

  if (gitRoot) {
    const relExp = path.relative(gitRoot, absExp);
    entry.commit = commitPathsIfChanged(gitRoot, [relExp], `auto(${name}): init run #0 baseline (${config.metric}=${entry.metricValue})`);
  }

  return { config, entry };
}

export function runIteration({
  expDir,
  hypothesis = '',
  keepOnTie = false,
  skipRender = false,
  skipAiGuard = false,
  force = false,
}) {
  const absExp = resolveExpDir(expDir);
  const autoDir = autoDirOf(absExp);
  const config = readJson(path.join(autoDir, 'config.json'));
  validateMode(config.mode);

  const pauseFile = path.join(autoDir, 'pause');
  if (fs.existsSync(pauseFile) && !force) {
    throw new Error(`Session is paused (${pauseFile}). Run 'resume' or pass --force.`);
  }

  const entries = readLogEntries(absExp);
  const run0 = entries.find((e) => e.run === 0) || null;
  const bestEntry = getBestFromLog(entries);
  const runIndex = entries.length;
  const primaryPath = path.join(absExp, config.mutableFiles[0]);
  const candShaBefore = fs.existsSync(primaryPath) ? sha256File(primaryPath) : null;

  let res;
  try {
    res = executeFiveStages({
      expDir: absExp,
      config,
      runIndex,
      entries,
      isBaseline: false,
      bestEntry,
      keepOnTie,
      skipRender,
      skipAiGuard,
    });
  } catch (err) {
    res = {
      status: 'crash',
      stagesMs: {},
      data: {},
      reasons: [String(err?.message || err)],
      runDir: null,
    };
  }

  const metricVal = getNestedValue(res.data, config.metric) ?? null;
  const tieVal = config.tieBreaker ? (getNestedValue(res.data, config.tieBreaker) ?? null) : null;
  const totalMs = Object.values(res.stagesMs || {}).reduce((a, b) => a + b, 0);

  if (res.status === 'keep') {
    copyMutableFiles(absExp, config.mutableFiles, path.join(autoDir, 'best'));
    if (!skipRender && res.runDir && fs.existsSync(path.join(res.runDir, 'intact.mp4'))) {
      fs.mkdirSync(path.join(autoDir, 'best', 'media'), { recursive: true });
      fs.copyFileSync(path.join(res.runDir, 'intact.mp4'), path.join(autoDir, 'best', 'media', 'intact.mp4'));
      fs.copyFileSync(path.join(res.runDir, 'control.mp4'), path.join(autoDir, 'best', 'media', 'control.mp4'));
      if (res.data.media?.intact?.dualPath) {
        fs.copyFileSync(res.data.media.intact.dualPath, path.join(autoDir, 'best', 'media', 'intact_dual.jpg'));
        fs.copyFileSync(res.data.media.intact.rowPath, path.join(autoDir, 'best', 'media', 'intact_keyframes_5x1.jpg'));
      }
    }
    if (config.mode === 'archive' && res.archiveCell) {
      const cellsPath = path.join(autoDir, 'archive', 'cells.json');
      const cells = fs.existsSync(cellsPath) ? readJson(cellsPath) : {};
      cells[res.archiveCell] = {
        run: runIndex,
        quality: getNestedValue(res.data, config.archive?.qualityPath || config.metric),
        sha256: candShaBefore,
      };
      writeJson(cellsPath, cells);
      copyMutableFiles(absExp, config.mutableFiles, path.join(autoDir, 'archive', res.archiveCell));
    }
    pruneRunDir(res.runDir, false);
  } else {
    restoreMutableFiles(absExp, config.mutableFiles, path.join(autoDir, 'best'));
    pruneRunDir(res.runDir, false);
  }

  const entry = {
    run: runIndex,
    timestamp: new Date().toISOString(),
    status: res.status,
    hypothesis,
    keepOnTie,
    metricValue: metricVal,
    tieValue: tieVal,
    deltaFromBest:
      metricVal != null && bestEntry?.metricValue != null ? +(metricVal - bestEntry.metricValue).toFixed(4) : null,
    deltaFromRun0:
      metricVal != null && run0?.metricValue != null ? +(metricVal - run0.metricValue).toFixed(4) : null,
    gzipBytes: res.data?.complexity?.gzipBytes ?? null,
    tokenCount: res.data?.complexity?.tokenCount ?? null,
    canonicalBytes: res.data?.complexity?.canonicalBytes ?? null,
    drawMsMedian: res.data?.render?.intact?.drawMsMedian ?? null,
    scale1x: res.data?.vitality?.intact?.multiscaleComplexity?.scale1x ?? null,
    varianceRetention4xTo1x: res.data?.vitality?.intact?.multiscaleComplexity?.varianceRetention4xTo1x ?? null,
    visualGuard: res.data?.visualGuard || null,
    causalGate: res.data?.causalGate || null,
    archiveCell: res.archiveCell || null,
    candidateSha256: candShaBefore,
    stagesMs: res.stagesMs,
    longestStage: findLongestStage(res.stagesMs),
    totalMs,
    reasons: res.reasons || [],
  };

  appendLogEntry(absExp, entry);
  const allEntries = [...entries, entry];
  fs.writeFileSync(path.join(autoDir, 'summary.md'), buildSummaryMarkdown(config, allEntries));

  if (config.gitEnabled) {
    const gitRoot = findGitRoot(absExp);
    if (gitRoot) {
      const relAuto = path.relative(gitRoot, autoDir);
      const pathsToCommit =
        res.status === 'keep'
          ? [relAuto, ...config.mutableFiles.map((f) => path.relative(gitRoot, path.join(absExp, f)))]
          : [relAuto];
      const msg =
        res.status === 'keep'
          ? `auto(${config.name}): run #${runIndex} keep ${config.metric}=${metricVal} (${entry.deltaFromBest}) - ${hypothesis || 'improvement'}`
          : `auto(${config.name}): run #${runIndex} ${res.status} - ${hypothesis || 'reverted'}`;
      entry.commit = commitPathsIfChanged(gitRoot, pathsToCommit, msg);
    }
  }

  return entry;
}

export function getStatus(expDir) {
  const absExp = resolveExpDir(expDir);
  const autoDir = autoDirOf(absExp);
  const config = readJson(path.join(autoDir, 'config.json'));
  const entries = readLogEntries(absExp);
  const best = getBestFromLog(entries);
  const run0 = entries.find((e) => e.run === 0) || null;
  const paused = fs.existsSync(path.join(autoDir, 'pause'));
  const locks = verifyLocks(absExp, config);
  return {
    name: config.name,
    mode: config.mode,
    branch: config.branch,
    paused,
    locksOk: locks.pass,
    lockReasons: locks.reasons,
    iterations: entries.filter((e) => e.run > 0).length,
    kept: entries.filter((e) => e.status === 'keep').length,
    discarded: entries.filter((e) => e.status === 'discard').length,
    checksFailed: entries.filter((e) => e.status === 'checks_failed').length,
    crashed: entries.filter((e) => e.status === 'crash').length,
    run0Metric: run0?.metricValue ?? null,
    bestRun: best?.run ?? null,
    bestMetric: best?.metricValue ?? null,
    bestTokens: best?.tokenCount ?? null,
    summaryPath: path.join(autoDir, 'summary.md'),
  };
}

export function pauseSession(expDir, reason = 'manual pause') {
  const autoDir = autoDirOf(expDir);
  writeJson(path.join(autoDir, 'pause'), { pausedAt: new Date().toISOString(), reason });
  return { paused: true, reason };
}

export function resumeSession(expDir) {
  const absExp = resolveExpDir(expDir);
  const autoDir = autoDirOf(absExp);
  const pauseFile = path.join(autoDir, 'pause');
  if (fs.existsSync(pauseFile)) fs.unlinkSync(pauseFile);
  const summaryPath = path.join(autoDir, 'summary.md');
  const summary = fs.existsSync(summaryPath) ? fs.readFileSync(summaryPath, 'utf8') : '';
  return { resumed: true, status: getStatus(absExp), summary };
}

export function recordVideoGuard({ expDir, fwd, rev, judge = 'gemini-mp4-subagent' }) {
  const absExp = resolveExpDir(expDir);
  const autoDir = autoDirOf(absExp);
  const config = readJson(path.join(autoDir, 'config.json'));
  const entries = readLogEntries(absExp);
  const primaryRel = config.mutableFiles[0];
  const bestLawPath = path.join(autoDir, 'best', primaryRel);
  const run0Mp4 = path.join(autoDir, 'run0', 'intact.mp4');
  const bestMp4 = path.join(autoDir, 'best', 'media', 'intact.mp4');

  const verdict = evaluateFixedRun0GuardVerdict(fwd, rev);
  const record = {
    schema: 'autoresearch-video-guard-v1',
    recordedAt: new Date().toISOString(),
    judge,
    run0Mp4Sha256: fs.existsSync(run0Mp4) ? sha256File(run0Mp4) : null,
    bestMp4Sha256: fs.existsSync(bestMp4) ? sha256File(bestMp4) : null,
    bestLawSha256: fs.existsSync(bestLawPath) ? sha256File(bestLawPath) : null,
    verdict,
    rolledBack: false,
  };

  if (verdict.pass) {
    copyTreeSync(path.join(autoDir, 'best'), path.join(autoDir, 'verified-best'));
    const curBest = getBestFromLog(entries);
    writeJson(path.join(autoDir, 'verified-best', 'meta.json'), {
      run: curBest?.run ?? 0,
      metricValue: curBest?.metricValue ?? null,
      tieValue: curBest?.tieValue ?? null,
    });
  } else {
    record.rolledBack = true;
    const verifiedDir = path.join(autoDir, 'verified-best');
    let restoredMeta = entries.find((e) => e.run === 0) || null;
    if (fs.existsSync(path.join(verifiedDir, 'meta.json'))) {
      restoredMeta = readJson(path.join(verifiedDir, 'meta.json'));
    }
    if (fs.existsSync(verifiedDir)) {
      copyTreeSync(verifiedDir, path.join(autoDir, 'best'));
      restoreMutableFiles(absExp, config.mutableFiles, path.join(autoDir, 'best'));
    }
    const rollbackEntry = {
      run: entries.length,
      timestamp: new Date().toISOString(),
      status: 'rollback',
      hypothesis: `Native-video promotion guard (${judge}) rollback to verified-best (run #${restoredMeta?.run ?? 0})`,
      metricValue: restoredMeta?.metricValue ?? null,
      tieValue: restoredMeta?.tieValue ?? null,
      deltaFromBest: null,
      deltaFromRun0: null,
      videoGuard: verdict,
      stagesMs: {},
      longestStage: { stage: 'video_guard', ms: 0 },
      totalMs: 0,
      reasons: [
        `VIDEO_REGRESSION: fixed Run-0 beat candidate 2/2 clear on native video (fwd="${fwd?.reason || ''}", rev="${rev?.reason || ''}")`,
      ],
    };
    appendLogEntry(absExp, rollbackEntry);
    fs.writeFileSync(path.join(autoDir, 'summary.md'), buildSummaryMarkdown(config, [...entries, rollbackEntry]));
  }

  writeJson(path.join(autoDir, 'video-guard.json'), record);
  if (config.gitEnabled) {
    const gitRoot = findGitRoot(absExp);
    if (gitRoot) {
      const relExp = path.relative(gitRoot, absExp);
      const label = verdict.pass ? 'pass' : 'rollback';
      commitPathsIfChanged(gitRoot, [relExp], `auto(${config.name}): record native-video guard (${label})`);
    }
  }
  return record;
}

export function finalizeSession({ expDir, merge = false, deleteBranch = false, requireVideoGuard = null }) {
  const absExp = resolveExpDir(expDir);
  const autoDir = autoDirOf(absExp);
  const config = readJson(path.join(autoDir, 'config.json'));
  const entries = readLogEntries(absExp);
  const run0 = entries.find((e) => e.run === 0) || null;
  const best = getBestFromLog(entries);

  const mustCheckVideo = requireVideoGuard ?? Boolean(config.visualGuard?.requireVideoGuard);
  if (merge && mustCheckVideo) {
    const vgPath = path.join(autoDir, 'video-guard.json');
    if (!fs.existsSync(vgPath)) {
      throw new Error('Cannot --merge: missing native-video promotion verdict (.auto/video-guard.json). Run record-video-guard first.');
    }
    const vg = readJson(vgPath);
    const bestLawSha = sha256File(path.join(autoDir, 'best', config.mutableFiles[0]));
    const bestMp4Path = path.join(autoDir, 'best', 'media', 'intact.mp4');
    const bestMp4Sha = fs.existsSync(bestMp4Path) ? sha256File(bestMp4Path) : null;
    if (!vg.verdict?.pass) {
      throw new Error('Cannot --merge: native-video promotion guard did not pass.');
    }
    if (vg.bestLawSha256 !== bestLawSha || (bestMp4Sha && vg.bestMp4Sha256 !== bestMp4Sha)) {
      throw new Error('Cannot --merge: .auto/video-guard.json is stale (SHA-256 mismatch with current .auto/best/). Re-run record-video-guard.');
    }
  }

  restoreMutableFiles(absExp, config.mutableFiles, path.join(autoDir, 'best'));
  pruneAllRunsMedia(autoDir);

  const bestMediaDir = path.join(autoDir, 'best', 'media');
  if (fs.existsSync(path.join(bestMediaDir, 'intact.mp4'))) {
    fs.copyFileSync(path.join(bestMediaDir, 'intact.mp4'), path.join(absExp, `${config.name}-best.mp4`));
    fs.copyFileSync(path.join(bestMediaDir, 'control.mp4'), path.join(absExp, `${config.name}-control.mp4`));
    if (fs.existsSync(path.join(bestMediaDir, 'intact_dual.jpg'))) {
      fs.copyFileSync(path.join(bestMediaDir, 'intact_dual.jpg'), path.join(absExp, `${config.name}-best-dual.jpg`));
      fs.copyFileSync(path.join(bestMediaDir, 'intact_keyframes_5x1.jpg'), path.join(absExp, `${config.name}-best-keyframes.jpg`));
    }
  }

  const stageTotals = {};
  for (const e of entries) {
    for (const [k, v] of Object.entries(e.stagesMs || {})) {
      if (typeof v === 'number') stageTotals[k] = (stageTotals[k] || 0) + v;
    }
  }

  const result = {
    schema: 'autoresearch-result-v2',
    finalizedAt: new Date().toISOString(),
    name: config.name,
    mode: config.mode,
    metric: config.metric,
    direction: config.direction,
    branch: config.branch,
    baseBranch: config.baseBranch,
    locks: config.locks,
    counts: {
      iterations: entries.filter((e) => e.run > 0).length,
      kept: entries.filter((e) => e.status === 'keep').length,
      discarded: entries.filter((e) => e.status === 'discard').length,
      checksFailed: entries.filter((e) => e.status === 'checks_failed').length,
      crashed: entries.filter((e) => e.status === 'crash').length,
    },
    run0,
    best,
    improvement:
      run0?.metricValue != null && best?.metricValue != null
        ? {
            absolute: +(best.metricValue - run0.metricValue).toFixed(4),
            percent: +(((best.metricValue - run0.metricValue) / run0.metricValue) * 100).toFixed(2),
          }
        : null,
    stageTotalsMs: stageTotals,
    cumulativeBottleneck: findLongestStage(stageTotals),
    finalSha256: {
      law: sha256File(path.join(absExp, config.mutableFiles[0])),
      bestMp4: fs.existsSync(path.join(absExp, `${config.name}-best.mp4`))
        ? sha256File(path.join(absExp, `${config.name}-best.mp4`))
        : null,
    },
  };

  writeJson(path.join(absExp, 'result.json'), result);
  fs.writeFileSync(path.join(autoDir, 'summary.md'), buildSummaryMarkdown(config, entries));

  let squashCommit = null;
  if (config.gitEnabled) {
    const gitRoot = findGitRoot(absExp);
    if (gitRoot) {
      const relExp = path.relative(gitRoot, absExp);
      commitPathsIfChanged(gitRoot, [relExp], `auto(${config.name}): finalize result.json and best artifacts`);
      if (merge && config.baseBranch && config.branch && config.baseBranch !== config.branch) {
        gitRun(gitRoot, ['checkout', config.baseBranch]);
        gitRun(gitRoot, ['merge', '--squash', config.branch]);
        const msg = `feat(${config.name}): squash autoresearch session (${run0?.metricValue} -> ${best?.metricValue} ${config.metric}, ${result.counts.kept}/${result.counts.iterations} kept)`;
        gitRun(gitRoot, ['commit', '-m', msg]);
        squashCommit = gitRun(gitRoot, ['rev-parse', '--short', 'HEAD']);
        if (deleteBranch) {
          gitRun(gitRoot, ['branch', '-D', config.branch]);
        }
      }
    }
  }

  return { result, squashCommit };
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

function main() {
  const { cmd, args } = parseCliArgs(process.argv);
  if (cmd === 'init') {
    const out = initSession({
      expDir: args.dir || args['exp-dir'] || '.',
      name: args.name || path.basename(path.resolve(args.dir || '.')),
      mode: args.mode || 'scalar',
      metric: args.metric || 'gzipBytes',
      direction: args.direction || 'lower',
      tieBreaker: args['tie-breaker'] === 'none' ? null : (args['tie-breaker'] || 'tokenCount'),
      tieDirection: args['tie-direction'] || 'lower',
      mutableFiles: args.mutable ? args.mutable.split(',') : ['law.js'],
      baselinePath: args.baseline || 'v1.js',
      checkLawPath: args['check-law'] === 'none' ? null : (args['check-law'] || 'check-law.mjs'),
      controlVar: args['control-var'] || 'IMPULSE',
      controlPreamble: args['preamble-js'] || '',
      visualGuard: !args['no-visual-guard'],
      useFixedRun0SwapPair: !args['no-swap-guard'],
      requireVideoGuard: Boolean(args['require-video-guard']),
      claudeEveryNKeeps: args['claude-every'] ? Number(args['claude-every']) : 4,
      claudeMinPctDelta: args['claude-min-pct'] ? Number(args['claude-min-pct']) : 5,
      claudeCausalKillGate: Boolean(args['claude-causal']),
      gitEnabled: !args['no-git'],
      skipRender: Boolean(args['skip-render']),
    });
    console.log(JSON.stringify(out, null, 2));
  } else if (cmd === 'run') {
    const entry = runIteration({
      expDir: args.dir || args['exp-dir'] || '.',
      hypothesis: args.hypothesis || '',
      keepOnTie: Boolean(args['keep-on-tie']),
      skipRender: Boolean(args['skip-render']),
      skipAiGuard: Boolean(args['skip-ai-guard']),
      force: Boolean(args.force),
    });
    console.log(JSON.stringify(entry, null, 2));
  } else if (cmd === 'record-video-guard') {
    const payload = args.file ? readJson(args.file) : { fwd: JSON.parse(args.fwd), rev: JSON.parse(args.rev) };
    const rec = recordVideoGuard({
      expDir: args.dir || args['exp-dir'] || '.',
      fwd: payload.fwd,
      rev: payload.rev,
      judge: args.judge || payload.judge || 'gemini-mp4-subagent',
    });
    console.log(JSON.stringify(rec, null, 2));
    if (!rec.verdict.pass) process.exit(1);
  } else if (cmd === 'status') {
    console.log(JSON.stringify(getStatus(args.dir || args['exp-dir'] || '.'), null, 2));
  } else if (cmd === 'pause') {
    console.log(JSON.stringify(pauseSession(args.dir || args['exp-dir'] || '.', args.reason || 'manual pause'), null, 2));
  } else if (cmd === 'resume') {
    const res = resumeSession(args.dir || args['exp-dir'] || '.');
    console.log(JSON.stringify(res.status, null, 2));
    if (res.summary) console.log('\n' + res.summary);
  } else if (cmd === 'finalize') {
    const out = finalizeSession({
      expDir: args.dir || args['exp-dir'] || '.',
      merge: Boolean(args.merge),
      deleteBranch: Boolean(args['delete-branch']),
      requireVideoGuard: args['require-video-guard'] ? true : (args['no-video-guard'] ? false : null),
    });
    console.log(JSON.stringify(out, null, 2));
  } else if (cmd === 'verify') {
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
    console.error(
      'Usage:\n' +
      '  node scripts/run-experiment.mjs init --dir <expDir> --name <name> [--mode scalar|archive] [--metric gzipBytes] [--direction lower] [--baseline v1.js] [--check-law check-law.mjs] [--control-var IMPULSE]\n' +
      '  node scripts/run-experiment.mjs run --dir <expDir> --hypothesis "..." [--keep-on-tie]\n' +
      '  node scripts/run-experiment.mjs status --dir <expDir>\n' +
      '  node scripts/run-experiment.mjs pause --dir <expDir> [--reason "..."]\n' +
      '  node scripts/run-experiment.mjs resume --dir <expDir>\n' +
      '  node scripts/run-experiment.mjs finalize --dir <expDir> [--merge]\n' +
      '  node scripts/run-experiment.mjs verify --baseline <v1.js> --candidate <law.js> --out-dir <dir>\n'
    );
    process.exit(2);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  main();
}
