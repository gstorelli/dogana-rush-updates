/* DOGANA RUSH — copioni dei dialoghi (v3).

   DR.story.get('level1.intro', 'chiara') → righe per js/scenes/dialogue.js.
   Ogni copione ha una versione per personaggio; chi non ne ha usa quella di
   Adele (personaggio di default). Righe: [parlante, testo, { voice }].
   Tono: satira da ufficio, battute brevi, ogni personaggio con la sua voce. */
(function () {
  'use strict';

  // Ritaglio centrato e proporzionato (104×124) dalla parte alta di uno sprite.
  const topCrop = (k = .72) => (img) => {
    const w = img.width * k, h = w * 124 / 104;
    return [(img.width - w) / 2, 0, w, Math.min(h, img.height)];
  };

  const speakers = {
    centrale: { name: 'CENTRALE OPERATIVA', color: '#51c7a9' },
    octo: {
      name: 'POLPO MUTANTE', color: '#c598e0',
      portrait: (Art) => Art.octoFrames && Art.octoFrames[0], crop: topCrop(.6)
    },
    mecha: {
      name: 'MECHA SAN NICOLA', color: '#9fd7ff',
      portrait: (Art) => Art.mechaFrames && Art.mechaFrames.idle && Art.mechaFrames.idle[0], crop: topCrop(.6)
    },
    direttore: {
      name: 'MEGA DIRETTORE', color: '#ff845d',
      portrait: (Art) => Art.directorFrames && Art.directorFrames.idle0, crop: topCrop(.7)
    }
  };

  const scripts = {
    'level1.intro': {
      adele: [
        ['centrale', 'Centrale operativa a tutte le unità: porto bloccato. Pretendenti, utenti furiosi e un polpo che gestisce le code. Nessuno ha firmato il modulo.'],
        ['player', 'Bloccato da cosa, esattamente? Ho la luce giusta solo fino alle nove.'],
        ['centrale', 'Da un polpo con otto braccia e zero deleghe.'],
        ['player', 'Otto braccia, otto storie. Diretta tra cinque minuti.']
      ],
      rocco: [
        ['centrale', 'Centrale operativa a tutte le unità: porto bloccato. Pretendenti, utenti furiosi e un polpo che gestisce le code.'],
        ['player', 'Centrale, domanda tecnica: alla fine del molo c’è il pesce o no?'],
        ['centrale', 'C’è un polpo, Rocco.'],
        ['player', 'Per la nipotina il polpo conta come pesce.'],
        ['centrale', 'Non è commestibile. È un dirigente.']
      ],
      chiara: [
        ['centrale', 'Centrale operativa a tutte le unità: porto bloccato. Pretendenti, utenti furiosi e un polpo che gestisce le code.'],
        ['player', 'Centrale, mi mandi l’ordine del giorno. Ho dieci minuti.'],
        ['centrale', 'Punto uno: liberare il porto. Punto due: non c’è un punto due.'],
        ['player', 'Adoro le agende corte. Si chiudono prima.']
      ],
      marcello: [
        ['centrale', 'Centrale operativa a tutte le unità: porto bloccato. Pretendenti, utenti furiosi e un polpo che gestisce le code.'],
        ['player', 'Centrale, che dati abbiamo sul porto?'],
        ['centrale', 'Code di tre ore, un polpo, nessuna statistica.'],
        ['player', 'Nessuna statistica è già una statistica. Procedo.']
      ]
    },
    'level1.boss': {
      adele: [
        ['octo', 'Blub. Nessuno passa dal molo senza il timbro del polpo. Ne ho otto. Tutti scaduti.'],
        ['player', 'Otto timbri scaduti? Tesoro, qui ci vuole un filtro.'],
        ['octo', 'Ho fatto tre corsi di formazione!'],
        ['player', 'E io ho tre milioni di visualizzazioni. Vediamo chi convince la commissione.']
      ],
      rocco: [
        ['octo', 'Blub. Nessuno passa dal molo senza il timbro del polpo.'],
        ['player', 'Senti, polpo: io ti dovrei arrestare, ma la nipotina ti vuole in padella.'],
        ['octo', 'Sono in regola con le regalie!'],
        ['player', 'Ecco. Questo è un altro problema.']
      ],
      chiara: [
        ['octo', 'Blub. Nessuno passa dal molo senza il timbro del polpo.'],
        ['player', 'Lei è un collo di bottiglia con otto braccia. Facciamo una riorganizzazione.'],
        ['octo', 'Non può licenziarmi, sono un polpo di ruolo!'],
        ['player', 'Le slide dicono il contrario. Slide uno: lei.']
      ],
      marcello: [
        ['octo', 'Blub. Nessuno passa dal molo senza il timbro del polpo.'],
        ['player', 'Otto braccia, efficienza zero. Il suo rendimento è negativo.'],
        ['octo', 'Ho l’anzianità!'],
        ['player', 'L’anzianità non è una variabile del modello.']
      ]
    },
    'level2.boss': {
      adele: [
        ['mecha', 'SISTEMA SAN NICOLA ONLINE. PRATICHE ACCETTATE OGGI: ZERO.'],
        ['player', 'Un robot santo che non accetta pratiche? Raga, è il contenuto dell’anno.'],
        ['mecha', 'RILEVATO: TELEFONO. RIPRESA NON AUTORIZZATA.'],
        ['player', 'Rilevato: rossetto. Danno autorizzato.']
      ],
      rocco: [
        ['mecha', 'SISTEMA SAN NICOLA ONLINE. PRATICHE ACCETTATE OGGI: ZERO.'],
        ['player', 'Senti, ferraglia: militare, Croce Rossa e tre traslochi. Tu non mi spaventi.'],
        ['mecha', 'RILEVATO: BULLONIERA.'],
        ['player', 'Esatto. E tu sei fatto di bulloni.']
      ],
      chiara: [
        ['mecha', 'SISTEMA SAN NICOLA ONLINE. PRATICHE ACCETTATE OGGI: ZERO.'],
        ['player', 'Benchmark: un robot del Seicento contro una manager del Duemila.'],
        ['mecha', 'VERSIONE FIRMWARE: 1687.'],
        ['player', 'Ecco perché siamo qui. Migrazione forzata.']
      ],
      marcello: [
        ['mecha', 'SISTEMA SAN NICOLA ONLINE. PRATICHE ACCETTATE OGGI: ZERO.'],
        ['player', 'Hardware obsoleto, software proprietario, nessuna documentazione.'],
        ['mecha', 'IO SONO LA DOCUMENTAZIONE.'],
        ['player', 'Allora la digitalizzo.']
      ]
    },
    'level3.boss': {
      adele: [
        ['direttore', 'Chi l’ha fatta salire? Gli appuntamenti si prendono via PEC, con tre settimane di anticipo.'],
        ['player', 'Direttore, il protocollo l’ho fatto io. Il suo appuntamento è adesso.'],
        ['direttore', 'Le firme le metto solo il giovedì!'],
        ['player', 'Allora per lei, da oggi, è sempre giovedì.']
      ],
      rocco: [
        ['direttore', 'Chi l’ha fatta salire? Gli appuntamenti si prendono via PEC.'],
        ['player', 'Direttore, la pratica della regalia è ferma da otto mesi.'],
        ['direttore', 'La regalia non esiste!'],
        ['player', 'Allora non esiste nemmeno lei. Bulloniera, prego.']
      ],
      chiara: [
        ['direttore', 'Chi l’ha fatta salire? Gli appuntamenti si prendono via PEC.'],
        ['player', 'Direttore, ho una proposta di riorganizzazione. Lei è il punto uno.'],
        ['direttore', 'Io sono il Direttore!'],
        ['player', 'Per altri trenta secondi.']
      ],
      marcello: [
        ['direttore', 'Chi l’ha fatta salire? Gli appuntamenti si prendono via PEC.'],
        ['player', 'Ho analizzato i suoi tempi di firma: media quarantadue giorni.'],
        ['direttore', 'È il carico di lavoro!'],
        ['player', 'La varianza dice altro.']
      ]
    }
  };

  /* Introduzioni dei livelli 2-8: la Centrale apre via radio, ogni personaggio risponde
     a modo suo, la Centrale chiude con l'avvertimento del livello. */
  const intro = (open, replies, close) => Object.fromEntries(
    Object.entries(replies).map(([id, reply]) => [id, [['centrale', open], ['player', reply], ['centrale', close]]]));

  Object.assign(scripts, {
    'level2.intro': intro(
      'Centrale a tutte le unità: il polpo è archiviato, ma Bari Vecchia è un labirinto di vicoli, nonne e orecchiette. E il mecha di San Nicola si è svegliato.',
      {
        adele: 'Vicoli stretti, luce calda, nonne ovunque. Il set perfetto.',
        rocco: 'Le nonne di Bari Vecchia le conosco. Una mi deve ancora un piatto di orecchiette.',
        chiara: 'Un labirinto senza indicazioni. Sembra il nostro organigramma.',
        marcello: 'Vicoli a percorso casuale. È una passeggiata aleatoria, con le orecchiette.'
      },
      'Attenzione alle orecchiette in volo. E al santo meccanico.'),
    'level3.intro': intro(
      'Centrale: Basilica salva. La pratica deve salire al piano alto della Direzione Territoriale. Ascensore guasto dal duemilanove.',
      {
        adele: 'Sei piani a piedi? Almeno il polpaccio viene bene in foto.',
        rocco: 'Ascensore guasto, scale, pratiche. Mi sembra il primo giorno di lavoro.',
        chiara: 'Piano alto. Finalmente qualcuno al mio livello.',
        marcello: 'Sei piani senza ascensore. L’efficienza energetica è altissima.'
      },
      'In cima c’è il Mega Direttore. Riceve solo il giovedì.'),
    'level4.intro': intro(
      'Centrale: il Mega Direttore è in pensione anticipata. La pratica sale a Roma, Direzione Centrale. Lì comanda un patrizio che firma solo su papiro.',
      {
        adele: 'Roma, fontane, tramonto. Il feed mi ringrazierà.',
        rocco: 'A Roma ho fatto il servizio civile. Mi hanno timbrato anche il panino.',
        chiara: 'Direzione Centrale. Porto le slide in latino, nel dubbio.',
        marcello: 'Roma. Duemila anni di dati storici, zero digitalizzati.'
      },
      'Occhio ai centurioni. E alla carbonara con la panna: è un reato.'),
    'level5.intro': intro(
      'Centrale: Roma ha firmato. Ora serve il visto europeo. Bruxelles, Commissione, terzo piano, modulo in ventiquattro lingue.',
      {
        adele: 'Bruxelles! Waffle, cioccolato e una luce grigia che non perdona.',
        rocco: 'In Belgio il pesce lo fanno con le patatine. Rispetto.',
        chiara: 'Una Commissione. Finalmente una riunione alla mia altezza.',
        marcello: 'Bruxelles. Qui lo spread lo misurano col righello.'
      },
      'La Presidente sta valutando la pratica. Dice che ci vorranno sette anni.'),
    'level6.intro': intro(
      'Centrale: approvato! Premio: cinque giorni di formazione obbligatoria a Pescara. Raccogliete gli scontrini, o niente rimborso.',
      {
        adele: 'Formazione al mare. Costume in una borsa, attestato nell’altra.',
        rocco: 'Cinque giorni di corso e il pranzo è compreso? Allora vengo.',
        chiara: 'Di solito la formazione la tengo io. Vediamo chi ha preparato le slide.',
        marcello: 'Cinque giorni di corso sull’innovazione. Con la lavagna d’ardesia.'
      },
      'Ricordate: senza scontrino, la spesa non esiste.'),
    'level7.intro': intro(
      'Centrale: formazione chiusa. Stasera Pescara by Night: spritz, lungomare e una Fiat Tipo tre volumi parcheggiata male.',
      {
        adele: 'Lungomare di notte. Ho un filtro solo per questo.',
        rocco: 'Uno spritz e torno in albergo. Massimo due. Facciamo tre.',
        chiara: 'Networking serale. Si chiudono più pratiche allo spritz che in ufficio.',
        marcello: 'Pescara di notte: varianza alta, aspettative basse.'
      },
      'Domani c’è l’ultima pratica. Ma prima, gli scontrini della cena.'),
    'level8.intro': intro(
      'Centrale: ultima pratica. Server room SOGEI, ore tre e trentatré. L’ex amministratore delegato è evaso e si è chiuso dentro con una valigetta.',
      {
        adele: 'Server room alle tre di notte. Luci blu, zero copertura. Il mio incubo.',
        rocco: 'Tre e trentatré di notte. Neanche in Croce Rossa facevo questi turni.',
        chiara: 'Ultimo punto all’ordine del giorno. Poi chiudo il progetto. E la server room.',
        marcello: 'Finalmente il cuore digitale del sistema. Ci ho scritto tre articoli.'
      },
      'Bug, errori quattrocentoquattro e un ex manager. Buona fortuna. Noi spegniamo il router.'),

    'level4.boss': {
      adele: [
        ['cesare', 'Chi osa entrare in Piazza Mastai senza papiro? Il modulo si presenta in latino, plebea.'],
        ['player', 'Plebea a chi? Ho più follower io del Senato.'],
        ['cesare', 'Alea iacta est! Il dado è tratto. E la pratica è respinta.'],
        ['player', 'Allora la rilancio. In diretta.']
      ],
      rocco: [
        ['cesare', 'Un assistente doganale? Nel mio foro? Senza toga?'],
        ['player', 'La toga è in lavanderia, Giulio. Mi firmi il papiro.'],
        ['cesare', 'Io firmo solo alle Idi di marzo.'],
        ['player', 'Oggi sono le Idi. Le ho appena decise io.']
      ],
      chiara: [
        ['cesare', 'Una dirigente in Direzione Centrale, con delle slide? Barbari!'],
        ['player', 'Slide quarantasette: il suo impero è un costo non sostenibile.'],
        ['cesare', 'Veni, vidi, vici!'],
        ['player', 'Io invece vengo, vedo e la riorganizzo.']
      ],
      marcello: [
        ['cesare', 'Uno studioso di numeri? I numeri romani bastano e avanzano.'],
        ['player', 'Nei numeri romani lo zero non c’è. Infatti il suo bilancio è a zero.'],
        ['cesare', 'Tu quoque, Marcello?'],
        ['player', 'Anch’io. E con un modello econometrico.']
      ]
    },
    'level5.boss': {
      adele: [
        ['ursula', 'Benvenuta in Commissione. La sua pratica sarà esaminata entro il prossimo quadro finanziario pluriennale.'],
        ['player', 'Pluriennale? Io ho una storia che scade tra ventiquattro ore.'],
        ['ursula', 'Allora apriamo una procedura d’infrazione. Per lei e per il filtro.'],
        ['player', 'Procedura aperta. E anche la diretta.']
      ],
      rocco: [
        ['ursula', 'Assistente doganale italiano. Lei ha i requisiti del regolamento tremilaquattrocento?'],
        ['player', 'Ho la Croce Rossa, la bulloniera e una nipotina. Bastano?'],
        ['ursula', 'Servono anche tre timbri e il parere di un comitato.'],
        ['player', 'Il comitato sono io. E il parere è: si spara.']
      ],
      chiara: [
        ['ursula', 'Una manager. Bene. Abbiamo una task force sulle task force.'],
        ['player', 'Ottimo. Io ho una slide sulla chiusura della sua task force.'],
        ['ursula', 'Le slide vanno tradotte in ventiquattro lingue.'],
        ['player', 'Ne basta una parola: archiviata. Si capisce ovunque.']
      ],
      marcello: [
        ['ursula', 'Un economista. Lei conosce il patto di stabilità?'],
        ['player', 'Così bene che l’ho visto cambiare quattro volte.'],
        ['ursula', 'Allora sa che il suo spread è fuori parametro.'],
        ['player', 'Il mio spread è un’arma, Presidente. Guardi il grafico.']
      ]
    },
    'level8.boss': {
      adele: [
        ['ceo', 'Ancora qui? Io ho le chiavi dei server, la valigetta e un contratto da consulente.'],
        ['player', 'E io ho seicentomila follower che stanno guardando.'],
        ['ceo', 'Lei non ha i permessi di amministratore.'],
        ['player', 'I permessi me li danno i like. Accesso effettuato.']
      ],
      rocco: [
        ['ceo', 'Un assistente doganale nella mia server room? Chi le ha dato il badge?'],
        ['player', 'Il badge è scaduto nel duemiladiciannove. Come lei.'],
        ['ceo', 'Ho la password di tutto il sistema!'],
        ['player', 'Anch’io: è password. L’ha scritta sul post-it.']
      ],
      chiara: [
        ['ceo', 'Una manager. Anche lei vuole una buonuscita?'],
        ['player', 'No. Voglio la sua scrivania vuota entro le cinque.'],
        ['ceo', 'Il mio contratto ha una clausola di riservatezza!'],
        ['player', 'E io ho una slide di chiusura. Si accomodi.']
      ],
      marcello: [
        ['ceo', 'Il famoso economista. Ha letto il mio piano industriale?'],
        ['player', 'Tre volte. Il grafico va solo in giù.'],
        ['ceo', 'È un ribasso strategico!'],
        ['player', 'È un crollo, dottore. E lo dimostro con le formule.']
      ]
    }
  });

  speakers.cesare = { name: 'GIULIO CESARE', color: '#ffc84b', portrait: (Art) => Art.cesareFrames && Art.cesareFrames.idle && Art.cesareFrames.idle[0], crop: topCrop(.62) };
  speakers.ursula = { name: 'LA PRESIDENTE', color: '#9fd7ff', portrait: (Art) => Art.ursulaFrames && Art.ursulaFrames.idle && Art.ursulaFrames.idle[0], crop: topCrop(.62) };
  speakers.ceo = { name: 'L’EX AMMINISTRATORE', color: '#b7e36a', portrait: (Art) => Art.ceoFrames && Art.ceoFrames.idle && Art.ceoFrames.idle[0], crop: topCrop(.62) };

  DR.story = {
    speakers,
    scripts,
    has(key) { return !!scripts[key]; },
    get(key, characterId) {
      const s = scripts[key];
      if (!s) return null;
      return s[characterId] || s[DR.characters.defaultId] || null;
    }
  };
})();
