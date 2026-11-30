# UC_TRIP_09 Valutare un partecipante al viaggio — category partition e casi di test

<!-- Paragrafo 4.5 del TCS (C03-TCS-ver0.3.0), allineato al RAD 1.1.0. Se cambia qui, si aggiorna anche il TCS su Google Drive, nella stessa PR. -->

## Elemento testato

| Campo | Valore |
|---|---|
| Test item | ValutaPartecipanteControl: avviaValutazione(v, valutato) per il passo 2 e registraValutazione(punteggio, commento) per il passo 4 (SD_CP_05); `POST /api/viaggi/:id/valutazioni`. |
| Requisiti coperti | RF_TRIP_12, RF_TRIP_13, RF_TRIP_22 |
| Responsabile | Simone Esposito |

## Categorie e scelte

| Parametro o ambiente | Categoria | Scelte |
|---|---|---|
| Viaggio (ambiente) | Stato | «Concluso» · non concluso [error] |
| Valutatore e valutato | Partecipazione | Conducente valuta un Passeggero con prenotazione «Completata» · Passeggero con prenotazione «Completata» valuta il Conducente · valutato con prenotazione non completata [error] · valutatore estraneo al viaggio [error] |
| Valutazioni precedenti (ambiente) | Stesso valutatore, valutato e viaggio | nessuna · già presente [error] |
| Punteggio | Valore | 1 · da 2 a 4 · 5 · mancante [error] · 0 [error] · 6 [error] |
| Commento | Presenza e lunghezza | assente · da 1 a 500 caratteri [single] · oltre 500 caratteri [error] |

Con i vincoli si ottengono 15 test frame: 8 di errore, 1 singolo e 6 combinazioni (due versi della valutazione per tre classi di punteggio, senza commento). I punteggi 1 e 5 sono valori limite e non sono marcati [single]. Una prenotazione di un viaggio concluso è nello stato «Completata» (SCD_CP_02). Le scelte 0, 6 e «oltre 500 caratteri» corrispondono al flusso 4.a1 del caso d'uso.

## Test frame

| Frame | Scelte | Esito atteso (dal caso d'uso) |
|---|---|---|
| TF01 | viaggio non concluso | Errato: valutazione non consentita, 409 `VIAGGIO_NON_CONCLUSO`; Membro informato (2.a1); exit on failure. |
| TF02 | valutato con prenotazione non completata | Errato: valutazione non consentita, 403 `NON_PARTECIPANTE` (2.a1); exit on failure. |
| TF03 | valutatore estraneo al viaggio | Errato: valutazione non consentita, 403 `NON_PARTECIPANTE` (2.a1); exit on failure. |
| TF04 | valutazione già presente | Errato: nuova valutazione non consentita, 409 `VALUTAZIONE_GIA_INVIATA` (2.b1); exit on failure. |
| TF05 | punteggio mancante | Errato: valutazione non registrata; errore sul punteggio (4.a1); ripresa dal passo 3. |
| TF06 | Conducente → Passeggero, punteggio 1, senza commento | Corretto: valutazione registrata; media del valutato aggiornata (passo 4). |
| TF07 | Passeggero → Conducente, punteggio 5, senza commento | Corretto: valutazione registrata; media del valutato aggiornata. |
| TF08 | Conducente → Passeggero, punteggio 2-4, senza commento | Corretto: valutazione registrata; media aggiornata. |
| TF09 | commento presente | Corretto: valutazione e commento registrati; media aggiornata. |
| TF10 | Passeggero → Conducente, punteggio 2-4, senza commento | Corretto: valutazione registrata; media aggiornata. |
| TF11 | Passeggero → Conducente, punteggio 1, senza commento | Corretto: valutazione registrata; media aggiornata. |
| TF12 | Conducente → Passeggero, punteggio 5, senza commento | Corretto: valutazione registrata; media aggiornata. |
| TF13 | punteggio 0 | Errato: valutazione non registrata; errore sul punteggio (4.a1). |
| TF14 | punteggio 6 | Errato: valutazione non registrata; errore sul punteggio (4.a1). |
| TF15 | commento oltre 500 caratteri | Errato: valutazione non registrata; errore sul commento (4.a1). |

## Specifica dei casi di test

| Caso di test | Input e preparazione | Output atteso (oracolo) |
|---|---|---|
| TC_TRIP_09.01 | Ambiente: viaggio V3 «Attivo» con Anna Bianchi «Accettata». Input: Luca Verdi valuta Anna su V3 con punteggio 4. | 409 `VIAGGIO_NON_CONCLUSO`; nessuna valutazione registrata; messaggio al Membro. |
| TC_TRIP_09.02 | Viaggio V2 «Concluso»; prenotazione di Marco Russo «Rifiutata». Input: Luca valuta Marco con 4. | 403 `NON_PARTECIPANTE`; nessuna valutazione registrata; messaggio al Membro. |
| TC_TRIP_09.03 | V2 «Concluso». Input: Sara Galli, estranea a V2, valuta Luca con 4. | 403 `NON_PARTECIPANTE`; nessuna valutazione registrata; messaggio al Membro. |
| TC_TRIP_09.04 | V2 «Concluso»; Luca ha già valutato Anna su V2 con 3. Input: Luca valuta Anna su V2 con 5. | 409 `VALUTAZIONE_GIA_INVIATA`; valutazioni di Anna invariate (una, media 3,00); messaggio al Membro. |
| TC_TRIP_09.05 | V2 «Concluso». Input: Luca valuta Anna senza punteggio, commento «Puntuale». | 400 sul punteggio; nessuna valutazione registrata. |
| TC_TRIP_09.06 | V2 «Concluso»; Anna senza valutazioni. Input: Luca valuta Anna con 1. | 201; media di Anna 1,00. |
| TC_TRIP_09.07 | V2 «Concluso»; Luca ha già le valutazioni 3 e 5 su altri viaggi. Input: Anna valuta Luca con 5. | 201; media di Luca 4,33 ((3 + 5 + 5) / 3). |
| TC_TRIP_09.08 | V2 «Concluso»; Anna senza valutazioni. Input: Luca valuta Anna con 4, senza commento. | 201; valutazione senza commento; media di Anna 4,00. |
| TC_TRIP_09.09 | Come TC_TRIP_09.08 con punteggio 3 e un commento di esattamente 500 caratteri. | 201; commento salvato per intero; media di Anna 3,00. |
| TC_TRIP_09.10 | Come TC_TRIP_09.07 con punteggio 4. | 201; media di Luca 4,00. |
| TC_TRIP_09.11 | Come TC_TRIP_09.07 con punteggio 1. | 201; media di Luca 3,00. |
| TC_TRIP_09.12 | Come TC_TRIP_09.06 con punteggio 5. | 201; media di Anna 5,00. |
| TC_TRIP_09.13 | V2 «Concluso». Input: Luca valuta Anna con 0. | 400 sul punteggio; nessuna valutazione registrata. |
| TC_TRIP_09.14 | V2 «Concluso». Input: Luca valuta Anna con 6. | 400 sul punteggio; nessuna valutazione registrata. |
| TC_TRIP_09.15 | V2 «Concluso». Input: Luca valuta Anna con 4 e un commento di 501 caratteri. | 400 sul commento; nessuna valutazione registrata. |

## Ambiente, procedure speciali e dipendenze

**Environmental needs**: ambiente comune (`docs/test/ambiente.md`); viaggio V2 di Luca Verdi «Concluso» con la prenotazione di Anna Bianchi «Completata» e quella di Marco Russo «Rifiutata»; viaggio V3 «Attivo» con la prenotazione di Anna «Accettata»; le valutazioni preesistenti indicate.

**Special procedural requirements**: le medie sono confrontate con due cifre decimali. RNF_USA_2 (segnalazione degli errori entro 1 secondo), indicato negli special requirements del caso d'uso, si verifica nei test di sistema.

**Intercase dependencies**: nessuna: viaggi, prenotazioni e valutazioni preesistenti sono creati direttamente nel database di test.
