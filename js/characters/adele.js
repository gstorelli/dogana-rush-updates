/* DOGANA RUSH — Adele (personaggio di default).
   Arsenale make-up: rossetto infinito, mascara gatling a tempo, cipria esplosiva.
   Usa il comportamento standard del motore, quindi niente hook di sparo/danno.
   Essendo il primo registrato, fa da ripiego per testi e battute degli altri. */
(function () {
  'use strict';
  DR.characters.register({
    id: 'adele',
    name: 'ADELE', fullName: 'Adele', role: 'Ufficio Protocollo',
    tagline: 'MILF LEGGENDARIA',
    bio: 'Aspirante TikToker e regina di Instagram, tra una pratica e l’altra.',
    female: true,
    hp: 100, speed: 1, weapon: 'lipstick', grenades: 8,
    bullet: 'lipstick', grenadeName: 'CIPRIA', ammoLabel: 'TRUCCHI',
    weaponLabel: 'ROSSETTO', grenadeLabel: 'CIPRIA',
    color: '#ff90b8',
    nameColor: '#ffc84b',
    dmgTaken: 1,
    canSwitchWeapon: true,
    muzzle: { x: 34, y: -38, upX: 21, upY: -73, crouchY: -28 },
    grenade: {
      kind: 'powder', cd: .48, vx: 220, life: .95,
      empty: 'CIPRIA ESAURITA — CERCA UN BANCHETTO',
      respawnMin: 6
    },
    pickupMap: {},
    // Super: cinematica 3D (js/scenes/cinematics.js, kind 'super') + colpo a tutto schermo.
    super: {
      name: 'DIRETTA VIRALE', sub: 'Tre milioni di visualizzazioni in un colpo solo', color: '#ff5b9d',
      shout: 'Raga, siamo in diretta. Mettete like!', words: ['LIKE!', 'VIRALE!', '#DOGANARUSH', 'CUORICINO!', 'TREND!']
    },
    enemyAttitude: { pretender: 1.04, boomer: .96 },
    hud: {
      face: 'adeleFace', ammoLabel: 'TRUCCHI', weaponIcon: 'lipstick', weaponLabel: 'ROSSETTO',
      grenadeIcon: 'powder', grenadeLabel: 'CIPRIA', panel: '#ffc84b',
      hint: 'Z SPARA  ·  X SALTA  ·  C CIPRIA  ·  H ARMA  ·  P PAUSA'
    },
    ui: {
      loadoutLabel: 'ARSENALE MAKE-UP <span>DI ADELE</span>',
      loadoutAria: 'Arsenale di Adele',
      gear: [
        ['ROSSETTO', 'Pistola laser fucsia'],
        ['MASCARA', 'Gatling inchiostro nero'],
        ['CIPRIA', 'Granata accecante']
      ],
      guideGear: [
        ['ROSSETTO', 'Laser fucsia ad alta cadenza. Munizioni infinite, eleganza no.'],
        ['MASCARA GATLING', 'Inchiostro nero rallentante. Raccogli il potenziamento, poi premi H per alternarlo.'],
        ['CIPRIA ESPLOSIVA', 'Una nuvola rosa accecante. Stordisce i nemici e apre le pratiche.']
      ],
      briefing: '<p><strong>Ore 08:00. Molo San Nicola.</strong> Il porto è bloccato da pretendenti molesti, utenti furiosi e un polpo con problemi di gestione delle code.</p><p>Adele, dall’Ufficio Protocollo, ha una sola direttiva: aprire un varco fino alla Basilica. A colpi di rossetto, se necessario.</p>',
      controls: 'A / D MUOVI · Z SPARA · X SALTA · C CIPRIA',
      briefingVoice: ['briefing', 'Missione uno. Porto franco. Adele, in azione.'],
      selectVoice: ['adele', 'Adele. Ufficio protocollo. Grinta fuori scala.'],
      respawnToast: 'RIMPIAZZO OPERATIVO — ROSSETTO CARICO'
    },
    lines: {
      ranks: ['ISPETTRICE', 'FUNZIONARIA'],
      health: [
        ['ESPRESSO DOPPIO', 'Energia ripristinata. Il porto può attendere.', 'health'],
        ['RIPRESA LAMPO', 'Rossetto salvo, pratica ancora aperta.', 'pickup_health1']
      ],
      caffe: ['pickup_caffe2', 'Caffè doppio: la dogana si sveglia. Filtro incluso.'],
      timbro: 'pickup_timbro1',
      scontrino: 'pickup_scontrino2',
      // Adele commenta ingresso boss e clear con le battute social di PLAYER_BARKS.
      socialBarks: true,
      gameoverPort: 'Il porto ha vinto questa volta. Il rossetto chiede vendetta.',
      victoryTail: ' Adele ha già il reel pronto: #DoganaRush #MilfLeggendaria.',
      victoryQuote: '«Regina di Instagram, regina di Bari, regina della dogana. Non male per una milf leggendaria.»',
      victoryVoice: ['victory_finale', 'Missione completata! Tutti i boss sono in archivio. Da Bari a Roma, da Bruxelles a Pescara fino alla SOGEI: la dogana è salva!']
    }
  });
})();
