// "Resume online" is still on the menu after a reload, for 2-digit room codes and old 5-character ones; a damaged
// code is dropped. WebKit, headless, no network (the room itself isn't opened): node tests/resume-room.ui.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { homedir } from 'node:os';
import { pathToFileURL, fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/json' };
const pw = (await import(pathToFileURL(homedir() + '/.claude/tools/node_modules/playwright/index.mjs'))).default;

test('the saved room is offered again after a reload', async (t) => {
  const server = http.createServer((q, r) => {
    const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || path.basename(f) === 'sw.js') { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
  });
  await new Promise((go) => server.listen(0, '127.0.0.1', go));
  t.after(() => server.close());
  const browser = await pw.webkit.launch();
  t.after(() => browser.close());
  const url = `http://127.0.0.1:${server.address().port}/`;
  for (const [code, kept] of [['42', true], ['10', true], ['K7M2Q', true], ['4', false], ['<b>', false], ['', false]]) {
    const ctx = await browser.newContext({ ...pw.devices['iPhone 15'] }), page = await ctx.newPage(), errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(url); await page.waitForFunction(() => window.__ww);
    await page.evaluate((c) => { const s = window.__ww.S(); s.online = { code: c }; localStorage.setItem('werewolf:v1', JSON.stringify(s)); }, code);
    await page.reload(); await page.waitForFunction(() => window.__ww);
    const item = page.locator('[data-act="resumeOnline"]');
    assert.equal(await item.count(), kept ? 1 : 0, `code "${code}": Resume online ${kept ? 'is missing' : 'is offered'}`);
    if (kept) { assert.match(await item.textContent(), new RegExp('Room ' + code)); assert.ok(await item.isVisible()); }
    if (code === '42' && process.argv[2]) await page.screenshot({ path: process.argv[2] });
    assert.deepEqual(errs, []);
    await ctx.close();
  }
});
