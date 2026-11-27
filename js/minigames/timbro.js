/* DOGANA RUSH — TIMBRO PERFETTO (minigioco 3D a tempo, v3).

   Ufficio 3D con scrivania vista dall'alto (lampada, finestra, nastro in gomma): le pratiche scorrono su un nastro sotto il
   timbro. Sparo o Salto timbra: PERFETTO al centro, BUONO vicino, A VUOTO
   se non c'è niente. Le trappole (menù della pizzeria, selfie, ricorso già
   respinto…) NON vanno timbrate. Pratica vera lasciata passare o trappola
   timbrata = richiamo disciplinare; al terzo, fine. Il nastro accelera.
   Durata 60 s. Esc/P pausa. Stesso contratto di DR.minigames. */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const STAMP_X = 0;              // il timbro è al centro del nastro
  const DURATION = 60;
  /* Finale "alla Zalone": dalla metà del turno il timbro diventa a due teste, negli ultimi
     15 s a tre. Le pratiche arrivano a gruppi distanziati come le teste. */
  const HEAD_GAP = 1.7;
  const HEADS_AT = [[45, 3], [30, 2], [0, 1]];          // [secondi dall'inizio, teste]
  const headOffsets = (n) => n === 3 ? [-HEAD_GAP, 0, HEAD_GAP] : n === 2 ? [-HEAD_GAP / 2, HEAD_GAP / 2] : [0];
  const REAL = [
    ['ISTANZA DI RIMBORSO', '#3a6fd8'], ['DICHIARAZIONE DOGANALE', '#1f7a5c'], ['MODULO F24', '#7a1238'],
    ['RICHIESTA FERIE', '#b5651d'], ['VERBALE DI CONSTATAZIONE', '#3a1020'], ['CERTIFICATO DI ORIGINE', '#51468f'],
    ['DOMANDA DI PROGRESSIONE', '#7a4f00'], ['NOTA PROTOCOLLO 4312', '#2a6db5']
  ];
  const TRAPS = [
    ['MENÙ PIZZERIA DA MIMMO', '#e2263f', 'Quello era il pranzo!'], ['SELFIE AL MARE', '#ff5b9d', 'Hai timbrato le ferie di qualcuno.'],
    ['RICORSO GIÀ RESPINTO', '#555a66', 'Respinto due volte. Complimenti.'], ['SCHEDINA DEL TOTOCALCIO', '#1f9e4a', 'Ora è un atto ufficiale.'],
    ['CIRCOLARE DEL 1987', '#9a8c6a', 'Era abrogata dal 1988.']
  ];
  const rand = (a, b) => a + Math.random() * (b - a);
  const choose = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function docCanvas(title, color, trap) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 160;
    const g = c.getContext('2d');
    g.fillStyle = '#1b1222'; g.fillRect(0, 0, 128, 160);
    g.fillStyle = trap ? '#fff1dc' : '#f6efe2'; g.fillRect(3, 3, 122, 154);
    g.fillStyle = color; g.fillRect(3, 3, 122, 24);
    g.fillStyle = '#fff8e7'; g.font = 'bold 9px monospace'; g.textAlign = 'center';
    const words = title.split(' ');
    let line = '', y = 13, rows = [];
    for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > 112) { rows.push(line); line = w; } else line = t; }
    rows.push(line);
    if (rows.length > 1) y = 10;
    rows.slice(0, 2).forEach((r, i) => g.fillText(r, 64, y + i * 10 + 3));
    g.fillStyle = '#9aa3b5';
    for (let i = 0; i < 9; i++) g.fillRect(12, 38 + i * 11, 70 + ((i * 37) % 34), 3);
    if (trap) { g.fillStyle = color; g.globalAlpha = .4; g.beginPath(); g.arc(92, 118, 18, 0, TAU); g.fill(); g.globalAlpha = 1; }
    else { g.strokeStyle = '#9aa3b5'; g.strokeRect(78, 104, 38, 38); g.fillStyle = '#9aa3b5'; g.font = '7px monospace'; g.fillText('TIMBRO', 97, 150); }
    return c;
  }
  function stampMark(ok) {
    const c = document.createElement('canvas'); c.width = 64; c.height = 64;
    const g = c.getContext('2d');
    g.strokeStyle = ok ? '#c22947' : '#2a2a2a'; g.lineWidth = 5;
    g.beginPath(); g.arc(32, 32, 26, 0, TAU); g.stroke();
    g.fillStyle = ok ? '#c22947' : '#2a2a2a'; g.font = 'bold 11px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.save(); g.translate(32, 32); g.rotate(-.35); g.fillText(ok ? 'EVASA' : 'ABUSIVO', 0, 0); g.restore();
    return c;
  }

  function start({ character, onEnd }) {
    const stage = document.getElementById('stage') || document.body;
    const R = window.DR3D && DR3D.create(stage, { width: 960, height: 540, z: 30 });
    if (!R) { setTimeout(() => onEnd({ error: 'webgl' }), 0); return { stop() {} }; }
    const G = DR.game;
    const def = DR.characters.get(character);
    const portrait = window.Art && Art.portraitImages && Art.portraitImages[character];
    const hud = document.createElement('canvas');
    hud.width = 640; hud.height = 360; hud.className = 'dr3d-hud';
    Object.assign(hud.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', zIndex: '31', pointerEvents: 'none' });
    stage.appendChild(hud);
    const h = hud.getContext('2d');
    const marks = { ok: stampMark(true), bad: stampMark(false) };
    const titleTex = DR3D.textCanvas('TIMBRO PERFETTO', { size: 30, color: '#ffc84b', shadow: '#7a1238', pad: 10 });

    const S = { heads: 1, headFlash: 0, t: 0, phase: 'intro', spawnT: 1, speed: 2.4, docs: [], parts: [], floats: [], score: 0, combo: 0, best: 0, strikes: 0, stamped: 0, perfect: 0, stampY: 0, stampV: 0, shake: 0, paused: false, end: null, endT: 0 };
    const prev = {};
    let raf = 0, last = 0, stopped = false;
    const say = (k, t) => { try { G.sound.say(k, t, { force: true, priority: 2 }); } catch (e) { /* voce facoltativa */ } };
    const sfx = (n, ...a) => { try { if (G.sound[n]) G.sound[n](...a); } catch (e) { /* audio facoltativo */ } };
    const float = (s, color, size = 12) => S.floats.push({ s, color, size, life: 1, y: 0 });
    try { G.sound.setScene('minigame'); } catch (e) { /* musica facoltativa */ }

    function spawn() {
      // un gruppo di pratiche per ogni testa del timbro, alla stessa distanza delle teste
      for (let i = 0; i < S.heads; i++) {
        const trap = Math.random() < Math.min(.38, .18 + S.t / 200);
        const [title, color, joke] = trap ? choose(TRAPS) : choose(REAL);
        const urgent = !trap && Math.random() < .12;
        S.docs.push({ x: -7.5 - i * HEAD_GAP, trap, urgent, title, joke, tex: docCanvas(urgent ? 'URGENTE · ' + title : title, urgent ? '#e2263f' : color, trap), rot: rand(-.12, .12), stamped: null, done: false });
        if (urgent && Math.random() < .5) say('mg_timbro_urgente', 'Questa è urgente! Timbrare, timbrare!');
      }
    }
    function setHeads(n) {
      if (n === S.heads) return;
      S.heads = n;
      S.headFlash = 1.6; S.shake = .6; S.flashT = 1;
      float(n === 2 ? 'TIMBRO A DUE!' : 'TIMBRO A TRE!', n === 2 ? '#ffc84b' : '#ff5b9d', 16);
      say(n === 2 ? 'mg_timbro_due' : 'mg_timbro_tre', n === 2 ? 'Timbro a due!' : 'Timbro a tre! Siamo nella leggenda.');
      sfx('explosion', true);
    }
    function strike(why) {
      S.strikes++; S.combo = 0; S.shake = .5;
      float('RICHIAMO DISCIPLINARE ' + S.strikes + '/3 · ' + why, '#ef367f', 9);
      sfx('playerHurt');
      if (S.strikes >= 3) finish();
    }
    function stamp() {
      S.stampV = -14; // il timbro scende
      sfx('shoot', true);
      // ogni testa timbra la pratica più vicina sotto di sé
      const hits = [];
      for (const off of headOffsets(S.heads)) {
        let target = null, best = 9;
        for (const d of S.docs) { if (d.stamped || d.done || hits.some((h) => h.d === d)) continue; const dx = Math.abs(d.x - (STAMP_X + off)); if (dx < best) { best = dx; target = d; } }
        if (target && best <= .9) hits.push({ d: target, dx: best });
      }
      if (!hits.length) { float('TIMBRO A VUOTO', '#9aa3b5', 10); S.combo = 0; return; }
      S.flashT = 1;
      S.lastMark = 'ok';
      let good = 0, perfects = 0;
      for (const { d, dx } of hits) {
        if (d.trap) { d.stamped = 'bad'; S.lastMark = 'bad'; strike(d.joke); continue; }
        const perfect = dx < .28;
        d.stamped = 'ok';
        S.stamped++; S.combo++; S.best = Math.max(S.best, S.combo); good++;
        if (perfect) { S.perfect++; perfects++; }
        const pts = (perfect ? 300 : 120) * (d.urgent ? 2 : 1) * (1 + Math.floor(S.combo / 5) * .5);
        S.score += Math.round(pts);
        for (let i = 0; i < (perfect ? 26 : 12); i++) S.parts.push({ x: d.x + rand(-.3, .3), y: .12, z: rand(-.3, .3), vx: rand(-3, 3), vy: rand(2, 6), vz: rand(-3, 3), life: rand(.4, .8), c: perfect ? '#c22947' : '#ffc84b' });
      }
      if (S.lastMark === 'bad') { if (S.phase !== 'end') say('mg_timbro_trap', 'Ma che ha timbrato?'); }
      if (good) {
        const multi = good > 1 ? (good === 3 ? ' · TRIPLETTA!' : ' · DOPPIETTA!') : '';
        float((perfects === good ? 'PERFETTO!' : 'BUONO') + multi, perfects === good ? '#51c7a9' : '#ffc84b', multi ? 15 : perfects ? 14 : 11);
        if (good === S.heads && S.heads > 1) S.score += 250 * S.heads;
      }
      S.shake = perfects ? .35 + .15 * (S.heads - 1) : .15;
      if (S.combo > 0 && S.combo % 10 < good && S.combo >= 10) { float('SERIE ×' + S.combo + ' · FUNZIONARIO MODELLO', '#ff5b9d', 12); say('mg_timbro_combo', 'Serie da funzionario modello!'); }
    }
    function finish() {
      if (S.phase === 'end') return;
      const rank = S.strikes >= 3 ? 'SOSPESO DAL SERVIZIO' : S.perfect > 30 ? 'TIMBRATORE LEGGENDARIO' : S.stamped > 30 ? 'FUNZIONARIO MODELLO' : S.stamped > 15 ? 'IMPIEGATO DIGNITOSO' : 'TIROCINANTE';
      S.end = { score: S.score, stamped: S.stamped, perfect: S.perfect, best: S.best, rank, won: S.strikes < 3 };
      try {
        const rec = Number(localStorage.getItem('dogana.mg.timbro') || 0);
        if (S.score > rec) localStorage.setItem('dogana.mg.timbro', String(S.score));
        S.end.record = Math.max(rec, S.score);
      } catch (e) { S.end.record = S.score; }
      S.phase = 'end'; S.endT = 0;
      const endKey = { 'SOSPESO DAL SERVIZIO': 'sospeso', 'TIMBRATORE LEGGENDARIO': 'leggendario', 'FUNZIONARIO MODELLO': 'modello', 'IMPIEGATO DIGNITOSO': 'dignitoso', TIROCINANTE: 'tirocinante' }[rank];
      say('mg_timbro_' + endKey, S.strikes >= 3 ? 'Sospeso dal servizio. Troppi timbri abusivi.' : 'Fine turno. ' + rank.charAt(0) + rank.slice(1).toLowerCase() + '.');
    }
    function edge(n, v) { const e = v && !prev[n]; prev[n] = v; return e; }

    function update(dt) {
      const I = G.input;
      const press = edge('shoot', I.shoot) | edge('jump', I.jump || I.jumpEdge);
      I.jumpEdge = false; I.grenadeEdge = false; I.switchEdge = false;
      S.t += dt;
      if (S.phase === 'intro') { if (S.t > 2.4 || press) { S.phase = 'play'; S.t = 0; say('mg_timbro_start', 'Sportello aperto! Avanti il prossimo.'); } return; }
      for (const [at, n] of HEADS_AT) if (S.t >= at) { setHeads(n); break; }
      S.headFlash = Math.max(0, (S.headFlash || 0) - dt);
      if (S.phase === 'end') { S.endT += dt; if (S.endT > 1.2 && press) { cleanup(); onEnd(S.end); } return; }
      S.speed = 2.4 + S.t * .045;
      S.spawnT -= dt;
      if (S.spawnT <= 0) { spawn(); S.spawnT = Math.max(.55, 1.5 - S.t * .014) * rand(.8, 1.2); }
      if (press) stamp();
      for (const d of S.docs) {
        d.x += S.speed * dt;
        if (!d.done && d.x > STAMP_X + 1.1) {
          d.done = true;
          if (!d.trap && !d.stamped) strike('PRATICA INEVASA');
          else if (d.trap && !d.stamped) { S.score += 50; float('TRAPPOLA EVITATA +50', '#9fd7ff', 9); }
        }
      }
      S.docs = S.docs.filter((d) => d.x < 9);
      S.stampV += 60 * dt; S.stampY = Math.min(0, S.stampY + S.stampV * dt);
      if (S.stampY >= 0) { S.stampY = 0; S.stampV = 0; }
      for (const p of S.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy -= 14 * dt; }
      S.parts = S.parts.filter((p) => p.life > 0);
      for (const f of S.floats) { f.life -= dt * .8; f.y += dt * 30; }
      S.floats = S.floats.filter((f) => f.life > 0);
      S.shake = Math.max(0, S.shake - dt * 2);
      S.flashT = Math.max(0, (S.flashT || 0) - dt * 3.5);
      if (S.t >= DURATION) finish();
    }

    // materiali procedurali (lati potenza di 2: si ripetono)
    const TX = (() => {
      const P = DR3D.patternCanvas;
      const dots = (g, s, n, cols) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.fillRect(Math.floor(Math.random() * s), Math.floor(Math.random() * s), 1, 1); } };
      return {
        desk: P(64, (g, s) => {
          g.fillStyle = '#6a4329'; g.fillRect(0, 0, s, s);
          for (let y = 0; y < s; y += 4) { g.fillStyle = y % 8 ? '#71492d' : '#623d25'; g.fillRect(0, y, s, 3); }
          dots(g, s, 160, ['#7d5434', '#583620', '#86603d']);
        }),
        belt: P(32, (g, s) => {
          g.fillStyle = '#26222e'; g.fillRect(0, 0, s, s);
          g.fillStyle = '#34303e'; for (let x = 0; x < s; x += 8) g.fillRect(x, 0, 3, s);
          dots(g, s, 40, ['#1c1922', '#3c3746']);
        }),
        wall: P(64, (g, s) => {
          g.fillStyle = '#c9b98f'; g.fillRect(0, 0, s, s);
          dots(g, s, 260, ['#d4c59c', '#bdae86', '#c2b388']);
          g.fillStyle = '#b8a87e'; for (let x = 0; x < s; x += 16) g.fillRect(x, 0, 1, s);
        }),
        floor: P(64, (g, s) => {
          g.fillStyle = '#5c4f45'; g.fillRect(0, 0, s, s);
          g.fillStyle = '#665850'; g.fillRect(0, 0, 32, 32); g.fillRect(32, 32, 32, 32);
          dots(g, s, 200, ['#4f443b', '#73655b']);
        }),
        blinds: P(64, (g, s) => {
          g.fillStyle = '#5a7da8'; g.fillRect(0, 0, s, s);
          for (let y = 3; y < 61; y += 4) { g.fillStyle = '#fff0c8'; g.fillRect(3, y, 58, 2); g.fillStyle = '#d9b97a'; g.fillRect(3, y + 2, 58, 1); }
          g.fillStyle = '#3a2a1c'; g.fillRect(0, 0, s, 3); g.fillRect(0, 61, s, 3); g.fillRect(0, 0, 3, s); g.fillRect(61, 0, 3, s);
        }),
        frame: (() => {
          const c = document.createElement('canvas'); c.width = 48; c.height = 64;
          const g = c.getContext('2d');
          g.fillStyle = '#c8962e'; g.fillRect(0, 0, 48, 64);
          g.fillStyle = '#2b2233'; g.fillRect(4, 4, 40, 56);
          if (portrait) { g.imageSmoothingEnabled = true; g.drawImage(portrait, 160, 40, 480, 640, 5, 5, 38, 54); }
          return c;
        })(),
        clock: (() => {
          const c = document.createElement('canvas'); c.width = c.height = 32;
          const g = c.getContext('2d');
          g.fillStyle = '#2b2233'; g.beginPath(); g.arc(16, 16, 15, 0, TAU); g.fill();
          g.fillStyle = '#fff8e7'; g.beginPath(); g.arc(16, 16, 13, 0, TAU); g.fill();
          g.fillStyle = '#2b2233'; for (let i = 0; i < 12; i++) { const a = i * TAU / 12; g.fillRect(16 + Math.cos(a) * 11 - 1, 16 + Math.sin(a) * 11 - 1, 2, 2); }
          return c;
        })(),
        glow: (() => {
          const c = document.createElement('canvas'); c.width = c.height = 64;
          const g = c.getContext('2d');
          const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
          r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.4, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = r; g.fillRect(0, 0, 64, 64);
          return c;
        })()
      };
    })();

    function render() {
      const sh = S.shake ? (Math.random() - .5) * S.shake * .3 : 0;
      const intro = S.phase === 'intro' ? Math.max(0, 1 - S.t / 2.2) : 0;
      const slam = Math.max(0, -S.stampY) / 1.6;            // 1 = timbro a contatto
      const hit = S.flashT || 0;
      R.begin({
        eye: [sh + intro * 2.5, 6.4 + intro * 4, 4.8 + intro * 3], target: [0, 0, -.3], fov: .92,
        fogColor: '#1c1520', fogNear: 16, fogFar: 34,
        sky: '#8a7c68', ground: '#3a2e26', sun: { dir: [-.4, .9, .5], color: '#ffd9a8', intensity: .25 },
        lights: [
          { p: [STAMP_X - .2, 3.2, -.6], color: '#ffd39a', intensity: .85 + hit * 1.5, radius: 7 },          // lampada da tavolo
          { p: [-6.5, 4.5, -5], color: '#9ec4ff', intensity: 1, radius: 12 },                              // luce dalla finestra
          { p: [5.6, 1.4, -2.4], color: '#ffb070', intensity: .5, radius: 3 },                             // riflesso della tazza
          { p: [STAMP_X, .5, 0], color: S.lastMark === 'bad' ? '#ff3040' : '#ff6aa0', intensity: hit * 3, radius: 3.5 }
        ],
        post: { bloom: .7, threshold: .84, vignette: .5, saturation: 1.1, contrast: 1.05, aberration: .6 + hit * 2.5, grain: .035, tint: '#fff2e0' }
      });
      // stanza: pavimento, parete di fondo, finestra con veneziane, ritratto e orologio
      R.box([0, -2.4, 0], [30, .1, 20], '#ffffff', { tex: TX.floor, tile: [8, 5] });
      R.box([0, 3, -6.2], [30, 11, .2], '#ffffff', { tex: TX.wall, tile: [7, 2.6] });
      R.quad(TX.blinds, [-6.5, 2.6, -6.05], 4.2, 3.2, { emissive: .55 });
      R.quad(TX.frame, [1.5, 3.4, -6.05], 1.5, 2, { lit: true });
      R.quad(TX.clock, [5.2, 4, -6.05], 1, 1, { lit: true });
      R.box([5.2, 4, -5.98], [.04, .42, .04], '#2b2233', { rotZ: S.t * .4, lit: false });
      // scrivania in legno e nastro trasportatore in gomma che scorre davvero
      R.box([0, -.35, 0], [16, .5, 7], '#ffffff', { tex: TX.desk, tile: [4, 2] });
      R.box([0, -1.4, 3.3], [16, 2, .2], '#ffffff', { tex: TX.desk, tile: [4, .6] });
      R.box([0, -.08, 0], [15.5, .06, 2.2], '#ffffff', { tex: TX.belt, uv: [-(S.t * S.speed) / 2 % 1, 0, 1, 1], tile: [7.75, 1.1] });
      for (const side of [-1, 1]) R.box([0, -.06, side * 1.15], [15.6, .12, .1], '#8d8698');
      for (const ex of [-7.8, 7.8]) R.box([ex, -.06, 0], [.4, .4, 2.3], '#55505e', { rotX: S.t * S.speed * 1.5 });
      // lampada da tavolo e cono di luce sul punto di timbratura
      R.box([-1.6, .1, -1.9], [.7, .1, .7], '#2b2233');
      R.box([-1.6, .9, -1.9], [.08, 1.6, .08], '#3c3548');
      R.box([-.9, 1.75, -1.3], [.08, .08, 1.5], '#3c3548', { rotY: -.8 });
      R.box([-.25, 1.6, -.75], [.7, .35, .5], '#2a6db5', { rotY: -.8 });
      R.quad(TX.glow, [STAMP_X, .02, 0], 3.4, 3.4, { rotX: -Math.PI / 2, color: '#ffe0a8', additive: true, alpha: .2 });
      R.box([STAMP_X, -.04, -1.25], [1.8, .02, .06], '#ffc84b', { emissive: 1, lit: false });
      R.box([STAMP_X, -.04, 1.25], [1.8, .02, .06], '#ffc84b', { emissive: 1, lit: false });
      // pratiche
      for (const d of S.docs) {
        R.shadow([d.x + .08, -.02, .08], .95, .25);
        R.quad(d.tex, [d.x, .02, 0], 1.5, 1.9, { rotX: -Math.PI / 2, rotZ: d.rot, alphaCut: 0, lit: true, tint: '#d9d2c4' });
        if (d.stamped) R.quad(marks[d.stamped], [d.x + .3, .03, .35], .8, .8, { rotX: -Math.PI / 2, rotZ: d.rot - .3, alphaCut: .3 });
      }
      // timbro: scende fino a toccare il foglio; a due o tre teste nel finale
      const y = 1.3 - slam * 1.15;
      const offs = headOffsets(S.heads);
      if (offs.length > 1) R.box([STAMP_X, y + 1.75, 0], [Math.abs(offs[0]) * 2 + .9, .22, .5], '#5a3a26');
      for (const off of offs) {
        const hx = STAMP_X + off;
        R.shadow([hx, 0, 0], .55 + slam * .2, .25 + slam * .4);
        R.box([hx, y + .95, 0], [.35, 1.25, .35], '#7a4f2c');
        R.box([hx, y + 1.7, 0], [.75, .38, .75], '#3a1020');
        R.box([hx, y + .15, 0], [1.1, .3, 1.1], '#2a2433');
        R.box([hx, y - .03, 0], [1, .06, 1], '#c22947', { emissive: .4 });
        R.box([hx, -.04, -1.25], [1.2, .02, .06], '#ffc84b', { emissive: 1, lit: false });
        R.box([hx, -.04, 1.25], [1.2, .02, .06], '#ffc84b', { emissive: 1, lit: false });
        if (S.headFlash > 0) R.quad(TX.glow, [hx, .06, 0], 2.6, 2.6, { rotX: -Math.PI / 2, color: S.heads === 3 ? '#ff5b9d' : '#ffc84b', additive: true, alpha: Math.min(1, S.headFlash) });
      }
      // inchiostro e scintille
      for (const p of S.parts) R.billboard(TX.glow, [p.x, p.y, p.z], .22, .22, { color: p.c, additive: true, alpha: Math.min(1, p.life * 2) });
      if (hit > 0) R.quad(TX.glow, [STAMP_X, .05, 0], 2 + (1 - hit) * 4, 2 + (1 - hit) * 4, { rotX: -Math.PI / 2, color: S.lastMark === 'bad' ? '#ff3040' : '#ffd0e0', additive: true, alpha: hit });
      // cassetto delle pratiche, tazza fumante e pila delle evase
      R.box([-5.5, .25, -2.3], [1.6, .6, 1.2], '#e9dfc9');
      R.box([-5.5, .58, -2.3], [1.5, .06, 1.1], '#cfc2a4');
      R.box([5.6, .3, -2.4], [.5, .6, .5], '#fff8e7');
      R.box([5.6, .62, -2.4], [.42, .05, .42], '#3a2416');
      for (let i = 0; i < 3; i++) {
        const k = ((S.t * .5 + i / 3) % 1);
        R.billboard(TX.glow, [5.6 + Math.sin(S.t * 2 + i) * .1, .7 + k * 1.2, -2.4], .35 + k * .3, .35 + k * .3, { color: '#ffffff', additive: true, alpha: .25 * (1 - k) });
      }
      for (let i = 0; i < Math.min(14, S.stamped); i++) R.box([5.4, .05 + i * .06, 2], [1.3, .05, 1.6], i % 2 ? '#f6efe2' : '#e9dfc9', { rotY: i * .07 });
      if (S.phase === 'intro') R.quad(titleTex, [0, 2.2 + intro * 2, -1], 7, 1.1, { rotX: -.9 });
      R.end();
    }

    function txt(s, x, y, size, color, align = 'left') {
      h.font = size + 'px "Press Start 2P", monospace'; h.textAlign = align; h.textBaseline = 'top';
      h.fillStyle = 'rgba(0,0,0,.65)'; h.fillText(s, x + 1, y + 1);
      h.fillStyle = color; h.fillText(s, x, y);
    }
    function drawHud() {
      h.clearRect(0, 0, 640, 360);
      if (S.phase === 'intro') {
        txt('TIMBRA LE PRATICHE VERE, LASCIA PASSARE LE TRAPPOLE', 320, 300, 7, '#fff8e7', 'center');
        txt('Z O X PER TIMBRARE', 320, 320, 7, Math.floor(S.t * 3) % 2 ? '#ffc84b' : '#ff5b9d', 'center');
        return;
      }
      h.fillStyle = 'rgba(6,8,16,.82)'; h.fillRect(8, 8, 624, 30);
      if (portrait) { h.imageSmoothingEnabled = true; h.drawImage(portrait, 250, 80, 300, 300, 12, 10, 26, 26); }
      txt(def.name, 44, 12, 7, def.nameColor || '#ffc84b');
      txt('PUNTI ' + S.score, 44, 24, 6, '#fff8e7');
      txt('SERIE ×' + S.combo, 250, 12, 7, '#ff5b9d');
      txt('TEMPO ' + Math.max(0, Math.ceil(DURATION - S.t)), 250, 24, 6, '#9fd7ff');
      txt('RICHIAMI ' + '■'.repeat(S.strikes) + '□'.repeat(3 - S.strikes), 624, 12, 7, '#ef367f', 'right');
      txt('EVASE ' + S.stamped + ' · PERFETTE ' + S.perfect, 624, 24, 6, '#51c7a9', 'right');
      // scritte in colonna: la più recente in alto, le altre scendono
      S.floats.slice(-4).reverse().forEach((f, i) => { h.globalAlpha = Math.min(1, f.life * 2); txt(f.s, 320, 96 + i * 20 - f.y * .3, f.size > 12 ? 12 : f.size > 10 ? 10 : 8, f.color, 'center'); h.globalAlpha = 1; });
      if (S.paused) { h.fillStyle = 'rgba(4,6,12,.6)'; h.fillRect(0, 0, 640, 360); txt('PAUSA CAFFÈ', 320, 160, 10, '#ffc84b', 'center'); txt('P RIPRENDI · ESC TORNA AL MENU', 320, 184, 7, '#fff8e7', 'center'); }
      if (S.phase === 'end' && S.end) {
        const e = S.end;
        h.fillStyle = 'rgba(4,6,12,.75)'; h.fillRect(0, 0, 640, 360);
        txt(e.rank, 320, 96, 12, e.won ? '#51c7a9' : '#ef367f', 'center');
        txt('PRATICHE EVASE ' + e.stamped + ' · PERFETTE ' + e.perfect, 320, 132, 8, '#ffc84b', 'center');
        txt('SERIE MIGLIORE ×' + e.best, 320, 150, 8, '#ffc84b', 'center');
        txt('PUNTI ' + e.score + '   RECORD ' + e.record, 320, 168, 8, '#ffc84b', 'center');
        if (S.endT > 1.2) txt('Z O X PER TORNARE AL MENU', 320, 210, 7, Math.floor(S.t * 3) % 2 ? '#ff5b9d' : '#fff8e7', 'center');
      }
    }

    function frame(now) {
      if (stopped) return;
      const dt = Math.min(.033, Math.max(0, (now - (last || now)) / 1000));
      last = now;
      if (!S.paused) update(dt);
      if (stopped) return;
      render(); drawHud();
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
    return { stop: cleanup, togglePause() { if (S.phase !== 'end') S.paused = !S.paused; }, debug: { state: S, stamp, spawn, finish, R } };
  }

  DR.minigames.register({ id: 'timbro', title: 'TIMBRO PERFETTO', subtitle: 'IL RITMO DELLA PRATICA', start });
})();
