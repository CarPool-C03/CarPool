# UC_TRIP_01 Pubblicare un viaggio — category partition e casi di test

<!-- Paragrafo 4.2 del TCS (C03-TCS-ver0.3.0), allineato al RAD 1.1.0. Se cambia qui, si aggiorna anche il TCS su Google Drive, nella stessa PR. -->

## Elemento testato

| Campo | Valore |
|---|---|
| Test item | PubblicaViaggioControl: avviaPubblicazione() per il passo 2 e pubblica(dati) per il passo 4 (SD_CP_03). |
| Requisiti coperti | RF_TRIP_01a, RF_TRIP_01b, RF_TRIP_02 |
| Responsabile | Roberto Rega |

## Categorie e scelte

| Parametro o ambiente | Categoria | Scelte |
|---|---|---|
| Profilo del Conducente (ambiente) | Veicolo | associato · non associato [error] |
| Dati obbligatori (data, orario, punto di partenza, sede, posti) | Completezza | completi · almeno uno mancante [error] |
| Sede di destinazione | Organizzazione | del Conducente · di un'altra organizzazione [error] |
| Data e orario di partenza | Rispetto al momento corrente | successivi · coincidenti [error] · già trascorsi [error] |
| Posti offerti | Rispetto ai posti del veicolo (4) | zero [error] · 1 · 2 o 3 · 4, uguali al veicolo · 5, superiori [error] |
| Contributo spese | Valore | assente · 0 o positivo [single] · negativo [error] |

Con i vincoli si ottengono 12 test frame: 8 di errore, 1 singolo e 3 combinazioni (posti 1, 2-3 e 4, senza contributo). La scelta «zero» deriva dal vincolo postiOfferti ≥ 1 del class diagram (CD_CP_01) Le scelte sulla sede e sul contributo negativo corrispondono al passo 4 e al flusso 4.a1 del caso d'uso.

## Test frame

| Frame | Scelte | Esito atteso (dal caso d'uso) |
|---|---|---|
| TF01 | veicolo non associato | Errato: nessun viaggio; Conducente informato che deve prima inserire il veicolo (2.a1); exit on failure. |
| TF02 | dati mancanti | Errato: nessun viaggio registrato; errore sul dato mancante (4.a1). |
| TF03 | data e orario coincidenti con il momento corrente | Errato: nessun viaggio registrato; errore su data e orario (4.a1). |
| TF04 | data e orario già trascorsi | Errato: nessun viaggio registrato; errore su data e orario (4.a1). |
| TF05 | 5 posti, superiori ai posti del veicolo | Errato: nessun viaggio registrato; errore sui posti offerti (4.a1). |
| TF06 | zero posti | Errato: nessun viaggio registrato; errore sui posti offerti (4.a1). |
| TF07 | 4 posti, uguali ai posti del veicolo, senza contributo | Corretto: viaggio «Attivo», disponibile alla ricerca; pubblicazione confermata. |
| TF08 | 2 o 3 posti, senza contributo | Corretto: viaggio «Attivo», disponibile alla ricerca, senza contributo. |
| TF09 | contributo presente | Corretto: viaggio «Attivo», disponibile alla ricerca, con il contributo indicato. |
| TF10 | 1 posto, senza contributo | Corretto: viaggio «Attivo» con 1 posto (valore limite inferiore). |
| TF11 | sede di un'altra organizzazione | Errato: nessun viaggio registrato; errore sulla sede (4.a1). |
| TF12 | contributo negativo | Errato: nessun viaggio registrato; errore sul contributo (4.a1). |

## Specifica dei casi di test

| Caso di test | Input e preparazione | Output atteso (oracolo) |
|---|---|---|
| TC_TRIP_01.01 | Ambiente: Conducente Sara Galli senza veicolo. Input: richiesta di pubblicazione. | Nessun viaggio registrato; messaggio che chiede di inserire prima i dati del veicolo; i dati del viaggio non vengono richiesti. |
| TC_TRIP_01.02 | Conducente Luca Verdi; data 03/12/2026, orario 08:00, punto di partenza vuoto, sede Campus di Fisciano, 2 posti. | Nessun viaggio registrato; errore relativo al punto di partenza. |
| TC_TRIP_01.03 | Come TC_TRIP_01.02 con punto di partenza «Salerno, Piazza della Concordia», data 01/12/2026, orario 10:00. | Nessun viaggio registrato; errore relativo a data e orario. |
| TC_TRIP_01.04 | Come TC_TRIP_01.03 con orario 09:00. | Nessun viaggio registrato; errore relativo a data e orario. |
| TC_TRIP_01.05 | Dati validi (data 03/12/2026, orario 08:00) con 5 posti offerti. | Nessun viaggio registrato; errore relativo ai posti offerti. |
| TC_TRIP_01.06 | Dati validi (data 03/12/2026, orario 08:00) con 0 posti offerti. | Nessun viaggio registrato; errore relativo ai posti offerti. |
| TC_TRIP_01.07 | Dati validi con 4 posti offerti, nessun contributo. | Un viaggio «Attivo» con 4 posti; restituito da una ricerca per Campus di Fisciano del 03/12/2026; pubblicazione confermata. |
| TC_TRIP_01.08 | Dati validi con 2 posti offerti, nessun contributo. | Un viaggio «Attivo» con 2 posti e contributo assente; restituito dalla ricerca. |
| TC_TRIP_01.09 | Dati validi con 2 posti offerti e contributo 3,50 €. | Un viaggio «Attivo» con 2 posti e contributo 3,50 € memorizzato come informazione; restituito dalla ricerca. |
| TC_TRIP_01.10 | Dati validi con 1 posto offerto, nessun contributo. | Un viaggio «Attivo» con 1 posto; restituito dalla ricerca. |
| TC_TRIP_01.11 | Ambiente: organizzazione «Azienda Demo» con sede «Sede di Napoli». Input: dati validi con sede «Sede di Napoli». | Nessun viaggio registrato; errore relativo alla sede. |
| TC_TRIP_01.12 | Dati validi con 2 posti e contributo -1,00 €. | Nessun viaggio registrato; errore relativo al contributo. |

## Ambiente, procedure speciali e dipendenze

**Environmental needs**: ambiente comune (`docs/test/ambiente.md`); per TC_TRIP_01.01 il Membro Sara Galli senza veicolo associato; per TC_TRIP_01.11 una seconda organizzazione partner fittizia con una sua sede.

**Special procedural requirements**: l'orologio di test è fissato a 01/12/2026 ore 10:00: TC_TRIP_01.03 prova il confine esatto. RNF_USA_3 (pubblicazione in meno di 2 minuti) si verifica con utenti nei test di sistema.

**Intercase dependencies**: nessuna; la verifica «disponibile alla ricerca» usa la ricerca come osservatore, senza dipendere dai casi di test di UC_TRIP_02.
