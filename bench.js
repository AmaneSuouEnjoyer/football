const fs = require('fs'), vm = require('vm');
const mkSq = (n, b) => ({
  name: n, div: 1, form: '4-4-2', coach: 'Balanced', mom: 0,
  squad: Array.from({ length: 11 }, (_, i) => ({
    n: n + i,
    p: [['GK', 'DR', 'DC', 'DC', 'DL', 'DM', 'MC', 'MC', 'AMR', 'AML', 'ST'][i]],
    r: b, age: 24, form: 0, fatigue: 0, inj: 0, sus: 0, cupSus: 0
  })),
  lineup: Array.from({ length: 11 }, (_, i) => ({
    id: 'L' + i, n: n + i, r: b,
    at: ['GK', 'DR', 'DC', 'DC', 'DL', 'DM', 'MC', 'MC', 'AMR', 'AML', 'ST'][i],
    sec: 'MID'
  }))
});
const ctx = {
  window: {}, console, Math,
  SIM: { homeAdv: 7, crowdHomeScale: 3, leagueMomScale: 0.005, matchMomScale: 0.008 },
  L: { teams: [mkSq('A', 75), mkSq('B', 70)] },
  styleOf: () => 'balanced',
  formAnchors2D: () => [{ x: 4, y: 32.5 }, { x: 24, y: 54 }, { x: 22, y: 40 }, { x: 22, y: 25 }, { x: 24, y: 11 }, { x: 38, y: 32.5 }, { x: 50, y: 42 }, { x: 50, y: 23 }, { x: 66, y: 52 }, { x: 66, y: 13 }, { x: 78, y: 32.5 }],
  computeMatchRatings: () => null
};
ctx.teams = ctx.L.teams;
ctx.L.teams[0].lineup.forEach((l, i) => l.src = ctx.L.teams[0].squad[i]);
ctx.L.teams[1].lineup.forEach((l, i) => l.src = ctx.L.teams[1].squad[i]);
ctx.window = ctx;
vm.createContext(ctx);

const src = fs.readFileSync('sl-cm-engine.js', 'utf8');
const fn = new Function('window', 'SIM', 'L', 'styleOf', 'formAnchors2D', 'computeMatchRatings', src);
fn(ctx, ctx.SIM, ctx.L, ctx.styleOf, ctx.formAnchors2D, ctx.computeMatchRatings);

// Increased from 5 to 50 matches so the profiler gets enough CPU samples
const runs = 50;
const t0 = Date.now();
for (let i = 0; i < runs; i++) ctx.simulateCM2D(0, 1, null, { comp: 'league', recordReplay: false });
console.log('Direct Function ms/match:', ((Date.now() - t0) / runs).toFixed(1));
