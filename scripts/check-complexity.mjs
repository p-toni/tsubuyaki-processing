#!/usr/bin/env node
/**
 * Structural & Algorithmic Complexity Checker for Tsubuyaki Processing.
 *
 * Separates true mathematical / algorithmic compression (fewer laws, states,
 * and tokens) from lossless syntactic JS minification (stripping whitespace and
 * shortening identifier names).
 *
 * Usage:
 *   node scripts/check-complexity.mjs <file1> [file2 ...]
 *   node scripts/check-complexity.mjs --compare <baseline> <candidate>
 */

import fs from 'node:fs';
import zlib from 'node:zlib';

const ONE_WEIGHT_RANGES = [
  [0, 4351],
  [8192, 8205],
  [8208, 8223],
  [8242, 8247],
];

const JS_KEYWORDS = new Set([
  'async', 'await', 'break', 'case', 'catch', 'class', 'const', 'continue',
  'debugger', 'default', 'delete', 'do', 'else', 'export', 'extends', 'false',
  'finally', 'for', 'function', 'if', 'import', 'in', 'instanceof', 'let',
  'new', 'null', 'of', 'return', 'super', 'switch', 'this', 'throw', 'true',
  'try', 'typeof', 'undefined', 'var', 'void', 'while', 'with', 'yield',
]);

const REGEX_PREV_KEYWORDS = new Set([
  'await', 'case', 'delete', 'do', 'else', 'in', 'instanceof', 'new',
  'of', 'return', 'throw', 'typeof', 'void', 'yield',
]);

const REGEX_PREV_PUNCT = new Set([
  '(', '[', '{', ',', ';', ':', '?', '=', '+=', '-=', '*=', '/=', '%=',
  '**=', '<<=', '>>=', '>>>=', '&=', '|=', '^=', '&&=', '||=', '??=',
  '!', '~', '+', '-', '*', '/', '%', '**', '<<', '>>', '>>>', '<', '<=',
  '>', '>=', '==', '!=', '===', '!==', '&', '|', '^', '&&', '||', '??',
  '=>', '...',
]);

const MULTI_OPS = [
  '>>>=', '===', '!==', '>>>', '<<=', '>>=', '**=', '&&=', '||=', '??=', '...',
  '==', '!=', '<=', '>=', '&&', '||', '??', '++', '--', '**', '<<', '>>',
  '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '=>', '?.',
];

const CONTROL_KEYWORDS = new Set(['if', 'for', 'while', 'switch', 'function']);

// Tier ceilings (calibrated against the tsubuyaki-processing archive):
//   tweet     : xWeightedLength <= 280
//   micro-law : non-tweet compact mathematical law (calibrated below)
//   lab-study : expanded prototype exceeding micro-law structural bounds
export const MICRO_LAW_MAX_TOKENS = 4500;
export const MICRO_LAW_MAX_GZIP_BYTES = 1800;

function codePointWeight(cp) {
  return ONE_WEIGHT_RANGES.some(([a, b]) => cp >= a && cp <= b) ? 1 : 2;
}

export function measureLengths(text) {
  const clean = text.replace(/\r?\n$/u, '');
  const rawCodePoints = [...clean].length;
  let xWeightedLength = 0;
  for (const ch of clean) xWeightedLength += codePointWeight(ch.codePointAt(0));
  return { rawCodePoints, xWeightedLength };
}

function isIdentStart(ch) {
  if (!ch) return false;
  const c = ch.charCodeAt(0);
  return (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || ch === '_' || ch === '$';
}

function isIdentPart(ch) {
  if (!ch) return false;
  const c = ch.charCodeAt(0);
  return isIdentStart(ch) || (c >= 48 && c <= 57);
}

function isDigit(ch) {
  if (!ch) return false;
  const c = ch.charCodeAt(0);
  return c >= 48 && c <= 57;
}

function isWordChar(ch) {
  return isIdentPart(ch);
}

export function tokenizeJS(source) {
  const tokens = [];
  const n = source.length;
  let i = 0;
  const templateBraceStack = [];

  const prevAllowsRegex = () => {
    if (tokens.length === 0) return true;
    const prev = tokens[tokens.length - 1];
    if (prev.type === 'keyword') return REGEX_PREV_KEYWORDS.has(prev.value);
    if (prev.type === 'punct') return REGEX_PREV_PUNCT.has(prev.value);
    return false;
  };

  while (i < n) {
    const ch = source[i];

    // Whitespace
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r' || ch === '\f' || ch === '\v') {
      i++;
      continue;
    }

    // Line comment
    if (ch === '/' && source[i + 1] === '/') {
      i += 2;
      while (i < n && source[i] !== '\n') i++;
      continue;
    }

    // Block comment
    if (ch === '/' && source[i + 1] === '*') {
      i += 2;
      while (i < n && !(source[i] === '*' && source[i + 1] === '/')) i++;
      i += 2;
      continue;
    }

    // Regex literal
    if (ch === '/' && prevAllowsRegex()) {
      const start = i++;
      let inClass = false;
      while (i < n) {
        const c = source[i];
        if (c === '\\') {
          i += 2;
          continue;
        }
        if (c === '[') inClass = true;
        else if (c === ']') inClass = false;
        else if (c === '/' && !inClass) {
          i++;
          while (i < n && isIdentStart(source[i])) i++;
          break;
        } else if (c === '\n') {
          break;
        }
        i++;
      }
      tokens.push({ type: 'regex', value: source.slice(start, i) });
      continue;
    }

    // Quoted strings
    if (ch === '\'' || ch === '"') {
      const quote = ch;
      const start = i++;
      while (i < n) {
        if (source[i] === '\\') {
          i += 2;
          continue;
        }
        if (source[i] === quote) {
          i++;
          break;
        }
        i++;
      }
      tokens.push({ type: 'string', value: source.slice(start, i) });
      continue;
    }

    // Template literal start or continuation
    const resumeTemplate = ch === '}' && templateBraceStack.length > 0 && templateBraceStack[templateBraceStack.length - 1] === 0;
    if (ch === '`' || resumeTemplate) {
      if (resumeTemplate) {
        templateBraceStack.pop();
        tokens.push({ type: 'punct', value: '}' });
      }
      const start = i++;
      let enteredExpr = false;
      while (i < n) {
        if (source[i] === '\\') {
          i += 2;
          continue;
        }
        if (source[i] === '$' && source[i + 1] === '{') {
          tokens.push({ type: 'template', value: source.slice(start, i) });
          tokens.push({ type: 'punct', value: '${' });
          i += 2;
          templateBraceStack.push(0);
          enteredExpr = true;
          break;
        }
        if (source[i] === '`') {
          i++;
          break;
        }
        i++;
      }
      if (!enteredExpr) {
        tokens.push({ type: 'template', value: source.slice(start, i) });
      }
      continue;
    }

    // Track braces inside active template ${...}
    if (templateBraceStack.length > 0) {
      if (ch === '{') templateBraceStack[templateBraceStack.length - 1]++;
      else if (ch === '}') templateBraceStack[templateBraceStack.length - 1]--;
    }

    // Numbers
    if (isDigit(ch) || (ch === '.' && isDigit(source[i + 1]))) {
      const start = i;
      if (ch === '0' && (source[i + 1] === 'x' || source[i + 1] === 'X' || source[i + 1] === 'b' || source[i + 1] === 'o')) {
        i += 2;
        while (i < n && (isIdentPart(source[i]) || source[i] === '_')) i++;
      } else {
        while (i < n && (isDigit(source[i]) || source[i] === '_')) i++;
        if (source[i] === '.') {
          i++;
          while (i < n && (isDigit(source[i]) || source[i] === '_')) i++;
        }
        if (source[i] === 'e' || source[i] === 'E') {
          i++;
          if (source[i] === '+' || source[i] === '-') i++;
          while (i < n && (isDigit(source[i]) || source[i] === '_')) i++;
        }
        if (source[i] === 'n') i++;
      }
      tokens.push({ type: 'number', value: source.slice(start, i) });
      continue;
    }

    // Identifiers and keywords
    if (isIdentStart(ch)) {
      const start = i++;
      while (i < n && isIdentPart(source[i])) i++;
      const word = source.slice(start, i);
      tokens.push({
        type: JS_KEYWORDS.has(word) ? 'keyword' : 'ident',
        value: word,
      });
      continue;
    }

    // Multi-char operators
    let matchedOp = null;
    for (const op of MULTI_OPS) {
      if (source.startsWith(op, i)) {
        matchedOp = op;
        break;
      }
    }
    if (matchedOp) {
      tokens.push({ type: 'punct', value: matchedOp });
      i += matchedOp.length;
      continue;
    }

    // Single-char punctuation
    tokens.push({ type: 'punct', value: ch });
    i++;
  }

  return tokens;
}

export function countNonEmptyLines(source) {
  let count = 0;
  let inBlock = false;
  for (const rawLine of source.split(/\r?\n/u)) {
    let line = rawLine;
    let i = 0;
    let hasCode = false;
    while (i < line.length) {
      if (inBlock) {
        const end = line.indexOf('*/', i);
        if (end === -1) {
          i = line.length;
          break;
        }
        inBlock = false;
        i = end + 2;
        continue;
      }
      const ch = line[i];
      if (ch === ' ' || ch === '\t') {
        i++;
        continue;
      }
      if (ch === '/' && line[i + 1] === '/') {
        break;
      }
      if (ch === '/' && line[i + 1] === '*') {
        inBlock = true;
        i += 2;
        continue;
      }
      hasCode = true;
      break;
    }
    if (hasCode) count++;
  }
  return count;
}

export function canonicalizeTokens(tokens) {
  let out = '';
  let prevLastChar = '';
  for (const tok of tokens) {
    const rep = tok.type === 'ident' ? '_' : tok.value;
    if (!rep) continue;
    const firstChar = rep[0];
    if (out.length > 0 && isWordChar(prevLastChar) && isWordChar(firstChar)) {
      out += ' ';
    }
    out += rep;
    prevLastChar = rep[rep.length - 1];
  }
  return out;
}

export function classifyTier({ xWeightedLength, tokenCount, gzipBytes }, limits = {}) {
  const maxTokens = limits.maxTokens ?? MICRO_LAW_MAX_TOKENS;
  const maxGzipBytes = limits.maxGzipBytes ?? MICRO_LAW_MAX_GZIP_BYTES;
  if (xWeightedLength <= 280) return 'tweet';
  if (tokenCount <= maxTokens && gzipBytes <= maxGzipBytes) return 'micro-law';
  return 'lab-study';
}

export function analyzeSource(source, file = null, limits = {}) {
  const { rawCodePoints, xWeightedLength } = measureLengths(source);
  const nonEmptyLines = countNonEmptyLines(source);
  const tokens = tokenizeJS(source);
  const canonical = canonicalizeTokens(tokens);
  const canonicalBytes = Buffer.byteLength(canonical, 'utf8');
  const gzipBytes = zlib.gzipSync(Buffer.from(canonical, 'utf8'), { level: 9 }).length;

  let statementEst = 0;
  for (const tok of tokens) {
    if (tok.type === 'punct' && (tok.value === ';' || tok.value === '{' || tok.value === '=>')) {
      statementEst++;
    } else if (tok.type === 'keyword' && CONTROL_KEYWORDS.has(tok.value)) {
      statementEst++;
    }
  }

  const tokenCount = tokens.length;
  const tier = classifyTier({ xWeightedLength, tokenCount, gzipBytes }, limits);

  return {
    ...(file ? { file } : {}),
    rawCodePoints,
    xWeightedLength,
    nonEmptyLines,
    tokenCount,
    canonicalBytes,
    gzipBytes,
    statementEst,
    tier,
  };
}

function pctReduction(baseVal, candVal) {
  if (baseVal <= 0) return 0;
  return +(((baseVal - candVal) / baseVal) * 100).toFixed(2);
}

export function compareMetrics(baseline, candidate) {
  const rawCharReductionPct = pctReduction(baseline.rawCodePoints, candidate.rawCodePoints);
  const tokenReductionPct = pctReduction(baseline.tokenCount, candidate.tokenCount);
  const canonicalReductionPct = pctReduction(baseline.canonicalBytes, candidate.canonicalBytes);
  const gzipReductionPct = pctReduction(baseline.gzipBytes, candidate.gzipBytes);
  const isPureMinification = rawCharReductionPct >= 25 && gzipReductionPct < 15;
  return {
    baseline,
    candidate,
    deltas: {
      rawCharReductionPct,
      tokenReductionPct,
      canonicalReductionPct,
      gzipReductionPct,
      statementReductionPct: pctReduction(baseline.statementEst, candidate.statementEst),
      isPureMinification,
    },
  };
}

const isMain = import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const args = process.argv.slice(2);
  if (args[0] === '--compare') {
    if (args.length !== 3) {
      console.error('Usage: node scripts/check-complexity.mjs --compare <baseline> <candidate>');
      process.exit(2);
    }
    const baseSrc = fs.readFileSync(args[1], 'utf8');
    const candSrc = fs.readFileSync(args[2], 'utf8');
    const result = compareMetrics(
      analyzeSource(baseSrc, args[1]),
      analyzeSource(candSrc, args[2]),
    );
    console.log(JSON.stringify(result, null, 2));
  } else if (args.length >= 1 && !args[0].startsWith('-')) {
    const results = args.map((file) => analyzeSource(fs.readFileSync(file, 'utf8'), file));
    console.log(JSON.stringify(results.length === 1 ? results[0] : results, null, 2));
  } else {
    console.error('Usage: node scripts/check-complexity.mjs <file1> [file2 ...] | --compare <baseline> <candidate>');
    process.exit(2);
  }
}
