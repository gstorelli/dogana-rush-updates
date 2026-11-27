/* DOGANA RUSH — cinematiche 3D brevi sopra il gioco (v3, scena DR.scenes 'cine3d').

   L'immagine del gioco (il canvas 2D) diventa un pannello in uno spazio 3D:
   si inclina, si allontana, viene attraversato da fasci di luce e da titoli
   in 3D, poi torna esattamente al suo posto. Due varianti:
     DR.scenes.play('cine3d', { kind: 'boss',  title, sub, color })
     DR.scenes.play('cine3d', { kind: 'level', code, title, sub, color })
   Durata 1,6–2,2 s; Salto, Sparo o Invio la saltano. Senza WebGL la scena
   si chiude subito. Il motore decide quando avviarle (impostazione fx3d). */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  let R = null;            // renderer condiviso, creato al primo uso
  let failed = false;
  const ease = (t) => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
  const easeIn = (t) => Math.pow(Math.max(0, Math.min(1, t)), 3);
  const lerp = (a, b, t) => a + (b - a) * t;

  function renderer() {
    if (R || failed) return R;
    const stage = document.getElementById('stage');
    if (!stage || !window.DR3D) { failed = true; return null; }
    try { R = DR3D.create(stage, { width: 960, height: 540, z: 29 }); } catch (e) { R = null; }
    if (!R) failed = true;
    else R.canvas.style.display = 'none';
    return R;
  }

  // texture morbide per bagliori e fasci (create una volta)
  let glow = null, ray = null;
  function textures() {
    if (glow) return;
    glow = document.createElement('canvas'); glow.width = glow.height = 64;
    let g = glow.getContext('2d');
    const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(.4, 'rgba(255,255,255,.35)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
    ray = document.createElement('canvas'); ray.width = 16; ray.height = 128;
    g = ray.getContext('2d');
    const lg = g.createLinearGradient(0, 0, 16, 0);
    lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(.5, 'rgba(255,255,255,1)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = lg; g.fillRect(0, 0, 16, 128);
  }

  DR.scenes.register({
    id: 'cine3d',
    start(params) {
      const r = renderer();
      if (!r) { setTimeout(() => DR.scenes.finish({ skipped: 'webgl' }), 0); return { dead: true }; }
      textures();
      r.canvas.style.display = 'block';
      const kind = params.kind === 'level' ? 'level' : params.kind === 'super' ? 'super' : 'boss';
      const color = params.color || (kind === 'boss' ? '#ff3a5c' : '#ffc84b');
      const big = DR3D.textCanvas(params.title || '', { size: kind === 'boss' ? 26 : 22, color: kind === 'boss' ? '#fff8e7' : '#ffc84b', shadow: kind === 'boss' ? '#7a1238' : '#3a2400', pad: 10 });
      const small = params.sub ? DR3D.textCanvas(params.sub, { size: 10, color: '#fff8e7', pad: 6 }) : null;
      const tag = DR3D.textCanvas(kind === 'boss' ? '⚠ ATTENZIONE · BOSS ⚠' : kind === 'super' ? '★ SUPER ★' : (params.code || 'LIVELLO'), { size: 11, color: '#1b1222', bg: color, shadow: false, pad: 6 });
      const sparks = [];
      for (let i = 0; i < 70; i++) sparks.push({ x: (Math.random() - .5) * 26, y: (Math.random() - .5) * 15, z: -2 - Math.random() * 14, s: .05 + Math.random() * .14, v: 4 + Math.random() * 9 });
      return { t: 0, kind, color, big, small, tag, sparks, portrait: params.portrait || null, dur: kind === 'boss' ? 2.2 : kind === 'super' ? 1.6 : 1.7, done: false };
    },
    update(dt, st) {
      if (st.dead) return;
      st.t += dt;
      for (const p of st.sparks) { p.z += p.v * dt; if (p.z > 6) p.z -= 20; }
      if (st.t >= st.dur && !st.done) { st.done = true; DR.scenes.finish({ played: st.kind }); }
    },
    input(action, down, st) {
      if (st.dead || st.done) return true;
      if (action === 'confirm' || action === 'jump' || action === 'shoot') { st.done = true; DR.scenes.finish({ skipped: true }); }
      return true;
    },
    render(ctx, st) {
      if (st.dead || !R) return;
      const game = document.getElementById('game');
      const t = st.t, D = st.dur;
      const fov = .9, dist = 4.5 / Math.tan(fov / 2);   // a questa distanza il pannello 16×9 riempie lo schermo
      // traiettoria del pannello di gioco
      let rx = 0, ry = 0, rz = 0, z = 0, x = 0, y = 0;
      if (st.kind === 'super') {
        // il gioco si allontana e ruota mentre il ritratto entra in scena
        const a = ease(t / .3), b = easeIn((t - (D - .35)) / .35);
        const k = a * (1 - b);
        rx = -.25 * k; ry = -.5 * k; z = -9 * k; x = 3 * k;
      } else if (st.kind === 'boss') {
        const a = ease(t / .35), b = easeIn((t - (D - .45)) / .45);
        const k = a * (1 - b);
        rx = -.55 * k; ry = .18 * k * Math.sin(t * 1.3); rz = .04 * k * Math.sin(t * 9);
        z = -7 * k; y = -1.2 * k;
      } else {
        const a = ease(t / (D - .2));
        rx = lerp(-.9, 0, a); ry = lerp(.75, 0, a); z = lerp(-26, 0, a); y = lerp(-3, 0, a); x = lerp(6, 0, a);
      }
      const shakeAmt = st.kind === 'boss' && t > .3 && t < D - .5 ? .06 : 0;
      R.begin({ eye: [Math.sin(t * 37) * shakeAmt, Math.cos(t * 41) * shakeAmt, dist], target: [0, 0, 0], fov, fogColor: '#05060c', fogNear: 30, fogFar: 80,
        post: { bloom: 1.1, threshold: .66, vignette: .5, saturation: 1.15, contrast: 1.06, aberration: 1.2, grain: .04 } });
      // fasci di luce rotanti dietro il pannello
      const rays = st.kind === 'boss' ? 12 : 8;
      for (let i = 0; i < rays; i++) {
        const ang = i / rays * TAU + t * (st.kind === 'boss' ? .9 : .5);
        R.quad(ray, [0, 0, -9], 2.2, 40, { rotZ: ang, color: st.color, additive: true, alpha: .2 * Math.min(1, t * 3) });
      }
      R.quad(glow, [0, 0, -8.5], 30, 30, { color: st.color, additive: true, alpha: .45 * Math.min(1, t * 2) });
      // pannello di gioco
      R.quad(game, [x, y, z], 16, 9, { rotX: rx, rotY: ry, rotZ: rz, dynamic: true, alphaCut: 0 });
      // cornice luminosa del pannello quando è inclinato
      const tilt = Math.abs(rx) + Math.abs(ry);
      if (tilt > .02) R.quad(glow, [x, y, z - .05], 19, 11.5, { rotX: rx, rotY: ry, rotZ: rz, color: st.color, additive: true, alpha: Math.min(.6, tilt) });
      // scintille in volo verso la camera
      for (const p of st.sparks) R.billboard(glow, [p.x, p.y, p.z], p.s * 3, p.s * 3, { color: st.color, additive: true, alpha: .8 });
      // titoli 3D
      if (st.kind === 'super') {
        const inT = ease((t - .08) / .3), outT = easeIn((t - (D - .3)) / .3);
        if (st.portrait && outT < 1) {
          // ritratto 800×960 ritagliato sul busto, in volo dal lato sinistro
          R.quad(st.portrait, [lerp(-14, -3.6, inT) - outT * 6, -.2, 1.5], 5.6, 6.7, { rotY: (1 - inT) * .9 + .18, alpha: 1 - outT, alphaCut: 0 });
        }
        if (outT < 1) {
          R.quad(st.tag, [lerp(10, 2.1, inT), 2.2, 2.2], 3.2, .65, { rotY: -(1 - inT), alpha: 1 - outT });
          R.quad(st.big, [lerp(12, 1.7, inT), 1.1, 2.4], Math.min(6.2, st.big.width / 44), .9, { rotY: -(1 - inT) * 1.2, alpha: 1 - outT });
          if (st.small) R.quad(st.small, [lerp(12, 1.7, inT), .2, 2.2], Math.min(5.8, st.small.width / 56), .4, { alpha: (1 - outT) * inT });
        }
      } else if (st.kind === 'boss') {
        const inT = ease((t - .25) / .35), outT = easeIn((t - (D - .4)) / .4);
        if (inT > 0 && outT < 1) {
          const tz = lerp(-30, 2, inT) + outT * 6;
          R.quad(st.tag, [0, 2.1, tz - .3], 4.4, .8, { rotY: (1 - inT) * 1.4, alpha: 1 - outT });
          R.quad(st.big, [0, .7, tz], Math.min(9, st.big.width / 30), 1.3, { rotY: (1 - inT) * -1.2 + Math.sin(t * 2) * .05, rotX: -.1, alpha: 1 - outT });
          if (st.small) R.quad(st.small, [0, -.5, tz - .2], Math.min(9, st.small.width / 40), .55, { rotY: (1 - inT) * 1.1, alpha: 1 - outT });
        }
      } else {
        const k = ease(t / .5), out = easeIn((t - (D - .35)) / .35);
        const tz = lerp(-14, 1.6, k) + out * 5;
        if (out < 1) {
          R.quad(st.tag, [lerp(-6, 0, k), 1.5, tz], 3.4, .7, { rotY: (1 - k) * 1.2, alpha: 1 - out });
          R.quad(st.big, [lerp(6, 0, k), .3, tz + .2], Math.min(10, st.big.width / 34), 1.05, { rotY: (1 - k) * -1, alpha: 1 - out });
          if (st.small) R.quad(st.small, [0, -.7, tz], Math.min(9, st.small.width / 40), .5, { alpha: (1 - out) * k });
        }
      }
      R.end();
    },
    end() {
      if (R) R.canvas.style.display = 'none';
    }
  });
})();
