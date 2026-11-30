# UC_TRIP_04 Gestire i propri viaggi pubblicati — category partition e casi di test

<!-- Paragrafo 4.11 del TCS (C03-TCS-ver0.3.0), allineato al RAD 1.1.0. Se cambia qui, si aggiorna anche il TCS su Google Drive, nella stessa PR. -->

## Elemento testato

| Campo | Valore |
|---|---|
| Test item | ViaggioPrenotazioneService: `viaggiDelConducente` (passi 1-3), `modificaViaggio` (flusso 1.a), `cancellaViaggio` (flusso 1.b); pagina «I miei viaggi». |
| Requisiti coperti | RF_TRIP_04, RF_TRIP_05, RF_TRIP_16, RF_TRIP_18, RF_TRIP_24 |
| Responsabile | Michele Vitiello, Gennaro Garone |

## Categorie e scelte

| Parametro o ambiente | Categoria | Scelte |
|---|---|---|
| Operazione | Tipo | consultazione [property Consulta] · modifica [property Modifica] · cancellazione [property Cancella] |
| Viaggi del Conducente (ambiente) | Presenza | nessuno [if Consulta] [single] · «Attivo» e «Concluso» con richieste in stati diversi [if Consulta] · anche un viaggio «Cancellato» [if Consulta] [single] |
| Viaggio da modificare o cancellare | Esistenza e proprietà | del Conducente [if Modifica or Cancella] · di un altro Membro [if Modifica or Cancella] [error] · inesistente [if Modifica or Cancella] [error] |
| Viaggio da modificare o cancellare | Stato | «Attivo» [if Modifica or Cancella] · «Concluso» [if Modifica or Cancella] [error] · «Cancellato» [if Modifica or Cancella] [error] |
| Richieste del viaggio (ambiente) | Stati presenti | una «In attesa» [if Modifica] · almeno una «Accettata» [if Modifica] [error] · «In attesa» e «Accettata» [if Cancella] · nessuna «In attesa» o «Accettata» [if Cancella] · tutti gli stati [if Cancella] [single] |
| Dati di modifica | Validità | validi [if Modifica] · un campo obbligatorio mancante [if Modifica] [error] · posti oltre quelli del veicolo [if Modifica] [error] |
| Transazione di cancellazione (ambiente) | Esito | commit [if Cancella] · errore prima del commit [if Cancella] [error] |
| Invio della notifica (ambiente, stub del Servizio E-mail) | Esito | inoltrato · rifiutato dal provider [single] |

Con i vincoli si ottengono 20 test frame: 11 di errore, 5 singoli e 4 combinazioni (consultazione con viaggi attivi e conclusi, modifica valida, cancellazione con richieste «In attesa» e «Accettata», cancellazione senza richieste annullabili). Modifica e cancellazione rifiutate hanno ciascuna il proprio frame. TF13 verifica la ricerca dopo TF09 e TF14 la pagina del frontend: non sono frame aggiuntivi del metodo.

## Test frame

| Frame | Scelte | Esito atteso (dal caso d'uso) |
|---|---|---|
| TF01 | consultazione; viaggi attivi e conclusi; richieste in stati diversi | Corretto: elenchi separati, richieste con Passeggero e stato; attivi per partenza crescente e conclusi decrescente (passi 2-3). |
| TF02 | consultazione; anche un viaggio «Cancellato» | Corretto: il viaggio «Cancellato» non compare (passo 2). |
| TF03 | consultazione; nessun viaggio | Corretto: elenchi attivi e conclusi vuoti (2.a1). |
| TF04 | modifica; proprio, «Attivo», una richiesta «In attesa», dati validi, notifica inoltrata | Corretto: dettagli aggiornati; notifica RF_TRIP_18 inoltrata al Passeggero dopo il salvataggio (1.a4). |
| TF05 | modifica; richiesta «Accettata» presente | Errato: nessuna modifica; 409 `VIAGGIO_CON_PRENOTAZIONI_ACCETTATE` (1.e1). |
| TF06 | modifica; viaggio «Concluso» | Errato: nessuna modifica; 409 `VIAGGIO_NON_ATTIVO` (1.d1). |
| TF07 | modifica; viaggio di un altro Membro | Errato: nessuna modifica; 403 `NON_AUTORIZZATO` (1.c1). |
| TF08 | modifica; campo obbligatorio mancante | Errato: nessuna modifica; 400 sul campo mancante (1.f1). |
| TF09 | cancellazione; proprio, «Attivo», richieste «In attesa» e «Accettata», commit, notifica inoltrata | Corretto: viaggio «Cancellato», richieste «Annullata» nella stessa transazione; notifica RF_TRIP_16 inoltrata dopo il commit (1.b2). |
| TF10 | cancellazione; nessuna richiesta «In attesa» o «Accettata» | Corretto: viaggio «Cancellato»; richieste in altri stati invariate; nessuna notifica (1.b2). |
| TF11 | cancellazione; viaggio «Concluso» | Errato: nessuna modifica; 409 `VIAGGIO_NON_ATTIVO` (1.d1). |
| TF12 | cancellazione; errore prima del commit | Errato: rollback; viaggio e richieste conservano gli stati iniziali; nessuna notifica. |
| TF13 | cancellazione; ricerca successiva | Corretto: il viaggio cancellato non compare nei risultati della ricerca (verifica dell'esito di TF09). |
| TF14 | pagina «I miei viaggi»; viaggio con richiesta «Accettata» | Corretto: «Modifica» disattivato. |
| TF15 | modifica valida; notifica rifiutata dal provider | Corretto: modifica confermata; `INVIO_EMAIL_FALLITO` registrato, senza annullare la modifica. |
| TF16 | cancellazione; richieste in tutti gli stati | Corretto: notifica solo ai Passeggeri con richiesta «In attesa» o «Accettata», una per richiesta annullata, dopo il commit. |
| TF17 | cancellazione; notifica rifiutata dal provider | Corretto: viaggio e richieste restano aggiornati; `INVIO_EMAIL_FALLITO` registrato, senza rollback. |
| TF18 | modifica; viaggio «Cancellato» | Errato: nessuna modifica; 409 `VIAGGIO_NON_ATTIVO` (1.d1). |
| TF19 | cancellazione; viaggio di un altro Membro | Errato: nessuna modifica; 403 `NON_AUTORIZZATO` (1.c1). |
| TF20 | modifica; posti oltre quelli del veicolo | Errato: nessuna modifica; 400 su `postiOfferti` (1.f1). |
| TF21 | cancellazione; viaggio «Cancellato» | Errato: nessuna modifica; 409 `VIAGGIO_NON_ATTIVO` (1.d1). |
| TF22 | modifica o cancellazione; viaggio inesistente | Errato: 404 `NON_TROVATO` (1.c1). |

## Specifica dei casi di test

Dati comuni: Conducente Luca Verdi (veicolo con 4 posti); viaggio V1 di Luca verso Campus di Fisciano il 03/12/2026 alle 08:00, «Attivo», 3 posti offerti; Passeggeri Anna Bianchi e Marco Russo; altro Membro Sara Galli.

| Caso di test | Input e preparazione | Output atteso (oracolo) |
|---|---|---|
| TC_TRIP_04.01 | Luca ha V1 (03/12), V2 «Attivo» (02/12), V3 «Concluso» (20/11), V4 «Concluso» (25/11); su V1 richieste di Anna «In attesa» e di Marco «Accettata». Consultazione. | Attivi nell'ordine V2, V1; conclusi nell'ordine V4, V3; per V1 le due richieste con Passeggero e stato. |
| TC_TRIP_04.02 | Come TC_TRIP_04.01 con in più V5 «Cancellato». Consultazione. | V5 non compare in nessun elenco. |
| TC_TRIP_04.03 | Luca senza viaggi. Consultazione. | 200 con elenchi attivi e conclusi vuoti. |
| TC_TRIP_04.04 | V1 con richiesta di Anna «In attesa». Luca modifica l'orario in 08:30. | 200; V1 con orario 08:30; una notifica RF_TRIP_18 per Anna con i dati aggiornati, inoltrata dopo il salvataggio. |
| TC_TRIP_04.05 | V1 con richiesta di Marco «Accettata». Luca modifica l'orario. | 409 `VIAGGIO_CON_PRENOTAZIONI_ACCETTATE`; V1 invariato. |
| TC_TRIP_04.06 | V3 «Concluso». Luca ne modifica l'orario. | 409 `VIAGGIO_NON_ATTIVO`; V3 invariato. |
| TC_TRIP_04.07 | Sara Galli modifica V1. | 403 `NON_AUTORIZZATO`; V1 invariato. |
| TC_TRIP_04.08 | Luca modifica V1 lasciando vuoto il punto di partenza. | 400 su `puntoPartenza`; V1 invariato. |
| TC_TRIP_04.09 | V1 con richieste di Anna «In attesa» e di Marco «Accettata». Luca cancella V1. | 200; V1 «Cancellato»; entrambe le richieste «Annullata»; due notifiche RF_TRIP_16, inoltrate dopo il commit. |
| TC_TRIP_04.10 | V1 con la sola richiesta di Anna «Rifiutata». Luca cancella V1. | 200; V1 «Cancellato»; richiesta di Anna ancora «Rifiutata»; nessuna notifica. |
| TC_TRIP_04.11 | V3 «Concluso». Luca lo cancella. | 409 `VIAGGIO_NON_ATTIVO`; V3 invariato. |
| TC_TRIP_04.12 | V1 con richiesta di Anna «In attesa»; stub di PersistenzaService che fallisce dopo l'aggiornamento del viaggio. Luca cancella V1. | 500; V1 «Attivo» e richiesta «In attesa»; nessuna notifica. |
| TC_TRIP_04.13 | Luca cancella V1; poi ricerca per Salerno, Campus di Fisciano, 03/12/2026, 07:00. | V1 non compare nei risultati. |
| TC_TRIP_04.14 | Pagina «I miei viaggi» con V1 e una richiesta «Accettata» (test del frontend). | Il controllo «Modifica» di V1 è disattivato. |
| TC_TRIP_04.15 | V1 con richiesta di Anna «In attesa»; lo stub del Servizio E-mail rifiuta l'invio. Luca modifica l'orario in 08:30. | 200; V1 con orario 08:30; nel log una riga `INVIO_EMAIL_FALLITO` senza l'indirizzo di Anna. |
| TC_TRIP_04.16 | V1 con richieste «In attesa», «Accettata», «Rifiutata», «Annullata» di quattro Passeggeri distinti. Luca cancella V1. | Due notifiche RF_TRIP_16, ai soli Passeggeri con richiesta «In attesa» o «Accettata», dopo il commit. |
| TC_TRIP_04.17 | Come TC_TRIP_04.09; lo stub del Servizio E-mail rifiuta l'invio. | V1 «Cancellato» e richieste «Annullata» restano salvati; nel log `INVIO_EMAIL_FALLITO`. |
| TC_TRIP_04.18 | V5 «Cancellato». Luca ne modifica l'orario. | 409 `VIAGGIO_NON_ATTIVO`; V5 invariato. |
| TC_TRIP_04.19 | Sara Galli cancella V1. | 403 `NON_AUTORIZZATO`; V1 e richieste invariati. |
| TC_TRIP_04.20 | Luca modifica V1 portando i posti offerti a 5. | 400 su `postiOfferti`; V1 invariato. |
| TC_TRIP_04.21 | V5 «Cancellato». Luca lo cancella di nuovo. | 409 `VIAGGIO_NON_ATTIVO`; V5 invariato. |
| TC_TRIP_04.22 | Luca modifica, poi cancella, il viaggio con id 9999, inesistente. | Entrambe 404 `NON_TROVATO`. |

Ogni caso di test ha un test automatico con il proprio identificativo nel nome (`backend/test/viaggi/`, `frontend/src/pages/IMieiViaggi.test.jsx`).

## Ambiente, procedure speciali e dipendenze

- **Environmental needs**: ambiente comune (`docs/test/ambiente.md`); viaggi e richieste indicati creati direttamente nel database di test.
- **Special procedural requirements**: in TC_TRIP_04.12 l'errore si provoca con uno stub di PersistenzaService; lo stub del Servizio E-mail registra destinatari ed esiti d'invio. La ricerca di TC_TRIP_04.13 è usata solo come osservatore.
- **Intercase dependencies**: nessuna; ogni test prepara il proprio stato.
