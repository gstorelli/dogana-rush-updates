/* DOGANA RUSH — battute dei colleghi anziani (BOOMEROCRAZIA), condivise tra il gioco e
   tools/voice-gen/cartesia-voice.mjs che le doppia.
   - run: dette in corsa da chi arriva di fronte; voce secondo il tipo di collega
     (a cardigan → Giuseppe, b permanente e borsetta → Liv, c baffi e cappello → Marco)
     → clip mg_sen_<tipo>_<n>
   - over: chi sorpassa per anzianità (sempre tipo a) → mg_sen_over_<n>
   - verdict: una per commissione, detta dal collega che si fa avanti → mg_sen_verdict_<n>
   Il testo è quello del fumetto e dei sottotitoli. */
(function () {
  'use strict';
  window.DR_SENIOR_LINES = {
    voices: { a: 'giuseppe', b: 'liv', c: 'marco' },
    run: [
      'Io c’ero prima!', 'Trentotto anni di servizio, ragazzo!', 'Il merito? Lo valutiamo dopo la pensione.',
      'Ai miei tempi la fascia si aspettava in silenzio!', 'Diritto acquisito!', 'Precedenza per anzianità!',
      'Il computer me lo accende mia nipote.', 'Ho un ricorso pronto dal 1987!', 'Sindacato! SINDACATO!',
      'Scatto di anzianità in arrivo!', 'Prima i capelli bianchi!', 'La pratica la mando via fax.',
      'Mi mancano sei mesi alla pensione: passo io.', 'Graduatoria per anzianità!',
      'Ho visto passare dodici direttori!', 'Lo smart working è una moda.', 'Formazione? Ho fatto quella del 1991.'
    ],
    over: ['Sorpasso per anzianità!', 'Permesso, ho la precedenza!', 'Largo ai senior!', 'Ho quarantuno anni di contributi!'],
    // [tipo di collega che parla, battuta]
    verdict: [
      ['a', 'Si può diventare anche funzionario con la quinta elementare.'],
      ['c', 'Il fatto che tu abbia una laurea non è nulla, se paragonata alla mia esperienza sulla strada.'],
      ['b', 'Hanno detto a Rete 4 che voi giovani non avete voglia di imparare.'],
      ['a', 'Dovete fare almeno trentadue anni di gavetta.'],
      ['b', 'Le persone si valutano per gli anni di fondo di previdenza.']
    ]
  };
})();
