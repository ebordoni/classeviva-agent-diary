# Changelog

Tutte le modifiche rilevanti al progetto sono documentate in questo file.

Il formato segue [Keep a Changelog](https://keepachangelog.com/it/1.0.0/),
e il versioning segue [Semantic Versioning](https://semver.org/).

---

## [3.0.0] — 2026-12-01

- **Add-on UI 3.0.0:** pagina Compiti con selettore del periodo, riuso delle lezioni del download giornaliero e integrazione della fonte Compiti/Materiali.

## [2.2.1] — 2026-12-01

- **Add-on UI 2.2.1:** corretto il collegamento SPID/CIE per le utenze ClasseViva del secondo genitore (codici X).

## [2.2.0] — 2026-12-01

- **Add-on UI 2.2.0:** download giornaliero delle lezioni e notifica Home Assistant per gli account da ricollegare.
- **Add-on UI 2.2.0:** corretto l'avvio SPID/CIE con orologi disallineati tra server e browser.

## [2.1.4] — 2026-10-22

### Migliorato

- **Add-on UI 2.1.4:** diagnostica dei profili SPID/CIE estesa a portfolio, materie e lezioni, con confronto degli identificativi restituiti dall’API. Un 404 sulla scheda del secondo figlio non viene interpretato come rifiuto di tutte le letture.

## [2.1.3] — 2026-10-22

### Aggiunto

- **Add-on UI 2.1.3:** diagnostica dei profili SPID/CIE dalla sessione già salvata su Home Assistant, per verificare il cambio tra figli senza richiedere un nuovo login. Risultati tecnici copiabili privi di dati personali e credenziali; nessuna modifica agli account collegati.

## [2.1.2] — 2026-10-21

### Migliorato

- **Add-on UI 2.1.2:** aggiunta di un secondo account più evidente con pulsante testuale e istruzioni SPID/CIE per scegliere l’altro figlio. La schermata di aggiunta sopravvive al ricaricamento della pagina.

## [2.1.1] — 2026-10-21

### Corretto

- **UI 2.1.1 / estensione 1.0.1:** la pagina Spaggiari di scelta del profilo non viene più scambiata per un callback privo di token. Il collegamento prosegue fino alla selezione e alla pagina finale, con messaggi distinti e conservazione degli errori API già mostrati nella UI.

## [2.1.0] — 2026-10-21

### Aggiunto

- **Add-on UI 2.1.0:** accesso SPID/CIE automatico tramite collegamento diretto estensione–UI. Eliminati programma locale e copia dei codici dal flusso normale; download dell’estensione integrato nella UI e autorizzazione una tantum della destinazione.
- Estensione 1.0.0 con permessi opzionali per i siti selezionati, associazione al documento di origine e acquisizione della sola pagina finale del login avviato dall’utente. Nessun token conservato nell’estensione.

## [2.0.1] — 2026-10-21

### Modificato

- **Add-on UI 2.0.1:** icona e logo aggiornati con il marchio ClasseViva Studenti e Famiglie.

## [2.0.0] — 2026-10-21

### Modificato

- **Add-on UI 2.0.0:** rilascio major dell’integrazione SPID/CIE introdotta nella UI 1.8.0. Sessioni e account già collegati restano compatibili; documentazione aggiornata alla nuova versione.

## [1.13.0] — 2026-10-21

### Aggiunto

- **Add-on UI 1.8.0:** collegamento SPID/CIE dal PC, sessioni cifrate nel volume privato, ripristino dopo riavvio, rinnovo automatico e richiesta di ricollegamento alla scadenza. Supportati diario, materie, assenze e Compiti AI; le funzioni mobile non ancora verificate sono nascoste.
- **Core 0.4.0:** callback opzionale per salvare ogni rinnovo prima di consentire nuove letture, con gestione degli errori di salvataggio senza esporre credenziali.
- Programma locale `scripts/link-home-assistant.mjs` per collegare il browser alla UI, anche tramite Ingress, con destinazione esplicita e codici monouso. Nessun token nelle URL o nell’estensione.

### Fase iniziale SPID/CIE

### Aggiunto

- **Core 0.3.0 — prima fase SPID/CIE:** creazione e ripristino esplicito della sessione mobile, rinnovo automatico condiviso tra richieste concorrenti, nuovo tentativo dopo HTTP 401 e richiesta di login dopo rifiuto del rinnovo. Supportate lezioni per intervallo, materie, periodi, profilo e assenze, mantenendo l'estrazione dei compiti dalle lezioni.
- Esportazione esplicita della sessione per la futura integrazione degli add-on; il core non salva credenziali su disco. Gli errori mobile non espongono token o dettagli Axios. Le funzioni mobile non ancora verificate sono segnalate come non disponibili.
- `datiUtente` restituisce `IdentitaUtente`: ID, tipo account, nome e cognome restano disponibili; gli ulteriori metadati web sono opzionali per i profili mobile.

### Sviluppo

- Modalità `--core` della prova locale: l'estensione e i pulsanti della pagina esercitano direttamente il client committato, con letture del diario e verifica del rinnovo, senza esportare credenziali.

- Prova locale sperimentale per analizzare il callback SPID/CIE mobile, lo scambio del token e il rinnovo. Le credenziali sono mantenute soltanto in memoria e gli esiti non riportano token o dati del registro. La prova diagnostica resta separata dal collegamento della UI.
- Estensione Chrome di prova per trasferire su richiesta il token dalla pagina mobile già aperta al ricevitore locale, con accesso temporaneo alla scheda e codice di collegamento monouso.
- Diagnostica mobile aggiornata al formato `pa`/`rf` osservato nell'app Android, con scambio immediato dopo il trasferimento e rifiuto locale dei token iniziali già scaduti.
- Verificati login CIE mobile, lettura delle lezioni e rinnovo; il rinnovo omette il vecchio header di accesso. Documentati i limiti di compatibilità con gli endpoint web e la prova del collegamento tramite ticket.

## [1.12.1] — 2026-09-18

### Aggiunto

- **Addon `classeviva-bot` v1.10.1** e **`classeviva-ui` v1.7.5**: i compiti estratti associano il docente della lezione sorgente in modo deterministico. La UI, Telegram e WhatsApp lo mostrano accanto alla materia quando la corrispondenza è univoca; i messaggi dei bot iniziano ora con la data di invio.

---

## [1.12.0] — 2026-09-17

### Modificato

- **Addon `classeviva-bot` v1.10.0**: il digest giornaliero non dipende più dalle sole lezioni registrate oggi. Usa le estrazioni recenti (`daily_digest_days`, default 31) e notifica soltanto compiti non scaduti, allineandosi alla UI e al Canale WhatsApp.

## [1.11.9] — 2026-09-17

### Aggiunto

- **Addon `classeviva-whatsapp-publisher` v0.1.4**: pulsante Ingress per accodare un messaggio di test deduplicato, utile anche quando il digest non trova compiti.

## [1.11.8] — 2026-09-17

### Corretto

- **Addon `classeviva-bot` v1.9.1**: digest e cache dei compiti rispettano il fuso orario configurato (`time_zone`, predefinito `Europe/Rome`) anziché l’UTC del container.

## [1.11.7] — 2026-09-17

### Aggiunto

- **Addon `classeviva-bot` v1.9.0**: inoltro opzionale e firmato HMAC del digest dei compiti al **Classeviva WhatsApp Bot**. Gli invii sono deduplicati, non pubblicano digest vuoti e non influenzano Telegram in caso di errore.
- **Addon `classeviva-whatsapp-publisher` v0.1.3**: Ingress mostra l’endpoint interno corretto per collegare i due add-on.

## [1.11.6] — 2026-09-17

### Aggiunto

- **Addon `classeviva-whatsapp-publisher` v0.1.2**: configurazione tramite link pubblico del Canale e pannello Ingress per risolvere e visualizzare il JID, senza usare il terminale.

## [1.11.5] — 2026-09-17

### Modificato

- Nuove icone coerenti per gli add-on: bot Telegram, dashboard Web UI e bot WhatsApp.
- **Addon `classeviva-bot` v1.8.9**, **`classeviva-ui` v1.7.4** e **`classeviva-whatsapp-publisher` v0.1.1**: il Publisher è ora visualizzato come **Classeviva WhatsApp Bot**; lo slug tecnico resta invariato.

## [1.11.4] — 2026-09-17

### Aggiunto

- **Add-on sperimentale `classeviva-whatsapp-publisher` v0.1.0**: publisher testuale isolato per Canali WhatsApp con pairing via Ingress, coda SQLite persistente, deduplicazione, firma HMAC, retry e limiti di invio. L'integrazione con il bot Telegram resta disabilitata in attesa di test reali.

## [1.11.3] — 2026-09-17

### Corretto

- **Addon `classeviva-ui` v1.7.3**: l'estrazione AI dei compiti invalida la cache React Query; Dashboard aggiornata senza refresh manuale.

## [1.11.2] — 2026-09-17

### Modificato

- **Addon `classeviva-bot` v1.8.8 e `classeviva-ui` v1.7.2**: runtime, immagini Docker, CI e vincoli package aggiornati a Node.js 22 LTS. Node.js 20 è EOL; Node 22 preserva il supporto ARMv7 degli add-on.

## [1.11.1] — 2026-09-17

### Corretto

- **Addon `classeviva-ui` v1.7.1**: il riconoscimento dei giudizi testuali ora privilegia "gravemente insufficiente" rispetto al giudizio generico "insufficiente".

### Sviluppo

- Aggiunti test senza dipendenze esterne, type-check ripetibile, verifica dell'allineamento dei sorgenti add-on e workflow CI per test e build delle immagini Docker.
- Allineata la documentazione alla struttura corrente: nessuna TUI distribuita e cache del bot in file JSON.

## [1.11.0] — 2026-09-15

### Aggiunto

- **Addon `classeviva-ui` v1.7.0**: nuova pagina **Avvisi** che mostra le note/avvisi generali dell'agenda (evtCode `AGNT`), con voce dedicata in sidebar e contatore in Dashboard (avvisi nei prossimi 30 giorni). Riusa l'endpoint `/api/agenda` (agendav2) già esistente

### Corretto

- Il tipo `EventoAgenda` lato UI non corrispondeva alla risposta reale del server (campo `evtText` inesistente, mancavano `notes`, `isFullDay`, `classDesc`, `subjectId`, `homeworkId`)

---

## [1.10.7] — 2026-09-11

### Corretto

- **Addon `classeviva-ui` v1.6.7**: causa reale per cui l'account attivo non veniva mai evidenziato nell'`AccountSwitcher` — `/api/auth/me`, `/api/auth/login` e `/api/accounts/switch/:studentId` restituivano l'ID numerico interno di Classeviva (`whoami.id`) come `ident` invece dello `studentId` di login salvato in `accounts.json`; il confronto lato frontend non trovava mai corrispondenza
- Rimosso il pallino indicatore sotto l'avatar attivo (ridondante col colore pieno + anello bianco)

---

## [1.10.6] — 2026-09-11

### Corretto

- **Addon `classeviva-ui` v1.6.6**: l'indicatore di account attivo nell'`AccountSwitcher` era troppo sottile per essere notato. Ora l'account non attivo è desaturato in scala di grigi, mentre l'attivo mantiene il colore pieno con anello bianco e pallino: contrasto colore-vs-grigio, non solo opacità/anello

---

## [1.10.5] — 2026-09-11

### Corretto

- **Addon `classeviva-ui` v1.6.5**: due bug di autenticazione
  - Rimosso il flag `secure` sul cookie di sessione (introdotto per hardening in 1.5.2): su percorsi di accesso in solo HTTP il browser non salvava il cookie, causando autenticazione incoerente tra dispositivi (es. PC autenticato, smartphone no)
  - Il pulsante Logout non funzionava con account configurati da opzioni addon: l'auto-login da config riautenticava subito l'utente. Ora un logout esplicito viene ricordato e l'auto-login viene saltato finché non si rifà login manualmente

---

## [1.10.4] — 2026-09-11

### Corretto

- **Addon `classeviva-ui` v1.6.4**: nell'`AccountSwitcher` l'account attivo non era distinguibile dagli altri (anello di evidenziazione invisibile sulla barra scura). Ora ha un anello bianco ben visibile, dimensione leggermente maggiore e un puntino indicatore sotto l'avatar

---

## [1.10.3] — 2026-09-11

### Corretto

- **Addon `classeviva-ui` v1.6.3**: pagina Lezioni, la colonna "Docente" (nascosta su schermi stretti) è stata rimossa e il nome del docente è ora mostrato sotto la materia nella stessa cella, sempre visibile anche su mobile

---

## [1.10.2] — 2026-09-11

### Corretto

- **Addon `classeviva-ui` v1.6.2**: pagina Lezioni
  - Ordinamento dal giorno più recente al meno recente (prima era crescente)
  - Le lezioni di uno stesso giorno sono ora ordinate per ora effettiva (`evtHPos`)
  - Le voci duplicate restituite da Classeviva per la stessa lezione su più ore consecutive (stessa materia/docente/argomento) vengono accorpate in un'unica riga con il range di ore

---

## [1.10.1] — 2026-09-11

### Migliorato

- **Addon `classeviva-ui` v1.6.1**: riorganizzata la Dashboard
  - Rimossi i box "Media voti", "Voti totali" e "Assenze totali" (spostati in cima alla pagina Voti)
  - Nuovi contatori: "Compiti da eseguire" (solo scadenze future), "Bacheca da leggere", "Assenze da giustificare"

---

## [1.10.0] — 2026-09-11

### Migliorato

- **Addon `classeviva-ui` v1.6.0**: il cambio utente (figlio/account) è stato spostato dalla sidebar a una barra superiore sempre visibile su tutte le pagine, sia desktop che mobile
  - Nuovo componente `AccountSwitcher`: avatar circolari con iniziali e colore distintivo per account, click diretto per cambiare utente senza aprire menu a tendina
  - Su mobile non è più necessario aprire la sidebar per cambiare figlio

---

## [1.9.9] — 2026-09-10

### Migliorato

- **Estrazione compiti con AI**: aggiunta validazione post-estrazione (`AIService`) che scarta i compiti con `data_lezione`/`scadenza` non valide o con `scadenza` precedente alla lezione
- Aggiunto supporto a provider AI di riserva tramite `fallbackProviders`/`AI_FALLBACK_PROVIDERS`: se il provider primario fallisce, l'estrazione viene ritentata con i provider di riserva configurati (in ordine) prima di restituire un errore
- **Bot v1.8.7**, **addon `classeviva-ui` v1.5.2**

---

## [1.9.8] — 2026-09-10

### Migliorato

- **Estrazione compiti con AI** (`AIService`): ogni lezione include ora il giorno della settimana già calcolato, così il modello non deve più dedurlo dalla data per risolvere riferimenti come "per venerdì"
- Il payload inviato al modello AI è stato ridotto ai soli campi rilevanti (materia, docente, data, argomento), abbassando token/costi e rumore
- Gli errori del provider AI (`generateObject`) non propagano più un'eccezione non gestita: viene restituito un risultato con `metadata.errore` valorizzato, mostrato chiaramente da UI, bot e CLI; in cache viene usato un TTL breve per ritentare a breve
- **Bot v1.8.6**, **addon `classeviva-ui` v1.5.1**

---

## [1.9.7] — 2026-09-10

### Sicurezza

- **Bot v1.8.5**: `cache.json` (contiene le credenziali) viene ora creato con permessi ristretti (`0600` file, `0700` directory)
- **Addon `classeviva-ui`**: cookie di sessione ora marcato `secure` in produzione; `accounts.json` creato con permessi ristretti (`0600`/`0700`)
- CLI: `~/.classeviva/config.json` creato con permessi ristretti (`0600`/`0700`)

### Corretto

- Allineata la costante `VERSION` del package `core` copiato nell'addon `classeviva-ui` (era rimasta a `0.1.0` invece di `0.2.0`)
- Route `/api/lezioni`: il parametro `giorni` non numerico non produce più un range di date invalido

---

## [1.9.6] — 2026-05-28

### Aggiunto

- **Addon `classeviva-ui` v1.5.0**: account configurabili dalle opzioni dell'addon in Home Assistant
  - Nuovo campo `accounts` (lista `student_id`/`password`) nel pannello Opzioni
  - Auto-login automatico all'accesso se gli account sono preconfigurati, senza schermata di login
  - Supporto multi-utenza: tutti gli account da config sono disponibili per il cambio utente

---

## [1.9.5] — 2026-05-28

### Refactoring

- Rinominato `packages/core2` → `packages/core` in tutto il monorepo (directory, import, tsconfig, package.json, workspace)
- Aggiornati tutti gli import da `@classeviva/core2` a `@classeviva/core` in `packages/bot`, `packages/cli` e addon bot
- Aggiornato `sync-addon-sources.yml`: rimosso il `sed` di sostituzione ora superfluo, trigger aggiornati a `packages/core/**`

---

## [1.9.4] — 2026-05-28

### Corretto

- **Addon `classeviva-bot` v1.8.3**: fix definitivo workflow GitHub Actions `sync-addon-sources.yml` — ora copia i sorgenti da `packages/core` (nuova API) e sostituisce automaticamente `@classeviva/core` → `@classeviva/core` negli import del bot

---

## [1.9.3] — 2026-05-28

### Corretto

- **Addon `classeviva-bot` v1.8.2**: fix build Docker — cache bust per garantire il ricopiamento dei sorgenti aggiornati

---

## [1.9.2] — 2026-05-28

### Corretto

- **Addon `classeviva-bot` v1.8.1**: fix build — ripristinati import `@classeviva/core` nei sorgenti del bot (erano stati erroneamente impostati a `@classeviva/core`)

---

## [1.9.1] — 2026-05-28

### Migliorato

- **Addon `classeviva-ui` v1.4.0**: miglioramenti alla Dashboard e alla pagina Compiti
  - Media voti mostrata come giudizio testuale (calcolata includendo i voti testuali con valori numerici reali)
  - Voti in Dashboard: badge colorato per giudizi testuali, valore numerico per voti classici
  - Dashboard: la scheda "Compiti degli ultimi 7 giorni" usa ora i compiti estratti dall'AI dalla cache invece delle lezioni grezze
  - Pagina Compiti: mostra i compiti in cache (ultimi 30 giorni) al caricamento, prima di qualsiasi analisi AI
  - Nuova GET `api/compiti?giorni=N` per leggere i compiti senza invocare l'AI
  - Estratta logica voti testuali in `gradeUtils.ts` condiviso tra Dashboard e pagina Voti
  - Fix: badge voto non più duplicato nella lista skill

---

## [1.9.0] — 2026-05-28

### Aggiunto

- **`packages/core` v0.2.0**: nuovo package che implementa la nuova API `/rest/w1` di Classeviva (autenticazione via `AuthApi4.php` + `PHPSESSID`)
  - Aggiunti metodi `lezioniGiorno`, `lezioniDaAMateria`, `assenzeDa`, `assenzeDaA`, `leggiNota`, `bacheca`, `bachecaLeggi`, `didattica`, `didatticaElemento`
  - Aggiunti helper `ultimiNGiorni`, `formattaData`
  - Aggiunti tipi per bacheca, didattica e skill dei voti (`Skill`, `ItemBacheca`, `BachecaResponse`, `DidatticaResponse`, `ElementiDidatticaResponse`)
  - Esportata costante `VERSION` e alias `EventoAgenda` per retrocompatibilità

### Modificato

- **`packages/bot` v1.8.0**, **`packages/cli` v2.1.0**, **`packages/tui` v2.1.0**: migrati da `@classeviva/core` a `@classeviva/core`
  - Aggiornati tutti gli import e le dipendenze
  - Adattati i riferimenti ai tipi modificati (`WhoAmI.id`, `Voto.decimalValue: null`, `Docente.teacherName`, `AgendaItem`)
- **Addon `classeviva-bot` v1.8.0** e **addon `classeviva-ui` v1.3.0**: sincronizzati con i sorgenti `core`

### Migliorato

- **Addon `classeviva-ui` v1.3.0**: pagina **Voti** completamente riscritta
  - Rilevamento automatico del tipo di valutazione (numerica vs. testuale per skill)
  - Per le scuole primarie: i giudizi testuali (`OTTIMO`, `DISTINTO`, `BUONO`, `DISCRETO`, `SUFFICIENTE`, ecc.) vengono estratti da `skillValueNote` e visualizzati con badge colorati
  - Media calcolata per entrambi i formati (numerica con decimali, testuale con ranking)
  - Vista espansa per verifica: mostra argomento (`notesForFamily`) e dettaglio per ogni skill valutata

---

## [1.8.4] — 2026-05-28

### Migliorato

- **Addon `classeviva-ui` v1.2.2**: aggiornato font dell'interfaccia a **Geist Variable** — incluso nel bundle Vite, nessuna CDN esterna

---

## [1.8.3] — 2026-05-28

### Aggiunto

- **Addon `classeviva-bot` v1.7.0 / `classeviva-ui` v1.2.0**: cache condivisa tramite `/share/classeviva_cache.json` — i dati scaricati automaticamente dal digest giornaliero del bot sono ora disponibili direttamente nella UI senza nuove chiamate a Classeviva
- **`FileStore`**: rilevamento modifiche via `mtime` con merge `pendingWrites` per garantire la coerenza dei dati tra i due processi concorrenti

---

## [1.8.2] — 2026-05-28

### Migliorato

- **Addon `classeviva-ui`**: interfaccia responsive per mobile — sidebar collassabile (solo icone) su desktop, overlay slide-in con hamburger button su smartphone

---

## [1.8.1] — 2026-05-27

### Corretto

- **Addon `classeviva-ui`**: campo Student ID spariva durante la digitazione nel form login
- **Addon `classeviva-ui`**: logout non reindirizzava alla pagina di login
- **Addon `classeviva-ui`**: crash `Cannot read properties of undefined (reading 'replace')` con certi account
- **Addon `classeviva-ui`**: switcher utente non cliccabile con un solo account salvato
- **Addon `classeviva-ui`**: "Aggiungi account" non preservava la sessione corrente
- **Addon `classeviva-ui`**: nome utente nella sidebar non si aggiornava dopo lo switch
- **Addon `classeviva-ui`**: cartella `/data/` non creata automaticamente al primo avvio

---

## [1.8.0] — 2026-05-27

### Aggiunto

- **Addon `classeviva-ui`**: gestione multi-utenza — più account Classeviva con switcher nella sidebar, credenziali persistite in `/data/accounts.json`, auto-reconnect al riavvio del server
- **Addon `classeviva-ui`**: box "Compiti degli ultimi 7 giorni" nella Dashboard (estratto da lezioni recenti)
- **Addon `classeviva-ui`**: login con dropdown degli account salvati

### Modificato

- **Addon `classeviva-ui`**: rimosse sezioni Agenda, Materie, Note, Didattica dalla navigazione

---

## [1.7.1] — 2026-05-26

### Corretto

- **Addon `classeviva-ui`**: fix percorso file statici UI nel server Express
- **Addon `classeviva-ui`**: fix build Docker — `tsconfig.tsbuildinfo` rimosso dal repo per evitare errore TS7016
- Aggiunto `.dockerignore` per `classeviva-ui`

---

## [1.7.0] — 2026-05-26

### Aggiunto

- **Addon `classeviva-ui`**: interfaccia web per Home Assistant con accesso a tutte le funzionalità del registro (lezioni, voti, assenze, agenda, materie, compiti AI, note, bacheca, didattica)
- Dashboard con riepilogo voti, prossimi eventi e assenze non giustificate
- Supporto HA Ingress con pannello dedicato (`mdi:school-outline`)
- Cache condivisa separata (`cache_ui.json`) per non interferire con il bot

---

## [1.6.0] — 2026-04-24

### Aggiunto

- **Digest giornaliero automatico**: il bot invia ogni mattina un riepilogo dei compiti del giorno a tutti gli utenti che hanno attivato la funzione
- Nuovo comando `/notifiche`: attiva o disattiva il digest giornaliero per la propria chat
- Configurazione orario digest tramite campo `daily_digest_time` (es. `"07:30"`) nelle opzioni dell'addon HA; campo vuoto = funzione disabilitata
- Le credenziali vengono salvate localmente (volume `/data/` protetto da HA Supervisor) solo con consenso esplicito dell'utente tramite `/notifiche`
- Al `/logout` le credenziali vengono cancellate e l'iscrizione al digest rimossa

---

## [1.5.1] — 2026-04-24

### Corretto

- `allowed_chat_ids` ora è una stringa separata da virgola (es. `6039121257,987654321`) invece di lista di interi, per compatibilità con il validatore di HA Supervisor.

---

## [1.5.0] — 2026-04-24

### Aggiunto

- Whitelist chat ID: impostando `allowed_chat_ids` nella configurazione dell'addon HA, solo gli utenti autorizzati possono usare il bot. Se il campo è vuoto l'accesso è aperto a tutti (comportamento precedente).

### Corretto

- `allowed_chat_ids` ora è un campo testo (stringa separata da virgola) invece di lista di interi, per compatibilità con il validatore di HA Supervisor.

---

## [1.4.1] — 2026-04-24

### Corretto

- **Regressione critica 1.3.0**: `/compiti` con N giorni non in cache eseguiva N chiamate AI sequenziali causando timeout a 90s. Ora viene eseguita una sola chiamata AI per tutti i giorni mancanti; i risultati vengono poi suddivisi per `data_lezione` e cachati per-giorno.

### Aggiunto

- Icona addon Home Assistant (`icon.png`)

---

## [1.4.0] — 2026-04-24

### Aggiunto

- Il bot ricorda lo Student ID dell'ultimo login per ogni chat: al prossimo `/login` viene proposto automaticamente, basta inserire solo la password
- Lo Student ID salvato viene cancellato al `/logout`

---

## [1.3.0] — 2026-04-24

### Migliorato

- Cache `/compiti` ora lavora per-giorno anziché per range date: le lezioni già analizzate dall'AI non vengono riprocessate nelle richieste successive
- TTL differenziato per i compiti: giorni passati = 30 giorni, oggi = 4 ore
- Il feedback del bot indica se i risultati provengono interamente dalla cache o se è stata coinvolta l'AI

---

## [1.2.0] — 2026-04-24

### Aggiunto

- Comando `/aggiorna` per svuotare la cache dell'utente e forzare dati aggiornati da Classeviva
- Garbage collection automatica delle chiavi scadute nel file cache (ogni 2 ore)

### Corretto

- Invalidazione della cache al logout era rotta per le chiavi con range date (lezioni, compiti): ora vengono correttamente cancellate tutte le chiavi dell'utente tramite prefisso

---

## [1.1.0] — 2026-04-24

### Aggiunto

- Menu comandi `/` di Telegram popolato con tutti i comandi disponibili (`/lezioni`, `/voti`, `/assenze`, `/agenda`, `/compiti`, `/materie`, `/help`, `/login`, `/logout`)

### Migliorato

- Layout messaggi Telegram completamente rivisto per maggiore leggibilità:
  - Date in formato italiano (`ven 24 aprile`) anziché `YYYY-MM-DD`
  - Separatori visivi tra i blocchi di ogni giornata
  - `/lezioni`: ora della lezione (`1ª`, `2ª`, ...) visibile prima della materia
  - `/compiti`: materia e testo del compito su righe separate anziché inline
  - `/agenda`: raggruppamento per data con separatori
  - `/assenze`: intestazione con contatore totale

---

## [1.0.0] — 2026-04-20

### Aggiunto

- Primo rilascio pubblico
- Supporto Home Assistant addon (HA Supervisor)
- Comandi Telegram: `/login`, `/logout`, `/lezioni`, `/voti`, `/assenze`, `/agenda`, `/compiti`, `/materie`, `/help`
- Estrazione compiti da lezioni tramite AI (OpenAI, Google, Anthropic, Groq, xAI)
- Cache delle risposte API per ridurre le chiamate a Classeviva
- Gestione sessione per utente (multi-utente)
- Cancellazione automatica dei messaggi con credenziali (student ID e password)
