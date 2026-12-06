#!/usr/bin/env node
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MICRO_LAW_MAX_GZIP_BYTES,
  MICRO_LAW_MAX_TOKENS,
  analyzeSource,
  classifyTier,
  compareMetrics,
} from './check-complexity.mjs';

test('invariant to whitespace, comments, and identifier renaming', () => {
  const readable = `
    // Coupled harmonic field
    function stepState(velocityField, dampingFactor, timeStep) {
      let accumulator = 0;
      for (let index = 0; index < velocityField.length; index++) {
        const localSample = velocityField[index];
        accumulator += Math.sin(localSample * timeStep) * dampingFactor;
        velocityField[index] = localSample * 0.98 + accumulator * 0.02;
      }
      /* return scalar diagnostic */
      return accumulator;
    }
  `;

  const minified = 'function f(a,b,c){let d=0;for(let e=0;e<a.length;e++){const g=a[e];d+=Math.sin(g*c)*b;a[e]=g*0.98+d*0.02;}return d;}';

  const m1 = analyzeSource(readable);
  const m2 = analyzeSource(minified);

  assert.equal(m2.tokenCount, m1.tokenCount);
  assert.equal(m2.canonicalBytes, m1.canonicalBytes);
  assert.equal(m2.gzipBytes, m1.gzipBytes);
  assert.ok(m2.rawCodePoints < m1.rawCodePoints * 0.45);
});

test('handles regex literals, template literals, and strings cleanly', () => {
  const src = String.raw`
    const re = /[a-z\/]+/gi;
    const ratio = 12 / 3 / 2;
    const msg = "hello \"world\"";
    const tpl = \`val=\${ratio + 1}!\`;
  `;
  const m = analyzeSource(src);
  assert.ok(m.tokenCount > 15);
  assert.equal(m.nonEmptyLines, 4);
});

test('compareMetrics detects pure syntactic minification vs real simplification', () => {
  const longReadable = `
    function integrateMotion(positionsX, positionsY, velocitiesX, velocitiesY, count) {
      // Advance particle state with soft swirl damping
      for (let particleIndex = 0; particleIndex < count; particleIndex++) {
        const currentPosX = positionsX[particleIndex];
        const currentPosY = positionsY[particleIndex];
        const speedSquared = currentPosX * currentPosX + currentPosY * currentPosY + 1;
        velocitiesX[particleIndex] = velocitiesX[particleIndex] * 0.99 - currentPosY / speedSquared;
        velocitiesY[particleIndex] = velocitiesY[particleIndex] * 0.99 + currentPosX / speedSquared;
        positionsX[particleIndex] = currentPosX + velocitiesX[particleIndex];
        positionsY[particleIndex] = currentPosY + velocitiesY[particleIndex];
      }
    }
  `;
  const purelyMinified = 'function a(b,c,d,e,f){for(let g=0;g<f;g++){const h=b[g];const i=c[g];const j=h*h+i*i+1;d[g]=d[g]*0.99-i/j;e[g]=e[g]*0.99+h/j;b[g]=h+d[g];c[g]=i+e[g]}}';
  const genuinelySimplified = 'const s=(x,y,u,v,n)=>{for(let i=0;i<n;i++)u[i]-=y[i],v[i]+=x[i];}';

  const baseM = analyzeSource(longReadable);
  const minM = analyzeSource(purelyMinified);
  const simpM = analyzeSource(genuinelySimplified);

  const cmpMin = compareMetrics(baseM, minM);
  assert.equal(cmpMin.deltas.isPureMinification, true);
  assert.equal(cmpMin.deltas.gzipReductionPct, 0);

  const cmpSimp = compareMetrics(baseM, simpM);
  assert.equal(cmpSimp.deltas.isPureMinification, false);
  assert.ok(cmpSimp.deltas.gzipReductionPct > 25);
});

test('classifies tweet, micro-law, and lab-study tiers accurately', () => {
  assert.equal(classifyTier({ xWeightedLength: 280, tokenCount: 200, gzipBytes: 150 }), 'tweet');
  assert.equal(classifyTier({ xWeightedLength: 281, tokenCount: MICRO_LAW_MAX_TOKENS, gzipBytes: MICRO_LAW_MAX_GZIP_BYTES }), 'micro-law');
  assert.equal(classifyTier({ xWeightedLength: 1500, tokenCount: MICRO_LAW_MAX_TOKENS + 1, gzipBytes: 1200 }), 'lab-study');
  assert.equal(classifyTier({ xWeightedLength: 1500, tokenCount: 2000, gzipBytes: MICRO_LAW_MAX_GZIP_BYTES + 1 }), 'lab-study');
});
