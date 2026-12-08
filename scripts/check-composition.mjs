#!/usr/bin/env node
/**
 * Compositional Physics Law Verifier, Mutator & Discovery Pruner.
 *
 * Implements the FormalGen (arXiv:2611.41809v1) compositional design steal:
 * typed physical interfaces (objects), reusable laws (morphisms), structural
 * mutation propagation (substitute / add / delete), and pre-render pruning
 * against strict `micro-law` gzip/runtime budgets and empirical failure modes.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_CATALOG_PATH = path.resolve(HERE, '../references/mechanism-catalog.json');

/** Load and parse a mechanism catalog JSON file. */
export function loadCatalog(catalogPath = DEFAULT_CATALOG_PATH) {
  return JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
}

function classifyTier(gzipBytes) {
  if (gzipBytes <= 280) return 'tweet';
  if (gzipBytes <= 1800) return 'micro-law';
  return 'lab-study';
}

function indexMorphisms(catalog) {
  return new Map((catalog.morphisms ?? []).map((m) => [m.id, m]));
}

function collectDomainErrors(morphisms, objectMap) {
  const errors = [];
  const basins = new Map();
  const backends = new Map();
  const add = (map, val, source) => {
    if (!val) return;
    if (!map.has(val)) map.set(val, []);
    map.get(val).push(source);
  };

  for (const m of morphisms) {
    add(basins, m.domainConstraints?.basin, m.id);
    add(backends, m.domainConstraints?.backend, m.id);
    for (const objId of [...(m.inputs ?? []), ...(m.outputs ?? [])]) {
      add(basins, objectMap.get(objId)?.constraints?.basin, `${m.id}:${objId}`);
      add(backends, objectMap.get(objId)?.constraints?.backend, `${m.id}:${objId}`);
    }
  }
  if (basins.size > 1) {
    const details = [...basins.entries()].map(([b, refs]) => `${b} (${refs.join(', ')})`).join(' vs ');
    errors.push(`DOMAIN_BASIN_MISMATCH: incompatible basins: ${details}`);
  }
  if (backends.size > 1) {
    const details = [...backends.entries()].map(([b, refs]) => `${b} (${refs.join(', ')})`).join(' vs ');
    errors.push(`DOMAIN_BACKEND_MISMATCH: incompatible render backends: ${details}`);
  }
  return errors;
}

/**
 * Verify a candidate mechanism composition against typed interfaces, domain
 * compatibility, tier gzip/ms budgets, failure modes, and Grade-1 invariants.
 */
export function verifyComposition(catalog, chainSpec) {
  const morphismMap = indexMorphisms(catalog);
  const objectMap = new Map(Object.entries(catalog.objects ?? {}));
  const targetTier = chainSpec.targetTier ?? 'micro-law';
  const budget = catalog.tierBudgets?.[targetTier] ?? catalog.tierBudgets?.['micro-law'];

  const ids = chainSpec.morphisms ?? [];
  const resolved = [];
  const unknownMorphisms = [];
  for (const id of ids) {
    const m = morphismMap.get(id);
    if (m) resolved.push(m);
    else unknownMorphisms.push(id);
  }

  const producedObjects = new Set();
  for (const m of resolved) {
    for (const out of m.outputs ?? []) producedObjects.add(out);
  }

  const missingInputs = [];
  for (const m of resolved) {
    for (const inp of m.inputs ?? []) {
      if (!producedObjects.has(inp)) {
        missingInputs.push(`${m.id} requires missing input ${inp}`);
      }
    }
  }
  if (!producedObjects.has('FrameStream400')) {
    missingInputs.push('composition missing terminal output FrameStream400');
  }

  const domainErrors = collectDomainErrors(resolved, objectMap);
  const totalGzipBytes = resolved.reduce((acc, m) => acc + (m.gzipBytesEst ?? 0), 0);
  const totalDrawMs = +resolved.reduce((acc, m) => acc + (m.drawMsEst ?? 0), 0).toFixed(3);
  const actualTier = classifyTier(totalGzipBytes);
  const budgetOk = budget ? totalGzipBytes <= budget.maxGzipBytes : true;
  const runtimeOk = budget ? totalDrawMs <= budget.maxDrawMs : true;

  const fatalFailures = [];
  const warnings = [];
  const qualitiesSet = new Set();
  const invSet = new Set();
  const ablateSet = new Set();

  for (const m of resolved) {
    for (const f of m.failureModes ?? []) {
      const entry = { morphism: m.id, code: f.code, note: f.note };
      if (f.severity === 'fatal') fatalFailures.push(entry);
      else warnings.push(entry);
    }
    for (const q of m.qualities ?? []) qualitiesSet.add(q);
    for (const inv of m.requiredInvariants ?? []) invSet.add(inv);
    for (const sw of m.ablationSwitches ?? []) ablateSet.add(sw);
  }

  const qualities = [...qualitiesSet];
  const requiredChampionQualities = ['articulatedSilhouette', 'negativeSpacePreserved', 'continuous400pxAdvection'];
  const missingChampionQualities = requiredChampionQualities.filter((q) => !qualitiesSet.has(q));

  const structuralOk =
    unknownMorphisms.length === 0 &&
    missingInputs.length === 0 &&
    domainErrors.length === 0 &&
    budgetOk &&
    runtimeOk;

  const pass = structuralOk && fatalFailures.length === 0;
  const championReady = pass && warnings.length === 0 && missingChampionQualities.length === 0;

  return {
    title: chainSpec.title ?? ids.join(' + '),
    targetTier,
    actualTier,
    morphisms: ids,
    totalGzipBytes,
    maxGzipBytes: budget?.maxGzipBytes ?? null,
    totalDrawMs,
    maxDrawMs: budget?.maxDrawMs ?? null,
    exceeds60Fps: totalDrawMs > 16.6,
    budgetOk,
    runtimeOk,
    structuralOk,
    pass,
    championReady,
    unknownMorphisms,
    missingInputs,
    domainErrors,
    fatalFailures,
    warnings,
    qualities,
    missingChampionQualities,
    requiredInvariants: [...invSet],
    ablationSwitches: [...ablateSet],
  };
}

/**
 * Apply a structural mutation (substitute | add | delete) and trace affected
 * interfaces, byte/ms deltas, failure-mode shifts, and invariants to re-verify.
 */
export function mutateComposition(catalog, chainSpec, { op, target, replacement } = {}) {
  const morphismMap = indexMorphisms(catalog);
  const current = [...(chainSpec.morphisms ?? [])];
  const mutated = [...current];
  const touchedMorphisms = [];

  if (op === 'substitute') {
    const idx = mutated.indexOf(target);
    if (idx === -1) throw new Error(`Cannot substitute: morphism "${target}" not in chain`);
    if (!replacement) throw new Error('substitute requires replacement');
    mutated[idx] = replacement;
    touchedMorphisms.push(target, replacement);
  } else if (op === 'delete') {
    const idx = mutated.indexOf(target);
    if (idx === -1) throw new Error(`Cannot delete: morphism "${target}" not in chain`);
    mutated.splice(idx, 1);
    touchedMorphisms.push(target);
  } else if (op === 'add') {
    const toAdd = replacement ?? target;
    if (!toAdd) throw new Error('add requires target or replacement');
    if (!mutated.includes(toAdd)) mutated.push(toAdd);
    touchedMorphisms.push(toAdd);
  } else {
    throw new Error(`Unsupported mutation op: ${op}`);
  }

  const before = verifyComposition(catalog, chainSpec);
  const after = verifyComposition(catalog, {
    ...chainSpec,
    title: `${chainSpec.title ?? 'chain'} (${op} ${target}${replacement ? ` -> ${replacement}` : ''})`,
    morphisms: mutated,
  });

  const beforeCodes = new Set([...before.fatalFailures, ...before.warnings].map((f) => f.code));
  const afterCodes = new Set([...after.fatalFailures, ...after.warnings].map((f) => f.code));

  const resolvedFailureModes = [...beforeCodes].filter((c) => !afterCodes.has(c));
  const introducedFailureModes = [...afterCodes].filter((c) => !beforeCodes.has(c));

  const affectedObjects = new Set();
  for (const tid of touchedMorphisms) {
    const m = morphismMap.get(tid);
    for (const io of [...(m?.inputs ?? []), ...(m?.outputs ?? [])]) affectedObjects.add(io);
  }
  const reverifySet = new Set();
  for (const id of new Set([...current, ...mutated])) {
    const m = morphismMap.get(id);
    if (!m) continue;
    const touchesAffected =
      touchedMorphisms.includes(id) ||
      [...(m.inputs ?? []), ...(m.outputs ?? [])].some((io) => affectedObjects.has(io));
    if (touchesAffected) {
      for (const inv of m.requiredInvariants ?? []) reverifySet.add(inv);
    }
  }

  return {
    op,
    target,
    replacement: replacement ?? null,
    gzipDelta: after.totalGzipBytes - before.totalGzipBytes,
    drawMsDelta: +(after.totalDrawMs - before.totalDrawMs).toFixed(3),
    resolvedFailureModes,
    introducedFailureModes,
    brokenInterfaces: [...after.missingInputs, ...after.domainErrors],
    invariantsNeedingReverification: [...reverifySet],
    before,
    after,
  };
}

/**
 * Exhaustively search role combinations and prune incompatible or over-budget
 * graphs before coding or rendering.
 */
export function discoverMicroLawChains(
  catalog,
  { targetTier = 'micro-law', requireChampionQualities = true } = {},
) {
  const byRole = new Map();
  for (const m of catalog.morphisms ?? []) {
    if (!byRole.has(m.role)) byRole.set(m.role, []);
    byRole.get(m.role).push(m);
  }
  const roles = ['driver', 'medium', 'advection', 'display', 'body', 'shell'].map(
    (r) => byRole.get(r) ?? [],
  );

  let totalCombinations = 0;
  let prunedDomainMismatch = 0;
  let prunedBudgetOrRuntime = 0;
  let prunedFatalFailureMode = 0;
  let prunedAestheticGap = 0;
  const viableChains = [];

  for (const driver of roles[0]) {
    for (const medium of roles[1]) {
      for (const advection of roles[2]) {
        for (const display of roles[3]) {
          for (const body of roles[4]) {
            for (const shell of roles[5]) {
              totalCombinations++;
              const morphisms = [driver.id, medium.id, advection.id, display.id, body.id, shell.id];
              const res = verifyComposition(catalog, {
                title: `${driver.id} + ${body.id}`,
                targetTier,
                morphisms,
              });
              if (res.domainErrors.length > 0 || res.missingInputs.length > 0) {
                prunedDomainMismatch++;
                continue;
              }
              if (!res.budgetOk || !res.runtimeOk) {
                prunedBudgetOrRuntime++;
                continue;
              }
              if (res.fatalFailures.length > 0) {
                prunedFatalFailureMode++;
                continue;
              }
              if (
                requireChampionQualities &&
                (res.missingChampionQualities.length > 0 || res.warnings.length > 0)
              ) {
                prunedAestheticGap++;
                continue;
              }
              viableChains.push(res);
            }
          }
        }
      }
    }
  }

  viableChains.sort(
    (a, b) => a.totalGzipBytes - b.totalGzipBytes || a.totalDrawMs - b.totalDrawMs,
  );
  const totalPruned =
    prunedDomainMismatch + prunedBudgetOrRuntime + prunedFatalFailureMode + prunedAestheticGap;

  return {
    targetTier,
    requireChampionQualities,
    totalCombinations,
    prunedDomainMismatch,
    prunedBudgetOrRuntime,
    prunedFatalFailureMode,
    prunedAestheticGap,
    totalPruned,
    pruningRatePct: totalCombinations > 0 ? +((totalPruned / totalCombinations) * 100).toFixed(2) : 0,
    viableCount: viableChains.length,
    viableChains,
  };
}

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--strict') out.strict = true;
    else if (a === '--discover') out.discover = true;
    else if (a.startsWith('--')) out[a.slice(2)] = argv[++i];
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = parseArgs(process.argv.slice(2));
  const catalog = loadCatalog(args.catalog ?? DEFAULT_CATALOG_PATH);

  if (args.discover) {
    const report = discoverMicroLawChains(catalog, {
      targetTier: args.tier ?? 'micro-law',
      requireChampionQualities: args['allow-warnings'] !== 'true',
    });
    console.log(JSON.stringify(report, null, 2));
    if (args.strict && report.viableCount === 0) process.exit(1);
    process.exit(0);
  }

  let chainSpec;
  if (args.preset) {
    chainSpec = catalog.presets?.[args.preset];
    if (!chainSpec) {
      console.error(`Unknown preset: ${args.preset}`);
      process.exit(2);
    }
  } else if (args.chain) {
    chainSpec = JSON.parse(fs.readFileSync(args.chain, 'utf8'));
  } else {
    console.error(
      'Usage: node scripts/check-composition.mjs (--preset <name> | --chain <file.json> | --discover [--tier micro-law]) [--mutate <substitute|add|delete> --target <id> [--with <id>]] [--strict]',
    );
    process.exit(2);
  }

  if (args.mutate) {
    const mut = mutateComposition(catalog, chainSpec, {
      op: args.mutate,
      target: args.target,
      replacement: args.with,
    });
    console.log(JSON.stringify(mut, null, 2));
    if (args.strict && !mut.after.pass) process.exit(1);
  } else {
    const ver = verifyComposition(catalog, chainSpec);
    console.log(JSON.stringify(ver, null, 2));
    if (args.strict && !ver.pass) process.exit(1);
  }
}
