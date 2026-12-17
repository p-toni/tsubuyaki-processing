#!/usr/bin/env node
/**
 * Deterministic Headless-Chromium p5.js WebGL2 / 2D Renderer.
 *
 * Launches Chrome/Chromium with ANGLE Metal (macOS) or GPU/SwiftShader WebGL2
 * and reads native frame pixels synchronously via gl.readPixels() (WebGL2) or
 * ctx.getImageData() (Canvas2D) before encoding lossless-quality H.264 MP4s.
 *
 * Usage:
 *   node scripts/render-p5-webgl.mjs <sketch.js> --out <out.mp4> \
 *     [--strip <strip.jpg>] [--keyframes-dir <dir>] [--frames 720] \
 *     [--size 400] [--fps 60] [--stats-out <stats.json>]
 */
import { execFileSync, spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

function findChromeBin() {
  if (process.env.CHROME_BIN && fs.existsSync(process.env.CHROME_BIN)) {
    return process.env.CHROME_BIN;
  }
  const home = os.homedir();
  const pwCache = path.join(home, 'Library/Caches/ms-playwright');
  if (fs.existsSync(pwCache)) {
    const dirs = fs.readdirSync(pwCache).filter((d) => d.startsWith('chromium_headless_shell-')).sort().reverse();
    for (const d of dirs) {
      for (const sub of ['chrome-headless-shell-mac-arm64/chrome-headless-shell', 'chrome-headless-shell-mac-x64/chrome-headless-shell', 'chrome-linux/headless_shell']) {
        const cand = path.join(pwCache, d, sub);
        if (fs.existsSync(cand)) return cand;
      }
    }
  }
  const systemCandidates = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ];
  for (const c of systemCandidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error('Could not locate Chrome/Chromium headless binary. Set CHROME_BIN env var.');
}

function findP5Path() {
  if (process.env.P5_PATH && fs.existsSync(process.env.P5_PATH)) {
    return process.env.P5_PATH;
  }
  const home = os.homedir();
  const scriptDir = path.dirname(new URL(import.meta.url).pathname);
  const candidates = [
    path.resolve(scriptDir, '../node_modules/p5/lib/p5.min.js'),
    path.join(home, '.gemini/antigravity/scratch/p5.min.js'),
    path.resolve(scriptDir, '../prototypes/autonomous-discovery/p5.min.js'),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error('Could not locate p5.min.js. Set P5_PATH env var.');
}

function parseArgs(argv) {
  const opts = {
    sketch: null,
    out: null,
    strip: null,
    keyframesDir: null,
    frames: 720,
    size: 400,
    fps: 60,
    statsOut: null,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--') && !opts.sketch) {
      opts.sketch = a;
    } else if (a === '--out') opts.out = argv[++i];
    else if (a === '--strip') opts.strip = argv[++i];
    else if (a === '--keyframes-dir') opts.keyframesDir = argv[++i];
    else if (a === '--frames') opts.frames = Number(argv[++i]);
    else if (a === '--size') opts.size = Number(argv[++i]);
    else if (a === '--fps') opts.fps = Number(argv[++i]);
    else if (a === '--stats-out') opts.statsOut = argv[++i];
    else throw new Error(`Unknown argument: ${a}`);
  }
  if (!opts.sketch || !opts.out) {
    throw new Error('Usage: node scripts/render-p5-webgl.mjs <sketch.js> --out <out.mp4> [--strip <strip.jpg>] [--keyframes-dir <dir>]');
  }
  return opts;
}

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', (e) => reject(new Error(`CDP WS error: ${e.message || e}`)), { once: true });
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data.toString());
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(`CDP ${msg.error.code}: ${msg.error.message}`));
        else resolve(msg.result);
      }
    });
  }

  async send(method, params = {}, sessionId = undefined) {
    await this.ready;
    const id = this.nextId++;
    const payload = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify(payload));
    });
  }

  close() {
    this.ws.close();
  }
}

async function launchChrome(chromeBin, userDataDir) {
  const args = [
    '--headless',
    '--no-sandbox',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--disable-dev-shm-usage',
    '--mute-audio',
    '--remote-debugging-port=0',
    `--user-data-dir=${userDataDir}`,
    'about:blank',
  ];
  if (process.platform === 'darwin') {
    args.splice(2, 0, '--use-gl=angle', '--use-angle=metal');
  }
  const proc = spawn(chromeBin, args, { stdio: ['ignore', 'pipe', 'pipe'] });

  const wsUrl = await new Promise((resolve, reject) => {
    let logs = '';
    const onData = (chunk) => {
      logs += chunk.toString();
      const m = logs.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) resolve(m[1]);
    };
    proc.stderr.on('data', onData);
    proc.stdout.on('data', onData);
    proc.once('exit', (code) => reject(new Error(`Chrome exited early (${code}): ${logs}`)));
    setTimeout(() => reject(new Error(`Timed out waiting for Chrome DevTools WS: ${logs}`)), 15000);
  });

  return { proc, wsUrl };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const chromeBin = findChromeBin();
  const p5Path = findP5Path();
  const sketchSrc = fs.readFileSync(opts.sketch, 'utf8');
  const p5Src = fs.readFileSync(p5Path, 'utf8');

  fs.mkdirSync(path.dirname(path.resolve(opts.out)), { recursive: true });
  if (opts.strip) fs.mkdirSync(path.dirname(path.resolve(opts.strip)), { recursive: true });
  if (opts.keyframesDir) fs.mkdirSync(opts.keyframesDir, { recursive: true });

  let ffmpegProc = null;
  let ffmpegErr = '';
  let isWebGL = true;

  function ensureFfmpeg(webglMode) {
    if (ffmpegProc) return;
    isWebGL = webglMode;
    const ffmpegArgs = [
      '-y', '-v', 'error',
      '-f', 'rawvideo',
      '-pix_fmt', 'rgba',
      '-s', `${opts.size}x${opts.size}`,
      '-r', String(opts.fps),
      '-i', 'pipe:0',
      ...(webglMode ? ['-vf', 'vflip'] : []),
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-crf', '18',
      '-movflags', '+faststart',
      opts.out,
    ];
    ffmpegProc = spawn('ffmpeg', ffmpegArgs, { stdio: ['pipe', 'inherit', 'pipe'] });
    ffmpegProc.stderr.on('data', (d) => { ffmpegErr += d.toString(); });
  }

  let framesWritten = 0;
  let resultStats = null;
  let resolveDone;
  let rejectDone;
  const donePromise = new Promise((res, rej) => {
    resolveDone = res;
    rejectDone = rej;
  });

  const html = `<!doctype html>
<html>
<head><meta charset="utf-8"><style>html,body{margin:0;background:#000}canvas{display:block}</style></head>
<body>
<script src="/p5.min.js"></script>
<script src="/sketch.js"></script>
<script>
(function(){
  const TOTAL = ${opts.frames};
  const SIZE = ${opts.size};
  const origSetup = window.setup;
  const origDraw = window.draw;
  const times = [];

  window.requestAnimationFrame = () => 1;
  window.__errors = [];
  window.addEventListener('error', (e) => window.__errors.push(String(e.error || e.message)));

  window.setup = function() {
    if (typeof window.pixelDensity === 'function') window.pixelDensity(1);
    if (origSetup) origSetup();
  };

  window.draw = function() {
    const t0 = performance.now();
    if (origDraw) origDraw();
    times.push(performance.now() - t0);
  };

  window.addEventListener('load', () => {
    setTimeout(async () => {
      try {
        if (window.__errors.length) {
          await fetch('/error', { method: 'POST', body: window.__errors.join('\\n') });
          return;
        }
        const canvas = document.querySelector('canvas');
        if (!canvas) throw new Error('No canvas created by setup()');
        const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
        const ctx2d = gl ? null : canvas.getContext('2d');
        if (!gl && !ctx2d) throw new Error('Neither WebGL nor Canvas2D context available');
        const pixelBuf = gl ? new Uint8Array(SIZE * SIZE * 4) : null;
        if (typeof window.noLoop === 'function') window.noLoop();

        while (window.frameCount < TOTAL) {
          window.redraw();
          let body;
          if (gl) {
            gl.finish();
            gl.readPixels(0, 0, SIZE, SIZE, gl.RGBA, gl.UNSIGNED_BYTE, pixelBuf);
            body = pixelBuf;
          } else {
            body = ctx2d.getImageData(0, 0, SIZE, SIZE).data;
          }
          const fc = window.frameCount;
          await fetch('/frame?f=' + fc + '&gl=' + (gl ? '1' : '0'), {
            method: 'POST',
            body,
          });
          if (window.__errors.length) {
            await fetch('/error', { method: 'POST', body: window.__errors.join('\\n') });
            return;
          }
        }
        const sorted = [...times].sort((a, b) => a - b);
        const median = sorted[Math.floor(sorted.length / 2)] || 0;
        const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] || 0;
        const max = sorted[sorted.length - 1] || 0;
        await fetch('/done', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            frameCount: window.frameCount,
            drawCalls: times.length,
            drawMsMedian: +median.toFixed(2),
            drawMsP95: +p95.toFixed(2),
            drawMsMax: +max.toFixed(2),
            glVersion: gl ? gl.getParameter(gl.VERSION) : 'Canvas2D',
            errors: window.__errors,
          }),
        });
      } catch (err) {
        await fetch('/error', { method: 'POST', body: String(err.stack || err) });
      }
    }, 30);
  });
})();
</script>
</body>
</html>`;

  const keyframeSet = new Set([1, 97, 193, 360, 540, 720].filter((f) => f <= opts.frames));
  const rawFrameChunks = new Map();

  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1');
    if (req.method === 'GET' && u.pathname === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
      return;
    }
    if (req.method === 'GET' && u.pathname === '/p5.min.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end(p5Src);
      return;
    }
    if (req.method === 'GET' && u.pathname === '/sketch.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end(sketchSrc);
      return;
    }
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const buf = Buffer.concat(chunks);
      if (u.pathname === '/frame') {
        const f = Number(u.searchParams.get('f'));
        ensureFfmpeg(u.searchParams.get('gl') === '1');
        const ok = ffmpegProc.stdin.write(buf);
        framesWritten++;
        if (opts.keyframesDir && keyframeSet.has(f)) {
          rawFrameChunks.set(f, buf);
        }
        if (ok) {
          res.writeHead(200);
          res.end('ok');
        } else {
          ffmpegProc.stdin.once('drain', () => {
            res.writeHead(200);
            res.end('ok');
          });
        }
      } else if (u.pathname === '/done') {
        resultStats = JSON.parse(buf.toString('utf8'));
        res.writeHead(200);
        res.end('ok');
        resolveDone();
      } else if (u.pathname === '/error') {
        res.writeHead(200);
        res.end('ok');
        rejectDone(new Error(`Sketch error: ${buf.toString('utf8')}`));
      } else {
        res.writeHead(404);
        res.end();
      }
    });
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'render-webgl-'));
  let chrome = null;
  let cdp = null;

  try {
    chrome = await launchChrome(chromeBin, userDataDir);
    cdp = new CDPClient(chrome.wsUrl);
    const { targetId } = await cdp.send('Target.createTarget', { url: `http://127.0.0.1:${port}/` });
    await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    await donePromise;
  } finally {
    if (cdp) try { cdp.close(); } catch {}
    if (chrome) try { chrome.proc.kill('SIGKILL'); } catch {}
    server.closeAllConnections?.();
    server.close();
    try { fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 40 }); } catch {}
  }

  if (ffmpegProc) {
    ffmpegProc.stdin.end();
    await new Promise((resolve, reject) => {
      ffmpegProc.once('exit', (code) => {
        if (code === 0) resolve();
        else reject(new Error(`ffmpeg exited with ${code}: ${ffmpegErr}`));
      });
    });
  }

  if (opts.keyframesDir && rawFrameChunks.size > 0) {
    for (const [f, buf] of rawFrameChunks.entries()) {
      const pngPath = path.join(opts.keyframesDir, `f${String(f).padStart(3, '0')}.png`);
      execFileSync(
        'ffmpeg',
        ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${opts.size}x${opts.size}`, '-i', 'pipe:0', ...(isWebGL ? ['-vf', 'vflip'] : []), pngPath],
        { input: buf },
      );
    }
  }

  if (opts.strip) {
    execFileSync('ffmpeg', [
      '-y', '-v', 'error',
      '-i', opts.out,
      '-vf', 'fps=1,tile=4x3',
      '-q:v', '2',
      opts.strip,
    ]);
  }

  const mp4Sha = crypto.createHash('sha256').update(fs.readFileSync(opts.out)).digest('hex');
  const summary = {
    sketch: opts.sketch,
    out: opts.out,
    mp4Sha256: mp4Sha,
    framesWritten,
    ...resultStats,
  };
  if (opts.statsOut) {
    fs.writeFileSync(opts.statsOut, JSON.stringify(summary, null, 2) + '\n', 'utf8');
  }
  console.log(JSON.stringify(summary, null, 2));
}

main().then(() => process.exit(0)).catch((err) => {
  console.error(err);
  process.exit(1);
});
