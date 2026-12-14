// Challenge games + game log, headless: node tests/challenge-ui.mjs <url> [shotDir]
import { check } from '../../_profile/tools/challenge-check.mjs';
const cpu = (p) => p.evaluate(() => window.__ww.S().cpu);
const tap = (p, act) => p.evaluate((a) => { const b = document.querySelector(`[data-act="${a}"]:not([disabled])`); if (b) b.click(); return !!b; }, act);
// does whatever the game is waiting for me to do
const act = async (p) => {
  if (await tap(p, 'cpuBegin')) return true;
  if (await tap(p, 'toNight') || await tap(p, 'cpuDone') || await tap(p, 'shootAir')) return true;
  if (await p.$('[data-act="cpuHeal"]')) return p.evaluate(() => { document.querySelector('[data-act="cpuHeal"][data-v="0"]').click(); return true; });
  if (await p.$('[data-act="cpuPoison"][data-v="none"]')) return p.evaluate(() => { document.querySelector('[data-act="cpuPoison"][data-v="none"]').click(); return true; });
  const can = await p.$('[data-act="cpuPick"], [data-act="cpuVote"]'); if (!can) return false;
  await p.evaluate(() => { const w = window.__ww; if (w.ui.sel == null) { const b = document.querySelector('[data-act="sel"][data-id]:not([disabled])'); if (b) b.click(); } });
  return (await tap(p, 'cpuPick')) || (await tap(p, 'cpuVote'));
};
// the waits after Home: the app steps back through the browser's history, which needs a moment (a person is slower)
const toSetup = async (p) => {
  if (await p.isVisible('[data-act="startGame"]')) return;
  await p.evaluate(() => { const w = window.__ww; w.S().settings.level = 'easy'; w.S().settings.voice = false; w.S().settings.pace = 'fast'; w.S().cpuCount = 7; });
  await p.click('[data-act="newCpu"]'); if (await p.isVisible('[data-act="setupNext"]')) await p.click('[data-act="setupNext"]'); await p.waitForSelector('[data-act="startGame"]');
};
const home = async (p) => { await p.waitForTimeout(400); await p.evaluate(() => { const x = document.querySelector('[data-act="cpuBegin"]'); if (x) x.click(); }); await p.waitForTimeout(300); await tap(p, 'home'); await p.waitForTimeout(300); };
await check({
  game: 'werewolf', url: process.argv[2] + '?fast', out: process.argv[3], localOnly: true,
  init: () => { try { for (const k of ['coach-offer:werewolf-first', 'coach:werewolf-first']) localStorage.setItem(k, '1'); } catch (e) {} },
  ready: async (p) => { await p.waitForFunction(() => window.__ww); await p.addStyleTag({ content: '.coach-layer,.coach-offer{display:none!important}' }); },
  setup: toSetup,
  start: async (p) => { await p.click('[data-act="startGame"]'); await p.waitForTimeout(400); const y = p.locator('.pf-dlg [data-a="1"]'); if (await y.isVisible()) await y.click(); await p.waitForSelector('[data-act="cpuBegin"]'); await p.click('[data-act="cpuBegin"]'); await p.waitForTimeout(400); },
  off: async (p) => {
    for (let i = 0; i < 400; i++) { const g = await cpu(p); if (g.winner || g.phase === 'day') break; await act(p); await p.waitForTimeout(40); }
    await p.waitForTimeout(400);
    return p.evaluate(() => !document.querySelector('[data-act="undo"], [data-act="hint"], .odds') && !/Wolf odds/.test(document.querySelector('#app, body').textContent));
  },
  move: async (p) => { await act(p); }, resume: async (p) => { await p.click('[data-act="resumeCpu"]'); },
  leave: async (p) => { if (await p.isVisible('[data-act="home"]')) { await p.click('[data-act="home"]'); await p.waitForTimeout(400); } await toSetup(p); await p.click('[data-act="startGame"]'); },
  home, lost: () => { const s = JSON.parse(localStorage['werewolf:v1']); s.cpu = null; localStorage['werewolf:v1'] = JSON.stringify(s); },
  finish: async (p) => { for (let i = 0; i < 2500; i++) { if ((await cpu(p)).winner) return; await act(p); await p.waitForTimeout(25); } },
  finishMs: 8000, need: ['n', 'k', 'v', 'o', 'l'], x: ['alive', 'votesOnMe', 'wolvesOut', 'villageOut'],
  verify: async (g, p) => {
    const G = await cpu(p), me = G.players[0], wolves = G.players.filter((q) => q.role === 'wolf' && !q.alive).length;
    const won = G.winner === (me.role === 'wolf' ? 'wolves' : 'village');
    return g.r === (won ? 'w' : 'l') && g.k === G.day && g.x.wolvesOut === wolves && g.x.alive === (me.alive ? 1 : 0) && g.n === 7 ? true : JSON.stringify({ w: G.winner, d: G.day, wolves, role: me.role });
  },
});