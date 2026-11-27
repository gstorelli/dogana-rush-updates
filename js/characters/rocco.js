/* DOGANA RUSH — Rocco, assistente doganale ex Croce Rossa.
   Bulloniera fissa (niente armi da ufficio né mascara), telecomandi al posto
   della cipria, Rancore che sale coi colpi subiti e potenzia le viti, borsa
   Croce Rossa una volta per livello, regalie che lo calmano.
   Gli hook ricevono il giocatore e `G` = DR.game (API del motore). */
(function () {
  'use strict';
  DR.characters.register({
    id: 'rocco',
    name: 'ROCCO', fullName: 'Rocco', role: 'Assistente Doganale · ex Croce Rossa',
    female: false,
    hp: 126, speed: .9, weapon: 'bolt', grenades: 6,
    bullet: 'bolt', grenadeName: 'TELECOMANDO', ammoLabel: 'VITI',
    weaponLabel: 'BULLONIERA', grenadeLabel: 'TELECOM.',
    color: '#9fd7ff',
    nameColor: '#9fd7ff',
    dmgTaken: .9,
    canSwitchWeapon: false,
    switchBlocked: 'BULLONIERA SEMPRE CARICA — NIENTE MASCARA PER ROCCO',
    muzzle: { x: 36, y: -41, upX: 27, upY: -76, crouchY: -30 },
    grenade: {
      kind: 'remote', cd: .62, vx: 205, life: 1.25,
      empty: 'TELECOMANDI ESAURITI — CERCA UN COLLEGA',
      respawnMin: 4
    },
    // Rocco non usa le armi da ufficio: le converte in telecomandi.
    pickupMap: {
      grenade: 'telecomando', mascara: 'pensierino', health: 'panino',
      timbro: 'telecomando', scontrinoGun: 'telecomando', spritzGun: 'telecomando'
    },
    enemyAttitude: { finanziere: 1.08, pretender: .94 },
    super: {
      name: 'CAMBIO CANALE TOTALE', sub: 'Tutti i telecomandi del porto, insieme', color: '#9fd7ff',
      shout: 'Tutti i canali, adesso!', words: ['CANALE 5!', 'TELEGIORNALE!', 'ZAPPING!', 'NO SEGNALE!', 'TELEVENDITA!']
    },
    hud: {
      face: 'roccoFace', portraitFrame: true, ammoLabel: 'VITI', weaponIcon: 'bolt', weaponLabel: 'BULLONIERA',
      grenadeIcon: 'remote', grenadeLabel: 'TELECOM.', panel: '#9fd7ff', fixedWeapon: true, angerMeter: true,
      hint: 'Z BULLONIERA  ·  X SALTA  ·  C TELECOMANDO  ·  P PAUSA'
    },
    ui: {
      loadoutLabel: 'DOTAZIONE DA CAMPO <span>DI ROCCO</span>',
      loadoutAria: 'Dotazione di Rocco',
      gear: [
        ['BULLONIERA', 'Viti e bulloni ad alta velocità'],
        ['TELECOMANDO', 'Lancio + cambio canale stordente'],
        ['CROCE ROSSA', 'Borsa medica, una volta per livello']
      ],
      briefing: '<p><strong>Ore 08:00. Molo San Nicola.</strong> Rocco è qui per due motivi: il pesce della mensa e la pratica che nessuno vuole firmare.</p><p>Ex Croce Rossa, assistente doganale, permaloso certificato. Ha una bulloniera e un telecomando. E pretende una regalia.</p>',
      controls: 'A / D MUOVI · Z BULLONIERA · X SALTA · C TELECOMANDO',
      briefingVoice: ['rocco', 'Rocco. Assistente doganale, ex Croce Rossa. E ho una lista di regalie.'],
      selectVoice: ['rocco', 'Rocco. Assistente doganale, ex Croce Rossa. E ho una lista di regalie.'],
      respawnToast: 'RIMPIAZZO OPERATIVO — BULLONIERA CARICA'
    },
    lines: {
      ranks: ['ISPETTORE', 'FUNZIONARIO'],
      health: [
        ['ESPRESSO DOPPIO', 'Energia ripristinata. Il porto può attendere.', 'health'],
        ['BORRACCIA DOGANALE', 'Acqua, sali e orgoglio. Rocco approva.', 'pickup_health2']
      ],
      caffe: ['pickup_caffe1', 'Caffè doppio: scatto e mira sveglia per 6 secondi.'],
      timbro: 'pickup_timbro2',
      scontrino: 'pickup_scontrino1',
      socialBarks: false,
      gameoverPort: 'Il porto ha vinto questa volta. Rocco chiede una regalia e una seconda possibilità.',
      victoryTail: ' Rocco ora pretende la regalia promessa e un pesce per la nipotina.',
      victoryQuote: '«La pratica è chiusa. Il pesce, per la nipotina, resta un diritto.»',
      victoryVoice: ['victory_finale_rocco', 'Missione completata! Tutti i boss sono in archivio. Rocco ora pretende la regalia!']
    },
    hooks: {
      // Bulloniera: sempre la stessa arma, il Rancore aggiunge danno.
      fire(p, m, G) {
        const vx = p.aimUp ? 0 : p.aimDown && !p.onGround ? p.facing * 350 : p.facing * 640;
        const vy = p.aimUp ? -540 : p.aimDown && !p.onGround ? 390 : 0;
        if (p.anger > 0 && G.state.playtest && G.state.playtest.rocco) G.state.playtest.rocco.angerShots++;
        G.state.bullets.push({
          kind: 'bolt', x: m.x, y: m.y, vx, vy, life: .9,
          damage: 15 + (p.anger || 0) * 2, heavy: false, w: 5, h: 5, rot: 0, spin: p.facing * 14, trail: 0
        });
        p.fireCd = .245;
        p.recoil = Math.min(1, p.recoil + .32);
        p.muzzle = .07;
        G.addParticle({ type: 'muzzle', x: m.x, y: m.y, vx: 0, vy: 0, life: .06, size: 1, img: G.Art.icons.muzzleGold, world: true, dir: p.facing });
        G.state.shots++;
        G.sound.shoot(false);
        return true;
      },
      grenadeThrown(p, G) {
        G.addParticle({ type: 'text', x: p.x, y: p.y - 72, vx: 0, vy: -26, life: .7, size: 5, color: '#9fd7ff', text: 'CAMBIO CANALE!', gravity: 0 });
        if (Math.random() < .65) G.sound.say('rocco_remote', 'Cambio canale!', { priority: 1, subtitle: false });
      },
      damaged(p, taken, G) {
        p.anger = Math.min(3, (p.anger || 0) + 1);
        p.angerTime = 6;
        const pt = G.state.playtest;
        if (pt && pt.rocco) pt.rocco.angerPeak = Math.max(pt.rocco.angerPeak, p.anger);
        if (p.anger === 1) G.playerBark('rocco_angry', 'Permaloso io? Adesso ti faccio vedere.', { priority: 1 });
      },
      // Borsa Croce Rossa: una volta per livello sotto il 30% di energia.
      update(p, dt, G) {
        if (p.redCrossUsed || p.health <= 0 || p.health >= p.maxHealth * .3) return;
        p.redCrossUsed = true;
        const pt = G.state.playtest;
        if (pt && pt.rocco) pt.rocco.redCross++;
        p.health = Math.min(p.maxHealth, p.health + 26);
        G.announce('BORSA CROCE ROSSA', 'Rocco si medica da solo. Non è ancora finita.', null, '#ff6b7a', 2.2);
        G.playerBark('rocco_croce', 'Croce Rossa, borsa pronta. Non è ancora finita.', { priority: 2, force: true });
      },
      enemyKilled(p, e, G) {
        if (Math.random() < .3) G.spawnPickupAt('pensierino', e.x + G.rand(-8, 8));
      },
      // Un mascara raccolto (es. drop già a terra) diventa un pensierino rivenduto.
      collect(p, it, G) {
        if (it.type !== 'mascara') return false;
        p.regalia = (p.regalia || 0) + 1;
        p.health = Math.min(p.maxHealth, p.health + 18);
        G.announce('PENSIERINO', 'Rocco incassa il trucco e lo rivende. La nipotina approva.', null, '#9fd7ff', 2.1);
        return true;
      }
    }
  });
})();
