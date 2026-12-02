// Arena: new "smart" computers on one team vs the frozen baseline "smart" on the other,
// both ways, several table sizes. Same seeds for every pairing (paired comparison).
// Run: node tests/arena.js [games-per-cell]
// Prints village win % for old/old, new-village/old-wolves, old-village/new-wolves, with 95% intervals.
const N = require("../js/engine.js");
const B = require("./baseline-engine.js");
const GAMES = +process.argv[2] || 1500;
const OPTS = N.RULESETS.ultimate.opts;
const SETUPS = [
  { wolf: 1, seer: 1, doctor: 1, villager: 3 },
  { wolf: 2, seer: 1, doctor: 1, villager: 4 },
  { wolf: 2, seer: 1, doctor: 1, witch: 1, hunter: 1, villager: 4 },
];
function play(setup, seed, villageNew, wolvesNew) {
  const rng = N.mulberry32(seed);
  const n = N.setupSize(setup);
  const g = N.newGame(Array.from({ length: n }, (_, i) => "P" + i), setup, { rng, mode: "seats", opts: OPTS, kinds: Array(n).fill("bot") });
  g.players.forEach((p) => { p.level = "smart"; });
  const brain = (s) => ((N.TEAM[g.players[s].role] === "wolves") ? wolvesNew : villageNew) ? N : B;
  let guard = 0;
  while (!g.winner && guard++ < 5000) {
    const h = N.hostAction(g);
    if (h) { N.applyMut(g, h); continue; }
    const seats = N.pendingActors(g);
    let act = null, first = null;
    for (const s of seats) {
      const a = brain(s).botAction(g, s, rng, "smart");
      if (!a) continue;
      if (a.type === "claim") { act = a; break; }
      if (!first) { first = a; if (g.phase !== "day") break; }
    }
    act = act || first;
    if (!act) break;
    N.applyMut(g, act);
  }
  return g.winner === "village" ? 1 : 0;
}
function ci(p, n) { const h = 1.96 * Math.sqrt(p * (1 - p) / n); return (100 * p).toFixed(1) + "% +-" + (100 * h).toFixed(1); }
let tot = { oo: 0, no: 0, on: 0, n: 0 };
SETUPS.forEach((setup, si) => {
  let oo = 0, no = 0, on = 0;
  for (let i = 0; i < GAMES; i++) {
    const seed = 777000 + si * 100000 + i;
    oo += play(setup, seed, false, false);
    no += play(setup, seed, true, false);
    on += play(setup, seed, false, true);
  }
  tot.oo += oo; tot.no += no; tot.on += on; tot.n += GAMES;
  console.log(N.setupSize(setup) + "p " + JSON.stringify(setup) + "\n  old v old village " + ci(oo / GAMES, GAMES) + " | NEW village vs old wolves " + ci(no / GAMES, GAMES) + " | old village vs NEW wolves " + ci(on / GAMES, GAMES));
});
console.log("ALL village: old/old " + ci(tot.oo / tot.n, tot.n) + " | new village " + ci(tot.no / tot.n, tot.n) + " (gain " + (100 * (tot.no - tot.oo) / tot.n).toFixed(1) + ") | new wolves " + ci(tot.on / tot.n, tot.n) + " (wolf gain " + (100 * (tot.oo - tot.on) / tot.n).toFixed(1) + ")");
