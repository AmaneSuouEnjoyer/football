// sl-worker-pool.js — Multi-core parallel pool for AI matches (exact same simulateCM2D!)
(function () {
  'use strict';

  const MAX_CORES = Math.max(1, Math.min(8, (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 4));
  let _workers = [];
  let _ready = false;
  let _disabled = false;
  let _initPromise = null;
  let _nextId = 1;
  let _rr = 0;
  const _pending = new Map();
  const _stats = { workerHits: 0, workerErrors: 0, mainFallbacks: 0, initFailures: 0, workerMs: 0, mainMs: 0 };
  let _lastError = null;
  const _now = () => (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();

  function _packTeam(T) {
    // Only clone the lightweight fields simulateCM2D & helpers read
    const squad = (T.squad || []).map(p => {
      // Auto attributes use the same cached generator in both threads. Only custom
      // attributes need main-thread resolution (FM/weighted helpers are page-only).
      const custom = !!(p.attrs && (p.attrMode === 'manual' || p.attrMode === 'weighted')) || !!(p.w && Object.values(p.w).some(v => v !== 0));
      let attrs = p.attrs || null, attrMode = p.attrMode || null;
      if (custom) {
        try { if (typeof getPlayerAttrs === 'function') attrs = getPlayerAttrs(p); } catch (_) {}
        attrMode = 'manual';
      }
      return {
        n: p.n, p: p.p, r: p.r, age: p.age, form: p.form || 0,
        fatigue: p.fatigue || 0, inj: p.inj || 0, sus: p.sus || 0,
        cupSus: p.cupSus || 0, sat: p.sat, attrs,
        attrMode, w: p.w || null, _uid: p._uid || null
      };
    });
    const idxByName = new Map();
    const idxByRef = new Map();
    for (let i = 0; i < (T.squad || []).length; i++) {
      const sq = T.squad[i];
      if (sq && sq.n != null && !idxByName.has(sq.n)) idxByName.set(sq.n, i);
      idxByRef.set(sq, i);
    }
    return {
      name: T.name,
      div: T.div || 1,
      form: T.form || '4-4-2',
      coach: T.coach || null,
      mom: (T.mom != null ? T.mom : undefined),
      seasonMom: T.seasonMom,
      leagueMom: T.leagueMom,
      momentum: T.momentum || 0,
      expectedPos: T.expectedPos || 9,
      squad,
      lineup: (T.lineup || []).map(l => {
        let si = idxByRef.has(l.src) ? idxByRef.get(l.src) : undefined;
        if (si === undefined && l.n != null) si = idxByName.get(l.n);
        return {
          id: l.id, n: l.n, r: l.r, at: l.at, sec: l.sec,
          p: l.p || (l.src && l.src.p) || [l.at],
          si: si === undefined ? null : si
        };
      })
    };
  }

  function _relinkMatch(h, a, r) {
    if (!r) return r;
    const teams = [L.teams[h], L.teams[a]];
    for (let si = 0; si < 2; si++) {
      const T = teams[si];
      if (!T) continue;
      const byId = new Map();
      const byName = new Map();
      for (const l of (T.lineup || [])) {
        if (l.id != null) byId.set(l.id, l.src || l);
        if (l.n) byName.set(l.n, l.src || l);
      }
      for (const sq of (T.squad || [])) {
        if (sq.n && !byName.has(sq.n)) byName.set(sq.n, sq);
      }
      const pl = r.played && r.played[si];
      const ents = pl && pl.entries;
      if (ents) {
        for (const ent of ents) {
          ent.src = byId.get(ent.id) || byName.get(ent._srcName) || byName.get(ent.n) || { n: ent.n, r: ent.r || 60, p: [ent.at || 'MC'], form: 0 };
          delete ent._srcName;
        }
      }
      // Keep played[side].starters / subs pointing at real squad objects too
      if (pl) {
        if (Array.isArray(pl.subs)) pl.subs = pl.subs.map(q => byName.get(q && q.n) || q);
        if (Array.isArray(pl.starters)) pl.starters = pl.starters.map(q => byName.get(q && q.n) || q);
      }
    }
    if (Array.isArray(r.events)) {
      for (const e of r.events) {
        if (e && e._inName) {
          const T = e.team === 'away' ? L.teams[a] : L.teams[h];
          const found = T && (T.squad || []).find(p => p.n === e._inName);
          if (found) e.in_src = found;
          delete e._inName;
        }
      }
    }
    return r;
  }

  function _failAll(err) {
    if (err) { _lastError = String(err); console.warn('[SLPool] Disabled, falling back to main thread:', err); }
    for (const [id, entry] of _pending) {
      entry.resolve(null); // triggers graceful main-thread fallback
    }
    _pending.clear();
    _disabled = true;
    _ready = false;
    for (const w of _workers) { try { w.terminate(); } catch (_) {} }
    _workers = [];
  }

  function init() {
    if (_ready) return Promise.resolve(true);
    if (_disabled) return Promise.resolve(false);
    if (_initPromise) return _initPromise;
    if (typeof Worker === 'undefined' || !location || !String(location.protocol).startsWith('http')) {
      _disabled = true;
      return Promise.resolve(false);
    }
    _initPromise = new Promise(resolve => {
      try {
        const count = MAX_CORES;
        const testWorker = new Worker('sl-worker.js');
        const timeout = setTimeout(() => { _stats.initFailures++; _failAll('ping timeout'); resolve(false); }, 4000);
        testWorker.onmessage = ev => {
          const d = ev.data || {};
          if (d.type === 'pong') {
            clearTimeout(timeout);
            if (!d.ok) {
              _stats.initFailures++;
              try { testWorker.terminate(); } catch (_) {}
              _failAll(d.error || 'worker init failed');
              resolve(false);
              return;
            }
            const attach = w => {
              w.onmessage = e => {
                const m = e.data || {};
                const p = _pending.get(m.id);
                if (!p) return;
                _pending.delete(m.id);
                if (m.ok && m.result) {
                  _stats.workerHits++;
                  p.resolve(m.result);
                } else {
                  _stats.workerErrors++;
                  _lastError = m.error || 'worker returned no result';
                  if (_stats.workerErrors <= 3) console.warn('[SLPool] Worker match failed, main-thread fallback:', _lastError);
                  p.resolve(null);
                }
              };
              w.onerror = ev => {
                _lastError = (ev && ev.message) || 'worker runtime error';
                _failAll(_lastError);
              };
              return w;
            };
            _workers = [attach(testWorker)];
            for (let i = 1; i < count; i++) _workers.push(attach(new Worker('sl-worker.js')));
            _ready = true;
            console.log(`[SLPool] Ready with ${_workers.length} parallel Web Workers (full 5 Hz simulateCM2D!)`);
            resolve(true);
          }
        };
        testWorker.onerror = () => { clearTimeout(timeout); _stats.initFailures++; _failAll('worker load error'); resolve(false); };
        testWorker.postMessage({ id: 0, type: 'ping' });
      } catch (err) {
        _stats.initFailures++;
        _failAll(err && err.message || err);
        resolve(false);
      }
    });
    return _initPromise;
  }

  function simMatch(h, a, derby, opts) {
    const runMain = () => {
      const started = _now();
      try { return runMatchSim(h, a, derby, opts); }
      finally { _stats.mainMs += _now() - started; }
    };
    if (!_ready || _disabled || !_workers.length) {
      _stats.mainFallbacks++;
      return Promise.resolve(runMain());
    }
    const id = _nextId++, started = _now();
    const w = _workers[(_rr++) % _workers.length];
    const safeOpts = Object.assign({}, opts || {});
    if (safeOpts.rest) {
      safeOpts.rest = [
        safeOpts.rest[0] ? Array.from(safeOpts.rest[0]) : null,
        safeOpts.rest[1] ? Array.from(safeOpts.rest[1]) : null
      ];
    }
    return new Promise(resolve => {
      _pending.set(id, {
        resolve: res => {
          if (res) {
            _stats.workerMs += _now() - started;
            try { resolve(_relinkMatch(h, a, res)); }
            catch (err) {
              _stats.workerErrors++;
              _lastError = String(err && err.message || err);
              _stats.mainFallbacks++;
              resolve(runMain());
            }
          } else {
            _stats.mainFallbacks++;
            resolve(runMain()); // safe fallback on single-match error
          }
        }
      });
      try {
        w.postMessage({
          id, h, a, derby, opts: safeOpts,
          hTeam: _packTeam(L.teams[h]),
          aTeam: _packTeam(L.teams[a]),
          sim: SIM,
          year: L.year || 1
        });
      } catch (_) {
        _pending.delete(id);
        _stats.mainFallbacks++;
        resolve(runMain());
      }
    });
  }

  window.SLPool = {
    init,
    simMatch,
    get size() { return _workers.length; },
    get ready() { return _ready; },
    get stats() { return Object.assign({ lastError: _lastError, ready: _ready, size: _workers.length, pending: _pending.size, disabled: _disabled }, _stats); }
  };
})();
