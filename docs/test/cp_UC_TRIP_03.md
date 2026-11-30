# UC_TRIP_03 Gestire le richieste di prenotazione — category partition e casi di test

<!-- Paragrafo 4.10 del TCS (C03-TCS-ver0.3.0), allineato al RAD 1.1.0. Se cambia qui, si aggiorna anche il TCS su Google Drive, nella stessa PR. -->

## Elemento testato

| Campo | Valore |
|---|---|
| Test item | ViaggioPrenotazioneService: inviaRichiesta(membroId, viaggioId) per i passi 1-3, richiesteDelPasseggero(membroId) per il flusso 1.a, annullaRichiesta(membroId, richiestaId) per il flusso 1.b; pagina «Le mie prenotazioni». |
| Requisiti coperti | RF_TRIP_06, RF_TRIP_14, RF_TRIP_23a, RF_TRIP_23b |
| Responsabile | Vladyslav Maslov, Roberto Rega |

## Categorie e scelte

| Parametro o ambiente | Categoria | Scelte |
|---|---|---|
| Operazione | Tipo | invio [property Invio] · consultazione [single] · annullamento [property Annulla] |
| Viaggio (invio) | Esistenza e organizzazione | esistente, della stessa organizzazione [if Invio] · inesistente [if Invio] [error] · di un'altra organizzazione [if Invio] [error] |
| Viaggio (invio) | Conducente | un altro Membro [if Invio] · il Passeggero stesso [if Invio] [error] |
| Viaggio (invio) | Stato | «Attivo» [if Invio] · «Cancellato» [if Invio] [error] · «Concluso» [if Invio] [error] |
| Viaggio (invio) | Posti disponibili | almeno 1 [if Invio] · 0 [if Invio] |
| Richiesta attiva dello stesso Passeggero (ambiente) | Stato | nessuna [if Invio] · «In attesa» [if Invio] [error] · «Accettata» [if Invio] [error] |
| Richiesta da annullare | Proprietà | del Passeggero [if Annulla] · di un altro Passeggero [if Annulla] [error] |
| Richiesta da annullare | Stato | «In attesa» [if Annulla] · «Accettata» [if Annulla] · «Rifiutata» [if Annulla] [error] · «Annullata» [if Annulla] [error] · «Completata» [if Annulla] [error] |
| Viaggio della richiesta (annullamento) | Stato | non concluso [if Annulla] · «Concluso» [if Annulla] [error] |

Con i vincoli si ottengono 17 test frame: 12 di errore, 1 singolo e 4 combinazioni (invio con posti disponibili o con zero posti, annullamento di una richiesta «In attesa» o «Accettata»). TF10 verifica la pagina del frontend nella situazione di TF06 e non è un frame aggiuntivo del metodo.

## Test frame

| Frame | Scelte | Esito atteso (dal caso d'uso) |
|---|---|---|
| TF01 | invio; viaggio «Attivo» di un altro Membro con posti; nessuna richiesta attiva | Corretto: richiesta registrata «In attesa» (passo 3). |
| TF02 | invio; come TF01 ma con zero posti disponibili | Corretto: richiesta registrata «In attesa»; nessun posto occupato (passo 3). |
| TF03 | invio; viaggio proprio | Errato: richiesta non creata; `VIAGGIO_PROPRIO` (2.a1). |
| TF04 | invio; viaggio «Cancellato» | Errato: richiesta non creata; `VIAGGIO_NON_ATTIVO` (2.a1). |
| TF05 | invio; richiesta «In attesa» già presente | Errato: richiesta duplicata non creata; `RICHIESTA_GIA_PRESENTE` (2.b1). |
| TF06 | consultazione; richieste in più stati | Corretto: ogni richiesta mostra stato e dati del viaggio, ordinate per partenza decrescente (1.a2). |
| TF07 | annullamento; richiesta «In attesa» del Passeggero; viaggio non concluso | Corretto: stato «Annullata»; posti disponibili invariati (1.b2). |
| TF08 | annullamento; richiesta «Accettata» del Passeggero; viaggio non concluso | Corretto: stato «Annullata»; posti disponibili aumentati di uno (1.b2). |
| TF09 | annullamento; richiesta «In attesa»; viaggio «Concluso» | Errato: stato invariato; `VIAGGIO_CONCLUSO` (1.c1). |
| TF10 | pagina «Le mie prenotazioni»; situazione di TF06 | Corretto: stato mostrato; «Annulla» disponibile solo per richieste «In attesa» o «Accettata» di viaggi non conclusi. |
| TF11 | annullamento; richiesta di un altro Passeggero | Errato: stato invariato; 403 `NON_AUTORIZZATO` (1.c1). |
| TF12 | annullamento; richiesta «Rifiutata» | Errato: stato invariato; `RICHIESTA_NON_ANNULLABILE` (1.c1). |
| TF13 | invio; viaggio «Concluso» | Errato: richiesta non creata; `VIAGGIO_NON_ATTIVO` (2.a1). |
| TF14 | invio; richiesta «Accettata» già presente | Errato: richiesta duplicata non creata; `RICHIESTA_GIA_PRESENTE` (2.b1). |
| TF15 | annullamento; richiesta «Annullata» | Errato: stato invariato; `RICHIESTA_NON_ANNULLABILE` (1.c1). |
| TF16 | annullamento; richiesta «Completata» | Errato: stato invariato; `RICHIESTA_NON_ANNULLABILE` (1.c1). |
| TF17 | invio; viaggio inesistente | Errato: richiesta non creata; 404 `NON_TROVATO` (2.a1). |
| TF18 | invio; viaggio di un'altra organizzazione | Errato: richiesta non creata; 404 `NON_TROVATO` (2.a1). |

## Specifica dei casi di test

Dati comuni: viaggio V1 di Luca Verdi verso Campus di Fisciano il 03/12/2026 alle 08:00, «Attivo», 3 posti offerti, nessuna richiesta; Passeggero Anna Bianchi.

| Caso di test | Input e preparazione | Output atteso (oracolo) |
|---|---|---|
| TC_TRIP_03.01 | Anna Bianchi invia una richiesta per V1. | 201; richiesta di Anna su V1 nello stato «In attesa»; posti disponibili di V1 ancora 3. |
| TC_TRIP_03.02 | V1 con 3 richieste «Accettata» di altri Passeggeri (0 posti disponibili). Anna Bianchi invia una richiesta per V1. | 201; richiesta nello stato «In attesa»; posti disponibili di V1 ancora 0. |
| TC_TRIP_03.03 | Luca Verdi invia una richiesta per il proprio viaggio V1. | 409 `VIAGGIO_PROPRIO`; nessuna richiesta creata. |
| TC_TRIP_03.04 | V1 «Cancellato». Anna Bianchi invia una richiesta per V1. | 409 `VIAGGIO_NON_ATTIVO`; nessuna richiesta creata. |
| TC_TRIP_03.05 | Anna Bianchi ha già una richiesta «In attesa» per V1; ne invia un'altra. | 409 `RICHIESTA_GIA_PRESENTE`; una sola richiesta di Anna su V1. |
| TC_TRIP_03.06 | Anna Bianchi ha richieste «In attesa» su V1 (03/12), «Accettata» su V2 (05/12), «Rifiutata» su V3 (28/11, «Concluso»), «Completata» su V4 (20/11, «Concluso»). Consultazione. | 200; quattro richieste con stato e dati del viaggio, nell'ordine V2, V1, V3, V4. |
| TC_TRIP_03.07 | Anna Bianchi annulla la propria richiesta «In attesa» su V1. | 200; richiesta «Annullata»; posti disponibili di V1 ancora 3. |
| TC_TRIP_03.08 | Richiesta di Anna Bianchi «Accettata» su V1 (2 posti disponibili). Anna la annulla. | 200; richiesta «Annullata»; posti disponibili di V1 3. |
| TC_TRIP_03.09 | V1 «Concluso» con la richiesta di Anna Bianchi ancora «In attesa». Anna la annulla. | 409 `VIAGGIO_CONCLUSO`; richiesta invariata. |
| TC_TRIP_03.10 | Pagina «Le mie prenotazioni» con le richieste di TC_TRIP_03.06 (test del frontend). | Badge di stato per ogni richiesta; «Annulla» visibile solo su V1 e V2. |
| TC_TRIP_03.11 | Richiesta di Anna Bianchi «In attesa» su V1. Marco Russo tenta di annullarla. | 403 `NON_AUTORIZZATO`; richiesta invariata. |
| TC_TRIP_03.12 | Richiesta di Anna Bianchi «Rifiutata» su V1. Anna la annulla. | 409 `RICHIESTA_NON_ANNULLABILE`; richiesta invariata. |
| TC_TRIP_03.13 | V1 «Concluso». Anna Bianchi invia una richiesta per V1. | 409 `VIAGGIO_NON_ATTIVO`; nessuna richiesta creata. |
| TC_TRIP_03.14 | Anna Bianchi ha già una richiesta «Accettata» per V1; ne invia un'altra. | 409 `RICHIESTA_GIA_PRESENTE`; una sola richiesta di Anna su V1. |
| TC_TRIP_03.15 | Richiesta di Anna Bianchi «Annullata» su V1. Anna la annulla di nuovo. | 409 `RICHIESTA_NON_ANNULLABILE`; richiesta invariata. |
| TC_TRIP_03.16 | Richiesta di Anna Bianchi «Completata» su V4 «Concluso». Anna la annulla. | 409 `RICHIESTA_NON_ANNULLABILE`; richiesta invariata. |
| TC_TRIP_03.17 | Anna Bianchi invia una richiesta per il viaggio con id 9999, inesistente. | 404 `NON_TROVATO`; nessuna richiesta creata. |
| TC_TRIP_03.18 | Ambiente: organizzazione «Azienda Demo» con un viaggio «Attivo» V9. Anna Bianchi invia una richiesta per V9. | 404 `NON_TROVATO`; nessuna richiesta creata. |

Ogni caso di test ha un test automatico con il proprio identificativo nel nome (`backend/test/richieste/`, `backend/test/viaggi/`, `frontend/src/pages/`).

## Ambiente, procedure speciali e dipendenze

- **Environmental needs**: ambiente comune (`docs/test/ambiente.md`); i viaggi e le richieste indicati sono creati direttamente nel database di test; per TC_TRIP_03.18 una seconda organizzazione partner fittizia.
- **Special procedural requirements**: in TC_TRIP_03.16 il controllo sullo stato della richiesta precede quello sullo stato del viaggio (`docs/api/prenotazioni.md`), quindi il codice atteso è `RICHIESTA_NON_ANNULLABILE`.
- **Intercase dependencies**: nessuna; ogni test prepara il proprio stato.
