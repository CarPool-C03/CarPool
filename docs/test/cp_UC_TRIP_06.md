# UC_TRIP_06 Rispondere a una richiesta di prenotazione — category partition e casi di test

<!-- Paragrafo 4.4 del TCS (C03-TCS-ver0.3.0), allineato al RAD 1.1.0. Se cambia qui, si aggiorna anche il TCS su Google Drive, nella stessa PR. -->

## Elemento testato

| Campo | Valore |
|---|---|
| Test item | RispondiRichiestaControl: accetta(r) per il passo 2 e rifiuta(r) per il passo 1.a2 (SD_CP_04). |
| Requisiti coperti | RF_TRIP_07, RF_TRIP_08, RF_TRIP_09, RF_TRIP_10, RF_TRIP_11 |
| Responsabile | Gennaro Garone |

## Categorie e scelte

| Parametro o ambiente | Categoria | Scelte |
|---|---|---|
| Decisione del Conducente | Tipo | accettazione [property Acc] · rifiuto |
| Conducente richiedente | Proprietà del viaggio | conducente del viaggio · altro Membro [error] |
| Richiesta selezionata (ambiente) | Stato | «In attesa» · già «Rifiutata» [error] |
| Viaggio (ambiente) | Stato | «Attivo» · «Cancellato» [error] · «Concluso» [error] |
| Prenotazioni accettate (ambiente) | Rispetto ai posti offerti (3) | nessuna [if Acc] · 2, cioè ultimo posto [if Acc] · 3, cioè posti esauriti [if Acc] [error] |
| Richieste concorrenti (ambiente) | Accettazioni simultanee sull'ultimo posto | una · due [if Acc] [single] |

Con i vincoli si ottengono 9 test frame: 5 di errore, 1 singolo (accettazioni simultanee) e 3 combinazioni (accettazione con posti liberi, accettazione dell'ultimo posto, rifiuto). L'ultimo posto è un valore limite e per questo non è marcato [single]. Il frame di concorrenza deriva dal passo 2 del caso d'uso (accettate inferiori ai posti offerti) e da DG_5 (SDD, Sez. 4.1). TF08 e TF09 corrispondono al flusso 2.c1 del caso d'uso.

## Test frame

| Frame | Scelte | Esito atteso (dal caso d'uso) |
|---|---|---|
| TF01 | viaggio «Cancellato» | Errato: richiesta invariata («In attesa»); Conducente informato (2.b1); exit on failure. |
| TF02 | viaggio «Concluso» | Errato: come TF01 (2.b1). |
| TF03 | accettazione, posti esauriti | Errato: richiesta «In attesa»; Conducente informato dell'esaurimento (2.a1); exit on failure. |
| TF04 | accettazione, ultimo posto | Corretto: richiesta «Accettata»; posti disponibili a zero; viaggio escluso dalla ricerca; notifica di conferma inoltrata. |
| TF05 | accettazione, posti liberi | Corretto: richiesta «Accettata»; posti disponibili diminuiti di uno; notifica di conferma inoltrata. |
| TF06 | rifiuto, viaggio «Attivo» | Corretto: richiesta «Rifiutata»; posti invariati; notifica di esito negativo inoltrata (1.a2). |
| TF07 | due accettazioni simultanee sull'ultimo posto | Corretto: una sola richiesta «Accettata»; l'altra resta «In attesa» (2.a1); accettate mai oltre 3. |
| TF08 | richiesta già «Rifiutata» | Errato: richiesta invariata; 409 `RICHIESTA_NON_IN_ATTESA`; nessuna notifica (2.c1). |
| TF09 | risposta di un Membro che non è il conducente | Errato: richiesta invariata; 403 `NON_AUTORIZZATO`; nessuna notifica (2.c1). |

## Specifica dei casi di test

| Caso di test | Input e preparazione | Output atteso (oracolo) |
|---|---|---|
| TC_TRIP_06.01 | Ambiente: viaggio V1 «Cancellato», richiesta R1 di Anna Bianchi «In attesa». Input: accettazione di R1. | R1 «In attesa»; nessuna richiesta allo stub; messaggio al Conducente. |
| TC_TRIP_06.02 | Ambiente: V1 «Concluso», R1 «In attesa». Input: rifiuto di R1. | R1 «In attesa»; nessuna richiesta allo stub; messaggio al Conducente. |
| TC_TRIP_06.03 | Ambiente: V1 «Attivo», 3 posti, 3 richieste accettate, R1 «In attesa». Input: accettazione di R1. | R1 «In attesa»; accettate ancora 3; messaggio di posti esauriti; nessuna richiesta allo stub. |
| TC_TRIP_06.04 | Ambiente: V1 «Attivo», 3 posti, 2 accettate, R1 «In attesa». Input: accettazione di R1. | R1 «Accettata»; posti disponibili 0; V1 non restituito dalla ricerca; una richiesta allo stub di conferma per Anna Bianchi; conferma al Conducente. |
| TC_TRIP_06.05 | Ambiente: V1 «Attivo», 3 posti, nessuna accettata, R1 «In attesa». Input: accettazione di R1. | R1 «Accettata»; posti disponibili 2; V1 ancora restituito dalla ricerca; una richiesta di conferma allo stub. |
| TC_TRIP_06.06 | Ambiente come TC_TRIP_06.05. Input: rifiuto di R1. | R1 «Rifiutata»; posti disponibili 3; una richiesta allo stub di esito negativo per Anna Bianchi; conferma al Conducente. |
| TC_TRIP_06.07 | Ambiente: V1 «Attivo», 3 posti, 2 accettate, R1 (Anna Bianchi) e R2 (Marco Russo) «In attesa». Input: accettazione di R1 e R2 avviate in parallelo. | Esattamente una tra R1 e R2 «Accettata», l'altra «In attesa»; accettate 3; una sola richiesta di conferma allo stub. |
| TC_TRIP_06.08 | Ambiente: V1 «Attivo», 3 posti, nessuna accettata, R1 di Anna Bianchi «Rifiutata». Input: accettazione di R1. | 409 `RICHIESTA_NON_IN_ATTESA`; R1 «Rifiutata»; nessuna richiesta allo stub. |
| TC_TRIP_06.09 | Ambiente come TC_TRIP_06.05. Input: Sara Galli, che non è il conducente di V1, accetta R1. | 403 `NON_AUTORIZZATO`; R1 «In attesa»; nessuna richiesta allo stub. |

## Ambiente, procedure speciali e dipendenze

**Environmental needs**: ambiente comune (`docs/test/ambiente.md`); viaggio V1 del Conducente Luca Verdi verso Campus di Fisciano il 03/12/2026 e le richieste indicate.

**Nota sui fixture locali**: gli account usano indirizzi e-mail fittizi univoci per isolare i test nel database condiviso. Per UC_TRIP_06 l’oracolo verifica che la notifica sia indirizzata all’e-mail associata al Passeggero nel fixture, non un indirizzo letterale; il servizio e-mail è sostituito dallo stub.

**Special procedural requirements**: RNF_PERF_1: per TC_TRIP_06.04-06 l'istante della richiesta allo stub dista meno di 60 secondi dalla risposta del Conducente. TC_TRIP_06.07 richiede due operazioni concorrenti sullo stesso database (due connessioni).

**Intercase dependencies**: nessuna: le richieste di prenotazione sono create direttamente nel database di test.
