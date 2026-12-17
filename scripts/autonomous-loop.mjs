#!/usr/bin/env node
// Thin compatibility re-export wrapper — canonical harness lives in scripts/run-experiment.mjs.
export * from './run-experiment.mjs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const target = path.join(path.dirname(new URL(import.meta.url).pathname), 'run-experiment.mjs');
  try {
    execFileSync(process.execPath, [target, ...process.argv.slice(2)], { stdio: 'inherit' });
  } catch (err) {
    process.exit(err.status ?? 1);
  }
}
