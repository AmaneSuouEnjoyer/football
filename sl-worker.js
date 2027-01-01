// sl-worker.js — Multi-core Web Worker running the EXACT unified simulateCM2D engine (5 Hz)
'use strict';

// Safe minimal browser/DOM shim so pure-logic scripts load cleanly with zero DOM access
const _noop = () => {};
const _dummyEl = new Proxy({}, {
  get: (_, k) => {
    if (k === 'style' || k === 'dataset' || k === 'classList') return _dummyEl;
    if (k === 'value' || k === 'textContent' || k === 'innerHTML') return '';
    if (k === 'length') return 0;
    if (k === Symbol.iterator) return function* () {};
    return _noop;
  },
  set: () => true
});
self.window = self;
self.globalThis = self;
/* Core pure-logic helpers normally provided by sl-seed.js / sl-draft.js / sl-cup.js in the page */
self.clamp = (v, mn, mx) => Math.max(mn, Math.min(mx, v === +v ? +v : mn));
self.SL_DEFAULTS = { players: [], teams: [], coaches: [] };
self.emb = null;
self.hasServer = false;
self.SL_EMBEDDED = null;
self.fetch = () => Promise.reject(new Error('no fetch in worker'));
self.alert = _noop;
self.confirm = () => false;
self.prompt = () => null;
self.requestAnimationFrame = () => 0;
self.cancelAnimationFrame = _noop;
/* self.location is already defined & read-only on WorkerGlobalScope */
self.history = { replaceState: _noop, pushState: _noop };
self.allSeasons = () => [];
self.cleanSeason = s => String(s || '').trim();
self.cleanTeam = s => String(s || '').trim();
self.setTimeout = () => 0;
self.setInterval = () => 0;
self.clearTimeout = _noop;
self.clearInterval = _noop;
if (typeof self.URL === 'undefined') self.URL = { createObjectURL: () => '', revokeObjectURL: _noop };
self.$ = () => _dummyEl;
self.document = new Proxy({}, {
  get: (_, k) => {
    if (k === 'querySelectorAll') return () => [];
    if (k === 'body' || k === 'head' || k === 'documentElement') return _dummyEl;
    if (k === 'addEventListener' || k === 'removeEventListener') return _noop;
    return () => _dummyEl;
  },
  set: () => true
});
self.localStorage = { getItem: () => null, setItem: _noop, removeItem: _noop };
self.sessionStorage = { getItem: () => null, setItem: _noop, removeItem: _noop };
// The CM engine only needs the coach's style key, not the draft/UI controller.
self.styleOf = c => c && ['attacking', 'possessive', 'defensive', 'balanced'].includes(c.style) ? c.style : 'balanced';

let _loaded = false;
let _loadErr = null;

function _ensureLoaded() {
  if (_loaded) return true;
  if (_loadErr) return false;
  try {
    // Load ONLY pure logic dependencies (skips huge sl-data.js & UI files!)
    self.importScripts(
      'sl-attrs.js',
      'sl-world.js',
      'sl-engine.js',
      'sl-engine-2d.js',
      'sl-cm-engine.js'
    );
    if (typeof self.simulateCM2D !== 'function') {
      throw new Error('simulateCM2D not found after importScripts');
    }
    _loaded = true;
    return true;
  } catch (err) {
    _loadErr = String(err && err.message || err);
    return false;
  }
}

self.onmessage = function (ev) {
  const msg = ev.data || {};
  const id = msg.id;
  if (msg.type === 'ping') {
    const ok = _ensureLoaded();
    self.postMessage({ id, type: 'pong', ok, error: _loadErr });
    return;
  }
  if (!_ensureLoaded()) {
    self.postMessage({ id, ok: false, error: _loadErr || 'worker_init_failed' });
    return;
  }
  try {
    const { h, a, derby, opts, hTeam, aTeam, sim } = msg;
    // Install minimal live globals required by simulateCM2D & helpers.
    // NOTE: SIM and L are top-level `let` lexical bindings in sl-world.js, so assign them directly
    // (assigning self.SIM / self.L only creates shadowed global-object properties!).
    SIM = sim;
    const teams = [];
    teams[h] = hTeam;
    teams[a] = aTeam;
    // Reconstruct lineup.src pointers to matching squad objects inside worker clone
    for (const T of [hTeam, aTeam]) {
      if (!T || !Array.isArray(T.lineup) || !Array.isArray(T.squad)) continue;
      const byName = new Map();
      for (let si = 0; si < T.squad.length; si++) { const sq = T.squad[si]; if (!byName.has(sq.n)) byName.set(sq.n, si); }
      for (const l of T.lineup) {
        if (l && l.si != null && T.squad[l.si]) l.src = T.squad[l.si];
        else if (l && l.n && byName.has(l.n)) l.src = T.squad[byName.get(l.n)];
        else if (l && l.src && l.src.n && byName.has(l.src.n)) l.src = T.squad[byName.get(l.src.n)];
      }
    }
    L = { teams, year: msg.year || 1, me: -1 };
    const safeOpts = Object.assign({}, opts || {});
    const wantReplay = !!safeOpts.recordReplay;
    if (safeOpts.rest) {
      safeOpts.rest = [
        Array.isArray(safeOpts.rest[0]) ? new Set(safeOpts.rest[0]) : null,
        Array.isArray(safeOpts.rest[1]) ? new Set(safeOpts.rest[1]) : null
      ];
    }
    const run = self.runMatchSim || self.simulateCM2D;
    const r = run(h, a, derby, safeOpts);
    // Strip uncloneable / bulky fields before posting back
    const transfer = [];
    if (r) {
      if (!wantReplay) r.replay = null;
      else if (r.replay && r.replay.frames && r.replay.frames.buffer) {
        // Transfer the tape buffer and keep only the used view
        const fr = r.replay.frames;
        r.replay.frames = new Int16Array(fr.buffer, fr.byteOffset, fr.length);
        transfer.push(fr.buffer);
      }
      if (Array.isArray(r.highlightReels)) {
        for (const reel of r.highlightReels) {
          if (reel && reel.frames && reel.frames.buffer) transfer.push(reel.frames.buffer);
        }
      }
      if (Array.isArray(r.played)) {
        for (let si = 0; si < 2; si++) {
          const ents = r.played[si] && r.played[si].entries;
          if (!ents) continue;
          for (const ent of ents) {
            ent._srcName = ent.src ? ent.src.n : ent.n;
            ent.src = null;
          }
        }
      }
      if (Array.isArray(r.events)) {
        for (const e of r.events) {
          if (e && e.in_src) {
            e._inName = e.in_src.n;
            e.in_src = null;
          }
        }
      }
    }
    self.postMessage({ id, ok: true, result: r }, transfer);
  } catch (err) {
    self.postMessage({ id, ok: false, error: String(err && err.stack || err) });
  }
};
