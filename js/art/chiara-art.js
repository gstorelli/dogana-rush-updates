/* DOGANA RUSH — arte procedurale di Chiara (v3, Fase 1).
   Manager in carriera: bionda platino con riga laterale, tailleur avorio
   con bottoni oro, top nero, gonna a tubino nera, décolleté rosse col tacco
   a spillo, tablet nella mano dietro e puntatore laser in quella davanti.
   Frame 96×96 con piedi a y≈88 (contratto di Art.PLAYER: ancora 48,90).
   Forme vettoriali con contorno interno scuro, poi pixel netti (alpha a
   soglia) e contorno esterno di 1 px. Sostituibili da PNG generati con le
   stesse chiavi di Art.characterFrames. */
(function () {
  'use strict';
  const FW = 96, FH = 96;
  const TAU = Math.PI * 2;
  const P = {
    outline: '#1b1222',
    skin: '#f3c7a5', skinSh: '#d8977a', skinHi: '#ffe2cc', leg: '#e9b896', legSh: '#c98d70',
    hair: '#f2d68a', hairSh: '#c9a254', hairHi: '#fff4cf', hairDk: '#a37f3a',
    blazer: '#efe6d6', blazerSh: '#c8b99f', blazerHi: '#fffaf0',
    top: '#1f1c2b', topHi: '#3a3550',
    skirt: '#24263a', skirtSh: '#16182a', skirtHi: '#3a3d58',
    heel: '#e2263f', heelSh: '#9e1530', heelHi: '#ff7a8a',
    gold: '#ffc84b',
    tablet: '#191b28', screen: '#7fd6ff',
    pointer: '#c9ccd8', pointerSh: '#6f7388', laser: '#ff3046',
    lips: '#c8243f', eye: '#2a1830', iris: '#4f9ad6', brow: '#a8803a', blush: '#f0a0a0'
  };

  function mk(w = FW, h = FH) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  function path(g, pts) {
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  }
  // Arto con contorno: prima il bordo scuro, poi il colore.
  function limb(g, pts, w, color, outline = true) {
    g.lineCap = 'round';
    g.lineJoin = 'round';
    if (outline) {
      g.strokeStyle = P.outline;
      g.lineWidth = w + 2;
      path(g, pts); g.stroke();
    }
    g.strokeStyle = color;
    g.lineWidth = w;
    path(g, pts); g.stroke();
  }
  function line(g, pts, w, color) { limb(g, pts, w, color, false); }
  function poly(g, pts, color, outline = true) {
    path(g, pts); g.closePath();
    g.fillStyle = color; g.fill();
    if (outline) { g.strokeStyle = P.outline; g.lineWidth = 1; g.stroke(); }
  }
  function ell(g, x, y, rx, ry, color, outline = false) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, TAU);
    g.fillStyle = color; g.fill();
    if (outline) { g.strokeStyle = P.outline; g.lineWidth = 1; g.stroke(); }
  }
  function px(g, x, y, color, w = 1, h = 1) {
    g.fillStyle = color;
    g.fillRect(Math.round(x), Math.round(y), w, h);
  }

  /* Pixel netti: alpha a soglia, poi contorno di 1 px attorno alla sagoma. */
  function crisp(c) {
    const w = c.width, h = c.height;
    const g = c.getContext('2d');
    const img = g.getImageData(0, 0, w, h);
    const d = img.data;
    for (let i = 3; i < d.length; i += 4) d[i] = d[i] >= 110 ? 255 : 0;
    const solid = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) solid[i] = d[i * 4 + 3] ? 1 : 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (solid[i]) continue;
        const n = (x > 0 && solid[i - 1]) || (x < w - 1 && solid[i + 1])
          || (y > 0 && solid[i - w]) || (y < h - 1 && solid[i + w]);
        if (!n) continue;
        d[i * 4] = 0x1b; d[i * 4 + 1] = 0x12; d[i * 4 + 2] = 0x22; d[i * 4 + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  /* Gamba lunga con décolleté: anca → ginocchio → caviglia. */
  function leg(g, hip, knee, ankle, back) {
    const col = back ? P.legSh : P.leg;
    limb(g, [hip, knee], 3.6, col);
    limb(g, [knee, ankle], 2.8, col);
    if (!back) line(g, [[knee[0] + .6, knee[1] + 1], [ankle[0] + .6, ankle[1] - 3]], .8, P.skinHi);
    // décolleté: tomaia a punta, suola inclinata, tacco a spillo
    const [ax, ay] = ankle;
    const hc = back ? P.heelSh : P.heel;
    poly(g, [[ax - 1.5, ay - 1], [ax + 1.8, ay - 1.2], [ax + 5.5, ay + 2.4], [ax + 4.6, ay + 3.2], [ax - 1.2, ay + 1.6]], hc);
    limb(g, [[ax - 1, ay + 1.2], [ax - 1.4, ay + 3.6]], .9, hc);
    if (!back) px(g, ax + 1.6, ay, P.heelHi, 2, 1);
  }

  /* Braccio con manica avorio e polsino: spalla → gomito → mano. */
  function arm(g, sh, el, hand, back) {
    const col = back ? P.blazerSh : P.blazer;
    limb(g, [sh, el], 4, col);
    limb(g, [el, hand], 3.4, col);
    ell(g, hand[0], hand[1], 1.9, 1.9, back ? P.skinSh : P.skin, true);
  }

  function hairBack(g, hx, hy, sy, sway) {
    // capelli lunghi e lisci che scendono dietro le spalle
    const bottom = sy + 9;
    poly(g, [
      [hx - 6.5, hy - 5], [hx + 1, hy - 8], [hx + 3, hy - 2],
      [hx - 1 + sway * .4, bottom], [hx - 5 + sway, bottom + 1.5], [hx - 8.5 + sway * .6, hy + 8], [hx - 8, hy]
    ], P.hairSh);
    line(g, [[hx - 5.5, hy + 1], [hx - 5 + sway, bottom - 1]], 1, P.hairDk);
    line(g, [[hx - 3, hy + 3], [hx - 2 + sway * .6, bottom - 2]], 1, P.hair);
  }

  function head(g, hx, hy, sy, look, sway) {
    // collo
    limb(g, [[hx - .6, hy + 5], [hx - .6, sy + 1]], 3, P.skinSh);
    // viso di tre quarti verso destra con mento affilato
    path(g, [[hx - 5, hy - 4], [hx + 3, hy - 6.5], [hx + 6.4, hy - 2], [hx + 6.4, hy + 2.6], [hx + 4.4, hy + 6], [hx + 1, hy + 7], [hx - 4.5, hy + 4]]);
    g.closePath();
    g.fillStyle = P.skin; g.fill();
    g.strokeStyle = P.outline; g.lineWidth = 1; g.stroke();
    px(g, hx - 3, hy + 3, P.skinSh, 3, 2);
    // occhio con ciglia e iride, sopracciglio arcuato
    const ey = hy - .5 + look;
    px(g, hx + 2.5, ey - 1, P.eye, 3, 1);
    px(g, hx + 2.5, ey, P.iris, 2, 1);
    px(g, hx + 4.5, ey, P.eye, 1, 1);
    px(g, hx + 2, ey - 3, P.brow, 4, 1);
    // naso, guancia, rossetto
    px(g, hx + 6, hy + 1, P.skinSh, 1, 1);
    px(g, hx + 1.5, hy + 2.5, P.blush, 2, 1);
    px(g, hx + 3.5, hy + 4.5, P.lips, 2, 1);
    px(g, hx + 3.5, hy + 5.5, '#8e1830', 1, 1);
    // orecchino d'oro
    px(g, hx - 2.5, hy + 3, P.gold, 1, 2);
    // capelli: calotta con riga laterale; la frangia si ferma sulla fronte
    // così il profilo resta libero (le lunghezze sono in hairBack)
    poly(g, [
      [hx - 7.5, hy + 3], [hx - 8, hy - 3.5], [hx - 4, hy - 8.6], [hx + 2.5, hy - 9], [hx + 6.2, hy - 6.8],
      [hx + 6.6, hy - 4.6], [hx + 3, hy - 5.6], [hx - 1, hy - 5], [hx - 3.8, hy - 2.2], [hx - 4.6, hy + 2.6]
    ], P.hair);
    // occhio lontano (vista di tre quarti)
    px(g, hx - 1.5, hy - 1 + look, P.eye, 2, 1);
    px(g, hx - 1.5, hy + look, P.iris, 1, 1);
    line(g, [[hx - 3.5, hy - 7.6], [hx + 3.5, hy - 7.4]], 1, P.hairHi);
    line(g, [[hx - 6.4, hy - 3], [hx - 6.4, hy + 2]], .8, P.hairSh);
    line(g, [[hx - 4.6, hy + 1], [hx - 4.8 + sway * .3, sy + 2]], 1, P.hair);
  }

  function torso(g, sx, sy, lean) {
    const wy = sy + 11;        // vita
    const hem = sy + 16;       // fondo della giacca sui fianchi
    const skirtBottom = sy + 29;
    // gonna a tubino nera (sotto la giacca)
    poly(g, [[sx - 5, wy], [sx + 5, wy], [sx + 6.6, hem + 1], [sx + 5.4, skirtBottom], [sx - 5.4, skirtBottom], [sx - 6.6, hem + 1]], P.skirt);
    poly(g, [[sx - 6.6, hem + 1], [sx - 2.6, hem + 1], [sx - 2.4, skirtBottom], [sx - 5.4, skirtBottom]], P.skirtSh, false);
    line(g, [[sx + 3, hem + 3], [sx + 3.6, skirtBottom - 1]], .8, P.skirtHi);
    // giacca avorio sciancrata
    poly(g, [
      [sx - 7.6 + lean, sy], [sx + 7.6 + lean, sy], [sx + 7 + lean * .6, sy + 5],
      [sx + 4.6, wy], [sx + 7, hem], [sx + 1.4, hem + 1.6], [sx - 7, hem], [sx - 4.8, wy], [sx - 7.2 + lean * .6, sy + 5]
    ], P.blazer);
    poly(g, [[sx - 7.6 + lean, sy], [sx - 3.4 + lean, sy], [sx - 2.4, wy], [sx - 2.6, hem + .8], [sx - 7, hem], [sx - 4.8, wy], [sx - 7.2 + lean * .6, sy + 5]], P.blazerSh, false);
    // scollo a V con top nero, revers con bordo
    poly(g, [[sx - 1.4 + lean, sy - .4], [sx + 4 + lean, sy - .4], [sx + 1.5 + lean * .7, sy + 8.5]], P.top, false);
    px(g, sx + .8 + lean * .8, sy + 1, P.topHi, 2, 1);
    line(g, [[sx - 1.6 + lean, sy], [sx + 1.2 + lean * .7, sy + 9]], .9, P.outline);
    line(g, [[sx + 4.2 + lean, sy], [sx + 1.8 + lean * .7, sy + 9]], .9, P.outline);
    line(g, [[sx + 5 + lean, sy + 1], [sx + 5.6, sy + 9]], .8, P.blazerHi);
    // bottoni oro e cintura di luce sul fianco
    px(g, sx + 1.4, wy - .5, P.gold);
    px(g, sx + 1.4, wy + 2.5, P.gold);
  }

  function tablet(g, x, y, ang) {
    g.save();
    g.translate(x, y);
    g.rotate(ang);
    g.fillStyle = P.outline; g.fillRect(-4, -7, 9, 13);
    g.fillStyle = P.tablet; g.fillRect(-3, -6, 7, 11);
    g.fillStyle = P.screen; g.fillRect(-2, -5, 5, 8);
    g.fillStyle = '#ffffff'; g.fillRect(-1, -4, 3, 1); g.fillRect(-1, -2, 2, 1);
    g.fillStyle = '#ff6f86'; g.fillRect(1, 0, 1, 2);
    g.restore();
  }

  function pointer(g, hand, dir, firing) {
    const [hx, hy] = hand;
    const tip = [hx + dir[0] * 7, hy + dir[1] * 7];
    limb(g, [[hx - dir[0], hy - dir[1]], tip], 1.8, P.pointer);
    line(g, [[hx + dir[0] * 2, hy + dir[1] * 2 + .6], [hx + dir[0] * 6, hy + dir[1] * 6 + .6]], .7, P.pointerSh);
    px(g, tip[0], tip[1] - .5, P.laser, 1, 1);
    if (firing) {
      ell(g, tip[0] + dir[0] * 2, tip[1] + dir[1] * 2, 2.4, 2.4, P.laser);
      ell(g, tip[0] + dir[0] * 2, tip[1] + dir[1] * 2, 1, 1, '#ffd0d6');
    }
  }

  /* opts: mode idle|run|jump|crouch, phase 0..1, aimUp, aimDown, shoot */
  function paint(opts) {
    const o = Object.assign({ mode: 'idle', phase: 0, aimUp: false, aimDown: false, shoot: false }, opts);
    const c = mk();
    const g = c.getContext('2d');
    const t = o.phase * TAU;
    const run = o.mode === 'run', jump = o.mode === 'jump', crouch = o.mode === 'crouch';
    const s = Math.sin(t);
    const bob = run ? -Math.abs(s) * 1.3 : jump ? -1 : Math.sin(t) * .45;
    const cx = 47;
    const footY = 86;
    const sy = (crouch ? 54 : jump ? 38 : 41) + bob;   // spalle
    const hy = sy - 11;                                 // centro testa
    const hipY = sy + 17;
    const lean = run ? 1.4 : 0;
    const sway = run ? -s * 1.4 : jump ? 2 : Math.sin(t + .7) * .5;

    hairBack(g, cx - .5 + lean, hy, sy, sway);

    // braccio dietro con il tablet
    const bsh = [cx - 5 + lean, sy + 2];
    let bel, bhand;
    if (run) { bel = [cx - 7 + s * 4, sy + 9]; bhand = [cx - 6 + s * 7, sy + 15]; }
    else if (jump) { bel = [cx - 10, sy + 4]; bhand = [cx - 13, sy - 1]; }
    else if (crouch) { bel = [cx - 8, sy + 7]; bhand = [cx - 6, sy + 13]; }
    else { bel = [cx - 7, sy + 9]; bhand = [cx - 6.5, sy + 16]; }
    arm(g, bsh, bel, bhand, true);
    tablet(g, bhand[0] - 1, bhand[1] + 1, run ? s * .3 : jump ? -.6 : .12);

    // gambe (dietro più scura); la gonna le copre fino a metà coscia
    if (run) {
      const a = s, up1 = Math.max(0, s), up2 = Math.max(0, -s);
      leg(g, [cx - 2, hipY + 4], [cx - 2 - a * 4, hipY + 15 - up1 * 2], [cx - 3 - a * 7, footY - up1 * 5], true);
      leg(g, [cx + 2, hipY + 4], [cx + 2 + a * 4.5, hipY + 15 - up2 * 2], [cx + 2 + a * 8, footY - up2 * 5], false);
    } else if (jump) {
      leg(g, [cx - 2, hipY + 4], [cx - 6, hipY + 12], [cx - 10, hipY + 18], true);
      leg(g, [cx + 2, hipY + 4], [cx + 7, hipY + 10], [cx + 4, hipY + 19], false);
    } else if (crouch) {
      leg(g, [cx - 2, hipY + 2], [cx - 8, hipY + 8], [cx - 9, footY], true);
      leg(g, [cx + 2, hipY + 2], [cx + 9, hipY + 3], [cx + 7, footY], false);
    } else {
      // posa da passerella: piedi quasi in linea
      leg(g, [cx - 2, hipY + 4], [cx - 2.4, hipY + 16], [cx - 2.6, footY], true);
      leg(g, [cx + 2, hipY + 4], [cx + 1.6, hipY + 16], [cx + 3, footY], false);
    }

    torso(g, cx, sy, lean);
    head(g, cx + 1 + lean, hy, sy, o.aimUp ? -1 : o.aimDown ? 1 : 0, sway);

    // braccio davanti con il puntatore laser
    const fsh = [cx + 4 + lean, sy + 2];
    let fel, fhand, dir;
    if (o.aimUp) { fel = [cx + 7 + lean, sy - 4]; fhand = [cx + 8 + lean, sy - 11]; dir = [0, -1]; }
    else if (o.aimDown && jump) { fel = [cx + 8, sy + 8]; fhand = [cx + 11, sy + 13]; dir = [.6, .8]; }
    else if (crouch) { fel = [cx + 9, sy + 4]; fhand = [cx + 15, sy + 4]; dir = [1, 0]; }
    else if (o.shoot || !run) { fel = [cx + 10 + lean, sy + 4]; fhand = [cx + 16 + lean, sy + 4]; dir = [1, 0]; }
    else { fel = [cx + 7 - s * 2, sy + 8]; fhand = [cx + 12 - s * 3, sy + 8]; dir = [1, 0]; }
    arm(g, fsh, fel, fhand, false);
    pointer(g, fhand, dir, o.shoot);
    return crisp(c);
  }

  function buildFrames() {
    const f = (o) => paint(o);
    const idle = [0, .25, .5, .75].map(ph => f({ mode: 'idle', phase: ph }));
    const run = [];
    for (let i = 0; i < 8; i++) run.push(f({ mode: 'run', phase: i / 8 }));
    const jump = [f({ mode: 'jump', phase: 0 }), f({ mode: 'jump', phase: .5 })];
    const crouch = [f({ mode: 'crouch', phase: 0 }), f({ mode: 'crouch', phase: .5 })];
    const idleUp = f({ mode: 'idle', phase: 0, aimUp: true });
    const frames = {
      idle, run, jump, crouch,
      shoot: f({ mode: 'idle', phase: 0, shoot: true }),
      idleUp, runUp: f({ mode: 'run', phase: .25, aimUp: true }), jumpUp: f({ mode: 'jump', phase: 0, aimUp: true }),
      idleDown: f({ mode: 'jump', phase: 0, aimDown: true })
    };
    // Chiara non usa il mascara: le chiavi esistono per il contratto di pickPlayerFrame.
    frames.mascaraIdle = idle[0]; frames.mascaraRun = run[2]; frames.mascaraJump = jump[0];
    frames.mascaraUp = idleUp; frames.mascaraCrouch = crouch[0];
    return frames;
  }

  /* Volto per HUD (34×34) ritagliato e ingrandito dal frame idle. */
  function buildFace(idle) {
    const c = mk(34, 34);
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.fillStyle = '#2a2f45';
    g.fillRect(0, 0, 34, 34);
    g.drawImage(idle, 36, 18, 22, 22, 0, 0, 34, 34);
    return c;
  }

  /* Ritratto per selettore e dialoghi: busto pixel art 64×64. */
  function buildPortrait() {
    const c = mk(64, 64);
    const g = c.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 0, 64);
    grd.addColorStop(0, '#3b2550'); grd.addColorStop(1, '#14182a');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
    // grafico KPI in crescita sullo sfondo
    g.strokeStyle = 'rgba(127,214,255,.4)'; g.lineWidth = 1;
    path(g, [[2, 50], [12, 43], [22, 47], [36, 28], [62, 12]]); g.stroke();
    g.fillStyle = 'rgba(255,200,75,.35)';
    [[4, 54, 4], [10, 50, 8], [16, 46, 12]].forEach(([x, y, h]) => g.fillRect(x, y, 4, h));
    // capelli dietro
    poly(g, [[15, 22], [24, 9], [36, 7], [47, 13], [50, 34], [53, 58], [44, 60], [20, 60], [13, 50], [14, 34]], P.hairSh);
    // spalle: giacca avorio, top nero
    poly(g, [[6, 64], [10, 51], [23, 45], [41, 45], [54, 51], [58, 64]], P.blazer);
    poly(g, [[6, 64], [10, 51], [23, 45], [26, 64]], P.blazerSh, false);
    poly(g, [[26, 45], [38, 45], [32, 60]], P.top);
    line(g, [[25, 45], [31, 60]], 1.2, P.outline);
    line(g, [[39, 45], [33, 60]], 1.2, P.outline);
    line(g, [[42, 47], [46, 63]], 1, P.blazerHi);
    px(g, 31, 61, P.gold, 2, 2);
    // collo con ombra sotto il mento
    poly(g, [[27, 36], [37, 36], [37, 46], [32, 49], [27, 46]], P.skin);
    poly(g, [[27, 36], [37, 36], [36, 40], [28, 40]], P.skinSh, false);
    // viso a cuore
    poly(g, [[21, 22], [24, 13], [32, 10], [41, 13], [44, 22], [43, 31], [38, 39], [32, 42], [26, 39], [22, 31]], P.skin);
    px(g, 22, 30, P.skinSh, 2, 4); px(g, 41, 30, P.skinSh, 2, 4);
    // occhi: eyeliner, iride, luce; sopracciglia arcuate
    for (const ex of [25, 35]) {
      px(g, ex, 24, P.eye, 6, 1);
      px(g, ex + 1, 25, '#ffffff', 4, 2);
      px(g, ex + 2, 25, P.iris, 2, 2);
      px(g, ex + 2, 25, '#ffffff', 1, 1);
      px(g, ex + (ex < 30 ? -1 : 6), 23, P.eye, 1, 1);
      px(g, ex, 21, P.brow, 6, 1); px(g, ex + 1, 20, P.brow, 3, 1);
    }
    // naso, rossetto, guance
    px(g, 32, 27, P.skinSh, 1, 4); px(g, 31, 31, P.skinSh, 3, 1);
    px(g, 28, 34, P.lips, 9, 1); px(g, 29, 35, '#e0566d', 7, 1); px(g, 30, 36, P.lips, 5, 1);
    px(g, 24, 30, P.blush, 3, 1); px(g, 38, 30, P.blush, 3, 1);
    // capelli davanti: riga laterale, ciocca che scende sul lato
    poly(g, [[19, 30], [19, 17], [26, 9], [36, 7], [45, 12], [47, 22], [43, 18], [34, 15], [27, 17], [22, 24]], P.hair);
    poly(g, [[43, 16], [48, 24], [50, 40], [49, 54], [45, 58], [44, 40], [43, 28]], P.hair);
    line(g, [[24, 13], [34, 9]], 1.2, P.hairHi);
    line(g, [[46, 24], [47, 48]], 1, P.hairHi);
    line(g, [[21, 20], [20, 34]], 1, P.hairDk);
    // orecchino
    px(g, 19, 34, P.gold, 2, 3);
    return c;
  }

  /* Icone HUD 22×22: puntatore laser e slide deck. */
  function buildIcons() {
    const icon = (draw) => {
      const c = mk(22, 22);
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      draw(g);
      return c;
    };
    const laser = icon((g) => {
      g.fillStyle = P.outline; g.fillRect(2, 13, 13, 5);
      g.fillStyle = P.pointer; g.fillRect(3, 14, 11, 3);
      g.fillStyle = P.pointerSh; g.fillRect(3, 16, 11, 1);
      g.fillStyle = P.laser; g.fillRect(14, 14, 2, 3);
      g.fillStyle = 'rgba(255,48,70,.55)'; g.fillRect(16, 15, 6, 1);
      g.fillStyle = '#ffd0d6'; g.fillRect(15, 15, 1, 1);
      g.fillStyle = P.gold; g.fillRect(6, 14, 1, 1);
    });
    const deck = icon((g) => {
      g.fillStyle = P.outline; g.fillRect(1, 4, 20, 15);
      g.fillStyle = '#c9d4e6'; g.fillRect(4, 5, 16, 12);
      g.fillStyle = '#f6efe2'; g.fillRect(2, 6, 16, 12);
      g.fillStyle = '#3a6fd8'; g.fillRect(2, 6, 16, 3);
      g.fillStyle = '#ff6f86'; g.fillRect(4, 13, 2, 4);
      g.fillStyle = '#ffc84b'; g.fillRect(7, 11, 2, 6);
      g.fillStyle = '#51c7a9'; g.fillRect(10, 10, 2, 7); g.fillRect(13, 12, 2, 5);
    });
    return { laser, deck };
  }

  window.ChiaraArt = { paint, buildFrames, buildFace, buildPortrait, buildIcons, palette: P };
})();
