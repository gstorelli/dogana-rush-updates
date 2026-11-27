/* DOGANA RUSH — BOOMEROCRAZIA: i passaggi di fascia (minigioco 3D, v3).

   Parodia delle progressioni economiche: il merito contro l'anzianità.
   Corsa in terza persona dentro un corridoio ministeriale 3D (DR3D): la camera è
   alle spalle del protagonista e il corridoio va in profondità. I colleghi anziani
   arrivano di fronte e cercano lo spintone; quelli "in sorpasso per anzianità"
   arrivano da dietro, entrano in scena di fianco alla camera e vanno avanti:
   lo specchietto retrovisore dell'HUD mostra dove passeranno, e mettersi sulla
   loro traiettoria li blocca. A ogni porta la COMMISSIONE PROGRESSIONI confronta
   MERITO (colleghi fermati, attestati, blocchi) e ANZIANITÀ (sorpassi subiti +
   servizio maturato). In fondo, la sala del DECANO sulla poltrona girevole.

   Comandi (stessi del gioco, rimappature comprese):
     Sinistra/Destra si sposta nel corridoio · Su scatta · Giù rallenta · Z spara
     X salta · C CONCORSO PUBBLICO (tre per partita) · P pausa · Esc esce.
   Sprite e ritratti sono quelli del gioco (cartonati illuminati dalle luci della
   scena). Niente WebGL → il minigioco si chiude subito con { error: 'webgl' }. */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const HALF = 3.2;                           // metà della larghezza calpestabile
  const WALL = 4.4;                           // pareti a z = ±WALL
  const CEIL = 4.8;
  const SEG = 4;                              // passo dei moduli del corridoio
  const LANES = [-2.2, 0, 2.2];               // traiettorie di comparsa (con un po' di scarto)
  const FASCE = ['F2', 'F3', 'F4', 'F5', 'F6'];
  const GATE_EVERY = 64;                      // unità di corridoio tra due commissioni
  const RUN = 6.4;                            // velocità di crociera
  const ARENA_X = GATE_EVERY * FASCE.length + 18;
  const SHOT_COLOR = { adele: '#ff5b9d', rocco: '#9fd7ff', chiara: '#ff3046', marcello: '#8fd18a' };

  // battute dei colleghi (js/minigames/senior-lines.js, doppiate con tre voci)
  const SL = window.DR_SENIOR_LINES || { voices: { a: 'giuseppe', b: 'liv', c: 'marco' }, run: ['Io c’ero prima!'], over: ['Sorpasso per anzianità!'], verdict: [['a', 'Prima i capelli bianchi!']] };
  const TYPES = ['a', 'b', 'c'];
  const VERDICT_T = 6.4;                      // il verdetto dura abbastanza da sentire il collega
  const NAMES = ['Gino', 'Pasquale', 'Rosaria', 'Vito', 'Tonino', 'Carmela', 'Mimì', 'Peppino', 'Nunzia', 'Cosimo'];
  const OFFICES = ['UFF. PERSONALE', 'PROTOCOLLO', 'RAGIONERIA', 'PROGRESSIONI', 'ARCHIVIO 1974', 'SINDACATO', 'RELAZIONI SINDACALI', 'UFF. RICORSI'];
  const POSTERS = [
    'ANZIANITÀ = MERITO', 'GRADUATORIA 1987 · IN AGGIORNAMENTO', 'NON CORRERE: TANTO PASSA CHI È PIÙ VECCHIO',
    'PROGRESSIONI: PRENDERE IL NUMERO', 'MERITOCRAZIA (SPERIMENTALE)', 'VIETATO SUPERARE I DECANI'
  ];
  // arredi del gioco (Art.props) in unità mondo
  const PROPS = [
    { key: 'archive', w: .95, h: 1.8 }, { key: 'plant', w: .7, h: 1.3 }, { key: 'desk', w: 2, h: 1 },
    { key: 'cooler', w: .6, h: 1.2 }, { key: 'bench', w: 1.6, h: .88 }, { key: 'archive', w: .95, h: 1.8 }
  ];
  const START = {
    adele: 'Raga, live da Boomerocrazia: merito contro anzianità. Mettete like.',
    rocco: 'Trentadue anni di Croce Rossa e mi superano col deambulatore?',
    chiara: 'Merito, KPI, risultati. Vediamo se basta contro la graduatoria.',
    marcello: 'Ho un modello: l’anzianità è solo rumore statistico.'
  };

  const rand = (a, b) => a + Math.random() * (b - a);
  const choose = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const laneZ = () => clamp(choose(LANES) + rand(-.6, .6), -HALF, HALF);

  /* ---------------------------------------------------------- texture procedurali */
  function noise(g, s, n, colors, w = 1) {
    for (let i = 0; i < n; i++) { g.fillStyle = choose(colors); g.fillRect(Math.floor(Math.random() * s), Math.floor(Math.random() * s), w, w); }
  }
  function makeTextures() {
    const P = DR3D.patternCanvas;
    return {
      // terrazzo ministeriale a quadroni, con fuga scura
      floor: P(64, (g, s) => {
        g.fillStyle = '#5d5468'; g.fillRect(0, 0, s, s);
        g.fillStyle = '#655b71'; g.fillRect(0, 0, 32, 32); g.fillRect(32, 32, 32, 32);
        noise(g, s, 260, ['#7a7088', '#4c4457', '#8b819a', '#544b60']);
        g.fillStyle = '#2b2433'; g.fillRect(0, 0, s, 1); g.fillRect(0, 32, s, 1); g.fillRect(0, 0, 1, s); g.fillRect(32, 0, 1, s);
      }),
      // intonaco ministeriale verde pallido, un po' scrostato
      plaster: P(64, (g, s) => {
        g.fillStyle = '#9aa58e'; g.fillRect(0, 0, s, s);
        noise(g, s, 220, ['#a6b19a', '#8e9883', '#b0b9a3']);
        g.fillStyle = '#87917c'; g.fillRect(10, 40, 9, 3); g.fillRect(44, 12, 6, 2);
      }),
      // zoccolatura in legno a doghe
      wood: P(64, (g, s) => {
        g.fillStyle = '#6b4a31'; g.fillRect(0, 0, s, s);
        for (let x = 0; x < s; x += 8) { g.fillStyle = x % 16 ? '#734f34' : '#654430'; g.fillRect(x, 0, 7, s); g.fillStyle = '#3e2a1c'; g.fillRect(x + 7, 0, 1, s); }
        noise(g, s, 90, ['#5a3d28', '#80593c']);
      }),
      // controsoffitto a pannelli
      ceil: P(64, (g, s) => {
        g.fillStyle = '#c9c4b8'; g.fillRect(0, 0, s, s);
        noise(g, s, 300, ['#b9b4a8', '#d6d1c5', '#aaa598']);
        g.fillStyle = '#6f6a62'; g.fillRect(0, 0, s, 2); g.fillRect(0, 0, 2, s);
      }),
      // porta d'ufficio con vetro smerigliato e maniglia
      door: P(64, (g, s) => {
        g.fillStyle = '#5b3a24'; g.fillRect(0, 0, s, s);
        g.fillStyle = '#6d4730'; g.fillRect(4, 4, 56, 60);
        g.fillStyle = '#cfe1d8'; g.fillRect(12, 8, 40, 20);
        g.fillStyle = '#b4c9bf'; for (let y = 10; y < 28; y += 3) g.fillRect(12, y, 40, 1);
        g.fillStyle = '#3c2616'; g.fillRect(12, 34, 40, 2); g.fillRect(12, 50, 40, 2);
        g.fillStyle = '#ffd27a'; g.fillRect(50, 38, 5, 3);
      }),
      // finestra interna con veneziane accese
      blinds: P(64, (g, s) => {
        g.fillStyle = '#28303f'; g.fillRect(0, 0, s, s);
        for (let y = 4; y < 60; y += 4) { g.fillStyle = '#ffe7b0'; g.fillRect(4, y, 56, 2); g.fillStyle = '#c9a86a'; g.fillRect(4, y + 2, 56, 1); }
        g.fillStyle = '#1b1222'; g.fillRect(0, 0, s, 3); g.fillRect(0, 61, s, 3); g.fillRect(0, 0, 3, s); g.fillRect(61, 0, 3, s); g.fillRect(31, 0, 2, s);
      }),
      // bacheca di sughero con circolari
      board: P(64, (g, s) => {
        g.fillStyle = '#4a3020'; g.fillRect(0, 0, s, s);
        g.fillStyle = '#b98a55'; g.fillRect(3, 3, 58, 58);
        noise(g, s, 120, ['#a77a48', '#c69a63']);
        const notes = ['#f6efe2', '#fff3a8', '#f6efe2', '#ffd1dc', '#d6f0ff'];
        for (let i = 0; i < 7; i++) {
          const x = 6 + (i * 17) % 44, y = 6 + Math.floor(i / 3) * 18;
          g.fillStyle = notes[i % notes.length]; g.fillRect(x, y, 14, 15);
          g.fillStyle = '#9aa3b5'; for (let l = 0; l < 4; l++) g.fillRect(x + 2, y + 3 + l * 3, 10 - (l % 2) * 3, 1);
          g.fillStyle = '#e2263f'; g.fillRect(x + 6, y - 1, 2, 2);
        }
      }),
      // moquette rossa della sala del Decano
      carpet: P(32, (g, s) => {
        g.fillStyle = '#6a1424'; g.fillRect(0, 0, s, s);
        noise(g, s, 90, ['#7c1a2c', '#5a101e']);
        g.fillStyle = '#c8962e'; g.fillRect(0, 0, s, 1); g.fillRect(0, s - 1, s, 1);
      }),
      // pulviscolo e alone delle luci
      glow: (() => {
        const c = document.createElement('canvas'); c.width = c.height = 64;
        const g = c.getContext('2d');
        const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = r; g.fillRect(0, 0, 64, 64);
        return c;
      })(),
      // fascio di luce verticale (cono dal neon al pavimento)
      beam: (() => {
        const c = document.createElement('canvas'); c.width = 32; c.height = 64;
        const g = c.getContext('2d');
        const r = g.createLinearGradient(0, 0, 0, 64);
        r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = r;
        g.beginPath(); g.moveTo(11, 0); g.lineTo(21, 0); g.lineTo(32, 64); g.lineTo(0, 64); g.closePath(); g.fill();
        return c;
      })()
    };
  }

  function start({ character, onEnd }) {
    const stage = document.getElementById('stage') || document.body;
    const R = window.DR3D && DR3D.create(stage, { width: 960, height: 540, z: 30 });
    if (!R) { setTimeout(() => onEnd({ error: 'webgl' }), 0); return { stop() {} }; }
    const G = DR.game;
    const Art = window.Art || {};
    const def = DR.characters.get(character);
    const pf = (Art.characterFrames && Art.characterFrames[character]) || Art.playerFrames || {};
    const bf = (Art.enemyFrames && Art.enemyFrames.boomer) || [];
    const face = Art.icons && Art.icons[def.hud && def.hud.face];
    const shotColor = SHOT_COLOR[character] || def.color || '#ffc84b';
    const T = makeTextures();
    // il Decano ha uno sprite suo (assets/sprites/v3/mg): si usa solo quando è caricato
    const img = (src) => { const i = new Image(); i.src = src; return i; };
    const decano = { idle: img('assets/sprites/v3/mg/decano.png'), hit: img('assets/sprites/v3/mg/decano-hit.png') };
    const ready = (i) => i && i.complete && i.naturalWidth > 0;
    // viste per il 3D (tools/asset-gen/view-gen.mjs): protagonista di spalle, colleghi di fronte
    const strip = (id) => [0, 1, 2, 3].map((n) => img('assets/sprites/v3/views/' + id + '-' + n + '.png'));
    const backRun = strip(character + '-back');
    const seniors = ['senior-a', 'senior-b', 'senior-c'].map(strip);
    const stripReady = (frames) => frames.every(ready);
    const reduced = !!(G.state.settings && G.state.settings.reduceShake);

    // HUD 2D sopra il 3D
    const hud = document.createElement('canvas');
    hud.width = 640; hud.height = 360;
    hud.className = 'dr3d-hud';
    Object.assign(hud.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', zIndex: '31', pointerEvents: 'none', imageRendering: 'pixelated' });
    stage.appendChild(hud);
    const h = hud.getContext('2d');
    h.imageSmoothingEnabled = false;

    // texture di testo precompilate
    const title = DR3D.textCanvas('BOOMEROCRAZIA', { size: 34, color: '#ffc84b', shadow: '#7a1238', pad: 10 });
    const subtitle = DR3D.textCanvas('I PASSAGGI DI FASCIA', { size: 14, color: '#fff8e7', pad: 8 });
    const offices = OFFICES.map((s) => DR3D.textCanvas(s, { size: 10, color: '#1b1222', bg: '#e6dcb4', border: '#5c4a2a', shadow: false, pad: 5 }));
    const posters = POSTERS.map((s) => DR3D.textCanvas(s, { size: 9, color: '#fff8e7', bg: '#7a1238', border: '#ffc84b', pad: 6 }));
    const gateLabels = FASCE.map((f) => DR3D.textCanvas('COMMISSIONE PROGRESSIONI · ' + f, { size: 12, color: '#1b1222', bg: '#ffc84b', border: '#7a4f00', shadow: false, pad: 7 }));
    const decanoLabel = DR3D.textCanvas('IL DECANO · 47 ANNI DI SERVIZIO', { size: 12, color: '#fff8e7', bg: '#3a1020', border: '#ff5b9d', pad: 7 });
    const paperTex = (() => {
      const c = document.createElement('canvas'); c.width = 24; c.height = 16;
      const g = c.getContext('2d');
      g.fillStyle = '#1b1222'; g.fillRect(0, 0, 24, 16);
      g.fillStyle = '#f6efe2'; g.fillRect(1, 1, 22, 14);
      g.fillStyle = '#9aa3b5'; for (let i = 0; i < 4; i++) g.fillRect(3, 3 + i * 3, 14 + (i % 2) * 4, 1);
      g.fillStyle = '#e2263f'; g.fillRect(17, 9, 5, 5);
      return c;
    })();
    const starTex = (() => {
      const c = document.createElement('canvas'); c.width = 16; c.height = 16;
      const g = c.getContext('2d');
      g.fillStyle = '#ffc84b';
      g.beginPath();
      for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 3.2 : 7.5; g.lineTo(8 + Math.cos(a) * r, 8 + Math.sin(a) * r); }
      g.closePath(); g.fill();
      g.strokeStyle = '#7a4f00'; g.lineWidth = 1; g.stroke();
      return c;
    })();
    const cupTex = (Art.pickups && Art.pickups.caffe) || DR3D.textCanvas('☕', { size: 18, font: 'serif', shadow: false, pad: 2 });
    const shieldTex = DR3D.textCanvas('🛡', { size: 18, font: 'serif', shadow: false, pad: 2 });

    /* ---------------------------------------------------------- stato */
    const P = {
      x: 0, z: 0, vz: 0, y: 0, vy: 0, hp: 100, inv: 0, fireCd: 0, shoot: 0,
      speedMul: 1, coffee: 0, shield: 0, concorsi: 3, lean: 0
    };
    const S = {
      t: 0, phase: 'intro', introT: 0, gate: 0, slow: 1, shake: 0, flash: 0, paused: false,
      merit: 0, anz: 60, ko: 0, blocks: 0, sorpassi: 0, attestati: 0, totalMerit: 0, fasce: [], combo: 0, comboT: 0,
      verdict: null, verdictT: 0, end: null, endT: 0, spawn: { walk: 1.6, over: 3.4, paper: 2.6, pick: 5 },
      boss: null, warn: []
    };
    const boomers = [], shots = [], papers = [], pickups = [], parts = [], floats = [];
    const dust = Array.from({ length: 40 }, () => ({ x: rand(0, 40), y: rand(.3, 4.2), z: rand(-WALL, WALL), s: rand(.03, .07), ph: rand(0, TAU) }));
    const prev = {};
    let raf = 0, last = 0, stopped = false;

    const say = (key, txt, o) => { try { G.sound.say(key, txt, Object.assign({ priority: 2 }, o || {})); } catch (e) { /* voce facoltativa */ } };
    const sfx = (name, ...a) => { try { if (G.sound[name]) G.sound[name](...a); } catch (e) { /* audio facoltativo */ } };
    const float = (x, y, z, s, color = '#fff8e7', size = 9, life = 1.3) => floats.push({ x, y, z, s, color, size, life, max: life });
    const burst = (x, y, z, color, n = 14, speed = 4, additive = true) => {
      for (let i = 0; i < n; i++) {
        const a = rand(0, TAU), b = rand(-.6, 1);
        parts.push({ x, y, z, vx: Math.cos(a) * speed * rand(.3, 1), vy: (b + .4) * speed, vz: Math.sin(a) * speed * rand(.3, 1), life: rand(.4, .9), size: rand(.08, .2), color, additive });
      }
    };
    const shake = (v) => { if (!reduced) S.shake = Math.max(S.shake, v); };

    try { G.sound.setScene('minigame'); } catch (e) { /* musica facoltativa */ }
    setTimeout(() => say('mg_start_' + character, START[character] || START.adele, { force: true, priority: 3 }), 900);

    /* ---------------------------------------------------------- spawn */
    function spawnWalker() {
      const li = Math.floor(rand(0, SL.run.length));
      boomers.push({ kind: 'walk', variant: Math.floor(rand(0, 3)), x: P.x + rand(22, 28), z: laneZ(), vx: -rand(.8, 1.6), hp: 2, dir: -1, anim: rand(0, 4), name: choose(NAMES), lineIdx: li, line: Math.random() < .6 ? SL.run[li] : null, lineT: rand(.3, 1.2), ko: false });
    }
    function spawnOvertaker() {
      const z = laneZ();
      S.warn.push({ z, t: 1.3 });
      setTimeout(() => {
        if (stopped || S.phase === 'end') return;
        const oi = Math.floor(rand(0, SL.over.length));
        boomers.push({ kind: 'over', x: P.x - 10, z, vx: RUN * rand(1.45, 1.7), hp: 1, dir: 1, anim: 0, name: choose(NAMES), line: SL.over[oi], lineT: .3, ko: false, passed: false });
        say('mg_sen_over_' + oi, SL.over[oi], { priority: 1 });
        sfx('alarm');
      }, 1100);
    }
    function spawnPaper(x, z, vx = 0, boss = false, vz = 0) {
      papers.push({ x, z, y: boss ? 1.2 : .35, vx, vz, boss, rot: rand(0, TAU), h: boss ? .5 : .9 });
    }
    function spawnPickup() {
      const r = Math.random();
      pickups.push({ x: P.x + 26, z: laneZ(), type: r < .55 ? 'merito' : r < .8 ? 'caffe' : 'sindacato', t: 0 });
    }

    /* ---------------------------------------------------------- logica */
    function koBoomer(b, reason) {
      if (b.ko) return;
      b.ko = true; b.koT = 0; b.vy = rand(5, 8); b.vx = rand(4, 9); b.vz = rand(-3, 3); b.spin = rand(-12, 12);
      S.ko++; S.merit += 10; S.totalMerit += 10;
      S.combo++; S.comboT = 2.2;
      if (b.kind === 'over' && b.passed) { S.sorpassi = Math.max(0, S.sorpassi - 1); S.anz -= 35; float(b.x, 2.6, b.z, 'SORPASSO ANNULLATO!', '#51c7a9', 9); }
      float(b.x, 2.3, b.z, reason || choose(['+10 MERITO', 'PRATICA EVASA!', 'RIMANDATO A SETTEMBRE', 'COLLOCATO A RIPOSO']), '#ffc84b', 9);
      burst(b.x, 1.2, b.z, '#ffc84b', 18, 5);
      burst(b.x, 1.2, b.z, '#f6efe2', 10, 3, false);
      sfx('explosion', false);
      shake(3);
      if (S.combo > 0 && S.combo % 5 === 0) {
        float(P.x + 4, 3.2, P.z, 'MERITOCRAZIA ×' + S.combo + '!', '#ff5b9d', 14, 1.6);
        S.slow = .35; S.flash = .5; S.merit += 20; S.totalMerit += 20;
      }
    }

    function hurt(amount, why) {
      if (P.inv > 0 || S.phase === 'end') return;
      if (P.shield > 0) { float(P.x + 1, 2.6, P.z, 'TUTELA SINDACALE!', '#9fd7ff', 9); P.inv = .6; return; }
      P.hp -= amount * ((G.state.difficulty === 'hard') ? 1.3 : G.state.difficulty === 'easy' ? .7 : 1);
      P.inv = 1.1;
      S.combo = 0;
      shake(6);
      sfx('playerHurt');
      float(P.x + 1, 2.7, P.z, why, '#ef367f', 9);
      if (P.hp <= 0) finish(false);
    }

    function verdict() {
      const f = FASCE[S.gate];
      const ok = S.merit >= S.anz;
      if (ok) S.fasce.push(f);
      S.verdict = {
        ok, fascia: f, merit: S.merit, anz: S.anz,
        title: ok ? 'PASSAGGIO A ' + f + ' APPROVATO' : f + ': VINCE L’ANZIANITÀ',
        sub: ok
          ? choose(['Decorrenza giuridica 2031, economica 2034. Complimenti.', 'Approvato. Il cedolino arriverà dopo il prossimo concorso.', 'Approvato con riserva di ricorso dei colleghi.'])
          : 'Promosso ' + choose(NAMES) + ', ' + Math.floor(rand(36, 44)) + ' anni di servizio e ' + choose(['un attestato del 1994', 'un corso di dattilografia', 'zero pratiche evase', 'la tessera del circolo']) + '.'
      };
      S.verdictT = VERDICT_T;
      S.phase = 'verdict';
      const vi = S.gate % SL.verdict.length;
      const [stype, sline] = SL.verdict[vi];
      S.chorus = {
        t: 0, ok, line: sline, speaker: TYPES.indexOf(stype),
        // tre colleghi alle spalle del protagonista, quello che parla si fa avanti
        seat: [[-.9, -1.9], [-1.7, .9], [-.7, 2.1]].map(([dx, dz], i) => ({ type: i, dx, dz, ph: rand(0, TAU) }))
      };
      setTimeout(() => { if (!stopped && S.phase === 'verdict') say('mg_sen_verdict_' + vi, sline, { force: true, priority: 3 }); }, 1700);
      S.flash = .35;
      if (ok) { burst(P.x + 2, 3, P.z, '#ffc84b', 50, 7); burst(P.x + 2, 3, P.z, '#ff5b9d', 30, 6); sfx('pickup', 'power'); say('mg_ok', 'Passaggio di fascia approvato.', { force: true }); }
      else { sfx('playerHurt'); say('mg_ko', 'Vince l’anzianità. Come sempre.', { force: true }); }
      S.merit = 0; S.anz = 60; S.sorpassi = 0;
      S.gate++;
    }

    function startBoss() {
      S.phase = 'boss';
      S.boss = { x: ARENA_X + 8, z: 0, tz: 0, hp: 70, max: 70, t: 0, throwT: 1.6, laneT: 3, summonT: 5, hit: 0, dead: false, deadT: 0 };
      boomers.length = 0;
      papers.length = 0;
      float(ARENA_X + 6, 4, 0, 'IL DECANO NON SI SUPERA. SI ASPETTA.', '#ff5b9d', 12, 2.4);
      say('mg_boss', 'Attenzione! Il Decano! Quarantasette anni di servizio!', { force: true, priority: 3 });
      sfx('alarm');
      shake(8);
    }

    function finish(won) {
      if (S.phase === 'end') return;
      const bossBonus = won ? 5000 : 0;
      const score = S.totalMerit * 10 + S.fasce.length * 1500 + bossBonus;
      S.end = { won, score, fasce: S.fasce.length, ko: S.ko };
      S.phase = 'end';
      S.endT = 0;
      try {
        const best = Number(localStorage.getItem('dogana.mg.boomerocrazia') || 0);
        if (score > best) localStorage.setItem('dogana.mg.boomerocrazia', String(score));
        S.end.best = Math.max(best, score);
      } catch (e) { S.end.best = score; }
      say(won ? 'mg_win' : 'mg_lose', won
        ? 'Fascia F7 raggiunta! Il Decano va in pensione. Resta come consulente esterno.'
        : 'Collocata a riposo anticipato. Ah no, quello tocca a loro.', { force: true, priority: 3 });
    }

    function edge(name, now) { const e = now && !prev[name]; prev[name] = now; return e; }

    function update(dt) {
      const I = G.input;
      S.t += dt;
      const jump = edge('jump', I.jump || I.jumpEdge);
      const nade = I.grenadeEdge; I.grenadeEdge = false; I.jumpEdge = false; I.switchEdge = false;

      if (S.phase === 'intro') {
        S.introT += dt;
        if (S.introT > 3.4 || jump) S.phase = 'run';
        return;
      }
      if (S.phase === 'end') {
        S.endT += dt;
        if (S.endT > 1.2 && (jump || I.shoot)) { cleanup(); onEnd(S.end); }
        stepParticles(dt);
        return;
      }
      const sdt = dt * S.slow;
      S.slow = Math.min(1, S.slow + dt * 1.2);
      if (S.phase === 'verdict') {
        S.verdictT -= dt;
        const C = S.chorus;
        if (C) {
          C.t += dt;
          // vince l'anzianità: pioggia di circolari sui colleghi in festa
          if (!C.ok && Math.random() < dt * 30) parts.push({ x: P.x + rand(-3, 2), y: rand(4, 5), z: P.z + rand(-3, 3), vx: rand(-.4, .4), vy: rand(-1, 0), vz: rand(-.4, .4), life: 1.6, size: rand(.12, .2), color: choose(['#f6efe2', '#e9dfc9', '#fff3a8']), additive: false });
        }
        // Salto per proseguire dopo che il verdetto è stato letto
        if (jump && VERDICT_T - S.verdictT > 1.4) S.verdictT = 0;
        if (S.verdictT <= 0) { S.phase = S.gate >= FASCE.length ? 'toBoss' : 'run'; S.chorus = null; }
        stepParticles(dt);
        return;
      }

      // movimento: corsa automatica in profondità, Su/Giù regolano il passo,
      // Sinistra/Destra spostano nel corridoio (nella sala del Decano Su/Giù avanzano)
      const arena = S.phase === 'boss';
      const want = arena ? (I.up ? 1 : I.down ? -1 : 0) * 5 : RUN * (I.up ? 1.35 : I.down ? .55 : 1) * (P.coffee > 0 ? 1.25 : 1);
      P.x += want * sdt;
      if (arena) P.x = clamp(P.x, ARENA_X - 7, ARENA_X + 3);
      const steer = (I.right ? 1 : 0) - (I.left ? 1 : 0);
      P.vz = lerp(P.vz, steer * 7.5, Math.min(1, sdt * 12));
      P.z = clamp(P.z + P.vz * sdt, -HALF, HALF);
      if (Math.abs(P.z) >= HALF) P.vz = 0;
      P.lean = lerp(P.lean, steer, Math.min(1, dt * 6));
      if (jump && P.y <= 0.001) { P.vy = 7.2; sfx('jump'); }
      P.vy -= 19 * sdt; P.y = Math.max(0, P.y + P.vy * sdt); if (P.y === 0) P.vy = Math.max(0, P.vy);
      P.inv = Math.max(0, P.inv - dt); P.coffee = Math.max(0, P.coffee - dt); P.shield = Math.max(0, P.shield - dt);
      P.fireCd -= sdt; P.shoot = Math.max(0, P.shoot - dt);
      if (I.shoot && P.fireCd <= 0) {
        shots.push({ x: P.x + .8, y: P.y + 1.15, z: P.z + .05, vx: 28, life: .9 });
        P.fireCd = .17; P.shoot = .12;
        sfx('shoot', false);
      }
      if (nade && P.concorsi > 0) {
        P.concorsi--;
        S.flash = 1; shake(10);
        float(P.x + 6, 3.6, 0, 'CONCORSO PUBBLICO! TUTTI RIMANDATI', '#9fd7ff', 13, 2);
        for (const b of boomers) if (!b.ko && b.x > P.x - 4 && b.x < P.x + 24) koBoomer(b, 'BOCCIATO AL CONCORSO');
        for (const p of papers) p.dead = true;
        if (S.boss && !S.boss.dead) { S.boss.hp -= 8; S.boss.hit = .3; }
        parts.push({ ring: true, x: P.x + 2, y: .05, z: P.z, r: .5, life: .9, max: .9 });
        sfx('explosion', true);
      }

      // spawn lungo il corridoio
      if (S.phase === 'run') {
        for (const k of Object.keys(S.spawn)) S.spawn[k] -= sdt;
        const level = S.gate / FASCE.length;
        if (S.spawn.walk <= 0) { spawnWalker(); S.spawn.walk = rand(1.1, 2) - level * .5; }
        if (S.spawn.over <= 0) { spawnOvertaker(); S.spawn.over = rand(2.6, 4.2) - level * 1.1; }
        if (S.spawn.paper <= 0) { spawnPaper(P.x + 26, laneZ()); S.spawn.paper = rand(2.2, 3.6); }
        if (S.spawn.pick <= 0) { spawnPickup(); S.spawn.pick = rand(4.5, 7); }
        S.anz += sdt * 2.2; // l'anzianità matura da sola, anche senza fare niente
        if (P.x >= GATE_EVERY * (S.gate + 1)) verdict();
      }
      if (S.phase === 'toBoss' && P.x > ARENA_X - 8) startBoss();

      S.comboT -= dt; if (S.comboT <= 0) S.combo = 0;
      for (const w of S.warn) w.t -= dt;
      S.warn = S.warn.filter((w) => w.t > 0);

      // colleghi anziani
      for (const b of boomers) {
        b.anim += sdt;
        b.lineT -= sdt;
        if (b.kind === 'walk' && b.line && !b.spoke && b.lineT <= 0 && b.x > P.x + 2 && b.x < P.x + 16) {
          b.spoke = true;
          say('mg_sen_' + TYPES[b.variant || 0] + '_' + b.lineIdx, b.line, { priority: 1 });
        }
        if (b.ko) { b.koT += sdt; b.x += b.vx * sdt; b.z += (b.vz || 0) * sdt; b.vy -= 18 * sdt; b.y = (b.y || 0) + b.vy * sdt; b.rot = (b.rot || 0) + b.spin * sdt; continue; }
        if (b.stun > 0) { b.stun -= sdt; b.x += b.vx * sdt; b.vx *= .92; continue; }
        b.x += b.vx * sdt;
        // chi viene di fronte punta il protagonista per lo spintone
        if (b.kind === 'walk' && b.x > P.x && b.x < P.x + 14) b.z = clamp(b.z + clamp(P.z - b.z, -1, 1) * .7 * sdt, -HALF, HALF);
        const close = Math.abs(b.z - P.z) < .75 && P.y < .9;
        if (b.kind === 'walk' && close && Math.abs(b.x - P.x) < .8) {
          hurt(12, 'SPINTONE PER ANZIANITÀ!');
          b.x += 1.4;
        }
        if (b.kind === 'over' && !b.passed) {
          if (close && b.x > P.x - .9 && b.x < P.x + .2) {
            // ti sei messo sulla sua traiettoria: il sorpasso fallisce
            b.vx = -4; b.stun = 1; S.blocks++; S.merit += 10; S.totalMerit += 10;
            float(b.x, 2.5, b.z, 'BLOCCATO! ' + choose(['Prima la fila!', 'Torni al suo posto', 'Graduatoria sospesa']), '#51c7a9', 9);
            burst(b.x, 1, b.z, '#51c7a9', 10, 3);
            shake(2);
          } else if (b.x > P.x + .5) {
            b.passed = true; S.sorpassi++; S.anz += 35;
            b.vx = RUN * 1.12;
            float(b.x + 2, 2.6, b.z, 'SORPASSO PER ANZIANITÀ! +35', '#ef367f', 9);
          }
        }
      }
      for (let i = boomers.length - 1; i >= 0; i--) {
        const b = boomers[i];
        if ((b.ko && b.koT > 1.6) || b.x < P.x - 16 || b.x > P.x + 36) boomers.splice(i, 1);
      }

      // proiettili
      for (const s of shots) {
        s.x += s.vx * sdt; s.life -= sdt;
        for (const b of boomers) {
          if (b.ko || Math.abs(b.z - s.z) > .7 || Math.abs(b.x - s.x) > .6) continue;
          b.hp--; s.life = 0; b.flash = .12;
          burst(s.x, s.y, s.z, shotColor, 6, 2.5);
          if (b.hp <= 0) koBoomer(b);
          break;
        }
        const B = S.boss;
        if (B && !B.dead && s.life > 0 && Math.abs(B.z - s.z) < 1.3 && Math.abs(B.x - s.x) < 1.3) {
          B.hp--; B.hit = .1; s.life = 0;
          burst(s.x, s.y, s.z, shotColor, 6, 3);
          if (B.hp <= 0) { B.dead = true; B.deadT = 0; S.totalMerit += 300; sfx('explosion', true); shake(14); S.flash = 1; }
        }
      }
      for (let i = shots.length - 1; i >= 0; i--) if (shots[i].life <= 0) shots.splice(i, 1);

      // circolari a terra e ricorsi al TAR
      for (const p of papers) {
        p.x += p.vx * sdt; p.z += p.vz * sdt; p.rot += sdt * (p.boss ? 8 : 0);
        if (!p.dead && Math.abs(p.z - P.z) < .7 && Math.abs(p.x - P.x) < .7 && P.y < p.h) {
          p.dead = true;
          hurt(p.boss ? 14 : 8, p.boss ? 'RICORSO AL TAR!' : 'CIRCOLARE N. ' + Math.floor(rand(1000, 9999)) + '!');
          burst(p.x, .5, p.z, '#f6efe2', 12, 3, false);
        }
      }
      for (let i = papers.length - 1; i >= 0; i--) if (papers[i].dead || papers[i].x < P.x - 14) papers.splice(i, 1);

      // pickup
      for (const k of pickups) {
        k.t += dt;
        if (!k.taken && Math.abs(k.z - P.z) < .8 && Math.abs(k.x - P.x) < .9) {
          k.taken = true;
          if (k.type === 'merito') { S.attestati++; S.merit += 25; S.totalMerit += 25; float(k.x, 2.4, k.z, 'ATTESTATO DI MERITO +25', '#ffc84b', 9); }
          else if (k.type === 'caffe') { P.coffee = 5; P.hp = Math.min(100, P.hp + 10); float(k.x, 2.4, k.z, 'CAFFÈ DOPPIO: SCATTO!', '#ffc84b', 9); }
          else { P.shield = 6; float(k.x, 2.4, k.z, 'TUTELA SINDACALE (6 s)', '#9fd7ff', 9); }
          burst(k.x, 1, k.z, '#ffc84b', 12, 3);
          sfx('pickup', 'power');
        }
      }
      for (let i = pickups.length - 1; i >= 0; i--) if (pickups[i].taken || pickups[i].x < P.x - 14) pickups.splice(i, 1);

      // boss: IL DECANO, mira il protagonista
      const B = S.boss;
      if (B) {
        B.t += sdt; B.hit = Math.max(0, B.hit - dt);
        if (B.dead) {
          B.deadT += dt;
          if (Math.random() < dt * 20) burst(B.x + rand(-1, 1), rand(.5, 3.5), B.z, choose(['#ffc84b', '#ff5b9d', '#fff8e7']), 8, 5);
          if (B.deadT > 2.2) finish(true);
        } else {
          const rage = B.hp < B.max / 2;
          B.laneT -= sdt; B.throwT -= sdt; B.summonT -= sdt;
          if (B.laneT <= 0) { B.tz = laneZ(); B.laneT = rage ? 1.8 : 2.8; }
          B.z = lerp(B.z, B.tz, Math.min(1, sdt * 3));
          if (B.throwT <= 0) {
            const n = rage ? 3 : 1;
            for (let i = 0; i < n; i++) {
              const aim = P.z + (i - (n - 1) / 2) * 1.4;
              const vx = rage ? -11 : -8.5;
              const tt = (B.x - 1.2 - P.x) / -vx;
              spawnPaper(B.x - 1.2, B.z, vx, true, (aim - B.z) / Math.max(.4, tt));
            }
            B.throwT = rage ? .95 : 1.5;
            float(B.x, 4.4, B.z, choose(['RICORSO AL TAR!', 'DIRITTO ACQUISITO!', 'ISTANZA IN AUTOTUTELA!', 'NOTA SINDACALE!']), '#ff5b9d', 9, .9);
          }
          if (B.summonT <= 0) { spawnOvertaker(); B.summonT = rage ? 4 : 6; }
        }
      }
      stepParticles(dt);
      if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 24);
      if (S.flash > 0) S.flash = Math.max(0, S.flash - dt * 1.6);
    }

    function stepParticles(dt) {
      for (const p of parts) {
        p.life -= dt;
        if (p.ring) { p.r += dt * 26; continue; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy -= 9 * dt;
      }
      for (let i = parts.length - 1; i >= 0; i--) if (parts[i].life <= 0) parts.splice(i, 1);
      for (const f of floats) { f.life -= dt; f.y += dt * .7; }
      for (let i = floats.length - 1; i >= 0; i--) if (floats[i].life <= 0) floats.splice(i, 1);
    }

    /* ---------------------------------------------------------- rendering 3D */
    function cam() {
      const sx = S.shake ? rand(-S.shake, S.shake) * .02 : 0, sy = S.shake ? rand(-S.shake, S.shake) * .015 : 0;
      const run = { eye: [P.x - 5.4 + sx, 2.55 + P.y * .35 + sy, P.z * .55], target: [P.x + 6, 1.3 + P.y * .2, P.z * .25], up: [0, 1, -P.vz * .012] };
      if (S.phase === 'intro') {
        // carrellata dal fondo del corridoio fino alle spalle del protagonista
        const k = Math.min(1, S.introT / 3.2);
        const e = 1 - Math.pow(1 - k, 3);
        return {
          eye: [lerp(P.x + 16, run.eye[0], e), lerp(4.1, run.eye[1], e), lerp(2.6, run.eye[2], e)],
          target: [lerp(P.x, run.target[0], e), lerp(1.4, run.target[1], e), lerp(0, run.target[2], e)], up: [0, 1, 0]
        };
      }
      if (S.phase === 'verdict') {
        // la camera passa davanti al protagonista e lo guarda mentre la commissione decide
        const k = Math.min(1, (VERDICT_T - S.verdictT) / VERDICT_T);
        const side = P.z > 0 ? -1 : 1;
        return { eye: [P.x + 5.6 - k * .8, 2 + k * .4, clamp(P.z + side * (1.4 + k * 1.2), -WALL + .6, WALL - .6)], target: [P.x, .95, P.z], up: [0, 1, 0] };
      }
      if (S.boss) return { eye: [P.x - 5.6 + sx, 3.1 + sy, P.z * .5], target: [ARENA_X + 7, 1.8, P.z * .2], up: [0, 1, -P.vz * .01] };
      return run;
    }

    function lights() {
      const L = [];
      const base = Math.floor((P.x - 2) / (SEG * 2));
      for (let k = 0; L.length < 6 && k < 8; k++) {
        const x = (base + k) * SEG * 2 + SEG;
        const flick = ((base + k) * 7 + Math.floor(S.t * 9)) % 31 === 0 ? .25 : 1;
        if (x < ARENA_X - 10) L.push({ p: [x, CEIL - .4, 0], color: '#e2eeff', intensity: 1.25 * flick, radius: 10 });
      }
      // portale della commissione più vicino: luce dorata (verde/rossa dopo il verdetto)
      const g = S.gate;
      const gx = GATE_EVERY * (g + (S.phase === 'verdict' ? 0 : 1));
      if (Math.abs(gx - P.x) < 26 && g <= FASCE.length) {
        const done = S.phase === 'verdict' && S.verdict;
        L.push({ p: [gx, 3.4, 0], color: done ? (S.verdict.ok ? '#51c7a9' : '#ef367f') : '#ffc84b', intensity: 1.6, radius: 10 });
      }
      if (S.boss || P.x > ARENA_X - 26) {
        L.push({ p: [ARENA_X + 6, 5.5, 0], color: '#ff6aa0', intensity: .9, radius: 9 });
        L.push({ p: [ARENA_X - 2, 4.5, 0], color: '#ffd9a0', intensity: .9, radius: 12 });
      }
      if (P.shoot > 0) L.push({ p: [P.x + 1, P.y + 1.2, P.z], color: shotColor, intensity: .9, radius: 3.5 });
      return L.slice(0, 8);
    }

    function drawWall(x, side) {
      // side = -1 parete sinistra (z = -WALL), +1 destra
      const z = side * WALL, face = side < 0 ? 0 : Math.PI;
      R.box([x, .7, z + side * .05], [SEG, 1.4, .1], '#ffffff', { tex: T.wood, tile: [2, 1] });
      R.box([x, 1.43, z - side * .02], [SEG, .08, .14], '#3e2a1c');
      R.box([x, 3.1, z + side * .05], [SEG, 3.3, .1], '#ffffff', { tex: T.plaster, tile: [2, 1.6] });
      return { z: z - side * .07, face };
    }

    function drawCorridor(x0, x1) {
      for (let k = Math.floor(x0 / SEG); k <= Math.floor(x1 / SEG); k++) {
        const x = k * SEG + SEG / 2;
        if (x > ARENA_X - 10) break;
        // pavimento lucido: piastrelle + riflessi delle luci del soffitto
        R.box([x, -.06, 0], [SEG, .12, WALL * 2], '#ffffff', { tex: T.floor, tile: [2, 4.4] });
        if (k % 2 === 0) R.quad(T.glow, [x + SEG / 2, .02, 0], 3.4, 5.4, { rotX: -Math.PI / 2, color: '#cfe3ff', additive: true, alpha: .2 });
        R.box([x, CEIL + .06, 0], [SEG, .12, WALL * 2], '#ffffff', { tex: T.ceil, tile: [2, 4.4] });
        const L = drawWall(x, -1), Rt = drawWall(x, 1);
        // neon a soffitto con fascio di luce
        if (k % 2 === 0) {
          const flick = (k * 7 + Math.floor(S.t * 9)) % 31 === 0 ? .2 : 1.6;
          R.box([x + SEG / 2, CEIL - .05, 0], [2.6, .08, .4], '#eef6ff', { emissive: flick, lit: false });
          R.quad(T.beam, [x + SEG / 2, CEIL / 2, 0], 2.4, CEIL, { rotY: -Math.PI / 2, color: '#cfe3ff', additive: true, alpha: .05 });
        }
        // arredo delle pareti, alternato
        const v = ((k % 6) + 6) % 6;
        const wall = k % 2 ? L : Rt;
        const side = k % 2 ? -1 : 1;
        if (v === 0 || v === 3) {
          // porta d'ufficio con targa
          R.quad(T.door, [x, 1.25, wall.z], 1.4, 2.5, { rotY: wall.face, lit: true });
          R.quad(offices[((k / 3 | 0) % offices.length + offices.length) % offices.length], [x, 2.85, wall.z - side * .01], 1.9, .45, { rotY: wall.face, lit: true });
        } else if (v === 1) {
          R.quad(T.blinds, [x, 2.45, wall.z], 2.4, 1.5, { rotY: wall.face, emissive: .35 });
        } else if (v === 2) {
          R.quad(T.board, [x, 2.2, wall.z], 1.8, 1.2, { rotY: wall.face, lit: true });
        } else if (v === 4) {
          const pi = ((k % posters.length) + posters.length) % posters.length;
          R.quad(posters[pi], [x, 2.5, wall.z], 2.6, .65, { rotY: wall.face, rotZ: (k % 5 - 2) * .02, lit: true });
        }
        // arredi del gioco contro le pareti (cartonati illuminati)
        const prop = PROPS[((k % PROPS.length) + PROPS.length) % PROPS.length];
        const img = Art.props && Art.props[prop.key];
        if (img && v !== 0 && v !== 3) {
          const pz = -side * (WALL - .6);
          R.shadow([x + .8, 0, pz], prop.w * .55, .4);
          R.billboard(img, [x + .8, 0, pz], prop.w, prop.h, { alphaCut: .5, lit: true });
        }
        // pilastri
        if (k % 4 === 0) for (const s of [-1, 1]) R.box([x - SEG / 2, CEIL / 2, s * (WALL - .25)], [.5, CEIL, .5], '#7d846f', { tex: T.plaster, tile: [1, 2] });
      }
      // portali delle commissioni: portoni dorati da attraversare
      for (let g = 0; g < FASCE.length; g++) {
        const gx = GATE_EVERY * (g + 1);
        if (gx < x0 - 4 || gx > x1 + 4) continue;
        const done = g < S.gate;
        const col = done ? (S.fasce.includes(FASCE[g]) ? '#51c7a9' : '#ef367f') : '#ffc84b';
        for (const s of [-1, 1]) R.box([gx, CEIL / 2, s * (WALL - .4)], [.6, CEIL, .8], '#2b2233');
        R.box([gx, CEIL - .5, 0], [.6, .9, WALL * 2], '#2b2233');
        R.box([gx - .32, CEIL - .5, 0], [.06, .5, WALL * 1.6], col, { emissive: 1.2, lit: false });
        R.quad(gateLabels[g], [gx - .4, CEIL - .5, 0], 5.6, .75, { rotY: -Math.PI / 2 });
        if (!done) {
          R.quad(null, [gx, CEIL / 2 - .4, 0], WALL * 1.7, CEIL - 1, { rotY: -Math.PI / 2, color: '#ffc84b', additive: true, alpha: .1 + .05 * Math.sin(S.t * 6) });
          for (let i = 0; i < 5; i++) R.quad(null, [gx, .3 + ((S.t * 1.4 + i * .2) % 1) * 3.2, -3 + i * 1.5], .06, .5, { rotY: -Math.PI / 2, color: '#ffe7a0', additive: true, alpha: .4 });
        }
      }
      // sala del Decano
      if (x1 > ARENA_X - 12) {
        const ax = ARENA_X;
        R.box([ax, -.05, 0], [24, .1, 14], '#ffffff', { tex: T.floor, tile: [6, 3.5] });
        R.box([ax + 1, .005, 0], [20, .02, 3], '#ffffff', { tex: T.carpet, tile: [10, 1.5] });
        for (const s of [-1, 1]) {
          R.box([ax, 3, s * 7], [24, 6, .2], '#ffffff', { tex: T.wood, tile: [6, 1.5] });
          for (let i = 0; i < 4; i++) R.quad(T.blinds, [ax - 6 + i * 5, 3.2, s * 6.88], 2.4, 2.2, { rotY: s < 0 ? 0 : Math.PI, emissive: .25 });
        }
        R.box([ax + 12, 3, 0], [.2, 6, 14], '#3a1020');
        R.box([ax, 6.05, 0], [24, .1, 14], '#2a1e30');
        // pedana e ritratti dei decani precedenti
        R.box([ax + 9, .25, 0], [4, .5, 6], '#5a1a34');
        for (let i = 0; i < 3; i++) R.box([ax + 11.85, 3.6, -3 + i * 3], [.06, 1.6, 1.2], '#c8962e', { emissive: .15 });
      }
    }

    function spriteBoomer(b) {
      // chi viene di fronte: vista frontale (tre tipi di colleghi), se le immagini sono pronte
      if (b.kind === 'walk' && b.variant != null && stripReady(seniors[b.variant])) {
        const fr = seniors[b.variant];
        return b.ko ? fr[0] : fr[Math.floor(b.anim * 6) % 4];
      }
      if (!bf.length) return null;
      if (b.ko || b.flash > 0) return bf[Math.min(5, bf.length - 1)];
      return bf[Math.floor(b.anim * 7) % Math.min(4, bf.length)];
    }

    function render() {
      const c = cam();
      R.begin({
        eye: c.eye, target: c.target, up: c.up, fov: 1.08, fogColor: '#2c2438', fogNear: 18, fogFar: 54,
        sky: '#f0eaf8', ground: '#8a7e98', sun: { dir: [.2, 1, .3], color: '#ffe9cc', intensity: .55 },
        lights: lights(),
        post: { bloom: .75, threshold: .78, vignette: .38, saturation: 1.12, contrast: 1.04, aberration: .7, grain: .03, tint: '#fff4ea' }
      });
      drawCorridor(P.x - 8, P.x + 42);
      // pulviscolo nei fasci di luce
      for (const d of dust) {
        const dx = ((d.x - P.x) % 40 + 40) % 40;
        R.billboard(T.glow, [P.x + dx - 4, d.y + Math.sin(S.t * .7 + d.ph) * .2, d.z], d.s * 3, d.s * 3, { color: '#fff3d6', additive: true, alpha: .35 });
      }
      // pickup
      for (const k of pickups) {
        const bob = Math.sin(k.t * 4) * .15;
        const tex = k.type === 'merito' ? starTex : k.type === 'caffe' ? cupTex : shieldTex;
        R.shadow([k.x, 0, k.z], .35, .35);
        R.billboard(T.glow, [k.x, .2 + bob, k.z], 1.6, 1.6, { color: k.type === 'sindacato' ? '#9fd7ff' : '#ffc84b', additive: true, alpha: .45 });
        R.billboard(tex, [k.x, .6 + bob, k.z], .8, .8, { alphaCut: .3 });
      }
      // circolari e ricorsi
      for (const p of papers) {
        R.shadow([p.x, 0, p.z], .55, .35);
        if (p.boss) {
          R.quad(paperTex, [p.x, p.y, p.z], 1, .7, { rotZ: p.rot, rotY: -Math.PI / 2 + .3, lit: true });
          R.billboard(T.glow, [p.x, p.y - .35, p.z], 1.1, .7, { color: '#ff5b9d', additive: true, alpha: .35 });
        } else { for (let i = 0; i < 4; i++) R.box([p.x, .12 + i * .2, p.z], [.9, .18, .7], i % 2 ? '#f6efe2' : '#e9dfc9', { rotY: i * .1 }); }
      }
      // colleghi anziani (cartonati illuminati)
      for (const b of boomers) {
        const fr = spriteBoomer(b);
        if (!fr) continue;
        const front = b.kind === 'walk' && b.variant != null && stripReady(seniors[b.variant]);
        // fotogrammi frontali 96×96 con i piedi a y = 88; quelli laterali 84×90 coi piedi in fondo
        const hgt = front ? 2.55 : 2.35, wdt = front ? hgt : hgt * 84 / 88;
        R.shadow([b.x, 0, b.z], .6, .45);
        R.billboard(fr, [b.x, (b.y || 0) - (front ? .23 : .1), b.z], wdt, hgt, { flipX: !front && b.dir < 0, rotZ: b.rot || 0, lit: true, tint: b.flash > 0 ? '#ff9090' : (b.kind === 'over' ? '#fff1dc' : null) });
        if (b.flash > 0) b.flash -= 1 / 60;
        if (b.kind === 'over' && !b.passed && !b.ko) R.quad(T.glow, [b.x, .03, b.z], 2.2, 1, { rotX: -Math.PI / 2, color: '#ef367f', additive: true, alpha: .7 });
      }
      // boss: il Decano sulla poltrona girevole, sotto l'occhio di bue
      const B = S.boss;
      if (B) {
        const own = ready(decano.idle) && ready(decano.hit);
        const fr = own ? (B.hit > 0 || B.dead ? decano.hit : decano.idle)
          : bf.length ? bf[B.dead ? Math.min(5, bf.length - 1) : Math.floor(B.t * 4) % Math.min(4, bf.length)] : null;
        const sink = B.dead ? Math.min(3, B.deadT * 1.5) : 0;
        R.shadow([B.x, .5, B.z], 1.7, .55);
        // poltrona girevole: oscilla sul perno, e all'archiviazione gira su se stessa sprofondando
        const sway = B.dead ? B.deadT * 6 : Math.sin(B.t * 1.6) * .07 + (B.hit > 0 ? (Math.random() - .5) * .2 : 0);
        if (fr) R.billboard(fr, [B.x, .5 - sink, B.z], own ? 3.7 : 4.2, own ? 4.2 : 4.4, { flipX: !own, lit: true, tint: B.hit > 0 ? '#ffb0b0' : '#c9bdb6', rotZ: sway });
        R.quad(decanoLabel, [B.x - 1, 5.2 - sink, B.z], 4.4, .62, { rotY: -Math.PI / 2 });
        R.quad(T.beam, [B.x, 3, B.z], 3.4, 6, { rotY: -Math.PI / 2, color: '#ff9cc0', additive: true, alpha: .16 });
        R.quad(T.glow, [B.x, .53, B.z], 4.4, 4.4, { rotX: -Math.PI / 2, color: '#ff5b9d', additive: true, alpha: .25 + .1 * Math.sin(B.t * 5) });
      }
      // coro dei colleghi anziani durante il verdetto
      const C = S.phase === 'verdict' && S.chorus;
      if (C) {
        for (const m of C.seat) {
          const speaking = m.type === C.speaker;
          const step = speaking ? Math.min(1, Math.max(0, (C.t - 1.2) * 2.5)) : 0;
          const x = P.x + m.dx + step * 1.6, z = clamp(P.z + m.dz, -HALF, HALF);
          const frames = seniors[m.type];
          const fr = stripReady(frames) ? frames[C.ok ? 0 : Math.floor(C.t * 8 + m.ph) % 4] : (bf.length ? bf[0] : null);
          if (!fr) continue;
          const hop = C.ok ? 0 : Math.abs(Math.sin(C.t * 6 + m.ph)) * .45;
          const slump = C.ok ? Math.min(.35, C.t * .2) * (m.type % 2 ? 1 : -1) : 0;
          R.shadow([x, 0, z], .55, .45);
          if (speaking && step > 0) {
            R.quad(T.glow, [x, .03, z], 2.4, 2.4, { rotX: -Math.PI / 2, color: '#ffe7a0', additive: true, alpha: .35 * step });
            R.quad(T.beam, [x - .9, 2.6, z], 2.2, 5.2, { rotY: Math.PI / 2, color: '#ffe7a0', additive: true, alpha: .05 * step });
          }
          R.billboard(fr, [x, hop - .23, z], 2.55, 2.55, { lit: true, rotZ: slump, tint: C.ok && !speaking ? '#b8b0c0' : null });
        }
      }
      // protagonista
      let fr = null;
      if (stripReady(backRun) && S.phase !== 'verdict') {
        // di spalle mentre corre nel corridoio
        fr = P.y > .05 ? backRun[1] : backRun[Math.floor(S.t * 11) % 4];
      } else if (pf.run) {
        if (P.y > .05) fr = pf.jump ? pf.jump[P.vy > 0 ? 0 : 1] : pf.run[0];
        else if (P.shoot > 0 && pf.shoot) fr = pf.shoot;
        else fr = pf.run[Math.floor(S.t * 12) % pf.run.length];
      }
      R.shadow([P.x, 0, P.z], .55 - Math.min(.25, P.y * .08), .5);
      if (fr && !(P.inv > 0 && Math.floor(S.t * 20) % 2)) R.billboard(fr, [P.x, P.y - .24, P.z], 2.3, 2.3, { lit: true, rotZ: -P.lean * .08 });
      if (P.shield > 0) R.billboard(T.glow, [P.x, P.y + .1, P.z], 2.6, 2.8, { color: '#9fd7ff', additive: true, alpha: .35 + .1 * Math.sin(S.t * 8) });
      if (P.coffee > 0) for (let i = 0; i < 3; i++) R.billboard(null, [P.x - .6 - i * .45, P.y + .9, P.z], .5 - i * .1, .08, { color: '#ffc84b', additive: true, alpha: .5 - i * .12 });
      // colpi: scia luminosa in profondità
      for (const s of shots) {
        R.billboard(T.glow, [s.x, s.y - .25, s.z], .6, .5, { color: shotColor, additive: true, alpha: .95 });
        R.quad(null, [s.x - .5, s.y, s.z], 1, .06, { rotY: 0, color: shotColor, additive: true, alpha: .6 });
        R.quad(null, [s.x - .5, s.y, s.z], 1, .06, { rotX: Math.PI / 2, color: shotColor, additive: true, alpha: .6 });
      }
      // particelle e onde d'urto
      for (const p of parts) {
        if (p.ring) {
          const a = Math.max(0, p.life / p.max);
          R.quad(T.glow, [p.x, p.y, p.z], p.r, p.r, { rotX: -Math.PI / 2, color: '#9fd7ff', additive: true, alpha: a * .8 });
          continue;
        }
        R.billboard(p.additive ? T.glow : null, [p.x, p.y, p.z], p.size * (p.additive ? 2.2 : 1), p.size * (p.additive ? 2.2 : 1), { color: p.color, additive: p.additive, alpha: Math.min(1, p.life * 2) });
      }
      // titolo 3D d'apertura, rivolto alla camera in fondo al corridoio
      if (S.phase === 'intro') {
        const k = Math.min(1, S.introT / 1.6);
        R.quad(title, [P.x + 9, 3.1 + (1 - k) * 2, 0], 8.6, 1.15, { rotY: -Math.PI / 2 + (1 - k) * 1.1 + Math.sin(S.t * 2) * .06, rotX: -.06 });
        R.quad(subtitle, [P.x + 9, 2.05 + (1 - k) * 2, 0], 4.8, .58, { rotY: -Math.PI / 2 + (1 - k) * 1.1 });
      }
      R.end();
    }

    /* ---------------------------------------------------------- HUD 2D */
    function txt(s, x, y, size, color, align = 'left') {
      h.font = size + 'px "Press Start 2P", monospace';
      h.textAlign = align; h.textBaseline = 'top';
      h.fillStyle = 'rgba(0,0,0,.65)'; h.fillText(s, x + 1, y + 1);
      h.fillStyle = color; h.fillText(s, x, y);
    }
    function panel(x, y, w, hh, border) {
      h.fillStyle = 'rgba(6,8,16,.82)'; h.fillRect(x, y, w, hh);
      h.strokeStyle = border; h.lineWidth = 1; h.strokeRect(x + .5, y + .5, w - 1, hh - 1);
    }
    function bar(x, y, w, v, color) {
      h.fillStyle = 'rgba(255,248,231,.15)'; h.fillRect(x, y, w, 5);
      h.fillStyle = color; h.fillRect(x, y, w * clamp(v, 0, 1), 5);
    }
    // specchietto retrovisore: chi sta arrivando da dietro e su quale traiettoria
    function mirror() {
      const mx = 250, my = 48, mw = 140, mh = 30;
      h.fillStyle = 'rgba(10,14,24,.86)'; h.fillRect(mx, my, mw, mh);
      h.strokeStyle = '#9aa3b5'; h.lineWidth = 2; h.strokeRect(mx - 1, my - 1, mw + 2, mh + 2);
      h.fillStyle = 'rgba(160,190,230,.12)'; h.fillRect(mx + 4, my + 3, mw - 8, 6);
      const toX = (z) => mx + mw / 2 - (z / HALF) * (mw / 2 - 8);   // specchio: destra e sinistra invertite
      h.fillStyle = 'rgba(255,200,75,.9)'; h.fillRect(toX(P.z) - 2, my + mh - 6, 4, 4);
      let threat = false;
      for (const w of S.warn) {
        h.fillStyle = Math.floor(S.t * 10) % 2 ? '#ef367f' : '#fff8e7';
        h.fillRect(toX(w.z) - 3, my + 4, 6, 5);
        threat = true;
      }
      for (const b of boomers) {
        if (b.kind !== 'over' || b.passed || b.ko || b.x > P.x) continue;
        const d = clamp((P.x - b.x) / 10, 0, 1);
        h.fillStyle = '#ef367f';
        h.fillRect(toX(b.z) - 3, my + 4 + (1 - d) * (mh - 12), 6, 6);
        threat = true;
      }
      txt('SPECCHIETTO', mx + mw / 2, my + mh + 4, 5, threat ? '#ef367f' : 'rgba(255,248,231,.5)', 'center');
      if (threat && Math.floor(S.t * 6) % 2) txt('SORPASSO IN ARRIVO!', 320, 300, 8, '#ef367f', 'center');
    }
    function drawHud() {
      h.clearRect(0, 0, 640, 360);
      if (S.flash > 0) { h.fillStyle = `rgba(255,248,231,${S.flash * .35})`; h.fillRect(0, 0, 640, 360); }
      if (S.phase === 'intro') {
        txt('MERITO CONTRO ANZIANITÀ', 320, 288, 9, '#fff8e7', 'center');
        txt('SINISTRA/DESTRA SPOSTATI · SU SCATTA · Z SPARA · X SALTA · C CONCORSO', 320, 306, 6, 'rgba(255,248,231,.8)', 'center');
        txt('METTITI SULLA TRAIETTORIA DI CHI TI SORPASSA PER BLOCCARLO', 320, 318, 5, 'rgba(255,200,75,.85)', 'center');
        txt('X PER INIZIARE', 320, 334, 7, Math.floor(S.t * 3) % 2 ? '#ffc84b' : '#ff5b9d', 'center');
        return;
      }
      // salute
      panel(8, 8, 196, 34, '#ff5b9d');
      if (face) h.drawImage(face, 12, 12, 26, 26);
      txt(def.name, 44, 13, 7, def.nameColor || '#ffc84b');
      bar(44, 27, 152, P.hp / 100, P.hp < 30 ? '#ef367f' : '#51c7a9');
      // fascia e commissione
      panel(212, 8, 216, 34, '#ffc84b');
      const nextF = S.gate < FASCE.length ? FASCE[S.gate] : 'F7';
      txt('PROSSIMA FASCIA ' + nextF, 320, 12, 7, '#ffc84b', 'center');
      const segStart = GATE_EVERY * S.gate;
      bar(222, 28, 196, S.phase === 'boss' || S.phase === 'toBoss' ? 1 : (P.x - segStart) / GATE_EVERY, '#ffc84b');
      // merito vs anzianità
      panel(436, 8, 196, 34, '#51c7a9');
      const scale = Math.max(200, S.merit, S.anz);
      txt('MERITO ' + Math.round(S.merit), 444, 12, 6, '#51c7a9');
      bar(530, 13, 94, S.merit / scale, '#51c7a9');
      txt('ANZIANITÀ ' + Math.round(S.anz), 444, 27, 6, '#ef367f');
      bar(530, 28, 94, S.anz / scale, '#ef367f');
      if (S.phase === 'run' || S.phase === 'boss') mirror();
      // contatori in basso
      txt('FASCE ' + S.fasce.length + '/' + (FASCE.length + 1) + '   COLLEGHI FERMATI ' + S.ko + '   CONCORSI ' + P.concorsi + '   SORPASSI ' + S.sorpassi, 320, 344, 6, 'rgba(255,248,231,.78)', 'center');
      if (S.combo >= 2) txt('COMBO ×' + S.combo, 632, 52, 8, '#ff5b9d', 'right');
      // testi fluttuanti
      for (const f of floats) {
        const pr = R.project([f.x, f.y, f.z]);
        if (!pr) continue;
        h.globalAlpha = Math.min(1, f.life / f.max * 2);
        txt(f.s, pr.x * 640 / 960, pr.y * 360 / 540, f.size === 9 ? 7 : f.size === 12 ? 9 : f.size >= 13 ? 10 : 6, f.color, 'center');
        h.globalAlpha = 1;
      }
      // il collega del coro che parla durante il verdetto
      const Cv = S.phase === 'verdict' && S.chorus;
      if (Cv && Cv.t > 1.5) {
        const m = Cv.seat.find((q) => q.type === Cv.speaker);
        const pr = m && R.project([P.x + m.dx + 1.6, 3, clamp(P.z + m.dz, -HALF, HALF)]);
        if (pr) {
          h.font = '7px "Press Start 2P", monospace';
          const words = Cv.line.split(' '), rows = [];
          let cur = '';
          for (const w of words) { const t = cur ? cur + ' ' + w : w; if (h.measureText(t).width > 230) { rows.push(cur); cur = w; } else cur = t; }
          rows.push(cur);
          const bw = Math.max(...rows.map((r) => h.measureText(r).width)) + 14, bh = rows.length * 11 + 8;
          const bx = clamp(pr.x * 640 / 960 - bw / 2, 8, 632 - bw), by = clamp(pr.y * 360 / 540 - bh - 6, 50, 200);
          h.fillStyle = 'rgba(255,248,231,.96)'; h.fillRect(bx, by, bw, bh);
          h.fillStyle = '#ef367f'; h.fillRect(bx, by, 3, bh);
          h.fillStyle = '#1b1222'; h.textAlign = 'left'; h.textBaseline = 'top';
          rows.forEach((r, i) => h.fillText(r, bx + 8, by + 5 + i * 11));
        }
      }
      // battute dei colleghi
      for (const b of boomers) {
        if (!b.line || b.ko || b.lineT > 0 || b.lineT < -2.2 || b.x < P.x + 1) continue;
        const pr = R.project([b.x, 2.7, b.z]);
        if (!pr) continue;
        const x = pr.x * 640 / 960, y = pr.y * 360 / 540;
        h.font = '6px "Press Start 2P", monospace';
        const w = h.measureText(b.line).width + 10;
        h.fillStyle = 'rgba(255,248,231,.94)'; h.fillRect(x - w / 2, y - 14, w, 13);
        h.fillStyle = '#1b1222'; h.textAlign = 'center'; h.textBaseline = 'top'; h.fillText(b.line, x, y - 10);
      }
      // boss
      if (S.boss && !S.boss.dead) {
        panel(170, 86, 300, 20, '#ff5b9d');
        txt('IL DECANO', 178, 91, 6, '#ff5b9d');
        bar(258, 93, 204, S.boss.hp / S.boss.max, '#ff5b9d');
      }
      // verdetto della commissione
      if (S.phase === 'verdict' && S.verdict) {
        const v = S.verdict;
        const k = Math.min(1, (VERDICT_T - S.verdictT) * 3);
        h.save();
        h.translate(320, 278);
        h.scale(k, k);
        panel(-230, -48, 460, 96, v.ok ? '#51c7a9' : '#ef367f');
        txt('COMMISSIONE PROGRESSIONI', 0, -40, 7, '#ffc84b', 'center');
        txt(v.title, 0, -24, 10, v.ok ? '#51c7a9' : '#ef367f', 'center');
        txt('MERITO ' + Math.round(v.merit) + '  ·  ANZIANITÀ ' + Math.round(v.anz), 0, -4, 7, '#fff8e7', 'center');
        txt(v.sub, 0, 16, 6, 'rgba(255,248,231,.85)', 'center');
        if (VERDICT_T - S.verdictT > 1.4) txt('X PER PROSEGUIRE', 0, 33, 5, 'rgba(255,200,75,.8)', 'center');
        h.restore();
      }
      if (S.paused) {
        h.fillStyle = 'rgba(4,6,12,.6)'; h.fillRect(0, 0, 640, 360);
        txt('PAUSA · IN ATTESA DI GRADUATORIA', 320, 160, 9, '#ffc84b', 'center');
        txt('P RIPRENDI · ESC TORNA AL MENU', 320, 184, 7, '#fff8e7', 'center');
      }
      // risultati
      if (S.phase === 'end' && S.end) {
        const e = S.end;
        h.fillStyle = 'rgba(4,6,12,.72)'; h.fillRect(0, 0, 640, 360);
        txt(e.won ? 'FASCIA F7 RAGGIUNTA!' : 'COLLOCATO A RIPOSO ANTICIPATO', 320, 92, 12, e.won ? '#51c7a9' : '#ef367f', 'center');
        txt(e.won ? 'Il Decano va in pensione. Resta come consulente esterno.' : 'Ah no, quello toccava a loro. Riprova.', 320, 118, 7, '#fff8e7', 'center');
        txt('FASCE OTTENUTE  ' + e.fasce + ' / ' + (FASCE.length + (e.won ? 1 : 0)), 320, 150, 8, '#ffc84b', 'center');
        txt('COLLEGHI FERMATI  ' + e.ko, 320, 168, 8, '#ffc84b', 'center');
        txt('PUNTI  ' + e.score + '   RECORD  ' + e.best, 320, 186, 8, '#ffc84b', 'center');
        if (S.endT > 1.2) txt('X O Z PER TORNARE AL MENU', 320, 226, 7, Math.floor(S.t * 3) % 2 ? '#ff5b9d' : '#fff8e7', 'center');
      }
    }

    /* ---------------------------------------------------------- loop e tasti */
    function frame(now) {
      if (stopped) return;
      const dt = Math.min(.033, Math.max(0, (now - (last || now)) / 1000));
      last = now;
      if (!S.paused) update(dt);
      if (stopped) return;
      render();
      drawHud();
      raf = requestAnimationFrame(frame);
    }
    function onKey(e) {
      // schermata finale: qualsiasi tasto di conferma chiude (anche un tocco brevissimo)
      if (S.phase === 'end' && S.endT > 1.2 && ['Enter', 'Space', 'KeyZ', 'KeyX', 'KeyJ', 'KeyK'].includes(e.code)) {
        e.preventDefault(); cleanup(); onEnd(S.end); return;
      }
      if (e.code === 'Escape') { e.preventDefault(); if (S.paused || S.phase === 'end') { cleanup(); onEnd(S.end || { quit: true, score: 0 }); } else S.paused = true; }
      else if (e.code === 'KeyP' && S.phase !== 'end') { e.preventDefault(); S.paused = !S.paused; }
    }
    function cleanup() {
      if (stopped) return;
      stopped = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey, true);
      try { R.destroy(); } catch (e) { /* contesto già perso */ }
      hud.remove();
    }
    window.addEventListener('keydown', onKey, true);
    raf = requestAnimationFrame(frame);

    return {
      stop: cleanup,
      togglePause() { if (S.phase !== 'end') S.paused = !S.paused; },
      // introspezione per i test
      debug: { state: S, player: P, boomers, papers, pickups, shots, R, finish, verdict, startBoss, HALF, ARENA_X }
    };
  }

  DR.minigames.register({ id: 'boomerocrazia', title: 'BOOMEROCRAZIA', subtitle: 'I PASSAGGI DI FASCIA', start });
})();
