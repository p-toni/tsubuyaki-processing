#!/usr/bin/env node
/**
 * Layer 1 deterministic temporal-vitality and multi-scale structure diagnostic.
 *
 * Grounded in Prigogine (1977), Crutchfield & Young (1989), ASAL (2025), and
 * Flow-Lenia AI Scientist (2025/2026). Strictly a veto/diagnostic layer — never
 * an aesthetic score.
 *
 * Usage:
 *   node scripts/check-vitality.mjs clip.mp4 [--samples=24] [--strict] [--require-late-motion]
 *   node scripts/check-vitality.mjs frame_dir/ [--samples=24] [--strict]
 *   node scripts/check-vitality.mjs f1.png f2.png ... [--strict]
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { decodePNG } from './png.mjs';

const isMain = import.meta.url === `file://${process.argv[1]}`;
const inputs = [];
let samples = 24;
let strict = false;
let requireLateMotion = false;

if (isMain) {
  for (const arg of process.argv.slice(2)) {
    if (arg.startsWith('--samples=')) samples = Math.max(6, Number(arg.split('=')[1]));
    else if (arg === '--strict') strict = true;
    else if (arg === '--require-late-motion') requireLateMotion = true;
    else inputs.push(arg);
  }
  if (!inputs.length) {
    console.error('Usage: node scripts/check-vitality.mjs <clip.mp4 | frame_dir | frame1.png ...> [--samples=24] [--strict] [--require-late-motion]');
    process.exit(2);
  }
}

function lumaArray({ w, h, rgba }) {
  const out = new Uint8Array(w * h);
  let clipCount = 0;
  for (let i = 0, p = 0; i < out.length; i++, p += 4) {
    const r = rgba[p], g = rgba[p + 1], b = rgba[p + 2];
    out[i] = Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b);
    if (r >= 248 || g >= 248 || b >= 248) clipCount++;
  }
  return { w, h, luma: out, highlightClipFrac: out.length ? clipCount / out.length : 0 };
}

function downsample2x({ w, h, luma }) {
  const nw = Math.max(1, w >> 1);
  const nh = Math.max(1, h >> 1);
  const out = new Uint8Array(nw * nh);
  for (let y = 0; y < nh; y++) {
    const sy = y * 2;
    for (let x = 0; x < nw; x++) {
      const sx = x * 2;
      const sum =
        luma[sy * w + sx] +
        luma[sy * w + Math.min(w - 1, sx + 1)] +
        luma[Math.min(h - 1, sy + 1) * w + sx] +
        luma[Math.min(h - 1, sy + 1) * w + Math.min(w - 1, sx + 1)];
      out[y * nw + x] = sum >> 2;
    }
  }
  return { w: nw, h: nh, luma: out };
}

function compressRatio(luma) {
  const q = Buffer.allocUnsafe(luma.length);
  for (let i = 0; i < luma.length; i++) q[i] = luma[i] >> 2;
  const deflated = zlib.deflateSync(q, { level: 6 });
  return deflated.length / q.length;
}

function meanAbsDiff(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += Math.abs(a[i] - b[i]);
  return sum / (a.length * 255);
}

function pickEvenly(arr, count) {
  if (arr.length <= count) return arr;
  const out = [];
  for (let i = 0; i < count; i++) {
    const idx = Math.round((i * (arr.length - 1)) / (count - 1));
    out.push(arr[idx]);
  }
  return out;
}

export function analyzeFrames(frames) {
  if (frames.length < 3) throw new Error('check-vitality requires at least 3 frames');

  const n = frames.length;
  const stepDiffs = [];
  for (let i = 1; i < n; i++) {
    stepDiffs.push(meanAbsDiff(frames[i - 1].luma, frames[i].luma));
  }

  const third = Math.max(1, Math.floor(stepDiffs.length / 3));
  const avg = xs => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
  const earlyMotion = avg(stepDiffs.slice(0, third));
  const midMotion = avg(stepDiffs.slice(third, third * 2));
  const lateMotion = avg(stepDiffs.slice(third * 2));
  const overallMotion = avg(stepDiffs);
  const peakBand = Math.max(earlyMotion, midMotion, lateMotion, 1e-12);
  const lateToPeakRatio = lateMotion / peakBand;

  // Coarse 32x32-ish thumbnails for ASAL-inspired temporal novelty (min distance to earlier frames).
  const coarse = frames.map(f => {
    let cur = f;
    while (cur.w > 40 && cur.h > 40) cur = downsample2x(cur);
    return cur.luma;
  });
  const half = Math.max(1, Math.floor(n / 2));
  const novelties = [];
  for (let i = half; i < n; i++) {
    let minD = Infinity;
    for (let j = 0; j < half; j++) {
      const d = meanAbsDiff(coarse[i], coarse[j]);
      if (d < minD) minD = d;
    }
    novelties.push(minD);
  }
  const secondHalfTemporalNovelty = avg(novelties);
  const firstToLastDelta = meanAbsDiff(coarse[0], coarse[n - 1]);

function lumaVariance(luma) {
  let sum = 0;
  for (let i = 0; i < luma.length; i++) sum += luma[i];
  const mean = sum / luma.length;
  let v = 0;
  for (let i = 0; i < luma.length; i++) {
    const d = luma[i] - mean;
    v += d * d;
  }
  return v / luma.length;
}

  // Multi-scale spatial compression complexity, variance retention, and optical stats on 6 evenly spaced frames.
  const complexityFrames = pickEvenly(frames, Math.min(6, n));
  const c1s = [], c2s = [], c4s = [], vRets = [];
  const meanLs = [], stdLs = [], p95Ls = [], clipFs = [];
  for (const f1 of complexityFrames) {
    const f2 = downsample2x(f1);
    const f4 = downsample2x(f2);
    c1s.push(compressRatio(f1.luma));
    c2s.push(compressRatio(f2.luma));
    c4s.push(compressRatio(f4.luma));
    const v1 = lumaVariance(f1.luma);
    const v4 = lumaVariance(f4.luma);
    vRets.push(v1 > 1e-6 ? v4 / v1 : 0);

    const hist = new Uint32Array(256);
    let lSum = 0, lClip = 0;
    for (let i = 0; i < f1.luma.length; i++) {
      const lv = f1.luma[i];
      hist[lv]++;
      lSum += lv;
      if (lv >= 248) lClip++;
    }
    const totalPx = f1.luma.length || 1;
    const target95 = Math.floor(0.95 * (totalPx - 1));
    let acc = 0, p95Bin = 255;
    for (let b = 0; b < 256; b++) {
      acc += hist[b];
      if (acc > target95) { p95Bin = b; break; }
    }
    meanLs.push(lSum / (totalPx * 255));
    stdLs.push(Math.sqrt(v1) / 255);
    p95Ls.push(p95Bin / 255);
    clipFs.push(f1.highlightClipFrac != null ? f1.highlightClipFrac : lClip / totalPx);
  }
  const c1 = avg(c1s);
  const c2 = avg(c2s);
  const c4 = avg(c4s);
  const scaleRetention = c1 > 1e-9 ? c4 / c1 : 0;
  const varianceRetention = avg(vRets);
  const meanLuma = avg(meanLs);
  const lumaStd = avg(stdLs);
  const p95Luma = avg(p95Ls);
  const highlightClipFrac = avg(clipFs);

  // Frame-to-frame motion jerk/spikiness (max step / median step).
  const sortedSteps = [...stepDiffs].sort((a, b) => a - b);
  const medianStep = sortedSteps[Math.floor(sortedSteps.length / 2)] || 0;
  const maxStep = sortedSteps[sortedSteps.length - 1] || 0;
  const motionSpikiness = medianStep > 1e-6 ? maxStep / medianStep : (maxStep > 1e-4 ? Infinity : 0);

  const vetoes = [];
  const warnings = [];

  if (c1 < 0.015 && c2 < 0.02) vetoes.push('COLLAPSED_BLANK: near-zero spatial information across sampled frames');
  if (overallMotion < 0.0005) vetoes.push('DEAD_STATIC: negligible frame-to-frame motion across horizon');
  if (c1 > 0.65 && varianceRetention < 0.15) {
    vetoes.push('HIGH_ENTROPY_NOISE: high fine-scale entropy with near-zero spatial correlation under 4x downsampling (likely white noise)');
  }
  if (lateMotion < 0.0008 && lateToPeakRatio < 0.08) {
    const msg = 'LATE_FREEZE: motion in the final third drops below 8% of peak band and <0.0008 L1';
    if (requireLateMotion) vetoes.push(msg);
    else warnings.push(msg);
  }
  if (secondHalfTemporalNovelty < 0.002 && overallMotion >= 0.0005) {
    warnings.push('TIGHT_LOOP_OR_PLATEAU: second-half frames closely repeat first-half states');
  }

  return {
    sampledFrames: n,
    motion: {
      overallL1: +overallMotion.toFixed(5),
      earlyL1: +earlyMotion.toFixed(5),
      midL1: +midMotion.toFixed(5),
      lateL1: +lateMotion.toFixed(5),
      lateToPeakRatio: +lateToPeakRatio.toFixed(3),
      motionSpikiness: Number.isFinite(motionSpikiness) ? +motionSpikiness.toFixed(2) : null,
    },
    temporalEvolution: {
      secondHalfNoveltyL1: +secondHalfTemporalNovelty.toFixed(5),
      firstToLastDeltaL1: +firstToLastDelta.toFixed(5),
    },
    multiscaleComplexity: {
      scale1x: +c1.toFixed(4),
      scale2x: +c2.toFixed(4),
      scale4x: +c4.toFixed(4),
      scaleRetention4xTo1x: +scaleRetention.toFixed(3),
      varianceRetention4xTo1x: +varianceRetention.toFixed(3),
    },
    optical: {
      meanLuma: +meanLuma.toFixed(4),
      lumaStd: +lumaStd.toFixed(4),
      p95Luma: +p95Luma.toFixed(4),
      highlightClipFrac: +highlightClipFrac.toFixed(4),
    },
    vetoes,
    warnings,
    pass: vetoes.length === 0,
    interpretation: 'Layer 1 deterministic veto & dynamical vitality diagnostic only; never an aesthetic score.',
  };
}

function loadInputFrames(args) {
  let tmpDir = null;
  try {
    let pngPaths = [];
    if (args.length === 1 && fs.statSync(args[0]).isDirectory()) {
      const all = fs.readdirSync(args[0])
        .filter(f => f.endsWith('.png'))
        .sort()
        .map(f => path.join(args[0], f));
      pngPaths = pickEvenly(all, samples);
    } else if (args.length === 1 && /\.(mp4|mov|webm|mkv)$/i.test(args[0])) {
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vitality-'));
      // Probe duration so we always extract ~samples evenly spaced frames.
      const durStr = execFileSync('ffprobe', [
        '-v', 'error', '-show_entries', 'format=duration',
        '-of', 'default=noprint_wrappers=1:nokey=1', args[0],
      ], { encoding: 'utf8' }).trim();
      const dur = Math.max(0.5, Number(durStr) || 12);
      const fps = samples / dur;
      execFileSync('ffmpeg', [
        '-v', 'error', '-i', args[0],
        '-vf', `fps=${fps.toFixed(4)}`,
        path.join(tmpDir, '%04d.png'),
      ]);
      pngPaths = fs.readdirSync(tmpDir)
        .filter(f => f.endsWith('.png'))
        .sort()
        .map(f => path.join(tmpDir, f));
    } else {
      pngPaths = pickEvenly(args, samples);
    }
    return pngPaths.map(p => lumaArray(decodePNG(p)));
  } finally {
    if (tmpDir) fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    const frames = loadInputFrames(inputs);
    const report = analyzeFrames(frames);
    console.log(JSON.stringify({ input: inputs.length === 1 ? inputs[0] : inputs, ...report }, null, 2));
    if (strict && !report.pass) process.exit(1);
  } catch (err) {
    console.error(err.message);
    process.exit(2);
  }
}
