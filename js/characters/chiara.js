/* DOGANA RUSH — Chiara, manager in carriera (v3, Fase 1).
   Agile e fragile: puntatore laser perforante, slide deck che stordisce
   in area, salto alto e TACCO A SPILLO (Giù + Salto in aria) che schianta
   a terra chi le sta sotto. Raccoglie le armi da ufficio come Adele; il
   mascara per lei diventa materiale per altre slide.
   Arte procedurale in js/art/chiara-art.js; voci via TTS finché non ci
   sono clip registrate (ttsBubbles: il fumetto resta anche senza MP3). */
(function () {
  'use strict';
  const RED = '#ff3046';

  DR.characters.register({
    id: 'chiara',
    name: 'CHIARA', fullName: 'Chiara', role: 'Direzione Strategica',
    tagline: 'SPLENDIDA P.O.',
    bio: 'Tailleur, tacco dodici e un’agenda che non perdona.',
    female: true,
    hp: 90, speed: 1.15, jump: 1.1, weapon: 'laser', grenades: 6,
    bullet: 'laser', grenadeName: 'SLIDE DECK', ammoLabel: 'KPI',
    weaponLabel: 'LASER', grenadeLabel: 'SLIDE',
    color: '#ff6f86',
    nameColor: '#f4d98c',
    dmgTaken: 1,
    canSwitchWeapon: false,
    switchBlocked: 'IL PUNTATORE NON SI DELEGA — RACCOGLI UN’ARMA D’UFFICIO',
    ttsBubbles: true,
    // Punta del puntatore negli sprite PNG (unità sprite, piedi = 0), misurata sui frame
    // generati; l'arte procedurale di ripiego ha la mano poco più in basso.
    muzzle: { x: 24, y: -58, upX: 6, upY: -73, crouchY: -34 },
    grenade: {
      kind: 'deck', custom: true, cd: .55, vx: 235, life: .9, spin: 9, smoke: '#d9efff',
      empty: 'SLIDE FINITE — CHIEDI UN TEMPLATE AL BANCHETTO',
      respawnMin: 4
    },
    pickupMap: { mascara: 'grenade' },
    enemyAttitude: { boomer: 1.06, utente: .95 },
    super: {
      name: 'RIUNIONE D’EMERGENZA', sub: 'Tutti convocati. Ordine del giorno: voi.', color: '#ff6f86',
      shout: 'Riunione d’emergenza. Tutti convocati. Adesso.', words: ['LICENZIATO!', 'ESUBERO!', 'FUORI BUDGET!', 'RIORGANIZZATO!', 'SLIDE 47!']
    },
    hud: {
      face: 'chiaraFace', ammoLabel: 'KPI', weaponIcon: 'laser', weaponLabel: 'LASER',
      grenadeIcon: 'deck', grenadeLabel: 'SLIDE', panel: '#f4d98c',
      hint: 'Z LASER  ·  X SALTA  ·  GIÙ+X IN ARIA TACCO  ·  C SLIDE  ·  P PAUSA'
    },
    ui: {
      loadoutLabel: 'KIT DIRIGENZIALE <span>DI CHIARA</span>',
      loadoutAria: 'Kit dirigenziale di Chiara',
      gear: [
        ['PUNTATORE LASER', 'Raggio perforante, attraversa tre nemici'],
        ['SLIDE DECK', 'Quarantasette slide: stordiscono in area'],
        ['TACCO A SPILLO', 'Giù + Salto in aria: schianto a terra']
      ],
      briefing: '<p><strong>Ore 08:00. Molo San Nicola.</strong> Chiara arriva dalla Direzione Strategica con un tablet, un caffè e una convinzione: il porto non è un problema, è un’opportunità di efficientamento.</p><p>Ha dieci minuti tra due call. Puntatore laser in mano, tacco dodici ai piedi. I pretendenti non sono nel budget.</p>',
      controls: 'A / D MUOVI · Z LASER · X SALTA · GIÙ+X IN ARIA TACCO · C SLIDE',
      briefingVoice: ['chiara_brief', 'Chiara, Direzione Strategica. Ho dieci minuti tra due call: facciamoli bastare.'],
      selectVoice: ['chiara_select', 'Chiara. Direzione Strategica. Allineiamoci dopo: adesso si spara.'],
      respawnToast: 'RIMPIAZZO OPERATIVO — PUNTATORE CARICO'
    },
    lines: {
      ranks: ['DIRETTRICE', 'DIRIGENTE'],
      health: [
        ['ESPRESSO AL VOLO', 'Tra una call e l’altra. Energia ripristinata.', null],
        ['SMOOTHIE DETOX', 'Zenzero, curcuma e rancore. Chiara riparte.', null]
      ],
      caffe: [null, 'Caffè doppio: agenda compressa, passo accelerato.'],
      timbro: null,
      scontrino: null,
      weaponBack: 'il puntatore',
      socialBarks: true,
      gameoverPort: 'Il porto ha respinto la proposta. Chiara riconvoca la riunione per domattina alle otto. In presenza.',
      victoryTail: ' Chiara ha già convocato la riunione di chiusura progetto: durata prevista quattro ore, buffet escluso.',
      victoryQuote: '«Obiettivi raggiunti, budget rispettato, tacchi intatti. Il prossimo trimestre lo chiudiamo in Europa.»',
      victoryVoice: ['victory_finale_chiara', 'Missione completata! Tutti i boss sono in archivio. Chiara chiude il progetto in anticipo e sotto budget.']
    },
    barks: {
      starts: [
        ['chiara_start1', 'Obiettivo del trimestre: liberare il porto. Deadline: adesso.'],
        ['chiara_start2', 'Ho dieci minuti tra due call. Bastano e avanzano.'],
        ['chiara_po', 'Splendida P.O., Posizione Organizzativa. Oggi organizzo il porto. E anche voi.']
      ],
      idle: [
        ['chiara_idle1', 'Questo molo non ha una roadmap. Gliela porto io.'],
        ['chiara_idle2', 'Non è un attacco. È un feedback costruttivo.'],
        ['chiara_idle3', 'Allineiamoci: voi scappate, io sparo.'],
        ['chiara_idle4', 'Mandatemi tutto via mail. Preferibilmente prima di cadere.'],
        ['chiara_idle5', 'Tacco dodici, KPI al cento per cento.'],
        ['chiara_idle6', 'Quick win: un pretendente in meno.'],
        ['chiara_idle7', 'Ho prenotato la sala riunioni del porto. Per i vostri esuberi.'],
        ['chiara_idle8', 'Il polpo ha otto braccia e zero deleghe. Tipico.']
      ],
      lows: [
        ['chiara_low1', 'Mi avete rovinato il tailleur. Finisce nella valutazione annuale.'],
        ['chiara_low2', 'Sono in riserva. Ma la pazienza è finita prima.']
      ],
      boss: ['chiara_boss', 'Ho preparato una presentazione sul suo licenziamento. Sono quarantasette slide.'],
      bossExtra: [
        ['chiara_boss2', 'Mettiamo in agenda la sua sconfitta. Ho uno slot alle undici.'],
        ['chiara_boss3', 'Lei è un rischio non mitigato. Procedo con la mitigazione.']
      ],
      clear: ['chiara_clear', 'Obiettivo raggiunto. Lo metto nel report.'],
      clearExtra: [
        ['chiara_clear2', 'Chiudiamo il punto e passiamo al prossimo ordine del giorno.'],
        ['chiara_clear3', 'Ottimo lavoro, team. Il team sono io.']
      ]
    },
    art: {
      frames: () => window.ChiaraArt.buildFrames(),
      face: (frames) => window.ChiaraArt.buildFace(frames.idle[0]),
      portrait: () => window.ChiaraArt.buildPortrait(),
      icons: () => window.ChiaraArt.buildIcons()
    },
    hooks: {
      // Puntatore laser: raggio veloce che attraversa fino a 3 nemici.
      fire(p, m, G) {
        if (p.weapon !== 'laser') return false; // armi da ufficio: comportamento standard
        let vx, vy;
        if (p.aimUp) { vx = 0; vy = -900; }
        else if (p.aimDown && !p.onGround) { vx = p.facing * 560; vy = 700; }
        else { vx = p.facing * 900; vy = 0; }
        G.state.bullets.push({
          kind: 'laser', custom: true, x: m.x, y: m.y, vx, vy, life: .42,
          damage: 8, pierce: 2, heavy: false, w: 3, h: 3, trail: 0, trailColor: RED
        });
        p.fireCd = .15;
        p.recoil = Math.min(1, p.recoil + .12);
        p.muzzle = .05;
        G.addParticle({ type: 'muzzle', x: m.x, y: m.y, vx: 0, vy: 0, life: .05, size: 1, img: G.Art.icons.muzzlePink, world: true, dir: p.facing });
        G.state.shots++;
        G.sound.shoot(false);
        return true;
      },
      drawBullet(ctx, b, x, y) {
        const len = Math.hypot(b.vx, b.vy) || 1;
        const dx = b.vx / len, dy = b.vy / len;
        ctx.save();
        ctx.globalAlpha = .35;
        ctx.strokeStyle = RED;
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(x - dx * 18, y - dy * 18); ctx.lineTo(x, y); ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#ffd0d6';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(x - dx * 14, y - dy * 14); ctx.lineTo(x, y); ctx.stroke();
        ctx.restore();
        return true;
      },
      drawGrenade(ctx, gr) {
        // una slide che vortica: cornice bianca, titolo blu, mini istogramma
        ctx.fillStyle = '#1b1222';
        ctx.fillRect(-9, -7, 18, 14);
        ctx.fillStyle = '#f6efe2';
        ctx.fillRect(-8, -6, 16, 12);
        ctx.fillStyle = '#3a6fd8';
        ctx.fillRect(-8, -6, 16, 3);
        ctx.fillStyle = '#ff6f86';
        ctx.fillRect(-6, 1, 2, 4);
        ctx.fillStyle = '#ffc84b';
        ctx.fillRect(-3, -1, 2, 6);
        ctx.fillStyle = '#51c7a9';
        ctx.fillRect(0, -2, 2, 7);
        ctx.fillRect(3, 0, 2, 5);
        return true;
      },
      grenadeExplode(gr, G) {
        if (gr.kind !== 'deck') return false;
        const x = gr.x, y = gr.y - 7;
        G.sound.powder();
        G.explodeAt(x, y, 30, false);
        G.addRing(x, y, '#d9efff', 70, .5);
        G.triggerScreenFlash();
        G.shake(4);
        for (let i = 0; i < 12; i++) {
          G.addParticle({
            type: 'paper', x: x + G.rand(-10, 10), y: y + G.rand(-10, 6),
            vx: G.rand(-150, 150), vy: G.rand(-210, -60), gravity: 380,
            life: 1, maxLife: 1, size: G.rand(3, 4.5),
            color: G.choose(['#f6efe2', '#d9efff', '#ffffff']), rot: G.rand(0, 6.28), spin: G.rand(-10, 10)
          });
        }
        G.addParticle({ type: 'text', x, y: y - 20, vx: 0, vy: -32, life: 1, size: 6, color: '#d9efff', text: 'SLIDE ' + Math.floor(G.rand(2, 47)) + ' DI 47', gravity: 0 });
        G.damageArea(x, y, { rx: 96, ry: 100, damage: 18, heavy: true, stun: 3.2, bossDamage: 30, bossStun: 1.4 });
        return true;
      },
      // Tacco a spillo: in aria, Giù + Salto → picchiata e schianto a terra.
      airJump(p, G) {
        if (p.stomping || p.stompUsed || !G.input.down) return;
        p.stomping = true;
        p.stompUsed = true;
        p.vy = 660;
        p.vx *= .3;
        G.addParticle({ type: 'text', x: p.x, y: p.y - 74, vx: 0, vy: -20, life: .6, size: 6, color: '#ff6f86', text: 'TACCO!', gravity: 0 });
      },
      update(p, dt, G) {
        if (p.onGround) {
          if (p.stomping) {
            p.stomping = false;
            const hit = G.damageArea(p.x, p.y - 12, { rx: 60, ry: 58, damage: 26, stun: 1.3, bossDamage: 22 });
            G.addRing(p.x, p.y - 4, '#ff6f86', 46, .35);
            for (let i = 0; i < 8; i++) G.smokePuff(p.x + G.rand(-24, 24), p.y - 3, '#e8d9cc', 7);
            G.shake(hit ? 7 : 4);
            G.sound.land();
            if (hit) G.comicWord(p.x, p.y - 60, 'CRACK!');
          }
          p.stompUsed = false;
        }
      },
      collect(p, it, G) {
        if (it.type !== 'grenade') return false;
        p.grenades = Math.min(15, p.grenades + 3);
        G.announce('SLIDE +3', 'Template aziendale nuovo di zecca. Font Calibri, purtroppo.', null, '#d9efff', 2);
        return true;
      }
    }
  });
})();
