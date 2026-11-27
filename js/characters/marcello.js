/* DOGANA RUSH — Marcello, economista quantitativo (v3).
   Caricatura bonaria del personaggio pubblico: solo il nome, il ruolo e la
   passione per numeri, modelli e digitalizzazione. Niente simboli
   istituzionali, niente vicende giudiziarie o politiche.
   - FORMULE: equazioni di gesso che convergono dolcemente sul nemico più
     vicino davanti a lui ("il modello converge").
   - GRAFICO DELLO SPREAD (granata): un grafico che corre a terra con picchi
     di volatilità; ogni picco colpisce chi ci sta sopra.
   - MODELLO PREDITTIVO (passivo): mostra in anticipo la traiettoria dei
     proiettili nemici.
   Sprite e ritratto Qwen in assets/; voce Fish Audio in assets/voice/v3. */
(function () {
  'use strict';
  const CHALK = '#e8f5e9';
  const GREEN = '#8fd18a';
  const GLYPHS = ['∑', '∫', 'σ', 'Δ', 'π', '∂', 'μ', 'β'];

  function icon(draw) {
    const c = document.createElement('canvas');
    c.width = 22; c.height = 22;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    draw(g);
    return c;
  }

  DR.characters.register({
    id: 'marcello',
    name: 'MARCELLO', fullName: 'Marcello', role: 'Economista quantitativo',
    tagline: 'I NUMERI NON MENTONO',
    bio: 'Modelli, grafici e una fiducia incrollabile nella digitalizzazione.',
    female: false,
    hp: 110, speed: .95, jump: 1, weapon: 'formula', grenades: 5,
    bullet: 'formula', grenadeName: 'SPREAD', ammoLabel: 'TEOREMI',
    weaponLabel: 'FORMULE', grenadeLabel: 'SPREAD',
    color: GREEN,
    nameColor: '#d9f2e6',
    dmgTaken: .95,
    canSwitchWeapon: false,
    switchBlocked: 'IL MODELLO È UNO SOLO — RACCOGLI UN’ARMA D’UFFICIO',
    ttsBubbles: true,
    // Punta del pennarello negli sprite (unità sprite, piedi = 0).
    muzzle: { x: 33, y: -50, upX: 11, upY: -76, crouchY: -34 },
    grenade: {
      kind: 'spread', custom: true, cd: .7, vx: 190, life: .85, spin: 5, smoke: '#cfe9cf',
      empty: 'GRAFICI FINITI — SERVE UN NUOVO DATASET',
      respawnMin: 3
    },
    pickupMap: { mascara: 'grenade' },
    enemyAttitude: { utente: 1.05, boomer: .97 },
    super: {
      name: 'RIFORMA DIGITALE', sub: 'Il porto diventa un foglio di calcolo', color: GREEN,
      shout: 'Riforma digitale. Da oggi è tutto un foglio di calcolo.', words: ['#RIF!', '#DIV/0!', 'OTTIMIZZATO!', 'DIGITALIZZATO!', '=SOMMA()']
    },
    hud: {
      face: 'marcelloFace', ammoLabel: 'TEOREMI', weaponIcon: 'formula', weaponLabel: 'FORMULE',
      grenadeIcon: 'spread', grenadeLabel: 'SPREAD', panel: GREEN,
      hint: 'Z FORMULE  ·  X SALTA  ·  C SPREAD  ·  P PAUSA  ·  TRAIETTORIE PREVISTE ATTIVE'
    },
    ui: {
      loadoutLabel: 'MODELLO QUANTITATIVO <span>DI MARCELLO</span>',
      loadoutAria: 'Modello quantitativo di Marcello',
      gear: [
        ['FORMULE', 'Equazioni di gesso che convergono sul bersaglio'],
        ['GRAFICO DELLO SPREAD', 'Picchi di volatilità che corrono a terra'],
        ['MODELLO PREDITTIVO', 'Vede in anticipo i proiettili nemici']
      ],
      briefing: '<p><strong>Ore 08:00. Molo San Nicola.</strong> Marcello arriva con un pennarello, una cartella di grafici e un’idea fissa: anche questo porto si può modellizzare.</p><p>Ha già stimato tutto: pretendenti, code, polpi. Per lui sono solo rumore statistico. Il modello converge; i nemici, un po’ meno.</p>',
      controls: 'A / D MUOVI · Z FORMULE · X SALTA · C SPREAD',
      briefingVoice: ['marcello_brief', 'Marcello. Ho un modello per questo porto, e i numeri non mentono.'],
      selectVoice: ['marcello_select', 'Marcello. Prima i dati, poi le opinioni. Andiamo.'],
      respawnToast: 'RIMPIAZZO OPERATIVO — MODELLO RICALIBRATO'
    },
    lines: {
      ranks: ['DIRETTORE', 'DIRIGENTE'],
      health: [
        ['ESPRESSO RISTRETTO', 'Energia ripristinata. Il trend torna positivo.', null],
        ['BILANCIO IN ATTIVO', 'Salute recuperata: margine di sicurezza ripristinato.', null]
      ],
      caffe: [null, 'Caffè doppio: calcolo accelerato, passo deciso.'],
      timbro: null,
      scontrino: null,
      weaponBack: 'il modello',
      socialBarks: true,
      gameoverPort: 'Il porto ha battuto il modello. Marcello ricalibra i parametri e chiede un altro campione.',
      victoryTail: ' Marcello ha già pubblicato il paper: «Ottimizzazione stocastica delle pratiche doganali».',
      victoryQuote: '«I numeri non mentono. Al massimo, qualche boss.»',
      victoryVoice: ['victory_finale_marcello', 'Missione completata! Tutti i boss sono in archivio. Il modello di Marcello aveva previsto tutto.']
    },
    barks: {
      starts: [
        ['marcello_start1', 'Ho un modello per questo porto. E i numeri non mentono.'],
        ['marcello_start2', 'Prima i dati, poi le opinioni. Andiamo.']
      ],
      idle: [
        ['marcello_idle1', 'Volatilità alta, rendimento atteso eccellente.'],
        ['marcello_idle2', 'Questo molo ha una deviazione standard imbarazzante.'],
        ['marcello_idle3', 'Digitalizziamo tutto. Anche voi.'],
        ['marcello_idle4', 'Non è un’opinione. È una regressione lineare.'],
        ['marcello_idle5', 'Il rischio si misura. Poi si abbatte.'],
        ['marcello_idle6', 'Tre sigma di pretendenti. Statisticamente improbabile.'],
        ['marcello_idle7', 'Lo spread sale. La mia pazienza scende.'],
        ['marcello_idle8', 'Serie storica del polpo: sempre in perdita.']
      ],
      lows: [
        ['marcello_low1', 'Il modello non prevedeva questo danno. Ricalibro.'],
        ['marcello_low2', 'Perdita significativa. Ma il trend resta positivo.']
      ],
      boss: ['marcello_boss', 'Ho calcolato la sua uscita. Probabilità: cento per cento.'],
      bossExtra: [
        ['marcello_boss2', 'Lei è un outlier. E gli outlier si eliminano.'],
        ['marcello_boss3', 'Ecco il mio modello stocastico. Si accomodi.']
      ],
      clear: ['marcello_clear', 'Risultato in linea con le previsioni.'],
      clearExtra: [
        ['marcello_clear2', 'Pratica ottimizzata. Prossimo dataset.'],
        ['marcello_clear3', 'Riforma completata. Nessuno l’ha vista arrivare.']
      ]
    },
    art: {
      icons: () => ({
        formula: icon((g) => {
          g.fillStyle = '#1b1222'; g.fillRect(2, 2, 18, 18);
          g.fillStyle = '#244a2c'; g.fillRect(3, 3, 16, 16);
          g.fillStyle = CHALK;
          g.font = 'bold 15px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText('∑', 11, 12);
        }),
        spread: icon((g) => {
          g.fillStyle = '#1b1222'; g.fillRect(1, 3, 20, 16);
          g.fillStyle = '#f2f6ee'; g.fillRect(2, 4, 18, 14);
          g.strokeStyle = '#e2263f'; g.lineWidth = 2;
          g.beginPath(); g.moveTo(3, 15); g.lineTo(7, 11); g.lineTo(10, 14); g.lineTo(14, 6); g.lineTo(19, 9); g.stroke();
          g.fillStyle = '#9aa3b5'; g.fillRect(2, 17, 18, 1);
        })
      })
    },
    hooks: {
      // Formule: glifo di gesso che converge sul nemico più vicino davanti.
      fire(p, m, G) {
        if (p.weapon !== 'formula') return false;
        let vx, vy;
        if (p.aimUp) { vx = 0; vy = -520; }
        else if (p.aimDown && !p.onGround) { vx = p.facing * 330; vy = 400; }
        else { vx = p.facing * 520; vy = 0; }
        G.state.bullets.push({
          kind: 'formula', custom: true, x: m.x, y: m.y, vx, vy, life: .95,
          damage: 13, heavy: false, w: 7, h: 7, trail: 0, trailColor: CHALK,
          glyph: G.choose(GLYPHS), dir: p.facing, rot: 0
        });
        p.fireCd = .22;
        p.recoil = Math.min(1, p.recoil + .14);
        p.muzzle = .05;
        G.state.shots++;
        G.sound.shoot(false);
        return true;
      },
      updateBullet(b, dt, G) {
        if (b.kind !== 'formula') return;
        b.rot += dt * 6 * b.dir;
        // convergenza: sterza fino a 260°/s verso il nemico vivo più vicino davanti
        let best = null, bd = 260;
        for (const e of G.state.enemies) {
          if (!e.alive) continue;
          const dx = e.x - b.x, dy = (e.y - e.h * .5) - b.y;
          if (Math.sign(dx) !== Math.sign(b.vx || b.dir) && Math.abs(b.vx) > 1) continue;
          const d = Math.hypot(dx, dy);
          if (d < bd) { bd = d; best = { dx, dy }; }
        }
        if (!best) return;
        const sp = Math.hypot(b.vx, b.vy);
        const want = Math.atan2(best.dy, best.dx);
        let cur = Math.atan2(b.vy, b.vx);
        let diff = want - cur;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const turn = 4.5 * dt;
        cur += Math.max(-turn, Math.min(turn, diff));
        b.vx = Math.cos(cur) * sp;
        b.vy = Math.sin(cur) * sp;
      },
      drawBullet(ctx, b, x, y) {
        if (b.kind !== 'formula') return false;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(b.rot * .15);
        ctx.font = 'bold 13px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(143,209,138,.35)';
        ctx.fillText(b.glyph, 1, 1);
        ctx.fillStyle = CHALK;
        ctx.fillText(b.glyph, 0, 0);
        ctx.restore();
        return true;
      },
      drawGrenade(ctx) {
        // cartellina con grafico in caduta libera
        ctx.fillStyle = '#1b1222'; ctx.fillRect(-9, -7, 18, 14);
        ctx.fillStyle = '#c8935a'; ctx.fillRect(-8, -6, 16, 12);
        ctx.fillStyle = '#f2f6ee'; ctx.fillRect(-6, -4, 12, 8);
        ctx.strokeStyle = '#e2263f'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(-5, 3); ctx.lineTo(-2, -1); ctx.lineTo(1, 2); ctx.lineTo(5, -3); ctx.stroke();
        return true;
      },
      // Grafico dello spread: l'onda parte dal punto d'impatto e corre in avanti.
      grenadeExplode(gr, G) {
        if (gr.kind !== 'spread') return false;
        const p = G.state.player;
        G.sound.powder();
        G.explodeAt(gr.x, gr.y - 6, 22, false);
        G.addParticle({ type: 'text', x: gr.x, y: gr.y - 28, vx: 0, vy: -30, life: 1, size: 6, color: '#ff6f86', text: '+' + Math.floor(G.rand(180, 520)) + ' PUNTI BASE', gravity: 0 });
        if (p) (p.spreads || (p.spreads = [])).push({ x: gr.x, dir: Math.sign(gr.vx) || p.facing, t: 0, steps: 0, lastY: G.GROUND - 6 });
        return true;
      },
      update(p, dt, G) {
        if (!p.spreads || !p.spreads.length) return;
        for (const w of p.spreads) {
          w.t += dt;
          while (w.t >= .065 && w.steps < 11) {
            w.t -= .065;
            w.steps++;
            w.x += w.dir * 30;
            // volatilità: picchi alti e bassi, sempre a terra
            const peak = G.GROUND - G.rand(18, 70);
            const n = 6;
            for (let i = 0; i <= n; i++) {
              const k = i / n;
              G.addParticle({ type: 'spark', x: w.x - w.dir * 30 * (1 - k), y: w.lastY + (peak - w.lastY) * k, vx: 0, vy: 0, life: .55, size: 2.2, color: '#ff4d6d', gravity: 0 });
            }
            w.lastY = peak;
            G.addRing(w.x, peak, '#ff8fa3', 14, .25);
            G.damageArea(w.x, G.GROUND - 30, { rx: 26, ry: 70, damage: 11, stun: .6, bossDamage: 9 });
          }
        }
        p.spreads = p.spreads.filter((w) => w.steps < 11);
      },
      // Modello predittivo: tratteggio sulla traiettoria dei proiettili nemici (0,45 s).
      drawWorld(ctx, G) {
        const st = G.state;
        if (!st.eBullets || !st.eBullets.length) return;
        ctx.save();
        ctx.strokeStyle = 'rgba(143,209,138,.55)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        for (const b of st.eBullets) {
          if (!(Math.abs(b.vx || 0) + Math.abs(b.vy || 0))) continue;
          const x = b.x - st.camera.x, y = b.y;
          if (x < -40 || x > G.W + 40) continue;
          const gr = b.gravity || 0;
          ctx.beginPath();
          ctx.moveTo(x, y);
          for (let t = .09; t <= .45; t += .09) ctx.lineTo(x + (b.vx || 0) * t, y + (b.vy || 0) * t + .5 * gr * t * t);
          ctx.stroke();
        }
        ctx.restore();
      },
      collect(p, it, G) {
        if (it.type !== 'grenade') return false;
        p.grenades = Math.min(12, p.grenades + 2);
        G.announce('NUOVO DATASET', 'Due grafici dello spread pronti. Serie storica aggiornata.', null, GREEN, 2);
        return true;
      }
    }
  });
})();
