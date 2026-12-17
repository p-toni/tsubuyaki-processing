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

test('rung9_candidate satisfies human-calibrated dual-tone, feathered silhouette, and 3-scale ecology gates', () => {
  const r9 = verifyComposition(catalog, catalog.presets.rung9_candidate);
  assert.equal(r9.pass, true);
  assert.equal(r9.championReady, true);
  assert.equal(r9.actualTier, 'micro-law');
  assert.ok(r9.totalGzipBytes <= 1800);
  assert.ok(r9.qualities.includes('dualToneMineralPalette'));
  assert.ok(r9.qualities.includes('softFeatheredSilhouette'));
  assert.ok(r9.qualities.includes('multiScaleEcology'));
  assert.ok(r9.ablationSwitches.includes('SENSORY'));
});

test('Phase 2 non-Kirchhoff world presets pass strict micro-law checks and block cross-domain splicing', () => {
  for (const key of [
    'world1_morphogenesis_candidate',
    'world2_active_matter_candidate',
    'world3_wave_caustics_candidate',
  ]) {
    const res = verifyComposition(catalog, catalog.presets[key]);
    assert.equal(res.pass, true, `${key} should pass`);
    assert.equal(res.championReady, true, `${key} should be championReady`);
    assert.equal(res.actualTier, 'micro-law', `${key} should be micro-law`);
    assert.ok(res.totalGzipBytes <= 1800, `${key} gzip <= 1800`);
    assert.ok(res.qualities.includes('dualToneMineralPalette'), `${key} avoids monochrome AI trap`);
  }
  const illegalSplice = verifyComposition(catalog, {
    title: 'Illegal morphogenesis-to-kirchhoff splice',
    targetTier: 'micro-law',
    morphisms: [
      'morpho_anisotropic_rd_driver',
      'kirchhoff_basin_medium',
      'webgl_refmap_compact_advection',
      'webgl_damped_obsidian_ftle_display',
      'webgl_flexing_winged_or_medusa_sdf',
      'shell_webgl_p5_scaffolding',
    ],
  });
  assert.equal(illegalSplice.pass, false);
  assert.ok(illegalSplice.domainErrors.some((e) => e.includes('DOMAIN_BASIN_MISMATCH')));
});

test('Ladder C (Vortica 3D, Atoll Hybrid) and Pareto Frontier (Nacre <=600B, Kuroshio tweet) presets pass strict checks', () => {
  for (const key of ['vortica_3d_candidate', 'atoll_hybrid_candidate']) {
    const res = verifyComposition(catalog, catalog.presets[key]);
    assert.equal(res.pass, true, `${key} should pass`);
    assert.equal(res.championReady, true, `${key} should be championReady`);
    assert.equal(res.actualTier, 'micro-law', `${key} should be micro-law`);
    assert.ok(res.totalGzipBytes <= 1800, `${key} gzip <= 1800`);
    assert.ok(res.qualities.includes('dualToneMineralPalette'), `${key} dualToneMineralPalette`);
  }
  const nacre = verifyComposition(catalog, catalog.presets.nacre_sub600_candidate);
  assert.equal(nacre.pass, true);
  assert.ok(nacre.totalGzipBytes <= 600);
  const kuroshio = verifyComposition(catalog, catalog.presets.kuroshio_tweet_candidate);
  assert.equal(kuroshio.pass, true);
  assert.equal(kuroshio.actualTier, 'tweet');
  assert.ok(kuroshio.totalGzipBytes <= 280);

  const illegal3dTo2d = verifyComposition(catalog, {
    title: 'Illegal 3D Biot-Savart into 2D Kirchhoff disk',
    targetTier: 'micro-law',
    morphisms: [
      'vortica_3d_biot_savart_driver',
      'kirchhoff_basin_medium',
      'webgl_refmap_compact_advection',
      'webgl_damped_obsidian_ftle_display',
      'webgl_flexing_winged_or_medusa_sdf',
      'shell_webgl_p5_scaffolding',
    ],
  });
  assert.equal(illegal3dTo2d.pass, false);
  assert.ok(illegal3dTo2d.domainErrors.some((e) => e.includes('DOMAIN_BASIN_MISMATCH')));
});

test('Ladder D (Unimorph D1 universal kernel & Lagomorph D2 law-times-genome) presets pass strict micro-law checks', () => {
  const unimorph = verifyComposition(catalog, catalog.presets.unimorph_d1_candidate);
  assert.equal(unimorph.pass, true);
  assert.equal(unimorph.actualTier, 'micro-law');
  assert.ok(unimorph.totalGzipBytes <= 1800);
  assert.ok(unimorph.ablationSwitches.includes('COUPLING'));
  assert.ok(unimorph.qualities.includes('dualToneMineralPalette'));

  const lagomorph = verifyComposition(catalog, catalog.presets.lagomorph_d2_candidate);
  assert.equal(lagomorph.pass, true);
  assert.equal(lagomorph.actualTier, 'micro-law');
  assert.ok(lagomorph.totalGzipBytes <= 1800);
  assert.ok(lagomorph.ablationSwitches.includes('IMPULSE'));
  assert.ok(lagomorph.ablationSwitches.includes('FRICTION'));
  assert.ok(lagomorph.qualities.includes('articulatedSilhouette'));

  const illegalCrossD = verifyComposition(catalog, {
    title: 'Illegal D1 universal field spliced into D2 Newtonian 3D body',
    targetTier: 'micro-law',
    morphisms: [
      'unimorph_d1_universal_field_kernel',
      'lagomorph_d2_newtonian_genome_kernel',
      'shell_webgl_p5_scaffolding',
    ],
  });
  assert.equal(illegalCrossD.pass, false);
  assert.ok(illegalCrossD.domainErrors.some((e) => e.includes('DOMAIN_BASIN_MISMATCH')));
});

test('Ladder E (Omnis3D E1 volumetric 3D kernel & Bilateria E2 bilateral multi-material engine) presets pass strict micro-law checks', () => {
  const omnis = verifyComposition(catalog, catalog.presets.omnis3d_e1_candidate);
  assert.equal(omnis.pass, true);
  assert.equal(omnis.actualTier, 'micro-law');
  assert.ok(omnis.totalGzipBytes <= 1800);
  assert.ok(omnis.ablationSwitches.includes('COUPLING'));
  assert.ok(omnis.qualities.includes('dualToneMineralPalette'));

  const bilateria = verifyComposition(catalog, catalog.presets.bilateria_e2_candidate);
  assert.equal(bilateria.pass, true);
  assert.equal(bilateria.actualTier, 'micro-law');
  assert.ok(bilateria.totalGzipBytes <= 1800);
  assert.ok(bilateria.ablationSwitches.includes('IMPULSE'));
  assert.ok(bilateria.ablationSwitches.includes('FRICTION'));
  assert.ok(bilateria.qualities.includes('articulatedSilhouette'));

  const illegalCrossE = verifyComposition(catalog, {
    title: 'Illegal E1 3D volumetric field spliced into E2 bilateral Newtonian 3D body',
    targetTier: 'micro-law',
    morphisms: [
      'omnis3d_e1_volumetric_kernel',
      'bilateria_e2_bilateral_genome_kernel',
      'shell_webgl_p5_scaffolding',
    ],
  });
  assert.equal(illegalCrossE.pass, false);
  assert.ok(illegalCrossE.domainErrors.some((e) => e.includes('DOMAIN_BASIN_MISMATCH')));
});

test('Ladder F (Genesis3D F1 48^3 self-advecting kernel & Phyla F2 tapered multi-species engine) presets pass strict micro-law checks', () => {
  const genesis = verifyComposition(catalog, catalog.presets.genesis3d_f1_candidate);
  assert.equal(genesis.pass, true);
  assert.equal(genesis.actualTier, 'micro-law');
  assert.ok(genesis.totalGzipBytes <= 1800);
  assert.ok(genesis.ablationSwitches.includes('COUPLING'));
  assert.ok(genesis.ablationSwitches.includes('ADVECT'));
  assert.ok(genesis.qualities.includes('dualToneMineralPalette'));

  const phyla = verifyComposition(catalog, catalog.presets.phyla_f2_candidate);
  assert.equal(phyla.pass, true);
  assert.equal(phyla.actualTier, 'micro-law');
  assert.ok(phyla.totalGzipBytes <= 1800);
  assert.ok(phyla.ablationSwitches.includes('IMPULSE'));
  assert.ok(phyla.ablationSwitches.includes('FRICTION'));
  assert.ok(phyla.qualities.includes('articulatedSilhouette'));

  const illegalCrossF = verifyComposition(catalog, {
    title: 'Illegal F1 48^3 self-advecting field spliced into F2 tapered multi-species body',
    targetTier: 'micro-law',
    morphisms: [
      'genesis3d_f1_self_advecting_kernel',
      'phyla_f2_tapered_multispecies_kernel',
      'shell_webgl_p5_scaffolding',
    ],
  });
  assert.equal(illegalCrossF.pass, false);
  assert.ok(illegalCrossF.domainErrors.some((e) => e.includes('DOMAIN_BASIN_MISMATCH')));
});

test('Ladder G2 zero-rescue unseen presets (B1 convection, B2 spinodal, B3 3D RFT serpent) pass strict micro-law checks', () => {
  for (const key of ['g2_b1_convection_candidate', 'g2_b2_spinodal_candidate', 'g2_b3_serpent_candidate']) {
    const res = verifyComposition(catalog, catalog.presets[key]);
    assert.equal(res.pass, true, `${key} should pass`);
    assert.equal(res.actualTier, 'micro-law', `${key} should be micro-law`);
    assert.ok(res.totalGzipBytes <= 1800, `${key} gzip <= 1800`);
    assert.ok(res.qualities.includes('dualToneMineralPalette'), `${key} dualToneMineralPalette`);
  }
  const illegalCrossG = verifyComposition(catalog, {
    title: 'Illegal B1 Boussinesq convection spliced into B3 3D RFT serpent',
    targetTier: 'micro-law',
    morphisms: [
      'g2_b1_boussinesq_convection_kernel',
      'g2_b3_rft_serpent_3d_kernel',
      'shell_webgl_p5_scaffolding',
    ],
  });
  assert.equal(illegalCrossG.pass, false);
  assert.ok(illegalCrossG.domainErrors.some((e) => e.includes('DOMAIN_BASIN_MISMATCH')));
});

test('Ladder H2 Pelagios coupled 3D wave-PDE <-> RFT swimmer preset passes strict micro-law checks', () => {
  const pelagios = verifyComposition(catalog, catalog.presets.pelagios_h2_candidate);
  assert.equal(pelagios.pass, true, 'pelagios_h2_candidate should pass');
  assert.equal(pelagios.actualTier, 'micro-law');
  assert.ok(pelagios.totalGzipBytes <= 1800, 'pelagios gzip <= 1800');
  assert.ok(pelagios.ablationSwitches.includes('BODY_TO_FIELD'));
  assert.ok(pelagios.ablationSwitches.includes('FIELD_TO_BODY'));
  assert.ok(pelagios.ablationSwitches.includes('ANISO'));
  assert.ok(pelagios.ablationSwitches.includes('IMPULSE'));
  assert.ok(pelagios.qualities.includes('articulatedSilhouette'));
  assert.ok(pelagios.qualities.includes('dualToneMineralPalette'));

  const illegalCrossH2 = verifyComposition(catalog, {
    title: 'Illegal Pelagios coupled wave-swimmer spliced into B3 uncoupled RFT serpent',
    targetTier: 'micro-law',
    morphisms: [
      'pelagios_h2_coupled_wave_swimmer_kernel',
      'g2_b3_rft_serpent_3d_kernel',
      'shell_webgl_p5_scaffolding',
    ],
  });
  assert.equal(illegalCrossH2.pass, false);
  assert.ok(illegalCrossH2.domainErrors.some((e) => e.includes('DOMAIN_BASIN_MISMATCH')));
});
