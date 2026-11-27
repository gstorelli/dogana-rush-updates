/* DOGANA RUSH — namespace condiviso `DR` (v3, Fase 0).
   Caricato prima di personaggi, scene e game.js. Script classico, niente
   dipendenze e niente ES module: deve funzionare anche da file://.

   DR.events     bus di eventi del motore (on/off/once/emit)
   DR.characters registro dei personaggi giocabili (js/characters/*.js)
   DR.scenes     scene sovrapposte che mettono in pausa il gameplay (js/scenes/*.js)
   DR.game       API del motore, valorizzata da game.js al boot

   Eventi emessi da game.js: levelStart, levelEnd, playerHit, playerDeath,
   bossStart, bossDefeated, pickup, sceneStart, sceneEnd. */
(function () {
  'use strict';
  if (window.DR && window.DR.__core) return;

  /* ---------- eventi ---------- */
  const listeners = Object.create(null);
  const events = {
    on(name, fn) {
      if (typeof fn !== 'function') return () => {};
      (listeners[name] || (listeners[name] = [])).push(fn);
      return () => events.off(name, fn);
    },
    off(name, fn) {
      const list = listeners[name];
      if (!list) return;
      const i = list.indexOf(fn);
      if (i >= 0) list.splice(i, 1);
    },
    once(name, fn) {
      const off = events.on(name, (payload) => { off(); fn(payload); });
      return off;
    },
    // Un listener che lancia non deve fermare il gioco né gli altri listener.
    emit(name, payload) {
      const list = listeners[name];
      if (!list || !list.length) return;
      for (const fn of list.slice()) {
        try { fn(payload); } catch (e) { console.error('DR.events "' + name + '":', e); }
      }
    },
    count(name) { return (listeners[name] || []).length; }
  };

  /* ---------- personaggi ----------
     Ogni personaggio è un oggetto dati più hook facoltativi. Campi richiesti:
     id, name, hp, speed, weapon, grenades. Il primo registrato fa da default
     per testi e battute mancanti. */
  const roster = [];
  const byId = Object.create(null);
  const REQUIRED = ['id', 'name', 'hp', 'speed', 'weapon', 'grenades'];
  const characters = {
    register(def) {
      const missing = REQUIRED.filter(k => def == null || def[k] == null);
      if (missing.length) throw new Error('DR.characters.register: mancano ' + missing.join(', '));
      if (byId[def.id]) throw new Error('DR.characters.register: id duplicato "' + def.id + '"');
      const c = Object.assign({ hooks: {}, lines: {}, hud: {}, playable: true }, def);
      byId[c.id] = c;
      roster.push(c);
      return c;
    },
    get(id) { return byId[id] || roster[0] || null; },
    has(id) { return !!byId[id]; },
    list() { return roster.slice(); },
    playable() { return roster.filter(c => c.playable); },
    get defaultId() { return roster[0] ? roster[0].id : null; },
    /* Testo per personaggio con ripiego sul default: `table` è { adele: ..., rocco: ... }. */
    pick(table, id) {
      if (!table) return undefined;
      if (table[id] !== undefined) return table[id];
      return roster[0] ? table[roster[0].id] : undefined;
    }
  };

  /* ---------- scene sovrapposte ----------
     Una scena è { id, start(params, state), update(dt, state), render(ctx, state),
     input(action, down, state), end(result) }; `start` può restituire lo stato iniziale.
     Mentre una scena è attiva il gameplay è fermo; alla fine si riprende da
     dove era. Le scene si accodano: una alla volta. */
  const registry = Object.create(null);
  const queue = [];
  let active = null;
  const scenes = {
    register(def) {
      if (!def || !def.id) throw new Error('DR.scenes.register: id mancante');
      registry[def.id] = def;
      return def;
    },
    has(id) { return !!registry[id]; },
    get active() { return active ? active.def.id : null; },
    play(id, params) {
      const def = registry[id];
      if (!def) { console.warn('DR.scenes.play: scena sconosciuta "' + id + '"'); return null; }
      return new Promise((resolve) => {
        queue.push({ def, params: params || {}, resolve });
        if (!active) next();
      });
    },
    // Chiamata dalla scena stessa (o dal motore) per chiudersi; `result` arriva alla promise di play().
    finish(result) {
      if (!active) return;
      const cur = active;
      active = null;
      try { if (cur.def.end) cur.def.end(result); } catch (e) { console.error('DR.scenes end:', e); }
      events.emit('sceneEnd', { id: cur.def.id, result });
      cur.resolve(result);
      next();
    },
    update(dt) {
      if (!active || !active.def.update) return;
      try { active.def.update(dt, active.state); } catch (e) { console.error('DR.scenes update:', e); scenes.finish({ error: true }); }
    },
    render(ctx) {
      if (!active || !active.def.render) return;
      try { active.def.render(ctx, active.state); } catch (e) { console.error('DR.scenes render:', e); scenes.finish({ error: true }); }
    },
    input(action, down) {
      if (!active || !active.def.input) return false;
      try { return active.def.input(action, down, active.state) !== false; } catch (e) { console.error('DR.scenes input:', e); return true; }
    },
    clear() {
      queue.length = 0;
      if (active) scenes.finish({ aborted: true });
    }
  };
  function next() {
    const item = queue.shift();
    if (!item) return;
    active = { def: item.def, resolve: item.resolve, state: {} };
    events.emit('sceneStart', { id: item.def.id });
    try {
      const st = item.def.start ? item.def.start(item.params, active.state) : null;
      if (st && typeof st === 'object') active.state = st;
    } catch (e) {
      console.error('DR.scenes start:', e);
      scenes.finish({ error: true });
    }
  }

  /* ---------- minigiochi ----------
     Moduli a schermo intero con loop proprio (js/minigames/*.js):
     { id, title, subtitle, start({ character, onEnd }) → { stop() } }.
     Il motore li avvia da DOGANA.startMinigame(id) e mette il gioco in pausa. */
  const minis = Object.create(null);
  const minigames = {
    register(def) {
      if (!def || !def.id || typeof def.start !== 'function') throw new Error('DR.minigames.register: id e start() richiesti');
      minis[def.id] = def;
      return def;
    },
    get(id) { return minis[id] || null; },
    list() { return Object.values(minis); }
  };

  window.DR = { __core: true, events, characters, scenes, minigames, game: null };
})();
