#!/usr/bin/env node
// Checks the wizzbox.ai site before a push. Run from the repo root:
//   node _tools/check-site.mjs            source checks + browser checks (needs puppeteer)
//   node _tools/check-site.mjs --source   source checks only (no browser)
// Puppeteer is not a dependency of this repo; the script borrows it from the WizzBox app checkout
// (~/Wizzbox/wizzbox2/wizzbox2) or from PUPPETEER_DIR. Exit code 1 when a check fails.
//
// What it checks (the rules behind each are in .claude/rules/site.md):
//   1. No all-caps styling and no monospace font in any page or stylesheet.
//   2. The header markup is the same on every page that has one (the Blog button may carry aria-current).
//   3. The header rules in index.html and blog/assets/blog.css are the same.
//   4. In a browser, at 1440, 1024 and 390 px wide: the wordmark and header buttons sit at exactly the
//      home page's positions, nothing scrolls sideways, no script errors, no failed requests.
//   5. Blog pages stay light: under 5 ms of main-thread work per second while idle (the brain art blinks).
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const fails = [];
const fail = (msg) => { fails.push(msg); console.log('  FAIL ' + msg); };
const ok = (msg) => console.log('  ok   ' + msg);

function files(dir, exts, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === '.git' || name === '_tools' || name === 'node_modules') continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) files(p, exts, out); else if (exts.includes(extname(p))) out.push(p);
  }
  return out;
}
const rel = (p) => p.slice(ROOT.length + 1);

// ---------- 1. source: no all-caps, no monospace
console.log('Source');
const sources = files(ROOT, ['.html', '.css']);
let caps = 0;
for (const p of sources) {
  const s = readFileSync(p, 'utf8');
  for (const [re, what] of [[/text-transform\s*:\s*uppercase/g, 'all-caps styling'], [/--mono\b|monospace|Spline\+?\s?Sans\+?\s?Mono/g, 'monospace font']]) {
    const n = (s.match(re) || []).length;
    if (n) { fail(`${rel(p)}: ${n} x ${what}`); caps++; }
  }
}
if (!caps) ok(`no all-caps styling or monospace font in ${sources.length} files`);

// ---------- 2. source: the same header markup everywhere
const headerOf = (s) => { const m = s.match(/<header class="site-header">[\s\S]*?<\/header>/); return m && m[0].replace(/\s+/g, ' ').replace(/ aria-current="page"/g, ''); };
const pages = sources.filter((p) => p.endsWith('.html'));
const home = headerOf(readFileSync(join(ROOT, 'index.html'), 'utf8'));
if (!home) fail('index.html has no <header class="site-header">');
let withHeader = 0;
for (const p of pages) {
  const h = headerOf(readFileSync(p, 'utf8'));
  if (!h) continue;
  withHeader++;
  if (h !== home) fail(`${rel(p)}: header markup differs from index.html`);
}
ok(`${withHeader} pages carry the site header`);

// ---------- 3. source: the same header rules in index.html and blog.css
const rule = (s, sel) => { const i = s.indexOf(sel + ' {'); if (i < 0) return null; return s.slice(s.indexOf('{', i) + 1, s.indexOf('}', i)).replace(/\s+/g, ' ').trim(); };
const homeCss = readFileSync(join(ROOT, 'index.html'), 'utf8');
const blogCss = readFileSync(join(ROOT, 'blog/assets/blog.css'), 'utf8');
for (const sel of ['.wordmark', '.pill', '.hdr-links', '.pill.link', '.pill.link:hover', '.pill.link[aria-current="page"]']) {
  const a = rule(homeCss, sel), b = rule(blogCss, sel);
  if (!a || !b) fail(`header rule ${sel} missing in ${!a ? 'index.html' : 'blog.css'}`);
  else if (a !== b) fail(`header rule ${sel} differs:\n         index.html: ${a}\n         blog.css:   ${b}`);
}
if (!fails.some((f) => f.startsWith('header rule'))) ok('header rules match between index.html and blog.css');

if (process.argv.includes('--source')) finish();

// ---------- browser checks
const req = createRequire(import.meta.url);
let puppeteer;
for (const dir of [process.env.PUPPETEER_DIR, join(homedir(), 'Wizzbox/wizzbox2/wizzbox2'), ROOT].filter(Boolean)) {
  try { puppeteer = req(req.resolve('puppeteer', { paths: [dir] })); break; } catch {}
}
if (!puppeteer) { fail('puppeteer not found (set PUPPETEER_DIR, or run with --source)'); finish(); }

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.pdf': 'application/pdf', '.mp4': 'video/mp4' };
const server = createServer((rq, rs) => {
  let p = join(ROOT, decodeURIComponent(rq.url.split('?')[0]));
  if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html');
  if (!existsSync(p)) { rs.writeHead(404); rs.end(); return; }
  rs.writeHead(200, { 'Content-Type': TYPES[extname(p)] || 'application/octet-stream' }); rs.end(readFileSync(p));
}).listen(0);
const BASE = `http://localhost:${server.address().port}`;

const blogPosts = readdirSync(join(ROOT, 'blog')).filter((d) => !d.startsWith('_') && d !== 'assets' && statSync(join(ROOT, 'blog', d)).isDirectory()).map((d) => `/blog/${d}/`);
const routes = ['/', '/blog/', ...blogPosts];
const browser = await puppeteer.launch({ headless: 'new' });

console.log('Browser');
for (const w of [1440, 1024, 390]) {
  let ref = null;
  for (const route of routes) {
    const page = await browser.newPage(); const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    page.on('requestfailed', (r) => { if (!r.url().includes('fonts.g')) errs.push('failed ' + r.url()); });
    page.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(BASE) && !r.url().endsWith('/favicon.ico')) errs.push(`${r.status()} ${r.url().slice(BASE.length)}`); });
    await page.setViewport({ width: w, height: 900, isMobile: w < 600 });
    await page.goto(BASE + route, { waitUntil: 'networkidle0' });
    const r = await page.evaluate(() => {
      const box = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [b.left, b.top, b.width, b.height].map(Math.round).join(','); };
      return { header: [box('.site-header .wordmark'), box('.hdr-links .pill.link'), box('.hdr-links span.pill')].join(' | '), hscroll: document.documentElement.scrollWidth > innerWidth };
    });
    if (route === '/') ref = r.header;
    else if (r.header !== ref) fail(`${w}px ${route}: header sits differently from the home page (${r.header} vs ${ref})`);
    if (r.hscroll) fail(`${w}px ${route}: page scrolls sideways`);
    if (errs.length) fail(`${w}px ${route}: ${errs.slice(0, 3).join('; ')}`);
    await page.close();
  }
}
ok(`headers, sideways scroll and errors checked on ${routes.length} pages at 3 widths`);

// ---------- 5. idle main-thread cost of the blog pages
for (const route of routes.filter((r) => r.startsWith('/blog/'))) {
  const page = await browser.newPage(); await page.setViewport({ width: 1440, height: 900 });
  await page.goto(BASE + route, { waitUntil: 'networkidle0' }); await new Promise((r) => setTimeout(r, 2000));
  const cdp = await page.target().createCDPSession(); await cdp.send('Performance.enable');
  const get = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
  // the lower of two 3-second windows: a late font or image decode can land in one of them
  const windows = [];
  for (let i = 0; i < 2; i++) { const a = await get(); await new Promise((r) => setTimeout(r, 3000)); const z = await get(); windows.push((z.TaskDuration - a.TaskDuration) * 1000 / 3); }
  const msPerS = Math.min(...windows);
  if (msPerS > 5) fail(`${route}: ${msPerS.toFixed(1)} ms/s of main-thread work while idle (limit 5)`);
  else ok(`${route}: ${msPerS.toFixed(1)} ms/s main-thread work while idle`);
  await page.close();
}
await browser.close(); server.close();
finish();

function finish() {
  console.log(fails.length ? `\n${fails.length} check(s) failed` : '\nAll checks passed');
  process.exit(fails.length ? 1 : 0);
}
