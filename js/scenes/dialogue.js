/* DOGANA RUSH — motore dei dialoghi (v3, scena DR.scenes 'dialogue').

   Riquadro in basso con ritratto grande, targhetta del parlante, testo a
   macchina da scrivere e indicatore di avanzamento. Il protagonista parla a
   sinistra, gli altri (boss, Centrale operativa) a destra.

     DR.scenes.play('dialogue', { lines: [ ['player', 'Testo…'], ['octo', 'Blub.'] ] })

   Parlanti: 'player' (il personaggio in uso) o un id di DR.story.speakers.
   Salto/Sparo/Invio: completa la riga o passa alla successiva; C salta tutto.
   Le battute con { voice: 'chiave' } usano la clip o il TTS di SoundEngine. */
(function () {
  'use strict';
  const BOX = { x: 20, y: 252, w: 600, h: 96 };
  const CPS = 52;                               // caratteri al secondo

  // ritratto della Centrale operativa: cuffia con microfono su sfondo radar
  let centrale = null;
  function centralePortrait() {
    if (centrale) return centrale;
    const c = document.createElement('canvas'); c.width = 96; c.height = 112;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(48, 56, 4, 48, 56, 70);
    grd.addColorStop(0, '#1d4a3c'); grd.addColorStop(1, '#08130f');
    g.fillStyle = grd; g.fillRect(0, 0, 96, 112);
    g.strokeStyle = 'rgba(81,199,169,.35)';
    for (let r = 14; r < 70; r += 14) { g.beginPath(); g.arc(48, 56, r, 0, Math.PI * 2); g.stroke(); }
    g.strokeStyle = '#51c7a9'; g.lineWidth = 6;
    g.beginPath(); g.arc(48, 58, 26, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
    g.fillStyle = '#1b1222'; g.fillRect(16, 54, 14, 24); g.fillRect(66, 54, 14, 24);
    g.fillStyle = '#51c7a9'; g.fillRect(18, 56, 10, 20); g.fillRect(68, 56, 10, 20);
    g.strokeStyle = '#51c7a9'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(24, 76); g.quadraticCurveTo(28, 96, 46, 92); g.stroke();
    g.fillStyle = '#ffc84b'; g.fillRect(44, 88, 8, 6);
    g.font = '8px "Press Start 2P", monospace'; g.fillStyle = '#51c7a9'; g.textAlign = 'center';
    g.fillText('RADIO', 48, 106);
    return c;
  }

  function portraitFor(id, characterId) {
    const Art = window.Art || {};
    const who = id === 'player' ? characterId : id;
    const sp = DR.story && DR.story.speakers[who];
    if (sp && sp.portrait) {
      try {
        const p = sp.portrait(Art);
        if (p) return { img: p, crop: typeof sp.crop === 'function' ? sp.crop(p) : (sp.crop || null) };
      } catch (e) { /* ritratto facoltativo */ }
    }
    if (Art.portraitImages && Art.portraitImages[who]) return { img: Art.portraitImages[who], crop: [140, 40, 520, 600] };
    if (who === 'centrale') return { img: centralePortrait(), crop: null };
    return null;
  }

  function nameFor(id, characterId) {
    if (id === 'player') return (DR.characters.get(characterId) || {}).name || 'TU';
    const sp = DR.story && DR.story.speakers[id];
    return sp ? sp.name : String(id).toUpperCase();
  }
  function colorFor(id, characterId) {
    if (id === 'player') return (DR.characters.get(characterId) || {}).color || '#ffc84b';
    const sp = DR.story && DR.story.speakers[id];
    return (sp && sp.color) || '#ff5b9d';
  }

  // a capo per larghezza in pixel con il font del riquadro
  function wrap(ctx, text, maxW) {
    const words = text.split(' ');
    const lines = [];
    let cur = '';
    for (const w of words) {
      const t = cur ? cur + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; }
      else cur = t;
    }
    if (cur) lines.push(cur);
    return lines;
  }

  DR.scenes.register({
    id: 'dialogue',
    start(params) {
      const G = DR.game;
      const characterId = (G && G.state && G.state.character) || 'adele';
      const lines = (params.lines || []).filter((l) => l && l[1]);
      if (!lines.length) { setTimeout(() => DR.scenes.finish({ empty: true }), 0); return { dead: true }; }
      const st = { lines, i: -1, shown: 0, t: 0, characterId, fade: 0, done: false, key: params.key || null };
      next(st);
      return st;
    },
    update(dt, st) {
      if (st.dead) return;
      st.t += dt;
      st.fade = Math.min(1, st.fade + dt * 5);
      const line = st.lines[st.i];
      if (line) st.shown = Math.min(line[1].length, st.shown + CPS * dt);
      // battuta doppiata: finita la voce (e il testo), si passa da soli alla successiva
      if (line && st.voiced && st.shown >= line[1].length) {
        const S = DR.game && DR.game.sound;
        if (S && S.voiceBusy && S.voiceBusy()) st.idle = 0;
        else if ((st.idle = (st.idle || 0) + dt) > .55) next(st);
      }
    },
    input(action, down, st) {
      if (st.dead || st.done) return true;
      if (action === 'grenade') { end(st, { skipped: true }); return true; }
      if (action === 'confirm' || action === 'jump' || action === 'shoot') {
        const line = st.lines[st.i];
        if (line && st.shown < line[1].length) st.shown = line[1].length;
        else next(st);
      }
      return true;
    },
    render(ctx, st) {
      if (st.dead) return;
      const line = st.lines[st.i];
      if (!line) return;
      const [speaker, text] = line;
      const left = speaker === 'player';
      const col = colorFor(speaker, st.characterId);
      ctx.save();
      ctx.globalAlpha = .35 * st.fade;
      ctx.fillStyle = '#05060c';
      ctx.fillRect(0, 0, 640, 360);
      ctx.globalAlpha = st.fade;
      // ritratto grande sopra il riquadro, dal lato del parlante
      const p = portraitFor(speaker, st.characterId);
      const pw = 104, ph = 124;
      const px = left ? BOX.x + 6 : BOX.x + BOX.w - pw - 6;
      const py = BOX.y - ph + 18;
      if (p) {
        ctx.fillStyle = '#0b0812';
        ctx.fillRect(px - 2, py - 2, pw + 4, ph + 4);
        ctx.imageSmoothingEnabled = true;
        if (p.crop) ctx.drawImage(p.img, p.crop[0], p.crop[1], p.crop[2], p.crop[3], px, py, pw, ph);
        else ctx.drawImage(p.img, px, py, pw, ph);
        ctx.imageSmoothingEnabled = false;
        ctx.strokeStyle = col; ctx.lineWidth = 2;
        ctx.strokeRect(px - 1, py - 1, pw + 2, ph + 2);
      }
      // riquadro del testo
      ctx.fillStyle = 'rgba(6,8,16,.94)';
      ctx.fillRect(BOX.x, BOX.y, BOX.w, BOX.h);
      ctx.strokeStyle = col; ctx.lineWidth = 2;
      ctx.strokeRect(BOX.x + 1, BOX.y + 1, BOX.w - 2, BOX.h - 2);
      // targhetta del nome
      const name = nameFor(speaker, st.characterId);
      ctx.font = '8px "Press Start 2P", monospace';
      const nw = ctx.measureText(name).width + 16;
      const nx = left ? BOX.x + pw + 18 : BOX.x + BOX.w - pw - 18 - nw;
      ctx.fillStyle = col;
      ctx.fillRect(nx, BOX.y - 10, nw, 16);
      ctx.fillStyle = '#1b1222';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillText(name, nx + 8, BOX.y - 1);
      // testo a macchina
      ctx.font = '15px "VT323", monospace';
      ctx.fillStyle = '#fff8e7';
      ctx.textBaseline = 'top';
      const tx = left ? BOX.x + pw + 18 : BOX.x + 16;
      const tw = BOX.w - pw - 36;
      const visible = text.slice(0, Math.floor(st.shown));
      const rows = wrap(ctx, text, tw);
      let used = 0;
      rows.slice(0, 4).forEach((row, r) => {
        const part = visible.slice(used, used + row.length);
        used += row.length + 1;
        ctx.fillText(part, tx, BOX.y + 14 + r * 18);
      });
      // avanzamento
      ctx.font = '7px "Press Start 2P", monospace';
      ctx.fillStyle = 'rgba(255,248,231,.6)';
      ctx.textAlign = 'right';
      if (st.shown >= text.length && Math.floor(st.t * 3) % 2 === 0) ctx.fillText('▼', BOX.x + BOX.w - 12, BOX.y + BOX.h - 14);
      ctx.fillText('C SALTA', BOX.x + BOX.w - 28, BOX.y + BOX.h - 14);
      ctx.restore();
    }
  });

  function next(st) {
    st.i++;
    st.shown = 0;
    const line = st.lines[st.i];
    if (!line) { end(st, { completed: true }); return; }
    const opts = line[2] || {};
    // voce: chiave esplicita, oppure la clip registrata del copione (dlg_<copione>_<personaggio>_<n>)
    const auto = st.key && 'dlg_' + st.key.replace('.', '_') + '_' + st.characterId + '_' + st.i;
    const voice = opts.voice || (auto && window.VOICE_MANIFEST && window.VOICE_MANIFEST[auto] ? auto : null);
    try {
      const S = DR.game && DR.game.sound;
      st.idle = 0;
      st.voiced = !!(S && voice && S.say(voice, line[1], { force: true, priority: 3, subtitle: false }));
      if (!voice && S && S.uiMove && st.i > 0) S.uiMove();
    } catch (e) { /* audio facoltativo */ }
  }
  function end(st, result) {
    if (st.done) return;
    st.done = true;
    // saltato il dialogo, la battuta in corso non continua a parlare sopra il gioco
    if (result && result.skipped) { try { DR.game.sound._stopVoice(); DR.game.sound.clearVoiceQueue(); } catch (e) { /* audio facoltativo */ } }
    DR.scenes.finish(result);
  }
})();
