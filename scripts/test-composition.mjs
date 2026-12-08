import test from 'node:test';
import assert from 'node:assert/strict';
import {
  loadCatalog,
  verifyComposition,
  mutateComposition,
  discoverMicroLawChains,
} from './check-composition.mjs';

const catalog = loadCatalog();

test('rejects cross-domain invalid_torus_to_disk composition cleanly', () => {
  const res = verifyComposition(catalog, catalog.presets.invalid_torus_to_disk);
  assert.equal(res.pass, false);
  assert.equal(res.structuralOk, false);
  assert.ok(res.domainErrors.some((e) => e.includes('DOMAIN_BASIN_MISMATCH')));
  assert.ok(res.missingInputs.some((e) => e.includes('PeriodicSpectralField')));
});

test('diagnoses aequorea_v2 budget pass plus empirical rigid-teardrop and FTLE crowding modes', () => {
  const res = verifyComposition(catalog, catalog.presets.aequorea_v2);
  assert.equal(res.actualTier, 'micro-law');
  assert.equal(res.budgetOk, true);
  assert.equal(res.runtimeOk, true);
  assert.equal(res.structuralOk, true);
  assert.equal(res.pass, false);
  assert.ok(res.fatalFailures.some((f) => f.code === 'RIGID_TEARDROP_LOSES_TO_ARTICULATED'));
  assert.ok(res.warnings.some((w) => w.code === 'LATE_FTLE_RINGING_AND_CROWDING'));
});

test('diagnoses noctiluca_v2 as lab-study exceeding 60 fps and noctiluca_d2 with 200px softness', () => {
  const nocV2 = verifyComposition(catalog, catalog.presets.noctiluca_v2);
  assert.equal(nocV2.actualTier, 'lab-study');
  assert.equal(nocV2.exceeds60Fps, true);
  assert.equal(nocV2.pass, false);
  assert.ok(nocV2.fatalFailures.some((f) => f.code === 'CPU_EXCEEDS_60FPS'));

  const nocD2 = verifyComposition(catalog, catalog.presets.noctiluca_d2);
  assert.equal(nocD2.actualTier, 'micro-law');
  assert.equal(nocD2.budgetOk, true);
  assert.equal(nocD2.pass, false);
  assert.ok(nocD2.fatalFailures.some((f) => f.code === 'UPSCALED_200PX_SOFTNESS'));
});

test('mutateComposition detects naive substitute budget overshoot and delete interface breaks', () => {
  const sub = mutateComposition(catalog, catalog.presets.aequorea_v2, {
    op: 'substitute',
    target: 'webgl_rigid_teardrop_sdf',
    replacement: 'webgl_flexing_winged_or_medusa_sdf',
  });
  assert.ok(sub.gzipDelta > 0);
  assert.equal(sub.after.actualTier, 'lab-study');
  assert.equal(sub.after.budgetOk, false);
  assert.ok(sub.resolvedFailureModes.includes('RIGID_TEARDROP_LOSES_TO_ARTICULATED'));
  assert.ok(sub.invariantsNeedingReverification.includes('articulatedSilhouette'));

  const del = mutateComposition(catalog, catalog.presets.rung8_candidate, {
    op: 'delete',
    target: 'kirchhoff_basin_medium',
  });
  assert.equal(del.after.structuralOk, false);
  assert.ok(del.brokenInterfaces.some((msg) => msg.includes('KirchhoffVelocityField')));
  assert.ok(del.invariantsNeedingReverification.includes('maxDiv < 1e-11'));
});

test('rung8_candidate passes strict micro-law budgets, qualities, and ablation coverage', () => {
  const r8 = verifyComposition(catalog, catalog.presets.rung8_candidate);
  assert.equal(r8.pass, true);
  assert.equal(r8.championReady, true);
  assert.equal(r8.actualTier, 'micro-law');
  assert.ok(r8.totalGzipBytes <= 1800);
  assert.ok(r8.totalDrawMs <= 16.6);
  assert.equal(r8.fatalFailures.length, 0);
  assert.equal(r8.warnings.length, 0);
  assert.equal(r8.missingChampionQualities.length, 0);
  assert.ok(r8.qualities.includes('articulatedSilhouette'));
  assert.ok(r8.qualities.includes('negativeSpacePreserved'));
  assert.ok(r8.qualities.includes('continuous400pxAdvection'));
  assert.ok(r8.ablationSwitches.includes('COUPLING'));
  assert.ok(r8.ablationSwitches.includes('INTER_WAKE'));
});

test('discoverMicroLawChains prunes incompatible/over-budget candidates cleanly (>= 80%) and surfaces Rung 8', () => {
  const report = discoverMicroLawChains(catalog, {
    targetTier: 'micro-law',
    requireChampionQualities: true,
  });
  assert.ok(report.totalCombinations >= 100);
  assert.ok(report.pruningRatePct >= 80);
  assert.ok(report.prunedDomainMismatch > 0);
  assert.ok(report.prunedBudgetOrRuntime > 0);
  assert.ok(report.prunedFatalFailureMode > 0);
  assert.ok(report.viableCount >= 1);
  assert.ok(report.viableChains.every((c) => c.pass && c.championReady && c.totalGzipBytes <= 1800));
});
